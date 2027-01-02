"use client";

/**
 * ConversationScreen — port of kalimni_new `conversation()` + `filterConv()`
 * (search + dialogue cards of exRow lines), with the `dialogueView()`
 * next-line practice built in. Styles: src/app/screens-b.css (kn-*).
 *
 * Props (all optional, safe defaults):
 *   items?: Array<                          // dialogues, either shape:
 *     | { id?, level?, levelId?, title?, lines?: Array<[en, ar] | {en, ar}> }
 *     | { id?, i?, l: { id }, ls: { title, dialogue: { lines: [[en, ar]] } } }
 *   >
 *   speak?: (text: string) => void         // default: speechSynthesis (en-US)
 *   onPractice?: () => void                // if given, «تدرّب على محادثة اليوم»
 *                                           // calls it instead of opening the
 *                                           // built-in next-line practice
 *   onNavigate?: (view: string) => void    // fallback for onPractice
 *   quiz?: { q?/question?, opts?/options?: string[], correct?/answer?: number }
 *   onAnswer?: (correct: boolean) => void  // quiz attempts + practice checks
 */
import { useMemo, useState } from "react";

function defaultSpeak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  window.speechSynthesis.speak(u);
}

function normLine(line: any): { en: string; ar: string } {
  if (Array.isArray(line)) return { en: String(line[0] ?? ""), ar: String(line[1] ?? "") };
  return { en: String(line?.en ?? line?.english ?? ""), ar: String(line?.ar ?? line?.arabic ?? "") };
}

function norm(item: any, index: number) {
  const ls = item?.ls ?? {};
  const rawLines = item?.lines ?? item?.dialogue?.lines ?? ls.dialogue?.lines ?? [];
  return {
    raw: item,
    index,
    key: String(item?.id ?? `${item?.l?.id ?? item?.level ?? item?.levelId ?? ""}-${item?.i ?? index}`),
    level: String(item?.level ?? item?.levelId ?? item?.l?.id ?? ""),
    title: String(item?.title ?? ls.title ?? ""),
    lines: (Array.isArray(rawLines) ? rawLines : []).map(normLine).filter((l: any) => l.en),
  };
}

