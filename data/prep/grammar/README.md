# ملخص القواعد — منهج الإعدادي (كَلِّمْني)

خانة «ملخص القواعد» لكل صف، وكل قاعدة في درسها. ملفات ثابتة، بلا build، وتخدم على نت ضعيف.

## الملفات (تنرفع كما هي على نفس المسارات)

```
data/prep/grammar/prep1.json     ملخصات أولى إعدادي (11 ورقة)
data/prep/grammar/prep2.json     ملخصات ثانية إعدادي (10 أوراق)
data/prep/grammar/prep3.json     ملخصات ثالثة إعدادي (13 ورقة)
data/prep/grammar/index.json     فهرس الدرس ← قواعده (يقراه سكربت الربط)
prep/grammar/index.html          الصفحة المستقلة: /prep/grammar/
assets/grammar/prep-grammar.css  التصميم
assets/grammar/prep-grammar.js   رسم الصفحة من JSON
assets/grammar/prep-grammar-inject.js  سكربت الربط (اختياري)
```

## خطوة الربط (سطر واحد)

في `prep/index.html`، قبل `</head>`:

```html
<script src="/assets/grammar/prep-grammar-inject.js" defer></script>
```

السكربت دفاعي: لو ما لقاش العنصر يتخطى بهدوء، وما يرمي أي خطأ في الكونسول.
يعمل حاجتين:
1. في شاشة الصفوف: يزيد خانة «ملخص القواعد» تحت كروت الصفوف.
2. في صفحة الدرس: يزيد قسم «ملخص القاعدة» بعد قسم «القواعد»، فيه روابط لأوراق الدرس.

للتراجع: احذف السطر. الصفحة `/prep/grammar/` تبقى تخدم ديركت حتى بلا السكربت.

## كيف تزيد قاعدة ولا تعدّل وحدة

عدّل JSON الصف: `rules[]` فيها `id`, `title_en`, `title_ar`, `lesson_id`, `lesson_code`,
`use`, `sections[]`, `notes[]`, `practice[]`. وبعدها شغّل `scripts/build-index.mjs`
باش يتحدّث `index.json`، وإلا قسم الدرس ما يعرفش القاعدة الجديدة.

## ملاحظات

- كل ورقة مربوطة بدرسها: رابط «افتح الدرس» يفتح `/prep/#/<grade>/<unit>/<lesson>` (التطبيق يدعم هذا الشكل).
- `extra` في كل ملف: باقي نقاط القواعد في دروس الصف، مطوية بالوحدة (مولّدة من `data/prep/*.json`).
- الصفحة عربية فصحى، والمصطلح الإنجليزي جنب العربي، والأمثلة بالإنجليزي مع سهم للتحويل.
- ما فيها أي صورة ثقيلة ولا شعار من المصدر: HTML/CSS بس + خط IBM Plex Sans Arabic من `/fonts/`.
