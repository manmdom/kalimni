import './globals.css';
import './catalog.css';
import './pwa.css';
import type { Metadata, Viewport } from 'next';
import { BASE as base, IS_APP } from './base';

export const metadata: Metadata = {
  title: 'كَلِّمْني | تعلّم الإنجليزية',
  description: 'تعلّم الإنجليزية خطوة بخطوة، باللهجة الليبية.',
  applicationName: 'كَلِّمْني',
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
    icon: [
      { url: `${base}/icons/favicon-32.png`, sizes: '32x32', type: 'image/png' },
      { url: `${base}/icons/icon-192.png`, sizes: '192x192', type: 'image/png' },
      { url: `${base}/icons/icon-512.png`, sizes: '512x512', type: 'image/png' },
    ],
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
  function hide(){ if(!l||!l.parentNode) return; l.classList.add('launch-hide'); setTimeout(function(){ l.parentNode&&l.parentNode.removeChild(l); },460); }
  if(l&&!keep){
    if(document.readyState==='complete'){ setTimeout(hide,120); }
    else { window.addEventListener('load',function(){ setTimeout(hide,120); }); }
    setTimeout(hide,3000);
  }
  if(!${IS_APP}&&'serviceWorker' in navigator){
    window.addEventListener('load',function(){
      navigator.serviceWorker.register('${base}/sw.js',{scope:'${base}/',updateViaCache:'none'}).catch(function(){});
    });
  }
})();`;

export default function RootLayout({children}:{children:React.ReactNode}) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <div id="launch" className="launch" aria-hidden="true">
          <div className="launch-inner">
            <div className="launch-word">كَلِّمْني</div>
            <div className="launch-tag">ENGLISH, YOUR WAY</div>
            <div className="launch-bar"><i /></div>
          </div>
        </div>
        {children}
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </body>
    </html>
  );
}
