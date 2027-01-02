'use client';
/**
 * Shell — Batch 1 approved sidebar + header (kalimni_batch1/preview.html shell()).
 * Requires src/app/batch1.css. Markup/class names unchanged from preview;
 * nav wired to real app tabs/modals via onNav(id).
 * Props: name, level, levelName, streak, xp, active (tab id), title,
 *        onNav(id), onProfile(), children. Extra real tabs (aitools/tongue/
 *        placement/videos/podcasts) keep their existing destinations.
 */
import type React from 'react';
import {Flame, Menu, Star, X} from 'lucide-react';
import {BASE} from '../../../app/base';

const ICO: Record<string, React.ReactNode> = {
  home: <path d="M3 11l9-8 9 8v10H14v-6H10v6H3z" />,
  path: <><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M4 19a2 2 0 0 1 2-2h13" /></>,
  prep: <><path d="M12 4L2 9l10 5 10-5z" /><path d="M6 11v5c0 2 12 2 12 0v-5" /></>,
  listen: <><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="14" width="4" height="7" rx="2" /><rect x="17" y="14" width="4" height="7" rx="2" /></>,
  conv: <path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z" />,
  vocab: <><rect x="4" y="3" width="16" height="18" rx="3" /><path d="M8 8h8M8 12h8M8 16h5" /></>,
  pat: <path d="M12 3l2.5 6L21 10l-5 4 1.5 7L12 17l-5.5 4L8 14 3 10l6.5-1z" />,
  vid: <><rect x="3" y="5" width="18" height="14" rx="4" /><path d="M10 9l5 3-5 3z" /></>,
  rev: <><path d="M4 5a8 8 0 1 1-1 7" /><path d="M3 12V6h6" /></>,
  mis: <><circle cx="12" cy="12" r="9" /><path d="M9 9l6 6M15 9l-6 6" /></>,
  hw: <><rect x="5" y="3" width="14" height="18" rx="3" /><path d="M9 12l2 2 4-4" /></>,
  ach: <><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" /></>,
  acc: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 5-6 8-6s7 2 8 6" /></>,
  set: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 1 1 3.4 2.3c-.8.3-.9 1-.9 1.7" /><circle cx="12" cy="17" r=".5" /></>,
};

export default function Shell(props: any) {
  const p = props || {};
  const name = p.name || 'صديقي';
  const level = p.level || 'A0';
  const onNav = typeof p.onNav === 'function' ? p.onNav : () => {};
  const nav = (id: string, label: string, tab: string, cnt?: string) => (
    <button key={tab} className={'nav' + (p.active === tab ? ' on' : '')} onClick={() => onNav(tab)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">{ICO[id]}</svg>{label}
      {cnt ? <span className="cnt">{cnt}</span> : null}
    </button>
  );
  return (
    <>
      <aside className="side">
        <div className="brand"><img src={BASE + '/mascot/hero-reindeer-wave.webp'} alt="" /><div><b>كلّمني</b><small>ENGLISH, YOUR WAY</small></div><button className="sideclose" aria-label="إغلاق القائمة" onClick={() => (typeof p.onCloseMenu === 'function' ? p.onCloseMenu() : undefined)}><X size={20} /></button></div>
        <button className="profile" onClick={() => (typeof p.onProfile === 'function' ? p.onProfile() : onNav('profile'))}>
          <span className="av">{String(name)[0]}</span>
          <span><b>{name}</b><small>مستوى {level}{p.levelName ? ' · ' + p.levelName : ''}</small></span>
          <span className="xp"><Star size={14} fill="currentColor" /> {p.xp || 0} XP</span>
        </button>
        <div className="navlabel">قائمة التعلّم</div>
        {nav('home', 'الرئيسية', 'dashboard')}
        {nav('path', 'مسار التعلّم', 'learn')}
        {nav('prep', 'الإعدادي', 'prep', '188')}
        <div className="navlabel">مهارات ومحتوى</div>
        {nav('listen', 'الاستماع', 'listening')}
        {nav('conv', 'المحادثة', 'dialogues')}
        {nav('vocab', 'المفردات', 'vocabulary')}
        {nav('pat', 'الأنماط', 'patterns')}
        {nav('vid', 'الفيديو والبودكاست', 'videos')}
        <div className="navlabel">مستواك وإنجازك</div>
        {nav('rev', 'مراجعة اليوم', 'review')}
        {nav('mis', 'أخطائي', 'mistakes')}
        {nav('hw', 'الواجب', 'homework')}
        {nav('ach', 'الإنجازات', 'achievements')}
        {nav('acc', 'حسابي', 'profile')}
        <div className="sidefoot">
          {nav('set', 'الإعدادات', 'settings')}
          {nav('help', 'المساعدة', 'help')}
        </div>
      </aside>
      <main>
        <header className="top"><button className="menubtn" aria-label="افتح القائمة" onClick={() => (typeof p.onMenu === 'function' ? p.onMenu() : undefined)}><Menu size={22} /></button><h1>{p.title || 'الرئيسية'}</h1><div className="stat">
          <span className="pill"><Flame size={16} /> {p.streak || 0} <small>أيام متتالية</small></span>
          <span className="pill"><Star size={16} fill="currentColor" /> {p.xp || 0} <small>XP</small></span>
          <span className="pill"><small>مستواك الحالي</small><span className="lvl">{level}</span></span>
        </div></header>
        <div className="wrap">{p.children}</div>
      </main>
    </>
  );
}
