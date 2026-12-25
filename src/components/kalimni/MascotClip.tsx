'use client';
// مقاطع الماسكوت الخمسة (webm بشفافية، بلا صوت).
// قاعدة واحدة: مقطع واحد يلعب في نفس الوقت — التنفّس (blink) هو الحالة الافتراضية،
// وأي ردّة فعل تلعب مرة وحدة وترجع للتنفّس. لو المتصفح ما دعمش الشفافية،
// ولا المستخدم طالب تقليل الحركة، نرجع للصورة الثابتة القديمة بنفس المكان.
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
  const [off,setOff] = useState(false);
  const refs = useRef<Record<string,HTMLVideoElement|null>>({});
  const probed = useRef(false);

  useEffect(()=>{
    try{ if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) setOff(true) }catch{}
  },[]);

  useEffect(()=>{ setActive(state) },[state,restart]);

  useEffect(()=>{
    if(off) return;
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
  },[active,restart,off]);

  // الشفافية: أول إطار من التنفّس نتأكد إنّه شفاف فعلاً، وإلا نرجع للصورة
  const probe = (v: HTMLVideoElement) => {
    if(probed.current) return;
    probed.current = true;
    try{
      const c = document.createElement('canvas'); c.width = 8; c.height = 8;
      const ctx = c.getContext('2d');
      if(!ctx) return;
      ctx.drawImage(v, 0, 0, 8, 8);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      if(d[3] > 200) setOff(true);
    }catch{}
  };

  if(off) return <img className={'mc-still ' + className} src={still} alt="" aria-hidden="true"/>;

  return <span className={'mc ' + className} aria-hidden="true">
    {NAMES.map(n => (
      <video key={n} ref={el=>{refs.current[n] = el}}
        className={'mc-vid mc-' + n + (n === active ? ' on' : '')}
        src={started[n] ? srcOf(n) : undefined}
        muted playsInline preload="auto" loop={n === 'blink'}
        onLoadedData={e=>{ if(n === 'blink') probe(e.currentTarget as HTMLVideoElement) }}
        onEnded={()=>{ if(n !== 'blink') setActive('blink') }}
        onError={()=>setOff(true)} />
    ))}
  </span>;
}
