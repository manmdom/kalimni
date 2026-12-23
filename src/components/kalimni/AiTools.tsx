// src/components/kalimni/AiTools.tsx
// Three learning tools powered by the app's own AI worker:
//   1. موقف        — Tiny Lesson: write a situation, get words + sentences + a dialogue
//   2. كاميرا      — Word Cam: photograph something, get its English name
//   3. محادثة      — Slang Hang: everyday English conversation with tappable phrases
// The assistant only answers about the content that ships inside كَلِّمْني; the
// worker holds that rule and this screen shows the refusal when it applies.
'use client';

import { useEffect, useRef, useState } from 'react';
import READY_SITUATIONS from '../../lib/kalimni/situations.json';
import { BASE } from '../../app/base';
import {
  Sparkles,
  Camera,
  MessageCircle,
  Volume2,
  Plus,
  Check,
  Send,
  X,
  RotateCcw,
  BookOpen,
  Lock,
  Trophy,
} from 'lucide-react';
import { addToReviewQueue, isInSrsQueue, recordMissionProgress, useKalimniStoreVersion } from '../../lib/kalimni/store';
import { readLegacy } from '../../lib/kalimni/legacy';
import { levels } from '../../app/curriculum';
import { announceOffline, guardDownload, isOffline } from '../../lib/kalimni/offline';
import {
  aiMessage,
  isRefusal,
  slangHang,
  tinyLesson,
  wordCam,
  usesLeft,
  type CameraWord,
  type HangMessage,
  type Refusal,
  type TinyLesson,
} from '../../lib/kalimni/ai';

type Props = {
  speak: (text: string) => void;
  onToast: (message: string) => void;
  onXp: (amount: number) => void;
  onOpenLesson: (title: string) => void;
  level?: string | null;
  sitDone?: string[];
  sitXp?: string[];
  onToggleSituation?: (id: string) => void;
};

type Tab = 'lesson' | 'camera' | 'hang';

const SITUATIONS = ['المطار', 'مطعم', 'مقابلة عمل', 'الدكتور', 'التاكسي', 'الفندق', 'السوق', 'البنك'];
const HANGS = ['في المطار', 'في المقهى', 'في التاكسي', 'في الفندق', 'في السوق', 'مقابلة عمل'];

