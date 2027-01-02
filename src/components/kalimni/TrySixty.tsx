'use client';
// «جرّب ٦٠ ثانية» — مسار قصير مستقل (…/#/try) للزائر اللي ما سجّلش:
// يسمع جملة حقيقية من المنهج، يقولها بصوته (اختياري)، يشوف نتيجته، ويطلع ببطاقة يشاركها.
// ما يسجّلش، ما يخزّنش تقدّم، وما يلمسش أي مفتاح من مفاتيح المتعلم.
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import facts from '../../../content/generated/facts.json';
import {ArrowLeft, Check, Download, Mic, RotateCcw, Share2, Square, Volume2, X} from 'lucide-react';
import {BASE} from '../../app/base';
import {templateLevels} from '../../app/templates';
import './try-sixty.css';

const arNum = (n: number | string) => String(n).replace(/[٠١٢٣٤٥٦٧٨٩]/g, (c) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)));
const TRY_KEY = 'kalimni:try60';

// الجملة من المنهج الحقيقي: نفس نص درس a1-11 (اطلب بأدب) — نفس الصوت ونفس القالب،
// ماشي نص مخترع للتجربة.
const LESSON = (() => {
  for (const lv of templateLevels) {
    const hit = lv.lessons.find((l) => l.id === 'a1-11');
    if (hit) return {level: lv.id, ...hit};
  }
  const lv = templateLevels[1] || templateLevels[0];
  return {level: lv.id, ...lv.lessons[0]};
})();

const SWAPS = (LESSON.swaps || []).slice(0, 3);

// كلمات الجملة للمقارنة: نشيلوا الترقيم ونوحّدوا الحروف
const norm = (s: string) => s.toLowerCase().replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim();
const words = (s: string) => norm(s).split(' ').filter(Boolean);
const TARGET = words(LESSON.sentence);

type RecState = 'idle' | 'asking' | 'rec' | 'done' | 'fail';
type Heard = {ok: true; text: string; hit: number} | {ok: false; reason: string} | null;

