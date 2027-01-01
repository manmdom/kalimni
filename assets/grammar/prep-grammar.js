/* كَلِّمْني — ملخص القواعد: يرسم الصفحة من data/prep/grammar/<grade>.json */
(function () {
  "use strict";
  var GRADES = [
    { id: "prep1", label: "أولى إعدادي", en: "Preparatory 1" },
    { id: "prep2", label: "ثانية إعدادي", en: "Preparatory 2" },
    { id: "prep3", label: "ثالثة إعدادي", en: "Preparatory 3" }
  ];
  var DATA_URL = "/data/prep/grammar/";
  var cache = {};

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function get(obj, path, dflt) {
    var cur = obj, i, parts = path.split(".");
    for (i = 0; i < parts.length; i++) {
      if (cur === null || cur === undefined) return dflt;
      cur = cur[parts[i]];
    }
    return cur === undefined || cur === null ? dflt : cur;
  }
  function parseHash() {
    var raw = String(location.hash || "").replace(/^#\/?/, "");
    var bits = raw.split("/");
    var g = bits[0] || "";
    var ok = false, i;
    for (i = 0; i < GRADES.length; i++) if (GRADES[i].id === g) ok = true;
    return { grade: ok ? g : "prep3", rule: bits[1] || "" };
  }

  function load(grade) {
    if (cache[grade]) return Promise.resolve(cache[grade]);
    return fetch(DATA_URL + grade + ".json", { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (json) {
      cache[grade] = json;
      return json;
    });
  }

  function buildUse(rule) {
    var use = rule.use || {};
    if (!use.ar && !(use.table && use.table.length)) return null;
    var box = el("section", "gr-use");
    box.appendChild(el("h3", null, use.title_ar || "متى نستخدمه؟"));
    var body = el("div", "body");
    if (use.ar) body.appendChild(el("p", null, use.ar));
    if (use.table && use.table.length) {
      var tbl = el("div", "gr-tbl");
      use.table.forEach(function (c) {
        var cell = el("div");
        cell.appendChild(el("b", null, c.ar || ""));
        if (c.form) {
          var f = el("span", "f", c.form);
          cell.appendChild(f);
        }
        tbl.appendChild(cell);
      });
      body.appendChild(tbl);
    }
    box.appendChild(body);
    return box;
  }

  function buildSection(sec, i) {
    var box = el("section", "gr-sec c" + ((i % 6) + 1));
    var head = el("div", "head");
    head.appendChild(el("span", "num", String(sec.n || i + 1)));
    var h = el("h4", null, sec.title_ar || "");
    if (sec.title_en) h.appendChild(el("span", "en", sec.title_en));
    head.appendChild(h);
    box.appendChild(head);
    var body = el("div", "body");
    if (sec.note) body.appendChild(el("p", "note", sec.note));
    if (sec.formula) body.appendChild(el("p", "gr-formula", sec.formula));
    if (sec.items && sec.items.length) {
      var ul = el("ul", "gr-items");
      sec.items.forEach(function (it) {
        var li = el("li");
        if (it.q) li.appendChild(el("span", "q", it.q));
        if (it.a) li.appendChild(el("span", "a", it.a));
        if (!it.a && it.t) li.appendChild(el("span", "q", it.t));
        ul.appendChild(li);
      });
      body.appendChild(ul);
    }
    box.appendChild(body);
    return box;
  }

  function buildNotes(rule) {
    if (!rule.notes || !rule.notes.length) return null;
    var box = el("section", "gr-notes");
    box.appendChild(el("h3", null, rule.notes_title_ar || "ملاحظات مهمة"));
    var ol = el("ol");
    rule.notes.forEach(function (n) {
      var li = el("li");
      li.appendChild(document.createTextNode(n.ar || ""));
      if (n.ex) li.appendChild(el("span", "ex", n.ex));
      ol.appendChild(li);
    });
    box.appendChild(ol);
    return box;
  }

  function buildPractice(rule) {
    if (!rule.practice || !rule.practice.length) return null;
    var box = el("section", "gr-practice");
    box.appendChild(el("h3", null, rule.practice_title_ar || "أمثلة وتمارين"));
    var ul = el("ul");
    rule.practice.forEach(function (p) {
      var li = el("li");
      li.appendChild(el("span", "q", p.q || ""));
      if (p.options && p.options.length) li.appendChild(el("span", "opts", p.options.join("  /  ")));
      if (p.answer) li.appendChild(el("span", "ans", p.answer));
      ul.appendChild(li);
    });
    box.appendChild(ul);
    return box;
  }

  function lessonPath(lessonId) {
    var m = /^(prep[123])-(u\d+)-(l\d+)$/.exec(lessonId || "");
    if (!m) return "";
    return m[1] + "/" + m[1] + "-" + m[2] + "/" + lessonId;
  }

  function buildSheet(rule, grade) {
    var art = el("article", "gr-sheet");
    art.id = grade + "/" + rule.id;
    art.setAttribute("data-rule", rule.id);

    var head = el("header", "gr-head");
    head.appendChild(el("span", "gr-kicker", rule.tag || "Grammar"));
    var ribbon = el("div", "gr-ribbon");
    ribbon.appendChild(el("span", null, rule.title_en || ""));
    head.appendChild(ribbon);
    if (rule.title_ar) head.appendChild(el("p", "gr-sub", rule.title_ar));
    art.appendChild(head);

    var use = buildUse(rule);
    if (use) art.appendChild(use);
    (rule.sections || []).forEach(function (s, i) { art.appendChild(buildSection(s, i)); });
    var notes = buildNotes(rule);
    if (notes) art.appendChild(notes);
    var prac = buildPractice(rule);
    if (prac) art.appendChild(prac);

    if (rule.lesson_id || rule.note_ar) {
      var foot = el("footer", "gr-foot");
      var bits = [];
      if (rule.lesson_code) bits.push("درس " + rule.lesson_code);
      if (rule.lesson_title_ar) bits.push(rule.lesson_title_ar);
      if (bits.length) foot.appendChild(el("span", null, bits.join(" · ")));
      if (rule.note_ar) foot.appendChild(el("span", null, rule.note_ar));
      if (rule.lesson_id) {
        var a = el("a", null, "افتح الدرس");
        a.href = "/prep/#/" + lessonPath(rule.lesson_id);
        a.title = "يفتح الدرس في المنهج";
        foot.appendChild(a);
      }
      art.appendChild(foot);
    }
    return art;
  }

  function buildIndex(rules, grade) {
    var box = el("section", "gr-index");
    box.appendChild(el("h2", null, "فهرس القواعد"));
    box.appendChild(el("p", "hint", "اضغط على أي قاعدة تنزل عليها. كل قاعدة مربوطة بدرسها في المنهج."));
    var ol = el("ol");
    rules.forEach(function (r, i) {
      var li = el("li");
      var a = el("a");
      a.href = "#" + grade + "/" + r.id;
      a.appendChild(el("span", "ix-n", String(i + 1)));
      a.appendChild(el("span", "ix-t", r.title_ar || r.title_en || ""));
      if (r.lesson_code) a.appendChild(el("span", "ix-code", r.lesson_code));
      li.appendChild(a);
      ol.appendChild(li);
    });
    box.appendChild(ol);
    return box;
  }

  function buildExtra(gradeJson) {
    var extra = gradeJson.extra;
    if (!extra || !extra.length) return null;
    var box = el("section", "gr-index gr-extra");
    box.appendChild(el("h2", null, extra_title(gradeJson)));
    box.appendChild(el("p", "hint", "باقي نقاط القواعد اللي في دروس الصف، مرتّبة بالوحدة، وكل وحدة جنب درسها."));
    extra.forEach(function (u) {
      var det = document.createElement("details");
      det.className = "unit";
      var sum = document.createElement("summary");
      sum.appendChild(document.createTextNode("الوحدة " + u.unit + (u.title_ar ? " · " + u.title_ar : "")));
      sum.appendChild(el("span", "cnt", String((u.points || []).length)));
      det.appendChild(sum);
      var ul = el("ul");
      (u.points || []).forEach(function (p) {
        var li = el("li");
        li.appendChild(el("b", null, p.point_ar || ""));
        if (p.lesson_code) li.appendChild(document.createTextNode(" — درس " + p.lesson_code));
        ul.appendChild(li);
      });
      det.appendChild(ul);
      box.appendChild(det);
    });
    return box;
  }

  function extra_title(g) { return "نقاط القواعد الأخرى في " + (g.grade && g.grade.title_ar ? g.grade.title_ar : "الصف"); }


  function jumpTo(id) {
    var tries = 0;
    function go() {
      var target = document.getElementById(id);
      if (!target) return;
      var y = target.getBoundingClientRect().top + (window.pageYOffset || 0) - 66;
      if (y < 0) y = 0;
      window.scrollTo(0, y);
      target.classList.add("gr-hit");
      setTimeout(function () { target.classList.remove("gr-hit"); }, 1800);
    }
    [0, 120, 420, 900].forEach(function (ms) { setTimeout(go, ms); });
  }

  function render() {
    var st = parseHash();
    var wrap = document.getElementById("gr-content");
    var tabs = document.getElementById("gr-grades");
    if (!wrap || !tabs) return;

    tabs.textContent = "";
    GRADES.forEach(function (g) {
      var a = el("a", g.id === st.grade ? "on" : null, g.label);
      a.href = "#" + g.id;
      tabs.appendChild(a);
    });

    wrap.textContent = "";
    wrap.appendChild(el("div", "gr-load", "نحمّلوا ملخصات القواعد…"));

    load(st.grade).then(function (json) {
      wrap.textContent = "";
      var rules = (json.rules || []);
      var gradeTitle = get(json, "grade.title_ar", "");
      if (gradeTitle) document.title = "ملخص القواعد · " + gradeTitle + " · كَلِّمْني";
      if (rules.length) wrap.appendChild(buildIndex(rules, st.grade));
      rules.forEach(function (r) { wrap.appendChild(buildSheet(r, st.grade)); });
      var extra = buildExtra(json);
      if (extra) wrap.appendChild(extra);
      wrap.appendChild(el("p", "gr-end", "كَلِّمْني · ملخص القواعد · " + (gradeTitle || "")));
      if (st.rule) jumpTo(st.grade + "/" + st.rule);
    }).catch(function () {
      wrap.textContent = "";
      var box = el("div", "gr-err");
      box.appendChild(el("p", null, "ما قدرناش نحمّلوا ملخصات هذا الصف."));
      var p2 = el("p", null, "جرّب تعاود الصفحة، ولو النت ضعيف استنى شوية.");
      box.appendChild(p2);
      wrap.appendChild(box);
    });
  }

  window.addEventListener("hashchange", render);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render);
  } else {
    render();
  }
})();
