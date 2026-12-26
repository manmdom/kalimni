'use client';
import {useEffect,useMemo,useState} from 'react';
import {BASE} from '../../app/base';
import qrcode from 'qrcode-generator';
import {certificateSvg} from './certificate-art';

// Two lines about each level, in the certificate's uppercase voice.
const CERT_DESC:Record<string,[string,string]>={
  A0:['READS, WRITES AND PRONOUNCES THE ENGLISH SOUNDS AND LETTERS','GREETS, INTRODUCES HIMSELF AND HOLDS THE FIRST SHORT CONVERSATION'],
  A1:['HANDLES EVERYDAY SITUATIONS IN COMPLETE SENTENCES','TALKS ABOUT HIS DAY, HIS FAMILY, HIS WORK AND HIS RECENT PAST'],
  A2:['MANAGES TRAVEL, WORK AND HEALTH SITUATIONS','DESCRIBES THE PAST, MAKES PLANS AND COMPARES WITH CONFIDENCE'],
  B1:['TELLS EXPERIENCES, PLANS AND OPINIONS IN CONNECTED SPEECH','DEALS WITH WORK, TRAVEL AND STUDY SITUATIONS WITH CONFIDENCE'],
  B2:['SPEAKS ACCURATELY ABOUT COMPLEX SITUATIONS AND ARGUES A POINT','WRITES FORMAL LETTERS AND UNDERSTANDS LONG TEXTS'],
  C1:['SPEAKS AND WRITES WITH PRECISION AND FLEXIBILITY','UNDERSTANDS COMPLEX TEXTS AND JOINS A SPECIALISED DISCUSSION'],
};
const CERT_LEVEL_EN:Record<string,string>={A0:'BEGINNER',A1:'ELEMENTARY',A2:'PRE-INTERMEDIATE',B1:'INTERMEDIATE',B2:'UPPER-INTERMEDIATE',C1:'ADVANCED'};
// CEFR equivalence: the zero level sits below A1, the rest map straight across.
const CERT_CEFR:Record<string,string>={A0:'Pre-A1',A1:'A1',A2:'A2',B1:'B1',B2:'B2',C1:'C1'};
// Four outcomes per level, taken from what that level actually teaches.
const CERT_OUTCOMES:Record<string,string[]>={
  A0:['Recognizes and pronounces basic English sounds.','Reads and writes basic English words.','Introduces oneself in English.','Engages in simple everyday conversations.'],
  A1:['Talks about family, friends and daily routine.','Describes people, places and the home in simple sentences.','Asks and answers questions in the present simple.','Handles shopping, directions and a visit to the doctor.'],
  A2:['Narrates past events with the past simple and continuous.','Makes plans and predictions about the future.','Gives advice and states obligation with should, must and have to.','Compares things and handles travel, airport and health situations.'],
  B1:['Describes experiences with the present perfect and past simple.','Talks about duration with for, since and ago.','Handles first and second conditionals and reported ideas.','Discusses habits, deduction and comparison with confidence.'],
  B2:['Uses perfect tenses and the third conditional accurately.','Writes in the passive and reports speech at length.','Emphasizes, hedges and joins ideas in formal writing.','Handles mixed conditionals and advanced phrasal verbs.'],
  C1:['Uses inversion and cleft sentences for emphasis.','Writes with parallelism, contrast and nominalization.','Manages hedging, formality and academic linking.','Uses idioms and three-part phrasal verbs precisely.'],
};
// The QR has to open the host the learner is really on. On the web that is this origin;
// inside the app the WebView origin is localhost, so the public site is used there.
function verifyBase():string{
  try{
    const o=location.origin;
    if(/^https:\/\//.test(o)&&!/localhost|127\.0\.0\.1/.test(o)) return o+'/verify/';
  }catch{}
  return 'https://kalimni.pages.dev/verify/';
}

// A certificate is issued once and then kept: the sheet, the QR and the verify
// page all read this same record, so the printed number and date never drift.
type CertRecord={id:string;level:string;name:string;cefr:string;course:string;issued:string;hours:string;assessment:string;outcomes:string[];createdAt:number};
const REC_KEY='kalimni:cert-records';
function readRecords():Record<string,CertRecord>{
  try{const v=JSON.parse(localStorage.getItem(REC_KEY)||'{}');return v&&typeof v==='object'?v:{}}catch{return {}}
}
function storeRecord(r:CertRecord){
  try{const all=readRecords();all[r.id]=r;localStorage.setItem(REC_KEY,JSON.stringify(all))}catch{}
}

function b64url(s:string):string{
  const bytes=new TextEncoder().encode(s);
  let bin='';bytes.forEach(b=>{bin+=String.fromCharCode(b)});
  return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function qrPath(text:string):{n:number;d:string}|null{
  try{
    const qr=(qrcode as any)(0,'M');
    qr.addData(text);qr.make();
    const n=qr.getModuleCount();
    let d='';
    for(let r=0;r<n;r++)for(let c=0;c<n;c++){if(qr.isDark(r,c))d+='M'+c+' '+r+'h1v1h-1z'}
    return {n,d};
  }catch{return null}
}

// The woff2 files the picture needs. The site build serves them from /kalimni/fonts,
// the app bundle from /fonts; BASE covers both.
const FONT_FACES:[string,string,string][]=[
  ['CertSerif','400 900','Cinzel-latin.woff2'],
  ['CertScript','400','PinyonScript-latin.woff2'],
  ['CertCond','200 700','Oswald-latin.woff2'],
  ['CertSans','500','IBMPlexSansArabic-500-latin.woff2'],
  ['CertSans','600','IBMPlexSansArabic-600-latin.woff2'],
];

const dataUrl=(url:string)=>fetch(url).then(r=>{
  if(!r.ok) throw new Error('fetch '+r.status);
  return r.blob();
}).then(b=>new Promise<string>((res,rej)=>{
  const fr=new FileReader();
  fr.onload=()=>res(String(fr.result));
  fr.onerror=()=>rej(new Error('read failed'));
  fr.readAsDataURL(b);
}));

let fontCssCache:Promise<string>|null=null;
function fontCss():Promise<string>{
  if(!fontCssCache){
    fontCssCache=Promise.all(FONT_FACES.map(async([fam,weight,file])=>{
      const data=await dataUrl(BASE+'/fonts/'+file);
      return `@font-face{font-family:'${fam}';font-style:normal;font-weight:${weight};src:url(${data}) format('woff2');}`;
    })).then(list=>list.join('')).catch(e=>{fontCssCache=null;throw e});
  }
  return fontCssCache;
}

let sigCache:Promise<string|null>|null=null;
function signatureData(url:string):Promise<string|null>{
  if(!sigCache){
    sigCache=dataUrl(url).catch(()=>null);
  }
  return sigCache;
}

// Draw the same SVG the screen shows at 1200x850 and hand back a PNG data URL.
async function renderPng(markup:string,signatureUrl:string):Promise<string>{
  let out=markup.replace('width="100%" height="100%"','width="1200" height="850"');
  const [css,sig]=await Promise.all([fontCss().catch(()=>''),signatureData(signatureUrl)]);
  if(sig) out=out.split(signatureUrl).join(sig);
  if(css) out=out.replace(/(<svg[^>]*>)/,`$1<style>${css}</style>`);
  const url=URL.createObjectURL(new Blob([out],{type:'image/svg+xml;charset=utf-8'}));
  try{
    const img=new Image();
    await new Promise<void>((res,rej)=>{
      img.onload=()=>res();
      img.onerror=()=>rej(new Error('image failed'));
      img.src=url;
    });
    const c=document.createElement('canvas');
    c.width=1200;c.height=850;
    const g=c.getContext('2d');
    if(!g) throw new Error('no canvas');
    g.fillStyle='#ffffff';g.fillRect(0,0,1200,850);
    g.drawImage(img,0,0,1200,850);
    return c.toDataURL('image/png');
  }finally{
    URL.revokeObjectURL(url);
  }
}

// Shrink an uploaded signature to a light PNG data URI: max 420px wide, and a
// white background becomes transparent so the ink sits on the paper naturally.
export async function prepareSignature(file:File):Promise<string>{
  const buf=await new Promise<string>((res,rej)=>{
    const fr=new FileReader();fr.onload=()=>res(String(fr.result));fr.onerror=()=>rej(new Error('read'));fr.readAsDataURL(file);
  });
  const img=new Image();
  await new Promise<void>((res,rej)=>{img.onload=()=>res();img.onerror=()=>rej(new Error('img'));img.src=buf;});
  const maxW=420;
  const scale=Math.min(1,maxW/(img.naturalWidth||maxW));
  const w=Math.max(1,Math.round((img.naturalWidth||maxW)*scale));
  const h=Math.max(1,Math.round((img.naturalHeight||maxW)*scale));
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');
  if(!g) return buf;
  g.drawImage(img,0,0,w,h);
  try{
    const d=g.getImageData(0,0,w,h);
    const px=d.data;
    // only treat it as ink-on-white when the corners are near white
    const corner=[0,(w-1)*4,((h-1)*w)*4,((h-1)*w+(w-1))*4];
    const white=corner.every(i=>(px[i]+px[i+1]+px[i+2])/3>232);
    if(white){
      for(let i=0;i<px.length;i+=4){
        const luma=0.299*px[i]+0.587*px[i+1]+0.114*px[i+2];
        px[i+3]=Math.max(0,Math.min(255,Math.round(255-luma)));
        px[i]=Math.min(px[i],60);px[i+1]=Math.min(px[i+1],60);px[i+2]=Math.min(px[i+2],60);
      }
      g.putImageData(d,0,0);
    }
  }catch{}
  return c.toDataURL('image/png');
}

export function CertificateCard({name,level,number,fresh,studentSignature,hours,assessment,issued,onAchievements}:{
  name:string;level:string;number:string;
  studentSignature?:string;
  hours?:string;assessment?:string;issued?:string;
  fresh?:{title:string,sub:string};
  onAchievements?:()=>void;
}){
  const [msg,setMsg]=useState('');
  const [busy,setBusy]=useState(false);
  const [zoom,setZoom]=useState(false);
  const signature=BASE+'/signature.png';
  const desc=CERT_DESC[level]||CERT_DESC.A0;
  const levelName=CERT_LEVEL_EN[level]||'';
  const cefr=CERT_CEFR[level]||level;
  const course='English Language Fundamentals — Level '+level;
  const outcomes=CERT_OUTCOMES[level]||CERT_OUTCOMES.A0;
  const [record,setRecord]=useState<CertRecord|null>(null);
  useEffect(()=>{
    const hrs=hours||'—';
    const assess=assessment||'—';
    const all=readRecords();
    // identity is the learner and the level only: matching on hours/assessment too minted a new
    // number (and a new date) every time the learner finished another lesson.
    const same=(r:CertRecord)=>r.level===level&&r.name===name;
    const mine=Object.values(all).filter(same).sort((a,b)=>b.createdAt-a.createdAt)[0];
    if(mine){setRecord(mine);return}
    let id=number,n=2;
    while(all[id]&&!same(all[id])){id=number+'-'+n;n++}
    const rec:CertRecord={id,level,name,cefr,course,issued:issued||new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}),hours:hrs,assessment:assess,outcomes,createdAt:Date.now()};
    storeRecord(rec);
    setRecord(rec);
  },[level,name,number,hours,assessment,issued,cefr,course,outcomes]);
  const certId=record?record.id:number;
  const date=record?record.issued:(issued||new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}));
  const qr=useMemo(()=>qrPath(verifyBase()+'#'+b64url(JSON.stringify({n:name,l:level,c:cefr,d:date,i:certId}))),[name,level,cefr,date,certId]);
  const svg=useMemo(()=>certificateSvg({name,level,levelName,desc,number:certId,signature,course,cefr,hours:hours||'—',assessment:assessment||'—',issued:date,outcomes,qr,studentSignature:studentSignature||null,studentName:name}),[name,level,levelName,desc,certId,signature,course,cefr,hours,assessment,date,qr,studentSignature,outcomes]);
  const save=async()=>{
    if(busy) return;
    setBusy(true);setMsg('');
    try{
      const png=await renderPng(svg,signature);
      const nb=(window as any).KalimniNative;
      if(nb&&typeof nb.saveFile==='function'){
        let ok=false;
        try{ok=nb.saveFile('kalimni-certificate-'+level+'.png',(png.split(',')[1]||''),'image/png',true)===true}catch{ok=false}
        setMsg(ok?'حفظنا الشهادة في مجلد التنزيلات.':'ما قدرناش نحفظوا الشهادة في التنزيلات.');
      }else{
        const a=document.createElement('a');
        a.download='kalimni-certificate-'+level+'.png';
        a.href=png;
        a.click();
        setMsg('حمّلنا الشهادة كصورة PNG.');
      }
    }catch{
      setMsg('ما قدرناش نصدروا الصورة، عاود جرّب.');
    }finally{
      setBusy(false);
    }
  };
  return <div className="cert-wrap" dir="ltr">
    {fresh&&<div className="cert-fresh" dir="rtl">
      <div className="cert-fresh-top">{fresh.title}</div>
      <div className="cert-fresh-sub">{fresh.sub}</div>
    </div>}
    <div className="cert-frame" onClick={()=>setZoom(true)} role="button" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter'||e.key===' ')setZoom(true)}} aria-label="شوف الشهادة بالحجم الكامل" dangerouslySetInnerHTML={{__html:svg}}/>
    {zoom&&<div className="cert-zoom" onClick={()=>setZoom(false)} role="dialog" aria-modal="true" aria-label="الشهادة بالحجم الكامل"><div className="cert-zoom-inner" dangerouslySetInnerHTML={{__html:svg}}/></div>}
    <div className="cert-actions">
      <button className="primary-btn" onClick={save} disabled={busy}>{busy?'…':'حمّل الشهادة'}</button>
      {onAchievements&&<button className="text-button cert-ach" onClick={onAchievements}>إنجازاتك</button>}
    </div>
    {msg&&<p className="muted cert-msg" role="status" aria-live="polite">{msg}</p>}
    <p className="muted cert-hint">صورة PNG تقدر تحفظها ولا تشاركها.</p>
    <p className="muted cert-hint" dir="rtl">اضغط على الشهادة باش تشوفها بالحجم الكامل.</p>
  </div>;
}
