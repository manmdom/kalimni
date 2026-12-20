export type LessonQuiz = { q: string; opts: string[]; correct: number; why: string };
export type LessonStep = { title: string; examples: { en: string; ar: string }[]; note: string; quiz: LessonQuiz };
export type LessonContent = { goal: string; steps: LessonStep[] };

export const lessonContent: Record<string, LessonContent> = {
  'الأبجدية الإنجليزية': {
    goal: 'تتعرّف على حروف الإنجليزية وأسمائها، وتكتب أول حرف كبير صح.',
    steps: [
      {
        title: 'الحروف وأسماؤها',
        examples: [
          { en: 'A', ar: 'اسمها «إيه»' },
          { en: 'B', ar: 'اسمها «بي»' },
          { en: 'C', ar: 'اسمها «سي»' },
        ],
        note: 'الإنجليزية فيها ٢٦ حرف: ٢١ ساكن و٥ متحركة (a, e, i, o, u). اسم الحرف غير صوته: B اسمها «بي» لكن صوتها «ب».',
        quiz: {
          q: 'كم حرف في الإنجليزية؟',
          opts: ['٢٤ حرف', '٢٦ حرف', '٢٨ حرف'],
          correct: 1,
          why: '٢٦ حرف، منها ٥ متحركة (a, e, i, o, u) والباقي سواكن.',
        },
      },
      {
        title: 'الحرف الكبير والصغير',
        examples: [
          { en: 'Ali', ar: 'اسم شخص: يبدأ بحرف كبير' },
          { en: 'Libya', ar: 'اسم بلد: يبدأ بحرف كبير' },
          { en: 'teacher', ar: 'اسم عام: حرف صغير' },
        ],
        note: 'كل حرف له شكلين: كبير (A) وصغير (a). نبدأ الجملة وأسماء الناس والبلاد والمدن بحرف كبير، وباقي الكلام صغير.',
        quiz: {
          q: 'أي جملة مكتوبة صح؟',
          opts: ['i am from libya.', 'I am from Libya.', 'I Am From Libya.'],
          correct: 1,
          why: 'أول الجملة واسم البلد بحرف كبير، وباقي الكلمات صغيرة.',
        },
      },
    ],
  },

  'أهلاً وسهلاً': {
    goal: 'تسلّم على الناس حسب الوقت، وتعرّف بنفسك في أول لقاء.',
    steps: [
      {
        title: 'التحية حسب الوقت',
        examples: [
          { en: 'Hello!', ar: 'أهلاً! (أي وقت)' },
          { en: 'Good morning.', ar: 'صباح الخير (من الصبح للظهر)' },
          { en: 'Good evening.', ar: 'مساء الخير (بعد العصر)' },
        ],
        note: 'Hello تنفع أي وقت وفي أي موقف. Good morning من الصبح للظهر، Good evening من بعد العصر لآخر الليل.',
        quiz: {
          q: 'الساعة ٩ الصبح، شن تقول؟',
          opts: ['Good night', 'Good morning', 'Good evening'],
          correct: 1,
          why: 'الصبح = Good morning. Good night معناها «تصبح على خير» قبل النوم.',
        },
      },
      {
        title: 'عرّف بنفسك',
        examples: [
          { en: "I'm Mohammed.", ar: 'أنا محمد.' },
          { en: 'Nice to meet you.', ar: 'تشرفت بمعرفتك.' },
          { en: 'Where are you from?', ar: 'من وين أنت؟' },
        ],
        note: "I'm = I am. بعدها اسمك. الرد على Where are you from? يكون I'm from Libya.",
        quiz: {
          q: 'كيف تسأل واحد من وين هو؟',
          opts: ['Where are you from?', 'How old are you?', 'What is this?'],
          correct: 0,
          why: 'Where are you from? = من وين أنت. الثانية تسأل عن العمر والثالثة عن شي.',
        },
      },
    ],
  },

  'من أنا؟': {
    goal: 'تستخدم I am / you are / he is صح، وتعرّف نفسك بجملة كاملة.',
    steps: [
      {
        title: 'الضمائر مع فعل be',
        examples: [
          { en: 'I am', ar: 'أنا' },
          { en: 'You are', ar: 'أنت' },
          { en: 'He is / She is', ar: 'هو / هي' },
        ],
        note: 'كل ضمير له فعل be: I am, you are, he is, she is, it is, we are, they are. بالإنجليزي لازم تذكر الفعل، حتى لو ما ينقال بنفس الطريقة في الدارجة.',
        quiz: {
          q: 'اختار الصح: I ___ a student.',
          opts: ['am', 'is', 'are'],
          correct: 0,
          why: 'مع I نستخدم am دايماً.',
        },
      },
      {
        title: 'جملة كاملة عن نفسك',
        examples: [
          { en: 'I am a student.', ar: 'أنا طالب.' },
          { en: 'She is a teacher.', ar: 'هي معلمة.' },
          { en: 'They are friends.', ar: 'هم أصدقاء.' },
        ],
        note: 'a قبل الاسم المفرد اللي يبدأ بصوت ساكن: a student, a teacher, a book.',
        quiz: {
          q: 'اختار الصح: She ___ a teacher.',
          opts: ['am', 'is', 'are'],
          correct: 1,
          why: 'مع she و he نستخدم is.',
        },
      },
    ],
  },

  'الأرقام والألوان': {
    goal: 'تعدّ من واحد لعشرة، وتوصف الشي بلونه.',
    steps: [
      {
        title: 'الأرقام من one لـ ten',
        examples: [
          { en: 'one, two, three', ar: 'واحد، اثنين، ثلاثة' },
          { en: 'four, five, six', ar: 'أربعة، خمسة، ستة' },
          { en: 'seven, eight, nine, ten', ar: 'سبعة، ثمانية، تسعة، عشرة' },
        ],
        note: 'لما تسأل عن العدد تقول How many? — مثال: How many books? = كم كتاب؟',
        quiz: {
          q: 'شن معنى seven؟',
          opts: ['ستة', 'سبعة', 'ثمانية'],
          correct: 1,
          why: 'seven = سبعة. six = ستة، eight = ثمانية.',
        },
      },
      {
        title: 'الألوان',
        examples: [
          { en: 'a red car', ar: 'سيارة حمرا' },
          { en: 'a blue book', ar: 'كتاب أزرق' },
          { en: 'a green shirt', ar: 'قميص أخضر' },
        ],
        note: 'اللون (الصفة) يجي قبل الاسم في الإنجليزية: a red car، مش a car red.',
        quiz: {
          q: 'كيف تقول «كتاب أزرق»؟',
          opts: ['a blue book', 'a book blue', 'blue a book'],
          correct: 0,
          why: 'الصفة قبل الاسم: a + blue + book.',
        },
      },
    ],
  },

  'في المقهى': {
    goal: 'تطلب حاجة بأدب، وتسأل عن السعر، وتشكر.',
    steps: [
      {
        title: 'الطلب بأدب',
        examples: [
          { en: 'I would like a coffee, please.', ar: 'نبي قهوة، لو سمحت.' },
          { en: 'Can I have some water?', ar: 'ممكن شوية ماء؟' },
          { en: 'Thank you.', ar: 'شكراً.' },
        ],
        note: 'I would like = نبي، بس بأدب أكثر من I want. كلمة please تخلّي الطلب مؤدب، وحطها في الآخر.',
        quiz: {
          q: 'أدب طريقة للطلب؟',
          opts: ['Give me coffee.', 'I would like a coffee, please.', 'Coffee!'],
          correct: 1,
          why: 'I would like ... please هي الصيغة المؤدبة، والباقي أوامر.',
        },
      },
      {
        title: 'سؤال وجواب في المقهى',
        examples: [
          { en: 'Anything else?', ar: 'شي ثاني؟' },
          { en: "That's all, thank you.", ar: 'هذا كل شي، شكراً.' },
          { en: 'How much is it?', ar: 'بكم؟' },
        ],
        note: "لما يخلص طلبك قل That's all, thank you. واسأل عن السعر بـ How much is it?",
        quiz: {
          q: 'شن معنى Anything else?',
          opts: ['شي ثاني؟', 'بكم؟', 'وين؟'],
          correct: 0,
          why: 'Anything else? = شي ثاني؟ يسألها البائع أو النادل بعد طلبك.',
        },
      },
    ],
  },
};
