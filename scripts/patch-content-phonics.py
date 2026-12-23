#!/usr/bin/env python3
"""Phonics pass on A0 (21 Dec 2026, second review round).

1. The letter lessons now show real words with IPA for every sound, and the
   Arabic transliteration is only a helper ("تقريب"), never the definition.
2. Every sound claim left in A0 is checked against IPA (numbers, a/an).
3. English inside Arabic prose is marked with «...» everywhere in A0, IPA sits
   between slashes /.../, and Arabic approximations come after "تقريب:".

Run once: python3 scripts/patch-content-phonics.py
Then:     python3 scripts/gen-production.py && node scripts/build-content.mjs
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, 'content', 'levels')


def load(p):
    with open(p, encoding='utf-8') as f:
        return json.load(f)


def style_of(p):
    text = open(p, encoding='utf-8').read()
    second = text.split('\n')[1]
    return len(second) - len(second.lstrip(' ')), text.endswith('\n')


def write_like(p, obj):
    indent, trailing = style_of(p)
    body = json.dumps(obj, ensure_ascii=False, indent=indent)
    with open(p, 'w', encoding='utf-8') as f:
        f.write(body + ('\n' if trailing else ''))


def step(title, examples, note, q, opts, correct, why, whyWrong):
    return {
        'title': title,
        'examples': [{'en': e, 'ar': a} for e, a in examples],
        'note': note,
        'quiz': {'q': q, 'opts': opts, 'correct': correct, 'why': why, 'whyWrong': whyWrong},
    }


LETTERS = {
    'title': 'الحروف: اسم وصوت',
    'topic': 'أسماء الحروف وأصواتها، والمتحرك والساكن',
    'minutes': 8,
    'goal': 'تعرف أسماء الحروف، وتشوف إن نفس الحرف يطلع منه أكثر من صوت، وتفرّق بين المتحرك والساكن.',
    'steps': [
        step(
            'اسم الحرف',
            [
                ('A', 'اسمها «إيه» /eɪ/'),
                ('B', 'اسمها «بي» /biː/'),
                ('C', 'اسمها «سي» /siː/'),
                ('E', 'اسمها «إي» /iː/'),
                ('Y', 'اسمها «واي» /waɪ/'),
            ],
            'اسم الحرف هو اللي تقوله لما تتهجّى، وهو ثابت ما يتبدلش. اللي يتبدل هو الصوت اللي يطلع من الحرف داخل الكلمة. الرمز بين الشرطتين المايلتين (/eɪ/) هو النطق الدقيق، والنص الإنجليزي مكتوب بين علامتين زي «bed»، واللي بعد «تقريب:» مساعدة بالعربي بس.',
            'أي حرف اسمه «إي» /iː/؟',
            ['E', 'I', 'A'],
            0,
            '«E» اسمها «إي» /iː/. أما «I» فاسمها «آي» /aɪ/، و«A» اسمها «إيه» /eɪ/.',
            [
                'صح: «E» اسمها «إي» /iː/.',
                'خطأ: «I» اسمها «آي» /aɪ/، مش «إي».',
                'خطأ: «A» اسمها «إيه» /eɪ/.',
            ],
        ),
        step(
            'نفس الحرف، أصوات مختلفة',
            [
                ('bed', 'E هنا /e/ — تقريب: «إ» قصيرة'),
                ('me', 'E هنا /iː/ — تقريب: «إي» طويلة'),
                ('cat', 'A هنا /æ/ — تقريب: بين «إ» و«آ»'),
                ('name', 'A هنا /eɪ/ — تقريب: «إيه»'),
                ('city', 'C هنا /s/ — تقريب: «س»'),
                ('cup', 'C هنا /k/ — تقريب: «ك»'),
            ],
            'نفس الحرف يطلع منه أكثر من صوت. «E» في «bed» قصيرة /e/ وفي «me» طويلة /iː/. «A» في «cat» /æ/ وفي «name» /eɪ/. «C» في «city» /s/ وفي «cup» /k/. عشان هكي ما نتعلموش الحرف بصوت واحد: نتعلموه بالكلمة.',
            'شن صوت «A» في «name»؟',
            ['/æ/', '/eɪ/', '/ɑː/'],
            1,
            'في «name» الـ«A» تنطق /eɪ/، نفس اسم الحرف. في «cat» تنطق /æ/، وفي «car» تنطق /ɑː/.',
            [
                'خطأ: /æ/ هي صوت «A» في «cat».',
                'صح: /eɪ/ في «name»، زي اسم الحرف.',
                'خطأ: /ɑː/ هي صوت «A» في «car».',
            ],
        ),
        step(
            'Y والمتحرك والساكن',
            [
                ('yes', 'Y هنا /j/ — تقريب: «ي»'),
                ('my', 'Y هنا /aɪ/ — تقريب: «آي»'),
                ('happy', 'Y هنا /i/ — تقريب: «إي» خفيفة'),
                ('a, e, i, o, u', 'الحروف المتحركة الخمسة'),
                ('cat / bed / sit', '/æ/ في «cat»، /e/ في «bed»، /ɪ/ في «sit»'),
            ],
            'الحروف المتحركة خمسة بس: «a, e, i, o, u»، والباقي واحد وعشرين ساكن. «Y» حالة خاصة: في أول الكلمة تطلع /j/ («yes»)، وفي آخرها تخدم صوت متحرك («my» /aɪ/، «happy» /i/).',
            'أي كلمة الـ«Y» فيها صوت متحرك؟',
            ['yes', 'my', 'yellow'],
            1,
            '«my» الـ«Y» في آخرها وتنطق /aɪ/، يعني صوت متحرك. في «yes» و«yellow» الـ«Y» في أولها وتنطق /j/.',
            [
                'خطأ: في «yes» الـ«Y» في أول الكلمة وتنطق /j/.',
                'صح: في «my» الـ«Y» في آخرها وتنطق /aɪ/.',
                'خطأ: في «yellow» الـ«Y» في أول الكلمة وتنطق /j/.',
            ],
        ),
    ],
    'words': [
        {'en': 'letter', 'ar': 'حرف', 'example': 'The letter B is easy.', 'exAr': 'الحرف «B» سهل.', 'category': 'كلمات مهمة'},
        {'en': 'alphabet', 'ar': 'الأبجدية', 'example': 'The English alphabet has 26 letters.', 'exAr': 'الأبجدية الإنجليزية فيها 26 حرفاً.', 'category': 'العمل والدراسة'},
        {'en': 'vowel', 'ar': 'حرف متحرك', 'example': 'A, E, I, O and U are vowels.', 'exAr': '«A» و«E» و«I» و«O» و«U» حروف متحركة.', 'category': 'كلمات مهمة'},
        {'en': 'consonant', 'ar': 'حرف ساكن', 'example': 'B and C are consonants.', 'exAr': '«B» و«C» حروف سواكن.', 'category': 'كلمات مهمة'},
        {'en': 'sound', 'ar': 'صوت', 'example': 'The sound of B is "b".', 'exAr': 'صوت «B» هو /b/.', 'category': 'كلمات مهمة'},
        {'en': 'syllable', 'ar': 'مقطع', 'example': 'The word "letter" has two syllables.', 'exAr': 'كلمة «letter» فيها مقطعين.', 'category': 'العمل والدراسة'},
        {'en': 'silent', 'ar': 'ما ينطقش', 'example': 'The "e" in "name" is silent.', 'exAr': 'حرف «e» في «name» ما ينطقش.', 'category': 'كلمات مهمة'},
        {'en': 'pronounce', 'ar': 'ينطق', 'example': 'How do you pronounce this word?', 'exAr': 'كيف تنطق هذي الكلمة؟', 'category': 'أفعال'},
    ],
    'listening': {
        'en': 'The letter B is a consonant. The letter A is a vowel.',
        'ar': 'الحرف «B» ساكن. الحرف «A» متحرك.',
    },
    'dialogue': {
        'title': 'أول حرف في اسمك',
        'desc': 'تسأل على الحروف والمتحرك والساكن',
        'lines': [
            ['How many letters are in the English alphabet?', 'قداش حرف في الأبجدية الإنجليزية؟'],
            ['Twenty-six letters.', 'ستة وعشرين حرفاً.'],
            ['And how many vowels?', 'وقداش حرف متحرك؟'],
            ['Five: a, e, i, o, u.', 'خمسة: «a, e, i, o, u».'],
        ],
    },
    'patterns': [
        {'en': 'How many letters are in your name?', 'ar': 'قداش حرف في اسمك؟', 'use': 'تسأل عن عدد الحروف'},
        {'en': 'A is a vowel, and B is a consonant.', 'ar': '«A» متحرك، و«B» ساكن.', 'use': 'تفرّق بين المتحرك والساكن'},
    ],
}

SOUNDS = {
    'title': 'أصوات ماكو في العربي',
    'topic': 'p مقابل b، v مقابل f، والحركة القصيرة والطويلة، ونهايات الكلمات',
    'minutes': 10,
    'goal': 'تنطق /p/ و/v/ صح، وتفرّق بين «ship» و«sheep»، وتنطق نهايات الكلمات كاملة.',
    'steps': [
        step(
            '/p/ مش /b/',
            [
                ('pen — Ben', '«pen» /pen/ قلم بـ/p/، و«Ben» /ben/ اسم بـ/b/'),
                ('cap — cab', '«cap» /kæp/ طاقية، «cab» /kæb/ تاكسي'),
                ('park — bark', '«park» /pɑːk/ حديقة، «bark» /bɑːk/ ينبح'),
            ],
            'العربي ما فيه صوت /p/، وهلبا ناس ينطقوه /b/. /p/ تطلع من الشفتين مع نفس قوي، و/b/ بلا نفس. جرّب: حط إيدك قدام فمك، مع /p/ تحس بهوا، ومع /b/ ما تحسش.',
            'أي كلمة تبدأ بصوت /p/؟',
            ['Ben', 'pen', 'van'],
            1,
            '«pen» /pen/ تبدأ بـ/p/، و«Ben» /ben/ بـ/b/، و«van» /væn/ بـ/v/.',
            ['خطأ: «Ben» تبدأ بـ/b/.', 'صح: «pen» تبدأ بـ/p/.', 'خطأ: «van» تبدأ بـ/v/.'],
        ),
        step(
            '/v/ مش /f/',
            [
                ('van — fan', '«van» /væn/ عربة، «fan» /fæn/ مروحة'),
                ('very — ferry', '«very» /ˈveri/ هلبا، «ferry» /ˈferi/ معدية'),
                ('leaf — leave', '«leaf» /liːf/ ورقة، «leave» /liːv/ يخرج'),
            ],
            '/v/ تطلع بين الشفتين والأسنان مع اهتزاز، و/f/ نفس الهوا بلا اهتزاز. العربي فيه /f/ وما فيه /v/، فانتبه: «very» /ˈveri/ مش «fery» /ˈferi/.',
            'أي كلمة فيها صوت /v/؟',
            ['fan', 'van', 'leaf'],
            1,
            '«van» /væn/ فيها /v/ في الأول. «fan» /fæn/ و«leaf» /liːf/ فيهم /f/.',
            ['خطأ: «fan» تبدأ بـ/f/.', 'صح: «van» فيها /v/.', 'خطأ: «leaf» تنتهي بـ/f/.'],
        ),
        step(
            'الحركة القصيرة والطويلة',
            [
                ('ship — sheep', '«ship» /ʃɪp/ سفينة (قصيرة)، «sheep» /ʃiːp/ خروف (طويلة)'),
                ('sit — seat', '«sit» /sɪt/ يقعد (قصيرة)، «seat» /siːt/ كرسي (طويلة)'),
                ('bit — beat', '«bit» /bɪt/ شويّة (قصيرة)، «beat» /biːt/ يغلب (طويلة)'),
            ],
            'الحركة القصيرة /ɪ/ سريعة، والطويلة /iː/ تاخذ وقت أكثر. «ship»/«sheep» و«sit»/«seat» و«bit»/«beat»: الفرق في طول الحركة مش في الحرف، وإذا قصّرتها ولا طوّلتها تطلع كلمة ثانية.',
            'أي كلمة فيها حركة طويلة؟',
            ['ship', 'sheep', 'sit'],
            1,
            '«sheep» /ʃiːp/ فيها /iː/ طويلة، و«ship» /ʃɪp/ و«sit» /sɪt/ فيهم /ɪ/ قصيرة.',
            ['خطأ: «ship» /ʃɪp/ بحركة قصيرة.', 'صح: «sheep» /ʃiːp/ بحركة طويلة.', 'خطأ: «sit» /sɪt/ بحركة قصيرة.'],
        ),
        step(
            'نهايات الكلمات',
            [
                ('He asked me.', '«asked» /ɑːskt/ — تنتهي بـ/skt/'),
                ('Three months.', '«months» /mʌnθs/ — تنتهي بـ/nθs/'),
                ('She works here.', '«works» /wɜːks/ — تنتهي بـ/ks/'),
            ],
            'الإنجليزي يجمع سواكن في آخر الكلمة، والعربي ما يديرش هكي. انطق النهاية كاملة: /skt/ في «asked»، /nθs/ في «months»، /ks/ في «works». لا تسقط الـ/s/ ولا الـ/t/.',
            'أي كلمة نهايتها فيها ساكنين ورا بعض؟',
            ['cat', 'asked', 'book'],
            1,
            '«asked» /ɑːskt/ تنتهي بـ/skt/: ثلاثة سواكن. «cat» /kæt/ و«book» /bʊk/ نهايتهم ساكن واحد.',
            ['خطأ: «cat» /kæt/ نهايتها /t/ بس.', 'صح: «asked» /ɑːskt/ نهايتها /skt/.', 'خطأ: «book» /bʊk/ نهايتها /k/ بس.'],
        ),
    ],
    'words': [
        {'en': 'park', 'ar': 'حديقة عامة', 'example': 'We walk in the park.', 'exAr': 'نتمشوا في الحديقة.', 'category': 'الترفيه'},
        {'en': 'bark', 'ar': 'ينبح', 'example': 'The dog barks at night.', 'exAr': 'الكلب ينبح في الليل.', 'category': 'الحيوانات'},
        {'en': 'cap', 'ar': 'طاقية', 'example': 'He wears a cap.', 'exAr': 'هو لابس طاقية.', 'category': 'التسوّق'},
        {'en': 'cab', 'ar': 'تاكسي', 'example': 'We took a cab to the airport.', 'exAr': 'خذينا تاكسي للمطار.', 'category': 'السفر'},
        {'en': 'van', 'ar': 'عربة', 'example': 'The van is outside.', 'exAr': 'العربة برا.', 'category': 'السفر'},
        {'en': 'fan', 'ar': 'مروحة', 'example': 'Turn on the fan.', 'exAr': 'شغّل المروحة.', 'category': 'البيت'},
        {'en': 'sit', 'ar': 'يقعد', 'example': 'Sit here, please.', 'exAr': 'اقعد هنا، لو سمحت.', 'category': 'أفعال'},
        {'en': 'ship', 'ar': 'سفينة', 'example': 'The ship is in the port.', 'exAr': 'السفينة في الميناء.', 'category': 'السفر'},
    ],
    'listening': {
        'en': 'The ship is at the port. The van is in the park.',
        'ar': 'السفينة في الميناء. العربة في الحديقة.',
    },
    'dialogue': {
        'title': 'نطق الأسماء في التلفون',
        'desc': 'تفرّق بين كلمتين متشابهتين في النطق',
        'lines': [
            ['How do you say this word?', 'كيف تنطق هذي الكلمة؟'],
            ['It is "ship", with a short i.', 'هي «ship» /ʃɪp/، بحركة قصيرة /ɪ/.'],
            ['And "sheep"?', 'و«sheep»؟'],
            ['"Sheep", with a long ee.', '«sheep» /ʃiːp/، بحركة طويلة /iː/.'],
        ],
    },
    'patterns': [
        {'en': 'It is "ship", with a short i.', 'ar': 'هي «ship» /ʃɪp/، بحركة قصيرة /ɪ/.', 'use': 'توضح الفرق في النطق'},
        {'en': 'Say it with a long "ee".', 'ar': 'انطقها بحركة طويلة /iː/.', 'use': 'تصحح نطق حد بلطف'},
    ],
}

NOTE_FIXES = [
    (
        'الأرقام والسن',
        0,
        'أول اثنعش رقم تحفظهم بالسمع. انتبه: «three» /θriː/ فيها صوت /θ/ («ث»)، و«eight» /eɪt/ ما فيها صوت «غ». راجعهم بصوت عالي، الأرقام تُحفظ بالتكرار.',
    ),
    (
        'تهجّي اسمك',
        1,
        'الحرف المكرر تقوله «double»، و«double M» يعني إم مرتين. في التلفون، إذا الحرف يلتبس على اللي يسمع، توضحه بكلمة تبدأ بنفس الحرف: «B as in book»، «P as in Peter».',
    ),
    (
        'الألوان والأشياء',
        1,
        '«this» للقريب و«that» للبعيد. «a» قبل الكلمة اللي تبدأ بصوت ساكن، و«an» قبل الصوت المتحرك: «a book»، «an apple»، «an hour» (حرف «h» في «hour» ما ينطقش: /ˈaʊə(r)/).',
    ),
]

# ---------------------------------------------------------------- English marking
# A run is one English phrase inside Arabic prose: Latin tokens joined by a
# space or by ", " / ": " / " / ", plus the punctuation that closes it.
TOKEN = r"-?[A-Za-z0-9][A-Za-z0-9'’\-/]*"
SEP = r"(?:\s*[/|]\s*|[,;:]\s+|\s+)"
RUN = re.compile(TOKEN + "(?:" + SEP + TOKEN + ")*[.?!…]*")


def protected_spans(text):
    spans = []
    for opener, closer in (('«', '»'), ('{{', '}}')):
        start = 0
        while True:
            i = text.find(opener, start)
            if i < 0:
                break
            j = text.find(closer, i + len(opener))
            if j < 0:
                break
            spans.append((i, j + len(closer)))
            start = j + len(closer)
    for m in re.finditer(r"/[^/\s][^/]{0,14}/", text):
        spans.append((m.start(), m.end()))
    return spans


def inside(pos, spans):
    return any(a <= pos < b for a, b in spans)


def mark_english(text):
    if not re.search(r'[A-Za-z]', text):
        return text
    spans = protected_spans(text)
    found = []
    for m in RUN.finditer(text):
        a, b = m.start(), m.end()
        piece = text[a:b]
        # A single English word that ends an Arabic sentence keeps its full
        # stop outside the marks; a whole phrase keeps it inside.
        if not re.search(r'\s', piece):
            while b > a and text[b - 1] in '.?!…':
                b -= 1
            piece = text[a:b]
        if not re.search(r'[A-Za-z]', piece):
            continue
        if inside(a, spans) or inside(b - 1, spans):
            continue
        if '{{' in piece or '}}' in piece or '«' in piece or '»' in piece:
            continue
        found.append((a, b))
    if not found:
        return text
    found.sort()
    res, last = [], 0
    for a, b in found:
        if a < last:
            continue
        res.append(text[last:a])
        res.append('«' + text[a:b] + '»')
        last = b
    res.append(text[last:])
    return ''.join(res)


PROSE_KEYS = {'goal', 'topic', 'note', 'q', 'why', 'ar', 'exAr', 'use', 'desc'}


def walk_mark(node, key=None):
    if isinstance(node, str):
        return mark_english(node) if key in PROSE_KEYS else node
    if isinstance(node, list):
        return [walk_mark(x, key) for x in node]
    if isinstance(node, dict):
        return {k: walk_mark(v, k) for k, v in node.items()}
    return node


def main():
    path = os.path.join(CONTENT, 'a0.json')
    lv = load(path)
    lessons = lv['lessons']
    by_title = {l['title']: i for i, l in enumerate(lessons)}

    lessons[by_title['الحروف: اسم وصوت']] = LETTERS
    lessons[by_title['أصوات ماكو في العربي']] = SOUNDS
    print('letters + sounds lessons rewritten with IPA')

    fixed = 0
    for title, si, new_note in NOTE_FIXES:
        idx = by_title.get(title)
        if idx is None:
            print('MISSING lesson', title)
            continue
        lessons[idx]['steps'][si]['note'] = new_note
        fixed += 1
    print('notes fixed:', fixed)

    # Dialogue lines keep their Arabic in a bare list, so mark them by hand.
    for l in lessons:
        for line in l['dialogue']['lines']:
            line[1] = mark_english(line[1])

    before = json.dumps(lessons, ensure_ascii=False)
    lessons = [walk_mark(l) for l in lessons]
    after = json.dumps(lessons, ensure_ascii=False)
    print('english marks added:', after.count('«') - before.count('«'))
    lv['lessons'] = lessons

    write_like(path, lv)
    print('written')


if __name__ == '__main__':
    sys.exit(main())
