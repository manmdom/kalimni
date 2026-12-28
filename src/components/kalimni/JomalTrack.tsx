'use client';
// «مسار الجمل» — المنهج الجديد: كل درس جملة واحدة جاهزة، وثلاثة مواقف تستعملها فيهم،
// وتقييم نطق أوتوماتيك، وبعدها المتعلم يبدّل كلمة ويقولها بلسانه.
// القاعدة: الموقع هو المدرس — يسمع، يحكم، يقول له شنو غلط وعلاش، ويخليه يعاود.
import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,Check,ChevronLeft,Mic,RotateCcw,Square,Volume2,Languages,Sparkles} from 'lucide-react';
import {mediaUrl} from '../../app/appkit';
import {audioSlug} from '../../lib/kalimni/audio';
import {assessSpeech,assessSignal,arSpell,applyAcoustic,applyVosk} from '../../app/assess';
import {voskText as runVosk,voskReady,voskDownload} from '../../app/vosk-check';
import {audioUrl} from '../../lib/kalimni/audio';
import {acousticFor} from '../../app/acoustic';
import type {Take} from '../../app/assess';
import {startNativeSpeech,stopNativeSpeech} from '../../app/native-speech';
import {hasPlatformAsr,modelCached,downloadModel,transcribe,transcribeDetailed,MODEL_MB} from '../../app/offline-asr';
import {transcribeCloud,cloudFailText,cloudAvailable} from '../../app/web-asr';
import {PronunciationReport} from './PronunciationReport';
import type {AsrEngine} from '../../app/offline-asr';
import {MascotClip} from './MascotClip';
import {templateLevels} from '../../app/templates';
import type {TemplateLesson} from '../../app/templates';

const arNum=(n:number|string)=>String(n).replace(/[٠١٢٣٤٥٦٧٨٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)));
const KEY_DONE='kalimni:v1:jomal-done';
const KEY_WEAK='kalimni:v1:jomal-weak';
const KEY_INTRO='kalimni:v1:jomal-intro';
const load=<T,>(k:string,def:T):T=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v??def}catch{return def}};
const save=(k:string,v:any)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms));
// الاختصارات ما تنطقش مثل ما تنكتب: I'm = آيم، don't = دونت. نحوّلها قبل ما نكتب الصوت.
const CONTRACT:Record<string,string>={
 "i'm":'آيم',"i'd":'آيد',"i'll":'آيل',"i've":'آيڤ',"it's":'إتس',"that's":'ذاتس',"there's":'ذيرز',
 "what's":'واتس',"let's":'ليتس',"don't":'دونت',"doesn't":'دَزنت',"can't":'كانت',"isn't":'إزنت',
 "aren't":'آرنت',"you're":'يور',"we're":'وير',"they're":'ذير',"he's":'هيز',"she's":'شيز',
 "couldn't":'كودنت',"wouldn't":'وودنت',"didn't":'ديدنت',"have to":'هاف تو',"thank you":'ثانك يو',
};
const spellWord=(w:string)=>{const k=w.toLowerCase().replace(/[^a-z']/g,'');if(CONTRACT[k])return CONTRACT[k];return arSpell(k)};
const spell=(s:string)=>s.split(/\s+/).map(spellWord).filter(Boolean).join(' ');

// تسجيل المتعلم محفوظ في المتصفح، يسمعه وقت ما يحب جنب الأصل
function openRecDB():Promise<any>{return new Promise((res,rej)=>{try{const r=indexedDB.open('kalimni-rec',1);r.onupgradeneeded=()=>{try{r.result.createObjectStore('rec')}catch{}};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}})}
async function recSave(k:string,b:Blob){try{const db=await openRecDB();await new Promise((res,rej)=>{const tx=db.transaction('rec','readwrite');tx.objectStore('rec').put(b,k);tx.oncomplete=()=>res(null);tx.onerror=()=>rej(tx.error)})}catch{}}
async function recLoad(k:string):Promise<Blob|null>{try{const db=await openRecDB();return await new Promise((res,rej)=>{const tx=db.transaction('rec','readonly');const g=tx.objectStore('rec').get(k);g.onsuccess=()=>res(g.result||null);g.onerror=()=>rej(g.error)})}catch{return null}}

function Line({en,ar,speak,label}:{en:string;ar?:string;speak:(s:string)=>void;label?:string}){
  return <div className="jm-line">
    {label&&<span className="jm-line-label">{label}</span>}
    <div className="jm-line-en" dir="ltr">
      <span>{en}</span>
      <button type="button" onClick={()=>speak(en)} aria-label={'اسمع: '+en}><Volume2 size={15}/></button>
    </div>
    {ar&&<div className="jm-line-ar">{ar}</div>}
  </div>;
}

// تحويل قنوات صوت لـWAV (يستعملوها فحص المحرّك الأوفلاين بلا مايك)
function wavFromChannels(chans: Float32Array[], rate: number): Blob {
  const n = chans[0].length, ch = chans.length, buf = new ArrayBuffer(44 + n * ch * 2), v = new DataView(buf);
  const wr = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)) };
  wr(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); wr(8, 'WAVE'); wr(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true);
  wr(36, 'data'); v.setUint32(40, n * ch * 2, true);
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) {
    const x = Math.max(-1, Math.min(1, chans[c][i]));
    v.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true); o += 2;
  }
  return new Blob([buf], { type: 'audio/wav' });
}
function wavFromFloat(samples: Float32Array, rate: number): Blob {
  const n = samples.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const wr = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)) };
  wr(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); wr(8, 'WAVE'); wr(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  wr(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const x = Math.max(-1, Math.min(1, samples[i])); v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true) }
  return new Blob([buf], { type: 'audio/wav' });
}

