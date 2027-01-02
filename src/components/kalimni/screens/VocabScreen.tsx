"use client";

/**
 * VocabScreen — port of kalimni_new `vocab()` + `filterWords()`
 * (search + word-card grid, «اسمع النطق» per card).
 * Styles: src/app/screens-b.css (kn-*).
 *
 * Props (all optional, safe defaults):
 *   words?: Array<{ en, ar, level?, example?, exAr? }>   // kalimni_new shape;
 *          // english/arabic/exampleAr aliases also accepted
 *   items?: same as words (alias, used only if `words` is not given)
 *   speak?: (text: string) => void        // default: speechSynthesis (en-US)
 *   quiz?: { q?/question?, opts?/options?: string[], correct?/answer?: number }
 *          // optional quiz card above the grid (kalimni_new quizBlock style)
 *   onAnswer?: (correct: boolean) => void // called on every quiz attempt
 * Search state is internal, as in kalimni_new (matches en+ar, first 120).
 */
import { useMemo, useState } from "react";

function defaultSpeak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  window.speechSynthesis.speak(u);
}

function norm(w: any, index: number) {
  return {
    key: String(w?.id ?? w?.en ?? w?.english ?? index),
    en: String(w?.en ?? w?.english ?? ""),
    ar: String(w?.ar ?? w?.arabic ?? ""),
    level: String(w?.level ?? ""),
    example: String(w?.example ?? ""),
    exAr: String(w?.exAr ?? w?.exampleAr ?? ""),
  };
}

function Quiz({ quiz, onAnswer }: { quiz: any; onAnswer?: (c: boolean) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const opts: string[] = quiz?.opts ?? quiz?.options ?? [];
  const correct: number = quiz?.correct ?? quiz?.answer ?? -1;
  if (!opts.length) return null;
  const ok = picked !== null && picked === correct;
  return (
    <div className="kn-card">
      <p className="kn-quiz-q">{quiz.q ?? quiz.question ?? ""}</p>
      <div className="kn-opts">
        {opts.map((o, i) => (
          <button
            key={i}
            type="button"
            className={
              "kn-opt" +
              (picked === i ? (i === correct ? " kn-opt--good" : " kn-opt--bad") : "")
            }
            onClick={() => {
              setPicked(i);
              onAnswer?.(i === correct);
            }}
          >
            {o}
          </button>
        ))}
      </div>
      <div className={"kn-feed" + (picked === null ? "" : ok ? " kn-feed--good" : " kn-feed--bad")} aria-live="polite">
        {picked === null ? "" : ok ? "صح! أحسنت." : "مش صح، جرّب مرة ثانية."}
      </div>
    </div>
  );
}

export default function VocabScreen(props: any = {}) {
  const words: any[] = Array.isArray(props.words)
    ? props.words
    : Array.isArray(props.items)
      ? props.items
      : [];
  const speak: (t: string) => void = props.speak ?? defaultSpeak;
  const [q, setQ] = useState("");
  const all = useMemo(() => words.map(norm).filter((w) => w.en), [words]);
  const list = all
    .filter((w) => (w.en + w.ar).toLowerCase().includes(q.toLowerCase()))
    .slice(0, 120);

  return (
    <section className="kn-screen">
      <div className="kn-wrap">
        <h2 className="kn-h2">المفردات</h2>
        <p className="kn-body">{all.length} كلمة بأمثلة ونطق.</p>
        <div className="kn-spacer" />

        {props.quiz ? <Quiz quiz={props.quiz} onAnswer={props.onAnswer} /> : null}

        <input
          className="kn-search"
          placeholder="دوّر على كلمة…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="دوّر على كلمة"
        />

        {list.length === 0 ? (
          <div className="kn-empty">
            {all.length === 0
              ? "ما فيش كلمات متاحة توا."
              : "ما لقينا شي يطابق بحثك. جرّب كلمة ثانية."}
          </div>
        ) : (
          <div className="kn-words">
            {list.map((w) => (
              <div className="kn-word" key={w.key}>
                <b>{w.en}</b>
                <span className="kn-word-meta">
                  {w.ar}
                  {w.level ? ` · ${w.level}` : ""}
                </span>
                {w.example || w.exAr ? (
                  <p className="kn-ar kn-word-example">
                    {w.example ? <span className="kn-en">{w.example}</span> : null}
                    {w.exAr}
                  </p>
                ) : null}
                <button
                  type="button"
                  className="kn-btn kn-btn--ghost kn-btn--small"
                  onClick={() => speak(w.en)}
                >
                  اسمع النطق
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
