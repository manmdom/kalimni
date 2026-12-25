#!/usr/bin/env python3
"""Second-opinion review of the podcast translations, line by line, by a model.

Mohammed asked for the translations to be checked by a model before they ship, not just by me.
This sends every English/Arabic pair to Gemini and prints the lines it flags, with a suggested
Libyan Arabic fix. Nothing is written back: the flags are for me to judge and apply.

Usage: python3 scripts/review-arabic.py content/podcast/a1-01.json [--model gemini-3.5-flash-lite]
The key comes from GEMINI_API_KEY, or from the vault file path in GEMINI_KEY_FILE.
"""
import json
import os
import subprocess
import sys
import urllib.request

PROMPT = """You are reviewing the Libyan Arabic translation (Tripoli dialect) of an English
listening podcast for A1 learners. For each numbered pair below, check two things:
1. Meaning: does the Arabic say exactly what the English says? Flag anything wrong, missing,
   added, or ambiguous.
2. Wording: is it natural spoken Libyan Arabic as a Libyan would say it, not Modern Standard
   Arabic, not Egyptian, not Tunisian, and not a word-for-word rendering of the English?


Libyan dual rule — Mohammed's own rules, follow them exactly:
- Time and fixed expressions keep the dual as written: سنتين، يومين، أسبوعين، ليلتين، ساعتين، دقيقتين.
- «خيارين» and «جوابين» keep the dual too.
- «زوج بنطلون» stays as it is (a pair of trousers).
- «زوج» meaning husband always stays. Never write زوج for "two".
- Every other dual about people or things becomes زوز + plural: زوز خوت، زوز ضيوف، زوز غرف، زوز كتب.
- A dual that is already correct under these rules is not a defect: do not flag it.
Examples of what Mohammed has rejected: "Ready?" translated as «واجد» (wrong: «جاهز»),
"place" as «بلاصة» (wrong: «مكان»).

Return ONLY a JSON array, no prose, of the lines that need changing:
[{"i": <index>, "problem": "<short reason in English>", "fix": "<the corrected Libyan Arabic>"}]
If a line is fine, leave it out. If every line is fine, return [].

Pairs:
"""


def api_key() -> str:
    key = os.environ.get("GEMINI_API_KEY")
    if key:
        return key.strip()
    path = os.environ.get("GEMINI_KEY_FILE")
    if path and os.path.exists(path):
        return open(path).read().strip()
    raise SystemExit("no Gemini key: set GEMINI_API_KEY or GEMINI_KEY_FILE")


def parse_flags(text: str) -> list:
    """The model sometimes returns almost-JSON. Take the objects it meant."""
    import re as _re
    text = text.strip()
    if text.startswith("```"):
        text = _re.sub(r"^```[a-zA-Z]*\s*|```$", "", text).strip()
    try:
        return json.loads(text)
    except Exception:
        pass
    out = []
    for m in _re.finditer(r"\{[^{}]*\}", text):
        chunk = m.group(0)
        try:
            out.append(json.loads(chunk))
            continue
        except Exception:
            pass
        rec = {}
        for key in ("i", "problem", "fix"):
            mm = _re.search(r'"' + key + r'"\s*:\s*("(?:[^"\\]|\\.)*"|\d+)', chunk)
            if mm:
                v = mm.group(1)
                rec[key] = json.loads(v) if v.startswith('"') else int(v)
        if "i" in rec:
            out.append(rec)
    return out



def main() -> None:
    args = sys.argv[1:]
    src = args[0]
    model = args[args.index("--model") + 1] if "--model" in args else "gemini-3.5-flash-lite"
    ep = json.load(open(src, encoding="utf-8"))
    pairs = [{"i": i, "en": ln["en"], "ar": ln["ar"]} for i, ln in enumerate(ep["lines"])]
    body = {
        "contents": [{"parts": [{"text": PROMPT + json.dumps(pairs, ensure_ascii=False, indent=1)}]}],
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
    flags = parse_flags(text)
    print(f"{model}: {len(flags)} line(s) flagged of {len(pairs)}")
    for f in flags:
        i = f["i"]
        print(f"\n[{i}] EN: {ep['lines'][i]['en']}")
        print(f"     now: {ep['lines'][i]['ar']}")
        print(f"     why: {f.get('problem', '')}")
        print(f"     fix: {f.get('fix', '')}")
    json.dump(flags, open("/tmp/arabic-flags.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
