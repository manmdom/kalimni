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
          why: 'boarding pass = بطاقة الصعود للطيارة.',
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
          why: 'aisle = الممر، window = الشباك.',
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
        note: "will + الفعل الأساسي. النفي won't = will not.",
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
        note: "should للنصيحة: لازم / الأفضل. shouldn't = ما ينفعش. بعدها الفعل بدون to.",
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
          why: 'finally = في الآخر / أخيراً.',
        },
      },
      {
        title: 'روابط السبب',
        examples: [
          { en: 'We stayed home because it was raining.', ar: 'قعدنا في البيت خاطر كانت تشتي.' },
          { en: 'Although it was late, we kept talking.', ar: 'رغم إنه كان متأخر، بقينا نحكوا.' },
          { en: 'So we decided to leave.', ar: 'فقررنا نمشوا.' },
        ],
        note: 'because = خاطر/لأن، although = رغم أن، so = فـ / لذلك.',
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
        note: 'ever = عمرك، never = عمرك ما، just = توا / للتو. تجي بين have والفعل.',
        quiz: {
          q: 'شن معنى I have never managed a team؟',
          opts: ['عمري ما درت فريق', 'درت فريق قبل', 'باش ندير فريق'],
          correct: 0,
          why: 'never = عمرك ما، أي ما صارت لحد الآن.',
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
        note: 'I agree موافقة، و I see your point, however… اختلاف مؤدب. however = لكن / مع ذلك.',
        quiz: {
          q: 'شن معنى That is a fair point؟',
          opts: ['هذي نقطة عادلة', 'هذا غلط', 'ما فهمتش'],
          correct: 0,
          why: 'fair point = نقطة منطقية تستاهل النظر.',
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
          why: 'works for me = يناسبني / موافق.',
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
          why: 'by = في موعد أقصاه، يعني قبل أو في الخميس.',
        },
      },
    ],
  },

};
