'use client';
/**
 * StatsScreen — port of kalimni_new stats() (~768).
 * Props (all optional):
 *   xp?: number · streak?: number · doneCount?: number · totalLessons?: number
 *   prepDone?: number · prepTotal?: number · homeworkDone?: number
 *   mistakesCount?: number · goalMin?: number (10) · level?: string ('A0')
 *   reminder?: string ('18:00')
 *   onGoalChange?: (minutes: number) => void
 *   onNavigate?: (view: string) => void — word|review|achieve|settings (alias: go)
 */

const LINKS: [string, string, string][] = [
  ['word', 'كلمة اليوم', 'كلمة جديدة كل يوم بنطقها ومثالها.'],
  ['review', 'مراجعة اليوم', 'كلمات وأنماط اليوم باش تثبت.'],
  ['achieve', 'إنجازاتي', 'تقدمك وشهادتك.'],
  ['settings', 'الإعدادات', 'الوضع الليلي، الصوت، التذكير والتوقيع.'],
];

export default function StatsScreen(props: any) {
  const goal = props?.goalMin || 10;
  const go = props?.onNavigate || props?.go;
  const stats: [any, string][] = [
    [props?.xp ?? 0, 'XP'],
    [props?.streak ?? 0, 'يوم سلسلة'],
    [`${props?.doneCount ?? 0}/${props?.totalLessons ?? 0}`, 'درس منجز'],
    [`${props?.prepDone ?? 0}/${props?.prepTotal ?? 0}`, 'درس إعدادي'],
    [props?.homeworkDone ?? 0, 'واجب منجز'],
    [props?.mistakesCount ?? props?.mistakes?.length ?? 0, 'غلطة للمراجعة'],
  ];
  return (
    <section className="kn-screen">
      <div className="kn-wrap kn-wrap-860">
        <h2>إحصائياتي وهدفي اليومي</h2>
        <br />
        <div className="kn-grid">
          {stats.map(([value, label]) => (
            <div className="kn-stat" key={label}><b>{value}</b>{label}</div>
          ))}
        </div>
        <br />
        <div className="kn-card">
          <h3>هدفي كل يوم: {goal} دقايق</h3>
          <div className="kn-goalchips kn-start">
            {[5, 10, 20, 30].map((n) => (
              <button type="button" key={n}
                className={'kn-chip' + (goal === n ? ' kn-on' : '')}
                aria-pressed={goal === n}
                onClick={() => props?.onGoalChange?.(n)}>
                {n} دقايق
              </button>
            ))}
          </div>
          <p className="kn-ar">
            مستواك الحالي {props?.level ?? 'A0'}، والتذكير اليومي الساعة {props?.reminder || '18:00'}.
          </p>
        </div>
        <div className="kn-linkgrid">
          {LINKS.map(([view, title, sub]) => (
            <button type="button" className="kn-linkcard" key={view} onClick={() => go?.(view)}>
              <b>{title}</b><span>{sub}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
