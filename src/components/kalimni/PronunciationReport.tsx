'use client';
// درجة النطق كلمة بكلمة: كل كلمة في الجملة وشنو سمعناه منها.
// أخضر = سمعناها واضح · أصفر = قريبة · أحمر = نطقها غالط · رمادي = ما سمعناهاش.
import {arSpell} from '../../app/assess';
import type {Report} from '../../app/assess';

const arNum = (n: number) => String(n).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

export function PronunciationReport({report, speak, vosk, latin}:{report:Report; speak:(s:string)=>void; vosk?:string; latin?:boolean}) {
  const n=(x:number)=>latin?String(x):arNum(x);
  if (!report || !report.words.length) return null;
  const tone = report.score >= 80 ? 'good' : report.score >= 55 ? 'mid' : 'low';
  return <div className="pron">
    <div className="pron-top">
      <b className="pron-title">النطق كلمة بكلمة</b>
      <span className={'pron-score ' + tone}>{n(report.score)}<i>/{latin?'100':'١٠٠'}</i></span>
    </div>
    <div className="pron-words">
      {report.words.map((w, i) => (
        <button type="button" key={i} className={'pron-w ' + w.status} onClick={() => speak(w.word)} title="اضغط تسمعها">
          <span className="pron-en" dir="ltr">{w.word}</span>
          <span className="pron-ar">{arSpell(w.word) || '—'}</span>
          {w.status === 'wrong' && w.heard && <span className="pron-heard">قلت: {w.heard}</span>}
          {w.status === 'near' && w.heard && <span className="pron-heard">قريبة من: {w.heard}</span>}
          {w.status === 'missing' && <span className="pron-heard">ما سمعناهاش</span>}
        </button>
      ))}
    </div>
    {report.heardText && <p className="pron-heard-line">اللي سمعناه: <span dir="ltr">{report.heardText}</span></p>}
    {vosk && <p className="pron-heard-line vosk-line">رأي ثاني (Vosk) سمع: <span dir="ltr">{vosk}</span></p>}
  </div>;
}
