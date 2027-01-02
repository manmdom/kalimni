// One tiny bus between the app screens and the 3D mascot.
// Screens call emitMascot('cheer') / emitMascot('celebrate') from anywhere
// (lesson finished, XP gained, daily goal done) and the hero bubble + the
// three.js mascot both react, so the character always matches what happened.

export type MascotState =
  | 'idle' | 'greet' | 'cheer' | 'oops' | 'celebrate' | 'achievement' | 'talk' | 'scroll' | 'press';

export type MascotMoment = { state: MascotState; line: string; at: number };

// Short, everyday Libyan Arabic. One line per moment, picked by day so it is
// not the same sentence every single time.
export const MASCOT_LINES: Record<MascotState, string[]> = {
  idle: [],
  greet: [
    'هلا بيك! نبدوا شوية إنجليزي؟',
    'رجعت! يلا نكمّلوا من وين وقفنا.',
  ],
  cheer: [
    'برافو عليك! إجابة صح 👏',
    'صح! هكي بالضبط 💪',
    'إي هكي! كمّل.',
  ],
  oops: [
    'مافيش مشكلة، الغلطة تعلّم. عاود جرّب.',
    'قريب! راجعها وعاود جرّب.',
  ],
  celebrate: [
    'كمّلت هدف اليوم! مبروك 🎉',
    'هدف اليوم كمل! إنت بطل 🏆',
  ],
  achievement: [
    'إنجاز جديد! يعطيك الصحة، كمّل هكي 🏆',
    'وصلت لمستوى جديد — فخور بيك!',
  ],
  talk: [],
  scroll: [],
  press: [
    'يلا، اضغط على أي درس ونبدوا نتعلّموا.',
  ],
};

const pick = (list: string[]) => list.length ? list[Math.floor(Math.random() * list.length)] : '';

// How long a moment stays on screen before the hero goes back to its usual line.
export const MOMENT_MS = 5200;

let last: MascotMoment | null = null;

export function emitMascot(state: MascotState, line?: string) {
  const moment: MascotMoment = {
    state,
    line: line || pick(MASCOT_LINES[state] || []),
    at: Date.now(),
  };
  last = moment;
  try { window.dispatchEvent(new CustomEvent('kalimni:mascot', { detail: moment })); } catch {}
  // keep the old event names alive for anything still listening
  try {
    if (state === 'cheer' || state === 'celebrate' || state === 'achievement') window.dispatchEvent(new CustomEvent('kalimni:mood', { detail: { mood: 'happy' } }));
    if (state === 'oops') window.dispatchEvent(new CustomEvent('kalimni:mood', { detail: { mood: 'sad' } }));
  } catch {}
  return moment;
}

export function getMascotMoment(): MascotMoment | null {
  return last && Date.now() - last.at < MOMENT_MS ? last : null;
}