function ExRow({ en, ar, speak }: { en: string; ar: string; speak: (t: string) => void }) {
  return (
    <div className="kn-ex">
      <div className="kn-ex-main">
        <div className="kn-en">{en}</div>
        {ar ? <div className="kn-ar">{ar}</div> : null}
      </div>
      <button type="button" className="kn-speak" aria-label="اسمع" onClick={() => speak(en)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M8 5v14l11-7z" />
        </svg>
      </button>
    </div>
  );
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

const clean = (s: string) => s.trim().toLowerCase().replace(/[.!?]+$/, "");

export default function ConversationScreen(props: any = {}) {
  const items: any[] = Array.isArray(props.items) ? props.items : [];
  const speak: (t: string) => void = props.speak ?? defaultSpeak;
  const [q, setQ] = useState("");
  const all = useMemo(
    () => items.map(norm).filter((x) => x.lines.length > 0),
    [items],
  );
  const list = all
    .filter((x) => x.title.toLowerCase().includes(q.toLowerCase()))
    .slice(0, 40);

  // Built-in dialogueView() practice: guess the next line.
  const [practice, setPractice] = useState<{ idx: number; step: number } | null>(null);
  const [guess, setGuess] = useState("");
  const [feed, setFeed] = useState<"" | "good" | "bad">("");
  const current = practice ? all[practice.idx % Math.max(all.length, 1)] : null;

  function openPractice() {
    if (props.onPractice) return props.onPractice();
    if (props.onNavigate) return props.onNavigate("dialogue");
    if (!all.length) return;
    const day = Math.floor(Date.now() / 864e5);
    setPractice({ idx: day % all.length, step: 0 });
    setGuess("");
    setFeed("");
  }

  function checkGuess() {
    if (!practice || !current) return;
    const want = current.lines[practice.step + 1]?.en ?? "";
    const ok = clean(guess) === clean(want);
    props.onAnswer?.(ok);
    if (ok) {
      setPractice({ ...practice, step: practice.step + 1 });
      setGuess("");
      setFeed("");
    } else {
      setFeed("bad");
    }
  }

  return (
    <section className="kn-screen">
      <div className="kn-wrap kn-wrap--860">
        <h2 className="kn-h2">المحادثة</h2>
        <p className="kn-body">
          {all.length} حوار من الدروس، اسمع كل سطر وردده بصوت عالٍ.
        </p>
        <div className="kn-spacer" />
        <button type="button" className="kn-btn kn-btn--mint" onClick={openPractice}>
          تدرّب على محادثة اليوم
        </button>
        <div className="kn-spacer" />

        {practice && current ? (
          <div className="kn-card">
            <h3 className="kn-h3">تدرّب على المحادثة</h3>
            <p className="kn-body">
              حوار{current.level ? ` ${current.level}` : ""}
              {current.title ? ` · ${current.title}` : ""}. اسمع كل سطر، وبعدين
              اكتب السطر اللي بعده من راسك.
            </p>
            <div
              className="kn-progress"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={current.lines.length}
              aria-valuenow={Math.min(practice.step + 1, current.lines.length)}
            >
              <i
                style={{
                  width: `${Math.min(100, ((practice.step + 1) / current.lines.length) * 100)}%`,
                }}
              />
            </div>
            {current.lines.slice(0, practice.step + 1).map((line: any, i: number) => (
              <ExRow key={i} en={line.en} ar={line.ar} speak={speak} />
            ))}
            {practice.step < current.lines.length - 1 ? (
              <>
                <p>
                  <b>شن السطر اللي جاي؟ اكتبه بالإنجليزي:</b>
                </p>
                <input
                  className="kn-input"
                  placeholder="Write the next line"
                  value={guess}
                  onChange={(e) => setGuess(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && checkGuess()}
                  aria-label="اكتب السطر اللي جاي بالإنجليزي"
                />
                {feed === "bad" ? (
                  <div className="kn-react kn-react--bad" aria-live="polite">
                    <p>مش صح، اسمع السطر اللي قبله وجرّب مرة ثانية، ولا اضغط ورّيني السطر.</p>
                  </div>
                ) : null}
                <div className="kn-actions">
                  <button type="button" className="kn-btn" onClick={checkGuess}>
                    تحقق
                  </button>
                  <button
                    type="button"
                    className="kn-btn kn-btn--ghost"
                    onClick={() => {
                      setPractice({ ...practice, step: practice.step + 1 });
                      setGuess("");
                      setFeed("");
                    }}
                  >
                    ورّيني السطر
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="kn-react kn-react--good" aria-live="polite">
                  <p>كملت الحوار، صح عليك!</p>
                </div>
                <div className="kn-actions">
                  <button
                    type="button"
                    className="kn-btn kn-btn--mint"
                    onClick={() => {
                      setPractice({ idx: (practice.idx + 1) % all.length, step: 0 });
                      setGuess("");
                      setFeed("");
                    }}
                  >
                    حوار ثاني
                  </button>
                </div>
              </>
            )}
          </div>
        ) : null}

        {props.quiz ? <Quiz quiz={props.quiz} onAnswer={props.onAnswer} /> : null}

        <input
          className="kn-search"
          placeholder="دوّر في الحوارات…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="دوّر في الحوارات"
        />

        {list.length === 0 ? (
          <div className="kn-empty">
            {all.length === 0
              ? "ما فيش حوارات متاحة توا."
              : "ما لقينا شي يطابق بحثك. جرّب كلمة ثانية."}
          </div>
        ) : (
          list.map((x) => (
            <div className="kn-card" key={x.key}>
              <h3 className="kn-h3">
                {x.level ? `${x.level} · ` : ""}
                {x.title}
              </h3>
              {x.lines.map((line: any, i: number) => (
                <ExRow key={i} en={line.en} ar={line.ar} speak={speak} />
              ))}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
