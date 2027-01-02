'use client';
/**
 * CompleteScreen — port of kalimni_new celebrate() (~669), the modal shown
 * on lesson/level completion.
 * Props (all optional):
 *   title?: string ('كملت الدرس!') · text?: string · nextLabel?: string
 *   kind?: 'complete' | 'achievement' — picks the mascot art
 *   xp?: number (0) · streak?: number (0) · open?: boolean (true)
 *   asModal?: boolean (true) — false renders the celebrate box inline
 *   onNext?: () => void — next button (design source then navigates)
 *   onNavigate?: (view: string) => void (alias: go); nextView?: string
 */
import { BASE } from '../../../app/base';

export default function CompleteScreen(props: any) {
  if (props?.open === false) return null;
  const kind = props?.kind === 'achievement' ? 'achievement' : 'complete';
  const go = props?.onNavigate || props?.go;
  const box = (
    <div className="kn-box kn-celebrate">
      <img className="kn-mascot-lg kn-pop" alt=""
        src={BASE + (kind === 'achievement'
          ? '/mascot/reindeer_achievement.png' : '/mascot/reindeer_complete.png')} />
      <h2>{props?.title ?? 'كملت الدرس!'}</h2>
      <p className="kn-body">
        {props?.text ?? 'صح عليك، خديت +10 XP. كمّل هكي خطوة خطوة.'}
      </p>
      <p><b>{props?.xp ?? 0} XP</b> · سلسلة {props?.streak ?? 0} يوم</p>
      <br />
      <button type="button" className="kn-btn"
        onClick={() => { props?.onNext?.(); if (props?.nextView) go?.(props.nextView); }}>
        {props?.nextLabel ?? 'رجوع للمسار'}
      </button>
    </div>
  );
  if (props?.asModal === false) {
    return <section className="kn-screen"><div className="kn-wrap kn-wrap-680">{box}</div></section>;
  }
  return (
    <div className="kn-screen kn-modal" role="dialog" aria-modal="true"
      aria-label={props?.title ?? 'كملت الدرس!'} style={{ padding: 20 }}>
      {box}
    </div>
  );
}
