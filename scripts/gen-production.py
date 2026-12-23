#!/usr/bin/env python3
"""Adds the `production` block to every lesson in content/levels/*.json.

A production item makes the learner write English themselves (type the word,
spell it, translate a sentence) instead of picking one of three options.
The rules for choosing what to ask, and for grading the answer, are in
content/PRODUCTION_SPEC.md.

Usage: python3 scripts/gen-production.py [--check] [--only A0]
The script is idempotent: it rewrites `production` and leaves everything else.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, 'content', 'levels')

WORD_RE = re.compile(r"^[A-Za-z][A-Za-z'\-]*( [A-Za-z][A-Za-z'\-]*){0,2}$")
LETTERS_RE = re.compile(r"^[A-Za-z]+$")
PLACEHOLDER = re.compile(r"\{\{")

AR_LETTER_NAMES = {
    'a': 'إيه', 'b': 'بي', 'c': 'سي', 'd': 'دي', 'e': 'إي', 'f': 'إف', 'g': 'جي',
    'h': 'إتش', 'i': 'آي', 'j': 'جيه', 'k': 'كيه', 'l': 'إل', 'm': 'إم', 'n': 'إن',
    'o': 'أو', 'p': 'بي', 'q': 'كيو', 'r': 'آر', 's': 'إس', 't': 'تي', 'u': 'يو',
    'v': 'في', 'w': 'دبليو', 'x': 'إكس', 'y': 'واي', 'z': 'زد',
}


def style_of(path):
    """The file's own JSON style: 1- or 2-space indent, trailing newline or not."""
    text = open(path, encoding='utf-8').read()
    second = text.split('\n')[1]
    indent = len(second) - len(second.lstrip(' '))
    return indent, text.endswith('\n')


def write_like(path, obj):
    indent, trailing = style_of(path)
    body = json.dumps(obj, ensure_ascii=False, indent=indent)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(body + ('\n' if trailing else ''))


def load(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def words_for_type_word(words, taken):
    """Words a beginner can produce from the Arabic meaning alone."""
    out = []
    for w in words:
        en, ar = w['en'].strip(), w['ar'].strip()
        if not WORD_RE.match(en):
            continue
        if '/' in ar or '،' in ar or ' أو ' in ar:
            continue
        if len(en.replace(' ', '')) < 2:
            continue
        if en.lower() in taken:
            continue
        out.append(w)
        taken.add(en.lower())
        if len(out) == 2:
            break
    return out


def word_for_spell(words, taken):
    for w in words:
        en = w['en'].strip()
        if LETTERS_RE.match(en) and 3 <= len(en) <= 12 and en.lower() not in taken:
            return w
    for w in words:
        en = w['en'].strip()
        if LETTERS_RE.match(en) and 3 <= len(en) <= 12:
            return w
    return None


def sentence_for_translate(words):
    """A short sentence whose Arabic sits next to it in the word list."""
    best = None
    for w in words:
        en = w['example'].strip()
        ar = w['exAr'].strip()
        if not en or not ar or PLACEHOLDER.search(en) or PLACEHOLDER.search(ar):
            continue
        if '"' in en or '«' in en or '/' in en or '—' in en or '…' in en:
            continue
        if re.search(r'\d', en):
            continue
        n = len(en.split())
        if not (3 <= n <= 8):
            continue
        score = abs(n - 5)
        if best is None or score < best[0]:
            best = (score, w)
    return best[1] if best else None


def build(lesson, lesson_id):
    words = lesson.get('words', [])
    taken = set()
    items = []

    for w in words_for_type_word(words, taken):
        en, ar = w['en'].strip(), w['ar'].strip()
        items.append({
            'id': f'{lesson_id}-p{len(items) + 1}',
            'type': 'type_word',
            'cue': ar,
            'answer': en,
            'accepted': [],
            'hint': f'تبدأ بـ {en[0].upper()} وفيها {len(en.replace(" ", ""))} حروف',
            'why': f'«{en}» معناها «{ar}». مثال: {w["example"]} — {w["exAr"]}',
        })

    sp = word_for_spell(words, taken)
    if sp:
        en, ar = sp['en'].strip(), sp['ar'].strip()
        letters = '-'.join(en.upper())
        repeated = sorted({c for c in en.upper() if en.upper().count(c) > 1})
        note = ('فيها حرف مكرر، نطقه مرتين: ' + '، '.join(repeated) + '.') if repeated else 'كل حرف فيها مرة وحدة.'
        items.append({
            'id': f'{lesson_id}-p{len(items) + 1}',
            'type': 'spell',
            'cue': ar,
            'word': en,
            'answer': en,
            'accepted': [],
            'hint': f'فيها {len(en)} حروف',
            'why': f'{en} تتهجّى {letters}. {note}',
        })

    tr = sentence_for_translate(words)
    if tr:
        en, ar = tr['example'].strip(), tr['exAr'].strip()
        accepted = [en.rstrip('.')] if en.endswith('.') else []
        items.append({
            'id': f'{lesson_id}-p{len(items) + 1}',
            'type': 'translate',
            'cue': ar,
            'answer': en,
            'accepted': accepted,
            'hint': f'الجملة فيها {len(en.split())} كلمات',
            'why': f'الجملة الصح: «{en}» — يعني: «{ar}»',
        })

    return items


def main():
    args = sys.argv[1:]
    only = args[args.index('--only') + 1] if '--only' in args else None
    check = '--check' in args
    total = 0
    short = []
    for name in sorted(os.listdir(CONTENT)):
        if not name.endswith('.json'):
            continue
        path = os.path.join(CONTENT, name)
        lv = load(path)
        if only and lv['id'] != only:
            continue
        for i, lesson in enumerate(lv['lessons'], 1):
            lesson_id = f"{lv['id'].lower()}-{i:02d}"
            items = build(lesson, lesson_id)
            if not items:
                short.append(lesson['title'])
            lesson['production'] = items
            total += len(items)
        if not check:
            write_like(path, lv)
    print(f'{total} production items across the selected lessons')
    if short:
        print('LESSONS WITHOUT PRODUCTION:', short)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
