// src/lib/kalimni/store.ts
import { useSyncExternalStore } from "react";
import {
  addXp,
  getReviewDueMap,
  setReviewDue,
  updateLegacy,
} from "./legacy";

export type MissionType =
  | "complete-lesson"
  | "review-words"
  | "learn-words"
  | "correct-answers"
  | "listening-exercises"
  | "speaking-practice";

export type SrsKind = "word" | "pattern" | "speak";
export type SrsRating = "hard" | "good" | "easy";
export type MistakeSource = "homework" | "placement-test";

export interface VocabWord {
  id: string;
  english: string;
  arabic: string;
  example: string;
  exampleArabic?: string;
  level?: string;
}

export interface SentencePattern {
  id: string;
  pattern: string;
  arabic: string;
  example: string;
  level?: string;
}

export interface LessonRef {
  id: string;
  title: string;
  level: string;
  href: string;
  order?: number;
}

export interface MissionDefinition {
  id: string;
  type: MissionType;
  title: string;
  description: string;
  target: number;
  rewardXp: number;
}

export interface DailyMission extends MissionDefinition {
  progress: number;
  completed: boolean;
  claimed: boolean;
}

export interface SrsItemInput {
  kind: SrsKind;
  id: string;
  front: string;
  back: string;
  example?: string;
}

export interface SrsItem extends SrsItemInput {
  key: string;
  dueAt: number;
  intervalDays: number;
  ease: number;
  reps: number;
  lapses: number;
  lastRating?: SrsRating;
  lastReviewedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface Mistake {
  id: string;
  source: MistakeSource;
  lessonId?: string;
  lessonTitle?: string;
  question: string;
  userAnswer: string;
  correctAnswer: string;
  explanation?: string;
  occurrences: number;
  mastered: boolean;
  createdAt: number;
  updatedAt: number;
}

export type MistakeInput = Omit<
  Mistake,
  "id" | "occurrences" | "mastered" | "createdAt" | "updatedAt"
>;

interface MissionState {
  date: string;
  progress: Record<string, number>;
  claimed: string[];
  /**
   * Rewards claimed by the previous Phase 1 build, before rewards were
   * routed into the legacy store. Kept only so they can be migrated once.
   */
  bonusXpTotal: number;
}

const KEYS = {
  missions: "kalimni:v1:daily-missions",
  srs: "kalimni:v1:srs-queue",
  mistakes: "kalimni:v1:mistakes",
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;
const HARD_DELAY_MS = 10 * 60 * 1000;

/**
 * One id shape for the review queue: `cat`, never `word:cat` or `word:word:cat`.
 * Callers used to prefix the kind themselves, which made the same word land in
 * the queue twice under two keys.
 */
function normalizeSrsId(id: string): string {
  return id.replace(/^(?:word|pattern):/i, "").trim().toLowerCase();
}

function srsKeyFor(kind: SrsKind, id: string): string {
  return `${kind}:${normalizeSrsId(id)}`;
}

const MISSION_POOL: MissionDefinition[] = [
  {
    id: "complete-one-lesson",
    type: "complete-lesson",
    title: "كمّل درس",
    description: "كمّل درس واحد من مستواك اليوم.",
    target: 1,
    rewardXp: 20,
  },
  {
    id: "review-ten-words",
    type: "review-words",
    title: "راجع كلماتك",
    description: "راجع 10 حاجات من قائمة المراجعة.",
    target: 10,
    rewardXp: 15,
  },
  {
    id: "learn-five-words",
    type: "learn-words",
    title: "تعلّم كلمات جديدة",
    description: "زيد 5 كلمات جديدة لقائمة المراجعة.",
    target: 5,
    rewardXp: 15,
  },
  {
    id: "ten-correct-answers",
    type: "correct-answers",
    title: "إجابات صحيحة",
    description: "جاوب صح على 10 أسئلة.",
    target: 10,
    rewardXp: 10,
  },
  {
    id: "two-listening-exercises",
    type: "listening-exercises",
    title: "تمرين استماع",
    description: "كمّل تمرينين استماع.",
    target: 2,
    rewardXp: 10,
  },
  {
    id: "speaking-three-times",
    type: "speaking-practice",
    title: "تدرّب على النطق",
    description: "قول 3 كلمات أو جمل بصوت عالي.",
    target: 3,
    rewardXp: 10,
  },
];

let storeVersion = 0;
let storageListenerInstalled = false;
const listeners = new Set<() => void>();

function notify(): void {
  storeVersion += 1;
  listeners.forEach((listener) => listener());
}

// One listener for the life of the module: it used to be added by the first subscriber and
// never removed, so every later mount stacked another handler on window.
function installStorageListener(): void {
  if (storageListenerInstalled || typeof window === "undefined") return;
  storageListenerInstalled = true;
  window.addEventListener("storage", (event) => {
    if (
      event.key === "kalimni" ||
      event.key === KEYS.missions ||
      event.key === KEYS.srs ||
      event.key === KEYS.mistakes
    ) {
      notify();
    }
  });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  installStorageListener();
  return () => listeners.delete(listener);
}

export function useKalimniStoreVersion(): number {
  return useSyncExternalStore(
    subscribe,
    () => storeVersion,
    () => 0,
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readJson(key: string): unknown {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    notify();
  } catch {
    // Storage may be unavailable or full. The UI remains usable.
  }
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US", {
    numberingSystem: "latn",
    maximumFractionDigits: 0,
  }).format(value);
}

export function localDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let result = state;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

function deterministicShuffle<T>(items: readonly T[], seedText: string): T[] {
  const result = [...items];
  const random = seededRandom(hashString(seedText));

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }

