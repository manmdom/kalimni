"use client";

/**
 * VideosScreen — port of kalimni_new videos() (index.html ~546).
 * Styles: src/app/screens-c.css (kn- classes); import it once in the app shell.
 *
 * Props (all optional, safe defaults):
 *   series?: Array<{
 *     name: string; note?: string; level?: string;
 *     items: Array<{ title: string; short?: string; mp4?: string;
 *                    level?: string; note?: string }>;
 *   }>                                    default []
 *   heroImage?: string                    stage background image URL
 *   maxPerSeries?: number                 items shown per series, default 30
 *   onOpenVideo?: (seriesIndex: number, itemIndex: number, item: any, series: any) => void
 *                                         called on play; items without mp4 are disabled,
 *                                         exactly like kalimni_new.
 */
import { useRef } from "react";

export default function VideosScreen(props: any) {
  const series: any[] = Array.isArray(props?.series) ? props.series : [];
  const maxPerSeries: number = props?.maxPerSeries ?? 30;
  const onOpenVideo: ((si: number, ii: number, item: any, s: any) => void) | undefined =
    props?.onOpenVideo;
  const sectionRefs = useRef<Array<HTMLDivElement | null>>([]);
  const total = series.reduce((a, v) => a + (v?.items?.length || 0), 0);

  const scrollToSeries = (si: number) => {
    sectionRefs.current[si]?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="kn-screen" dir="rtl" lang="ar">
      <div className="kn-wrap">
        <div className="kn-video-hero">
          <div
            className="kn-video-stage"
            style={
              props?.heroImage
                ? {
                    backgroundImage: `linear-gradient(rgba(34,28,77,.45),rgba(34,28,77,.65)),url(${props.heroImage})`,
                  }
                : undefined
            }
          >
            <div>
              <div className="kn-yt" aria-hidden="true">▶</div>
              <h3 dir="ltr">English for Everyone</h3>
              <p>فيديوهات يوتيوب تعليمية بنص وترجمة بالليبي</p>
            </div>
          </div>
          <div className="kn-info-card">
            <h2 className="kn-h2">فيديوهات يوتيوب</h2>
            <p className="kn-ar">
              شاهد وتعلم من أفضل السلاسل، {total} فيديو في {series.length} سلاسل.
            </p>
            {series.map((v: any, si: number) => (
              <button
                key={si}
                type="button"
                className="kn-unit-row"
                onClick={() => scrollToSeries(si)}
              >
                <b dir="ltr">{v?.name}</b>
                <span className="kn-dl">{v?.items?.length || 0} فيديو</span>
              </button>
            ))}
          </div>
        </div>

        {series.map((v: any, si: number) => (
          <div
            key={si}
            className="kn-card"
            ref={(el) => {
              sectionRefs.current[si] = el;
            }}
          >
            <h3 className="kn-h3" dir="ltr" style={{ textAlign: "left" }}>
              {v?.name}
            </h3>
            <p className="kn-ar">
              {v?.note || ""} · {v?.items?.length || 0} فيديو
            </p>
            {(v?.items || []).slice(0, maxPerSeries).map((it: any, ii: number) => (
              <div key={ii} className="kn-episode">
                <button
                  type="button"
                  className="kn-play"
                  aria-label={`شغّل ${it?.short || it?.title || ""}`}
                  disabled={!it?.mp4}
                  onClick={() => onOpenVideo?.(si, ii, it, v)}
                >
                  ▶
                </button>
                <div>
                  <b className="kn-episode-title">{it?.short || it?.title}</b>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
