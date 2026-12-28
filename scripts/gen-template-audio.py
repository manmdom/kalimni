#!/usr/bin/env python3
"""Audio for the sentence-template track (content/templates/*.json).

Same scheme as scripts/gen-audio.py: audio/<slug>.mp3 where slug is the FNV-1a 32-bit
hash of the exact English string (matches audioSlug() in the app), en-US-AriaNeural -10%.

Usage: python3 scripts/gen-template-audio.py [--dry-run]
"""
import asyncio
import json
import os
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "audio")
CONTENT = os.path.join(ROOT, "content", "templates")
# أصوات متعددة: ذكر/أنثى، أمريكي/بريطاني — نبدّلوها بين الدروس وداخل الدرس
VOICES = [
    "en-US-AriaNeural",    # أنثى أمريكية
    "en-US-GuyNeural",     # ذكر أمريكي
    "en-GB-SoniaNeural",   # أنثى بريطانية
    "en-GB-RyanNeural",    # ذكر بريطاني
    "en-US-JennyNeural",   # أنثى أمريكية (نبرة مختلفة)
    "en-GB-LibbyNeural",   # أنثى بريطانية (نبرة مختلفة)
]
RATE = "-10%"
CONCURRENCY = 6


def slug(text: str) -> str:
    h = 2166136261
    for b in text.encode("utf-8"):
        h ^= b
        h = (h * 16777619) & 0xFFFFFFFF
    return format(h, "08x")


def collect():
    # نرجّعوا [(نص, صوت)]: الصوت يتبدّل بين الدروس (3 خطوات لكل درس) وداخل الدرس (كل سطر صوت مختلف)
    picked = {}
    order = []
    li = 0
    for name in sorted(os.listdir(CONTENT)):
        if not name.endswith(".json"):
            continue
        lv = json.load(open(os.path.join(CONTENT, name), encoding="utf-8"))
        # كلمات تدريب العتبة (intro.drill): المتعلم يدوس على كل كلمة ويسمعها لحالها،
        # فكل كلمة لازم يكون لها ملفها، وإلا الزر ما يطلعش صوت.
        intro = lv.get("intro") or {}
        for w in (intro.get("drill") or []):
            t = str((w or {}).get("word") or "").strip()
            if t and "{{" not in t and t not in picked:
                picked[t] = VOICES[0]
                order.append(t)
        for lesson in lv["lessons"]:
            items = [lesson["sentence"]]
            for s in lesson["situations"]:
                items.append(s["you"])
                items.append(s["them"])
            for w in lesson["swaps"]:
                items.append(w["en"])
            for k, t in enumerate(items):
                t = t.strip()
                if not t or "{{" in t:
                    continue
                if t not in picked:
                    # إزاحة 3 لكل درس + موضع السطر داخل الدرس: كل درس يبدا بصوت مختلف
                    picked[t] = VOICES[(li * 3 + k) % len(VOICES)]
                    order.append(t)
            li += 1
    return [(t, picked[t]) for t in order]


async def synth(text, path, voice, attempts=3):
    import edge_tts

    for i in range(attempts):
        try:
            await edge_tts.Communicate(text, voice, rate=RATE).save(path)
            if os.path.getsize(path) > 1000:
                return True
        except Exception as exc:  # noqa: BLE001
            if i == attempts - 1:
                print(f"  FAIL {text[:60]!r}: {exc}", file=sys.stderr)
                return False
            await asyncio.sleep(1 + i)
    return False


async def main():
    dry = "--dry-run" in sys.argv
    force = "--force" in sys.argv
    pairs = collect()
    todo = [(t, os.path.join(OUT, slug(t) + ".mp3"), v) for t, v in pairs]
    missing = [(t, p, v) for t, p, v in todo if force or not os.path.exists(p)]
    print(f"{len(pairs)} unique strings, {len(missing)} missing audio")
    if dry or not missing:
        return
    os.makedirs(OUT, exist_ok=True)
    t0 = time.time()
    sem = asyncio.Semaphore(CONCURRENCY)
    ok = 0

    async def worker(text, path, voice):
        nonlocal ok
        async with sem:
            if await synth(text, path, voice):
                ok += 1

    await asyncio.gather(*(worker(t, p, v) for t, p, v in missing))
    print(f"generated {ok}/{len(missing)} in {time.time() - t0:.0f}s")


if __name__ == "__main__":
    asyncio.run(main())