  return result;
}

export function getNextUnfinishedLesson(
  lessons: readonly LessonRef[],
  completedLessonIds: readonly string[],
): LessonRef | null {
  const completed = new Set(completedLessonIds);
  const ordered = lessons
    .map((lesson, index) => ({ lesson, index }))
    .sort((a, b) => {
      const orderA = a.lesson.order ?? a.index;
      const orderB = b.lesson.order ?? b.index;
      return orderA - orderB;
    })
    .map(({ lesson }) => lesson);

  return ordered.find((lesson) => !completed.has(lesson.id)) ?? null;
}

export function calculateOverallProgress(
  completedCount: number,
  totalCount: number,
): number {
  if (totalCount <= 0) return 0;
  return Math.min(
    100,
    Math.max(0, Math.round((completedCount / totalCount) * 100)),
  );
}

function normalizeMissionState(date = new Date()): MissionState {
  const today = localDateKey(date);
  const raw = readJson(KEYS.missions);

  if (!isRecord(raw)) {
    return { date: today, progress: {}, claimed: [], bonusXpTotal: 0 };
  }

  const bonusXpTotal =
    typeof raw.bonusXpTotal === "number" && Number.isFinite(raw.bonusXpTotal)
      ? Math.max(0, Math.floor(raw.bonusXpTotal))
      : 0;

  if (raw.date !== today) {
    return { date: today, progress: {}, claimed: [], bonusXpTotal };
  }

  const progress: Record<string, number> = {};
  if (isRecord(raw.progress)) {
    Object.entries(raw.progress).forEach(([key, value]) => {
      if (typeof value === "number" && Number.isFinite(value)) {
        progress[key] = Math.max(0, Math.floor(value));
      }
    });
  }

  const claimed = Array.isArray(raw.claimed)
    ? raw.claimed.filter((value): value is string => typeof value === "string")
    : [];

  return { date: today, progress, claimed, bonusXpTotal };
}

export function getDailyMissions(date = new Date()): DailyMission[] {
  const state = normalizeMissionState(date);
  const definitions = deterministicShuffle(
    MISSION_POOL,
    `kalimni-missions:${localDateKey(date)}`,
  ).slice(0, 3);

  return definitions.map((definition) => {
    const progress = Math.min(
      definition.target,
      state.progress[definition.id] ?? 0,
    );

    return {
      ...definition,
      progress,
      completed: progress >= definition.target,
      claimed: state.claimed.includes(definition.id),
    };
  });
}

