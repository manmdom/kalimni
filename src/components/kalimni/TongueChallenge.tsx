'use client';
import {Num} from './motionx';
// «تحدي اللهجة» — تقرا جملة بصوت عالي، والموقع يقيس الوقت والدقة والكلمات الغلط.
// الحكم من نفس محرّك الموقع (assess.ts + settle) — ما فيه حكم جديد ولا حساب مختلف.
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Mic,Square,RotateCcw,Shuffle,Play,Trophy} from 'lucide-react';
import {assessSpeech,assessSignal,applyAcoustic,applyVosk} from '../../app/assess';
import type {Take} from '../../app/assess';
import {transcribeCloud,cloudFailText} from '../../app/web-asr';
import {acousticFor} from '../../app/acoustic';
import {audioUrl} from '../../lib/kalimni/audio';
import {startNativeSpeech,stopNativeSpeech} from '../../app/native-speech';
import {PronunciationReport} from './PronunciationReport';
import {SayBtn} from './SayBtn';
import {tongueItems,tongueGroups,tongueStart,saveTongueRun,readTongue,TONGUE_MIN_ACC} from '../../app/tongue';
import type {TongueItem,TongueBest} from '../../app/tongue';

const words=(s:string)=>s.trim().split(/\s+/).filter(Boolean).length;
const sec1=(n:number)=>String(Math.round(n*10)/10);

export function TongueResult({item,take,secs,best,isBestTime,isBestAcc,onAgain,onNext,onNew}:{
  item:TongueItem; take:Take; secs:number; best:TongueBest; isBestTime:boolean; isBestAcc:boolean;
  onAgain:()=>void; onNext:()=>void; onNew:()=>void;
}){
  const total=words(item.en);
  const ok=(take.report?take.report.words.filter(w=>w.status==='ok').length:0);
  const acc=Math.round(take.accuracy*100);
  const wpm=secs>0?Math.round(total/secs*60):0;
  return <div className="tg-result">
    <div className="tg-stats">
      <div className="tg-stat"><small>الوقت</small><b>{sec1(secs)}<i>ث</i></b></div>
      <div className="tg-stat"><small>الدقة</small><b><Num value={acc}/><i>%</i></b></div>
      <div className="tg-stat"><small>السرعة</small><b><Num value={wpm}/><i>كلمة/د</i></b></div>
    </div>
    <p className={'tg-words '+(acc>=70?'ok':'no')}>{ok} من {total} كلمة صح</p>
    {(isBestTime||isBestAcc)&&<p className="tg-best"><Trophy size={13}/> أحسن رقم جديد{isBestTime?' · أسرع وقت':''}{isBestAcc?' · أعلى دقة':''}</p>}
    <div className={'tg-verdict '+take.level}>
      <b className="verdict-label">{take.label}</b>
      <p className="verdict-note">{take.note}</p>
      {take.report&&<PronunciationReport report={take.report} speak={()=>{}} vosk={take.vosk} latin/>}
    </div>
    <p className="tg-bestline">أحسنك في هذي الجملة: {best.t?sec1(best.t)+' ث':'—'} · {best.a?best.a+'%':'—'}</p>
    <div className="tg-actions">
      <button className="primary-btn" onClick={onAgain}><RotateCcw size={15}/> عاود</button>
      <button className="primary-btn tg-ghost" onClick={onNext}>التالي <ArrowLeft size={15}/></button>
      <button className="text-button" onClick={onNew}><Shuffle size={14}/> جملة جديدة</button>
    </div>
  </div>;
}

