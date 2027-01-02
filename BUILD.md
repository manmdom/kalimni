# بناء كَلِّمْني من المصدر

الفرع `source` هو المصدر الكامل للموقع والتطبيق. فرع `pages-build` فيه الملفات المبنية بس، وما ينبنيش منّو.

## من وين يجي كل شي
| الحاجة | المصدر | ملاحظة |
| --- | --- | --- |
| المنهج (6 مستويات، 180 جملة + كارت عتبة A0) | `content/templates/*.json` | يُولّد `src/app/templates.ts` |
| توليد الأنواع والتحقق | `scripts/build-templates.mjs` | يتحقق من الشكل ويولّد الملف |
| واجهة «مسار الجمل» | `src/components/kalimni/JomalTrack.tsx` | الدرس، «قولها»، الكارت، «شنو تعلمت» |
| التقييم والتسميات | `src/app/assess.ts` | فهمنا كلماتك / ما فهمناش + الكلمات الضعيفة |
| التعرّف الأوفلاين (vosk) | `src/app/offline-asr.ts` + `public/asr/model.part0..3` | الموديل 41 ميغا مقسوم 4 أجزاء |
| الصوت (7798 مقطع) | `scripts/gen-template-audio.py` | ماشي في git: يتولّد بـedge-tts (6 أصوات متبدّلة) |
| الـservice worker | `scripts/pwa.mjs` | يستثني `kalimni-asr` و`kalimni-media` من المسح |
| بناء الموقع | `scripts/pages-build.sh` | هذا هو الأمر الرسمي |
| تطبيق أندرويد | `android/` + `scripts/build-apk.sh` | Capacitor |

## الأمر
```bash
npm ci
python3 -m pip install --user edge-tts
python3 scripts/gen-template-audio.py
node scripts/build-templates.mjs
bash scripts/pages-build.sh
```
الناتج في `out/`: HTML و`_next/` و`asr/` و`audio/`.

## النشر
النشر أوتوماتيكي: أي push على `source` يشغّل `.github/workflows/deploy-pages.yml`، يبني بـ`scripts/pages-build.sh` وينشر على مشروع Cloudflare Pages «kalimni» كـproduction. ما فيهاش خطوة يدوية في الداشبورد.

- الأسرار في إعدادات الريبو: `CLOUDFLARE_API_TOKEN` (صلاحية Account → Cloudflare Pages: Edit) و`CLOUDFLARE_ACCOUNT_ID`.
- الـworkflow يعدّ ملفات `out/` قبل النشر ويفشل بوضوح لو عدّت 20,000 ملف (سقف Cloudflare Pages). البناء الحالي حوالي 8,980 ملف.
- فرع `pages-build` ما بقاش مسار النشر؛ الملفات المبنية تُبنى في الـrunner وتُرفع مباشرة.

## ملاحظات
- الصوت ماشي في git: بعد `npm ci` لازم `gen-template-audio.py` قبل البناء، وإلا `check-audio` يفشل.
- الموديل في `public/asr/` موجود في git، وهو ضروري للتعرّف الأوفلايـن على تلفونات بلا خدمات Google.