export function recordMissionProgress(
  type: MissionType,
  amount = 1,
  date = new Date(),
): void {
  if (amount <= 0) return;

  const mission = getDailyMissions(date).find((item) => item.type === type);
  if (!mission || mission.claimed) return;

  const state = normalizeMissionState(date);
  state.progress[mission.id] = Math.min(
    mission.target,
    (state.progress[mission.id] ?? 0) + Math.floor(amount),
  );
  writeJson(KEYS.missions, state);
}

/**
 * Moves rewards claimed by the previous build into the legacy XP total.
 * Call this from an effect or an event handler, never during render.
 */
export function migrateMissionBonusToLegacyXp(date = new Date()): number {
  const state = normalizeMissionState(date);
  if (state.bonusXpTotal <= 0) return 0;

  const amount = state.bonusXpTotal;
  state.bonusXpTotal = 0;
  writeJson(KEYS.missions, state);
  addXp(amount);
  return amount;
}

export function claimMission(missionId: string, date = new Date()): number {
  const mission = getDailyMissions(date).find((item) => item.id === missionId);
  if (!mission || !mission.completed || mission.claimed) return 0;

  const state = normalizeMissionState(date);

  // Include any unmigrated rewards from the previous build exactly once.
  const amountToAdd = mission.rewardXp + state.bonusXpTotal;
  state.bonusXpTotal = 0;
  state.claimed = [...new Set([...state.claimed, missionId])];

  // Mark claimed first so a storage failure cannot pay the reward twice.
  writeJson(KEYS.missions, state);
  addXp(amountToAdd);

  return mission.rewardXp;
}

/**
 * @deprecated Mission rewards now go directly into the legacy XP total.
 * This only reports an unmigrated balance from the previous build.
 */
export function getMissionBonusXp(date = new Date()): number {
  return normalizeMissionState(date).bonusXpTotal;
}

export function getWordOfDay(
  vocabulary: readonly VocabWord[],
  date = new Date(),
): VocabWord | null {
  if (vocabulary.length === 0) return null;
  const index =
    hashString(`kalimni-word:${localDateKey(date)}`) % vocabulary.length;
  return vocabulary[index];
}

export function getWordQuizOptions(
  vocabulary: readonly VocabWord[],
  word: VocabWord,
  date = new Date(),
): VocabWord[] {
  const seenMeanings = new Set([word.arabic]);
  const distractors = deterministicShuffle(
    vocabulary.filter((candidate) => candidate.id !== word.id),
    `kalimni-quiz-distractors:${localDateKey(date)}:${word.id}`,
  ).filter((candidate) => {
    if (seenMeanings.has(candidate.arabic)) return false;
    seenMeanings.add(candidate.arabic);
    return true;
  });

  return deterministicShuffle(
    [word, ...distractors.slice(0, 3)],
    `kalimni-quiz-options:${localDateKey(date)}:${word.id}`,
  );
}

function normalizeSrsItems(): SrsItem[] {
  const raw = readJson(KEYS.srs);
  if (!Array.isArray(raw)) return [];

  return raw
    .filter(isRecord)
    .filter(
      (item) =>
        typeof item.key === "string" &&
        typeof item.id === "string" &&
        typeof item.front === "string" &&
        typeof item.back === "string" &&
        typeof item.dueAt === "number",
    )
    .map((item): SrsItem => ({
      kind: item.kind === "pattern" ? "pattern" : item.kind === "speak" ? "speak" : "word",
      id: normalizeSrsId(String(item.id)),
      key: srsKeyFor(
        item.kind === "pattern" ? "pattern" : item.kind === "speak" ? "speak" : "word",
        String(item.id),
      ),
      front: String(item.front),
      back: String(item.back),
      example: typeof item.example === "string" ? item.example : undefined,
      dueAt: Number(item.dueAt),
      intervalDays:
        typeof item.intervalDays === "number" ? item.intervalDays : 0,
      ease: typeof item.ease === "number" ? item.ease : 2.5,
      reps: typeof item.reps === "number" ? item.reps : 0,
      lapses: typeof item.lapses === "number" ? item.lapses : 0,
      lastRating:
        item.lastRating === "hard" ||
        item.lastRating === "good" ||
        item.lastRating === "easy"
          ? item.lastRating
          : undefined,
      lastReviewedAt:
        typeof item.lastReviewedAt === "number"
          ? item.lastReviewedAt
          : undefined,
      createdAt:
        typeof item.createdAt === "number" ? item.createdAt : Date.now(),
      updatedAt:
        typeof item.updatedAt === "number" ? item.updatedAt : Date.now(),
    }))
    .sort((a, b) => a.dueAt - b.dueAt)
    .reduce<SrsItem[]>((unique, item) => {
      // Rows saved by the older builds can carry a doubled prefix. Keep the
      // newest copy of each key so the same word never shows up twice.
      const at = unique.findIndex((candidate) => candidate.key === item.key);
      if (at === -1) return [...unique, item];
      if (item.updatedAt > unique[at].updatedAt) unique[at] = item;
      return unique;
    }, []);
}