export function TongueChallenge(){
  const [i,setI]=useState(tongueStart);
  const [phase,setPhase]=useState<'pick'|'count'|'rec'|'ready'>('pick');
  const [count,setCount]=useState(3);
  const [secs,setSecs]=useState(0);
  const [take,setTake]=useState<Take|null>(null);
  const [busy,setBusy]=useState(false);
  const [err,setErr]=useState('');
  const [best,setBest]=useState<TongueBest>({t:0,a:0});
  const [recFlag,setRecFlag]=useState<{t:boolean;a:boolean}>({t:false,a:false});
  const [live,setLive]=useState(0);
  const item=tongueItems[i];
  const chunks=useRef<Blob[]>([]);const rec=useRef<any>(null);const startedAt=useRef(0);
  const heard=useRef('');const recog=useRef<any>(null);const nativeRec=useRef(false);const tick=useRef<any>(null);
  useEffect(()=>{setBest(readTongue()[item.id]||{t:0,a:0})},[item.id]);
  useEffect(()=>()=>{try{clearInterval(tick.current)}catch{}},[]);

  const pick=(n:number)=>{setI(n);setPhase('pick');setTake(null);setErr('');setSecs(0)};
  const random=()=>{let n=i;while(n===i&&tongueItems.length>1)n=Math.floor(Math.random()*tongueItems.length);pick(n)};

  const begin=()=>{setErr('');setTake(null);setPhase('count');setCount(3)};
  useEffect(()=>{
    if(phase!=='count')return;
    if(count<=0){startRec();return}
    const t=setTimeout(()=>setCount(c=>c-1),700);
    return ()=>clearTimeout(t);
  },[phase,count]);

  const startRec=async()=>{
    try{
      const st=await navigator.mediaDevices.getUserMedia({audio:true});
      const mr=new MediaRecorder(st);
      chunks.current=[];
      mr.ondataavailable=(e:any)=>{if(e.data&&e.data.size)chunks.current.push(e.data)};
      mr.onstop=async()=>{
        st.getTracks().forEach((t:any)=>t.stop());
        try{clearInterval(tick.current)}catch{}
        const blob=new Blob(chunks.current,{type:chunks.current[0]?.type||'audio/webm'});
        const durMs=Date.now()-startedAt.current;
        setSecs(durMs/1000);
        setPhase('ready');setBusy(true);
        try{recog.current&&recog.current.stop()}catch{}
        if(nativeRec.current){try{await stopNativeSpeech()}catch{};nativeRec.current=false}
        await new Promise(r=>setTimeout(r,600));
        let res:Take|null=null;
        if(heard.current.trim().length>1){res=assessSpeech(item.en,heard.current,durMs);res.source='browser'}
        let why:string|null=null;
        if(!res){
          const c=await transcribeCloud(blob);
          if(c.ok){const t=assessSpeech(item.en,c.text,durMs,c.words.map(w=>({word:w.word,conf:-1,start:w.start,end:w.end})));t.source='cloud';res=t}
          else why=cloudFailText(c.reason);
        }
        if(res&&res.method==='speech'){
          const ac=await acousticFor(blob,audioUrl(item.en));
          if(ac)applyAcoustic(res,ac.score);
        }
        if(!res)res=await assessSignal(blob,item.en,why?('ما قدرناش نسمعوا كلامك — '+why):undefined);
        const acc=Math.round(res.accuracy*100);
        const saved=saveTongueRun(item.id,(Date.now()-startedAt.current)/1000,acc);
        setBest(saved.best);setRecFlag({t:saved.faster,a:saved.sharper});
        setTake(res);setBusy(false);
      };
      startedAt.current=Date.now();heard.current='';
      mr.start();rec.current=mr;setPhase('rec');setLive(0);
      tick.current=setInterval(()=>setLive((Date.now()-startedAt.current)/1000),100);
      const SR=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
      if(SR){try{const r=new SR();r.lang='en-US';r.continuous=true;r.interimResults=true;r.onresult=(e:any)=>{let t='';for(let k=0;k<e.results.length;k++)t+=e.results[k][0].transcript+' ';heard.current=t};r.onerror=()=>{};r.start();recog.current=r}catch{}}
      else{const started=await startNativeSpeech((t:string)=>{heard.current=t});if(started)nativeRec.current=true}
    }catch(e:any){
      const nm=String((e&&e.name)||'');
      setErr(nm==='NotAllowedError'||nm==='SecurityError'?'ما عندناش صلاحية المايك — اسمح بالميكروفون من المتصفح وعاود.'
        :nm==='NotFoundError'||nm==='DevicesNotFoundError'?'ما لقيناش مايك في هذا الجهاز.':'ما قدرناش نوصلوا للمايك في المتصفح هذا.');
      setPhase('pick');
    }
  };
  const stopRec=()=>{try{rec.current&&rec.current.stop()}catch{}};

  if(phase==='count') return <div className="tg tg-count-wrap">
    <p className="tg-eyebrow">تحدي اللهجة</p>
    <div className="tg-count" key={count}>{count>0?count:'يلا!'}</div>
    <p className="tg-sentence" dir="ltr">{item.en}</p>
    <p className="tg-ar">{item.ar}</p>
    <p className="tg-hint">اقراها بصوت عالي وواضح أول ما يختفي العد.</p>
  </div>;

  if(phase==='rec') return <div className="tg tg-rec-wrap">
    <p className="tg-eyebrow">قاعدين نسمعوك…</p>
    <div className="tg-timer">{sec1(live)}<i>ث</i></div>
    <p className="tg-sentence" dir="ltr">{item.en}</p>
    <p className="tg-ar">{item.ar}</p>
    <button className="tg-stop" onClick={stopRec}><Square size={16}/> وقّفت القراية</button>
  </div>;

  if(phase==='ready'){
    if(busy||!take) return <div className="tg"><p className="tg-eyebrow">تحدي اللهجة</p><p className="tg-hint">قاعدين نحسبوا النتيجة…</p></div>;
    return <div className="tg">
      <p className="tg-eyebrow">تحدي اللهجة</p>
      <p className="tg-sentence small" dir="ltr">{item.en}</p>
      <TongueResult item={item} take={take} secs={secs} best={best} isBestTime={recFlag.t} isBestAcc={recFlag.a}
        onAgain={()=>begin()} onNext={()=>pick((i+1)%tongueItems.length)} onNew={random}/>
    </div>;
  }

  return <div className="tg">
    <div className="tg-head">
      <div><p className="tg-eyebrow">تحدي اللهجة</p><h2>اقراها بصوت عالي — نقيسوا الوقت والدقة</h2></div>
      <button className="tg-random" onClick={random}><Shuffle size={15}/> جملة عشوائية</button>
    </div>
    {err&&<p className="sayit-err">{err}</p>}
    <div className="tg-card">
      <span className="tg-tag">{item.tag}</span>
      <p className="tg-sentence" dir="ltr">{item.en}</p>
      <p className="tg-ar">{item.ar}</p>
      <div className="tg-row">
        <button className="primary-btn tg-start" onClick={begin}><Mic size={16}/> ابدأ</button>
        <SayBtn text={item.en} size={16} label="اسمع الأصل"/>
        {best.t>0&&<span className="tg-bestchip"><Trophy size={12}/> {sec1(best.t)}ث · {best.a}%</span>}
      </div>
      <p className="tg-hint">أحسن وقت يتحسب بس لما الدقة {TONGUE_MIN_ACC}% ولا أكثر.</p>
    </div>
    <div className="tg-groups">
      {tongueGroups.map(g=><div className="tg-group" key={g.key}>
        <p className="tg-list-title">{g.label}<span className="tg-count-chip">{g.items.length}</span></p>
        <div className="tg-list">
          {g.items.map(it=>{const n=tongueItems.findIndex(x=>x.id===it.id);return <button key={it.id} className={'tg-item'+(n===i?' on':'')} onClick={()=>pick(n)}>
            <span className="tg-item-en" dir="ltr">{it.en}</span>
            <span className="tg-item-ar">{it.ar}</span>
            <span className="tg-item-tag">{it.kind==='course'?(it.level||'')+' · '+it.tag:it.tag}</span>
          </button>})}
        </div>
      </div>)}
    </div>
  </div>;
}
