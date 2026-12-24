// Firestore sync for signed-in users. Guests stay local (this module is never called).
export const SYNC_FIELDS = ['xp','done','level','levelAt','streak','learned','listenDone','levelDone','reviewDue','hw','name','avatar','dailyMin','lastDay','goalMin','weekLog','dailyDay','sitDone','sitXp','certName','openLevels','introDone','account'];

export function pickProgress(s: any) {
  const o: any = {};
  for (const k of SYNC_FIELDS) if (s && s[k] !== undefined) o[k] = s[k];
  return o;
}

const uni = (a: any, b: any) => Array.from(new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]));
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
  out.name = l.name && l.name !== 'صديقي' ? l.name : (r.name || l.name || 'صديقي');
  out.avatar = l.avatar || r.avatar || '';
  out.certName = l.certName || r.certName || '';
  out.lastDay = l.lastDay || r.lastDay || '';
  out.dailyDay = l.dailyDay || r.dailyDay || '';
  out.goalMin = l.goalMin || r.goalMin || 20;
  out.introDone = !!(l.introDone || r.introDone);
  out.account = l.account || r.account || null;
  return out;
}

const sig = (o: any) => JSON.stringify(pickProgress(o));

export async function startSync(fb: any, uid: string, getLocal: () => any, applyRemote: (p: any) => void) {
  const db = fb.firestore();
  try { await db.enablePersistence({ synchronizeTabs: true }); } catch {}
  const ref = db.collection('users').doc(uid);
  const stamp = () => fb.firestore.FieldValue.serverTimestamp();
  let applying = false;
  let timer: any = null;

  // first sign-in on this device: merge local into the account, never lose progress
  try {
    const snap = await ref.get();
    if (snap && snap.exists) {
      const merged = mergeProgress(getLocal(), snap.data() || {});
      if (sig(merged) !== sig(getLocal())) { applying = true; applyRemote(merged); setTimeout(() => { applying = false; }, 400); }
      await ref.set({ ...pickProgress(merged), updatedAt: stamp() }, { merge: true });
    } else {
      await ref.set({ ...pickProgress(getLocal()), updatedAt: stamp() }, { merge: true });
    }
  } catch {}

  const push = (p: any) => {
    if (applying) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      try { ref.set({ ...pickProgress(p), updatedAt: stamp() }, { merge: true }).catch(() => {}); } catch {}
    }, 1500);
  };

  const unsub = ref.onSnapshot((s: any) => {
    if (!s || !s.exists) return;
    const local = getLocal();
    const merged = mergeProgress(local, s.data() || {});
    if (sig(merged) === sig(local)) return;
    applying = true;
    applyRemote(merged);
    setTimeout(() => { applying = false; }, 400);
  });

  return { push, stop: () => { clearTimeout(timer); try { unsub(); } catch {} } };
}
