#!/usr/bin/env python3
"""Runs the model review for one level and applies only the corrections that are safe.

review-lessons.py prints what the model flags; this one decides. A fix is applied when the
model's reason names a real defect (meaning, MSA, dual, Tunisian/Egyptian word, spelling) and
rejected when it is only a style preference — the first A1 pass showed the model happily
rewriting correct Libyan Arabic («عربية», «تلفون», «أخيب») into MSA.

It also does the deterministic pass for the class Mohammed caught himself: every Arabic dual
(…ين) that Libyans say as زوج + plural.

Usage: python3 scripts/apply-level-fixes.py A2 [--model ...] [--dry]
"""
import importlib.util
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("rl", os.path.join(HERE, "review-lessons.py"))
rl = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rl)

ACCEPT = re.compile(
    r"(dual|modern standard|\bmsa\b|tunisian|egyptian|spelling|typo|mistake|wrong|meaning|"
    r"does not say|different from|mistranslat|incorrect)", re.I)
REJECT = re.compile(r"(style|natural|prefer|better|flow|more common|sounds)", re.I)

# Mohammed's dual rule: time and fixed expressions keep the dual; things and people take
# زوز + plural. خيارين and جوابين keep the dual, زوج بنطلون stays, and زوج is never "two"
# (it reads as husband). Time duals are deliberately absent from this table.
DUALS = [("لشخصين", "لزوز ناس"), ("أخوين", "زوز خوت"),
         ("أختين", "زوز خوات"), ("غرفتين", "زوز غرف"), ("شيئين", "زوز حوايج"),
         ("وقارورتين", "وزوز قوارير"), ("قارورتين", "زوز قوارير"),
         ("بحرفين", "بزوز حروف"), ("شريحتين", "زوز شرايح"),
         ("كاسين", "زوز كيسان"), ("شقتين", "زوز شقق"), ("بيضتين", "زوز بيضات"),
         ("كتابين", "زوز كتب"), ("ولدين", "زوز ولد"),
         ("بنتين", "زوز بنات"), ("طفلين", "زوز دراري")]

# duals that stay as they are, whatever the table says
PROTECT = ("خيارين", "جوابين")


# words that are simply not Libyan, whatever the model says about them
TOKENS = [("عشان", "باش"), ("بلاصة", "مكان"), ("برشا", "هلبا"), ("شنوة", "شنو"),
          ("عمريها", "عمرها"), ("الحافلة", "الباص"), ("ياخي", "ولا")]


def main():
    args = sys.argv[1:]
    lvl = args[0].upper()
    dry = "--dry" in args
    model = args[args.index("--model") + 1] if "--model" in args else "gemini-3.5-flash-lite"
    src = os.path.join(rl.LEVELS, lvl.lower() + ".json")
    level = json.load(open(src, encoding="utf-8"))
    items = rl.collect(level)
    if "--range" in args:
        a, b = args[args.index("--range") + 1].split(":")
        items = [it for it in items if int(a) <= int(it["id"].split(":")[0]) < int(b)]
        print(f"  range {a}:{b} -> {len(items)} strings")
    by_id = {it["id"]: it for it in items}
    print(f"{lvl}: {len(items)} Arabic strings, {len(level['lessons'])} lessons")

    raw = []
    for i in range(0, len(items), 60):
        chunk = items[i:i + 60]
        got = None
        for attempt in range(4):
            try:
                got = rl.ask(chunk, model)
                break
            except Exception as exc:  # noqa: BLE001
                if "429" in str(exc) or "503" in str(exc):
                    import time
                    time.sleep(3 + attempt * 4)
                    continue
                print(f"  batch {i//60}: {str(exc)[:70]}")
                break
        if got:
            raw.extend(got)
    print(f"  model flagged {len(raw)}")

    applied, rejected = [], []
    for f in raw:
        iid = str(f.get("id", ""))
        if iid not in by_id or not f.get("fix"):
            continue
        why = f.get("problem", "") or ""
        old = by_id[iid]["ar"]
        rec = {"id": iid, "old": old, "new": f["fix"], "why": why}
        if REJECT.search(why) and not ACCEPT.search(why):
            rejected.append(rec)
            continue
        if not ACCEPT.search(why):
            rejected.append(rec)
            continue
        # the model tends to answer in Modern Standard Arabic when it "corrects": tanween,
        # sound masculine plurals and MSA verb forms are exactly what we are removing
        if re.search(r"[\u064B-\u064D]", rec["new"]) or re.search(r"(الطرفان|ون\b)", rec["new"]):
            rejected.append(rec)
            continue
        if abs(len(rec["new"]) - len(rec["old"])) > max(12, len(rec["old"]) // 3):
            rejected.append(rec)
            continue
        applied.append(rec)

    stats = {}

    def walk(o):
        if isinstance(o, dict):
            return {k: walk(v) for k, v in o.items()}
        if isinstance(o, list):
            return [walk(v) for v in o]
        if isinstance(o, str):
            s = o
            for a, b in TOKENS:
                if a in s:
                    s2 = re.sub(r"(?<![\u0621-\u064A])" + a + r"(?![\u0621-\u064A])", b, s)
                    if s2 != s:
                        stats[a] = stats.get(a, 0) + 1
                        s = s2
            for a, b in DUALS:
                if a in PROTECT:
                    continue
                if a in s:
                    s2 = re.sub(r"(?<![\u0621-\u064A])" + a + r"(?![\u0621-\u064A])", b, s)
                    if s2 != s:
                        stats[a] = stats.get(a, 0) + 1
                        s = s2
            return s
        return o

    level = walk(level)
    for rec in applied:
        try:
            rl.apply_fix(level, rec["id"], rec["new"])
        except Exception as exc:  # noqa: BLE001
            print("  apply failed", rec["id"], type(exc).__name__)

    print(f"  applied {len(applied)}, rejected {len(rejected)}, duals {sum(stats.values())} {stats}")
    for rec in applied[:25]:
        print(f"   + [{rec['id']}] {rec['old']} -> {rec['new']}  ({rec['why'][:55]})")
    for rec in rejected[:12]:
        print(f"   - [{rec['id']}] kept {rec['old']}  ({rec['why'][:55]})")

    if not dry:
        json.dump(level, open(src, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        touched = sorted({int(r["id"].split(":")[0]) for r in applied})
        print(f"  written {src}; lessons touched by the model: {touched}")


if __name__ == "__main__":
    main()
