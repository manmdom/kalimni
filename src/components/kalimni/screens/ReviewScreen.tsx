"use client";

/**
 * ReviewScreen — port of kalimni_new review() (index.html ~585).
 * Styles: src/app/screens-c.css (kn- classes); import it once in the app shell.
 *
 * Props (all optional, safe defaults):
 *   words?:    Array<{ en: string; ar: string; example?: string }>  default []
 *              (kalimni_new picks 8 by day-of-epoch; the parent picks here)
 *   patterns?: Array<{ en: string; ar: string }>                    default []
 *              (kalimni_new picks 4 by day-of-epoch)
 *   streak?:   number                                               default 0
 *   mascotSrc?: string   streak-card image; card text still shows without it
 *   onStartChallenge?: () => void   "ابدأ التحدي" (+50 XP in kalimni_new)
 *   onComplete?: () => void         "أكملت مراجعة اليوم +5 XP"
 *   onSpeak?: (text: string) => void
 *              speak buttons; default falls back to speechSynthesis (en-US),
 *              mirroring kalimni_new's speak() fallback.
 */
const defaultSpeak = (text: string) => {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  window.speechSynthesis.speak(u);
};

function ExRow({ en, ar, onSpeak }: any) {
  return (
    <div className="kn-ex">
      <div>
        <div className="kn-en">{en}</div>
        <div className="kn-ar">{ar}</div>
      </div>
      <button
        type="button"
        className="kn-speak"
        aria-label="اسمع"
        onClick={() => onSpeak(en)}
      >
        ▶
      </button>
    </div>
  );
}

export default function ReviewScreen(props: any) {
  const words: any[] = Array.isArray(props?.words) ? props.words : [];
  const patterns: any[] = Array.isArray(props?.patterns) ? props.patterns : [];
  const streak: number = props?.streak ?? 0;
  const onSpeak: (t: string) => void = props?.onSpeak || defaultSpeak;

  return (
    <section className="kn-screen" dir="rtl" lang="ar">
      <div className="kn-wrap kn-wrap--review">
        <div className="kn-challenge-hero">
          <div className="kn-challenge-card">
            <h2 className="kn-h2">تحدي اليوم</h2>
            <p>أجب على أسئلة كلمات وأنماط اليوم الجديدة، وراجعها لعند ما تثبت.</p>
            <div className="kn-xp50">+50 XP</div>
            <div className="kn-spacer" />
            <button
              type="button"
              className="kn-btn kn-btn--mint"
              onClick={() => props?.onStartChallenge?.()}
            >
              ابدأ التحدي ▶
            </button>
          </div>
          <div className="kn-info-card kn-info-card--cream kn-streak-card">
            {props?.mascotSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={props.mascotSrc} alt="غزال الرنة" />
            ) : null}
            <b>سلسلتك {streak} يوم</b>
            <p className="kn-ar">مراجعة اليوم تخلي سلسلتك ماشية.</p>
          </div>
        </div>

        <div className="kn-card">
          <h3 className="kn-h3">كلمات اليوم</h3>
          {words.map((w: any, i: number) => (
            <ExRow
              key={i}
              en={w?.en}
              ar={`${w?.ar ?? ""}${w?.example ? ` — ${w.example}` : ""}`}
              onSpeak={onSpeak}
            />
          ))}
        </div>
        <div className="kn-card">
          <h3 className="kn-h3">أنماط اليوم</h3>
          {patterns.map((p: any, i: number) => (
            <ExRow key={i} en={p?.en} ar={p?.ar} onSpeak={onSpeak} />
          ))}
        </div>

        <button
          type="button"
          className="kn-btn kn-btn--mint"
          onClick={() => props?.onComplete?.()}
        >
          أكملت مراجعة اليوم +5 XP
        </button>
      </div>
    </section>
  );
}