export function getSrsQueue(): SrsItem[] {
  return normalizeSrsItems();
}

export function getDueSrsItems(now = Date.now()): SrsItem[] {
  return normalizeSrsItems().filter((item) => item.dueAt <= now);
}

/**
 * "متقن" means the learner rated the item good or easy and it is not due yet.
 * A hard rating comes back in ten minutes, so it never counts as mastered.
 */
export function getSrsMasteredCount(now = Date.now()): number {
  return normalizeSrsItems().filter(
    (item) =>
      item.reps > 0 &&
      (item.lastRating === "good" || item.lastRating === "easy") &&
      item.dueAt > now,
  ).length;
}

export function isInSrsQueue(kind: SrsKind, id: string): boolean {
  return normalizeSrsItems().some((item) => item.key === srsKeyFor(kind, id));
}

export function addToReviewQueue(
  input: SrsItemInput,
  now = Date.now(),
): { item: SrsItem; created: boolean } {
  const key = srsKeyFor(input.kind, input.id);
  const queue = normalizeSrsItems();
  const existing = queue.find((item) => item.key === key);

  if (existing) {
    setReviewDue(existing.key, existing.dueAt);
    return { item: existing, created: false };
  }

  const item: SrsItem = {
    ...input,
    id: normalizeSrsId(input.id),
    key,
    dueAt: now + DAY_MS,
    intervalDays: 1,
    ease: 2.5,
    reps: 0,
    lapses: 0,
    createdAt: now,
    updatedAt: now,
  };

  writeJson(KEYS.srs, [...queue, item]);
  setReviewDue(item.key, item.dueAt);
  return { item, created: true };
}

