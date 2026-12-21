#!/usr/bin/env python3
"""One-off content patch for the 2.0 review round (21 Dec 2026).

1. Libyan wording pass: بزاف -> هلبا, الضجة -> الدوشة, غايم -> مغيّم,
   تصنع -> تتعمل, and the small phrase fixes the review listed.
2. Splits the overloaded A0 opener into four lessons and adds the Libyan
   pronunciation lesson (p/v, ship/sheep, word endings).
3. Rewrites C1 lesson 2 (cleft sentences duplicated B2 lesson 7) as
   parallelism / antithesis / tricolon.

Run once: python3 scripts/patch-content-2.0.py
Then:     python3 scripts/gen-production.py
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, 'content', 'levels')


def load(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def style_of(path):
    text = open(path, encoding='utf-8').read()
    second = text.split('\n')[1]
    return len(second) - len(second.lstrip(' ')), text.endswith('\n')


def write_like(path, obj):
    indent, trailing = style_of(path)
    body = json.dumps(obj, ensure_ascii=False, indent=indent)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(body + ('\n' if trailing else ''))


def step(title, examples, note, q, opts, correct, why, whyWrong):
    return {
        'title': title,
        'examples': [{'en': e, 'ar': a} for e, a in examples],
        'note': note,
        'quiz': {'q': q, 'opts': opts, 'correct': correct, 'why': why, 'whyWrong': whyWrong},
    }


def word(en, ar, example, exAr, category):
    return {'en': en, 'ar': ar, 'example': example, 'exAr': exAr, 'category': category}


A0_LETTERS = {
    'title': 'الحروف: اسم وصوت',
    'topic': 'أسماء الحروف وأصواتها، والمتحرك والساكن',
    'minutes': 7,
    'goal': 'تعرف الستة والعشرين حرفاً، وتفرّق بين اسم الحرف وصوته، وتعرف الحروف المتحركة.',
    'steps': [
        step(
            '26 حرفاً: اسم وصوت',
            [
                ('B', 'اسمها «بي»، وصوتها في الكلمة «ب»'),
                ('E', 'اسمها «إي»، وصوتها «إ» قصيرة'),
                ('Y', 'اسمها «واي»، وتنطق «ي» في yes و«آي» في my'),
            ],
            'الإنجليزية فيها 26 حرفاً. اسم الحرف غير صوته: تقول «بي» لما تسمّيه، لكن داخل الكلمة تنطق «ب» زي book. الاسم ثابت ما يتبدلش، والصوت يتبدل شوية على حسب الكلمة اللي هو فيها.',
            'شن الفرق بين اسم الحرف وصوته؟',
            ['الاسم ثابت، والصوت يتبدل على حسب الكلمة', 'الاسم والصوت نفس الحاجة', 'الصوت ثابت، والاسم يتبدل'],
            0,
            'اسم الحرف هو اللي تقوله لما تتهجّى: «بي». وصوته هو اللي تسمعه داخل الكلمة: b في book. الاسم ما يتبدلش، والصوت يتبدل.',
            [
                'صح: الاسم ثابت (بي)، والصوت يتبدل على حسب الكلمة.',
                'خطأ: لو كانوا نفس الحاجة ما احتجناش نفرّقوا بينهم في التهجّي.',
                'خطأ: العكس هو الصح: الاسم ثابت والصوت هو اللي يتبدل.',
            ],
        ),
        step(
            'المتحرك والساكن',
            [
                ('a, e, i, o, u', 'الحروف المتحركة الخمسة'),
                ('cat', 'متحرك واحد (a) وساكنين (c, t)'),
                ('my / happy', 'Y تخدم صوت متحرك في آخر الكلمة'),
            ],
            'الحروف المتحركة خمسة بس: a, e, i, o, u، والباقي واحد وعشرين ساكن. المتحرك هو اللي يعطي الكلمة صوتها الطويل. Y حالة خاصة: ساكن في أول الكلمة (yes)، ومتحرك في آخرها (my, happy).',
            'أي كلمة فيها حرف متحرك واحد بس؟',
            ['cat', 'tree', 'book'],
            0,
            'cat فيها a بس والباقي سواكن. tree فيها e مرتين، وbook فيها o مرتين.',
            [
                'صح: cat فيها متحرك واحد (a) وساكنين (c, t).',
                'خطأ: tree فيها e مرتين، يعني المتحرك مكرر.',
                'خطأ: book فيها متحركين (o و o).',
            ],
        ),
    ],
    'words': [
        word('letter', 'حرف', 'The letter B is easy.', 'الحرف B سهل.', 'كلمات مهمة'),
        word('alphabet', 'الأبجدية', 'The English alphabet has 26 letters.', 'الأبجدية الإنجليزية فيها 26 حرفاً.', 'العمل والدراسة'),
        word('vowel', 'حرف متحرك', 'A, E, I, O and U are vowels.', 'A وE وI وO وU حروف متحركة.', 'كلمات مهمة'),
        word('consonant', 'حرف ساكن', 'B and C are consonants.', 'B وC حروف سواكن.', 'كلمات مهمة'),
        word('sound', 'صوت', 'The sound of B is "b".', 'صوت B هو «ب».', 'كلمات مهمة'),
        word('syllable', 'مقطع', 'The word "letter" has two syllables.', 'كلمة letter فيها مقطعين.', 'العمل والدراسة'),
        word('silent', 'ما ينطقش', 'The "e" in "name" is silent.', 'الـe في name ما تنطقش.', 'كلمات مهمة'),
        word('pronounce', 'ينطق', 'How do you pronounce this word?', 'كيف تنطق هذي الكلمة؟', 'أفعال'),
    ],
    'listening': {
        'en': 'The letter B is a consonant. The letter A is a vowel.',
        'ar': 'الحرف B ساكن. الحرف A متحرك.',
    },
    'dialogue': {
        'title': 'أول حرف في اسمك',
        'desc': 'تسأل على الحروف والمتحرك والساكن',
        'lines': [
            ['How many letters are in the English alphabet?', 'قداش حرف في الأبجدية الإنجليزية؟'],
            ['Twenty-six letters.', 'ستة وعشرين حرفاً.'],
            ['And how many vowels?', 'وقداش حرف متحرك؟'],
            ['Five: a, e, i, o, u.', 'خمسة: a, e, i, o, u.'],
        ],
    },
    'patterns': [
        {'en': 'How many letters are in your name?', 'ar': 'قداش حرف في اسمك؟', 'use': 'تسأل عن عدد الحروف'},
        {'en': 'A is a vowel, and B is a consonant.', 'ar': 'A متحرك، وB ساكن.', 'use': 'تفرّق بين المتحرك والساكن'},
    ],
}

A0_CAPITAL = {
    'title': 'الحرف الكبير والصغير',
    'topic': 'capital وsmall، وأول الجملة والأسماء',
    'minutes': 6,
    'goal': 'تكتب أول الجملة وأسماء الناس والبلاد بحرف كبير، وتعرف علامات الترقيم الأساسية.',
    'steps': [
        step(
            'شكلين لكل حرف',
            [
                ('A / a', 'نفس الحرف، شكل كبير وشكل صغير'),
                ('Ali', 'اسم شخص: يبدأ بحرف كبير'),
                ('teacher', 'اسم عام: كله حروف صغيرة'),
            ],
            'كل حرف له شكلين: كبير (A) وصغير (a). نبداو الجملة بحرف كبير، وأسماء الناس والبلاد والمدن والأيام والشهور بحرف كبير. باقي الكلام صغير.',
            'أي جملة مكتوبة صح؟',
            ['i am from libya.', 'I am from Libya.', 'I Am From Libya.'],
            1,
            'أول الجملة بحرف كبير، واسم البلد بحرف كبير، وباقي الكلمات صغيرة.',
            [
                'خطأ: أول الجملة لازم حرف كبير، وLibya بعد لازم تكون كبيرة.',
                'صح: I كبيرة لأنها أول الجملة، وLibya كبيرة لأنها اسم بلد.',
                'خطأ: تكبير كل الكلمات غلط؛ الإنجليزية تكبّر أول الجملة والأسماء بس.',
            ],
        ),
        step(
            'علامات الترقيم الأساسية',
            [
                ('Where are you from?', 'سؤال: يبدأ بحرف كبير وينتهي بعلامة سؤال'),
                ('I am fine.', 'جملة عادية: تنتهي بنقطة'),
                ('Yes, I am.', 'فاصلة بعد yes، وبعدها نكمل الجملة'),
            ],
            'النقطة (.) تنهي الجملة العادية، وعلامة السؤال (?) تنهي السؤال. الفاصلة (,) وقفة قصيرة: بعد yes وno، وبين عناصر القائمة. الجملة اللي بعد النقطة أو علامة السؤال تبدأ بحرف كبير.',
            'أي جملة ترقيمها صح؟',
            ['where are you from', 'Where are you from?', 'Where are you from.'],
            1,
            'السؤال يبدأ بحرف كبير وينتهي بعلامة سؤال (?)، مش بنقطة.',
            [
                'خطأ: ناقصة علامة السؤال وحرف كبير في الأول.',
                'صح: حرف كبير في الأول وعلامة سؤال في الآخر.',
                'خطأ: النقطة للجملة العادية، مش للسؤال.',
            ],
        ),
    ],
    'words': [
        word('capital', 'حرف كبير', 'Write your name in capital letters.', 'اكتب اسمك بحروف كبيرة.', 'كلمات مهمة'),
        word('uppercase', 'حروف كبيرة', 'Use uppercase for the first letter.', 'استعمل حرف كبير لأول حرف.', 'كلمات مهمة'),
        word('lowercase', 'حروف صغيرة', 'The rest of the word is lowercase.', 'باقي الكلمة حروف صغيرة.', 'كلمات مهمة'),
        word('comma', 'فاصلة', 'Add a comma after "yes".', 'زيد فاصلة بعد yes.', 'كلمات مهمة'),
        word('question mark', 'علامة سؤال', 'Every question ends with a question mark.', 'كل سؤال ينتهي بعلامة سؤال.', 'كلمات مهمة'),
        word('exclamation mark', 'علامة تعجب', 'Use an exclamation mark for strong feelings.', 'استعمل علامة تعجب للمشاعر القوية.', 'كلمات مهمة'),
        word('apostrophe', 'فاصلة علوية', 'Do not forget the apostrophe in "don\'t".', 'ما تنساش الفاصلة العلوية في don\'t.', 'كلمات مهمة'),
        word('full stop', 'نقطة', 'End the sentence with a full stop.', 'انهي الجملة بنقطة.', 'كلمات مهمة'),
    ],
    'listening': {
        'en': 'Libya is a country. Tripoli is its capital.',
        'ar': 'ليبيا بلد. طرابلس عاصمتها.',
    },
    'dialogue': {
        'title': 'نكتب اسمنا في الفورم',
        'desc': 'تكتب اسمك وبلدك بحروف كبيرة صح',
        'lines': [
            ['Can you write your name in capital letters?', 'تقدر تكتب اسمك بحروف كبيرة؟'],
            ['Yes: {{SPELL}}.', 'أي: {{SPELL_AR}}.'],
            ['And your country?', 'وبلدك؟'],
            ['Libya. L-I-B-Y-A.', 'ليبيا. L-I-B-Y-A.'],
        ],
    },
    'patterns': [
        {'en': 'Write it in capital letters, please.', 'ar': 'اكتبه بحروف كبيرة، لو سمحت.', 'use': 'في الفورم والأوراق الرسمية'},
        {'en': 'Start the sentence with a capital letter.', 'ar': 'ابدا الجملة بحرف كبير.', 'use': 'قاعدة الكتابة الأساسية'},
    ],
}

A0_SPELLING = {
    'title': 'تهجّي اسمك',
    'topic': 'تنطق الحروف واحد واحد وتفهم التهجّي في التلفون والاستقبال',
    'minutes': 8,
    'goal': 'تهجّي اسمك حرف حرف، وتفهم لما حد يتهجّى لك اسم، وتستعمل double.',
    'steps': [
        step(
            'حرف حرف',
            [
                ('How do you spell your name?', 'كيف تتهجّى اسمك؟'),
                ('{{SPELL}}', 'الحروف واحد واحد، بوقفة قصيرة بينهم'),
                ('Can you spell that, please?', 'ممكن تتهجّاه، لو سمحت؟'),
            ],
            'لما تعطي اسمك في مكان رسمي، يحتاجوا التهجئة. تنطق أسماء الحروف واحد واحد وتوقف شوية بينهم: «إم» «أو» «إتش». ما تنطقش صوت الحرف، تنطق اسمه.',
            'كيف تسمّي الحرف B؟',
            ['«بي»', '«ب» فقط', '«بيت»'],
            0,
            'اسم الحرف «بي». أما صوته داخل الكلمة فهو «ب»، مثل book.',
            [
                'صح: اسم الحرف «بي»، وهذا اللي تقوله لما تتهجّى.',
                'خطأ: «ب» هو صوت الحرف داخل الكلمة، مش اسمه.',
                'خطأ: «بيت» كلمة كاملة، مش اسم حرف.',
            ],
        ),
        step(
            'double والحرف اللي يلتبس',
            [
                ('double M', 'إم مرتين: M-M'),
                ('B as in book', 'توضح الحرف بكلمة تبدأ بيه'),
                ('P as in Peter', 'في التلفون، الحروف المتشابهة توضحها بكلمة'),
            ],
            'الحرف المكرر تقوله double: double M يعني إم مرتين. في التلفون، إذا الحرف يلتبس على اللي يسمع، توضحه بكلمة تبدأ بنفس الحرف: B as in book، P as in Peter.',
            'كيف تهجّي اسم Salem؟',
            ['S-A-L-E-M', 'S-A-L-M-E', 'A-S-L-E-M'],
            0,
            'Salem: S ثم A ثم L ثم E ثم M. الترتيب هو اللي يفرق، مش الحروف بس.',
            [
                'صح: S-A-L-E-M بالترتيب.',
                'خطأ: بدّلت ترتيب E وM.',
                'خطأ: بدّلت أول حرفين.',
            ],
        ),
    ],
    'words': [
        word('name', 'اسم', 'My name is {{NAME_EN}}.', 'اسمي {{NAME_AR}}.', 'الناس'),
        word('spell', 'يتهجّى', 'Spell your name, please.', 'تهجّى اسمك، لو سمحت.', 'أفعال'),
        word('spelling', 'التهجّي', 'The spelling of Salem is S-A-L-E-M.', 'تهجّي Salem هو S-A-L-E-M.', 'العمل والدراسة'),
        word('word', 'كلمة', 'This word is new.', 'هذي الكلمة جديدة.', 'كلمات مهمة'),
        word('English', 'الإنجليزية', 'I learn English every day.', 'نتعلّم إنجليزي كل يوم.', 'العمل والدراسة'),
        word('clear', 'واضح', 'The sound is clear.', 'الصوت واضح.', 'كلمات مهمة'),
        word('surname', 'لقب', 'My surname is Mansour.', 'لقبي منصور.', 'الناس'),
        word('write down', 'يكتب', 'Write down the name, please.', 'اكتب الاسم، لو سمحت.', 'أفعال'),
    ],
    'listening': {
        'en': 'My surname is Mansour. M-A-N-S-O-U-R.',
        'ar': 'لقبي منصور. إم-إيه-إن-إس-أو-يو-آر.',
    },
    'dialogue': {
        'title': 'تهجّي الاسم في الاستقبال',
        'desc': 'تعطي اسمك في الاستقبال وتتأكد إنه كتبوه صح',
        'lines': [
            ['Good morning. What is your name, please?', 'صباح الخير. شن اسمك، لو سمحت؟'],
            ['My name is {{NAME_EN}}.', 'اسمي {{NAME_AR}}.'],
            ['How do you spell that?', 'كيف تتهجّاه؟'],
            ['{{SPELL}}.', '{{SPELL_AR}}.'],
        ],
    },
    'patterns': [
        {'en': 'How do you spell your name?', 'ar': 'كيف تتهجّى اسمك؟', 'use': 'لما تعطي اسمك في مكان رسمي أو في التلفون'},
        {'en': 'Could you spell that, please?', 'ar': 'ممكن تتهجّاه، لو سمحت؟', 'use': 'لما ما تفهمش اسم حد وتحتاج تكتبه'},
    ],
}

A0_SOUNDS = {
    'title': 'أصوات ماكو في العربي',
    'topic': 'p مقابل b، v مقابل f، والحركة القصيرة والطويلة، ونهايات الكلمات',
    'minutes': 9,
    'goal': 'تنطق p وv صح، وتفرّق بين ship وsheep، وتنطق نهايات الكلمات كاملة.',
    'steps': [
        step(
            'p مش b',
            [
                ('pen — Ben', 'pen قلم بـp، وBen اسم بـb'),
                ('cap — cab', 'cap طاقية، cab تاكسي'),
                ('park — bark', 'park حديقة، bark ينبح'),
            ],
            'العربي ما فيه صوت p، وهلبا ناس ينطقوها b. p تطلع من الشفتين مع نفس قوي، وb بلا نفس. جرّب: حط إيدك قدام فمك، مع p تحس بهوا.',
            'أي كلمة تبدأ بصوت p؟',
            ['Ben', 'pen', 'van'],
            1,
            'pen تبدأ بـp، وBen بـb، وvan بـv.',
            ['خطأ: Ben تبدأ بـb.', 'صح: pen تبدأ بـp.', 'خطأ: van تبدأ بـv.'],
        ),
        step(
            'v مش f',
            [
                ('van — fan', 'van عربة، fan مروحة'),
                ('very — ferry', 'very هلبا، ferry معدية'),
                ('leaf — leave', 'leaf ورقة، leave يخرج'),
            ],
            'v تطلع بين الشفتين والأسنان مع اهتزاز، وf نفس الهوا بلا اهتزاز. العربي فيه f وما فيه v، فانتبه: very مش fery.',
            'أي كلمة فيها صوت v؟',
            ['fan', 'van', 'leaf'],
            1,
            'van فيها v في الأول. fan وleaf فيهم f.',
            ['خطأ: fan تبدأ بـf.', 'صح: van فيها v.', 'خطأ: leaf تنتهي بـf.'],
        ),
        step(
            'الحركة القصيرة والطويلة',
            [
                ('ship — sheep', 'ship سفينة (قصيرة)، sheep خروف (طويلة)'),
                ('sit — seat', 'sit يقعد (قصيرة)، seat كرسي (طويلة)'),
                ('bit — beat', 'bit شويّة (قصيرة)، beat يغلب (طويلة)'),
            ],
            'الحركة القصيرة سريعة، والطويلة تاخذ وقت أكثر. ship/sheep وsit/seat وbit/beat: الفرق في الطول مش في الحرف، وإذا قصّرتها ولا طوّلتها تطلع كلمة ثانية.',
            'أي كلمة فيها حركة طويلة؟',
            ['ship', 'sheep', 'sit'],
            1,
            'sheep فيها ee طويلة، ship وsit فيهم i قصيرة.',
            ['خطأ: ship بحركة قصيرة.', 'صح: sheep بحركة طويلة (ee).', 'خطأ: sit بحركة قصيرة.'],
        ),
        step(
            'نهايات الكلمات',
            [
                ('He asked me.', 'asked تنتهي بـskt'),
                ('Three months.', 'months تنتهي بـnths'),
                ('She works here.', 'works تنتهي بـrks'),
            ],
            'الإنجليزي يجمع سواكن في آخر الكلمة، والعربي ما يديرش هكي. انطق النهاية كاملة: askt، مانثس، ووركس. لا تسقط الـs ولا الـt.',
            'أي كلمة نهايتها فيها ساكنين ورا بعض؟',
            ['cat', 'asked', 'book'],
            1,
            'asked تنتهي بـskt: ثلاثة سواكن. cat وbook نهايتهم ساكن واحد.',
            ['خطأ: cat نهايتها t بس.', 'صح: asked نهايتها skt.', 'خطأ: book نهايتها k بس.'],
        ),
    ],
    'words': [
        word('park', 'حديقة عامة', 'We walk in the park.', 'نتمشوا في الحديقة.', 'الترفيه'),
        word('bark', 'ينبح', 'The dog barks at night.', 'الكلب ينبح في الليل.', 'الحيوانات'),
        word('cap', 'طاقية', 'He wears a cap.', 'هو لابس طاقية.', 'التسوّق'),
        word('cab', 'تاكسي', 'We took a cab to the airport.', 'خذينا تاكسي للمطار.', 'السفر'),
        word('van', 'عربة', 'The van is outside.', 'العربة برا.', 'السفر'),
        word('fan', 'مروحة', 'Turn on the fan.', 'شغّل المروحة.', 'البيت'),
        word('sit', 'يقعد', 'Sit here, please.', 'اقعد هنا، لو سمحت.', 'أفعال'),
        word('ship', 'سفينة', 'The ship is in the port.', 'السفينة في الميناء.', 'السفر'),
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
            ['It is "ship", with a short i.', 'هي ship، بحركة قصيرة.'],
            ['And "sheep"?', 'وsheep؟'],
            ['"Sheep", with a long ee.', 'sheep، بحركة طويلة.'],
        ],
    },
    'patterns': [
        {'en': 'It is "ship", with a short i.', 'ar': 'هي ship، بحركة قصيرة.', 'use': 'توضح الفرق في النطق'},
        {'en': 'Say it with a long "ee".', 'ar': 'انطقها بحركة طويلة.', 'use': 'تصحح نطق حد بلطف'},
    ],
}

C1_PARALLEL = {
    'title': 'التوازي والتباين في الكتابة',
    'topic': 'parallelism و antithesis و tricolon',
    'minutes': 13,
    'goal': 'تبني جملاً متوازية التركيب، وتستخدم التضاد والتثليث لتقوية الحجة.',
    'steps': [
        step(
            'التوازي: نفس الشكل',
            [
                ('The plan is clear, cheap, and fast.', 'الخطة واضحة ورخيصة وسريعة: ثلاث صفات بنفس الشكل'),
                ('She came to listen, to learn, and to argue.', 'جات تسمع، وتتعلم، وتناقش: to + فعل في الثلاثة'),
                ('Reading is easier than writing.', 'القراية أسهل من الكتابة: اسم مقابل اسم'),
            ],
            'التوازي: العناصر اللي في نفس القائمة تكون بنفس الشكل النحوي. لو بدّلت الشكل، الجملة تطلع مكسورة: The plan is clear, cheap, and it is fast — غلط. التوازي يخلي الكتابة أسرع في القراية وأقوى.',
            'أي جملة متوازية؟',
            [
                'The job needs patience, accuracy, and to be careful.',
                'The job needs patience, accuracy, and care.',
                'The job needs patience, accuracy, and being careful.',
            ],
            1,
            'العناصر الثلاثة لازم نفس الشكل: patience, accuracy, care — ثلاث أسماء. الاثنين الباقيين يخلطوا اسم مع فعل.',
            [
                'خطأ: خلط بين أسماء (patience, accuracy) وفعل (to be careful).',
                'صح: الثلاثة أسماء بنفس الشكل.',
                'خطأ: خلط بين أسماء و-ing.',
            ],
        ),
        step(
            'التضاد: فكرتين متقابلتين',
            [
                ('Not because it is easy, but because it is hard.', 'مش لأنه ساهل، بل لأنه صعب'),
                ('Ask what you can do, not what you can get.', 'اسأل شن تقدر تدير، مش شن تقدر تاخذ'),
                ('It sounds simple; in practice, it is not.', 'يبدو ساهل، وفي التطبيق لا'),
            ],
            'التضاد: تحط فكرتين متقابلتين بنفس التركيب عشان الفرق يبان. الأدوات: not ... but، rather than، whereas. تنفع في المقال وفي الحجة، وتخلي موقفك واضح.',
            'أي جملة فيها تضاد؟',
            ['Not cheaper, but faster.', 'Cheaper and faster.', 'Cheaper because it is faster.'],
            0,
            'التضاد يحط فكرتين متقابلتين بنفس التركيب: not ... but. الثانية إضافة، والثالثة سبب.',
            ['صح: not cheaper, but faster — تقابل واضح.', 'خطأ: هذي إضافة، مش تضاد.', 'خطأ: هذي سبب ونتيجة.'],
        ),
        step(
            'التثليث: ثلاث عناصر ورا بعض',
            [
                ('We came, we saw, we changed the plan.', 'جينا، وشوفنا، وبدّلنا الخطة'),
                ('It is faster, cheaper, and safer.', 'أسرع، وأرخص، وأأمن'),
                ('First we listen, then we decide, and finally we act.', 'أول نسمعوا، وبعدها نقرروا، وفي الآخر ننفذوا'),
            ],
            'التثليث: ثلاث عناصر متوازية ورا بعض، تعطي الجملة إيقاع وتخليها تتذكر. استعمله في الختام ولا في النقطة المهمة، مش في كل جملة.',
            'أي جملة فيها تثليث متوازي؟',
            [
                'We planned, we tested, we delivered.',
                'We planned and then we tested the plan and delivered it.',
                'We planned; delivery followed testing.',
            ],
            0,
            'ثلاث جمل قصيرة بنفس التركيب ورا بعض: we + فعل في الماضي.',
            [
                'صح: ثلاث جمل متوازية ورا بعض.',
                'خطأ: طويلة ومكسورة، ما فيهاش إيقاع.',
                'خطأ: تركيبها مختلف، مش متوازي.',
            ],
        ),
    ],
    'words': [
        word('parallel', 'متوازي', 'The two lists should be parallel.', 'القائمتين لازم يكونوا متوازيين.', 'الكتابة'),
        word('rhythm', 'إيقاع', 'The sentence has a good rhythm.', 'الجملة فيها إيقاع مليح.', 'الكتابة'),
        word('balance', 'توازن', 'Keep a balance between the two ideas.', 'خلي توازن بين الفكرتين.', 'الكتابة'),
        word('redundant', 'زايد عن الحاجة', 'The second sentence is redundant.', 'الجملة الثانية زايدة عن الحاجة.', 'الكتابة'),
        word('sentence', 'جملة', 'This sentence is too long.', 'هذي الجملة طويلة هلبا.', 'الكتابة'),
        word('item', 'عنصر', 'Make all three items nouns.', 'خلي الثلاثة عناصر أسماء.', 'الكتابة'),
        word('draft', 'مسودة', 'Send me the first draft.', 'ابعتلي أول مسودة.', 'العمل والدراسة'),
        word('edit', 'يعدّل', 'I need to edit this paragraph.', 'نحتاج نعدّل هذي الفقرة.', 'أفعال'),
    ],
    'listening': {
        'en': 'Good writing is clear, concise, and consistent.',
        'ar': 'الكتابة المليحة واضحة ومختصرة ومتسقة.',
    },
    'dialogue': {
        'title': 'مراجعة نص قبل النشر',
        'desc': 'تناقشوا تركيب الجملة وتوازيها',
        'lines': [
            ['This sentence feels unbalanced.', 'هذي الجملة تركيبها مكسور.'],
            ['Because the list mixes nouns and verbs?', 'لأن القائمة تخلط أسماء وأفعال؟'],
            ['Exactly. Make all three items nouns.', 'بالضبط. خلي الثلاثة أسماء.'],
            ['Then it reads better.', 'توا تتقرا أحسن.'],
        ],
    },
    'patterns': [
        {'en': 'Make the items parallel.', 'ar': 'خلي العناصر متوازية.', 'use': 'مراجعة قائمة أو جملة طويلة'},
        {'en': 'Not because it is easy, but because it is hard.', 'ar': 'مش لأنه ساهل، بل لأنه صعب.', 'use': 'تضاد يوضح موقفك'},
    ],
}

WORDING = [
    (r'بزاف', 'هلبا'),
    (r'الضجة', 'الدوشة'),
    (r'ضجة هلبا', 'دوشة هلبا'),
    (r'غايم', 'مغيّم'),
    (r'تتصنع', 'تتعمل'),
    (r'تصنع في', 'تتعمل في'),
    (r'نعمل تقدم', 'نديروا تقدم'),
    (r'مثل ما توقعنا', 'زي ما توقعنا'),
    (r'المسألة كيفاش، مش إذا', 'المسألة كيف، مش إذا'),
    (r'كيفاش باش يكون اتفاق عادل', 'كيف يكون اتفاق عادل'),
    (r'بس خطر من الخاطر هو فقدان الخصوصية', 'بس الخطر الأساسي هو فقدان الخصوصية'),
    (r'خطر من الخاطر هو فقدان الخصوصية', 'الخطر الأساسي هو فقدان الخصوصية'),
]


def walk_strings(node, fn):
    if isinstance(node, str):
        return fn(node)
    if isinstance(node, list):
        return [walk_strings(x, fn) for x in node]
    if isinstance(node, dict):
        return {k: walk_strings(v, fn) for k, v in node.items()}
    return node


def apply_wording(levels):
    hits = {}
    for pat, rep in WORDING:
        def fn(s, pat=pat, rep=rep):
            new, n = re.subn(pat, rep, s)
            if n:
                hits[pat] = hits.get(pat, 0) + n
            return new
        for name, lv in levels.items():
            for i, lesson in enumerate(lv['lessons']):
                lv['lessons'][i] = walk_strings(lesson, fn)
    return hits


def main():
    paths = {name: os.path.join(CONTENT, name) for name in sorted(os.listdir(CONTENT)) if name.endswith('.json')}
    levels = {name: load(p) for name, p in paths.items()}
    by_id = {lv['id']: name for name, lv in levels.items()}

    hits = apply_wording(levels)
    for pat, n in sorted(hits.items(), key=lambda x: -x[1]):
        print(f'wording  {pat!r}: {n}')

    a0 = levels[by_id['A0']]
    if a0['lessons'][0]['title'] != A0_LETTERS['title']:
        a0['lessons'][0:1] = [A0_LETTERS, A0_CAPITAL, A0_SPELLING, A0_SOUNDS]
        print(f"A0 opener split into 4 lessons; A0 now has {len(a0['lessons'])} lessons")
    else:
        print('A0 opener already patched, skipping')

    c1 = levels[by_id['C1']]
    if c1['lessons'][1]['title'] != C1_PARALLEL['title']:
        c1['lessons'][1] = C1_PARALLEL
        print('C1 lesson 2 rewritten (parallelism instead of cleft sentences)')
    else:
        print('C1 lesson 2 already patched, skipping')

    for name, lv in levels.items():
        write_like(paths[name], lv)
    print('written')


if __name__ == '__main__':
    sys.exit(main())
