'use client';
/**
 * HelpScreen — port of kalimni_new help() (~913).
 * Props (all optional):
 *   topics?: { view: string, title: string, sub: string }[] — design defaults
 *   onNavigate?: (view: string) => void — placement|prep|offline|transfer|
 *     mistakes|licenses (alias: go)
 */

const DEFAULT_TOPICS = [
  { view: 'placement', title: 'من وين نبدا؟', sub: 'دير اختبار تحديد المستوى، وهو يقولك تبدا من أي مستوى.' },
  { view: 'prep', title: 'أنا في الإعدادي', sub: 'دروس الصف السابع والثامن والتاسع كاملة بشرح ليبي وحل الكتب.' },
  { view: 'offline', title: 'نتعلم بلا نت؟', sub: 'نزّل الموقع للأوفلاين وثبّته تطبيق على تلفونك.' },
  { view: 'transfer', title: 'تقدمي ضاع؟', sub: 'تقدمك على جهازك بس، صدّره ملف باش تحفظه وتنقله.' },
  { view: 'mistakes', title: 'نراجع غلطاتي', sub: 'كل إجابة غلط تنحفظ في دفتر الأخطاء لعند ما تتعلمها.' },
  { view: 'licenses', title: 'الحقوق والمصادر', sub: 'مصادر المحتوى والفيديو والخط.' },
];

export default function HelpScreen(props: any) {
  const topics = props?.topics?.length ? props.topics : DEFAULT_TOPICS;
  const go = props?.onNavigate || props?.go;
  return (
    <section className="kn-screen">
      <div className="kn-wrap kn-wrap-820">
        <h2>المساعدة</h2>
        <br />
        <div className="kn-linkgrid">
          {topics.map((t: any) => (
            <button type="button" className="kn-linkcard" key={t.view}
              onClick={() => go?.(t.view)}>
              <b>{t.title}</b><span>{t.sub}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
