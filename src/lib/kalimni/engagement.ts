import { BASE } from '../../app/base';
// One place for the things that decide when كَلِّمْني is allowed to nudge the learner.
// The site and the Android app share this file, so the rules cannot drift:
//   - a streak survives STREAK_GRACE quiet days and only breaks after that;
//   - the smart reminder fires once per absence, after SMART_GAP_DAYS quiet days;
//   - days are counted in the learner's own calendar (local time), never UTC.
// Only the delivery differs: the app hands the decision to MainActivity's AlarmManager, the site
// uses the Notification API (and falls back to a line inside the page when permission is absent).

export const STREAK_GRACE = 3;
export const SMART_GAP_DAYS = 3;
const ACTIVITY_KEY = 'kalimni:activity';
const NOTIFIED_KEY = 'kalimni:notified';

export const isNativeApp = (): boolean => {
  try {
    const c: any = (window as any).Capacitor;
    return !!(c && typeof c.isNativePlatform === 'function' && c.isNativePlatform());
  } catch {
    return false;
  }
};

/** Local calendar day as yyyy-mm-dd, `offset` days *before* today (dayKey(1) is yesterday). */
export const dayKey = (offset = 0): string => {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  // unpadded on purpose: this is the key the app has always stored in lastDay
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
};

/** How many days ago a stored day key was. 99 when it is missing or older than the window. */
export const gapDays = (fromKey: string, window = STREAK_GRACE + 1): number => {
  if (!fromKey) return 99;
  for (let i = 0; i <= window; i++) if (fromKey === dayKey(i)) return i;
  return 99;
};

/** The streak after activity today: continues across the grace window, otherwise restarts at 1. */
export const nextStreak = (lastDay: string, streak: number): { streak: number; continued: boolean } => {
  const gap = gapDays(lastDay);
  if (gap === 0) return { streak, continued: true };
  return gap <= STREAK_GRACE ? { streak: streak + 1, continued: true } : { streak: 1, continued: false };
};

/** The streak to show: a streak that is past its grace window is already gone. */
export const shownStreak = (lastDay: string, streak: number): number =>
  gapDays(lastDay) <= STREAK_GRACE ? streak : 0;

export const lastActivity = (): number => {
  try { return Number(localStorage.getItem(ACTIVITY_KEY) || 0) || 0; } catch { return 0; }
};

const notifiedFor = (): number => {
  try { return Number(localStorage.getItem(NOTIFIED_KEY) || 0) || 0; } catch { return 0; }
};

const markNotified = (stamp: number) => {
  try { localStorage.setItem(NOTIFIED_KEY, String(stamp)); } catch {}
};

/** Whole local days between two moments. */
export const daysAway = (since: number): number => {
  if (!since) return 0;
  const a = new Date(since);
  a.setHours(0, 0, 0, 0);
  const b = new Date();
  b.setHours(0, 0, 0, 0);
  return Math.round((b.getTime() - a.getTime()) / 86400000);
};

export const SMART_TEXT = {
  title: 'حافظ على الستريك 🔥',
  body: '3 أيام وانت بعيد، درس واحد يكفي ترجّعه.',
};

/**
 * The learner is here. The app lets the native side keep the clock (it must survive the app being
 * closed); the site keeps it in localStorage.
 */
export const recordActivity = (): void => {
  const now = Date.now();
  try { localStorage.setItem(ACTIVITY_KEY, String(now)); localStorage.removeItem(NOTIFIED_KEY); } catch {}
  if (isNativeApp()) {
    try {
      const n: any = (window as any).KalimniNative;
      if (n && typeof n.setActivity === 'function') n.setActivity();
    } catch {}
  }
};

/**
 * Should the smart reminder fire now, and has it already fired for this absence?
 * Native: the alarm does the check, so this returns false (nothing to do in the page).
 */
export const smartReminderDue = (): boolean => {
  if (isNativeApp()) return false;
  const last = lastActivity();
  if (!last) return false;
  if (notifiedFor() === last) return false;
  return daysAway(last) >= SMART_GAP_DAYS;
};

/** Web delivery. Returns false when the page has to show the message itself instead. */
export const showWebNotification = async (title: string, body: string): Promise<boolean> => {
  try {
    if (typeof Notification === 'undefined') return false;
    if (Notification.permission !== 'granted') return false;
    if (!('serviceWorker' in navigator)) return false;
    const reg: any = await navigator.serviceWorker.ready;
    if (!reg || typeof reg.showNotification !== 'function') return false;
    await reg.showNotification(title, { body, icon: BASE + '/icons/icon-192.png', badge: BASE + '/icons/icon-192.png', tag: 'kalimni-streak' });
    markNotified(lastActivity());
    return true;
  } catch {
    return false;
  }
};

export const markSmartShown = (): void => markNotified(lastActivity());

/** Ask for notification permission once, and only when the learner turned a reminder on. */
export const askWebPermission = async (): Promise<boolean> => {
  try {
    if (typeof Notification === 'undefined') return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;
    const p = await Notification.requestPermission();
    return p === 'granted';
  } catch {
    return false;
  }
};
