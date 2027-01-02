"use client";

/**
 * PatternsScreen — port of kalimni_new `patterns()` + `filterPatterns()`
 * (search + one card per pattern, exRow with speak button).
 * Styles: src/app/screens-b.css (kn-*).
 *
 * Props (all optional, safe defaults):
 *   patterns?: Array<{ en, ar, use? }>    // kalimni_new shape;
 *          // english/arabic/usage aliases also accepted
 *   items?: same as patterns (alias, used only if `patterns` is not given)
 *   speak?: (text: string) => void        // default: speechSynthesis (en-US)
 *   quiz?: { q?/question?, opts?/options?: string[], correct?/answer?: number }
 *          // optional quiz card above the list (kalimni_new quizBlock style)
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

function norm(p: any, index: number) {
  return {
    key: String(p?.id ?? p?.en ?? p?.english ?? index),
    en: String(p?.en ?? p?.english ?? ""),
    ar: String(p?.ar ?? p?.arabic ?? ""),
    use: String(p?.use ?? p?.usage ?? ""),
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

export default function PatternsScreen(props: any = {}) {
  const patterns: any[] = Array.isArray(props.patterns)
    ? props.patterns
    : Array.isArray(props.items)
      ? props.items
      : [];
  const speak: (t: string) => void = props.speak ?? defaultSpeak;
  const [q, setQ] = useState("");
  const all = useMemo(() => patterns.map(norm).filter((p) => p.en), [patterns]);
  const list = all
    .filter((p) => (p.en + p.ar).toLowerCase().includes(q.toLowerCase()))
    .slice(0, 120);

  return (
    <section className="kn-screen">
      <div className="kn-wrap kn-wrap--860">
        <h2 className="kn-h2">الأنماط</h2>
        <p className="kn-body">{all.length} نمط جاهز للكلام اليومي.</p>
        <div className="kn-spacer" />

        {props.quiz ? <Quiz quiz={props.quiz} onAnswer={props.onAnswer} /> : null}

        <input
          className="kn-search"
          placeholder="دوّر على نمط…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="دوّر على نمط"
        />

        {list.length === 0 ? (
          <div className="kn-empty">
            {all.length === 0
              ? "ما فيش أنماط متاحة توا."
              : "ما لقينا شي يطابق بحثك. جرّب كلمة ثانية."}
          </div>
        ) : (
          list.map((p) => (
            <div className="kn-card" key={p.key}>
              <div className="kn-ex">
                <div className="kn-ex-main">
                  <div className="kn-en">{p.en}</div>
                  <div className="kn-ar">
                    {p.ar}
                    {p.use ? ` · ${p.use}` : ""}
                  </div>
                </div>
                <button
                  type="button"
                  className="kn-speak"
                  aria-label="اسمع"
                  onClick={() => speak(p.en)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
