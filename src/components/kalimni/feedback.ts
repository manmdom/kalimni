// Answer feedback sounds + mascot reactions, wired to real learner events.
// Sounds are generated with WebAudio (no audio files, nothing to download),
// gated by a settings toggle stored additively under 'kalimni:sound'
// (existing progress keys are never touched).
import { emitMascot } from './mascotBus';

export type FeedbackKind = 'correct' | 'wrong' | 'complete' | 'achievement' | 'greet';

const KEY = 'kalimni:sound';
export const soundOn = (): boolean => {
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
};
export const setSoundOn = (on: boolean) => {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {}
};

let ctx: AudioContext | null = null;
const ac = (): AudioContext | null => {
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  } catch { return null; }
};

const tone = (freq: number, at: number, dur: number, type: OscillatorType = 'sine', gain = 0.12) => {
  const c = ac(); if (!c) return;
  const o = c.createOscillator(); const g = c.createGain();
  const t = c.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
};

export const playFeedback = (kind: FeedbackKind) => {
  if (!soundOn()) return;
  if (kind === 'correct') { tone(660, 0, 0.14); tone(880, 0.11, 0.2); }
  else if (kind === 'wrong') { tone(220, 0, 0.18, 'triangle', 0.1); tone(174, 0.13, 0.24, 'triangle', 0.1); }
  else if (kind === 'complete') { tone(523, 0, 0.16); tone(659, 0.13, 0.16); tone(784, 0.26, 0.3); }
  else if (kind === 'achievement') { tone(523, 0, 0.16); tone(659, 0.13, 0.16); tone(784, 0.26, 0.3); tone(1046, 0.39, 0.38); }
};

// One call per learner event: sound + mascot expression stay in sync.
export const react = (kind: FeedbackKind) => {
  playFeedback(kind);
  if (kind === 'correct') emitMascot('cheer');
  else if (kind === 'wrong') emitMascot('oops');
  else if (kind === 'complete') emitMascot('celebrate');
  else if (kind === 'achievement') emitMascot('achievement');
  else if (kind === 'greet') emitMascot('greet');
};
