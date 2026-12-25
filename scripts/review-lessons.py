#!/usr/bin/env python3
"""Model review of the lesson content's Arabic, with the same rules as the podcast review.

The lesson JSON in content/levels/ carries the Arabic of every sentence card, word, dialogue
line and tip box. Mohammed flagged «عندي أخوين» (MSA dual) for "I've got two brothers" in a
lesson card, so this walks a level, sends the Arabic to Gemini in batches, and applies the
corrections it returns.

Rules given to the model: correct meaning against the English where there is one, natural
spoken Tripoli Arabic, no MSA, no Egyptian, no Tunisian, no word-for-word rendering. It may
only change clear errors and must keep the register the learner sees.

Usage:
  python3 scripts/review-lessons.py A1 [--apply] [--batch 60] [--model gemini-3.5-flash-lite]
Without --apply it only prints what it would change and writes /tmp/lesson-fixes.json.
"""
import json
import os
import re
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LEVELS = os.path.join(ROOT, "content", "levels")

PROMPT = """You are a native Libyan Arabic (Tripoli) speaker checking the Arabic of an English
course for Libyan learners. Each item has an id, the Arabic, and usually the English it
translates.

Flag an item ONLY if it has one of these defects:
1. A meaning error: the Arabic says something different from the English.
2. Modern Standard Arabic where Libyans would say it differently in speech, especially the MSA
   dual (أخوين، أختين، كتابين) where Libyans say زوز خوت / زوز خوات / زوز كتب.
3. A Tunisian or Egyptian word: برشا (Tunisian for very), بلاصة (place), ياخي, شنوة, خالص, كده,
   عايز. Libyans say هلبا, مكان, ولا, شنو, etc.
4. A spelling mistake or a broken sentence.

Do NOT flag: style, register, word order you would personally prefer, or an English word that is
deliberately kept in English (grammar terms, the target sentence). Do NOT propose a synonym when
the existing word is normal Libyan usage (عربية for car, تلفون for phone, أخيب for worse, مليح
for good are all fine and must stay). Keep the fix as close to the original as possible: change
only the defective part and leave the rest of the sentence exactly as it is.

Libyan dual rule — Mohammed's own rules, follow them exactly:
- Time and fixed expressions keep the dual as written: سنتين، يومين، أسبوعين، ليلتين، ساعتين، دقيقتين.
- «خيارين» and «جوابين» keep the dual too.
- «زوج بنطلون» stays as it is (a pair of trousers).
- «زوج» meaning husband always stays. Never write زوج for "two".
- Every other dual about people or things becomes زوز + plural: زوز خوت، زوز ضيوف، زوز غرف، زوز كتب.
- A dual that is already correct under these rules is not a defect: do not flag it.
If you are not sure, do not flag it.

Return ONLY JSON: [{"id": "<id>", "problem": "<short reason>", "fix": "<corrected Arabic>"}]
for the items that need changing. If none, return [].

Items:
"""


def api_key():
    key = os.environ.get("GEMINI_API_KEY")
    if key:
        return key.strip()
    path = os.environ.get("GEMINI_KEY_FILE")
    if path and os.path.exists(path):
        return open(path).read().strip()
    raise SystemExit("no Gemini key: set GEMINI_API_KEY or GEMINI_KEY_FILE")


