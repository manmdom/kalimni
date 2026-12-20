export type LessonQuiz يعني { q: string; opts: string[]; correct: number; why: string };
export type LessonStep يعني { title: string; examples: { en: string; ar: string }[]; note: string; quiz: LessonQuiz };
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
          why: 'الصبح يعني Good morning. Good night معناها «تصبح على خير» قبل النوم.',
        },
      },
      {
        title: 'عرّف بنفسك',
        examples: [
          { en: "I'm Mohammed.", ar: 'أنا محمد.' },
          { en: 'Nice to meet you.', ar: 'تشرفت بمعرفتك.' },
          { en: 'Where are you from?', ar: 'من وين أنت؟' },
        ],
        note: "I'm يعني I am. بعدها اسمك. الرد على Where are you from? يكون I'm from Libya.",
        quiz: {
          q: 'كيف تسأل واحد من وين هو؟',
          opts: ['Where are you from?', 'How old are you?', 'What is this?'],
          correct: 0,
          why: 'Where are you from? يعني من وين أنت. الثانية تسأل عن العمر والثالثة عن شي.',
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
        note: 'لما تسأل عن العدد تقول How many? — مثال: How many books? يعني كم كتاب؟',
        quiz: {
          q: 'شن معنى seven؟',
          opts: ['ستة', 'سبعة', 'ثمانية'],
          correct: 1,
          why: 'seven يعني سبعة. six يعني ستة، eight يعني ثمانية.',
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
        note: 'I would like يعني نبي، بس بأدب أكثر من I want. كلمة please تخلّي الطلب مؤدب، وحطها في الآخر.',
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
          why: 'Anything else? يعني شي ثاني؟ يسألها البائع أو النادل بعد طلبك.',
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
        note: 'my يعني حقي، your يعني حقك، his يعني حقه، her يعني حقها، our يعني حقنا، their يعني حقهم. تجي قبل الاسم دايماً.',
        quiz: {
          q: 'شن معنى This is my sister؟',
          opts: ['هذي أختي', 'هذا أخوي', 'هذي أمي'],
          correct: 0,
          why: 'sister يعني أخت، و my يعني حقي.',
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
        note: 'How much للسعر (شي واحد). How many للعدد: How many kilos? و one hundred يعني مية.',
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
        note: 'larger يعني أكبر، smaller يعني أصغر. by card يعني بالبطاقة، in cash يعني كاش.',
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
        note: 'ابدأ بـ Excuse me قبل ما تسأل واحد ما تعرفه. Where is يعني وين.',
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
          why: 'opposite يعني قبلة / مقابل.',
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
        note: 'should يعني لازم / الأفضل. twice a day يعني مرتين في اليوم، once يعني مرة.',
        quiz: {
          q: 'شن معنى You should rest؟',
          opts: ['لازم ترتاح', 'تقدر ترتاح', 'ما ترتاحش'],
          correct: 0,
          why: 'should تعني نصيحة قوية: لازم / الأفضل.',
        },
      },
    ],
  },


  'رحلة نهاية الأسبوع': {
    goal: 'تحكي عن رحلة صارت في الماضي بجمل واضحة.',
    steps: [
      {
        title: 'الفعل + ed',
        examples: [
          { en: 'We visited the old city last Saturday.', ar: 'زرنا المدينة القديمة السبت اللي فات.' },
          { en: 'She worked late yesterday.', ar: 'هي خدمت متأخر أمس.' },
          { en: 'They played football on Friday.', ar: 'لعبوا كورة يوم الجمعة.' },
        ],
        note: 'الماضي البسيط المنتظم: نزيد ed على الفعل — visit ← visited، work ← worked، play ← played.',
        quiz: {
          q: 'الماضي من watch؟',
          opts: ['watched', 'watchd', 'watching'],
          correct: 0,
          why: 'نزيد ed على الفعل: watch ← watched.',
        },
      },
      {
        title: 'النفي والسؤال',
        examples: [
          { en: "I didn't visit the museum.", ar: 'ما زرتش المتحف.' },
          { en: 'Did you enjoy the trip?', ar: 'عجبتك الرحلة؟' },
          { en: "We didn't stay long.", ar: 'ما قعدناش طول.' },
        ],
        note: 'في النفي والسؤال نستخدم did + الفعل الأساسي بدون ed: I didn\'t visit، Did you visit?',
        quiz: {
          q: 'اختار الصح: ___ you visit the museum?',
          opts: ['Did', 'Do', 'Was'],
          correct: 0,
          why: 'سؤال الماضي يبدأ بـ Did + الفعل الأساسي.',
        },
      },
    ],
  },

  'في المطار': {
    goal: 'تسجّل الوصول وتطلب خدمة في المطار بجمل قصيرة.',
    steps: [
      {
        title: 'تسجيل الوصول',
        examples: [
          { en: 'May I see your passport?', ar: 'ممكن نشوف جواز سفرك؟' },
          { en: 'Here is my boarding pass.', ar: 'ها هي بطاقة الصعود.' },
          { en: 'Which gate is my flight?', ar: 'أي بوابة رحلتي؟' },
        ],
        note: 'كلمات المطار: passport جواز، boarding pass بطاقة صعود، gate بوابة، luggage شنط. و May I… صيغة مؤدبة.',
        quiz: {
          q: 'شن معنى boarding pass؟',
          opts: ['جواز السفر', 'بطاقة الصعود', 'الشنطة'],
          correct: 1,
          why: 'boarding pass يعني بطاقة الصعود للطيارة.',
        },
      },
      {
        title: 'طلبات وخدمة',
        examples: [
          { en: 'Could you help me with my bag?', ar: 'ممكن تساعدني في شنطتي؟' },
          { en: 'Is the flight delayed?', ar: 'الرحلة متأخرة؟' },
          { en: 'I would like a window seat.', ar: 'نبي كرسي جنب الشباك.' },
        ],
        note: 'Could you… ألطف من Can you. window seat جنب الشباك، aisle seat جنب الممر.',
        quiz: {
          q: 'كيف تطلب كرسي جنب الممر؟',
          opts: ['I would like an aisle seat.', 'I would like a window seat.', 'I would like a gate.'],
          correct: 0,
          why: 'aisle يعني الممر، window يعني الشباك.',
        },
      },
    ],
  },

  'خططي القادمة': {
    goal: 'تفرّق بين خطة مقررة وقرار لحظي، وتحكي عن المستقبل.',
    steps: [
      {
        title: 'going to للخطة',
        examples: [
          { en: 'I am going to travel next month.', ar: 'باش نسافر الشهر الجاي.' },
          { en: 'We are going to study tonight.', ar: 'باش نتعلموا الليلة.' },
          { en: 'She is going to start a course.', ar: 'باش تبدا كورس.' },
        ],
        note: 'going to لخطة مقررة من قبل. will لقرار لحظي أو توقع.',
        quiz: {
          q: 'خطة مقررة — اختار الصح:',
          opts: ['I am going to visit my aunt tomorrow.', 'I will visit my aunt tomorrow maybe.', 'I visiting my aunt tomorrow.'],
          correct: 0,
          why: 'الخطة المقررة تاخذ going to.',
        },
      },
      {
        title: 'will للقرار والتوقع',
        examples: [
          { en: 'I will help you.', ar: 'باش نعاونك.' },
          { en: 'It will rain tomorrow.', ar: 'باش تشتي بكرة.' },
          { en: "I won't be late.", ar: 'ما باش نتأخر.' },
        ],
        note: "will + الفعل الأساسي. النفي won't يعني will not.",
        quiz: {
          q: 'النفي من will؟',
          opts: ["won't", 'will not to', 'not will'],
          correct: 0,
          why: "won't هي الاختصار الصح لـ will not.",
        },
      },
    ],
  },

  'صحة وعافية': {
    goal: 'تعطي نصيحة صحية وتشرح عرض عند الطبيب.',
    steps: [
      {
        title: 'نصيحة بـ should',
        examples: [
          { en: 'You should drink more water.', ar: 'لازم تشرب ماء أكثر.' },
          { en: "You shouldn't eat late.", ar: 'ما ينفعش تاكل متأخر.' },
          { en: 'You should see a doctor.', ar: 'لازم تشوف طبيب.' },
        ],
        note: "should للنصيحة: لازم / الأفضل. shouldn't يعني ما ينفعش. بعدها الفعل بدون to.",
        quiz: {
          q: 'اختار الصح: You ___ see a doctor.',
          opts: ['should', 'should to', 'shoulding'],
          correct: 0,
          why: 'should + الفعل مباشرة، بدون to.',
        },
      },
      {
        title: 'عند الطبيب',
        examples: [
          { en: 'I have had a cough for three days.', ar: 'عندي كحة من ثلاث أيام.' },
          { en: 'It hurts when I move.', ar: 'يعورني كي نتحرك.' },
          { en: 'I feel better today.', ar: 'نحس أحسن اليوم.' },
        ],
        note: 'for + مدة (for three days). since + نقطة بداية (since Monday).',
        quiz: {
          q: 'اختار الصح: I have had it ___ Monday.',
          opts: ['since', 'for', 'from'],
          correct: 0,
          why: 'Monday نقطة بداية، فنستخدم since.',
        },
      },
    ],
  },

  'حكاية قصيرة': {
    goal: 'تربط الأحداث في حكاية واضحة بالترتيب والسبب.',
    steps: [
      {
        title: 'ترتيب الأحداث',
        examples: [
          { en: 'First we arrived, then we checked in.', ar: 'أول وصلنا، وبعدين سجّلنا الدخول.' },
          { en: 'After that, we had dinner.', ar: 'بعدها تعشينا.' },
          { en: 'Finally, we went to bed early.', ar: 'في الآخر رقدنا بكري.' },
        ],
        note: 'روابط الترتيب: first، then، after that، finally. تخلي الحكاية سهلة المتابعة.',
        quiz: {
          q: 'شن معنى finally؟',
          opts: ['في الآخر', 'قبل', 'بعدين'],
          correct: 0,
          why: 'finally يعني في الآخر / أخيراً.',
        },
      },
      {
        title: 'روابط السبب',
        examples: [
          { en: 'We stayed home because it was raining.', ar: 'قعدنا في البيت خاطر كانت تشتي.' },
          { en: 'Although it was late, we kept talking.', ar: 'رغم إنه كان متأخر، بقينا نحكوا.' },
          { en: 'So we decided to leave.', ar: 'فقررنا نمشوا.' },
        ],
        note: 'because يعني خاطر/لأن، although يعني رغم أن، so يعني فـ / لذلك.',
        quiz: {
          q: 'اختار الصح: ___ it was raining, we went out.',
          opts: ['Although', 'Because', 'So'],
          correct: 0,
          why: 'المعنى تناقض (كانت تشتي ومع ذلك خرجنا)، فنستخدم Although.',
        },
      },
    ],
  },

  'خبرتي في العمل': {
    goal: 'تحكي عن خبرتك وشغلك اللي بدا في الماضي وكمّل للحين.',
    steps: [
      {
        title: 'have / has + التصريف الثالث',
        examples: [
          { en: 'I have worked in customer service for three years.', ar: 'خدمت في خدمة العملاء ثلاث سنين.' },
          { en: 'She has finished the report.', ar: 'هي خلّصت التقرير.' },
          { en: 'We have lived here since 2020.', ar: 'سكنا هنا من 2020.' },
        ],
        note: 'المضارع التام: have / has + التصريف الثالث (worked, finished, lived). for + مدة، since + بداية.',
        quiz: {
          q: 'اختار الصح: She ___ the report.',
          opts: ['has finished', 'have finished', 'has finish'],
          correct: 0,
          why: 'مع she نستخدم has + التصريف الثالث.',
        },
      },
      {
        title: 'خبرة وحياة',
        examples: [
          { en: 'Have you ever worked abroad?', ar: 'عمرك خدمت برا؟' },
          { en: 'I have never managed a team.', ar: 'عمري ما درت فريق.' },
          { en: 'I have just started a new job.', ar: 'توا بديت شغل جديد.' },
        ],
        note: 'ever يعني عمرك، never يعني عمرك ما، just يعني توا / للتو. تجي بين have والفعل.',
        quiz: {
          q: 'شن معنى I have never managed a team؟',
          opts: ['عمري ما درت فريق', 'درت فريق قبل', 'باش ندير فريق'],
          correct: 0,
          why: 'never يعني عمرك ما، أي ما صارت لحد الآن.',
        },
      },
    ],
  },

  'عبّر عن رأيك': {
    goal: 'تعطي رأيك بسبب، وتختلف مع الناس باحترام.',
    steps: [
      {
        title: 'رأي مع سبب',
        examples: [
          { en: 'I think remote work is productive.', ar: 'نشوف الشغل من بعيد منتج.' },
          { en: 'In my opinion, the plan is too risky.', ar: 'في رأيي، الخطة فيها مخاطرة كبيرة.' },
          { en: 'The main reason is cost.', ar: 'السبب الأساسي هو التكلفة.' },
        ],
        note: 'I think / In my opinion / I believe تبدأ رأيك، وبعدها السبب: because، the main reason is.',
        quiz: {
          q: 'أدب طريقة تعطي رأي مخالف؟',
          opts: ['You are wrong.', 'I see your point, but I think differently.', 'That is nonsense.'],
          correct: 1,
          why: 'الاعتراف بنقطة الطرف الثاني قبل الاختلاف أسلوب مهني.',
        },
      },
      {
        title: 'توافق واختلاف',
        examples: [
          { en: 'I agree with you.', ar: 'نوافقك.' },
          { en: 'I am not sure about that.', ar: 'مش متأكد من هذا.' },
          { en: 'That is a fair point.', ar: 'هذي نقطة عادلة.' },
        ],
        note: 'I agree موافقة، و I see your point, however… اختلاف مؤدب. however يعني لكن / مع ذلك.',
        quiz: {
          q: 'شن معنى That is a fair point؟',
          opts: ['هذي نقطة عادلة', 'هذا غلط', 'ما فهمتش'],
          correct: 0,
          why: 'fair point يعني نقطة منطقية تستاهل النظر.',
        },
      },
    ],
  },

  'حل مشكلة': {
    goal: 'تتكلم عن الاحتمالات: إذا صار كذا، شن يصير.',
    steps: [
      {
        title: 'الشرط الأول',
        examples: [
          { en: 'If it rains, we will cancel the match.', ar: 'إذا شتت، باش نلغيو الماتش.' },
          { en: 'If you need help, call me.', ar: 'إذا تحتاج مساعدة، عيّط لي.' },
          { en: 'If we leave now, we will arrive early.', ar: 'إذا مشينا توا، باش نوصلوا بكري.' },
        ],
        note: 'الشرط الأول: If + مضارع، وبعدها will + فعل. لحاجة محتملة في المستقبل.',
        quiz: {
          q: 'اختار الصح: If it rains, we ___ the match.',
          opts: ['will cancel', 'cancelled', 'would cancel'],
          correct: 0,
          why: 'الشرط الأول ياخذ will في الجواب.',
        },
      },
      {
        title: 'الشرط الثاني',
        examples: [
          { en: 'If I had more time, I would travel.', ar: 'لو عندي وقت أكثر، كنت نسافر.' },
          { en: 'If I were you, I would apply.', ar: 'لو كنت مكانك، كنت نقدم.' },
          { en: 'We would save money if we cooked at home.', ar: 'كنّا نوّفروا فلوس لو طيبنا في البيت.' },
        ],
        note: 'الشرط الثاني: If + ماضي، وبعدها would + فعل. لحاجة خيالية أو غير محتملة. و If I were you نصيحة مشهورة.',
        quiz: {
          q: 'اختار الصح: If I ___ you, I would apply.',
          opts: ['were', 'am', 'will be'],
          correct: 0,
          why: 'في الشرط الثاني نستخدم were مع I.',
        },
      },
    ],
  },

  'اجتماع فريق': {
    goal: 'تقترح في اجتماع وتوافق أو تعترض بأدب.',
    steps: [
      {
        title: 'اقترح',
        examples: [
          { en: 'I suggest moving the launch to Tuesday.', ar: 'نقترح نأخروا الإطلاق للثلاثاء.' },
          { en: 'Shall we review the timeline?', ar: 'نراجعوا الجدول؟' },
          { en: 'What if we split the tasks?', ar: 'لو قسّمنا المهام؟' },
        ],
        note: 'للاقتراح: I suggest + الفعل + ing، أو Shall we…؟، أو What if we…؟',
        quiz: {
          q: 'اختار الصح: I suggest ___ the meeting.',
          opts: ['postponing', 'to postpone', 'postpone'],
          correct: 0,
          why: 'بعد suggest الفعل يجي + ing.',
        },
      },
      {
        title: 'وافق واعترض',
        examples: [
          { en: 'That works for me.', ar: 'هذا يمشي معايا.' },
          { en: "I am afraid I can't agree.", ar: 'للأسف ما نقدرش نوافق.' },
          { en: 'Let us agree on the next step.', ar: 'خلّينا نتفقوا على الخطوة الجاية.' },
        ],
        note: "That works for me موافقة مهنية. I am afraid I can't agree اعتراض مؤدب.",
        quiz: {
          q: 'شن معنى That works for me؟',
          opts: ['هذا يمشي معايا', 'هذا غلط', 'ما نقدرش'],
          correct: 0,
          why: 'works for me يعني يناسبني / موافق.',
        },
      },
    ],
  },

  'رسالة رسمية': {
    goal: 'تكتب رسالة عمل قصيرة بأسلوب مهني.',
    steps: [
      {
        title: 'بداية ونهاية',
        examples: [
          { en: 'Dear Mr Mansour,', ar: 'السيد منصور المحترم،' },
          { en: 'I am writing to ask about the course.', ar: 'نكتب ليك نسأل على الكورس.' },
          { en: 'Kind regards,', ar: 'مع أطيب التحيات،' },
        ],
        note: 'Dear + الاسم في البداية، Kind regards أو Best regards في النهاية. في الرسمي نتجنب الاختصارات والكلام العامي.',
        quiz: {
          q: 'كيف تبدأ رسالة رسمية؟',
          opts: ['Hey!', 'Dear Mr Mansour,', 'Hi buddy,'],
          correct: 1,
          why: 'Dear + الاسم هي البداية الرسمية.',
        },
      },
      {
        title: 'الطلب بأدب',
        examples: [
          { en: 'Could you please send the details?', ar: 'ممكن ترسل التفاصيل، لو سمحت؟' },
          { en: 'I would appreciate your reply by Thursday.', ar: 'نقدّر ردك قبل الخميس.' },
          { en: 'Please let me know if you need more information.', ar: 'قول لي إذا تحتاج معلومات أكثر.' },
        ],
        note: 'Could you please… و I would appreciate… أسلوب مهني مؤدب، وحدد الموعد بـ by.',
        quiz: {
          q: 'شن معنى by Thursday؟',
          opts: ['الخميس كأقصى حد', 'بعد الخميس', 'يوم الخميس بس'],
          correct: 0,
          why: 'by يعني في موعد أقصاه، يعني قبل أو في الخميس.',
        },
      },
    ],
  },


  'نقاش متوازن': {
    goal: 'تناقش موضوع من ناحيتين، وتوازن بين وجهات النظر.',
    steps: [
      {
        title: 'الربط بين الأفكار',
        examples: [
          { en: 'The plan is cheaper; however, it takes longer.', ar: 'الخطة أرخص؛ مع ذلك، تاخذ وقت أطول.' },
          { en: 'Although the team is small, it delivers fast.', ar: 'رغم إن الفريق صغير، يسلّم بسرعة.' },
          { en: 'We can hire, or on the other hand we can train.', ar: 'نقدروا نوظفوا، أو من ناحية ثانية ندرّبوا.' },
        ],
        note: 'however يعني مع ذلك (تبدا جملة جديدة)، although يعني رغم أن (تربط جملتين)، on the other hand يعني من ناحية ثانية.',
        quiz: {
          q: 'اختار الصح: The plan is cheap; ___, it is slow.',
          opts: ['however', 'although', 'because'],
          correct: 0,
          why: 'however تفصل بين جملتين متعاكستين.',
        },
      },
      {
        title: 'المقارنة',
        examples: [
          { en: 'The first option is faster, whereas the second is safer.', ar: 'الخيار الأول أسرع، بينما الثاني أأمن.' },
          { en: 'Both have advantages.', ar: 'الاثنين فيهم مزايا.' },
          { en: 'Overall, I lean towards the second.', ar: 'بشكل عام، نميل للثاني.' },
        ],
        note: 'whereas يعني بينما (مقارنة مباشرة)، overall يعني بشكل عام، lean towards يعني نميل لـ.',
        quiz: {
          q: 'شن معنى whereas؟',
          opts: ['بينما', 'خاطر', 'رغم أن'],
          correct: 0,
          why: 'whereas تربط مقارنة بين حالتين.',
        },
      },
    ],
  },

  'الإنجليزية المهنية': {
    goal: 'تقدّم عرض قصير وتشارك في اجتماع بأسلوب مهني.',
    steps: [
      {
        title: 'العرض',
        examples: [
          { en: 'Today I will cover three points.', ar: 'اليوم باش نغطي ثلاث نقاط.' },
          { en: 'Let me start with the main finding.', ar: 'خليني نبدا بالنتيجة الأساسية.' },
          { en: 'To sum up, the results are positive.', ar: 'خلاصة القول، النتائج إيجابية.' },
        ],
        note: 'تعبيرات العرض: cover يعني يغطي، main finding يعني النتيجة الأساسية، to sum up يعني خلاصة القول.',
        quiz: {
          q: 'كيف تختم عرض؟',
          opts: ['To sum up, …', 'Hello everyone, …', 'Let me start, …'],
          correct: 0,
          why: 'To sum up تختتم وتلخص.',
        },
      },
      {
        title: 'الاجتماع',
        examples: [
          { en: 'Could we come back to that point?', ar: 'نقدروا نرجعوا للنقطة هذي؟' },
          { en: 'I would like to add one thing.', ar: 'نبي نزيد حاجة وحدة.' },
          { en: 'Let us park that for now.', ar: 'خلّينا نأجلوا هذي توا.' },
        ],
        note: 'park that يعني نأجلوا الموضوع، come back to يعني نرجعوا لـ، add one thing يعني نزيد نقطة.',
        quiz: {
          q: 'شن معنى Let us park that for now؟',
          opts: ['نأجلوا الموضوع توا', 'ننساوه', 'نكمّلوا فيه'],
          correct: 0,
          why: 'park مؤقتاً يعني نأجلوا ونرجعوا له بعدين.',
        },
      },
    ],
  },

  'الأخبار والتحليل': {
    goal: 'تفهم خبر وتحلله بلغة حذرة، وتستخدم المبني للمجهول.',
    steps: [
      {
        title: 'المبني للمجهول',
        examples: [
          { en: 'The report was published yesterday.', ar: 'التقرير تنشر أمس.' },
          { en: 'The decision has been made.', ar: 'القرار اتُخذ.' },
          { en: 'The results will be announced on Monday.', ar: 'النتائج باش تعلن الاثنين.' },
        ],
        note: 'المبني للمجهول: be + التصريف الثالث (was published، has been made، will be announced). نستخدمه لما الفاعل مش مهم أو مش معروف.',
        quiz: {
          q: 'اختار الصح: The decision ___ yesterday.',
          opts: ['was made', 'made', 'was make'],
          correct: 0,
          why: 'be + التصريف الثالث: was made.',
        },
      },
      {
        title: 'تحليل خبر',
        examples: [
          { en: 'According to the report, prices rose by five percent.', ar: 'حسب التقرير، الأسعار زادت خمسة بالمئة.' },
          { en: 'The data suggests a slowdown.', ar: 'البيانات تشير لتباطؤ.' },
          { en: 'It is not clear yet whether costs will fall.', ar: 'مش واضح لحد الآن إذا التكاليف باش تنزل.' },
        ],
        note: 'according to يعني حسب، suggests يعني تشير/توحي، it is not clear yet يعني مش واضح بعد. هذي لغة تحليل حذرة.',
        quiz: {
          q: 'شن معنى According to the report؟',
          opts: ['حسب التقرير', 'ضد التقرير', 'بعد التقرير'],
          correct: 0,
          why: 'according to يعني حسب / نقلاً عن.',
        },
      },
    ],
  },

  'حل الخلافات': {
    goal: 'تختلف مع الناس وتحل خلاف بأسلوب دبلوماسي.',
    steps: [
      {
        title: 'تحفّظ دبلوماسي',
        examples: [
          { en: 'I am not entirely sure that will work.', ar: 'مش متأكد تماماً إنه هذا باش يمشي.' },
          { en: 'There may be a better way.', ar: 'يمكن في طريقة أحسن.' },
          { en: 'We might consider a shorter version.', ar: 'نقدروا نفكروا في نسخة أقصر.' },
        ],
        note: 'may, might, could تخفف الكلام. not entirely sure ألطف من I disagree.',
        quiz: {
          q: 'ألطف طريقة تعترض؟',
          opts: ['That will not work.', 'I am not entirely sure that will work.', 'That is wrong.'],
          correct: 1,
          why: 'التحفظ يخلي الاعتراض مهني وما يجرحش.',
        },
      },
      {
        title: 'نحو حل',
        examples: [
          { en: 'What would you suggest?', ar: 'شن تقترح؟' },
          { en: 'Let us find a middle ground.', ar: 'خلّينا نلقوا حل وسط.' },
          { en: 'Would it be possible to try both?', ar: 'ممكن نجربوا الاثنين؟' },
        ],
        note: 'middle ground يعني حل وسط، would it be possible يعني صيغة مؤدبة جداً للطلب.',
        quiz: {
          q: 'شن معنى middle ground؟',
          opts: ['حل وسط', 'نقطة ضعف', 'قرار نهائي'],
          correct: 0,
          why: 'middle ground يعني أرضية مشتركة / حل وسط.',
        },
      },
    ],
  },

  'اكتب مقالاً': {
    goal: 'تبني فقرة أو مقال قصير بفكرة وأدلة وخاتمة.',
    steps: [
      {
        title: 'بناء الحجة',
        examples: [
          { en: 'This essay argues that remote work raises productivity.', ar: 'هذا المقال يبيّن إن الشغل من بعيد يزيد الإنتاجية.' },
          { en: 'The evidence comes from three studies.', ar: 'الدليل جاي من ثلاث دراسات.' },
          { en: 'Firstly, secondly, finally.', ar: 'أولاً، ثانياً، أخيراً.' },
        ],
        note: 'هيكل المقال: مقدمة فيها الفكرة (argues that)، بعدها أدلة (evidence)، وروابط أولاً/ثانياً/أخيراً.',
        quiz: {
          q: 'كيف تعلن فكرة المقال؟',
          opts: ['This essay argues that…', 'I think maybe…', 'In conclusion…'],
          correct: 0,
          why: 'argues that تعلن الحجة بوضوح في المقدمة.',
        },
      },
      {
        title: 'الخاتمة',
        examples: [
          { en: 'In conclusion, the benefits outweigh the costs.', ar: 'في الختام، المنافع أكثر من التكاليف.' },
          { en: 'The evidence supports this view.', ar: 'الأدلة تدعم هذا الرأي.' },
          { en: 'Further research is needed.', ar: 'محتاجين بحث أكثر.' },
        ],
        note: 'outweigh يعني تفوق / أكثر من، in conclusion يعني في الختام، further research يعني بحث إضافي.',
        quiz: {
          q: 'شن معنى outweigh؟',
          opts: ['تفوق / أكثر من', 'تساوي', 'تقل'],
          correct: 0,
          why: 'outweigh يعني تزن أكثر، أي أهم أو أكبر.',
        },
      },
    ],
  },

  'دقة المعنى': {
    goal: 'تختار كلمة دقيقة، وتفرّق بين التحفظ والتوكيد.',
    steps: [
      {
        title: 'التحفظ',
        examples: [
          { en: 'To some extent, the criticism is fair.', ar: 'إلى حد ما، الانتقاد عادل.' },
          { en: 'It could arguably be seen as a success.', ar: 'يمكن القول إنه نجاح.' },
          { en: 'This is broadly true, with one exception.', ar: 'هذا صحيح بشكل عام، مع استثناء واحد.' },
        ],
        note: 'to some extent يعني إلى حد ما، arguably يعني يمكن القول / بحجة، broadly يعني بشكل عام. التحفظ يعطي دقة.',
        quiz: {
          q: 'شن معنى arguably؟',
          opts: ['يمكن القول / بحجة', 'بالتأكيد', 'مستحيل'],
          correct: 0,
          why: 'arguably تعني أن الكلام قابل للدفاع عنه، مش حقيقة مطلقة.',
        },
      },
      {
        title: 'التوكيد',
        examples: [
          { en: 'The evidence is unequivocal.', ar: 'الدليل قاطع.' },
          { en: 'This is undoubtedly the main factor.', ar: 'هذا بلا شك العامل الأساسي.' },
          { en: 'We must not overlook the risk.', ar: 'ما لازم نغفلوا المخاطرة.' },
        ],
        note: 'unequivocal يعني قاطع، undoubtedly يعني بلا شك، must not overlook يعني ما لازم نغفل. التوكيد لما الدليل قوي.',
        quiz: {
          q: 'شن معنى undoubtedly؟',
          opts: ['بلا شك', 'يمكن', 'تقريباً'],
          correct: 0,
          why: 'undoubtedly يعني بلا أي شك.',
        },
      },
    ],
  },

  'نقاش أكاديمي': {
    goal: 'تقيّم دراسة أو فكرة نقدياً وبتوازن.',
    steps: [
      {
        title: 'التقييم النقدي',
        examples: [
          { en: 'The study has several limitations.', ar: 'الدراسة فيها عدة قيود.' },
          { en: 'The sample size was relatively small.', ar: 'حجم العينة كان صغير نسبياً.' },
          { en: 'The findings may not be generalisable.', ar: 'النتائج يمكن ما تتعممش.' },
        ],
        note: 'limitations يعني قيود، sample size يعني حجم العينة، generalisable يعني قابل للتعميم. هذي لغة نقد أكاديمي محترم.',
        quiz: {
          q: 'شن معنى limitations؟',
          opts: ['قيود', 'نتائج', 'أهداف'],
          correct: 0,
          why: 'limitations يعني الحدود والقيود على الدراسة.',
        },
      },
      {
        title: 'وازن النقد',
        examples: [
          { en: 'Despite these limitations, the argument is compelling.', ar: 'رغم هذي القيود، الحجة قوية.' },
          { en: 'The methodology is sound.', ar: 'المنهجية سليمة.' },
          { en: 'Further research could confirm this.', ar: 'بحث إضافي يمكن يأكد هذا.' },
        ],
        note: 'compelling يعني قوي / مقنع، sound يعني سليم، methodology يعني المنهجية.',
        quiz: {
          q: 'شن معنى sound في هذا السياق؟',
          opts: ['سليم / متين', 'صوت', 'ضعيف'],
          correct: 0,
          why: 'sound هنا صفة: متين وسليم.',
        },
      },
    ],
  },

  'تواصل تنفيذي': {
    goal: 'تتفاوض وتقنع بأسلوب تنفيذي واضح.',
    steps: [
      {
        title: 'التفاوض',
        examples: [
          { en: 'Our bottom line is the deadline.', ar: 'خطنا الأحمر هو الموعد النهائي.' },
          { en: 'We can be flexible on price.', ar: 'نقدروا نكونوا مرنين في السعر.' },
          { en: 'That is a fair trade-off.', ar: 'هذي مقايضة عادلة.' },
        ],
        note: 'bottom line يعني الحد اللي ما نتنازلوش عنه، flexible يعني مرن، trade-off يعني مقايضة.',
        quiz: {
          q: 'شن معنى bottom line؟',
          opts: ['الحد الأدنى اللي ما نتنازلوش عنه', 'آخر سطر', 'السعر'],
          correct: 0,
          why: 'bottom line يعني الحد النهائي في التفاوض.',
        },
      },
      {
        title: 'الإقناع',
        examples: [
          { en: 'This would give us a clear advantage.', ar: 'هذا يعطينا ميزة واضحة.' },
          { en: 'Let me put it in perspective.', ar: 'خليني نوضحها في سياقها.' },
          { en: 'What would it take to move forward?', ar: 'شن يلزمنا باش نكمّلوا؟' },
        ],
        note: 'advantage يعني ميزة، put it in perspective يعني توضيح في السياق، what would it take يعني شن يلزم.',
        quiz: {
          q: 'شن معنى What would it take to move forward؟',
          opts: ['شن يلزمنا باش نكمّلوا؟', 'علاش نكمّلوا؟', 'وقتاش نبداو؟'],
          correct: 0,
          why: 'what would it take يعني شن الشروط المطلوبة.',
        },
      },
    ],
  },

  'تراكيب متقدمة': {
    goal: 'تستخدم جمل وصلية وتراكيب مختصرة وقلب الترتيب.',
    steps: [
      {
        title: 'الجمل الوصلية',
        examples: [
          { en: 'The report, which was published in May, raised concerns.', ar: 'التقرير، اللي تنشر في مايو، أثار قلق.' },
          { en: 'The team that led the project has disbanded.', ar: 'الفريق اللي قاد المشروع تفرّق.' },
          { en: 'The proposal, whose costs were unclear, was rejected.', ar: 'المقترح، اللي تكاليفه ما كانتش واضحة، رُفض.' },
        ],
        note: 'which للأشياء، that للتعريف، whose للملكية. الجملة بين فاصلتين معلومة إضافية.',
        quiz: {
          q: 'اختار الصح: The report ___ was published in May raised concerns.',
          opts: [', which', 'which,', 'who'],
          correct: 0,
          why: 'الجملة الإضافية تنفتح بفاصلة وبعدها which.',
        },
      },
      {
        title: 'الاختزال والقلب',
        examples: [
          { en: 'Having finished the review, we submitted the plan.', ar: 'بعد ما خلّصنا المراجعة، قدّمنا الخطة.' },
          { en: 'Rarely have we seen such growth.', ar: 'نادراً ما شفنا نمو كذا.' },
          { en: 'Not only did costs fall, but quality improved.', ar: 'مش بس التكاليف نزلت، حتى الجودة تحسّنت.' },
        ],
        note: 'Having + التصريف الثالث تختصر «بعد ما». و Rarely / Not only في البداية تقلب ترتيب الفعل: Rarely have we…',
        quiz: {
          q: 'اختار الصح: Rarely ___ such growth.',
          opts: ['have we seen', 'we have seen', 'we seen'],
          correct: 0,
          why: 'بعد Rarely في البداية ينقلب الترتيب: have we seen.',
        },
      },
    ],
  },

  'مشروع الطلاقة': {
    goal: 'تقدّم عرض متكامل وتجاوب على أسئلة الجمهور.',
    steps: [
      {
        title: 'هيكل العرض',
        examples: [
          { en: 'I will begin with the context, then the data, and finish with recommendations.', ar: 'نبدا بالسياق، بعدها البيانات، ونختم بالتوصيات.' },
          { en: 'This slide shows the key trend.', ar: 'هذي الشريحة تبين الاتجاه الأساسي.' },
          { en: 'To conclude, three actions follow.', ar: 'في الختام، ثلاث خطوات تتبع.' },
        ],
        note: 'هيكل: context سياق، data بيانات، recommendations توصيات. key trend يعني الاتجاه الأساسي، to conclude يعني في الختام.',
        quiz: {
          q: 'شن معنى recommendations؟',
          opts: ['توصيات', 'نتائج', 'أسئلة'],
          correct: 0,
          why: 'recommendations يعني التوصيات والاقتراحات.',
        },
      },
      {
        title: 'أسئلة الجمهور',
        examples: [
          { en: 'That is a fair question.', ar: 'هذا سؤال عادل.' },
          { en: 'Let me come back to you on that.', ar: 'خليني نرجعلك في هذي.' },
          { en: 'Does that answer your question?', ar: 'هذا يجاوب سؤالك؟' },
        ],
        note: 'للأسئلة الصعبة: that is a fair question، و let me come back to you يعني نرجعلك بعدين.',
        quiz: {
          q: 'شن معنى Let me come back to you on that؟',
          opts: ['نرجعلك في هذي بعدين', 'ما نعرفش', 'ما نجاوبش'],
          correct: 0,
          why: 'come back to you يعني نرد عليك لاحقاً.',
        },
      },
    ],
  },

};
