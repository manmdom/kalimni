'use client';
/**
 * NotFoundScreen — port of kalimni_new notFound() (~922).
 * Props (all optional):
 *   title?: string · text?: string
 *   onNavigate?: (view: string) => void — 'home' | 'path' (alias: go)
 */
import { BASE } from '../../../app/base';

export default function NotFoundScreen(props: any) {
  const go = props?.onNavigate || props?.go;
  return (
    <section className="kn-screen">
      <div className="kn-wrap kn-wrap-680 kn-center">
        <img className="kn-mascot" style={{ width: 220 }}
          src={BASE + '/mascot/reindeer_encourage.png'} alt="" />
        <h2>{props?.title ?? 'الصفحة هذي مش موجودة'}</h2>
        <p className="kn-body">
          {props?.text ?? 'ما عليش، ممكن الرابط غلط ولا الصفحة تبدلت. ارجع للرئيسية وكمّل من غادي.'}
        </p>
        <br />
        <div className="kn-actions" style={{ marginTop: 0, justifyContent: 'center' }}>
          <button type="button" className="kn-btn" onClick={() => go?.('home')}>رجوع للرئيسية</button>
          <button type="button" className="kn-btn kn-ghost" onClick={() => go?.('path')}>شوف الدروس</button>
        </div>
      </div>
    </section>
  );
}