def collect(level):
    """Every Arabic string with an id that can be applied back."""
    items = []

    def add(lesson_i, path, ar, en=None, kind="ar"):
        if not isinstance(ar, str) or not ar.strip():
            return
        items.append({"id": f"{lesson_i}:{path}", "ar": ar, "en": en, "kind": kind})

    for li, lesson in enumerate(level["lessons"]):
        add(li, "goal", lesson.get("goal"))
        add(li, "topic", lesson.get("topic"))
        for si, step in enumerate(lesson.get("steps", [])):
            add(li, f"steps[{si}].note", step.get("note"))
            add(li, f"steps[{si}].title", step.get("title"))
            for ei, ex in enumerate(step.get("examples", [])):
                add(li, f"steps[{si}].examples[{ei}].ar", ex.get("ar"), ex.get("en"), "pair")
            q = step.get("quiz") or {}
            add(li, f"steps[{si}].quiz.why", q.get("why"))
            for wi, w in enumerate(q.get("whyWrong", []) or []):
                add(li, f"steps[{si}].quiz.whyWrong[{wi}]", w)
        for wi, w in enumerate(lesson.get("words", [])):
            add(li, f"words[{wi}].ar", w.get("ar"), w.get("en"), "pair")
            add(li, f"words[{wi}].exAr", w.get("exAr"), w.get("example"), "pair")
        lis = lesson.get("listening") or {}
        add(li, "listening.ar", lis.get("ar"), lis.get("en"), "pair")
        for di, line in enumerate((lesson.get("dialogue") or {}).get("lines", [])):
            if isinstance(line, list) and len(line) > 1:
                add(li, f"dialogue.lines[{di}].ar", line[1], line[0], "pair")
        for pi, pat in enumerate(lesson.get("patterns", [])):
            add(li, f"patterns[{pi}].ar", pat.get("ar"), pat.get("en"), "pair")
    return items


SETTER = re.compile(r"([A-Za-z]+)\[(\d+)\]")


def apply_fix(level, item_id, fix):
    li_s, path = item_id.split(":", 1)
    node = level["lessons"][int(li_s)]
    # walk the path, e.g. steps[1].examples[0].ar
    parts = re.findall(r"([A-Za-z]+)(?:\[(\d+)\])?", path)
    for name, idx in parts[:-1]:
        node = node[name]
        if idx != "":
            node = node[int(idx)]
    last_name, last_idx = parts[-1]
    if last_idx != "":
        node[last_name][int(last_idx)] = fix
    else:
        node[last_name] = fix


def ask(items, model):
    body = {
        "contents": [{"parts": [{"text": PROMPT + json.dumps(items, ensure_ascii=False)}]}],
        "generationConfig": {"temperature": 0, "responseMimeType": "application/json"},
    }
    req = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key()}",
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=180) as r:
        out = json.load(r)
    text = out["candidates"][0]["content"]["parts"][0]["text"]
    return json.loads(text)


def main():
    args = sys.argv[1:]
    lvl = args[0].upper()
    apply = "--apply" in args
    batch = int(args[args.index("--batch") + 1]) if "--batch" in args else 60
    model = args[args.index("--model") + 1] if "--model" in args else "gemini-3.5-flash-lite"
    src = os.path.join(LEVELS, lvl.lower() + ".json")
    level = json.load(open(src, encoding="utf-8"))
    items = collect(level)
    print(f"{lvl}: {len(items)} Arabic strings, {len(level['lessons'])} lessons, batch {batch}")

    fixes = []
    for i in range(0, len(items), batch):
        chunk = items[i:i + batch]
        got = None
        for attempt in range(4):
            try:
                got = ask(chunk, model)
                break
            except Exception as exc:  # noqa: BLE001
                msg = str(exc)[:60]
                if "429" in msg or "503" in msg:
                    time.sleep(3 + attempt * 4)
                    continue
                print(f"  batch {i//batch}: failed {msg}")
                break
        if got is None:
            print(f"  batch {i//batch}: gave up")
            continue
        fixes.extend(got)
        print(f"  batch {i//batch}: {len(got)} flagged of {len(chunk)}")

    by_id = {it["id"]: it for it in items}
    clean = []
    for f in fixes:
        iid = str(f.get("id", ""))
        if iid in by_id and f.get("fix"):
            clean.append({"id": iid, "old": by_id[iid]["ar"], "new": f["fix"],
                          "why": f.get("problem", ""), "en": by_id[iid].get("en")})
    json.dump(clean, open("/tmp/lesson-fixes.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"\n{len(clean)} fixes proposed")
    for c in clean[:40]:
        print(f"[{c['id']}] {c['old']}  ->  {c['new']}   ({c['why'][:60]})")
    if apply and clean:
        for c in clean:
            apply_fix(level, c["id"], c["new"])
        json.dump(level, open(src, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        lessons = sorted({int(c["id"].split(":")[0]) for c in clean})
        print(f"\napplied to {src}; lessons touched: {lessons}")
        for li in lessons:
            print(f"  lesson {li}: {level['lessons'][li]['title']}")


if __name__ == "__main__":
    main()