// Camera photos are shrunk before they leave the phone: 900px on the long edge
// keeps the request small and the shared daily quota lasts longer.
async function shrink(file: File): Promise<{ mime: string; data: string; preview: string }> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = document.createElement('img');
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('bad image'));
      img.src = bitmapUrl;
    });
    const max = 900;
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no canvas');
    ctx.drawImage(img, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    return { mime: 'image/jpeg', data: dataUrl.split(',')[1] || '', preview: dataUrl };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export function AiTools({ speak, onToast, onXp, onOpenLesson, level, sitDone, onToggleSituation }: Props) {
  const [tab, setTab] = useState<Tab>('lesson');

  return (
    <>
      <div className="page-heading">
        <h1>أدوات الذكاء</h1>
        <p>اكتب موقف، صوّر حاجة، ولا دير محادثة — كله على مقاسك، بلا فلوس.</p>
      </div>

      <p className="ai-scope">
        <BookOpen size={15} />
        <span>الذكاء هنا محصور في محتوى كَلِّمْني: الدروس والمفردات والحوارات. أي سؤال برّا، نردّك لأقرب درس.</span>
      </p>

      <div className="ai-tabs" role="tablist" aria-label="أدوات الذكاء">
        <button
          role="tab"
          aria-selected={tab === 'lesson'}
          className={'ai-tab' + (tab === 'lesson' ? ' active' : '')}
          onClick={() => setTab('lesson')}
        >
          <Sparkles size={17} />
          <span>موقف</span>
        </button>
        <button
          role="tab"
          aria-selected={tab === 'camera'}
          className={'ai-tab' + (tab === 'camera' ? ' active' : '')}
          onClick={() => setTab('camera')}
        >
          <Camera size={17} />
          <span>كاميرا</span>
        </button>
        <button
          role="tab"
          aria-selected={tab === 'hang'}
          className={'ai-tab' + (tab === 'hang' ? ' active' : '')}
          onClick={() => setTab('hang')}
        >
          <MessageCircle size={17} />
          <span>محادثة</span>
        </button>
      </div>

      {tab === 'lesson' && (
        <TinyLessonTool
          speak={speak}
          onToast={onToast}
          onXp={onXp}
          onOpenLesson={onOpenLesson}
          level={level}
          sitDone={sitDone}
          onToggleSituation={onToggleSituation}
        />
      )}
      {tab === 'camera' && <WordCamTool speak={speak} onToast={onToast} onXp={onXp} onOpenLesson={onOpenLesson} />}
      {tab === 'hang' && <SlangHangTool speak={speak} onOpenLesson={onOpenLesson} level={level} />}
    </>
  );
}

function RefusalCard({ refusal, onOpenLesson }: { refusal: Refusal; onOpenLesson: (title: string) => void }) {
  return (
    <div className="ai-refusal" role="status">
      <b>هذا مش موجود في كَلِّمْني</b>
      <p>{refusal.refusalMessage || 'أنا نساعدك بس في الإنجليزي والدروس اللي في التطبيق.'}</p>
      {refusal.lessonTitle && (
        <button className="primary-btn" onClick={() => onOpenLesson(refusal.lessonTitle as string)}>
          افتح درس «{refusal.lessonTitle}» {refusal.lessonLevel ? '· ' + refusal.lessonLevel : ''}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Tiny Lesson (ready-made)

// The library follows the app's own levels, easiest first. A situation opens
// once the learner's real progress reaches its level; the level comes from the
// lessons they finished (plus the level the placement test put them in), never
// from a menu choice on this screen.
const LEVEL_IDS = levels.map((l) => l.id);
const LEVEL_NAMES: Record<string, string> = Object.fromEntries(levels.map((l) => [l.id, l.name]));

function levelIndex(id: string): number {
  const at = LEVEL_IDS.indexOf(id as (typeof LEVEL_IDS)[number]);
  return at < 0 ? 0 : at;
}

function learnerLevelIndex(completed: string[], placement?: string | null): number {
  const done = new Set(completed);
  let index = placement ? levelIndex(placement) : 0;
  for (let i = index; i < LEVEL_IDS.length - 1; i += 1) {
    const lessonsOfLevel = levels[i].lessons;
    if (lessonsOfLevel.length > 0 && lessonsOfLevel.every((l) => done.has(l.title))) index = i + 1;
    else break;
  }
  return index;
}

const SITUATION_XP = 15;

function TinyLessonTool({ speak, onToast, onXp, level, sitDone, onToggleSituation }: Props) {
  const [openId, setOpenId] = useState('');
  useKalimniStoreVersion();
  const store = readLegacy();
  const myIndex = learnerLevelIndex(store.done || [], level || store.level);
  const myLevel = LEVEL_IDS[myIndex];
  const finished = new Set(sitDone || []);

  const sorted = [...READY_SITUATIONS].sort((a, b) => {
    const byLevel = levelIndex(a.level) - levelIndex(b.level);
    if (byLevel !== 0) return byLevel;
    return READY_SITUATIONS.indexOf(a) - READY_SITUATIONS.indexOf(b);
  });
  const open = sorted.find((s) => s.id === openId) || null;
  const openCount = sorted.filter((s) => levelIndex(s.level) <= myIndex).length;
  const doneCount = sorted.filter((s) => finished.has(s.id)).length;

  const markDone = (id: string) => {
    if (onToggleSituation) onToggleSituation(id);
  };

  return (
    <>
      <div className="ai-card">
        <label className="ai-label">اختار موقف — مرتّبين من الأسهل للأصعب</label>
        <p className="sit-where">
          <b>مستواك توا: {myLevel} — {LEVEL_NAMES[myLevel] || ''}</b>
          <span>{openCount} من {sorted.length} موقف مفتوح · خلّصت {doneCount}</span>
        </p>
        {LEVEL_IDS.map((lvId, li) => {
          const items = sorted.filter((s) => s.level === lvId);
          if (items.length === 0) return null;
          const locked = li > myIndex;
          return (
            <div className="sit-group" key={lvId}>
              <div className={'sit-group-head' + (li === myIndex ? ' here' : '') + (locked ? ' locked' : '')}>
                <span className="level-dot">{lvId}</span>
                <b>{LEVEL_NAMES[lvId] || lvId}</b>
                <span className="sit-group-count">{items.length} مواقف</span>
                {li === myIndex && <span className="sit-you">أنت هنا</span>}
                {locked && (
                  <span className="sit-lock-note">
                    <Lock size={12} /> يتفتح في {lvId}
                  </span>
                )}
              </div>
              <div className="ai-chips">
                {items.map((s) => {
                  const isLocked = levelIndex(s.level) > myIndex;
                  const isDone = finished.has(s.id);
                  return (
                    <button
                      key={s.id}
                      className={
                        'chip' +
                        (s.id === openId ? ' chip-on' : '') +
                        (isLocked ? ' chip-locked' : '') +
                        (isDone ? ' chip-done' : '')
                      }
                      onClick={() => {
                        if (isLocked) {
                          onToast('موقف «' + s.title + '» يتفتح لما توصل ' + s.level + ' — كمّل دروس مستواك وارجع له.');
                          return;
                        }
                        setOpenId(s.id);
                      }}
                    >
                      {isLocked && <Lock size={12} />}
                      <span>{s.title}</span>
                      {isDone && <Check size={13} className="chip-check" />}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        <p className="ai-hint-line">
          {sorted.length} موقف · كل واحد فيه ٦ كلمات و٥ جُمل وحوار ونصيحة ليبية · المواقف المقفولة تبان وعليها شرط فتحها
        </p>
      </div>

      {open && (
        <div className="ai-result">
          <img
            className="ai-scene"
            src={BASE + '/scenes/' + open.id + '.webp'}
            alt={open.title}
            loading="lazy"
            onError={() => announceOffline('photo')}
          />
          <h2 className="ai-result-title">
            {open.title}
            <span className="tag">{open.level}</span>
            {finished.has(open.id) && <span className="sit-done-chip"><Check size={13} /> خلصته</span>}
          </h2>

          <h3 className="ai-section">كلمات تحتاجها</h3>
          <div className="ai-words">
            {open.words.map((w) => (
              <div className="ai-word" key={w.en}>
                <div className="ai-word-main">
                  <b dir="ltr">{w.en}</b>
                  <button className="ai-say" onClick={() => speak(w.en)} aria-label={'اسمع ' + w.en}>
                    <Volume2 size={16} />
                  </button>
                </div>
                <div className="ai-word-ar">{w.ar}</div>
                <div className="ai-word-said">تنطق: {w.said}</div>
                <div className="ai-word-ex" dir="ltr">
                  {w.ex}
                </div>
                <div className="ai-word-ex-ar">{w.exAr}</div>
                <SaveWord en={w.en} ar={w.ar} example={w.ex} onToast={onToast} onXp={onXp} />
              </div>
            ))}
          </div>

          <h3 className="ai-section">جُمل تقولها</h3>
          <div className="ai-lines">
            {open.sentences.map((s) => (
              <div className="ai-line" key={s.en}>
                <div className="ai-line-en">
                  <span dir="ltr">{s.en}</span>
                  <button className="ai-say" onClick={() => speak(s.en)} aria-label={'اسمع ' + s.en}>
                    <Volume2 size={16} />
                  </button>
                </div>
                <div className="ai-line-ar">{s.ar}</div>
              </div>
            ))}
          </div>

          <h3 className="ai-section">حوار قصير</h3>
          <div className="ai-dialogue">
            {open.dialogue.map((d, i) => (
              <div className={'ai-bubble ' + (d.who === 'أنت' ? 'mine' : '')} key={i}>
                <small>{d.who}</small>
                <div className="ai-line-en">
                  <span dir="ltr">{d.en}</span>
                  <button className="ai-say" onClick={() => speak(d.en)} aria-label={'اسمع ' + d.en}>
                    <Volume2 size={16} />
                  </button>
                </div>
                <div className="ai-line-ar">{d.ar}</div>
              </div>
            ))}
          </div>

          <p className="ai-tip">
            <b>نصيحة</b> {open.tip}
          </p>

          <button
            className={'primary-btn full ai-done' + (finished.has(open.id) ? ' done' : '')}
            onClick={() => markDone(open.id)}
          >
            {finished.has(open.id) ? <Check size={16} /> : <Trophy size={16} />}
            {finished.has(open.id) ? 'خلصته — شيل العلامة' : 'علّمه كمخلص (+' + SITUATION_XP + ' XP)'}
          </button>

          <a
            className="primary-btn full ai-pdf"
            href={BASE + '/pdf-sit/' + open.id + '.pdf'}
            download
            onClick={(event) => guardDownload(event, BASE + '/pdf-sit/' + open.id + '.pdf')}
          >
            حمّل الموقف PDF
          </a>
          <button className="text-button ai-again" onClick={() => setOpenId('')}>
            <RotateCcw size={14} /> موقف ثاني
          </button>
        </div>
      )}
    </>
  );
}

function LessonSkeleton() {
  return (
    <div className="ai-result ai-skeleton" aria-live="polite">
      <div className="sk-line w40" />
      <div className="sk-grid">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div className="sk-card" key={i} />
        ))}
      </div>
      <div className="sk-line" />
      <div className="sk-line w70" />
      <div className="sk-line" />
    </div>
  );
}

function SaveWord({
  en,
  ar,
  example,
  onToast,
  onXp,
}: {
  en: string;
  ar: string;
  example?: string;
  onToast: (m: string) => void;
  onXp: (n: number) => void;
}) {
  const [saved, setSaved] = useState(() => isInSrsQueue('word', en));
  const save = () => {
    if (saved) return;
    addToReviewQueue({ kind: 'word', id: en, front: en, back: ar, example });
    recordMissionProgress('learn-words', 1);
    onXp(3);
    setSaved(true);
    onToast('زدنا «' + en + '» لمراجعتك.');
  };
  return (
    <button className={'ai-save' + (saved ? ' saved' : '')} onClick={save} disabled={saved}>
      {saved ? <Check size={14} /> : <Plus size={14} />}
      <span>{saved ? 'في المراجعة' : 'أضف للمراجعة'}</span>
    </button>
  );
}

// ------------------------------------------------------------------- Word Cam

function WordCamTool({ speak, onToast, onXp, onOpenLesson }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const galleryRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cam, setCam] = useState<'idle' | 'starting' | 'live' | 'error'>('idle');
  const [camMsg, setCamMsg] = useState('');
  const [photo, setPhoto] = useState<{ mime: string; data: string; preview: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const [result, setResult] = useState<CameraWord | null>(null);

  // The camera can fail three ways on a phone: no camera, the learner said no to the
  // permission, or another app is holding it. Each one says what happened and leaves
  // the gallery (and the phone's own camera app) one tap away.
  const stopCam = () => {
    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCam('idle');
  };
  useEffect(() => () => { if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop()); }, []);

  const openCamera = async () => {
    setCamMsg('');
    setError('');
    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCam('error');
      setCamMsg('المتصفح هذا ما يدعمش الكاميرا مباشرة. صوّر بكاميرا التلفون، ولا اختار صورة من معرضك.');
      return;
    }
    setCam('starting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      streamRef.current = stream;
      setCam('live');
      requestAnimationFrame(() => {
        const v = videoRef.current;
        if (v) { v.srcObject = stream; v.play().catch(() => {}); }
      });
    } catch (e) {
      const name = (e as { name?: string })?.name || '';
      setCam('error');
      setCamMsg(
        name === 'NotAllowedError' || name === 'SecurityError'
          ? 'ما عطيتناش إذن الكاميرا. تقدر تسمح بيها من إعدادات المتصفح، ولا صوّر بكاميرا التلفون، ولا اختار صورة من معرضك.'
          : name === 'NotFoundError' || name === 'OverconstrainedError'
            ? 'ما لقيناش كاميرا على الجهاز. اختار صورة من معرضك.'
            : name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError'
              ? 'الكاميرا مشغولة في تطبيق ثاني. سكّر التطبيق الثاني وجرّب، ولا اختار صورة من معرضك.'
              : 'ما قدرناش نفتح الكاميرا. صوّر بكاميرا التلفون، ولا اختار صورة من معرضك.'
      );
    }
  };

  const shoot = () => {
    const v = videoRef.current;
    if (!v) return;
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth || 1280;
    canvas.height = v.videoHeight || 960;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (blob) pick(new File([blob], 'camera.jpg', { type: 'image/jpeg' }));
      stopCam();
    }, 'image/jpeg', 0.9);
  };

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setResult(null);
    setRefusal(null);
    try {
      setPhoto(await shrink(file));
    } catch {
      setError('ما قدرناش نقرا الصورة. جرّب صورة ثانية.');
    }
  };

  const run = async () => {
    if (!photo || busy) return;
    setBusy(true);
    setError('');
    setRefusal(null);
    try {
      const res = await wordCam({ mime: photo.mime, data: photo.data });
      if (isRefusal(res)) setRefusal(res);
      else setResult(res);
    } catch (e) {
      setError(aiMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="ai-card">
        <label className="ai-label">صوّر حاجة وأنا نقولك اسمها بالإنجليزي</label>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="ai-file"
          onChange={(e) => pick(e.target.files ? e.target.files[0] : undefined)}
        />
        <input
          ref={galleryRef}
          type="file"
          accept="image/*"
          className="ai-file"
          onChange={(e) => pick(e.target.files ? e.target.files[0] : undefined)}
        />
        {photo ? (
          <div className="ai-shot">
            <img src={photo.preview} alt="الصورة اللي صورتها" />
            <button
              className="ai-shot-x"
              onClick={() => {
                setPhoto(null);
                setResult(null);
                setRefusal(null);
              }}
              aria-label="امسح الصورة"
            >
              <X size={16} />
            </button>
          </div>
        ) : cam === 'live' ? (
          <div className="ai-cam-live">
            <video ref={videoRef} playsInline muted className="ai-cam-video" />
            <div className="ai-cam-actions">
              <button className="primary-btn full" onClick={shoot}>
                صوّر هذي
              </button>
              <button className="text-button" onClick={stopCam}>
                سكّر الكاميرا
              </button>
            </div>
          </div>
        ) : (
          <>
            <button className="ai-drop" onClick={openCamera} disabled={cam === 'starting'}>
              <Camera size={30} />
              <b>{cam === 'starting' ? 'نفتحوا الكاميرا…' : 'صوّر بالكاميرا'}</b>
              <small>أو اختار صورة من معرضك</small>
            </button>
            <div className="ai-cam-fallback">
              <button className="text-button" onClick={() => galleryRef.current && galleryRef.current.click()}>
                اختار صورة من معرضك
              </button>
              <button className="text-button" onClick={() => inputRef.current && inputRef.current.click()}>
                صوّر بكاميرا التلفون
              </button>
            </div>
            {camMsg && <p className="ai-error">{camMsg}</p>}
          </>
        )}
        {photo && (
          <button className="primary-btn full" disabled={busy} onClick={run}>
            {busy ? 'قاعدين نشوفوا الصورة…' : 'شنو هذا بالإنجليزي؟'}
          </button>
        )}
        {error && <p className="ai-error">{error}</p>}
      </div>

      {busy && <LessonSkeleton />}
      {refusal && !busy && <RefusalCard refusal={refusal} onOpenLesson={onOpenLesson} />}

      {result && !busy && (
        <div className="ai-result">
          <div className="ai-cam-word">
            <b dir="ltr">{result.word}</b>
            <button className="ai-say" onClick={() => speak(result.word)} aria-label={'اسمع ' + result.word}>
              <Volume2 size={18} />
            </button>
          </div>
          <div className="ai-cam-ar">{result.ar}</div>
          <div className="ai-word-said">
            تنطق: {result.said} · {result.kind}
          </div>
          <div className="ai-line ai-line-solo">
            <div className="ai-line-en">
              <span dir="ltr">{result.ex}</span>
              <button className="ai-say" onClick={() => speak(result.ex)} aria-label={'اسمع ' + result.ex}>
                <Volume2 size={16} />
              </button>
            </div>
            <div className="ai-line-ar">{result.exAr}</div>
          </div>
          <SaveWord en={result.word} ar={result.ar} example={result.ex} onToast={onToast} onXp={onXp} />
          {result.more && result.more.length > 0 && (
            <>
              <h3 className="ai-section">وكلمات قريبة منها</h3>
              <div className="ai-chips">
                {result.more.map((m) => (
                  <button key={m.en} className="chip" onClick={() => speak(m.en)}>
                    <b dir="ltr">{m.en}</b> · {m.ar}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------- Slang Hang

function SlangHangTool({ speak, onOpenLesson, level }: Pick<Props, 'speak' | 'onOpenLesson' | 'level'>) {
  const [situation, setSituation] = useState('');
  const [messages, setMessages] = useState<HangMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [openPhrase, setOpenPhrase] = useState<string>('');
  const [hint, setHint] = useState('');
  const [note, setNote] = useState('');
  const [refusal, setRefusal] = useState<Refusal | null>(null);

  const send = async (text: string, history: HangMessage[], where: string) => {
    setBusy(true);
    setError('');
    setNote('');
    try {
      const turn = await slangHang(where, history, text, level || 'A2');
      if (isRefusal(turn)) {
        setRefusal(turn);
        setSituation('');
        setMessages([]);
        return;
      }
      setMessages([...history, { role: 'them', text: turn.reply, ar: turn.replyAr, phrases: turn.phrases }]);
      setHint(turn.hint || '');
      if (turn.offTopic) setNote(turn.offTopicNote || 'هذا برّا الدرس — نرجعوا للموقف.');
      setDraft('');
    } catch (e) {
      setError(aiMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const start = (where: string) => {
    setSituation(where);
    setMessages([]);
    setError('');
    setHint('');
    setNote('');
    setRefusal(null);
    void send('', [], where);
  };

  const reply = () => {
    const text = draft.trim();
    if (!text || busy) return;
    const next: HangMessage[] = [...messages, { role: 'you', text }];
    setMessages(next);
    setDraft('');
    void send(text, next, situation);
  };

  if (!situation) {
    return (
      <>
        {refusal && <RefusalCard refusal={refusal} onOpenLesson={onOpenLesson} />}
        <div className="ai-card">
          <label className="ai-label">اختار الموقف اللي تحب تتدرب عليه</label>
          <p className="ai-help">المحادثة كلها إنجليزي عامي زي الواقع، وتقدر تضغط على أي عبارة وتشوف معناها.</p>
          <div className="ai-chips">
            {HANGS.map((h) => (
              <button key={h} className="chip" onClick={() => start(h)}>
                {h}
              </button>
            ))}
          </div>
          {busy && <p className="ai-help">قاعدين نبدأوا المحادثة…</p>}
          {error && <p className="ai-error">{error}</p>}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="ai-hang-head">
        <span className="tag">{situation}</span>
        <button
          className="text-button"
          onClick={() => {
            setSituation('');
            setMessages([]);
            setHint('');
            setNote('');
          }}
        >
          <RotateCcw size={14} /> موقف ثاني
        </button>
      </div>

      <div className="ai-chat">
        {messages.map((m, i) => (
          <div className={'ai-msg ' + (m.role === 'you' ? 'you' : 'them')} key={i}>
            <div className="ai-msg-en" dir="ltr">
              {m.text}
            </div>
            {m.ar && <div className="ai-msg-ar">{m.ar}</div>}
            <button className="ai-say ai-say-inline" onClick={() => speak(m.text)} aria-label="اسمع الرسالة">
              <Volume2 size={15} />
            </button>
            {m.phrases && m.phrases.length > 0 && (
              <div className="ai-phrases">
                {m.phrases.map((p) => {
                  const open = openPhrase === p.en;
                  return (
                    <button
                      key={p.en}
                      className={'ai-phrase' + (open ? ' open' : '')}
                      onClick={() => setOpenPhrase(open ? '' : p.en)}
                    >
                      <b dir="ltr">{p.en}</b>
                      {open && <span>{p.ar}</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ))}
        {busy && <div className="ai-msg them ai-typing">…</div>}
      </div>

      {note && !busy && <p className="ai-hint">
        <b>ملاحظة</b> {note}
      </p>}
      {hint && !busy && (
        <p className="ai-hint">
          <b>قول</b> {hint}
        </p>
      )}
      {error && <p className="ai-error">{error}</p>}

      <div className="ai-compose">
        <input
          className="name-input"
          dir="ltr"
          value={draft}
          maxLength={400}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') reply();
          }}
          placeholder="Type in English…"
          aria-label="ردك بالإنجليزي"
        />
        <button className="primary-btn" disabled={!draft.trim() || busy} onClick={reply} aria-label="أرسل">
          <Send size={16} />
        </button>
      </div>
      <p className="ai-help ai-hang-help">
        اكتب ردك بالإنجليزي بأي شكل، ولو غلط — المهم تتدرب. اضغط على العبارات اللي فوق باش تعرف معناها.
        {usesLeft() <= 3 ? ' · باقي ' + usesLeft() + ' توليدة اليوم' : ''}
      </p>
    </>
  );
}
