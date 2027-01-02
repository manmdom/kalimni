# أدوات الذكاء في كَلِّمْني — حالة العمل (Dec 23, 2026)

## المعمار
- `worker/kalimni-ai.js` — Cloudflare Worker: يخبي المفتاح، فيه الـscope lock (الذكاء محصور في محتوى التطبيق)،
  فهرس المحتوى (مولّد من `scripts/build-ai-index.mjs`)، مخططات JSON لكل أداة، وحد 40 ثانية للنداء الخارجي.
  منشور على https://kalimni-ai.abcrainbowclub.workers.dev (حساب Cloudflare: abcrainbowclub).
  secrets: GEMINI_API_KEY (لسه موجود — نشيله)، ALLOWED_ORIGIN.
- `src/lib/kalimni/ai.ts` — العميل: ينادي الـWorker، كاش محلي، حد 15 توليدة/جهاز/يوم، رسائل عربي.
- `src/components/kalimni/AiTools.tsx` — شاشة «أدوات الذكاء» (موقف/كاميرا/محادثة) + كارت الرفض.
- `src/app/app-view.tsx` — تاب `أدوات الذكاء` + `#/tools` + فتح الدرس من كارت الرفض.

## اللي اتأكد
- guard شغال: «اكتبلي كود بايثون» → رفض + توجيه لدرس «تنظيم التقنية» (C1).
- درس حقيقي من Gemini: «Lost and Found» لموقف الشنطة.
- الكاميرا: بيرجع لكن الموديل بيلخبط (تكرار) — يحتاج موديل رؤية أفضل أو thinking أعلى.
- المحادثة: ترجع في ~10 ثواني.

## وقفة إجبارية
شروط Gemini API: 18+ وما ينفعش لتطبيق «likely to be accessed by under-18s». كَلِّمْني تطبيق تعلم عام → Gemini مرفوض.
المرشح البديل: Cloudflare Workers AI (ما فيهاش شرط عمر على المستخدمين، zero retention، no training، فيها موديلات رؤية،
10,000 Neurons/يوم مجاناً). لازم اختبار جودة عربي ليبي قبل الاعتماد.

## بناء وتشغيل
- `node scripts/build-ai-index.mjs` (بعد أي تغيير في المنهج)
- `NEXT_PUBLIC_AI_ENDPOINT=https://kalimni-ai.abcrainbowclub.workers.dev npm run build`
- محلي: `node dev-mock-gemini.mjs` + `node dev-worker.mjs` (يشغّل الـWorker على Node) + `python3 -m http.server 3111 -d /tmp/serve4`
- نشر الـWorker: عبر API بمفتاح مؤقت (يتعمل من لوحة Cloudflare ويتحذف بعدها) — الكود في `worker/kalimni-ai.js`.

## مفتوح
- اختيار المزود البديل + اختبار الجودة.
- مسح مفتاح Gemini من الـWorker وAI Studio.
- ما تنشر (لا gh-pages ولا APK).
