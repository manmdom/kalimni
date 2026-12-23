// src/components/kalimni/OfflineBanner.tsx
// Shows the one-line notice when something that needs the network could not
// load, and clears itself the moment the connection comes back.
'use client';

import { useEffect, useState } from 'react';
import { WifiOff, RotateCcw, X } from 'lucide-react';

export function OfflineBanner() {
  const [text, setText] = useState('');

  useEffect(() => {
    const onOffline = (event: Event) => {
      const detail = (event as CustomEvent<{ text?: string }>).detail;
      setText(detail?.text || 'النت مقطوع — أول ما يرجع يتفتح طول.');
    };
    const onOnline = () => setText('');
    window.addEventListener('kalimni:offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('kalimni:offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  if (!text) return null;

  return (
    <div className="offline-banner" role="status" aria-live="polite">
      <WifiOff size={17} />
      <span>{text}</span>
      <button
        className="offline-retry"
        onClick={() => {
          setText('');
          window.dispatchEvent(new CustomEvent('kalimni:retry'));
          window.dispatchEvent(new CustomEvent('kalimni:online'));
        }}
      >
        <RotateCcw size={14} /> حاول تاني
      </button>
      <button className="offline-x" aria-label="سكّر الرسالة" onClick={() => setText('')}>
        <X size={15} />
      </button>
    </div>
  );
}