export function TrySixty({speak, onClose, onStart}: {speak: (t: string) => void; onClose: () => void; onStart: () => void}) {
  const [step, setStep] = useState(1);
  const [heardIt, setHeardIt] = useState(false);
  const [rec, setRec] = useState<RecState>('idle');
  const [clip, setClip] = useState('');
  const [heard, setHeard] = useState<Heard>(null);
  const [checking, setChecking] = useState(false);
  const [card, setCard] = useState<{url: string; blob: Blob} | null>(null);
  const [cardBusy, setCardBusy] = useState(false);
  const [cardErr, setCardErr] = useState('');
  const [shared, setShared] = useState('');
  const [saved, setSaved] = useState(false);
  const recRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const autoStop = useRef<any>(0);
  const clipRef = useRef('');

  const said = rec === 'done' && !!clip;
  const heardText = heard && heard.ok ? heard.text : '';

  // المقارنة: كم كلمة من الجملة سمعها الموقع فعلًا (نفس كلمات، ماشي ترتيب)
  const hitCount = useMemo(() => {
    if (!heard || !heard.ok) return 0;
    const pool = words(heard.text);
    let n = 0;
    for (const w of TARGET) {
      const i = pool.indexOf(w);
      if (i >= 0) {
        pool.splice(i, 1);
        n += 1;
      }
    }
    return n;
  }, [heard]);

  const stopTracks = () => {
    try {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    } catch {}
    streamRef.current = null;
  };

  useEffect(() => () => {
    stopTracks();
    clearTimeout(autoStop.current);
    if (clipRef.current) URL.revokeObjectURL(clipRef.current);
    if (card) URL.revokeObjectURL(card.url);
  }, [card]);

  useEffect(() => {
    document.body.classList.add('kt-lock');
    return () => document.body.classList.remove('kt-lock');
  }, []);

  const stopRec = useCallback(() => {
    clearTimeout(autoStop.current);
    try {
      if (recRef.current && recRef.current.state !== 'inactive') recRef.current.stop();
    } catch {}
  }, []);

  const startRec = async () => {
    setHeard(null);
    setRec('asking');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      streamRef.current = stream;
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e: any) => {
        if (e.data && e.data.size) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        stopTracks();
        const blob = new Blob(chunksRef.current, {type: mr.mimeType || 'audio/webm'});
        if (blob.size < 1200) {
          setRec('fail');
          return;
        }
        if (clipRef.current) URL.revokeObjectURL(clipRef.current);
        const url = URL.createObjectURL(blob);
        clipRef.current = url;
        setClip(url);
        setRec('done');
        checkSpeech(blob);
      };
      recRef.current = mr;
      mr.start();
      setRec('rec');
      autoStop.current = setTimeout(() => stopRec(), 12000);
    } catch {
      stopTracks();
      setRec('fail');
    }
  };

  // نسمعوا التسجيل بمحرّك الموقع نفسه (Worker + Whisper). لو الخدمة ما ردّتش،
  // نقولوا الحقيقة بلطف وما نتوعدوش بنتيجة ما عندناش.
  const checkSpeech = async (blob: Blob) => {
    setChecking(true);
    try {
      const m = await import('../../app/web-asr');
      if (!m.cloudAvailable()) {
        setHeard({ok: false, reason: 'off'});
        return;
      }
      const r = await m.transcribeCloud(blob);
      if (r.ok && r.text.trim()) setHeard({ok: true, text: r.text.trim(), hit: 0});
      else setHeard({ok: false, reason: r.ok ? 'empty' : r.reason});
    } catch {
      setHeard({ok: false, reason: 'server'});
    } finally {
      setChecking(false);
    }
  };

  const playClip = () => {
    if (!clip) return;
    try {
      const a = new Audio(clip);
      a.play().catch(() => setShared('ما قدرناش نشغّلوا التسجيل — جرّب مرة ثانية.'));
    } catch {}
  };

  const buildCard = async () => {
    setCardBusy(true);
    setCardErr('');
    try {
      const m = await import('./try-card');
      const blob = await m.renderCardPng({en: LESSON.sentence, ar: LESSON.ar, frame: LESSON.frame, said});
      if (card) URL.revokeObjectURL(card.url);
      setCard({url: URL.createObjectURL(blob), blob});
    } catch {
      setCardErr('ما قدرناش نحضّروا البطاقة. جرّب مرة ثانية.');
    } finally {
      setCardBusy(false);
    }
  };

  const goStep = (n: number) => {
    setStep(n);
    if (n === 4 && !card && !cardBusy) buildCard();
    if (n === 4) markTried();
  };

  const markTried = () => {
    try {
      localStorage.setItem(TRY_KEY, JSON.stringify({at: Date.now(), said}));
    } catch {}
  };

  const download = () => {
    if (!card) return;
    try {
      const a = document.createElement('a');
      a.href = card.url;
      a.download = 'kalimni-60s.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setSaved(true);
    } catch {
      setCardErr('ما قدرناش ننزّلوا الصورة — دوس مطوّل على الصورة واحفظها.');
    }
  };

  const share = async () => {
    if (!card) { setShared('البطاقة مازالت تتحضّر — ثانية وحدة وعاود دوس «شارك».'); return; }
    const nav: any = navigator;
    const file = new File([card.blob], 'kalimni-60s.png', {type: 'image/png'});
    if (nav.canShare && nav.canShare({files: [file]})) {
      try {
        await nav.share({files: [file], title: 'كَلِّمْني', text: 'جملتي الأولى بالإنجليزي — كَلِّمْني'});
        setShared('تمت المشاركة.');
        return;
      } catch (e: any) {
        if (e && e.name === 'AbortError') return;
      }
    }
    download();
    setShared('متصفحك ما يفتحش نافذة المشاركة — نزّلنا الصورة، شاركها من الاستوري ولا واتساب.');
  };

  const heardLine = () => {
    if (checking) return 'قاعدين نسمعوا التسجيل…';
    if (!heard) return '';
    if (!heard.ok) {
      if (heard.reason === 'offline') return 'مافماش نت، فما قدرناش نسمعوا التسجيل. اسمع صوتك وقارنها بالأصل — هذا يكفي للبداية.';
      if (heard.reason === 'empty') return 'ما سمعناش كلام واضح في التسجيل. قرّب المايك وعاود، ولا كمّل بلا تسجيل.';
      if (heard.reason === 'off') return 'خدمة السمع ماشي مفعّلة في النسخة هذي — اسمع صوتك وقارنها بنفسك.';
      return 'خدمة السمع ما ردّتش توا. عادي: اسمع صوتك وقارنها بالأصل، وهذا يكفي للبداية.';
    }
    if (hitCount >= TARGET.length) return 'الموقع سمع كل كلمات الجملة — نطقك كان واضح.';
    if (hitCount > 0) return 'سمعنا ' + arNum(hitCount) + ' من ' + arNum(TARGET.length) + ' كلمة. عادي في البداية — الدروس تعلمك صوت كل كلمة.';
    return 'ما سمعناش كلمات الجملة. جرّب تقرب من المايك، ولا اسمع الأصل وعاود وراه.';
  };

  return (
    <div className="kt-root" dir="rtl" role="dialog" aria-modal="true" aria-label="جرّب ٦٠ ثانية">
      <div className="kt-wrap">
        <div className="kt-top">
          <button className="kt-x" onClick={onClose} aria-label="سكّر التجربة">
            <X size={18} />
          </button>
          <div className="kt-steps" aria-hidden="true">
            {[1, 2, 3, 4].map((n) => (
              <i key={n} className={n <= step ? 'on' : ''} />
            ))}
          </div>
          <span className="kt-count">الخطوة {arNum(step)} من 4</span>
        </div>

        {step === 1 && (
          <section className="kt-body">
            <h1 className="kt-h1">اسمَع جملة، وبعدها قولها</h1>
            <p className="kt-lead">جملة وحدة من مستوى {LESSON.level} — من المنهج نفسه، ماشي مثال مخترع.</p>

            <div className="kt-sentence">
              <div className="kt-en" dir="ltr">
                {LESSON.sentence}
              </div>
              <div className="kt-ar">{LESSON.ar}</div>
              <button
                className={'kt-play' + (heardIt ? ' again' : '')}
                onClick={() => {
                  speak(LESSON.sentence);
                  setHeardIt(true);
                }}
                aria-label="اسمع الجملة"
              >
                <Volume2 size={20} />
                {heardIt ? 'اسمعها مرة ثانية' : 'اسمع الجملة'}
              </button>
            </div>

            <div className="kt-frame">
              <span className="kt-frame-label">القالب</span>
              <b dir="ltr">{LESSON.frame}</b>
              <p>بدّل الكلمة وتقول أي طلب: قهوة، غرفة، تذكرة…</p>
              <div className="kt-swaps">
                {SWAPS.map((s) => (
                  <button key={s.en} onClick={() => speak(s.en)} title={s.ar}>
                    <span dir="ltr">{s.en}</span>
                    <Volume2 size={13} />
                  </button>
                ))}
              </div>
            </div>

            <div className="kt-actions">
              <button className="kt-primary" onClick={() => goStep(2)}>
                يلا نقولها <ArrowLeft size={17} />
              </button>
              <button className="kt-skip" onClick={() => goStep(2)}>
                تخطّى — كمّل بلا تسجيل
              </button>
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="kt-body">
            <h1 className="kt-h1">قولها بصوتك</h1>
            <p className="kt-lead">
              دوس على المايك وقول: <b dir="ltr" className="kt-inline-en">{LESSON.sentence}</b> — اختياري تمامًا، وتقدر تسمع نفسك وتقارن.
            </p>

            <div className="kt-rec">
              {rec === 'idle' && (
                <button className="kt-mic" onClick={startRec}>
                  <Mic size={30} />
                  <span>دوس وقول الجملة</span>
                </button>
              )}
              {rec === 'asking' && <div className="kt-mic busy"><span>نستنّوا إذن المايك…</span></div>}
              {rec === 'rec' && (
                <button className="kt-mic on" onClick={stopRec}>
                  <Square size={22} />
                  <span>قاعدين نسجّلوا… دوس كي تكمّل</span>
                </button>
              )}
              {rec === 'done' && (
                <div className="kt-heard">
                  <div className="kt-listen-row">
                    <button onClick={playClip}>
                      <Volume2 size={17} /> اسمع صوتك
                    </button>
                    <button onClick={() => speak(LESSON.sentence)}>
                      <Volume2 size={17} /> اسمع الأصل
                    </button>
                    <button className="kt-again" onClick={startRec} aria-label="سجّل من جديد">
                      <RotateCcw size={16} />
                    </button>
                  </div>
                  {heardLine() && (
                    <p className={'kt-verdict' + (heard && heard.ok && hitCount >= TARGET.length ? ' ok' : '')}>
                      {heard && heard.ok && hitCount >= TARGET.length ? <Check size={15} /> : null}
                      {heardLine()}
                    </p>
                  )}
                  {heardText && <p className="kt-heard-text" dir="ltr">{heardText}</p>}
                </div>
              )}
              {rec === 'fail' && (
                <div className="kt-mic fail">
                  <span>المايك ما فتحش</span>
                  <small>يمكن المتصفح منع الإذن، ولا الجهاز ما عندوش مايك. عادي — كمّل بلا تسجيل، وما يخسّرش شي.</small>
                  <button className="kt-retry" onClick={startRec}>عاود المحاولة</button>
                </div>
              )}
            </div>

            <div className="kt-actions">
              <button className="kt-primary" onClick={() => goStep(3)}>
                {said ? 'شوف نتيجتي' : 'كمّل'} <ArrowLeft size={17} />
              </button>
              <button className="kt-skip" onClick={() => goStep(3)}>
                تخطّى
              </button>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="kt-body kt-result">
            <img className="kt-mascot" src={BASE + '/mascot/hero-reindeer-wave.webp'} alt="" width={582} height={805} />
            <h1 className="kt-h1">{said ? 'قلتها بصوتك!' : 'جرّبتها!'}</h1>
            <p className="kt-lead">
              سمعت الجملة، فهمت معناها، وعرفت القالب اللي تبدّل فيه. هذي بالضبط طريقة كَلِّمْني: كل درس جملة جاهزة تسمعها وتقولها وتستعملها.
            </p>
            <div className="kt-facts">
              <div><b>{facts.levels}</b><small>مستويات</small></div>
              <div><b>{facts.lessons}</b><small>درس</small></div>
              <div><b>{facts.situations}</b><small>موقف</small></div>
            </div>
            <div className="kt-actions">
              <button className="kt-primary" onClick={() => goStep(4)}>
                <Share2 size={17} /> بطاقتي
              </button>
              <button className="kt-skip" onClick={onStart}>
                يلا نكمّل من {LESSON.level}
              </button>
            </div>
          </section>
        )}

        {step === 4 && (
          <section className="kt-body kt-share">
            <h1 className="kt-h1">بطاقتك جاهزة</h1>
            <p className="kt-lead">صورة 1080×1920 تنفع ستوري واتساب وإنستقرام، وفيها QR يفتح الموقع.</p>

            <div className="kt-card">
              {cardBusy && <div className="kt-card-load">نحضّروا البطاقة…</div>}
              {cardErr && <div className="kt-card-load err">{cardErr}
                <button className="kt-retry" onClick={buildCard}>عاود</button>
              </div>}
              {card && !cardBusy && <img src={card.url} alt="بطاقة كَلِّمْني: الجملة والترجمة والـQR" />}
            </div>

            {shared && <p className="kt-note">{shared}</p>}
            {saved && !shared && <p className="kt-note">نزّلنا الصورة — تلقاها في التنزيلات.</p>}

            <div className="kt-actions">
              <button className="kt-primary" onClick={share} disabled={!card || cardBusy}>
                <Share2 size={17} /> شارك
              </button>
              <button className="kt-secondary" onClick={download} disabled={!card || cardBusy}>
                <Download size={16} /> نزّل الصورة
              </button>
            </div>
            <button className="kt-skip" onClick={onStart}>
              يلا نكمّل من {LESSON.level} — بلا تسجيل
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
