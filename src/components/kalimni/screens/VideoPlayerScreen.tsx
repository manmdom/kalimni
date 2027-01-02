"use client";

/**
 * VideoPlayerScreen — port of kalimni_new videoView() (index.html ~843).
 * Styles: src/app/screens-c.css (kn- classes); import it once in the app shell.
 *
 * Props (all optional, safe defaults):
 *   series?: { name?: string; level?: string; note?: string }
 *   item?:   { title?: string; short?: string; mp4?: string; level?: string;
 *              note?: string; page?: string;
 *              cues?: Array<{ s: number; en: string; ar: string }> }
 *   cues?:   same shape as item.cues; overrides item.cues when given
 *   sourceLabel?: string                  default "VOA Learning English"
 *   onBack?: () => void                   "رجوع للفيديوهات" button
 *
 * Internal state: the cue matching the player's current time is highlighted
 * (kn-cue--active); clicking a cue's time button seeks and plays, like
 * kalimni_new's seekVideo().
 */
import { useRef, useState } from "react";

const fmtTime = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function VideoPlayerScreen(props: any) {
  const series: any = props?.series || {};
  const item: any = props?.item || {};
  const cues: any[] = Array.isArray(props?.cues)
    ? props.cues
    : Array.isArray(item.cues)
      ? item.cues
      : [];
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [activeCue, setActiveCue] = useState(-1);

  const seekVideo = (s: number) => {
    const v = videoRef.current;
    if (v) {
      v.currentTime = s;
      v.play().catch(() => {});
    }
  };

  const onTimeUpdate = () => {
    const t = videoRef.current?.currentTime ?? 0;
    let idx = -1;
    for (let i = 0; i < cues.length; i++) {
      if (t >= (cues[i]?.s ?? 0)) idx = i;
      else break;
    }
    setActiveCue((prev) => (prev === idx ? prev : idx));
  };

  return (
    <section className="kn-screen" dir="rtl" lang="ar">
      <div className="kn-wrap kn-wrap--wide">
        <button
          type="button"
          className="kn-btn kn-btn--ghost kn-btn--small"
          onClick={() => props?.onBack?.()}
        >
          رجوع للفيديوهات
        </button>
        <div className="kn-spacer" />
        <h2 className="kn-h2" dir="ltr" style={{ textAlign: "left" }}>
          {item.short || item.title || ""}
        </h2>
        <p className="kn-body">
          {series.name || ""} · {item.level || series.level || ""} ·{" "}
          {item.note || series.note || ""}
        </p>
        <div className="kn-spacer" />
        <video
          className="kn-player"
          ref={videoRef}
          controls
          preload="metadata"
          src={item.mp4 || undefined}
          onTimeUpdate={onTimeUpdate}
        />
        {cues.length ? (
          <div className="kn-card kn-cues">
            <h3 className="kn-h3">نص الفيديو وترجمته</h3>
            {cues.map((c: any, i: number) => (
              <div
                key={i}
                className={`kn-cue${i === activeCue ? " kn-cue--active" : ""}`}
              >
                <div>
                  <div className="kn-en">{c?.en}</div>
                  <div className="kn-ar">{c?.ar}</div>
                </div>
                <button
                  type="button"
                  className="kn-btn kn-btn--ghost kn-btn--small"
                  onClick={() => seekVideo(c?.s ?? 0)}
                >
                  {fmtTime(c?.s ?? 0)}
                </button>
              </div>
            ))}
          </div>
        ) : null}
        {item.page ? (
          <p className="kn-ar kn-source">
            المصدر:{" "}
            <a href={item.page} target="_blank" rel="noopener noreferrer">
              {props?.sourceLabel || "VOA Learning English"}
            </a>
          </p>
        ) : null}
      </div>
    </section>
  );
}
