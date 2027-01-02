"use client";

/**
 * HomeworkScreen — port of kalimni_new homework() + openHomework()
 * (index.html ~596). Styles: src/app/screens-c.css (kn- classes);
 * import it once in the app shell.
 *
 * Props (all optional, safe defaults):
 *   items?: Array<{
 *     id: string;                 lesson id, e.g. "a0-01"
 *     levelId?: string;           e.g. "A0" (shown before the title)
 *     title: string;
 *     done?: boolean;             per-item done flag (or use doneIds)
 *     questions: Array<{ prompt: string; sentence?: string;
 *                        options: string[]; answer: string }>;
 *   }>                                                              default []
 *   doneIds?: string[]            ids already completed; drives منجز/مش منجز
 *   onComplete?: (item: any) => void
 *              "أكملت الواجب +5 XP" in the modal (parent awards XP/persists)
 *   onAnswer?: (item: any, questionIndex: number, option: string, ok: boolean) => void
 *              every option tap (parent may record mistakes, like kalimni_new)
 *
 * Internal state: which lesson's modal is open, per-question chosen option
 * (good/bad styling + feed text, as kalimni_new's answer()), and locally
 * completed ids so the screen works standalone.
 */
import { useState } from "react";

export default function HomeworkScreen(props: any) {
  const items: any[] = Array.isArray(props?.items) ? props.items : [];
  const doneIds: string[] = Array.isArray(props?.doneIds) ? props.doneIds : [];
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [chosen, setChosen] = useState<Record<number, string>>({});
  const [localDone, setLocalDone] = useState<string[]>([]);

  const isDone = (x: any) =>
    Boolean(x?.done) || doneIds.includes(x?.id) || localDone.includes(x?.id);
  const doneCount = items.filter(isDone).length;
  const open = openIdx === null ? null : items[openIdx];

  const openHomework = (i: number) => {
    setChosen({});
    setOpenIdx(i);
  };
  const answer = (hi: number, option: string) => {
    const q = open?.questions?.[hi];
    setChosen((prev) => ({ ...prev, [hi]: option }));
    props?.onAnswer?.(open, hi, option, option === q?.answer);
  };
  const complete = () => {
    if (open && !isDone(open)) {
      setLocalDone((prev) => [...prev, open.id]);
      props?.onComplete?.(open);
    }
    setOpenIdx(null);
  };

  return (
    <section className="kn-screen" dir="rtl" lang="ar">
      <div className="kn-wrap">
        <h2 className="kn-h2">الواجب</h2>
        <p className="kn-body">واجب كل درس، {doneCount} منجز.</p>
        <div className="kn-spacer" />
        <div className="kn-lessons">
          {items.map((x: any, i: number) => (
            <button
              key={x?.id ?? i}
              type="button"
              className="kn-lesson"
              onClick={() => openHomework(i)}
            >
              <b>
                {x?.levelId ? `${x.levelId} · ` : ""}
                {x?.title}
              </b>
              <span>{x?.questions?.length || 0} أسئلة</span>
              <div className={`kn-meta${isDone(x) ? " kn-meta--done" : ""}`}>
                {isDone(x) ? "منجز" : "مش منجز"}
              </div>
            </button>
          ))}
        </div>
      </div>

      {open ? (
        <div
          className="kn-modal"
          role="dialog"
          aria-modal="true"
          aria-label={`واجب: ${open.title || ""}`}
          onClick={() => setOpenIdx(null)}
        >
          <div className="kn-modal-box" onClick={(e) => e.stopPropagation()}>
            <h2 className="kn-h2">واجب: {open.title}</h2>
            {(open.questions || []).map((h: any, hi: number) => {
              const picked = chosen[hi];
              const ok = picked !== undefined && picked === h?.answer;
              return (
                <div key={hi} className="kn-hw-q">
                  <p>
                    <b>{h?.prompt}</b>
                    {h?.sentence ? (
                      <>
                        {" "}
                        <span className="kn-en">{h.sentence}</span>
                      </>
                    ) : null}
                  </p>
                  <div className="kn-opts">
                    {(h?.options || []).map((o: string, oi: number) => (
                      <button
                        key={oi}
                        type="button"
                        className={`kn-opt${
                          picked === o ? (o === h?.answer ? " kn-opt--good" : " kn-opt--bad") : ""
                        }`}
                        onClick={() => answer(hi, o)}
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                  <div
                    className={`kn-feed${
                      picked === undefined ? "" : ok ? " kn-feed--good" : " kn-feed--bad"
                    }`}
                    aria-live="polite"
                  >
                    {picked === undefined
                      ? ""
                      : ok
                        ? "صح! أحسنت."
                        : "مش صح، جرّب مرة ثانية."}
                  </div>
                </div>
              );
            })}
            <div className="kn-modal-actions">
              <button type="button" className="kn-btn kn-btn--mint" onClick={complete}>
                أكملت الواجب +5 XP
              </button>
              <button
                type="button"
                className="kn-btn kn-btn--ghost"
                onClick={() => setOpenIdx(null)}
              >
                سكّر
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
