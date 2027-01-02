'use client';
/**
 * VerifyScreen — port of kalimni_new verifyView() (~896).
 * Props (all optional):
 *   currentCode?: string — shown as «كود شهادتك الحالي»
 *   result?: { ok: boolean, text: string } — controlled feedback; when
 *     omitted the screen checks the code shape locally (format only)
 *   onVerify?: (code: string) => void — parent does the record lookup
 */
import { useState } from 'react';
import { BASE } from '../../../app/base';

const CODE_RE = /^KLM-(A0|A1|A2|B1|B2|C1)-\d{4}-\d{4}(-\d+)?$|^KLM-(A0|A1|A2|B1|B2|C1)-\d{5}$/;

export default function VerifyScreen(props: any) {
  const [code, setCode] = useState('');
  const [local, setLocal] = useState<any>(null);
  const result = props?.result ?? local;

  function check() {
    const v = code.trim().toUpperCase();
    props?.onVerify?.(v);
    if (props?.result === undefined && !props?.onVerify) {
      setLocal(CODE_RE.test(v)
        ? { ok: false, text: 'شكل الكود صح، لكن ما لقيناهش في سجل الجهاز هذا. ممكن الشهادة من جهاز ثاني، ولا تحقق من رابط الـQR اللي على الشهادة نفسها.' }
        : { ok: false, text: 'الكود مش مكتوب صح. شكله يكون زي KLM-A0-2027-0000.' });
    }
  }

  return (
    <section className="kn-screen">
      <div className="kn-wrap kn-wrap-680 kn-center">
        <img className="kn-mascot" src={BASE + '/mascot/reindeer_achievement.png'} alt="" />
        <h2>التحقق من شهادة</h2>
        <p className="kn-body">دخّل كود الشهادة زي ما هو مكتوب عليها، ونتأكدو منه على جهازك.</p>
        <br />
        <div className="kn-card">
          <input className="kn-input kn-block kn-center-input" type="text" value={code}
            placeholder="KLM-A0-2027-0000" aria-label="كود الشهادة"
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') check(); }} />
          <div className="kn-feed" role="status">
            {result ? (
              <div className={'kn-react kn-pop ' + (result.ok ? 'kn-good' : 'kn-bad')}>
                <img src={BASE + (result.ok
                  ? '/mascot/reindeer_happy.png' : '/mascot/reindeer_encourage.png')} alt="" />
                <p>{result.text}</p>
              </div>
            ) : null}
          </div>
          <br />
          <button type="button" className="kn-btn kn-block" onClick={check}>تحقق توا</button>
        </div>
        {props?.currentCode ? (
          <p className="kn-ar">كود شهادتك الحالي: <b dir="ltr">{props.currentCode}</b></p>
        ) : null}
      </div>
    </section>
  );
}
