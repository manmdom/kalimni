'use client';
import {useEffect,useState} from 'react';
import VerifyScreen from '../../components/kalimni/screens/VerifyScreen';
import '../screens-d.css';

const PAGE:React.CSSProperties={minHeight:'100vh',background:'#0f1b2e',color:'#eef1f7',display:'flex',alignItems:'center',justifyContent:'center',padding:'28px 18px',fontFamily:'system-ui,-apple-system,"IBM Plex Sans Arabic",sans-serif'};
const CARD:React.CSSProperties={width:'100%',maxWidth:520,background:'#fbf9f4',color:'#1d2433',borderRadius:18,padding:'26px 22px',boxShadow:'0 18px 50px rgba(0,0,0,.35)',border:'1px solid #d9c9a3'};

type Cert={n?:string;l?:string;c?:string;d?:string;i?:string};

function decode(hash:string):Cert|null{
  try{
    const raw=hash.replace(/^#/,'');
    if(!raw) return null;
    const b64=raw.replace(/-/g,'+').replace(/_/g,'/');
    const pad=b64+'='.repeat((4-(b64.length%4))%4);
    const bin=atob(pad);
    const bytes=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
    const o=JSON.parse(new TextDecoder().decode(bytes));
    return o&&typeof o==='object'?o:null;
  }catch{return null}
}

export default function VerifyPage(){
  const [cert,setCert]=useState<Cert|null>(null);
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    const read=()=>{setCert(decode(window.location.hash));setReady(true)};
    read();
    window.addEventListener('hashchange',read);
    return ()=>window.removeEventListener('hashchange',read);
  },[]);
  const rows:[string,string|undefined][]=cert?[
    ['NAME',cert.n],['COURSE','English Language Fundamentals — Level '+(cert.l||'')],
    ['LEVEL',(cert.l||'')+(cert.c?' · CEFR '+cert.c:'')],
    ['DATE OF ISSUE',cert.d],['CERTIFICATE ID',cert.i],
  ]:[];
  return <><VerifyScreen currentCode={cert&&cert.i?cert.i:''} result={cert?'found':''}/><main style={PAGE}>
    <div dir="ltr" style={CARD}>
      <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:18}}>
        <div style={{width:38,height:38,borderRadius:10,background:'#101a30',color:'#d9b978',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,fontSize:20,flex:'0 0 auto'}}>ك</div>
        <div>
          <b style={{display:'block',fontSize:16,letterSpacing:'.2px'}}>KALIMNI</b>
          <small style={{color:'#7a8194',fontSize:11.5,letterSpacing:'.6px'}}>CERTIFICATE VERIFICATION</small>
        </div>
      </div>
      {!ready?<p style={{color:'#7a8194',fontSize:13,margin:0}}>Reading the certificate…</p>
       :!cert?<div>
          <h1 style={{fontSize:18,margin:'0 0 8px'}}>No certificate data in this link</h1>
          <p style={{color:'#5b6274',fontSize:13.5,lineHeight:1.7,margin:0}}>The link is missing its data. Scan the QR code printed on the certificate, or open the full link that came with it.</p>
        </div>
       :<div>
          <h1 style={{fontSize:18,margin:'0 0 14px'}}>Certificate record</h1>
          <table style={{width:'100%',borderCollapse:'collapse'}}>
            <tbody>{rows.map(([k,v])=><tr key={k}>
              <td style={{padding:'9px 0',borderBottom:'1px solid #e7e2d6',color:'#7a8194',fontSize:10.5,letterSpacing:'1px',width:'34%',verticalAlign:'top',textAlign:'left',whiteSpace:'nowrap'}}>{k}</td>
              <td style={{padding:'9px 0',borderBottom:'1px solid #e7e2d6',fontSize:13.5,fontWeight:600,textAlign:'right',lineHeight:1.35}}>{v||'—'}</td>
            </tr>)}</tbody>
          </table>
          <p style={{color:'#7a8194',fontSize:11.5,lineHeight:1.7,margin:'16px 0 0'}}>
            This page shows the data printed on the certificate. It is not an authenticity check.
          </p>
          <p dir="rtl" style={{color:'#8b90a0',fontSize:11.5,lineHeight:1.8,margin:'8px 0 0',textAlign:'right'}}>
            هذي الصفحة تعرض البيانات المكتوبة في الشهادة بس، ومافيش فيها فحص أصالة.
          </p>
        </div>}
    </div>
  </main></>;
}
