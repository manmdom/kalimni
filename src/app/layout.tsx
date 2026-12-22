import './globals.css';
import './catalog.css';
import './pwa.css';
import type { Metadata, Viewport } from 'next';
import { BASE as base, IS_APP } from './base';

const SITE_TITLE = 'كَلِّمْني | تعلّم الإنجليزية';
const SITE_DESC = 'تعلّم الإنجليزية خطوة بخطوة، باللهجة الليبية.';
const SITE_URL = 'https://manmdom.github.io';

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

const boot = `(function(){
  var l=document.getElementById('launch');
  var keep=/[?&]splash=1/.test(location.search);
  // verbose diagnostics (native logcat bridge + console) are off for real users; add ?debug=1
  var DEBUG=/[?&]debug=1/.test(location.search);
  var failed=[];var errs=[];
  window.addEventListener('error',function(e){
    var t=(e&&e.target&&(e.target.src||e.target.href))||'';
    if(t){failed.push(t);} else {errs.push((e&&e.message)||'error'); nlog('ERROR '+(e&&e.message||'error')+' @'+(e&&e.filename||'?')+':'+(e&&e.lineno||0));}
  },true);
  window.addEventListener('unhandledrejection',function(e){var m='promise: '+((e&&e.reason&&(e.reason.message||e.reason))||'');errs.push(m);nlog('ERROR '+m)});
  function nlog(m){ if(!DEBUG) return; try{ window.KalimniNative&&window.KalimniNative.log&&window.KalimniNative.log(m); }catch(e){} try{ console.log('[KALIMNI] '+m); }catch(e){} }
  function hide(){
    if(!l||!l.parentNode) return;
    l.classList.add('launch-hide');
    setTimeout(function(){ if(l.parentNode){ l.parentNode.removeChild(l); nlog('splash removed'); } },460);
  }
  if(l&&!keep){
    // never wait for the load event: one slow external file must not hold the splash
    if(document.readyState!=='loading'){ setTimeout(hide,120); }
    else { document.addEventListener('DOMContentLoaded',function(){ setTimeout(hide,120); }); }
    setTimeout(hide,3000);
    setTimeout(hide,8000);
    // whatever the page is still waiting for, the splash goes after the first painted frame
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ nlog('first paint'); setTimeout(hide,900); }); });
  }
  // safety net: if the app has not mounted in 8s, say what broke instead of hanging on the splash
  setTimeout(function(){
    var mounted=!!document.querySelector('.app');
    if(mounted){hide();return}
    if(document.querySelector('[data-nf]')){ hide(); return }
    var box=document.getElementById('boot-fail');
    if(!box){
      box=document.createElement('div');box.id='boot-fail';
      box.setAttribute('style','position:fixed;inset:0;z-index:99999;background:#f7f8fc;color:#182033;font:13px/1.7 system-ui,Arial;padding:22px;overflow:auto;direction:rtl');
      document.body.appendChild(box);
    }
    var miss=performance.getEntriesByType('resource').filter(function(r){return r.responseStatus>=400||(r.transferSize===0&&r.decodedBodySize===0&&r.duration>0)}).map(function(r){return r.name+' ['+(r.responseStatus||'?')+']'});
    box.textContent='';
    function line(tag,text,style){var el=document.createElement(tag);el.textContent=text;if(style)el.setAttribute('style',style);box.appendChild(el);return el}
    line('h3','التطبيق ما قدرش يكمّل التحميل','margin:0 0 8px');
    line('p','الرابط: '+location.href,'margin:0 0 8px;color:#6b6685');
    line('p','أخطاء JS:','margin:0 0 4px');
    line('pre',errs.slice(0,6).join('\\n')||'مافيش','white-space:pre-wrap;font-size:11px;background:#fff;border:1px solid #e9ebf2;border-radius:8px;padding:10px;max-height:30vh;overflow:auto');
    line('p','ملفات فشلت:','margin:8px 0 4px');
    line('pre',(failed.concat(miss)).slice(0,10).join('\\n')||'مافيش','white-space:pre-wrap;font-size:11px;background:#fff;border:1px solid #e9ebf2;border-radius:8px;padding:10px;max-height:30vh;overflow:auto');
    var again=document.createElement('button');again.textContent='عاود المحاولة';again.setAttribute('style','margin-top:12px;border:0;border-radius:10px;background:#5145d8;color:#fff;padding:10px 16px;font:inherit');again.onclick=function(){location.reload()};box.appendChild(again);
  },14000);
  // resource log: which file is still loading when the app looks stuck (shows up in logcat)
  function logRes(tag){
    var done={};performance.getEntriesByType('resource').forEach(function(r){done[r.name]=Math.round(r.duration)});
    var pending=[].slice.call(document.querySelectorAll('script[src],link[href],img[src]')).filter(function(e){return e.tagName==='IMG'?!e.complete:!e.sheet&&e.tagName==='LINK'?false:false}).map(function(e){return e.src||e.href});
    nlog('res '+tag+' ready='+document.readyState+' resources='+Object.keys(done).length+' pending='+(pending.length?pending.join(','):'none'));
    console.log('[KALIMNI '+tag+'] ready='+document.readyState+' resources='+Object.keys(done).length);
    Object.keys(done).slice(0,80).forEach(function(k){console.log('[KALIMNI res] '+done[k]+'ms '+k)});
    if(pending.length)console.log('[KALIMNI pending] '+pending.join(' | '));
    var slow=Object.keys(done).filter(function(k){return done[k]>1500});
    if(slow.length)console.log('[KALIMNI slow] '+slow.join(' | '));
  }
  if(DEBUG){ setTimeout(function(){logRes('t3')},3000); setTimeout(function(){logRes('t8')},8000); }
  // the app has no service worker at all: an old one left in the webview cache served stale
  // pages and froze every launch after the first. Clear whatever an earlier build left behind.
  if(${IS_APP}){
    try{
      if('serviceWorker' in navigator){
        navigator.serviceWorker.getRegistrations().then(function(rs){
          rs.forEach(function(r){ try{ r.unregister(); }catch(e){} });
          console.log('[KALIMNI sw] '+rs.length+' registrations, unregistered');
        }).catch(function(){});
      }
    }catch(e){}
    try{
      if(window.caches&&caches.keys){
        caches.keys().then(function(ks){
          ks.forEach(function(k){ try{ caches.delete(k); }catch(e){} });
          console.log('[KALIMNI caches] '+ks.length+' cleared');
        }).catch(function(){});
      }
    }catch(e){}
  } else if('serviceWorker' in navigator){
    window.addEventListener('load',function(){
      navigator.serviceWorker.register('${base}/sw.js',{scope:'${base}/',updateViaCache:'none'}).catch(function(){});
    });
  }
})();`;

export default function RootLayout({children}:{children:React.ReactNode}) {
  return (
    <html lang="ar" dir="rtl">
      <body className={IS_APP ? 'is-app' : undefined}>
        {/* the app has no loading screen at all: a blank page is more honest than a splash that hides a stall */}
        {!IS_APP && <div id="launch" className="launch" aria-hidden="true">
          <div className="launch-inner">
            <div className="launch-word">كَلِّمْني</div>
            <div className="launch-tag">ENGLISH, YOUR WAY</div>
            <div className="launch-bar"><i /></div>
          </div>
        </div>}
        {children}
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </body>
    </html>
  );
}
