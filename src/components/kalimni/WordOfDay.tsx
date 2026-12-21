// src/components/kalimni/WordOfDay.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addToReviewQueue,
  getWordOfDay,
  getWordQuizOptions,
  isInSrsQueue,
  recordMissionProgress,
  useKalimniStoreVersion,
  type VocabWord,
} from "../../lib/kalimni/store";
import styles from "./kalimni.module.css";

interface WordOfDayProps {
  vocabulary: readonly VocabWord[];
}

export function WordOfDay({ vocabulary }: WordOfDayProps) {
  useKalimniStoreVersion();
  const word = useMemo(() => getWordOfDay(vocabulary), [vocabulary]);
  const options = useMemo(
    () => (word ? getWordQuizOptions(vocabulary, word) : []),
    [vocabulary, word],
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedId(null);
  }, [word?.id]);

  if (!word) {
    return (
      <section className={styles.card} aria-labelledby="word-of-day-title">
        <h2 id="word-of-day-title" className={styles.cardTitle}>
          كلمة اليوم
        </h2>
        <p className={styles.empty}>مافيش كلمات متاحة توا.</p>
      </section>
    );
  }

  const queued = isInSrsQueue("word", word.id);
  const answeredCorrectly = selectedId === word.id;

  function speak(): void {
    if (!word || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word.english);
    utterance.lang = "en-US";
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }

  function answer(option: VocabWord): void {
    if (!word || selectedId) return;
    setSelectedId(option.id);

    if (option.id === word.id) {
      recordMissionProgress("correct-answers", 1);
    }
  }

  function addToReview(): void {
    if (!word) return;

    const result = addToReviewQueue({
      kind: "word",
      id: word.id,
      front: word.english,
      back: word.arabic,
      example: word.example,
    });

    if (result.created) {
      recordMissionProgress("learn-words", 1);
    }
  }

  return (
    <section className={styles.card} aria-labelledby="word-of-day-title">
      <h2 id="word-of-day-title" className={styles.cardTitle}>
        كلمة اليوم
      </h2>

      {word.level ? <span className={styles.tag}>{word.level}</span> : null}
      <p className={styles.word} lang="en">
        {word.english}
      </p>
      <p className={styles.meaning}>{word.arabic}</p>

      <div className={styles.example}>
        <p className={styles.english} lang="en">
          {word.example}
        </p>
        {word.exampleArabic ? <p>{word.exampleArabic}</p> : null}
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.button}
          onClick={speak}
          aria-label={`اسمع نطق كلمة ${word.english}`}
        >
          🔊 اسمع النطق
        </button>
        <button
          type="button"
          className={`${styles.button} ${styles.buttonPrimary}`}
          onClick={addToReview}
          disabled={queued}
        >
          {queued ? "موجودة في قائمة المراجعة" : "ضيفها للمراجعة"}
        </button>
      </div>

      {options.length === 4 ? (
        <>
          <h3 className={styles.cardTitle}>شن معناها؟</h3>
          <div className={styles.quizGrid} role="group" aria-label="اختيارات معنى الكلمة">
            {options.map((option) => {
              const isSelected = selectedId === option.id;
              const isCorrect = option.id === word.id;
              const className = [
                styles.option,
                selectedId && isCorrect ? styles.optionCorrect : "",
                isSelected && !isCorrect ? styles.optionWrong : "",
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <button
                  key={option.id}
                  type="button"
                  className={className}
                  onClick={() => answer(option)}
                  aria-pressed={isSelected}
                  disabled={selectedId !== null}
                >
                  {option.arabic}
                </button>
              );
            })}
          </div>

          {selectedId ? (
            <p className={styles.feedback} role="status">
              {answeredCorrectly
                ? "صح! برافو عليك! 🎉"
                : `مش هذي. المعنى الصحيح هو: ${word.arabic}`}
            </p>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

