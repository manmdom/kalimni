import './globals.css';
import './catalog.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'كَلِّمْني | تعلّم الإنجليزية', description: 'تعلّم الإنجليزية خطوة بخطوة، باللهجة الليبية.' };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="ar" dir="rtl"><body>{children}</body></html>; }
