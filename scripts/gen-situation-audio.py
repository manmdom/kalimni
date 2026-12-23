#!/usr/bin/env python3
"""Generates English audio for the ready-made situations in src/lib/kalimni/situations.json.

Files land in audio/<slug>.mp3 at the repo root, where slug is the FNV-1a 32-bit
hash of the exact English string (same scheme as audioSlug() in the app), so the
speak() button finds them with no code change.

Voices: each speaker in a dialogue keeps a fixed voice; the "أنت" line is male,
the other side female or a different male, so a two-person dialogue never sounds
like one person talking to himself. Single words and sentences rotate across
three voices.

Usage: python3 scripts/gen-situation-audio.py [--dry-run] [--only airport]
"""
import asyncio, hashlib, json, os, sys
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "audio")
DATA = os.path.join(ROOT, "src", "lib", "kalimni", "situations.json")
RATE = "-10%"
CONCURRENCY = 8

VOICE_YOU = "en-US-GuyNeural"
OTHER_VOICES = ["en-US-AriaNeural", "en-GB-RyanNeural", "en-US-JennyNeural"]
ROTATE = ["en-US-AriaNeural", "en-US-GuyNeural", "en-US-JennyNeural"]

def slug(text: str) -> str:
    h = 2166136261
    for b in text.encode("utf-8"):
        h ^= b
        h = (h * 16777619) & 0xFFFFFFFF
    return format(h, "08x")

def jobs():
    data = json.load(open(DATA, encoding="utf-8"))
    only = None
    if "--only" in sys.argv:
        only = sys.argv[sys.argv.index("--only") + 1]
    seen = {}
    for si, s in enumerate(data):
        if only and s["id"] != only:
            continue
        for i, w in enumerate(s["words"]):
            for t in (w["en"], w["ex"]):
                seen.setdefault(t, ROTATE[i % 3])
        for i, x in enumerate(s["sentences"]):
            seen.setdefault(x["en"], ROTATE[(i + si) % 3])
        for i, d in enumerate(s["dialogue"]):
            voice = VOICE_YOU if d["who"] == "أنت" else OTHER_VOICES[(si + i) % 3]
            seen.setdefault(d["en"], voice)
    return seen

async def one(sem, text, voice, dry):
    path = os.path.join(OUT, slug(text) + ".mp3")
    if os.path.exists(path) and os.path.getsize(path) > 500:
        return "skip"
    if dry:
        return "dry"
    async with sem:
        for attempt in range(3):
            try:
                await edge_tts.Communicate(text, voice, rate=RATE).save(path)
                return "ok"
            except Exception as e:
                if attempt == 2:
                    return "fail: %s" % str(e)[:60]
                await asyncio.sleep(1.5)

async def main():
    os.makedirs(OUT, exist_ok=True)
    seen = jobs()
    dry = "--dry-run" in sys.argv
    sem = asyncio.Semaphore(CONCURRENCY)
    res = await asyncio.gather(*[one(sem, t, v, dry) for t, v in seen.items()])
    from collections import Counter
    print(Counter(r.split(":")[0] for r in res), "unique:", len(seen))

asyncio.run(main())
