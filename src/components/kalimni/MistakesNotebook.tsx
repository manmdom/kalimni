// src/components/kalimni/MistakesNotebook.tsx
"use client";

import { useMemo, useState } from "react";
import {
  formatNumber,
  getMistakes,
  groupMistakesByLesson,
  removeMistake,
  setMistakeMastered,
  useKalimniStoreVersion,
} from "../../lib/kalimni/store";
import styles from "./kalimni.module.css";

type MistakeFilter = "all" | "active" | "mastered";

const FILTERS: Array<{ id: MistakeFilter; label: string }> = [
  { id: "all", label: "الكل" },
  { id: "active", label: "مازال نراجعها" },
  { id: "mastered", label: "ضبطتها" },
];

export function MistakesNotebook() {
  useKalimniStoreVersion();
  const [filter, setFilter] = useState<MistakeFilter>("all");

  const mistakes = getMistakes();
  const visibleMistakes = useMemo(
    () =>
      mistakes.filter((mistake) => {
        if (filter === "active") return !mistake.mastered;
        if (filter === "mastered") return mistake.mastered;
        return true;
      }),
    [filter, mistakes],
  );
  const groups = groupMistakesByLesson(visibleMistakes);
  const activeCount = mistakes.filter((mistake) => !mistake.mastered).length;

  return (
    <main className={styles.root} dir="rtl" lang="ar">
      <header className={styles.header}>
        <div>
          <h1 className={styles.greeting}>دفتر الأخطاء</h1>
          <p className={styles.subtitle}>
            أخطاءك من واجبات الدروس واختبار تحديد المستوى، مجمّعة هنا باش
            تراجعها وتتقنها.
          </p>
          <p>
            عندك <strong>{formatNumber(activeCount)}</strong>{" "}
            {activeCount === 1 ? "غلطة مازالت" : "غلطات مازالت"} للمراجعة.
          </p>
        </div>
      </header>

      <div className={styles.filterRow} role="group" aria-label="تصفية الأخطاء">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`${styles.button} ${
              filter === item.id ? styles.buttonPrimary : ""
            }`}
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {groups.length === 0 ? (
        <p className={styles.empty}>
          ما فيش أخطاء هنا توا. كمّل دروسك، وأي إجابة غلط بتتسجل هنا
          تلقائيًا.
        </p>
      ) : (
        groups.map((group) => (
          <section key={group.title} aria-labelledby={`mistakes-${group.title}`}>
            <h2 id={`mistakes-${group.title}`} className={styles.groupTitle}>
              {group.title} ({formatNumber(group.mistakes.length)})
            </h2>

            <ul className={styles.list}>
              {group.mistakes.map((mistake) => (
                <li
                  key={mistake.id}
                  className={`${styles.item} ${
                    mistake.mastered ? styles.mastered : ""
                  }`}
                >
                  <span className={styles.tag}>
                    {mistake.source === "placement-test"
                      ? "اختبار تحديد المستوى"
                      : "واجب الدرس"}
                  </span>

                  <p className={styles.answerLine}>
                    <strong>السؤال:</strong> <bdi dir="auto">{mistake.question}</bdi>
                  </p>
                  <p className={styles.answerLine}>
                    <strong>إجابتك:</strong>{" "}
                    <span className={styles.wrongAnswer}>
                      <bdi dir="auto">{mistake.userAnswer}</bdi>
                    </span>
                  </p>
                  <p className={styles.answerLine}>
                    <strong>الإجابة الصحيحة:</strong>{" "}
                    <span className={styles.correctAnswer}>
                      <bdi dir="auto">{mistake.correctAnswer}</bdi>
                    </span>
                  </p>

                  {mistake.explanation ? (
                    <p className={styles.answerLine}>
                      <strong>علاش؟</strong> <bdi dir="auto">{mistake.explanation}</bdi>
                    </p>
                  ) : null}

                  {mistake.occurrences > 1 ? (
                    <p className={styles.muted}>
                      تكرر الخطأ {formatNumber(mistake.occurrences)} مرات.
                    </p>
                  ) : null}

                  <div className={styles.actions}>
                    <button
                      type="button"
                      className={`${styles.button} ${
                        mistake.mastered ? "" : styles.buttonPrimary
                      }`}
                      onClick={() =>
                        setMistakeMastered(mistake.id, !mistake.mastered)
                      }
                    >
                      {mistake.mastered ? "رجّعها للمراجعة" : "ضبطتها"}
                    </button>
                    <button
                      type="button"
                      className={styles.button}
                      onClick={() => removeMistake(mistake.id)}
                      aria-label={`احذف خطأ: ${mistake.question}`}
                    >
                      احذف
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </main>
  );
}

