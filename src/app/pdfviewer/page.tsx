'use client';
import { useState } from 'react';
import { BASE } from '../base';
import PdfScreen from '../../components/kalimni/screens/PdfScreen';
import '../screens-d.css';

export default function PdfViewer() {
  const [q] = useState(() => (typeof window === 'undefined' ? null : new URLSearchParams(location.search)));
  const file = q ? q.get('f') || '' : '';
  const title = (q && q.get('t')) || 'الدرس';
  return <PdfScreen src={file} title={title} onBack={() => { if (history.length > 1) history.back(); else location.href = BASE + '/'; }} />;
}
