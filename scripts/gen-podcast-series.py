#!/usr/bin/env python3
"""Builds one podcast episode per lesson, level by level, from the lesson data itself.

Every lesson in content/levels/<level>.json already carries the words, the examples, the
patterns and the dialogue in reviewed Libyan Arabic, so the episode is assembled from those
lines and only the connective sentences are templated. Nothing is invented and nothing is
translated twice: the Arabic in the transcript is the Arabic that ships in the lesson.

Usage: python3 scripts/gen-podcast-series.py a0 [--from 1] [--to 33] [--skip 5]
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, "content", "podcast")
LEVELS = os.path.join(ROOT, "content", "levels")
# A0 shipped at ~5 minutes and stays as it is. From A1 on, each episode runs about seven
# minutes: the extra time comes from another round of the words, the dialogue and the pattern
# plus slightly longer pauses, never from slowing the voices down.
GAP_EXTRA = 650

MOTIFS = [
    (("حرف", "تهج", "صوت"), "letters"),
    (("رقم", "عدد", "سعر", "وقت", "ساعة", "موعد", "شهر", "يوم"), "numbers"),
    (("عائل", "أصدقاء", "صحاب"), "family"),
    (("أهلاً", "تعارف", "من أنا", "محادثة"), "greeting"),
    (("سفر", "رحلة", "مواصلات", "بلد"), "trip"),
    (("بيت", "غرفة", "سكن"), "home"),
    (("شغل", "محل", "مقهى", "صف", "درس"), "work"),
    (("أكل", "شرب", "طعام"), "food"),
    (("حيوان",), "animals"),
    (("جو", "فصل", "طقس"), "weather"),
]


def motif_for(title: str) -> str:
    for keys, name in MOTIFS:
        if any(k in title for k in keys):
            return name
    return "dots"


def build(level_doc, idx, lesson, ep_no, eid):
    LVL = eid.split("-")[0].upper()
    lines, sections = [], []

    def S(t):
        sections.append({"at": len(lines), "ar": t})

    def L(sp, en, ar, gap=800):
        lines.append({"sp": sp, "en": en, "ar": ar, "gap": gap + GAP_EXTRA})

    title = lesson["title"]
    topic = lesson.get("topic", "")
    words = lesson.get("words") or []
    patterns = lesson.get("patterns") or []
    dialogue = (lesson.get("dialogue") or {}).get("lines") or []
    listening = lesson.get("listening") or {}

    S("البداية")
    L("M", f"Hello, and welcome to Kalimni podcast. This is level {LVL}, episode {ep_no}.",
      f"هلا بيك في بودكاست كَلِّمْني. هذا مستوى {LVL}، الحلقة رقم {ep_no}.", 600)
    L("D", "Today we take one lesson, and we listen to it slowly, then faster.",
      f"اليوم ناخذوا درس واحد: {title}. نسمعوه على راحتنا، بعدين بسرعة طبيعية.", 500)
    L("M", "Every word comes from your lesson. Nothing new, nothing extra.",
      "كل كلمة من درسك. مافيش حاجة جديدة، ومافيش زيادة.", 500)
    L("D", "Listen, repeat after me, and answer. Ready?",
      "اسمع، عاود ورايا، وجاوب. جاهز؟", 900)

    S("ثلاثة أسئلة")
    L("M", "First, three small questions. Just think about them.",
      "أول حاجة، ثلاثة أسئلة صغار. فكّر فيهم بس.", 700)
    L("M", "Do you know the words of this lesson?",
      f"تعرف كلمات هذا الدرس؟ {title}؟", 800)
    L("D", "And can you say one sentence with them?",
      "وتقدر تقول جملة وحدة بيهم؟", 800)
    L("M", "We come back to these questions at the end.",
      "نرجعولهم في الآخر.", 700)

    S("الكلمات")
    ordinals = ["one", "two", "three", "four", "five", "six", "seven", "eight"]
    ar_ord = ["الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة"]
    L("D", f"Now the words of the lesson. {len(words)} words, one by one.",
      f"توا كلمات الدرس. {len(words)} كلمات، وحدة وحدة.", 600)
    for i, w in enumerate(words[:8]):
        L("D", f"Word {ordinals[i]}: {w['en']}.",
          f"الكلمة {ar_ord[i]}: {w['en']}، يعني {w['ar']}.", 500)
        if w.get("example"):
            L("M", w["example"], w.get("exAr", ""), 700)

    S("كرر الكلمات")
    L("M", "Now say them with me. I say the word, you say it after me.",
      "توا قولهم معايا. نقول الكلمة، وانت تقولها ورايا.", 600)
    for i, w in enumerate(words[:8]):
        L("D", w["en"], w["en"], 900)
        L("M", "Again.", "عاود.", 500)
        L("D", w["en"], w["en"], 900)

    S("القاعدة")
    L("M", "Now the pattern of the day. Two sentences you will use a lot.",
      "توا قاعدة اليوم. جملتين بتستعملهم هلبا.", 600)
    for p in patterns[:2]:
        L("D", p["en"], p["ar"], 700)
        if p.get("use"):
            L("M", "You use it when you want to say something simple.",
              f"تستعملها كي تحب تقول حاجة بسيطة: {p['use']}.", 700)

    if dialogue:
        S("حوار")
        dtitle = (lesson.get("dialogue") or {}).get("title", "")
        L("M", "Now a short dialogue. Two people, and a simple situation.",
          f"توا حوار قصير. زوز ناس، وموقف بسيط. {dtitle}.", 600)
        for j, ln in enumerate(dialogue[:6]):
            sp = "D" if j % 2 == 0 else "M"
            L(sp, ln[0], ln[1], 700)

    if dialogue:
        S("عاود الحوار")
        L("M", "Let us say two lines of the dialogue together.",
          "نقولوا سطرين من الحوار مع بعض.", 600)
        for j, ln in enumerate(dialogue[:2]):
            sp = "D" if j % 2 == 0 else "M"
            L(sp, ln[0], ln[1], 900)

    S("كرر وراي")
    L("M", "Your turn. Repeat after me. Say it out loud.",
      "دورك. عاود ورايا. قولها بصوت عالي.", 600)
    reps = [p["en"] for p in patterns[:2]] + [w["example"] for w in words[:3] if w.get("example")]
    for r in reps[:4]:
        L("D", r, r, 900)
        L("M", "Again.", "عاود.", 400)
        L("D", r, r, 900)

    S("جولة تانية")
    L("M", "One more round. Same words, same dialogue, a little faster.",
      "جولة تانية. نفس الكلمات، نفس الحوار، أسرع شوية.", 600)
    for w in words[:8]:
        L("D", w["en"], w["en"], 800)
    for p2 in patterns[:2]:
        L("D", p2["en"], p2["ar"], 800)
    if dialogue:
        for j, ln in enumerate(dialogue[:6]):
            sp = "D" if j % 2 == 0 else "M"
            L(sp, ln[0], ln[1], 700)
    L("M", "Good. Say the hardest one again, slowly.",
      "باهي. عاود أصعب وحدة، على راحتك.", 900)

    if listening.get("en"):
        S("استماع")
        L("M", "Now listen. One sentence, at a normal speed.",
          "توا اسمع. جملة وحدة، بسرعة طبيعية.", 600)
        L("D", listening["en"], listening.get("ar", ""), 900)
        L("M", "One more time.", "مرة ثانية.", 500)
        L("D", listening["en"], listening.get("ar", ""), 900)

    S("مراجعة")
    L("M", "Quick review. Three sentences to keep from this episode.",
      "مراجعة سريعة. ثلاث جمل تحفظهم من هذه الحلقة.", 600)
    keep = ([p["en"] for p in patterns[:2]] + [w["example"] for w in words[:1] if w.get("example")])[:3]
    for k in keep:
        L("D", k, k, 800)
    L("M", f"That is the end of episode {ep_no}, level {LVL}.",
      f"هاي نهاية الحلقة رقم {ep_no}، مستوى {LVL}.", 600)
    L("D", "Practise one sentence today, and see you next time.",
      "تمرّن على جملة وحدة اليوم، ونتلاقوا المرة الجاية.", 500)

    return {
        "id": eid,
        "level": LVL,
        "topic": topic,
        "title": title,
        "titleAr": title,
        "lessons": [title],
        "what": f"حلقة درس «{title}»: {topic}. تسمع كلمات الدرس، وقاعدته، وحواره، وتكرر وراك جملة جملة.",
        "voices": {"M": "en-US-JennyNeural", "D": "en-US-GuyNeural"},
        "rate": "+0%",
        "image": f"podcast/{eid}.jpg",
        "motif": motif_for(title),
        "sections": sections,
        "lines": lines,
    }


def main():
    args = sys.argv[1:]
    lvl = args[0].lower()
    frm = int(args[args.index("--from") + 1]) if "--from" in args else 1
    to = int(args[args.index("--to") + 1]) if "--to" in args else 99
    skip = {int(x) for x in args[args.index("--skip") + 1].split(",")} if "--skip" in args else set()
    doc = json.load(open(os.path.join(LEVELS, lvl + ".json"), encoding="utf-8"))
    made = 0
    for i, lesson in enumerate(doc["lessons"], 1):
        if i < frm or i > to or i in skip:
            continue
        eid = f"{lvl}-{i:02d}"
        ep = build(doc, i, lesson, i, eid)
        path = os.path.join(CONTENT, eid + ".json")
        json.dump(ep, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        made += 1
        print(f"{eid}: {len(ep['lines'])} lines · {lesson['title']}")
    print(f"{made} episodes written")


if __name__ == "__main__":
    main()
