// Firestore sync for signed-in, verified users. Guests stay local (this module is never called).
export const SYNC_FIELDS = ['xp','done','level','levelAt','streak','learned','listenDone','levelDone','reviewDue','hw','name','avatar','dailyMin','lastDay','goalMin','weekLog','dailyDay','sitDone','sitXp','certName','openLevels','introDone'];

// Firestore rejects map keys holding . / [ ] * `, and hw/reviewDue are keyed by lesson
// titles and word ids ("كان / كانت" is a real lesson). Swap those for full-width twins on the
// way out and back on the way in, so a single title can never fail the whole document.
const KEY_OUT: Record<string, string> = { '.': '\uFF0E', '/': '\uFF0F', '[': '\uFF3B', ']': '\uFF3D', '*': '\uFF0A', '`': '\uFF40' };
const KEY_IN: Record<string, string> = { '\uFF0E': '.', '\uFF0F': '/', '\uFF3B': '[', '\uFF3D': ']', '\uFF0A': '*', '\uFF40': '`' };
const OUT_RE = /[.\/[\]*`]/g;
const IN_RE = /[\uFF0E\uFF0F\uFF3B\uFF3D\uFF0A\uFF40]/g;
const swapKeys = (o: any, map: Record<string, string>, re: RegExp) => {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return o;
  const out: any = {};
  for (const k of Object.keys(o)) out[String(k).replace(re, (c) => map[c] || c)] = o[k];
  return out;
};
const MAP_FIELDS = ['hw', 'reviewDue'];

// «مسار الجمل» بيحفظ تقدّمه في مفاتيح localStorage خاصة بيه (ماشي في حالة التطبيق)،
// فالمزامنة كانت بتفوتها. نقراه ونكتبوه هنا، وندمجوه بالاتحاد/الأكبر مثل باقي التقدّم.
const JOMAL_DONE = 'kalimni:v1:jomal-done';
const JOMAL_WEAK = 'kalimni:v1:jomal-weak';
const JOMAL_INTRO = 'kalimni:v1:jomal-intro';
const jlist = (v: any) => Array.isArray(v) ? Array.from(new Set(v.filter((x: any) => typeof x === 'string'))) : [];
export function readJomal() {
  try {
    return {
      done: jlist(JSON.parse(localStorage.getItem(JOMAL_DONE) || '[]')),
      weak: (JSON.parse(localStorage.getItem(JOMAL_WEAK) || '{}') || {}),
      intro: jlist(JSON.parse(localStorage.getItem(JOMAL_INTRO) || '[]')),
    };
  } catch { return { done: [], weak: {}, intro: [] }; }
}
export function writeJomal(j: any) {
  try {
    localStorage.setItem(JOMAL_DONE, JSON.stringify(jlist(j && j.done)));
    localStorage.setItem(JOMAL_WEAK, JSON.stringify((j && j.weak) || {}));
    localStorage.setItem(JOMAL_INTRO, JSON.stringify(jlist(j && j.intro)));
    // الشاشة المفتوحة تعاود تقرا من التخزين فورًا، بلا ما تحتاج إعادة تحميل
    try { window.dispatchEvent(new Event('kalimni:jomal')); } catch {}
  } catch {}
}
const mergeJomal = (a: any, b: any) => {
  const A = a || {}, B = b || {};
  const weak: Record<string, number> = { ...(A.weak || {}) };
  for (const k of Object.keys(B.weak || {})) weak[k] = Math.max(num(weak[k]), num(B.weak[k]));
  return { done: uni(A.done, B.done), intro: uni(A.intro, B.intro), weak };
};

// «تحدي اللهجة»: أحسن وقت (الأقل) وأحسن دقة (الأعلى) لكل جملة
const TONGUE_KEY = 'kalimni:v1:tongue';
const tongueBook = (v: any) => {
  const o: Record<string, { t: number; a: number }> = {};
  if (v && typeof v === 'object') for (const k of Object.keys(v)) {
    const r = v[k] || {};
    o[k] = { t: num(r.t), a: num(r.a) };
  }
  return o;
};
export function readTongue() {
  try { return tongueBook(JSON.parse(localStorage.getItem(TONGUE_KEY) || '{}')); } catch { return {}; }
}
export function writeTongue(b: any) {
  try { localStorage.setItem(TONGUE_KEY, JSON.stringify(tongueBook(b))); } catch {}
}
const mergeTongue = (a: any, b: any) => {
  const A = tongueBook(a), B = tongueBook(b);
  const out: Record<string, { t: number; a: number }> = { ...A };
  for (const k of Object.keys(B)) {
    const x = A[k] || { t: 0, a: 0 }, y = B[k];
    out[k] = {
      t: x.t && y.t ? Math.min(x.t, y.t) : (x.t || y.t),
      a: Math.max(x.a, y.a),
    };
  }
  return out;
};

export function pickProgress(s: any) {
  const o: any = {};
  for (const k of SYNC_FIELDS) if (s && s[k] !== undefined) o[k] = s[k];
  for (const k of MAP_FIELDS) if (o[k]) o[k] = swapKeys(o[k], KEY_OUT, OUT_RE);
  o.tongue = readTongue();
  const jm = readJomal();
  o.jomal = { done: jm.done, intro: jm.intro, weak: swapKeys(jm.weak, KEY_OUT, OUT_RE) };
  return o;
}

// the document comes back the way it was stored: put the real keys back before merging
export function readProgress(doc: any) {
  const o: any = { ...(doc || {}) };
  for (const k of MAP_FIELDS) if (o[k]) o[k] = swapKeys(o[k], KEY_IN, IN_RE);
  if (o.jomal) o.jomal = { ...o.jomal, weak: swapKeys(o.jomal.weak, KEY_IN, IN_RE) };
  return o;
}

// sorted: the union must be the same list on every device, otherwise two devices keep
// rewriting the document with each other's ordering and never settle.
const uni = (a: any, b: any) => Array.from(new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])])).sort();
const num = (v: any) => (typeof v === 'number' && isFinite(v) ? v : 0);

// Monotonic merge: never loses what either side has.
export function mergeProgress(local: any, remote: any) {
  const l = local || {}, r = remote || {};
  const out: any = { ...l };
  out.xp = Math.max(num(l.xp), num(r.xp));
  out.streak = Math.max(num(l.streak), num(r.streak));
  out.dailyMin = Math.max(num(l.dailyMin), num(r.dailyMin));
  const lAt = num(l.levelAt), rAt = num(r.levelAt);
  out.level = (lAt || rAt) ? ((lAt >= rAt ? (l.level || r.level) : (r.level || l.level)) || null) : (l.level || r.level || null);
  out.levelAt = Math.max(lAt, rAt);
  out.done = uni(l.done, r.done);
  out.learned = uni(l.learned, r.learned);
  out.listenDone = uni(l.listenDone, r.listenDone);
  out.levelDone = uni(l.levelDone, r.levelDone);
  out.sitDone = uni(l.sitDone, r.sitDone);
  out.sitXp = uni(l.sitXp, r.sitXp);
  out.openLevels = uni(l.openLevels, r.openLevels);
  out.hw = { ...(r.hw || {}), ...(l.hw || {}) };
  out.reviewDue = { ...(r.reviewDue || {}), ...(l.reviewDue || {}) };
  out.weekLog = { ...(r.weekLog || {}), ...(l.weekLog || {}) };
  // the name on the account wins: a device that just asked "what should we call you?"
  // must not overwrite the name the learner already has on the other device.
  const rName = r.name && r.name !== 'صديقي' ? r.name : '';
  const lName = l.name && l.name !== 'صديقي' ? l.name : '';
  out.name = rName || lName || l.name || r.name || 'صديقي';
  out.avatar = l.avatar || r.avatar || '';
  out.certName = l.certName || r.certName || '';
  out.lastDay = l.lastDay || r.lastDay || '';
  out.dailyDay = l.dailyDay || r.dailyDay || '';
  out.goalMin = l.goalMin || r.goalMin || 20;
  out.introDone = !!(l.introDone || r.introDone);
  out.jomal = mergeJomal(l.jomal, r.jomal);
  out.tongue = mergeTongue(l.tongue, r.tongue);
  return out;
}

const sig = (o: any) => JSON.stringify(pickProgress(o));

type Status = (state: 'syncing' | 'ok' | 'error', at?: number) => void;

export async function startSync(fb: any, uid: string, getLocal: () => any, applyRemote: (p: any) => void, onStatus?: Status) {
  const db = fb.firestore();
  try { await db.enablePersistence({ synchronizeTabs: true }); } catch {}
  const ref = db.collection('users').doc(uid);
  const stamp = () => fb.firestore.FieldValue.serverTimestamp();
  const status: Status = (st, at) => { try { onStatus && onStatus(st, at); } catch {} };
  let applying = false;
  let timer: any = null;
  let stopped = false;

  const write = async (p: any) => {
    status('syncing');
    try {
      await ref.set({ ...pickProgress(p), updatedAt: stamp() }, { merge: true });
      status('ok', Date.now());
    } catch { status('error'); }
  };

  // first sign-in on this device: merge local into the account, never lose progress
  try {
    const snap = await ref.get();
    if (snap && snap.exists) {
      const remote = readProgress(snap.data() || {});
      const merged = mergeProgress(getLocal(), remote);
      if (sig(merged) !== sig(getLocal())) { applying = true; writeJomal(merged.jomal); applyRemote(merged); setTimeout(() => { applying = false; }, 400); }
      if (sig(merged) !== sig(remote)) await write(merged);
      else status('ok', Date.now());
    } else {
      await write(getLocal());
    }
  } catch { status('error'); }

  const push = (p: any) => {
    if (stopped) return;
    clearTimeout(timer);
    const later = (wait: number) => {
      timer = setTimeout(() => {
        // a remote merge is being applied right now: keep the payload and send it after,
        // otherwise a lesson finished in that window would wait for the next change.
        if (applying) { later(600); return; }
        write(p);
      }, wait);
    };
    later(1500);
  };

  const unsub = ref.onSnapshot((s: any) => {
    if (stopped || !s || !s.exists) return;
    const remote = readProgress(s.data() || {});
    const local = getLocal();
    const merged = mergeProgress(local, remote);
    if (sig(merged) !== sig(local)) {
      applying = true;
      writeJomal(merged.jomal);
      applyRemote(merged);
      setTimeout(() => { applying = false; }, 400);
    }
    // keep the account document monotonic too: anything this device has that the
    // server does not must go back up, otherwise a second device's progress can
    // sit only on one side until that device writes again.
    if (sig(merged) !== sig(remote)) write(merged);
  });

  return { push, stop: () => { stopped = true; clearTimeout(timer); try { unsub(); } catch {} } };
}
