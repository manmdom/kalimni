'use client';
// مقاطع الماسكوت الخمسة (webm بشفافية، بلا صوت).
// قاعدة واحدة: مقطع واحد يلعب في نفس الوقت — التنفّس (blink) هو الحالة الافتراضية،
// وأي ردّة فعل تلعب مرة وحدة وترجع للتنفّس.
//
// الخلفية: الصورة الثابتة (شفافة) تبقى تحت المقطع دايماً. المقطع ما يبانش إلا
// بعد ما نتأكدوا إنّ الشفافية تتركّب فعلاً في المتصفح هذا، وإنّه بدا يلعب.
// لو المتصفح ما يدعمش alpha (بعض WebView على أندرويد يعرض الخلفية الفاتحة
// كمستطيل أبيض)، ولا منع التشغيل التلقائي، تبقى الصورة الثابتة — ما تظهرش
// أبداً خلفية بيضاء ورا الغزال.
import {useEffect,useRef,useState} from 'react';
import {BASE} from '../../app/base';

export type ClipName = 'blink' | 'wave' | 'happy' | 'sad' | 'think';

const NAMES: ClipName[] = ['blink', 'wave', 'happy', 'sad', 'think'];
const srcOf = (n: ClipName) => BASE + '/mascot/motion/' + n + '.webm';
const STILL = BASE + '/mascot/hero-ram-wave.webp';

// واحد بس يلعب: أي مقطع جديد يوقف اللي قبله
let live: HTMLVideoElement | null = null;

export function MascotClip({state='blink',restart=0,className='',still=STILL}:{
  state?: ClipName; restart?: number; className?: string; still?: string;
}){
  const [active,setActive] = useState<ClipName>(state);
  const [started,setStarted] = useState<Record<string,boolean>>({});
  const [playing,setPlaying] = useState<ClipName|null>(null);
  const [videoOk,setVideoOk] = useState(false); // motion clips currently in repo are the rejected animal; purple-ram still only until ram clips are restored
  // ردّة فعل الجسم: لما يفرح الغزال يرتدّ، ولما تغلط ينزل شوية. الحركة على الحاوية
  // (المقطع نفسه ما يتحرّكش) عشان ما تبانش حواف الفيديو.
  const [react,setReact] = useState<''|'hop'|'dip'>('');
  const refs = useRef<Record<string,HTMLVideoElement|null>>({});
  const alpha = useRef<boolean|null>(null);

  useEffect(()=>{ setActive(state) },[state,restart]);

  useEffect(()=>{
    let t:any=0;
    const onMoment=(e:any)=>{
      const st=e&&e.detail&&e.detail.state;
      if(st!=='cheer'&&st!=='celebrate'&&st!=='achievement'&&st!=='greet'&&st!=='oops')return;
      setReact(st==='oops'?'dip':'hop');
      if(t)clearTimeout(t);
      t=setTimeout(()=>setReact(''),640);
    };
    window.addEventListener('kalimni:mascot',onMoment as any);
    return()=>{window.removeEventListener('kalimni:mascot',onMoment as any);if(t)clearTimeout(t)};
  },[]);

  // الشفافية: نقرأ إطار من المقطع ونشوفوا أصغر alpha في إطار الصورة.
  // مقطع شفاف = فيه بكسلات alpha ≈ 0 على الحدود. متصفح ما يركّبش alpha =
  // كل البكسلات 255 (الخلفية الفاتحة تولّي مستطيل أبيض) → نرجع للصورة.
  const probe = (v: HTMLVideoElement) => {
    if(alpha.current === false) return;
    try{
      const w = 32, h = 56;
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      if(!ctx) return;
      ctx.drawImage(v, 0, 0, w, h);
      const d = ctx.getImageData(0, 0, w, h).data;
      // نسبة البكسلات الشفافة في الإطار: مقطع شفاف فيه مساحة كبيرة alpha=0،
      // ومتصفح ما يركّبش alpha يعطي كل البكسلات 255.
      let clear = 0;
      const total = w * h;
      for(let i = 3; i < d.length; i += 4){ if(d[i] < 40) clear++; }
      const ratio = clear / total;
      if(ratio < 0.05){ alpha.current = false; setVideoOk(false); setPlaying(null); }
      else alpha.current = true;
    }catch{ /* canvas مقروء؟ لو لا، نبقى على الصورة */ alpha.current = false; setVideoOk(false); setPlaying(null); }
  };

  useEffect(()=>{
    if(!videoOk) return;
    const v = refs.current[active];
    if(!v) return;
    setStarted(s => s[active] ? s : {...s,[active]:true});
    const go = () => {
      try{
        if(live && live !== v){ try{live.pause()}catch{} }
        live = v;
        v.currentTime = 0;
        const p = v.play();
        if(p && p.catch) p.catch(()=>{});
      }catch{}
    };
    if(v.readyState >= 2) go();
    else v.addEventListener('loadeddata', go, {once:true});
    return () => { try{v.removeEventListener('loadeddata', go)}catch{} };
  },[active,restart,videoOk]);

  return <span className={'mc ' + className + (react ? ' mc-' + react : '')} aria-hidden="true">
    {/* الصورة الثابتة تحت دايماً: هي اللي تبان لو المقطع ما اشتغلش */}
    <img className={'mc-still' + (playing ? ' off' : '')} src={still} alt="" />
    {videoOk && NAMES.map(n => (
      <video key={n} ref={el=>{refs.current[n] = el}}
        className={'mc-vid mc-' + n + (playing === n ? ' on' : '')}
        src={started[n] ? srcOf(n) : undefined}
        muted playsInline preload="auto" loop={n === 'blink'}
        onLoadedData={e=>{ probe(e.currentTarget as HTMLVideoElement); if(alpha.current !== false) setPlaying(n) }}
        onPlaying={()=>{ if(alpha.current !== false) setPlaying(n) }}
        onEnded={()=>{ if(n !== 'blink'){ setPlaying(null); setActive('blink') } }}
        onError={()=>{ if(n === active){ setVideoOk(false); setPlaying(null) } }} />
    ))}
  </span>;
}
