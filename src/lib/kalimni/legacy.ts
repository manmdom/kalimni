// src/lib/kalimni/legacy.ts
export interface LegacyState {
  xp: number;
  done: string[];
  name: string;
  streak: number;
  level: string;
  reviewDue: Record<string, unknown>;
  dailyMin: number;
  dailyDay: string;
  goalMin: number;
  goalAlt: number;
  goalAltDay: string;
  lastDay: string;
  levelDone: string[];
  learned: string[];
  listenDone: string[];
  hw: Record<string, unknown>;
  dark: boolean;
  openLevels: string[];
  certName: string;
  /** Situation ids the learner marked as finished in «أدوات الذكاء». */
  sitDone: string[];
  /** Situation ids that already paid their XP, so re-marking never pays twice. */
  sitXp: string[];
  [key: string]: unknown;
}

const LEGACY_KEY = "kalimni";

function defaults(): LegacyState {
  return {
    xp: 0,
    done: [],
    name: "",
    streak: 0,
    level: "",
    reviewDue: {},
    dailyMin: 0,
    dailyDay: "",
    goalMin: 0,
    goalAlt: 0,
    goalAltDay: "",
    lastDay: "",
    levelDone: [],
    learned: [],
    listenDone: [],
    hw: {},
    dark: false,
    openLevels: [],
    certName: "",
    sitDone: [],
    sitXp: [],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function asRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? { ...value } : {};
}

function sanitizeLegacy(value: unknown): LegacyState {
  if (!isRecord(value)) return defaults();

  return {
    ...value,
    xp: Math.max(0, asNumber(value.xp)),
    done: asStringArray(value.done),
    name: asString(value.name),
    streak: Math.max(0, Math.floor(asNumber(value.streak))),
    level: asString(value.level),
    reviewDue: asRecord(value.reviewDue),
    dailyMin: Math.max(0, asNumber(value.dailyMin)),
    dailyDay: asString(value.dailyDay),
    goalMin: Math.max(0, asNumber(value.goalMin)),
    goalAlt: Math.max(0, asNumber(value.goalAlt)),
    goalAltDay: asString(value.goalAltDay),
    lastDay: asString(value.lastDay),
    levelDone: asStringArray(value.levelDone),
    learned: asStringArray(value.learned),
    listenDone: asStringArray(value.listenDone),
    hw: asRecord(value.hw),
    dark: value.dark === true,
    openLevels: asStringArray(value.openLevels),
    certName: asString(value.certName),
    sitDone: asStringArray(value.sitDone),
    sitXp: asStringArray(value.sitXp),
  };
}

export function readLegacy(): LegacyState {
  if (typeof window === "undefined") return defaults();

  try {
    const raw = window.localStorage.getItem(LEGACY_KEY);
    if (!raw) return defaults();
    return sanitizeLegacy(JSON.parse(raw) as unknown);
  } catch {
    return defaults();
  }
}

export function updateLegacy(patch: Partial<LegacyState>): LegacyState {
  const next = sanitizeLegacy({
    ...readLegacy(),
    ...patch,
  });

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LEGACY_KEY, JSON.stringify(next));
    } catch {
      // Storage may be unavailable or full; return the intended state.
    }
  }

  return next;
}

export function getCompletedLessonIds(): string[] {
  return [...readLegacy().done];
}

export function getStreak(): number {
  return readLegacy().streak;
}

export function getXp(): number {
  return readLegacy().xp;
}

export function addXp(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return getXp();

  const next = updateLegacy({
    xp: Math.max(0, readLegacy().xp + Math.floor(amount)),
  });

  return next.xp;
}

export function getReviewDueMap(): Record<string, unknown> {
  return { ...readLegacy().reviewDue };
}

export function setReviewDue(key: string, dueAtMs: number): void {
  if (!key || !Number.isFinite(dueAtMs)) return;

  updateLegacy({
    reviewDue: {
      ...getReviewDueMap(),
      [key]: dueAtMs,
    },
  });
}

export function getLearnedIds(): string[] {
  return [...readLegacy().learned];
}

