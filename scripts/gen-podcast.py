#!/usr/bin/env python3
"""Builds the podcast episodes: one mp3 per episode in podcast/, and src/app/podcasts.ts.

Each episode is a JSON file in content/podcast/: a list of lines with a speaker, the English
text and the Libyan Arabic translation, plus the pause (ms) after the line. Every line is
synthesised on its own with that speaker's voice, the lines and the silences are joined in
order, and the measured lengths become the transcript cues the player seeks with.

The audio is our own, generated with the free Edge voices the site already uses, so nothing
is re-hosted from anyone else and the APK never bundles it (it streams from the site).

Usage: python3 scripts/gen-podcast.py [--only a1-01] [--dry-run]
"""
import asyncio
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, "content", "podcast")
OUT = os.path.join(ROOT, "podcast")
TS = os.path.join(ROOT, "src", "app", "podcasts.ts")
CACHE = "/tmp/podcast-cache"
SR = 24000
BITRATE = "48k"


def dur(path: str) -> float:
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", path]
    )
    return float(out.strip())


async def synth(text: str, voice: str, rate: str, path: str, attempts: int = 4) -> None:
    import edge_tts

    # a clip already made for this exact text and voice is reused, so an interrupted run
    # continues instead of paying for every line again
    key = hashlib.md5(f"{voice}|{rate}|{text}".encode()).hexdigest()[:20]
    cached = os.path.join(CACHE, key + ".mp3")
    if os.path.exists(cached) and os.path.getsize(cached) > 500:
        shutil.copyfile(cached, path)
        return
    for i in range(attempts):
        try:
            await edge_tts.Communicate(text, voice, rate=rate).save(path)
            if os.path.getsize(path) > 500 and dur(path) > 0.1:
                os.makedirs(CACHE, exist_ok=True)
                shutil.copyfile(path, cached)
                return
        except Exception as exc:  # noqa: BLE001
            if i == attempts - 1:
                raise RuntimeError(f"tts failed for {text[:50]!r}: {exc}") from exc
            await asyncio.sleep(1.5 * (i + 1))


def silence(ms: int, path: str) -> None:
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "lavfi",
         "-i", f"anullsrc=r={SR}:cl=mono", "-t", f"{ms/1000:.3f}",
         "-c:a", "libmp3lame", "-b:a", BITRATE, "-ar", str(SR), "-ac", "1", path],
        check=True,
    )


async def build(ep: dict, dry: bool) -> dict:
    eid = ep["id"]
    lines = ep["lines"]
    voices = ep["voices"]
    rate = ep.get("rate", "-20%")
    tmp = tempfile.mkdtemp(prefix=f"podcast-{eid}-")
    try:
        parts, cues = [], []
        t = 0.0
        for i, ln in enumerate(lines):
            sp = ln["sp"]
            clip = os.path.join(tmp, f"{i:03d}.mp3")
            await synth(ln["en"], voices[sp], rate, clip)
            d = dur(clip)
            cues.append({"s": round(t, 2), "e": round(t + d, 2), "sp": sp,
                         "en": ln["en"], "ar": ln.get("ar", "")})
            parts.append(clip)
            t += d
            gap = int(ln.get("gap", 400))
            if gap and i < len(lines) - 1:
                g = os.path.join(tmp, f"{i:03d}-gap.mp3")
                silence(gap, g)
                parts.append(g)
                t += gap / 1000.0
        if dry:
            print(f"{eid}: {len(lines)} lines, {t/60:.1f} min (dry run)")
            return {}
        listing = os.path.join(tmp, "list.txt")
        with open(listing, "w", encoding="utf-8") as f:
            for p in parts:
                f.write(f"file '{p}'\n")
        os.makedirs(OUT, exist_ok=True)
        final = os.path.join(OUT, f"{eid}.mp3")
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", listing,
             "-c:a", "libmp3lame", "-b:a", BITRATE, "-ar", str(SR), "-ac", "1", final],
            check=True,
        )
        total = dur(final)
        print(f"{eid}: {len(lines)} lines, {total/60:.1f} min, {os.path.getsize(final)/1e6:.1f} MB")
        return {"dur": round(total), "cues": cues}
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


TRAILING_LATIN = re.compile(r"[A-Za-z0-9][.!?]$")


def arabic_line(text: str) -> str:
    """A sentence that ends on a Latin word loses its full stop.

    In a right-to-left line the period after a Latin run lands on the wrong side of it, so the
    Arabic lines that end in English (لمستوى A1.) simply drop that final stop.
    """
    return text[:-1].rstrip() if TRAILING_LATIN.search(text.strip()) else text


def write_ts(built: dict, out: str | None = None) -> None:
    eps = []
    for eid, info in built.items():
        ep = info["ep"]
        eps.append({
            "id": eid,
            "level": ep["level"],
            "topic": ep["topic"],
            "title": ep["title"],
            "titleAr": ep.get("titleAr", ""),
            "lessons": ep.get("lessons", []),
            "what": ep.get("what", ""),
            "audio": f"podcast/{eid}.mp3",
            "mb": round(os.path.getsize(os.path.join(OUT, eid + ".mp3")) / 1e6, 1),
            "image": ep.get("image", ""),
            "dur": info["dur"],
            "cues": [dict(c, ar=arabic_line(c["ar"])) for c in info["cues"]],
            "sections": [{"s": info["cues"][s["at"]]["s"], "ar": s["ar"]}
                         for s in ep.get("sections", []) if s["at"] < len(info["cues"])],
        })
    head = (
        "// مولّد من scripts/gen-podcast.py — لا تعدّله باليد.\n"
        "export type PodcastCue={s:number;e:number;sp:'M'|'D';en:string;ar:string};\n"
        "export type PodcastSection={s:number;ar:string};\n"
        "export type PodcastEpisode={id:string;level:string;topic:string;title:string;titleAr:string;"
        "lessons:string[];what:string;audio:string;image:string;mb:number;dur:number;cues:PodcastCue[];"
        "sections:PodcastSection[]};\n"
        "export const podcastEpisodes:PodcastEpisode[]="
    )
    with open(out or TS, "w", encoding="utf-8") as f:
        f.write(head + json.dumps(eps, ensure_ascii=False, separators=(",", ":")) + ";\n")


async def main() -> None:
    args = sys.argv[1:]
    only = args[args.index("--only") + 1] if "--only" in args else None
    # --from/--to slice the sorted episode list and --out writes the partial TS somewhere else,
    # so a long library can be built in chunks that each finish inside one command window.
    frm = int(args[args.index("--from") + 1]) if "--from" in args else 1
    to = int(args[args.index("--to") + 1]) if "--to" in args else 10 ** 6
    out = args[args.index("--out") + 1] if "--out" in args else None
    dry = "--dry-run" in args
    built = {}
    files = [n for n in sorted(os.listdir(CONTENT)) if n.endswith(".json")][frm - 1:to]
    for name in files:
        ep = json.load(open(os.path.join(CONTENT, name), encoding="utf-8"))
        if only and ep["id"] != only:
            continue
        info = await build(ep, dry)
        if info:
            info["ep"] = ep
            built[ep["id"]] = info
    if built:
        write_ts(built, out)
        print(f"wrote {out or TS} ({len(built)} episodes)")


if __name__ == "__main__":
    asyncio.run(main())
