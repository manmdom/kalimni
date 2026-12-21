'use client';
import {useMemo,useState} from 'react';
import {BASE} from '../../app/base';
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

export function CertificateCard({name,level,number,fresh,onAchievements}:{
  name:string;level:string;number:string;
  fresh?:{title:string,sub:string};
  onAchievements?:()=>void;
}){
  const [msg,setMsg]=useState('');
  const [busy,setBusy]=useState(false);
  const signature=BASE+'/signature.png';
  const desc=CERT_DESC[level]||CERT_DESC.A0;
  const levelName=CERT_LEVEL_EN[level]||'';
  const svg=useMemo(()=>certificateSvg({name,level,levelName,desc,number,signature}),[name,level,levelName,number,signature]);
  const save=async()=>{
    if(busy) return;
    setBusy(true);setMsg('');
    try{
      const png=await renderPng(svg,signature);
      const nb=(window as any).KalimniNative;
      if(nb&&typeof nb.saveFile==='function'){
        let ok=false;
        try{ok=nb.saveFile('kalimni-certificate-'+level+'.png',(png.split(',')[1]||''),'image/png',true)===true}catch{ok=false}
        setMsg(ok?'حفظنا الشهادة في مجلد التنزيلات':'ما قدرناش نحفظ الشهادة في التنزيلات');
      }else{
        const a=document.createElement('a');
        a.download='kalimni-certificate-'+level+'.png';
        a.href=png;
        a.click();
        setMsg('تحمّلت الشهادة كصورة PNG');
      }
    }catch{
      setMsg('ما قدرناش نصدّروا الصورة، جرّب مرة ثانية');
    }finally{
      setBusy(false);
    }
  };
  return <div className="cert-wrap" dir="ltr">
    {fresh&&<div className="cert-fresh" dir="rtl">
      <div className="cert-fresh-top">{fresh.title}</div>
      <div className="cert-fresh-sub">{fresh.sub}</div>
    </div>}
    <div className="cert-frame" dangerouslySetInnerHTML={{__html:svg}}/>
    <div className="cert-actions">
      <button className="primary-btn" onClick={save} disabled={busy}>{busy?'…':'Save certificate'}</button>
      {onAchievements&&<button className="text-button cert-ach" onClick={onAchievements}>إنجازاتك</button>}
    </div>
    {msg&&<p className="muted cert-msg" role="status" aria-live="polite">{msg}</p>}
    <p className="muted cert-hint">Downloads a PNG image you can save or share.</p>
  </div>;
}
