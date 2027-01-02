'use client';
/**
 * LicensesScreen — port of kalimni_new licenses() (~908).
 * Props (all optional):
 *   sections?: { title: string, body: string }[] — design-source defaults
 *   onNavigate?: (view: string) => void — 'home' (alias: go)
 */

const DEFAULT_SECTIONS = [
  {
    title: 'محتوى كلّمني',
    body: 'الدروس والمفردات والأنماط والشرح بالليبي من محتوى كلّمني، ودروس الإعدادي مبنية على منهج English for Libya للصفوف السابع والثامن والتاسع، والكتب مرجع بس.',
  },
  {
    title: 'الفيديو',
    body: 'فيديوهات مكتبة الفيديو من VOA Learning English، وكل فيديو مربوط بصفحته الأصلية عند المصدر.',
  },
  {
    title: 'الخط والشخصية',
    body: 'خط Alexandria، وشخصية غزال الرنة مولّدة خصيصًا لكلّمني. الصوت المسجل لكل جملة من مكتبة كلّمني الصوتية، ولو نقص مقطع يخدم صوت الجهاز بديل.',
  },
];

export default function LicensesScreen(props: any) {
  const sections = props?.sections?.length ? props.sections : DEFAULT_SECTIONS;
  const go = props?.onNavigate || props?.go;
  return (
    <section className="kn-screen">
      <div className="kn-wrap kn-wrap-820">
        <h2>الحقوق والمصادر</h2>
        <br />
        {sections.map((s: any, i: number) => (
          <div className="kn-card" key={s.title ?? i}>
            <h3>{s.title}</h3>
            <p className="kn-ar">{s.body}</p>
          </div>
        ))}
        <button type="button" className="kn-btn kn-ghost" onClick={() => go?.('home')}>
          رجوع للرئيسية
        </button>
      </div>
    </section>
  );
}
