'use client';
import { useState } from 'react';
import { BASE } from '../base';
import { PdfView } from '../pdf-view';

export default function PdfViewer() {
  const [q] = useState(() => (typeof window === 'undefined' ? null : new URLSearchParams(location.search)));
  const file = q ? q.get('f') || '' : '';
  const title = (q && q.get('t')) || 'الدرس';
  return <PdfView file={file} title={title} onClose={() => { if (history.length > 1) history.back(); else location.href = BASE + '/'; }} />;
}
