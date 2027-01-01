/* كَلِّمْني — مشغّل فيديوهات دروس المنهج
   يحقن قسم «فيديو الدرس» جوّا صفحة الدرس. الفيديو ما يتحمّلش (iframe) إلا كي يضغط المستخدم.
   البيانات: /data/prep/videos.json */
(function () {
  'use strict';
  if (window.__pvLoaded) return;
  window.__pvLoaded = 1;

  var SCRIPT = document.currentScript || (function () {
    var s = document.getElementsByTagName('script');
    return s[s.length - 1];
  })();
  var DATA_URL;
  try {
    DATA_URL = new URL('../data/prep/videos.json', SCRIPT.src).href;
  } catch (e) {
    DATA_URL = '/data/prep/videos.json';
  }

  var data = null, dataP = null, current = null, pending = false;

  var CSS = [
    '.pv-card{padding-bottom:12px}',
    '.pv-card h2{display:flex;align-items:center;gap:7px}',
    '.pv-card h2 svg{width:15px;height:15px;color:var(--primary,#5145d8)}',
    '.pv-stage{position:relative;width:100%;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#0b0b12;border:1px solid var(--line,#e9ebf2)}',
    '.pv-stage iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}',
    '.pv-facade{position:absolute;inset:0;display:block;width:100%;height:100%;padding:0;margin:0;border:0;background:#0b0b12;cursor:pointer;font-family:inherit}',
    '.pv-facade img{width:100%;height:100%;object-fit:cover;display:block;opacity:.88;transition:opacity .18s}',
    '.pv-facade:hover img,.pv-facade:focus-visible img{opacity:1}',
    '.pv-play{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none}',
    '.pv-play i{width:58px;height:58px;border-radius:50%;background:rgba(81,69,216,.95);color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 24px rgba(0,0,0,.4)}',
    '.pv-play svg{width:24px;height:24px;margin-inline-start:3px}',
    '.pv-meta{position:absolute;inset-inline-start:9px;bottom:9px;background:rgba(0,0,0,.74);color:#fff;font-size:11px;font-weight:600;padding:3px 9px;border-radius:20px;max-width:calc(100% - 18px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.pv-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}',
    '.pv-chip{flex:0 0 auto;border:1px solid var(--line,#e9ebf2);background:transparent;color:var(--muted,#626a7b);border-radius:20px;padding:6px 11px;font-size:11px;font-weight:600;cursor:pointer;font-family:inherit;line-height:1.5}',
    '.pv-chip:hover{border-color:#cfc9ff;color:var(--primary,#5145d8)}',
    '.pv-chip.on{background:var(--primary,#5145d8);border-color:var(--primary,#5145d8);color:#fff}',
    '.pv-hint{margin:9px 0 0;font-size:11px;color:var(--muted,#626a7b);line-height:1.6}'
  ].join('');

  function injectCSS() {
    if (document.getElementById('pv-css')) return;
    var st = document.createElement('style');
    st.id = 'pv-css';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function lessonId() {
    var h = (location.hash || '').replace(/^#\/?/, '').split('/').filter(Boolean);
    return h.length >= 3 ? h[2] : '';
  }

  function loadData() {
    if (!dataP) {
      dataP = fetch(DATA_URL, { cache: 'force-cache' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { data = d; return d; })
        .catch(function () { return null; });
    }
    return dataP;
  }

  function fmt(d) {
    d = parseInt(d, 10) || 0;
    if (!d) return '';
    var m = Math.floor(d / 60), s = d % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function label(v) {
    var t = v.ch || '';
    if (v.label) return t + ' — ' + v.label;
    if (v.part) return t + ' — الجزء ' + v.part;
    return t;
  }

  function thumb(v) {
    return 'https://i.ytimg.com/vi/' + v.v + '/hqdefault.jpg';
  }

  function play(stage, v) {
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + v.v +
      '?autoplay=1&rel=0&modestbranding=1&playsinline=1&hl=ar';
    f.title = (v.title || 'فيديو الدرس');
    f.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
    f.setAttribute('allowfullscreen', '');
    f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    f.setAttribute('loading', 'lazy');
    stage.textContent = '';
    stage.appendChild(f);
  }

  function facade(stage, v, onPlay) {
    stage.textContent = '';
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'pv-facade';
    b.setAttribute('aria-label', 'شغّل الفيديو: ' + label(v));

    var img = document.createElement('img');
    img.src = thumb(v);
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    b.appendChild(img);

    var pw = document.createElement('span');
    pw.className = 'pv-play';
    pw.innerHTML = '<i><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></i>';
    b.appendChild(pw);

    var meta = document.createElement('span');
    meta.className = 'pv-meta';
    var d = fmt(v.dur);
    meta.textContent = label(v) + (d ? ' · ' + d : '');
    b.appendChild(meta);

    b.addEventListener('click', function () { play(stage, v); onPlay && onPlay(); });
    stage.appendChild(b);
  }

  function build(id, vids) {
    var card = document.createElement('section');
    card.className = 'prep-card pv-card';
    card.setAttribute('data-lesson', id);

    var h = document.createElement('h2');
    h.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m10 9 5 3-5 3z"/></svg><span>فيديو الدرس</span>';
    card.appendChild(h);

    var stage = document.createElement('div');
    stage.className = 'pv-stage';
    card.appendChild(stage);

    facade(stage, vids[0]);

    if (vids.length > 1) {
      var chips = document.createElement('div');
      chips.className = 'pv-chips';
      vids.forEach(function (v, k) {
        var c = document.createElement('button');
        c.type = 'button';
        c.className = 'pv-chip' + (k === 0 ? ' on' : '');
        c.textContent = label(v);
        c.addEventListener('click', function () {
          Array.prototype.forEach.call(chips.children, function (x) { x.classList.remove('on'); });
          c.classList.add('on');
          facade(stage, v);
        });
        chips.appendChild(c);
      });
      card.appendChild(chips);
    }

    var hint = document.createElement('p');
    hint.className = 'pv-hint';
    hint.textContent = 'الفيديو من يوتيوب — ما يتحمّلش إلا كي تضغط ▶، باش ما يثقلش الدرس على النت الضعيف.';
    card.appendChild(hint);

    return card;
  }

  function mount() {
    injectCSS();
    var wrap = document.querySelector('main.prep-wrap');
    var nav = wrap && wrap.querySelector('.prep-nav');
    var card = wrap && wrap.querySelector('.pv-card');
    var id = lessonId();

    if (!wrap || !nav || !id) {
      if (card) card.parentNode.removeChild(card);
      current = null;
      return;
    }
    if (card && card.getAttribute('data-lesson') === id && current === id) {
      if (nav.nextElementSibling !== card) nav.parentNode.insertBefore(card, nav.nextSibling);
      return;
    }

    if (!data) {
      loadData().then(function () { current = null; schedule(); });
      return;
    }
    var vids = data.lessons && data.lessons[id];
    if (!vids || !vids.length) {
      if (card) card.parentNode.removeChild(card);
      current = id;
      return;
    }
    var el = build(id, vids);
    if (card) card.parentNode.replaceChild(el, card);
    else nav.parentNode.insertBefore(el, nav.nextSibling);
    current = id;
  }

  function schedule() {
    if (pending) return;
    pending = true;
    setTimeout(function () { pending = false; mount(); }, 50);
  }

  try {
    new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
  window.addEventListener('hashchange', function () { current = null; schedule(); });
  window.addEventListener('popstate', function () { current = null; schedule(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedule);
  else schedule();
})();
