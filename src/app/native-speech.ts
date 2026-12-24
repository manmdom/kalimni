// تعرّف على الكلام داخل التطبيق: WebView ما فيهاش SpeechRecognition،
// فنستعملو إضافة Capacitor المجانية اللي تكلّم محرّك التلفون نفسه.
type Stopper = () => void;
let active: Stopper | null = null;

export function isNativeApp(): boolean {
  try {
    const w: any = window as any;
    return !!(w.Capacitor && w.Capacitor.isNativePlatform && w.Capacitor.isNativePlatform());
  } catch { return false; }
}

export async function startNativeSpeech(onText: (t: string) => void): Promise<boolean> {
  if (!isNativeApp()) return false;
  try {
    const mod: any = await import('@capacitor-community/speech-recognition');
    const SR = mod.SpeechRecognition;
    const avail = await SR.available();
    if (!avail || !avail.available) return false;
    const perm = await SR.checkPermissions();
    if (perm.speechRecognition !== 'granted') {
      const req = await SR.requestPermissions();
      if (req.speechRecognition !== 'granted') return false;
    }
    let listener: any = null;
    try {
      listener = await SR.addListener('partialResults', (d: any) => {
        const m = (d && d.matches && d.matches[0]) || '';
        if (m) onText(m);
      });
    } catch {}
    await SR.start({ language: 'en-US', maxResults: 1, partialResults: true, popup: false });
    active = () => {
      try { SR.stop(); } catch {}
      try { listener && listener.remove && listener.remove(); } catch {}
      active = null;
    };
    return true;
  } catch { return false; }
}

export async function stopNativeSpeech(): Promise<void> {
  if (active) active();
}