// «قولها»: تسجيل + حكم أوتوماتيك. ما نطلبش من المتعلم يقيّم روحو.
function SayStep({target,ar,speak,onPass,onSkip,onWeak,lessonId,slot,heading}:{
  target:string;ar?:string;speak:(s:string)=>void;onPass:(t:Take)=>void;onSkip:()=>void;onWeak:(w:string[])=>void;lessonId:string;slot:string;heading:string;
}){
  const [state,setState]=useState<'ask'|'asking'|'rec'|'checking'|'ready'>('ask');
  const [take,setTake]=useState<Take|null>(null);
  const [tries,setTries]=useState(0);
  const [url,setUrl]=useState('');
  const [err,setErr]=useState('');
  const [engine,setEngine]=useState<AsrEngine>('checking');
  const [voskCached,setVoskCached]=useState(false);
  const [voskDl,setVoskDl]=useState<number|null>(null);
  const takeBlob=useRef<Blob|null>(null);
  const [dl,setDl]=useState<number|null>(null);
  // ليش المحرّك الأوفلاين ما خدمش (كي يخدم، يبقى null)
  const [fail,setFail]=useState<{reason:string;detail:string}|null>(null);
  const autoAfterDl=useRef(false);
  const rec=useRef<any>(null);const chunks=useRef<Blob[]>([]);const startedAt=useRef(0);
  const recog=useRef<any>(null);const heard=useRef('');const nativeRec=useRef(false);
  useEffect(()=>{let on=true;setTake(null);setTries(0);setUrl('');setState('ask');
    recLoad('jomal:'+lessonId+':'+slot).then(b=>{if(on&&b)setUrl(URL.createObjectURL(b))});
    if(hasPlatformAsr())setEngine('platform');
    else modelCached().then(ok=>{if(on)setEngine(ok?'offline':'none')});
    voskReady().then(ok=>{if(on)setVoskCached(ok)});
    return()=>{on=false}},[lessonId,slot,target]);
  // فحص آلي للمحرّك بلا مايك: ياخد تسجيل حقيقي للجملة (الملف الصوتي)، ويزيد عليه ضجيج إذا حبّيت،
  // ويمشّيه في نفس المسار اللي يمشي فيه تسجيل المتعلم. ما يأثّر على شي إذا ما انطلبش.
  useEffect(()=>{
    if(typeof window==='undefined')return;
    (window as any).__kalimniSelfTest=async(noise=0,durMs=2600,mic=false,runs=1)=>{
      try{
        const r=await fetch(mediaUrl('audio',audioSlug(target)+'.mp3'));
        if(!r.ok)return 'clip-missing:'+r.status;
        let blob=await r.blob();
        if(mic){
          // نحاكيوا تسجيل المايك: 48 kHz ستيريو، صوت واطي (0.06)، وضجيج خفيف
          const ctx=new (window.AudioContext||(window as any).webkitAudioContext)();
          const buf=await ctx.decodeAudioData(await blob.arrayBuffer());
          const OAC=(window as any).OfflineAudioContext||(window as any).webkitOfflineAudioContext;
          const rate=48000;
          const off=new OAC(2,Math.ceil(buf.duration*rate),rate);
          const src=off.createBufferSource();src.buffer=buf;src.connect(off.destination);src.start();
          const rendered=await off.startRendering();
          const L=rendered.getChannelData(0),R=rendered.getChannelData(1);
          const l2=new Float32Array(L.length),r2=new Float32Array(R.length);
          for(let i=0;i<L.length;i++){const n1=(Math.random()*2-1)*0.01,n2=(Math.random()*2-1)*0.01;l2[i]=L[i]*0.06+n1;r2[i]=R[i]*0.06+n2}
          blob=wavFromChannels([l2,r2],rate);
          try{ctx.close()}catch{}
        }else if(noise>0){
          const ctx=new (window.AudioContext||(window as any).webkitAudioContext)();
          const buf=await ctx.decodeAudioData(await blob.arrayBuffer());
          const src=buf.getChannelData(0);
          const dst=new Float32Array(src.length);
          for(let i=0;i<src.length;i++)dst[i]=src[i]*(1-noise)+(Math.random()*2-1)*noise*0.35;
          blob=wavFromFloat(dst,buf.sampleRate);
          try{ctx.close()}catch{}
        }
        const log:string[]=[];
        let last:Take|null=null;
        for(let k=0;k<runs;k++){
          setState('checking');
          const rr=await recognize(blob,durMs);
          if(rr.take){last=rr.take;log.push('run'+(k+1)+': '+rr.take.level+' '+(rr.take.accuracy*100).toFixed(0)+'%')}
          else log.push('run'+(k+1)+': fail '+(rr.fail&&rr.fail.reason));
        }
        if(last){setTake(last);setState('ready');setTries(1)}else{setState('ask')}
        return log.join(' | ');
      }catch(e:any){return 'err:'+(e&&e.message)}
    };
    return()=>{try{delete (window as any).__kalimniSelfTest}catch{}};
  },[target]);
  const startRec=async()=>{
    setErr('');setTake(null);
    // رد فوري: طلب إذن المايك ممكن ياخد ثواني أو يتعلّق — الزر ما يبقاش ساكت
    setState('asking');
    try{
      const st=await navigator.mediaDevices.getUserMedia({audio:true});
      const mr=new MediaRecorder(st);
      chunks.current=[];
      mr.ondataavailable=(e:any)=>{if(e.data&&e.data.size)chunks.current.push(e.data)};
      mr.onstop=async()=>{
        st.getTracks().forEach((t:any)=>t.stop());
        const blob=new Blob(chunks.current,{type:chunks.current[0]?.type||'audio/webm'});
        takeBlob.current=blob;
        const durMs=Date.now()-startedAt.current;
        await recSave('jomal:'+lessonId+':'+slot,blob);
        setUrl(URL.createObjectURL(blob));
        setState('checking');
        try{recog.current&&recog.current.stop()}catch{}
        if(nativeRec.current){try{await stopNativeSpeech()}catch{};nativeRec.current=false}
        await sleep(650);
        let res:Take|null=null;
        if(heard.current.trim().length>1){res=assessSpeech(target,heard.current,durMs);res.source='browser'}
        let cloudWhy:string|null=null;
        if(!res){
          // المسار الثاني: سمع الكلام على سيرفر كَلِّمْني (Cloudflare Whisper) — يخدم على أي
          // متصفح فيه نت، بلا ما نزّلو ٤١ ميغا. ويب فقط (web-asr يردّ 'off' في التطبيق).
          const c=await transcribeCloud(blob);
          if(c.ok){
            const t=assessSpeech(target,c.text,durMs,c.words.map(w=>({word:w.word,conf:-1,start:w.start,end:w.end})));
            t.source='cloud';res=t;
          }else cloudWhy=cloudFailText(c.reason);
        }
        if(!res){
          // المسار الثالث: تعرّف أوفلاين (vosk) — يخدم بلا خدمات Google وبلا نت بعد التحميل
          const cached=await modelCached();
          if(cached){
            setState('checking');
            const r=await recognize(blob,durMs);
            if(r.take)res=r.take;
            if(r.fail){
              // نقولوها صراحة: شنو فشل، ماشي «ما قدرناش» وبس
              setFail(r.fail);
              if(r.fail.reason==='model-missing')setEngine('none');
            }else setFail(null);
          }else{
            // الموديل مازال ما تنزّلش: نعرضوا التنزيل في نفس الخطوة
            setFail({reason:'model-missing',detail:'model not cached on this device'});
            setEngine('none');
          }
        }
        if(res&&res.method==='speech'){
          // المقارنة الصوتية مع الأصل: النص وحدو ما يكشف النطق الغالط
          const ac=await acousticFor(blob,audioUrl(target));
          if(ac)applyAcoustic(res,ac.score);
          // التدقيق الأدق (Vosk) كي يكون الموديل محمّل: أقسى على الأزواج المتقاربة
          const vt=await runVosk(blob);
          if(vt)applyVosk(res,target,vt);
        }
        if(!res)res=await assessSignal(blob,target,cloudWhy?('ما قدرناش نسمعوا كلامك — '+cloudWhy+' قارن تسجيلك بالأصل، ولا عاود لما يتحسّن النت.'):undefined);
        setTake(res);setTries(t=>t+1);setState('ready');
        if(res.level!=='clear'&&res.level!=='unknown'){
          const w=(res.weak||[]).filter(x=>!x.heard||(x.known&&x.conf<0.8)).map(x=>x.word);
          onWeak(w.length?w:(res.missed||[]));
        }
      };
      startedAt.current=Date.now();heard.current='';
      mr.start();rec.current=mr;setState('rec');
      const SR=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
      if(SR){try{const r=new SR();r.lang='en-US';r.continuous=true;r.interimResults=true;r.onresult=(e:any)=>{let t='';for(let k=0;k<e.results.length;k++)t+=e.results[k][0].transcript+' ';heard.current=t};r.onerror=()=>{};r.start();recog.current=r}catch{}}
      else{const started=await startNativeSpeech((t:string)=>{heard.current=t});if(started)nativeRec.current=true}
    }catch(e:any){
      // التسجيل اختياري: مهما كان سبب الفشل (مايك مرفوض، ماكو مايك، متصفح ما يدعمش)،
      // المتعلم لازم يقدر يكمّل. نقولوا ليه السبب، وزر «تخطّي» تحت دايم موجود.
      const nm=String((e&&e.name)||'');
      setErr(nm==='NotAllowedError'||nm==='SecurityError'
        ? 'ما عندناش صلاحية المايك. التسجيل اختياري — تقدر تكمّل بلا تسجيل، ولا تسمح بالمايك من إعدادات المتصفح وتجرّب مرة ثانية.'
        : nm==='NotFoundError'||nm==='DevicesNotFoundError'||nm==='OverconstrainedError'
        ? 'ما لقيناش مايك في هذا الجهاز. التسجيل اختياري — تقدر تسمع وتكرّر وتكمّل بلا تسجيل.'
        : 'ما قدرناش نوصلوا للمايك في المتصفح هذا. التسجيل اختياري — تقدر تسمع وتكرّر وتكمّل بلا تسجيل.');
      setState('ask');
    }
  };
  // تعرّف مع إعادة محاولة على نفس الصوت: جرّبين بمستويين قبل ما نقولوا للمتعلم إنه فشل
  const recognize=async(blob:Blob,durMs:number):Promise<{take:Take|null;fail:{reason:string;detail:string}|null}>=>{
    let best:Take|null=null;
    let fail:{reason:string;detail:string}|null=null;
    for(const g of [1,2.5]){
      const out=await transcribeDetailed(blob,{gain:g});
      if(!out.ok){fail={reason:out.reason,detail:out.detail};continue}
      if(out.text.trim().length<2){fail={reason:'no-audio',detail:'empty transcript'};continue}
      const t=assessSpeech(target,out.text,durMs,out.words);
      if(!best||t.accuracy>best.accuracy)best=t;
      if(t.accuracy>=0.85)break;
    }
    // سمعنا صوت بس ما طابقش حتى كلمة: هذي «ما قدرناش»، ماشي جواب غلط بنسبة 0%
    if(best&&best.accuracy===0){
      return {take:{...best,level:'unknown',label:'ما قدرناش نسمعوا كلماتك',
        note:'سمعنا صوت في التسجيل، بس ما طابقش كلمات الجملة. عاودها بسرعة طبيعية وقريب من المايك.'},fail:null};
    }
    return {take:best,fail};
  };
  const doVosk=async()=>{
    setVoskDl(0);
    const ok=await voskDownload(setVoskDl);
    setVoskDl(null);
    if(!ok)return;
    setVoskCached(true);setEngine('offline');
    const b=takeBlob.current;
    if(b&&take){
      const vt=await runVosk(b);
      if(vt){applyVosk(take,target,vt);setTake({...take})}
    }
  };
  const doDownload=async()=>{
    setErr('');setFail(null);setDl(0);
    const ok=await downloadModel(setDl);
    if(!ok){setDl(null);setFail({reason:'download',detail:'model download failed'});return}
    setEngine('offline');setDl(null);
    if(autoAfterDl.current){autoAfterDl.current=false;await sleep(250);startRec()}
  };
  const stopRec=()=>{try{rec.current&&rec.current.state!=='inactive'&&rec.current.stop()}catch{}};
  const retry=()=>{setTake(null);setState('ask')};
  return <div className="jm-say">
    <p className="jm-say-head">{heading}</p>
    <p className="jm-say-target" dir="ltr">{target}</p>
    <p className="jm-say-spell" dir="rtl">{spell(target)}</p>
    {ar&&<p className="jm-say-ar">{ar}</p>}
    {engine==='none'&&!cloudAvailable()&&<div className="jm-asr">
      <b>متصفحك ما فيهش تعرّف على الكلام — ننزّلوا واحد يبقى في جهازك</b>
      <p>تنزيل مرة وحدة ({MODEL_MB} ميغا)، ويبقى مخزّن في التلفون. بعدها الصوت يتفرّغ جوّا جهازك بلا نت وبلا خدمات Google، وما يطلعش لأي مكان.</p>
      {dl===null
        ?<button type="button" className="jm-dl" onClick={()=>{autoAfterDl.current=true;doDownload()}}>نزّل التعرّف ({MODEL_MB} ميغا) وابدأ التسجيل</button>
        :<div className="jm-dl-bar"><i style={{width:dl+'%'}}/><span>{arNum(dl)}%</span></div>}
      {fail&&fail.reason==='download'&&<p className="jm-err">التنزيل ما كمّلش. جرّب مرة ثانية لما يكون النت مليح.</p>}
    </div>}
    {engine!=='none'&&fail&&(fail.reason==='wasm'||fail.reason==='decode')&&<div className="jm-asr">
      <b>التعرّف الأوفلاين ما قدرش يبدا في المتصفح هذا</b>
      <p>الموديل موجود في جهازك، بس المحرّك نفسه ما اشتغلش ({fail.reason==='wasm'?'WebAssembly ما اشتغلش':'التسجيل ما انقراش'}). هذا عيب في المتصفح ماشي في نطقك. جرّب تعاود، ولا استعمل Chrome، ولا كمّل بلا حكم.</p>
      <button type="button" className="jm-dl" onClick={()=>{setFail(null);autoAfterDl.current=true;doDownload()}}>عاود تنزيل المحرّك</button>
    </div>}
    <div className="jm-say-row">
      <button type="button" className="jm-listen" onClick={()=>speak(target)}><Volume2 size={16}/> اسمع الأصل</button>
      {state!=='rec'
        ?<button type="button" className="jm-rec" aria-busy={state==='asking'} disabled={state==='asking'} onClick={()=>{if(engine==='none'){autoAfterDl.current=true;doDownload()}else startRec()}}>
          <Mic size={16}/> {state==='asking'?'نستنّوا إذن المايك…':(engine==='none'&&!cloudAvailable()?('نزّل التعرّف ('+MODEL_MB+' ميغا) وابدأ'):(url?'سجّل مرة ثانية':'سجّل صوتك'))}</button>
        :<button type="button" className="jm-rec on" onClick={stopRec}><Square size={14}/> وقّف التسجيل</button>}
    </div>
    <p className="jm-say-opt">التسجيل اختياري — تقدر تسمع وتكرّر وتكمّل بلا تسجيل.</p>
    {state!=='rec'&&state!=='checking'&&<div className="jm-actions">
      <button type="button" className="skip-btn full" onClick={onSkip}>تخطّي الخطوة <ArrowLeft size={16}/></button>
    </div>}
    {err&&<p className="jm-err">{err}</p>}
    {url&&<div className="jm-play"><span>تسجيلك:</span><audio src={url} controls preload="metadata"/></div>}
    {state==='checking'&&<div className="jm-checking-row"><MascotClip state="think" className="jm-vclip"/><p className="jm-checking">قاعدين نسمعوا ونقارنوا…</p></div>}
    {state==='ready'&&take&&<div className={'jm-verdict '+take.level}>
      <div className="jm-vhead"><MascotClip state={take.level==='clear'||take.level==='almost'?'happy':take.level==='again'?'sad':'think'} className="jm-vclip"/>
      <b className="jm-vlabel">{take.label}</b></div>
      {take.level==='unknown'&&<p className="jm-vnote">ما نعطيوش حكم خاطر ما سمعناش الكلمات{fail?(' — السبب: '+(fail.reason==='wasm'?'المحرّك الأوفلاين ما اشتغلش في المتصفح هذا':fail.reason==='decode'?'التسجيل ما انقراش':'التعرّف ما تنزّلش')):''}. اسمع الأصل واسمع تسجيلك وقارن بروحك، ولا نزّل التعرّف وجرّب مرة ثانية.</p>}
      {take.method==='speech'
        ?<span className="jm-vacc">{arNum(Math.round(take.accuracy*100))}% من الكلمات صح</span>
        :<span className="jm-vacc">تقييم تقريبي</span>}
      <p className="jm-vnote">{take.note}</p>
      {take.report&&<PronunciationReport report={take.report} speak={speak} vosk={take.vosk}/>}
      {!voskCached&&<div className="vosk-cta">
        <b>تبي تدقيق أدق؟</b>
        <p>محرّك يسمع تسجيلك في جهازك ويقارنو حرف بحرف — يمسك الأزواج المتقاربة (letter / ladder) اللي Whisper يطبّعها.</p>
        {voskDl===null
          ?<button type="button" className="vosk-btn" onClick={doVosk}>نزّل محرّك التدقيق الأدق ({MODEL_MB} ميغا، مرة وحدة)</button>
          :<div className="vosk-bar"><i style={{width:voskDl+'%'}}/><span>{arNum(voskDl)}%</span></div>}
      </div>}
      {take.weak&&take.weak.length>0
        ?<div className="jm-weak">
          <b>كيفاش سمعنا كل كلمة — من الأضعف. اضغط عليها تسمعها:</b>
          {take.weak.map((w,k)=><button type="button" key={k} className={'jm-wrow '+(w.conf>=0.45?'hard':'gone')} onClick={()=>speak(w.word)}>
            <span className="jm-mw-en" dir="ltr">{w.word}</span>
            <span className="jm-mw-ar">{arSpell(w.word)||'—'}</span>
            <span className="jm-wl">{w.label}</span>
            {w.known&&<i className="jm-wbar"><b style={{width:Math.round(Math.max(0.04,w.conf)*100)+'%'}}/></i>}
          </button>)}
        </div>
        :take.missed.length>0&&<div className="jm-missed">
          <b>الكلمات هذي هي نقطة ضعفك — اضغط عليها تسمعها، وقولها معايا:</b>
          {take.missed.slice(0,8).map((w,k)=><button type="button" key={k} onClick={()=>speak(w)}>
            <span className="jm-mw-en" dir="ltr">{w}</span>
            <span className="jm-mw-ar">{arSpell(w)||'—'}</span>
          </button>)}
        </div>}
      <small className="jm-vsrc">{take.source==='cloud'
        ? 'الفحص من سمع الكلام على سيرفر كَلِّمْني (Whisper): تسجيلك اتحوّل نص وانقارن كلمة بكلمة بالجملة. الصوت ما يتخزّنش بعد الفحص.'
        : take.method==='speech'
        ? 'الفحص من تعرّف الكلام على تسجيلك: يقارن كلمة بكلمة ويقول واذا فهمناها — وضوح للمستمع، ماشي حكم على دقة نطق الحروف. الشريط هو ثقة التعرّف في الكلمة، ماشي درجة نطقك.'
        : 'المتصفح هذا ما فيهش التعرّف على الكلام، فما نعطيوش حكم.'}</small>
    </div>}
    {state==='ready'&&take&&(take.level==='clear'||take.level==='almost')&&<div className="jm-actions">
      <button type="button" className="primary-btn full" onClick={()=>onPass(take)}>كمّل <ArrowLeft size={16}/></button>
    </div>}
    {state==='ready'&&take&&take.level==='unknown'&&<div className="jm-actions">
      <button type="button" className="primary-btn full" onClick={()=>onPass(take)}>كمّل بلا حكم <ArrowLeft size={16}/></button>
    </div>}
    {state==='ready'&&take&&take.level==='again'&&tries<3&&<div className="jm-actions">
      <button type="button" className="primary-btn full" onClick={retry}>عاودها <Mic size={16}/></button>
    </div>}
    {state==='ready'&&take&&take.level==='again'&&tries>=3&&<div className="jm-actions">
      <button type="button" className="primary-btn full" onClick={()=>onPass(take)}>كمّل (ترجع في المراجعة)</button>
    </div>}
    {state==='ready'&&take&&(take.level==='clear'||take.level==='almost')&&<button type="button" className="jm-text" onClick={retry}><RotateCcw size={13}/> سجّل من جديد</button>}
  </div>;
}

