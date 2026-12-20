// Maps the app's real content (curriculum + vocabulary) into the shapes the
// kalimni store works with. Single place to change when content moves.
import { levels } from '../../app/curriculum';
import { words } from '../../app/vocabulary';
import type { LessonRef, VocabWord } from './store';

export const lessonRefs: LessonRef[] = (() => {
  let order = 0;
  return levels.flatMap((lv) =>
    lv.lessons.map((lesson, i) => ({
      id: `${lv.id.toLowerCase()}-${String(i + 1).padStart(2, '0')}`,
      title: lesson.title,
      level: lv.id,
      href: '#lesson',
      order: order++,
    })),
  );
})();

export const lessonIdByTitle: Record<string, string> = Object.fromEntries(
  lessonRefs.map((l) => [l.title, l.id]),
);

export const vocabWords: VocabWord[] = words.map((w, i) => ({
  id: `w-${i}`,
  english: w.en,
  arabic: w.ar,
  example: w.example,
  exampleArabic: w.exAr,
  level: w.level,
}));

export const totalLessons = lessonRefs.length;
