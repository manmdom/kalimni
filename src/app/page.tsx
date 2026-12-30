'use client';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import facts from '../../content/generated/facts.json';

// The whole app renders on the client only. Every value it shows comes from localStorage
// (progress, streak, name) or from the clock, so pre-rendered HTML could never match the
// first client render: that mismatch is React error #418, and in the app's WebView it killed
// the tree and left a blank screen. No server HTML, nothing to mismatch.
const App = dynamic(() => import('./app-view'), { ssr: false });

// …which left the exported HTML with no readable text at all: search engines saw an empty
// page and a shared link had nothing to preview. This block is plain static markup, so it
// lands in index.html; it disappears the moment the app mounts, and ?intro=1 keeps it up for
// review. Everything it claims is counted from the content that ships.
const fmt = (n: number) => n.toLocaleString('en-US');
const FACTS: [string, string][] = [
  [String(facts.levels), 'مستويات من A0 للـC1'],
  [fmt(facts.lessons), 'درس تفاعلي'],
  [fmt(facts.situations), 'موقف من الحياة اليومية'],
  [fmt(facts.clips), 'مقطع صوتي مسجّل'],
];

const KEYWORDS = [
  'تعلّم الإنجليزية',
  'الإنجليزية للمبتدئين',
  'اللهجة الليبية',
  'قواعد الإنجليزية',
  'مفردات إنجليزية',
  'محادثة إنجليزية',
  'اختبار تحديد المستوى',
  'شهادة إنجليزية',
  'تعلّم بلا نت',
];

const INTRO_TITLE = 'كَلِّمْني — تعلّم الإنجليزية باللهجة الليبية';
const INTRO_TEXT =
  'موقع مجاني لتعلّم الإنجليزية من الصفر للمستوى المتقدم: دروس قصيرة بالعربي الليبي، صوت مسجّل لكل جملة، PDF لكل درس، تمارين استماع وكتابة، واختبار يحدد من وين تبدأ. تخدم من المتصفح ومن تطبيق أندرويد بلا نت.';

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'Course',
  name: 'كَلِّمْني — English for Libyan Arabic speakers',
  description: INTRO_TEXT,
  inLanguage: ['ar', 'en'],
  isAccessibleForFree: true,
  provider: { '@type': 'Organization', name: 'كَلِّمْني', url: 'https://kalimni.pages.dev/' },
  hasCourseInstance: {
    '@type': 'CourseInstance',
    courseMode: 'online',
    courseWorkload: 'PT20M',
  },
};

export default function Page() {
  // 'boot' is what the exported HTML carries (intro only), 'app' replaces it after mount, and
  // 'intro' is the review mode (?intro=1) that keeps the static page on screen with no app.
  const [mode, setMode] = useState<'boot' | 'app' | 'intro'>('boot');

  useEffect(() => {
    let forced = false;
    try {
      forced = /[?&]intro=1/.test(location.search);
    } catch {}
    setMode(forced ? 'intro' : 'app');
  }, []);

  return (
    <>
      {mode !== 'app' && (
        <section className="seo-intro" dir="rtl" lang="ar">
          <h1>{INTRO_TITLE}</h1>
          <p>{INTRO_TEXT}</p>
          <ul className="seo-facts">
            {FACTS.map(([n, label]) => (
              <li key={label}>
                <b>{n}</b>
                <span>{label}</span>
              </li>
            ))}
          </ul>
          <p className="seo-keywords">{KEYWORDS.join(' · ')}</p>
        </section>
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      {mode === 'app' && <App />}
    </>
  );
}
