import './globals.css';
import './catalog.css';
import './pwa.css';
import type { Metadata, Viewport } from 'next';
import { BASE as base, IS_APP } from './base';
import UpdateBar from '../components/kalimni/UpdateBar';
import { fontFaceCss } from './fonts';

const SITE_TITLE = 'كَلِّمْني | تعلّم الإنجليزية';
const SITE_DESC = 'تعلّم الإنجليزية خطوة بخطوة، باللهجة الليبية.';
// The site moved to Cloudflare Pages on 23 Dec 2026. Canonical, og:url and og:image are
// built from this, so it has to be the host learners actually open.
const SITE_URL = (process.env.NEXT_PUBLIC_KALIMNI_SITE_URL || 'https://kalimni.pages.dev').replace(/\/$/, '');

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESC,
  applicationName: 'كَلِّمْني',
  alternates: { canonical: `${base}/` },
  openGraph: {
    type: 'website',
    siteName: 'كَلِّمْني',
    locale: 'ar_LY',
    url: `${base}/`,
    title: SITE_TITLE,
    description: SITE_DESC,
    images: [{ url: `${base}/og-image.png`, width: 1200, height: 630, alt: 'كَلِّمْني — تعلّم الإنجليزية' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESC,
    images: [`${base}/og-image.png`],
  },
  manifest: `${base}/manifest.webmanifest`,
  appleWebApp: {
    capable: true,
    title: 'كَلِّمْني',
    statusBarStyle: 'default',
    startupImage: [
      { url: `${base}/splash/splash-1170x2532.png`, media: '(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3)' },
      { url: `${base}/splash/splash-1170x2532.png`, media: '(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3)' },
      { url: `${base}/splash/splash-1170x2532.png`, media: '(device-width: 402px) and (device-height: 874px) and (-webkit-device-pixel-ratio: 3)' },
      { url: `${base}/splash/splash-1284x2778.png`, media: '(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3)' },
      { url: `${base}/splash/splash-1284x2778.png`, media: '(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3)' },
      { url: `${base}/splash/splash-1125x2436.png`, media: '(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3)' },
    ],
  },
  icons: {
    // one icon: the webview asked for the same three files four times over on every launch
    icon: [{ url: `${base}/icons/favicon-32.png`, sizes: '32x32', type: 'image/png' }],
    apple: [{ url: `${base}/icons/apple-touch-icon-180.png`, sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#f7f8fc',
  viewportFit: 'cover',
};

// The boot script used to be one big inline block. On 22 Dec 2026 one real newline inside a
// string literal (`join('\n')`) was a SyntaxError, so the whole block never parsed: the splash
// never hid and the error screen never registered. It is now split into small independent
// scripts, each wrapped in try/catch, so a failure in one cannot take the others down, and the
// error listeners come first. The splash also hides on a CSS timer (pwa.css, launchAutoHide)
// with no JavaScript at all, and scripts/check-inline-scripts.mjs fails the build if any
// inline script in the export does not parse.
// Polyfills first: these run before any bundle, so an old WebView cannot break a library that
// assumes a newer engine. Promise.withResolvers is the one that actually bit us (pdf.js 4.8 on
// the owner's phone); the rest are cheap insurance for the same class of failure.
const bootPolyfills = `(function(){
  try{
    var P=Promise;
    if(P&&typeof P.withResolvers!=='function'){
      P.withResolvers=function(){
        var resolve,reject;
        var promise=new P(function(res,rej){resolve=res;reject=rej});
        return {promise:promise,resolve:resolve,reject:reject};
      };
    }
  }catch(e){}
  try{
    if(typeof window.structuredClone!=='function'){
      window.structuredClone=function(v){
        if(v===null||typeof v!=='object') return v;
        try{ return JSON.parse(JSON.stringify(v)); }catch(e){ return v; }
      };
    }
  }catch(e){}
  try{
    if(!Array.prototype.at){
      Object.defineProperty(Array.prototype,'at',{configurable:true,writable:true,value:function(n){
        var len=this.length>>>0;var i=Math.trunc(n)||0;if(i<0)i+=len;return i<0||i>=len?undefined:this[i];
      }});
    }
    if(!String.prototype.at){
      Object.defineProperty(String.prototype,'at',{configurable:true,writable:true,value:function(n){
        var s=String(this);var len=s.length;var i=Math.trunc(n)||0;if(i<0)i+=len;return i<0||i>=len?undefined:s.charAt(i);
      }});
    }
  }catch(e){}
  try{
    if(typeof Object.hasOwn!=='function'){
      Object.hasOwn=function(o,k){ return Object.prototype.hasOwnProperty.call(o,k); };
    }
  }catch(e){}
})();`;

const bootDiag = `(function(){
  try{
    var D={errs:[],failed:[],debug:/[?&]debug=1/.test(location.search)};
    window.__kalimniDiag=D;
    D.nlog=function(m){
      if(!D.debug) return;
      try{ window.KalimniNative&&window.KalimniNative.log&&window.KalimniNative.log(m); }catch(e){}
      try{ console.log('[KALIMNI] '+m); }catch(e){}
    };
    window.addEventListener('error',function(e){
      try{
        var t=(e&&e.target&&(e.target.src||e.target.href))||'';
        if(t){ D.failed.push(t); return; }
        var m=(e&&e.message)||'error';
        D.errs.push(m);
        D.nlog('ERROR '+m+' @'+(e&&e.filename||'?')+':'+(e&&e.lineno||0));
      }catch(_){}
    },true);
    window.addEventListener('unhandledrejection',function(e){
      try{
        var m='promise: '+((e&&e.reason&&(e.reason.message||e.reason))||'');
        D.errs.push(m);
        D.nlog('ERROR '+m);
      }catch(_){}
    });
  }catch(e){}
})();`;

const bootKeepSplash = `(function(){
  try{ if(/[?&]splash=1/.test(location.search)) document.documentElement.classList.add('keep-splash'); }catch(e){}
})();`;

const bootSplash = `(function(){
  function hide(){
    try{
      var l=document.getElementById('launch');
      if(!l||!l.parentNode) return;
      l.classList.add('launch-hide');
      l.style.pointerEvents='none';
      setTimeout(function(){ try{ if(l.parentNode) l.parentNode.removeChild(l); }catch(e){} },460);
    }catch(e){}
  }
  try{
    window.__kalimniHideSplash=hide;
    if(/[?&]splash=1/.test(location.search)) return;
    // never wait for the load event: one slow external file must not hold the splash
    if(document.readyState!=='loading'){ setTimeout(hide,120); }
    else { document.addEventListener('DOMContentLoaded',function(){ setTimeout(hide,120); }); }
    setTimeout(hide,3000);
    setTimeout(hide,8000);
    if(window.requestAnimationFrame){ requestAnimationFrame(function(){ requestAnimationFrame(function(){ setTimeout(hide,900); }); }); }
  }catch(e){ try{ setTimeout(hide,0); }catch(_){} }
})();`;

const bootRecover = `(function(){
  var AFTER=14000;
  function line(parent,tag,str,style){
    var el=document.createElement(tag);
    el.textContent=str;
    if(style) el.setAttribute('style',style);
    parent.appendChild(el);
    return el;
  }
  function show(){
    try{
      if(document.getElementById('boot-fail')||!document.body) return;
      var D=window.__kalimniDiag||{errs:[],failed:[]};
      var box=document.createElement('div');
      box.id='boot-fail';
      box.setAttribute('role','alert');
      box.setAttribute('style','position:fixed;inset:0;z-index:99999;background:#f7f8fc;color:#182033;font:14px/1.8 system-ui,Arial;padding:22px;overflow:auto;direction:rtl;display:flex;align-items:center;justify-content:center');
      var card=document.createElement('div');
      card.setAttribute('style','max-width:420px;width:100%;background:#fff;border:1px solid #e9ebf2;border-radius:16px;padding:20px;text-align:center;box-shadow:0 12px 30px #18203314');
      box.appendChild(card);
      line(card,'div','كَلِّمْني','font-weight:700;font-size:20px;color:#5145d8;margin:0 0 10px');
      line(card,'h3','التطبيق ما قدرش يفتح','margin:0 0 6px;font-size:17px');
      line(card,'p','صار خطأ وقت التحميل. عاود المحاولة، وإذا تكرّرت المشكلة سكّر الصفحة وافتحها من جديد.','margin:0 0 14px;font-size:13px;color:#6b6685');
      var again=document.createElement('button');
      again.textContent='عاود المحاولة';
      again.setAttribute('style','border:0;border-radius:12px;background:#5145d8;color:#fff;padding:11px 20px;font:inherit;font-weight:600;cursor:pointer');
      again.onclick=function(){ try{ location.reload(); }catch(e){} };
      card.appendChild(again);
      var det=document.createElement('details');
      det.setAttribute('style','margin-top:16px;text-align:start;font-size:11px;color:#6b6685');
      line(det,'summary','التفاصيل','cursor:pointer');
      line(det,'pre',(D.errs||[]).slice(0,6).join('\\n')||'مافيش أخطاء مسجّلة','white-space:pre-wrap;background:#f7f8fc;border-radius:8px;padding:8px;margin:6px 0;direction:ltr;text-align:left;word-break:break-word');
      line(det,'pre',((D.failed||[]).slice(0,10)).join('\\n')||'مافيش ملفات فاشلة','white-space:pre-wrap;background:#f7f8fc;border-radius:8px;padding:8px;margin:0;direction:ltr;text-align:left;word-break:break-all');
      card.appendChild(det);
      document.body.appendChild(box);
      // if the app does come up late, take the message away again
      var tries=0;
      var t=setInterval(function(){
        tries++;
        try{ if(document.querySelector('.app')){ clearInterval(t); if(box.parentNode) box.parentNode.removeChild(box); } }catch(e){}
        if(tries>80) clearInterval(t);
      },1500);
    }catch(e){}
  }
  try{
    window.__kalimniRecover=show;
    setTimeout(function(){
      try{
        if(document.querySelector('.app')) return;
        if(document.querySelector('[data-nf]')) return;
        show();
      }catch(e){}
    },AFTER);
  }catch(e){}
})();`;

const bootServiceWorker = `(function(){
  try{
    if(${IS_APP}){
      // the app has no service worker at all: an old one left in the webview cache served stale
      // pages and froze every launch after the first. Clear whatever an earlier build left behind.
      if('serviceWorker' in navigator){
        navigator.serviceWorker.getRegistrations().then(function(rs){
          rs.forEach(function(r){ try{ r.unregister(); }catch(e){} });
          try{ console.log('[KALIMNI sw] '+rs.length+' registrations, unregistered'); }catch(e){}
        }).catch(function(){});
      }
      if(window.caches&&caches.keys){
        caches.keys().then(function(ks){
          ks.forEach(function(k){ try{ caches.delete(k); }catch(e){} });
          try{ console.log('[KALIMNI caches] '+ks.length+' cleared'); }catch(e){}
        }).catch(function(){});
      }
    } else if('serviceWorker' in navigator){
      // تحديث النسخة: نسجّل بلا كاش، ونسأل السيرفر عن نسخة جديدة عند كل فتحة وعند الرجوع للتطبيق،
      // ولما الـSW الجديد ياخد التحكم نعمل إعادة تحميل واحدة بس عشان الصفحة تبقى على النسخة الجديدة.
      // 2.0.56: لا إعادة تحميل تلقائية عند controllerchange. الـSW ما يكاشّش شي، فالنسخة الجديدة
      // توصل مع أول تنقّل عادي؛ إعادة التحميل وقت الـhydration كانت تسبّب React #418 وشاشة
      // «التطبيق ما قدرش يفتح». النسخة الجديدة تاخد التحكم بطلب صريح بس.
      function checkUpdate(){
        try{
          navigator.serviceWorker.getRegistration().then(function(r){
            if(r&&r.update){ r.update().catch(function(){}); }
            // 2.0.56: ما نطلبش من الـSW الجديد ياخد التحكم في نص الجلسة — ياخدو مع أول تنقّل بعد ما تقفل الصفحة.
          }).catch(function(){});
        }catch(e){}
      }
      window.addEventListener('load',function(){
        navigator.serviceWorker.register('${base}/sw.js',{scope:'${base}/',updateViaCache:'none'}).then(function(r){
          try{ r.update(); }catch(e){}
        }).catch(function(){});
        setTimeout(checkUpdate,3000);
        setInterval(checkUpdate,300000);
      });
      document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='visible') checkUpdate(); });
    }
  }catch(e){}
})();`;

// 2.0.62: لو المتصفح فشل يحمّل chunk (نسخة قديمة من الـshell بعد نشر جديد)، نعمل reload
// مرة وحدة بس في نفس الدقيقة — وبعدها إذا فشل تاني تطلع شاشة الخطأ العادية.
const bootChunkGuard = `(function(){
  try{
    var KEY='kalimni:chunk-reload-at';
    var RE=/ChunkLoadError|Loading chunk [^ ]+ failed|Loading CSS chunk|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Cannot find module/i;
    function text(e){
      try{
        var m=(e&&e.message)||(e&&e.reason&&(e.reason.message||e.reason))||(e&&e.error&&e.error.message)||'';
        if(!m&&e&&e.target&&e.target.tagName==='SCRIPT') m='Loading chunk script failed';
        return String(m);
      }catch(_){ return ''; }
    }
    function allow(){
      var now=Date.now(), last=0;
      try{ last=Number(sessionStorage.getItem(KEY)||0)||0; }catch(_){}
      if(last && now-last<60000) return false;
      try{ sessionStorage.setItem(KEY, String(now)); }catch(_){}
      return true;
    }
    function onFail(e){
      var m=text(e);
      if(!m||!RE.test(m)) return;
      if(!allow()) return;
      try{ console.log('[KALIMNI chunk] reload after: '+m.slice(0,120)); }catch(_){}
      try{ location.reload(); }catch(_){}
    }
    window.addEventListener('error', onFail, true);
    window.addEventListener('unhandledrejection', onFail, true);
  }catch(e){}
})();`;

const bootResLog = `(function(){
  try{
    if(!/[?&]debug=1/.test(location.search)) return;
    // resource log: which file is still loading when the app looks stuck (shows up in logcat)
    function logRes(tag){
      var done={};
      performance.getEntriesByType('resource').forEach(function(r){done[r.name]=Math.round(r.duration)});
      console.log('[KALIMNI '+tag+'] ready='+document.readyState+' resources='+Object.keys(done).length);
      Object.keys(done).slice(0,80).forEach(function(k){console.log('[KALIMNI res] '+done[k]+'ms '+k)});
      var slow=Object.keys(done).filter(function(k){return done[k]>1500});
      if(slow.length)console.log('[KALIMNI slow] '+slow.join(' | '));
    }
    setTimeout(function(){logRes('t3')},3000);
    setTimeout(function(){logRes('t8')},8000);
  }catch(e){}
})();`;

export default function RootLayout({children}:{children:React.ReactNode}) {
  return (
    <html lang="ar" dir="rtl">
      <body className={IS_APP ? 'is-app' : undefined}>
        <style id="kalimni-fonts" dangerouslySetInnerHTML={{ __html: fontFaceCss() }} />
        {/* الماسكوت مطلوب في أول فريم: تحميله مسبقاً يمنع قفزة الهيرو بعد الرجوع من الدرس */}
        <link rel="preload" as="image" href={`${base}/mascot/hero-reindeer-wave.webp`} />
        {/* the app has no loading screen at all: a blank page is more honest than a splash that hides a stall */}
        {!IS_APP && <div id="launch" className="launch" aria-hidden="true">
          <div className="launch-inner">
            <div className="launch-word">كَلِّمْني</div>
            <div className="launch-tag">ENGLISH, YOUR WAY</div>
            <div className="launch-bar"><i /></div>
          </div>
        </div>}
        {children}
        {IS_APP && <UpdateBar />}
        <noscript>
          <div style={{position:'fixed',inset:0,zIndex:99999,background:'#f7f8fc',color:'#182033',font:'14px/1.8 system-ui,Arial',padding:'22px',direction:'rtl',display:'flex',alignItems:'center',justifyContent:'center',textAlign:'center'}}>
            <div style={{maxWidth:420,background:'#fff',border:'1px solid #e9ebf2',borderRadius:16,padding:20}}>
              <div style={{fontWeight:700,fontSize:20,color:'#5145d8',marginBottom:10}}>كَلِّمْني</div>
              <h3 style={{margin:'0 0 6px',fontSize:17}}>التطبيق يحتاج JavaScript</h3>
              <p style={{margin:0,fontSize:13,color:'#6b6685'}}>فعّل JavaScript في المتصفح وعاود فتح الصفحة.</p>
            </div>
          </div>
        </noscript>
        {/* small independent scripts: one failure cannot take the rest down */}
        <script dangerouslySetInnerHTML={{ __html: bootPolyfills }} />
        <script dangerouslySetInnerHTML={{ __html: bootDiag }} />
        <script dangerouslySetInnerHTML={{ __html: bootKeepSplash }} />
        <script dangerouslySetInnerHTML={{ __html: bootSplash }} />
        <script dangerouslySetInnerHTML={{ __html: bootRecover }} />
        <script dangerouslySetInnerHTML={{ __html: bootChunkGuard }} />
        <script dangerouslySetInnerHTML={{ __html: bootServiceWorker }} />
        <script dangerouslySetInnerHTML={{ __html: bootResLog }} />
      </body>
    </html>
  );
}
