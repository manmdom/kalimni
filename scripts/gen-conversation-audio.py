#!/usr/bin/env python3
"""Audio for the ready-made branching conversations in src/lib/kalimni/conversations.json.

Every English line the learner can hear gets an mp3 in audio/<slug>.mp3 (same FNV-1a
slug as the app). The other speaker keeps a fixed voice; the learner's own lines use
a second voice, so a two-person dialogue never sounds like one person.

Usage: python3 scripts/gen-conversation-audio.py [--dry-run]
"""
import asyncio, json, os, sys
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "audio")
DATA = os.path.join(ROOT, "src", "lib", "kalimni", "conversations.json")
RATE = "-10%"
CONCURRENCY = 6
VOICE_THEM = "en-US-AriaNeural"   # the barista / other side
VOICE_YOU = "en-US-GuyNeural"     # the learner's own replies


def slug(text: str) -> str:
    h = 2166136261
    for b in text.encode("utf-8"):
        h ^= b
        h = (h * 16777619) & 0xFFFFFFFF
    return format(h, "08x")


def jobs():
    data = json.load(open(DATA, encoding="utf-8"))
    seen = {}
    for sc in data.get("scenarios", []):
        for node in sc.get("nodes", {}).values():
            if node.get("en"):
                seen.setdefault(node["en"], VOICE_THEM)
            for c in node.get("choices", []) or []:
                if c.get("en"):
                    seen.setdefault(c["en"], VOICE_YOU)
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
            except Exception as e:  # noqa: BLE001
                if attempt == 2:
                    return "fail: %s" % str(e)[:60]
                await asyncio.sleep(1.5)


async def main():
    os.makedirs(OUT, exist_ok=True)
    seen = jobs()
    sem = asyncio.Semaphore(CONCURRENCY)
    res = await asyncio.gather(*[one(sem, t, v, "--dry-run" in sys.argv) for t, v in seen.items()])
    from collections import Counter
    print(Counter(r.split(":")[0] for r in res), "lines:", len(seen))


asyncio.run(main())
