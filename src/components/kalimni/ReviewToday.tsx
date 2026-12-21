// src/components/kalimni/ReviewToday.tsx
"use client";

import { useEffect, useState } from "react";
import {
  formatNumber,
  getDueSrsItems,
  getSrsQueue,
  rateSrsItem,
  recordMissionProgress,
  useKalimniStoreVersion,
  type SrsRating,
} from "../../lib/kalimni/store";
import styles from "./kalimni.module.css";

export function ReviewToday() {
  useKalimniStoreVersion();
  const [revealedKey, setRevealedKey] = useState<string | null>(null);

  // Stable first render for hydration; the clock starts after mount.
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const intervalId = window.setInterval(() => {
      setNow(Date.now());
    }, 60_000);

    return () => window.clearInterval(intervalId);
  }, []);

  if (now === null) {
    return (
      <main className={styles.root} dir="rtl" lang="ar">
        <header className={styles.header}>
          <div>
            <h1 className={styles.greeting}>مراجعة اليوم</h1>
            <p className={styles.subtitle}>قاعدين نحملوا مراجعتك…</p>
          </div>
        </header>
      </main>
    );
  }

  const dueItems = getDueSrsItems(now);
  const queue = getSrsQueue();
  const current = dueItems[0];
  const nextUpcoming = queue.find((item) => item.dueAt > now);

  function rate(rating: SrsRating): void {
    if (!current) return;
    rateSrsItem(current, rating);
    recordMissionProgress("review-words", 1);
    setRevealedKey(null);
  }

  return (
    <main className={styles.root} dir="rtl" lang="ar">
      <header className={styles.header}>
        <div>
          <h1 className={styles.greeting}>مراجعة اليوم</h1>
          <p className={styles.subtitle}>
            راجع العناصر المستحقة توا، وقيّم روحك بصدق.
          </p>
        </div>
      </header>

      <section className={styles.card} aria-labelledby="due-list-title">
        <h2 id="due-list-title" className={styles.cardTitle}>
          باقي {dueItems.length === 1 ? 'عنصر واحد' : dueItems.length === 2 ? 'عنصرين' : formatNumber(dueItems.length) + ' عناصر'}
        </h2>

        {dueItems.length > 0 ? (
          <ul className={styles.list}>
            {dueItems.map((item) => (
              <li key={item.key} className={styles.item}>
                <span className={styles.tag}>
                  {item.kind === "word" ? "كلمة" : "نمط جملة"}
                </span>{" "}
                <strong className={styles.english} lang="en">
                  {item.front}
                </strong>
              </li>
            ))}
          </ul>
        ) : (
          <div className={styles.empty}>
            <p>مافيش حاجة تراجعها توا. برافو عليك!</p>
            {nextUpcoming ? (
              <p>
                المراجعة الجاية بتاريخ{" "}
                <span className={styles.english}>
                  {new Date(nextUpcoming.dueAt).toLocaleDateString("en-GB")}
                </span>
                .
              </p>
            ) : (
              <p>ضيف كلمات من الدروس باش تبدا قائمة المراجعة.</p>
            )}
          </div>
        )}
      </section>

      {current ? (
        <section className={styles.card} aria-labelledby="current-review-title">
          <h2 id="current-review-title" className={styles.cardTitle}>
            راجع هذا العنصر
          </h2>

          <span className={styles.tag}>
            {current.kind === "word" ? "كلمة" : "نمط جملة"}
          </span>
          <p className={styles.word} lang="en">
            {current.front}
          </p>

          {revealedKey === current.key ? (
            <div className={styles.example} role="status">
              <p className={styles.meaning}>{current.back}</p>
              {current.example ? (
                <p className={styles.english} lang="en">
                  {current.example}
                </p>
              ) : null}
            </div>
          ) : (
            <button
              type="button"
              className={`${styles.button} ${styles.buttonPrimary}`}
              onClick={() => setRevealedKey(current.key)}
            >
              ورّيني الإجابة
            </button>
          )}

          <div
            className={styles.actions}
            role="group"
            aria-label="اختار قداش تتذكر الحاجة هذي."
          >
            <button
              type="button"
              className={`${styles.button} ${styles.buttonPrimary}`}
              disabled={revealedKey !== current.key}
              onClick={() => rate("good")}
            >
              عرفتها · 3 أيام
            </button>
            <button
              type="button"
              className={styles.button}
              disabled={revealedKey !== current.key}
              onClick={() => rate("easy")}
            >
              سهلة · أسبوع
            </button>
            <button
              type="button"
              className={styles.button}
              disabled={revealedKey !== current.key}
              onClick={() => rate("hard")}
            >
              صعبة
            </button>
          </div>

          <p className={styles.muted}>
            «عرفتها» ترجع بعد 3 أيام، و«سهلة» بعد أسبوع، و«صعبة» بعد شوية في نفس الجلسة.
          </p>
        </section>
      ) : null}
    </main>
  );
}