export function rateSrsItem(
  input: SrsItemInput,
  rating: SrsRating,
  now = Date.now(),
): SrsItem {
  const key = srsKeyFor(input.kind, input.id);
  const queue = normalizeSrsItems();
  const existing = queue.find((item) => item.key === key);

  const previousInterval = existing?.intervalDays ?? 0;
  const previousEase = existing?.ease ?? 2.5;
  const previousReps = existing?.reps ?? 0;
  const isFirstRating = previousReps === 0;

  let intervalDays: number;
  let ease = previousEase;
  let dueAt: number;

  if (rating === "hard") {
    // Back in the same session.
    intervalDays = 0;
    ease = Math.max(1.3, previousEase - 0.2);
    dueAt = now + HARD_DELAY_MS;
  } else if (rating === "good") {
    // Product promise: first "عرفتها" rating returns in exactly 3 days.
    intervalDays = isFirstRating
      ? 3
      : Math.max(3, Math.round(previousInterval * previousEase));
    dueAt = now + intervalDays * DAY_MS;
  } else {
    // Product promise: first "سهلة" rating returns in exactly 7 days.
    intervalDays = isFirstRating
      ? 7
      : Math.max(7, Math.round(previousInterval * previousEase * 1.3));
    ease = Math.min(2.8, previousEase + 0.15);
    dueAt = now + intervalDays * DAY_MS;
  }

  const item: SrsItem = {
    ...input,
    id: normalizeSrsId(input.id),
    key,
    dueAt,
    intervalDays,
    ease,
    reps: previousReps + 1,
    lapses: (existing?.lapses ?? 0) + (rating === "hard" ? 1 : 0),
    lastRating: rating,
    lastReviewedAt: now,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  writeJson(KEYS.srs, [
    ...queue.filter((queuedItem) => queuedItem.key !== key),
    item,
  ]);
  setReviewDue(item.key, item.dueAt);

  return item;
}

export function removeSrsItem(kind: SrsKind, id: string): void {
  const key = srsKeyFor(kind, id);

  writeJson(
    KEYS.srs,
    normalizeSrsItems().filter((item) => item.key !== key),
  );

  const reviewDue = getReviewDueMap();
  delete reviewDue[key];
  updateLegacy({ reviewDue });
}

function normalizeMistakes(): Mistake[] {
  const raw = readJson(KEYS.mistakes);
  if (!Array.isArray(raw)) return [];

  return raw
    .filter(isRecord)
    .filter(
      (item) =>
        typeof item.id === "string" &&
        typeof item.question === "string" &&
        typeof item.userAnswer === "string" &&
        typeof item.correctAnswer === "string",
    )
    .map((item): Mistake => ({
      id: String(item.id),
      source: item.source === "placement-test" ? "placement-test" : "homework",
      lessonId: typeof item.lessonId === "string" ? item.lessonId : undefined,
      lessonTitle:
        typeof item.lessonTitle === "string" ? item.lessonTitle : undefined,
      question: String(item.question),
      userAnswer: String(item.userAnswer),
      correctAnswer: String(item.correctAnswer),
      explanation:
        typeof item.explanation === "string" ? item.explanation : undefined,
      occurrences:
        typeof item.occurrences === "number"
          ? Math.max(1, Math.floor(item.occurrences))
          : 1,
      mastered: item.mastered === true,
      createdAt:
        typeof item.createdAt === "number" ? item.createdAt : Date.now(),
      updatedAt:
        typeof item.updatedAt === "number" ? item.updatedAt : Date.now(),
    }))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getMistakes(): Mistake[] {
  return normalizeMistakes();
}

export function addMistake(input: MistakeInput, now = Date.now()): Mistake {
  const id = String(
    hashString(
      [
        input.source,
        input.lessonId ?? "",
        input.question.trim().toLowerCase(),
        input.userAnswer.trim().toLowerCase(),
      ].join("|"),
    ),
  );

  const mistakes = normalizeMistakes();
  const existing = mistakes.find((mistake) => mistake.id === id);

  const mistake: Mistake = existing
    ? {
        ...existing,
        ...input,
        id,
        occurrences: existing.occurrences + 1,
        mastered: false,
        updatedAt: now,
      }
    : {
        ...input,
        id,
        occurrences: 1,
        mastered: false,
        createdAt: now,
        updatedAt: now,
      };

  writeJson(KEYS.mistakes, [
    mistake,
    ...mistakes.filter((item) => item.id !== id),
  ]);

  return mistake;
}

export function setMistakeMastered(id: string, mastered: boolean): void {
  writeJson(
    KEYS.mistakes,
    normalizeMistakes().map((mistake) =>
      mistake.id === id
        ? { ...mistake, mastered, updatedAt: Date.now() }
        : mistake,
    ),
  );
}

export function removeMistake(id: string): void {
  writeJson(
    KEYS.mistakes,
    normalizeMistakes().filter((mistake) => mistake.id !== id),
  );
}

export function groupMistakesByLesson(
  mistakes: readonly Mistake[],
): Array<{ title: string; mistakes: Mistake[] }> {
  const groups = new Map<string, Mistake[]>();

  mistakes.forEach((mistake) => {
    const title =
      mistake.source === "placement-test"
        ? "اختبار تحديد المستوى"
        : mistake.lessonTitle || "واجبات الدروس";
    groups.set(title, [...(groups.get(title) ?? []), mistake]);
  });

  return [...groups.entries()]
    .map(([title, groupedMistakes]) => ({ title, mistakes: groupedMistakes }))
    .sort((a, b) => a.title.localeCompare(b.title, "ar"));
}

