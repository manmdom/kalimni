'use client';
/**
 * CertificateScreen — port of kalimni_new certificate() (~630).
 * Props (all optional):
 *   name?: string ('Your Name') · level?: string ('A0') · xp?: number (0)
 *   lessonsDone?: number (0) · date?: string (today, ISO) · certCode?: string
 *   signatureSrc?: string (BASE + '/signature.png') · logoSrc?: string
 *   onPrint?: () => void (default window.print)
 *   onNavigate?: (view: string) => void — 'account' (alias: go)
 */
import { useState } from 'react';
import { BASE } from '../../../app/base';

export default function CertificateScreen(props: any) {
  const level = props?.level ?? 'A0';
  const date = props?.date ?? new Date().toISOString().slice(0, 10);
  const [sigOk, setSigOk] = useState(true);
  const go = props?.onNavigate || props?.go;
  return (
    <section className="kn-screen">
      <div className="kn-wrap kn-wrap-820">
        <div className="kn-cert">
          <img className="kn-logo" src={props?.logoSrc || BASE + '/logo.png'} alt="" />
          <h2>Certificate of Completion</h2>
          <p className="kn-body">This is to certify that</p>
          <div className="kn-name">{props?.name || 'Your Name'}</div>
          <p className="kn-body">
            has completed level <b>{level}</b> on Kalimni — English, Your Way
            <br />
            {props?.lessonsDone ?? 0} lessons · {props?.xp ?? 0} XP · {date}
          </p>
          {sigOk && (
            <img className="kn-signature" alt=""
              src={props?.signatureSrc || BASE + '/signature.png'}
              onError={() => setSigOk(false)} />
          )}
          {props?.certCode ? (
            <p className="kn-ar">كود الشهادة: <b dir="ltr">{props.certCode}</b></p>
          ) : null}
          <p className="kn-ar">كلّمني… خلّي الإنجليزي لغة تحكيها</p>
        </div>
        <br />
        <div className="kn-actions kn-noprint" style={{ marginTop: 0 }}>
          <button type="button" className="kn-btn"
            onClick={() => (props?.onPrint ? props.onPrint() : window.print())}>
            اطبع / احفظ PDF
          </button>
          <button type="button" className="kn-btn kn-ghost" onClick={() => go?.('account')}>
            رجوع لحسابي
          </button>
        </div>
      </div>
    </section>
  );
}
