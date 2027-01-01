/* كَلِّمْني — ربط «ملخص القواعد» بصفحة المنهج.
   سكربت دفاعي: لو ما لقاش العنصر يتخطى بهدوء، وما يرميش أي خطأ في الكونسول. */
(function () {
  "use strict";
  try {
    var GRAMMAR_PAGE = "/prep/grammar/";
    var INDEX_URL = "/data/prep/grammar/index.json";
    var currentLesson = "";
    var index = null;
    var indexState = 0; // 0 ما بداش، 1 يحمّل، 2 جاهز، 3 فشل

    // 1) نعرفوا أي درس معروض من غير ما نلمسوا كود التطبيق: نراقبوا طلب بيانات الدرس.
    try {
      if (typeof window.fetch === "function" && !window.__kbGrammarFetch) {
        var origFetch = window.fetch;
        window.fetch = function (input) {
          try {
            var url = typeof input === "string" ? input : (input && input.url) || "";
            var m = /\/data\/prep\/(prep[123]-u\d+-l\d+)\.json/.exec(url);
            if (m) currentLesson = m[1];
          } catch (e) { /* تجاهل */ }
          return origFetch.apply(this, arguments);
        };
        window.__kbGrammarFetch = true;
      }
    } catch (e) { /* تجاهل */ }

    function loadIndex() {
      if (indexState === 2 || indexState === 1) return;
      indexState = 1;
      try {
        fetch(INDEX_URL, { cache: "no-cache" }).then(function (r) {
          if (!r.ok) throw new Error("bad status");
          return r.json();
        }).then(function (json) {
          index = json && json.lessons ? json.lessons : {};
          indexState = 2;
          schedule();
        }).catch(function () { indexState = 3; });
      } catch (e) { indexState = 3; }
    }

    function el(tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text) n.textContent = text;
      return n;
    }

    function addStyle() {
      if (document.getElementById("kb-gr-style")) return;
      var st = document.createElement("style");
      st.id = "kb-gr-style";
      st.textContent =
        ".kb-gr-card{margin-top:10px}" +
        ".kb-gr-card h2{margin:0 0 8px;font-size:14px;font-weight:700;display:flex;align-items:center;gap:6px}" +
        ".kb-gr-card h2 .kb-gr-tag{font-size:10px;font-weight:700;letter-spacing:.5px;color:#5145d8;" +
        "background:#f0efff;border:1px solid #e2ddff;border-radius:20px;padding:1px 8px;font-family:Inter,sans-serif}" +
        ".kb-gr-row{display:flex;align-items:center;gap:8px;padding:9px 0;border-bottom:1px dashed #eef0f6}" +
        ".kb-gr-row:last-child{border-bottom:0;padding-bottom:0}" +
        ".kb-gr-row .t{min-width:0;font-size:12.5px;font-weight:600;color:#3f4759;line-height:1.6}" +
        ".kb-gr-row .en{display:block;font-size:11px;font-weight:500;color:#8b90a0;direction:ltr;text-align:right;font-family:Inter,sans-serif}" +
        ".kb-gr-row a{margin-inline-start:auto;flex:0 0 auto;text-decoration:none;font-size:11px;font-weight:600;" +
        "color:#5145d8;background:#f6f4ff;border:1px solid #e6e1ff;border-radius:9px;padding:5px 9px}" +
        ".kb-gr-all{display:flex;align-items:center;gap:6px;justify-content:center;text-decoration:none;" +
        "font-size:12px;font-weight:600;color:#5145d8;background:#f6f4ff;border:1px solid #e6e1ff;" +
        "border-radius:12px;padding:10px;margin-top:10px}" +
        ".kb-gr-grade{display:block;text-decoration:none;background:#fff;border:1px solid #e9ebf2;border-radius:16px;" +
        "padding:14px 16px;box-shadow:0 3px 12px rgba(37,50,83,.05);margin-top:10px}" +
        ".kb-gr-grade b{display:block;font-size:15px;color:#182033}" +
        ".kb-gr-grade span{display:block;font-size:11.5px;color:#626a7b;margin-top:3px;line-height:1.7}";
      (document.head || document.documentElement).appendChild(st);
    }

    function gradeOf(lessonId) {
      var m = /^(prep[123])-/.exec(lessonId || "");
      return m ? m[1] : "";
    }
    var GRADE_NAMES = { prep1: "أولى إعدادي", prep2: "ثانية إعدادي", prep3: "ثالثة إعدادي" };

    // 2) شاشة الصفوف: خانة «ملخص القواعد».
    function injectGradeEntry() {
      var grades = document.querySelector(".prep-grades");
      if (!grades) return;
      if (document.querySelector(".kb-gr-grade")) return;
      addStyle();
      var a = el("a", "kb-gr-grade");
      a.href = GRAMMAR_PAGE;
      a.appendChild(el("b", null, "ملخص القواعد"));
      a.appendChild(el("span", null, "كل قواعد الصفوف الثلاثة: شرح بالعربي، المصطلح الإنجليزي جنبه، مثال لكل حالة، وكل قاعدة مربوطة بدرسها."));
      grades.parentNode.insertBefore(a, grades.nextSibling);
    }

    // 3) صفحة الدرس: قسم «ملخص القاعدة».
    function injectLessonSection() {
      if (!currentLesson || indexState !== 2 || !index) return;
      var rules = index[currentLesson];
      if (!rules || !rules.length) return;
      var cards = document.querySelectorAll(".prep-card");
      var target = null, i;
      for (i = 0; i < cards.length; i++) {
        var h = cards[i].querySelector("h2");
        if (h && String(h.textContent).indexOf("القواعد") !== -1) { target = cards[i]; break; }
      }
      if (!target) return;
      var existing = document.querySelector(".kb-gr-card");
      if (existing) {
        if (existing.getAttribute("data-lesson") === currentLesson) return;
        if (existing.parentNode) existing.parentNode.removeChild(existing);
      }
      addStyle();
      var box = el("section", "prep-card kb-gr-card");
      box.setAttribute("data-lesson", currentLesson);
      var h2 = el("h2");
      h2.appendChild(document.createTextNode("ملخص القاعدة"));
      h2.appendChild(el("span", "kb-gr-tag", "Grammar"));
      box.appendChild(h2);
      rules.forEach(function (r) {
        var row = el("div", "kb-gr-row");
        var t = el("div", "t");
        t.appendChild(document.createTextNode(r.title_ar || r.title_en || ""));
        if (r.title_en) t.appendChild(el("span", "en", r.title_en));
        row.appendChild(t);
        var a = el("a", null, "افتح الملخص");
        a.href = GRAMMAR_PAGE + "#" + gradeOf(currentLesson) + "/" + r.id;
        row.appendChild(a);
        box.appendChild(row);
      });
      var all = el("a", "kb-gr-all", "كل قواعد " + (GRADE_NAMES[gradeOf(currentLesson)] || "الصف"));
      all.href = GRAMMAR_PAGE + "#" + gradeOf(currentLesson);
      box.appendChild(all);
      target.parentNode.insertBefore(box, target.nextSibling);
    }

    var pending = false;
    function run() {
      pending = false;
      try { injectGradeEntry(); } catch (e) { /* تجاهل */ }
      try { injectLessonSection(); } catch (e) { /* تجاهل */ }
    }
    function schedule() {
      if (pending) return;
      pending = true;
      setTimeout(run, 220);
    }

    try {
      loadIndex();
      var mo = new MutationObserver(function () { schedule(); });
      mo.observe(document.documentElement, { childList: true, subtree: true });
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", schedule);
      } else {
        schedule();
      }
      window.addEventListener("hashchange", function () { setTimeout(schedule, 350); });
    } catch (e) { /* تجاهل */ }
  } catch (e) { /* تجاهل: السكربت ما يكسرش الصفحة */ }
})();
