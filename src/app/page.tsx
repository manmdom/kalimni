'use client';
import dynamic from 'next/dynamic';

// The whole app renders on the client only. Every value it shows comes from localStorage
// (progress, streak, name) or from the clock, so pre-rendered HTML could never match the
// first client render: that mismatch is React error #418, and in the app's WebView it killed
// the tree and left a blank screen. No server HTML, nothing to mismatch.
const App = dynamic(() => import('./app-view'), { ssr: false });

export default function Page() {
  return <App />;
}
