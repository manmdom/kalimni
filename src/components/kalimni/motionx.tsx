'use client';
// حركة مشتركة للواجهة: Motion (الانتقالات والتفاعلات) وNumberFlow (الأرقام).
//
// ليش LazyMotion: نسخة Motion الكاملة تجيب معاها كل الميزات (~34 كيلو مضغوطة). هنا
// نستعمل m + domAnimation بس (~15 كيلو)، والموقع يخدم على نت ضعيف وعلى WebView قديم.
// strict=True يمنع بالغلط استعمال motion.div الكامل، فأي إضافة جديدة ما تكبّرش الحزمة
// من غير ما نعرف.
//
// كل شيء هنا يحترم prefers-reduced-motion: useReducedMotion() تختفي معاها الحركة،
// وNumberFlow عنده respectMotionPreference مفعّل من نفسه.
import { LazyMotion, domAnimation, m, useReducedMotion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import type { ReactNode } from 'react';

// نفس منحنى الموقع الموجود في k-home.css — الحركة الجديدة تكمّل القديمة، ما تنافسها.
export const EASE = [0.2, 0.7, 0.3, 1] as const;

export function MotionRoot({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      {children}
    </LazyMotion>
  );
}

// انتقال بين الشاشات: fade + رفعة صغيرة، بلا خروج (الشاشة الجديدة تدخل فوق القديمة
// فوراً — الانتظار 200 مللي قبل ما يبان أي شي يحسّه المتعلّم بطيء).
// لازم المفتاح يتحط عند الاستعمال: <Screen key={tab}>.
export function Screen({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <m.div
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduce ? { duration: 0 } : { duration: 0.26, ease: EASE }}
    >
      {children}
    </m.div>
  );
}

// الرقم يتحرّك من قيمته القديمة للجديدة بدل ما ينقز. الأرقام تبقى لاتينية (0-9)
// وLTR جوّا نص عربي، وما فيهاش فاصلة آلاف — نفس اللي كان يطلع من arNum.
export function Num({ value, suffix, className }: { value: number; suffix?: string; className?: string }) {
  const n = Number.isFinite(value) ? Math.round(value) : 0;
  return (
    <span className={'nf' + (className ? ' ' + className : '')} dir="ltr">
      <NumberFlow value={n} format={{ useGrouping: false }} />
      {suffix ? <span className="nf-suffix">{suffix}</span> : null}
    </span>
  );
}

// يظهر الطفل بسلاسة وقت ما يجهز (بدل ما ينقز من الهيكل العظمي للمحتوى).
export function FadeIn({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <m.div
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={reduce ? { duration: 0 } : { duration: 0.2, ease: EASE }}
    >
      {children}
    </m.div>
  );
}
