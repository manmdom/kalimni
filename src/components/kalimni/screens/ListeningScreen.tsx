"use client";

/**
 * ListeningScreen — port of kalimni_new `listening()` + `filterListen()`
 * (podcast hero, search, episode rows). Styles: src/app/screens-b.css (kn-*).
 *
 * Props (all optional, safe defaults):
 *   items?: Array<                         // listening episodes, either shape:
 *     | { id?, level?, levelId?, title?, en?, ar?, quiz? }              // flat
 *     | { id?, i?, l: { id }, ls: { title, listening: { en, ar } } }   // kalimni_new
 *   >
 *   speak?: (text: string) => void        // default: speechSynthesis (en-US)
 *   onOpenLesson?: (item, index) => void  // «افتح الدرس» button
 *   onConversation?: () => void           // hero «المحادثة» button
 *   onNavigate?: (view: string, item?) => void  // fallback for both buttons
 *   quiz?: { q?/question?, opts?/options?: string[], correct?/answer?: number }
 *          // optional comprehension quiz card under the hero; a per-item
 *          // `quiz` of the same shape renders under that episode instead.
 *   onAnswer?: (correct: boolean) => void // called on every quiz attempt
 */
import { useMemo, useState } from "react";

function defaultSpeak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  window.speechSynthesis.speak(u);
}

function norm(item: any, index: number) {
  const ls = item?.ls ?? {};
  const listening = item?.listening ?? ls.listening ?? {};
  return {
    raw: item,
    index,
    key: String(item?.id ?? `${item?.l?.id ?? item?.level ?? item?.levelId ?? ""}-${item?.i ?? index}`),
    level: String(item?.level ?? item?.levelId ?? item?.l?.id ?? ""),
    title: String(item?.title ?? ls.title ?? ""),
    en: String(item?.en ?? listening.en ?? ""),
    ar: String(item?.ar ?? listening.ar ?? ""),
    quiz: item?.quiz ?? ls.quiz ?? listening.quiz ?? null,
  };
}

function Quiz({ quiz, onAnswer }: { quiz: any; onAnswer?: (c: boolean) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const opts: string[] = quiz?.opts ?? quiz?.options ?? [];
  const correct: number = quiz?.correct ?? quiz?.answer ?? -1;
  if (!opts.length) return null;
  const ok = picked !== null && picked === correct;
  return (
    <div>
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

export default function ListeningScreen(props: any = {}) {
  const items: any[] = Array.isArray(props.items) ? props.items : [];
  const speak: (t: string) => void = props.speak ?? defaultSpeak;
  const [q, setQ] = useState("");
  const all = useMemo(() => items.map(norm), [items]);
  const list = all
    .filter((x) => (x.title + x.en).toLowerCase().includes(q.toLowerCase()))
    .slice(0, 60);

  return (
    <section className="kn-screen">
      <div className="kn-wrap kn-wrap--920">
        <div className="kn-podcast-hero">
          <div className="kn-mic-art" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8" />
            </svg>
          </div>
          <div>
            <h2 className="kn-h2">بودكاست كلّمني</h2>
            <p className="kn-podcast-en">English Podcast for Libyans</p>
            <p>
              استمع وتعلم في أي وقت: {all.length} مقطع استماع من الدروس الحقيقية،
              اسمع وكرر بصوت عالٍ.
            </p>
            <button
              type="button"
              className="kn-btn kn-btn--mint"
              onClick={() => (props.onConversation ?? (() => props.onNavigate?.("conversation")))()}
            >
              المحادثة
            </button>
          </div>
        </div>

        {props.quiz ? (
          <div className="kn-card">
            <Quiz quiz={props.quiz} onAnswer={props.onAnswer} />
          </div>
        ) : null}

        <input
          className="kn-search"
          placeholder="دوّر في الحلقات…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="دوّر في الحلقات"
        />

        {list.length === 0 ? (
          <div className="kn-empty">
            {all.length === 0
              ? "ما فيش مقاطع استماع متاحة توا."
              : "ما لقينا شي يطابق بحثك. جرّب كلمة ثانية."}
          </div>
        ) : (
          list.map((x) => (
            <div key={x.key}>
              <div className="kn-episode">
                <button
                  type="button"
                  className="kn-play"
                  aria-label="اسمع"
                  onClick={() => speak(x.en)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </button>
                <div className="kn-episode-main">
                  <b className="kn-episode-title">
                    Episode{x.level ? ` · ${x.level}` : ""}
                    {x.title ? ` · ${x.title}` : ""}
                  </b>
                  <div className="kn-en">{x.en}</div>
                  {x.ar ? <div className="kn-ar">{x.ar}</div> : null}
                </div>
                <button
                  type="button"
                  className="kn-btn kn-btn--ghost kn-btn--small"
                  onClick={() =>
                    props.onOpenLesson
                      ? props.onOpenLesson(x.raw, x.index)
                      : props.onNavigate?.("lesson", x.raw)
                  }
                >
                  افتح الدرس
                </button>
              </div>
              {x.quiz ? (
                <div className="kn-card kn-episode-quiz">
                  <Quiz quiz={x.quiz} onAnswer={props.onAnswer} />
                </div>
              ) : null}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
