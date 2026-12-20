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

  'عائلتي وأصدقائي': {
    goal: 'تتكلم عن عيلتك وأصحابك، وتقول حق مين الشي.',
    steps: [
      {
        title: 'أفراد العيلة',
        examples: [
          { en: 'This is my mother.', ar: 'هذي أمي.' },
          { en: 'He is my brother.', ar: 'هذا أخوي.' },
          { en: 'They are my friends.', ar: 'هذولا أصحابي.' },
        ],
        note: 'my = حقي، your = حقك، his = حقه، her = حقها، our = حقنا، their = حقهم. تجي قبل الاسم دايماً.',
        quiz: {
          q: 'شن معنى This is my sister؟',
          opts: ['هذي أختي', 'هذا أخوي', 'هذي أمي'],
          correct: 0,
          why: 'sister = أخت، و my = حقي.',
        },
      },
      {
        title: "الملكية بـ 's",
        examples: [
          { en: "Ali's car", ar: 'سيارة علي' },
          { en: "my father's phone", ar: 'تلفون أبوي' },
          { en: 'their house', ar: 'بيتهم' },
        ],
        note: "لما يكون الصاحب اسم (مش ضمير) نزيد 's: Ali's car. مع الضمائر (my, his, her) ما نزيدش 's.",
        quiz: {
          q: 'كيف تقول «بيت أحمد»؟',
          opts: ['Ahmed house', "Ahmed's house", "house Ahmed's"],
          correct: 1,
          why: "الصاحب اسم، فنزيد 's على الاسم: Ahmed's house.",
        },
      },
    ],
  },

  'روتيني اليومي': {
    goal: 'تحكي عن يومك، وتقول كم مرة تسوي الشي.',
    steps: [
      {
        title: 'المضارع البسيط',
        examples: [
          { en: 'I wake up at seven.', ar: 'نفيق الساعة سبعة.' },
          { en: 'She works in a hospital.', ar: 'هي تخدم في مستشفى.' },
          { en: 'We study every evening.', ar: 'نتعلّم كل مسا.' },
        ],
        note: 'مع he / she / it نزيد s على الفعل: works, studies, goes. مع I / you / we / they الفعل يبقى زي ما هو.',
        quiz: {
          q: 'اختار الصح: He ___ to work by bus.',
          opts: ['go', 'goes', 'going'],
          correct: 1,
          why: 'مع he نزيد s: goes.',
        },
      },
      {
        title: 'كم مرة؟',
        examples: [
          { en: 'I always drink tea.', ar: 'ديماً نشرب شاي.' },
          { en: 'She sometimes walks to work.', ar: 'بعض المرات تمشي للشغل.' },
          { en: 'We never eat late.', ar: 'عمرنا ما ناكل متأخر.' },
        ],
        note: 'always (ديماً) و usually (غالباً) و sometimes (بعض المرات) و never (عمرك ما) تجي قبل الفعل الأساسي، وبعد فعل be.',
        quiz: {
          q: 'وين مكان usually الصح؟',
          opts: ['قبل الفعل: I usually walk', 'بعد الفعل: I walk usually', 'آخر الجملة: I walk to work usually'],
          correct: 0,
          why: 'ظروف التكرار تجي قبل الفعل الأساسي.',
        },
      },
    ],
  },

  'في السوق': {
    goal: 'تسأل عن السعر والمقاس، وتتفق على الكمية.',
    steps: [
      {
        title: 'السعر',
        examples: [
          { en: 'How much is this jacket?', ar: 'بكم هذي الجاكيت؟' },
          { en: 'It is one hundred dinars.', ar: 'مية دينار.' },
          { en: 'That is expensive.', ar: 'هذا غالي.' },
        ],
        note: 'How much للسعر (شي واحد). How many للعدد: How many kilos? و one hundred = مية.',
        quiz: {
          q: 'كيف تسأل عن سعر تذكرة؟',
          opts: ['How many is the ticket?', 'How much is the ticket?', 'What is the ticket?'],
          correct: 1,
          why: 'السعر نسأل عليه بـ How much.',
        },
      },
      {
        title: 'المقاس والكمية',
        examples: [
          { en: 'Do you have a larger size?', ar: 'عندك مقاس أكبر؟' },
          { en: 'I need two kilos.', ar: 'نبي كيلوين.' },
          { en: 'Can I pay by card?', ar: 'نقدر نخلص بالبطاقة؟' },
        ],
        note: 'larger = أكبر، smaller = أصغر. by card = بالبطاقة، in cash = كاش.',
        quiz: {
          q: 'كيف تقول «نبي ثلاثة كيلو»؟',
          opts: ['I need three kilos.', 'I need three kilo.', 'I need kilos three.'],
          correct: 0,
          why: 'العدد قبل الاسم، والجمع ياخذ s: three kilos.',
        },
      },
    ],
  },

  'اسأل عن الطريق': {
    goal: 'تسأل عن الطريق وتفهم الاتجاهات.',
    steps: [
      {
        title: 'كيف تسأل',
        examples: [
          { en: 'Excuse me, where is the pharmacy?', ar: 'لو سمحت، وين الصيدلية؟' },
          { en: 'How do I get to the old city?', ar: 'كيف نوصل للمدينة القديمة؟' },
          { en: 'Is it far from here?', ar: 'بعيدة من هنا؟' },
        ],
        note: 'ابدأ بـ Excuse me قبل ما تسأل واحد ما تعرفه. Where is = وين.',
        quiz: {
          q: 'أدب طريقة تسأل عن الطريق؟',
          opts: ['Pharmacy where?', 'Excuse me, where is the pharmacy?', 'Give me pharmacy.'],
          correct: 1,
          why: 'Excuse me تفتح الكلام بأدب، وبعدها السؤال كامل.',
        },
      },
      {
        title: 'الاتجاهات',
        examples: [
          { en: 'Turn left at the light.', ar: 'خذ يسار عند الإشارة.' },
          { en: 'It is next to the bank.', ar: 'جنب المصرف.' },
          { en: 'Go straight for ten minutes.', ar: 'امشي على طول عشر دقايق.' },
        ],
        note: 'left يسار، right يمين، straight on طول، next to جنب، opposite قبلة، behind ورا.',
        quiz: {
          q: 'شن معنى It is opposite the bank؟',
          opts: ['جنب المصرف', 'قبلة المصرف', 'ورا المصرف'],
          correct: 1,
          why: 'opposite = قبلة / مقابل.',
        },
      },
    ],
  },

  'موعد عند الطبيب': {
    goal: 'تحجز موعد عند الطبيب وتشرح عرضك ببساطة.',
    steps: [
      {
        title: 'احجز واشرح',
        examples: [
          { en: 'I would like to book an appointment.', ar: 'نبي نحجز موعد.' },
          { en: 'I have a headache.', ar: 'عندي صداع.' },
          { en: 'I have a sore throat.', ar: 'حلقي يعورني.' },
        ],
        note: 'للأعراض نستخدم have: I have a headache / a fever / a cough. وللحلق والأسنان: sore throat, toothache.',
        quiz: {
          q: 'كيف تقول «عندي حرارة»؟',
          opts: ['I have a fever.', 'I am fever.', 'I have fever the.'],
          correct: 0,
          why: 'a قبل الاسم المفرد: a fever.',
        },
      },
      {
        title: 'في العيادة',
        examples: [
          { en: 'How long have you had it?', ar: 'من إمتى وهو معاك؟' },
          { en: 'You should rest and drink water.', ar: 'لازم ترتاح وتشرب ماء.' },
          { en: 'Take this twice a day.', ar: 'خذ هذا مرتين في اليوم.' },
        ],
        note: 'should = لازم / الأفضل. twice a day = مرتين في اليوم، once = مرة.',
        quiz: {
          q: 'شن معنى You should rest؟',
          opts: ['لازم ترتاح', 'تقدر ترتاح', 'ما ترتاحش'],
          correct: 0,
          why: 'should تعني نصيحة قوية: لازم / الأفضل.',
        },
      },
    ],
  },

};
