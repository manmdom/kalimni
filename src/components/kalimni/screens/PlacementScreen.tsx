"use client";

/**
 * PlacementScreen — port of kalimni_new placement()/renderPlace()
 * (index.html ~554). Styles: src/app/screens-c.css (kn- classes);
 * import it once in the app shell.
 *
 * Props (all optional, safe defaults):
 *   questions?: Array<{
 *     q?: string; question?: string;          either spelling, as kalimni_new
 *     opts?: string[]; options?: string[];    either spelling
 *     correct?: number; answer?: number;      index of the right option
 *   }>                                                              default []
 *   mascotSrc?: string        result-screen image; result still shows without it
 *   levelForScore?: (score: number, total: number) => string
 *              default is kalimni_new's thresholds verbatim:
 *              <4 A0, <7 A1, <10 A2, <13 B1, <16 B2, else C1
 *   onFinish?: (level: string, score: number, total: number) => void
 *              fired once when the last question is answered
 *   onStart?: (level: string) => void
 *              "ابدأ من {level}" button; without it the quiz restarts
 *
 * Internal state: current question index + score, exactly like kalimni_new's
 * `place` object; answering advances immediately with no per-question feedback.
 */
import { useRef, useState } from "react";

const defaultLevel = (score: number): string =>
  score < 4 ? "A0" : score < 7 ? "A1" : score < 10 ? "A2" : score < 13 ? "B1" : score < 16 ? "B2" : "C1";

export default function PlacementScreen(props: any) {
  const questions: any[] = Array.isArray(props?.questions) ? props.questions : [];
  const [place, setPlace] = useState({ i: 0, score: 0 });
  const finishedRef = useRef(false);
  const q = questions[place.i];

  const answerPlace = (i: number) => {
    const correct = q?.correct ?? q?.answer;
    const score = place.score + (i === correct ? 1 : 0);
    const next = place.i + 1;
    setPlace({ i: next, score });
    if (next >= questions.length && !finishedRef.current) {
      finishedRef.current = true;
      const level = (props?.levelForScore || defaultLevel)(score, questions.length);
      props?.onFinish?.(level, score, questions.length);
    }
  };

  const restart = () => {
    finishedRef.current = false;
    setPlace({ i: 0, score: 0 });
  };

  if (!q) {
    const lv = (props?.levelForScore || defaultLevel)(place.score, questions.length);
    return (
      <section className="kn-screen" dir="rtl" lang="ar">
        <div className="kn-wrap kn-wrap--narrow kn-center kn-result">
          {props?.mascotSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={props.mascotSrc} alt="غزال الرنة" />
          ) : null}
          <h2 className="kn-h2">مستواك {lv}</h2>
          <p className="kn-body">
            جاوبت {place.score} من {questions.length} صح.
          </p>
          <div className="kn-spacer" />
          <button
            type="button"
            className="kn-btn"
            onClick={() => (props?.onStart ? props.onStart(lv) : restart())}
          >
            ابدأ من {lv}
          </button>
        </div>
      </section>
    );
  }

  const opts: string[] = q.opts || q.options || [];
  return (
    <section className="kn-screen" dir="rtl" lang="ar">
      <div className="kn-wrap kn-wrap--narrow">
        <div className="kn-progress" aria-hidden="true">
          <i style={{ width: `${(place.i / questions.length) * 100}%` }} />
        </div>
        <p className="kn-body">
          سؤال {place.i + 1} من {questions.length}
        </p>
        <h2 className="kn-h2">{q.q || q.question}</h2>
        <div className="kn-opts">
          {opts.map((o: string, i: number) => (
            <button
              key={i}
              type="button"
              className="kn-opt"
              onClick={() => answerPlace(i)}
            >
              {o}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
