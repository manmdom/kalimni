'use client';
/**
 * DialoguePracticeScreen — port of kalimni_new dialogueView() (~857).
 * Props (all optional):
 *   levelId?: string · title?: string
 *   lines?: [en: string, ar?: string][] — dialogue lines (placeholder default)
 *   step?: number — controlled reveal count-1; uncontrolled when omitted
 *   onSpeak?: (text: string) => void
 *   onCorrect?: () => void — typed next line matched (+2 XP in design source)
 *   onWrong?: () => void
 *   onNextDialogue?: () => void — «حوار ثاني»
 */
import { useState } from 'react';
import { BASE } from '../../../app/base';

const norm = (s: string) => s.trim().toLowerCase().replace(/[.!?]+$/, '');

export default function DialoguePracticeScreen(props: any) {
  const lines: [string, string?][] = props?.lines?.length
    ? props.lines
    : [['Hello!', 'مرحبًا!'], ['How are you?', 'شن فيك؟'], ['I am fine, thanks.', 'أنا بخير، شكرًا.']];
  const [innerStep, setInnerStep] = useState(0);
  const [value, setValue] = useState('');
  const [wrong, setWrong] = useState(false);
  const step = Math.min(props?.step ?? innerStep, Math.max(0, lines.length - 1));
  const done = step >= lines.length - 1;

  function reveal(next: number) {
    setWrong(false);
    setValue('');
    if (props?.step === undefined) setInnerStep(next);
    props?.onStepChange?.(next);
  }
  function check() {
    const want = lines[step + 1]?.[0] ?? '';
    if (norm(value) === norm(want)) {
      props?.onCorrect?.();
      reveal(step + 1);
    } else {
      setWrong(true);
      props?.onWrong?.();
    }
  }

  return (
    <section className="kn-screen">
      <div className="kn-wrap kn-wrap-820">
        <h2>تدرّب على المحادثة</h2>
        <p className="kn-body">
          حوار {props?.levelId ? props.levelId + ' · ' : ''}{props?.title ?? ''}.
          اسمع كل سطر، وبعدين اكتب السطر اللي بعده من راسك.
        </p>
        <br />
        <div className="kn-card">
          {lines.slice(0, step + 1).map((line, i) => (
            <div className="kn-ex" key={i}>
              <div>
                <div className="kn-en">{line[0]}</div>
                {line[1] ? <div className="kn-ar">{line[1]}</div> : null}
              </div>
              <button type="button" className="kn-speak" aria-label="اسمع النطق"
                onClick={() => props?.onSpeak?.(line[0])}>🔊</button>
            </div>
          ))}
          {!done ? (
            <>
              <p><b>شن السطر اللي جاي؟ اكتبه بالإنجليزي:</b></p>
              <input className="kn-input kn-block" type="text" value={value}
                placeholder="Write the next line"
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') check(); }} />
              <div className="kn-feed" role="status">
                {wrong ? (
                  <div className="kn-react kn-pop kn-bad">
                    <img src={BASE + '/mascot/reindeer_encourage.png'} alt="" />
                    <p>مش صح، اسمع السطر اللي قبله وجرّب مرة ثانية، ولا اضغط ورّيني السطر.</p>
                  </div>
                ) : null}
              </div>
              <br />
              <div className="kn-actions" style={{ marginTop: 0 }}>
                <button type="button" className="kn-btn" onClick={check}>تحقق</button>
                <button type="button" className="kn-btn kn-ghost"
                  onClick={() => reveal(step + 1)}>ورّيني السطر</button>
              </div>
            </>
          ) : (
            <>
              <div className="kn-react kn-pop kn-good">
                <img src={BASE + '/mascot/reindeer_happy.png'} alt="" />
                <p>كملت الحوار، صح عليك!</p>
              </div>
              <br />
              <button type="button" className="kn-btn kn-mint"
                onClick={() => { reveal(0); props?.onNextDialogue?.(); }}>
                حوار ثاني
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
