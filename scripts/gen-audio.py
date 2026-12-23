#!/usr/bin/env python3
"""Generates the site's audio files from the content JSON.

Audio lives at the repo root in audio/<slug>.mp3, where slug is the FNV-1a 32-bit
hash of the exact English string (same scheme as audioSlug() in page.tsx).
Voice matches what the site already ships: en-US-AriaNeural at rate -10%.

Usage: python3 scripts/gen-audio.py [--dry-run] [--only A0]
"""
import asyncio
import hashlib
import json
import os
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "audio")
CONTENT = os.path.join(ROOT, "content", "levels")
VOICE = "en-US-AriaNeural"
RATE = "-10%"
CONCURRENCY = 6


def slug(text: str) -> str:
    h = 2166136261
    for b in text.encode("utf-8"):
        h ^= b
        h = (h * 16777619) & 0xFFFFFFFF
    return format(h, "08x")


def collect(only=None):
    texts = []
    for name in sorted(os.listdir(CONTENT)):
        if not name.endswith(".json"):
            continue
        lv = json.load(open(os.path.join(CONTENT, name), encoding="utf-8"))
        if only and lv["id"] != only:
            continue
        for lesson in lv["lessons"]:
            for step in lesson["steps"]:
                for ex in step["examples"]:
                    texts.append(ex["en"])
            texts.append(lesson["listening"]["en"])
            for line in lesson["dialogue"]["lines"]:
                texts.append(line[0])
            for w in lesson["words"]:
                # The vocabulary card and the word of the day speak the bare word.
                texts.append(w["en"])
                texts.append(w["example"])
            for pat in lesson.get("patterns", []):
                texts.append(pat["en"])
    # stable de-dup
    seen, out = set(), []
    for t in texts:
        t = t.strip()
        # Placeholders ({{NAME_EN}}, {{SPELL}}) are filled with the learner's own
        # name at runtime, so a pre-generated file could never match the hash.
        if not t or t in seen or "{{" in t:
            continue
        seen.add(t)
        out.append(t)
    return out


async def synth(text, path, attempts=3):
    import edge_tts

    for i in range(attempts):
        try:
            await edge_tts.Communicate(text, VOICE, rate=RATE).save(path)
            if os.path.getsize(path) > 1000:
                return True
        except Exception as exc:  # noqa: BLE001
            if i == attempts - 1:
                print(f"  FAIL {text[:60]!r}: {exc}", file=sys.stderr)
                return False
            await asyncio.sleep(1 + i)
    return False


async def main():
    args = sys.argv[1:]
    dry = "--dry-run" in args
    only = None
    if "--only" in args:
        only = args[args.index("--only") + 1]
    texts = collect(only)
    todo = [(t, os.path.join(OUT, slug(t) + ".mp3")) for t in texts]
    missing = [(t, p) for t, p in todo if not os.path.exists(p)]
    print(f"{len(texts)} unique strings, {len(missing)} missing audio")
    if dry or not missing:
        return
    os.makedirs(OUT, exist_ok=True)
    t0 = time.time()
    sem = asyncio.Semaphore(CONCURRENCY)
    ok = 0

    async def worker(text, path):
        nonlocal ok
        async with sem:
            if await synth(text, path):
                ok += 1

    await asyncio.gather(*(worker(t, p) for t, p in missing))
    print(f"generated {ok}/{len(missing)} in {time.time() - t0:.0f}s")


if __name__ == "__main__":
    asyncio.run(main())
