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
  const go=()=>{if(st.s==='missing')return;if(onPlay)onPlay(text);else playText(text)};
  const cls='say '+(className||'')+(st.s==='ready'?' ready':'')+(st.s==='loading'?' loading':'')+(st.s==='error'?' error':'')+(st.s==='missing'?' missing':'')+(st.s==='playing'?' playing':'');
  return <span className="say-wrap">
    <button type="button" className={cls} onClick={go} disabled={st.s==='missing'}
      aria-label={st.s==='missing'?'الصوت مش متاح':label} title={st.s==='missing'?'الصوت مش متاح':label}>
      {st.s==='loading'?<Loader2 size={size-2} className="say-spin"/>:st.s==='error'?<RotateCw size={size-2}/>:st.s==='playing'?<Volume2 size={size}/>:<Play size={size-2} fill="currentColor"/>}
    </button>
    {st.s==='loading'&&<small className="say-cap">جاري التحميل{st.p>0?' '+st.p+'%':''}</small>}
    {st.s==='error'&&<small className="say-cap bad" onClick={()=>{setStatus(text,'idle');go()}}>النت ضعيف — عاود</small>}
    {st.s==='missing'&&<small className="say-cap bad">الصوت مش متاح</small>}
    {st.s==='ready'&&<small className="say-cap ok">جاهز ✓</small>}
  </span>;
}
