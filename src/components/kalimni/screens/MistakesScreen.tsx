"use client";

/**
 * MistakesScreen — port of kalimni_new mistakes() (index.html ~593).
 * Styles: src/app/screens-c.css (kn- classes); import it once in the app shell.
 *
 * Props (all optional, safe defaults):
 *   mistakes?: Array<string | { label?: string; question?: string;
 *                               correctAnswer?: string }>   default []
 *   onRemove?: (index: number, mistake: any) => void   "تعلمتها" button
 *   onClear?:  () => void                              "امسح الكل" button
 *
 * Internal state mirrors the list so the screen works standalone; when the
 * parent re-renders with a new `mistakes` array it takes over again.
 */
import { useEffect, useState } from "react";

const labelOf = (m: any): string =>
  typeof m === "string" ? m : m?.label || m?.question || m?.correctAnswer || "";

export default function MistakesScreen(props: any) {
  const [list, setList] = useState<any[]>(
    Array.isArray(props?.mistakes) ? props.mistakes : [],
  );

  useEffect(() => {
    if (Array.isArray(props?.mistakes)) setList(props.mistakes);
  }, [props?.mistakes]);

  const remove = (i: number) => {
    props?.onRemove?.(i, list[i]);
    setList((prev) => prev.filter((_, k) => k !== i));
  };
  const clear = () => {
    props?.onClear?.();
    setList([]);
  };

  return (
    <section className="kn-screen" dir="rtl" lang="ar">
      <div className="kn-wrap kn-wrap--mid">
        <h2 className="kn-h2">دفتر الأخطاء</h2>
        <p className="kn-body">
          {list.length
            ? "إجابات غلطت فيها، راجعها لعند ما تثبت."
            : "ما عندكش أخطاء مسجلة توا. كل إجابة غلط تنحفظ هنا تلقائيًا."}
        </p>
        <div className="kn-spacer" />
        {list.map((m: any, i: number) => (
          <div key={i} className="kn-card kn-ex kn-mistake">
            <b>{labelOf(m)}</b>
            <button
              type="button"
              className="kn-btn kn-btn--ghost kn-btn--small"
              onClick={() => remove(i)}
            >
              تعلمتها
            </button>
          </div>
        ))}
        {list.length ? (
          <button type="button" className="kn-btn kn-btn--ghost" onClick={clear}>
            امسح الكل
          </button>
        ) : null}
      </div>
    </section>
  );
}
