'use client';
/**
 * WordDayScreen — port of kalimni_new wordDay() (~760).
 * Props (all optional):
 *   word?: { en, ar, level?, example?, exAr? } — safe placeholder default
 *   onSpeak?: (text: string) => void
 *   onLearned?: () => void — «تعلمتها +3 XP»
 *   onNavigate?: (view: string) => void (alias: go); used after onLearned
 *     when provided ('stats'), matching the design source.
 */
import { BASE } from '../../../app/base';

export default function WordDayScreen(props: any) {
  const w = props?.word ?? { en: 'hello', ar: 'مرحبًا', level: 'A0', example: 'Hello, how are you?', exAr: 'مرحبًا، شن فيك؟' };
  const go = props?.onNavigate || props?.go;
  return (
    <section className="kn-screen">
      <div className="kn-wrap kn-wrap-680 kn-center">
        <img className="kn-mascot" src={BASE + '/reindeer_3d.png'} alt="" />
        <h2>كلمة اليوم</h2>
        <div className="kn-card">
          <div className="kn-bigword">{w.en}</div>
          <p className="kn-body">{w.ar}{w.level ? ' · ' + w.level : ''}</p>
          {w.example ? <p className="kn-en" style={{ marginTop: 14 }}>{w.example}</p> : null}
          {w.exAr ? <p className="kn-ar">{w.exAr}</p> : null}
          <br />
          <div className="kn-actions" style={{ marginTop: 0, justifyContent: 'center' }}>
            <button type="button" className="kn-btn" onClick={() => props?.onSpeak?.(w.en)}>اسمع النطق</button>
            {w.example ? (
              <button type="button" className="kn-btn kn-ghost" onClick={() => props?.onSpeak?.(w.example)}>اسمع المثال</button>
            ) : null}
          </div>
        </div>
        <button type="button" className="kn-btn kn-mint"
          onClick={() => { props?.onLearned?.(); go?.('stats'); }}>
          تعلمتها +3 XP
        </button>
      </div>
    </section>
  );
}