function LessonView({lesson,index,total,speak,onClose,onDone,onWeak}:{
  lesson:TemplateLesson;index:number;total:number;speak:(s:string)=>void;onClose:()=>void;onDone:()=>void;onWeak:(w:string[])=>void;
}){
  const [step,setStep]=useState(0);
  const [typed,setTyped]=useState('');
  const [built,setBuilt]=useState('');
  // بعض الـswaps جملة كاملة على صياغة ثانية، ماشي كلمة تتكبّ في الفراغ.
  // نخزّنوها في full باش المتعلم ما يشوفش «___» ولا جملة مركّبة غلط.
  const [full,setFull]=useState('');
  const hasSlot=lesson.frame.indexOf('___')>=0;
  const steps=['الجملة','شنو تقول بيها','وين تستعملها','قولها','بدّلها'];
  const fPre=hasSlot?lesson.frame.split('___')[0]:'';
  const fSuf=hasSlot?(lesson.frame.split('___')[1]||''):'';
  const followsFrame=(en:string)=>!!fPre.trim()&&en.toLowerCase().indexOf(fPre.trim().toLowerCase())===0;
  const fillOf=(en:string)=>en.replace(fPre,'').replace(fSuf,'').replace(/[.,!?]/g,'').trim();
  const builtSentence=full?full:(hasSlot?(built?lesson.frame.replace('___',built):lesson.frame):built);
  const build=()=>{
    const w=typed.trim().replace(/[^A-Za-z'\- ]/g,'');
    if(!w)return;
    setFull('');
    setBuilt(w.replace(/^./,c=>c.toUpperCase()));
  };
  return <div className="jm-lesson">
    <div className="jm-ltop">
      <button type="button" className="jm-back" onClick={onClose}><ChevronLeft size={16}/> رجوع للقائمة</button>
      <span className="jm-step" dir="ltr">{arNum(step+1)} / {arNum(steps.length)}</span>
    </div>
    <div className="jm-progress"><i style={{width:((step+1)/steps.length*100)+'%'}}/></div>
    <div className="jm-lhead">
      <span className="tag">درس {arNum(index+1)} · {lesson.title}</span>
      <h2>{lesson.title}</h2>
    </div>

    {step===0&&<div className="jm-pane">
      <p className="jm-bigsentence" dir="ltr">{lesson.sentence}</p>
      <p className="jm-spell" dir="rtl">{spell(lesson.sentence)}</p>
      <p className="jm-ar">{lesson.ar}</p>
      <div className="jm-row">
        <button type="button" className="jm-listen big" onClick={()=>speak(lesson.sentence)}><Volume2 size={17}/> اسمعها</button>
      </div>
      <div className="jm-frame">
        <span>القالب اللي تخدم بيه</span>
        <b dir="ltr">{lesson.frame}</b>
        {hasSlot&&<small>الفراغ تحط فيه أي حاجة تناسبك — اسم، مكان، حاجة تحبها.</small>}
      </div>
      <div className="jm-actions"><button type="button" className="primary-btn full" onClick={()=>setStep(1)}>فهمتها، كمّل <ArrowLeft size={16}/></button></div>
    </div>}

    {step===1&&<div className="jm-pane">
      <p className="jm-why">{lesson.why}</p>
      <div className="jm-teach">
        <b>كيف تقولها</b>
        <p>كلمة كلمة: <span dir="rtl">{spell(lesson.sentence)}</span></p>
        <p>اسمعها مرة، وبعدها قولها معايا بصوت عالي قبل ما نسجّل.</p>
      </div>
      <div className="jm-actions"><button type="button" className="primary-btn full" onClick={()=>setStep(2)}>وين نستعملها؟ <ArrowLeft size={16}/></button></div>
    </div>}

    {step===2&&<div className="jm-pane">
      <p className="jm-why">نفس الجملة تخدم في أكثر من موضع. شوف هذي المواقف الثلاثة:</p>
      {lesson.situations.map((s,i)=><div className="jm-sit" key={i}>
        <span className="jm-where">{s.where}</span>
        <Line en={s.you} ar={s.arYou} speak={speak} label="أنت"/>
        <Line en={s.them} ar={s.arThem} speak={speak} label="اللي قدامك"/>
      </div>)}
      <div className="jm-actions"><button type="button" className="primary-btn full" onClick={()=>setStep(3)}>توا دورك: قولها <ArrowLeft size={16}/></button></div>
    </div>}

    {step===3&&<SayStep target={lesson.sentence} ar={lesson.ar} speak={speak} lessonId={lesson.id} slot="base"
      heading="قول الجملة بصوتك — لما توقف، نشوفوا وإذا فهمنا كلماتك."
      onWeak={onWeak} onPass={()=>setStep(4)} onSkip={()=>setStep(4)}/>}

    {step===4&&<div className="jm-pane">
      <p className="jm-why">آخر خطوة: بدّل كلمة وحدة وخليها جملتك انت. هكي الجملة تولّي تخدم في مواضع ثانية.</p>
      {hasSlot?<>
        <div className="jm-frame">
          <span>القالب</span>
          <b dir="ltr">{lesson.frame}</b>
        </div>
        <div className="jm-swaps">
          {lesson.swaps.map((w,i)=><button type="button" key={i} className={full===w.en?'on':''} onClick={()=>{if(followsFrame(w.en)){setFull('');setTyped(fillOf(w.en));setBuilt('')}else{setBuilt('');setTyped('');setFull(w.en)}}}>
            <span dir="ltr">{w.en}</span><small>{w.ar}</small>
          </button>)}
        </div>
        <input className="prod-input" dir="ltr" lang="en" value={typed} placeholder="اكتب كلمتك هنا"
          autoCapitalize="off" autoCorrect="off" spellCheck={false} onChange={e=>{setTyped(e.target.value);setBuilt('');setFull('')}}/>
        {!built&&!full&&<div className="jm-actions"><button type="button" className="primary-btn full" disabled={!/^[A-Za-z'\-][A-Za-z'\- ]{0,59}$/.test(typed.trim())} onClick={build}>ركّب الجملة <Check size={16}/></button></div>}
      </>:<>
        <div className="jm-swaps">
          {lesson.swaps.map((w,i)=><button type="button" key={i} className={built===w.en?'on':''} onClick={()=>setBuilt(w.en)}>
            <span dir="ltr">{w.en}</span><small>{w.ar}</small>
          </button>)}
        </div>
      </>}
      {(built||full)&&<SayStep target={builtSentence} speak={speak} lessonId={lesson.id} slot="swap"
        heading="قول جملتك انت — نفس الفحص." onWeak={onWeak}
        onPass={()=>onDone()} onSkip={()=>onDone()}/>}
      {!(built||full)&&<div className="jm-actions">
        <button type="button" className="primary-btn full" onClick={()=>onDone()}>كمّل الدرس بلا تبديل <ArrowLeft size={16}/></button>
      </div>}
    </div>}

    <div className="jm-dots">{steps.map((s,i)=><span key={s} className={i<=step?'on':''} title={s}/>)}</div>
  </div>;
}

// عتبة المستوى: شنو الحرف وشنو الصوت — تبان قبل الدرس الأول، ماشي درس
function IntroCard({intro,speak,onStart}:{intro:any;speak:(s:string)=>void;onStart:()=>void}){
  // كل كلمة في تدريب العتبة لها ملف صوتي خاص. قبل كذا كان الزر يبان كأنه ما يديرش حاجة
  // لما الملف ناقص؛ توا فيه حالة تحميل، ورسالة واضحة لو الصوت ما اشتغلش.
  const [wordState,setWordState]=useState<{w:string;st:'loading'|'error'}|null>(null);
  const playWord=(word:string)=>{
    const w=String(word||'').trim();
    if(!w)return;
    setWordState({w,st:'loading'});
    try{
      const a=new Audio(mediaUrl('audio',audioSlug(w)+'.mp3'));
      a.onplaying=()=>setWordState(null);
      a.onerror=()=>setWordState({w,st:'error'});
      const pr:any=a.play();
      if(pr&&typeof pr.catch==='function')pr.catch(()=>setWordState({w,st:'error'}));
    }catch{setWordState({w,st:'error'})}
  };
  return <div className="jm-intro">
    <span className="jm-intro-badge">{intro.badge}</span>
    <h2>{intro.title}</h2>
    <p className="jm-intro-lead">{intro.lead}</p>
    <div className="jm-intro-nums">
      {intro.numbers.map((x:any,i:number)=><div className="jm-intro-num" key={i}>
        <b>{arNum(x.n)}</b><span>{x.label}</span><small>{x.note}</small>
      </div>)}
    </div>
    <p className="jm-intro-guide">{intro.guide}</p>
    <div className="jm-intro-drill">
      <b>{intro.drillTitle}</b>
      <p>{intro.drillIntro}</p>
      <div className="jm-intro-words">
        {intro.drill.map((w:any,i:number)=><button type="button" key={i}
          className={wordState&&wordState.w===w.word?'is-'+wordState.st:''}
          aria-busy={!!(wordState&&wordState.w===w.word&&wordState.st==='loading')}
          onClick={()=>playWord(w.word)}>
          <span dir="ltr">{w.word}</span><small>{w.ar}</small>
          {wordState&&wordState.w===w.word&&wordState.st==='loading'?<span aria-hidden="true">…</span>:<Volume2 size={13}/>}
        </button>)}
      </div>
      {wordState&&wordState.st==='error'&&<p className="jm-err" role="alert">صوت «{wordState.w}» ما اشتغلش. دوس مرة ثانية — ولو بقى، عاود تحميل الصفحة.</p>}
    </div>
    <p className="jm-intro-rule">{intro.rule}</p>
    <button type="button" className="primary-btn full" onClick={onStart}>{intro.cta} <ArrowLeft size={16}/></button>
  </div>;
}

function NoteView({level,speak,onLesson}:{level:any;speak:(s:string)=>void;onLesson:(id:string)=>void}){
  if(!level.note)return null;
  return <div className="jm-note">
    <button type="button" className="jm-back" onClick={()=>onLesson('')}><ChevronLeft size={16}/> رجوع</button>
    <h2>{level.note.title}</h2>
    <p className="jm-why">{level.note.intro}</p>
    {level.note.rules.map((r:any,i:number)=><div className="jm-rule" key={i}>
      <b>{arNum(i+1)}. {r.name}</b>
      <p>{r.body}</p>
      <div className="jm-rule-lessons">{r.lessons.map((id:string)=>{
        const l=level.lessons.find((x:any)=>x.id===id);
        return l?<button type="button" key={id} onClick={()=>onLesson(id)}><span dir="ltr">{l.sentence}</span></button>:null;
      })}</div>
    </div>)}
  </div>;
}

export function JomalTrack({speak,onAward}:{speak:(s:string)=>void;onAward?:()=>void}){
  const [levelId,setLevelId]=useState<string>(templateLevels[0]?.id||'A0');
  const level=templateLevels.find(l=>l.id===levelId)||templateLevels[0];
  const [done,setDone]=useState<string[]>([]);
  const [weak,setWeak]=useState<Record<string,number>>({});
  const [open,setOpen]=useState('');
  const [showNote,setShowNote]=useState(false);
  const [introSeen,setIntroSeen]=useState<string[]>([]);
  const [showIntro,setShowIntro]=useState(false);
  useEffect(()=>{
    const reload=()=>{setDone(load<string[]>(KEY_DONE,[]));setWeak(load<Record<string,number>>(KEY_WEAK,{}));setIntroSeen(load<string[]>(KEY_INTRO,[]))};
    reload();
    // المزامنة تكتب تقدّم مسار الجمل في localStorage بعد الدمج: نعاود نقراه بلا إعادة تحميل
    window.addEventListener('kalimni:jomal',reload);
    window.addEventListener('storage',reload);
    return ()=>{window.removeEventListener('kalimni:jomal',reload);window.removeEventListener('storage',reload)};
  },[]);
  useEffect(()=>{setShowIntro(!!level.intro&&!introSeen.includes(level.id))},[levelId,introSeen]);
  const dismissIntro=()=>{setShowIntro(false);setIntroSeen(prev=>{const n=prev.includes(level.id)?prev:[...prev,level.id];save(KEY_INTRO,n);return n})};
  const markDone=(id:string)=>{
    setDone(prev=>{if(prev.includes(id))return prev;const next=[...prev,id];save(KEY_DONE,next);return next});
    try{onAward&&onAward()}catch{}
  };
  const addWeak=(words:string[])=>{
    if(!words.length)return;
    setWeak(prev=>{const next={...prev};words.forEach(w=>{const k=w.toLowerCase();if(k.length>1)next[k]=(next[k]||0)+1});save(KEY_WEAK,next);return next});
  };
  const weakList=useMemo(()=>Object.entries(weak).sort((a,b)=>b[1]-a[1]).slice(0,12),[weak]);
  const pct=Math.round(done.length/level.lessons.length*100);
  const current=level.lessons.find(l=>l.id===open);

  const railRef=useRef<HTMLDivElement|null>(null);
  const centerActive=()=>{
    const rail=railRef.current; if(!rail)return;
    const el=rail.querySelector('.jm-lvl.on') as HTMLElement|null; if(!el)return;
    const rr=rail.getBoundingClientRect(), er=el.getBoundingClientRect();
    const delta=(er.left-rr.left)-(rr.width-er.width)/2;
    rail.scrollLeft+=delta;
  };
  useEffect(()=>{centerActive()},[level.id]);


  if(showNote)return <NoteView level={level} speak={speak} onLesson={(id)=>{setShowNote(false);if(id)setOpen(id)}}/>;
  if(current)return <LessonView lesson={current} index={level.lessons.indexOf(current)} total={level.lessons.length}
    speak={speak} onClose={()=>setOpen('')} onWeak={addWeak}
    onDone={()=>{markDone(current.id);setOpen('')}}/>;

  const chips=templateLevels.length>1?<div className="jm-levels" ref={(el)=>{railRef.current=el;if(el)requestAnimationFrame(centerActive)}}>
    {templateLevels.map(l=>{
      const d=l.lessons.filter(x=>done.includes(x.id)).length;
      return <button type="button" key={l.id} className={'jm-lvl'+(l.id===level.id?' on':'')} onClick={()=>setLevelId(l.id)}>
        <b>{l.id}</b><small>{l.name} · {arNum(d)}/{arNum(l.lessons.length)}</small>
      </button>;
    })}
  </div>:null;

  if(showIntro&&level.intro)return <div className="jm">
    <div className="k-head">
      <h1>مسار الجمل — مستوى {level.id}</h1>
      <p>{level.goal}</p>
    </div>
    {chips}
    <IntroCard intro={level.intro} speak={speak} onStart={dismissIntro}/>
  </div>;

  return <div className="jm">
    <div className="k-head">
      <h1>مسار الجمل — مستوى {level.id}</h1>
      <p>{level.goal}</p>
    </div>
    {chips}
    <div className="jm-hero">
      <div className="jm-hero-copy">
        <span className="jm-badge"><Languages size={13}/> المنهج الجديد · نموذج</span>
        <b>{arNum(level.lessons.length)} جملة جاهزة، جملة في كل درس.</b>
        <p>ما فماش قوائم كلمات ولا قواعد قبل الكلام: تسمع الجملة، تفهم وين تستعملها، تقولها، ونحكموا على نطقك — وبعدها تبدّل كلمة وتقولها بلسانك.</p>
        <div className="jm-hero-actions">
          <button type="button" className="primary-btn" onClick={()=>setOpen(level.lessons.find(l=>!done.includes(l.id))?.id||level.lessons[0].id)}>
            {done.length?'كمّل من وين وقفت':'ابدا أول جملة'} <ArrowLeft size={15}/>
          </button>
          <button type="button" className="jm-text light" onClick={()=>setShowNote(true)}><Sparkles size={14}/> شنو تعلمت في المستوى</button>
          {level.intro&&<button type="button" className="jm-text light" onClick={()=>setShowIntro(true)}><Languages size={14}/> {level.intro.reopen}</button>}
        </div>
      </div>
      <div className="jm-ring">
        <b>{arNum(pct)}%</b>
        <small>{arNum(done.length)} من {arNum(level.lessons.length)}</small>
      </div>
    </div>

    {weakList.length>0&&<div className="jm-weak">
      <b>نقاط ضعفك — الكلمات اللي تطلعلك حمراء ترجع هنا، قولها كل يوم مرة:</b>
      <div className="jm-weak-list">{weakList.map(([w,n])=><button type="button" key={w} onClick={()=>speak(w)}>
        <span dir="ltr">{w}</span><small>{arSpell(w)}</small>{n>1&&<i>×{arNum(n)}</i>}
      </button>)}</div>
    </div>}

    <div className="jm-grid">
      {level.lessons.map((l,i)=>{
        const isDone=done.includes(l.id);
        return <button type="button" key={l.id} className={'jm-card'+(isDone?' done':'')} onClick={()=>setOpen(l.id)}>
          <span className="jm-num">{isDone?<Check size={15}/>:arNum(i+1)}</span>
          <span className="jm-card-body">
            <b>{l.title}</b>
            <span className="jm-card-en" dir="ltr">{l.sentence}</span>
            <small>{l.ar}</small>
          </span>
          <ChevronLeft size={16} className="jm-chev"/>
        </button>;
      })}
    </div>
  </div>;
}
