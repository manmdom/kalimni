'use client';
// زر الصوت الوحيد: مثلث تشغيل نظيف، وبس. الحالات (تحميل/جاهز/خطأ/مش متاح) بتبان تحته
// عشان المستخدم يعرف إن النت ضعيف مش الموقع خربان.
import {useSyncExternalStore} from 'react';
import {Play, Volume2, RotateCw, Loader2} from 'lucide-react';
import {subscribe, getVersion, getEntry, playText, setStatus} from '../../lib/kalimni/audioStatus';


export function SayBtn({text, className='', size=16, label='اسمع النطق', onPlay}:{
  text:string; className?:string; size?:number; label?:string; onPlay?:(t:string)=>void;
}){
  useSyncExternalStore(subscribe, getVersion, getVersion);
  const st=getEntry(text);
  const go=()=>{if(st.s==='missing')return;if(st.s==='error'){setStatus(text,'idle')}if(onPlay)onPlay(text);else playText(text)};
  const cls='say '+(className||'')+(st.s==='ready'?' ready':'')+(st.s==='loading'?' loading':'')+(st.s==='error'?' error':'')+(st.s==='missing'?' missing':'')+(st.s==='playing'?' playing':'');
  return <span className="say-wrap">
    <button type="button" className={cls} onClick={go} disabled={st.s==='missing'}
      aria-label={st.s==='missing'?'الصوت مش متاح':st.s==='loading'?'جاري التحميل':st.s==='error'?'النت ضعيف — اضغط للمحاولة':label} title={st.s==='missing'?'الصوت مش متاح':st.s==='loading'?'جاري التحميل':st.s==='error'?'النت ضعيف — اضغط للمحاولة':label}>
      {st.s==='loading'?<Loader2 size={size-2} className="say-spin"/>:st.s==='error'?<RotateCw size={size-2}/>:st.s==='playing'?<Volume2 size={size}/>:<Play size={size-2} fill="currentColor"/>}
    </button>
  </span>;
}
