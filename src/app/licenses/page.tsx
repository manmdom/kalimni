'use client';
import {BASE} from '../base';
import LicensesScreen from '../../components/kalimni/screens/LicensesScreen';
import '../screens-d.css';

// Attribution lives here, not in the app footer. The Rabbitman model is
// CC BY-SA 4.0: credit and the list of changes are a licence condition.
const PAGE:React.CSSProperties={minHeight:'100vh',background:'#0f1b2e',color:'#eef1f7',display:'flex',alignItems:'flex-start',justifyContent:'center',padding:'28px 16px 40px',fontFamily:'system-ui,-apple-system,"IBM Plex Sans Arabic",sans-serif'};
const CARD:React.CSSProperties={width:'100%',maxWidth:620,background:'#fbf9f4',color:'#1d2433',borderRadius:18,padding:'26px 22px',boxShadow:'0 18px 50px rgba(0,0,0,.35)',border:'1px solid #d9c9a3',lineHeight:1.9};
const H:React.CSSProperties={fontSize:16,margin:'22px 0 6px',color:'#101a30'};
const P:React.CSSProperties={margin:'0 0 8px',fontSize:14,color:'#333a4b'};
const LINK:React.CSSProperties={color:'#5a49c9',textDecoration:'none',borderBottom:'1px dotted currentColor'};
const LIST:React.CSSProperties={margin:'0 0 8px',paddingInlineStart:20,fontSize:14,color:'#333a4b'};

export default function LicensesPage(){
  return <><LicensesScreen/><main style={PAGE} dir="rtl" lang="ar">
    <div style={CARD}>
      <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:6}}>
        <div style={{width:38,height:38,borderRadius:10,background:'#101a30',color:'#d9b978',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,fontSize:20,flex:'0 0 auto'}}>ك</div>
        <div>
          <h1 style={{fontSize:20,margin:0,color:'#101a30'}}>الحقوق والتراخيص</h1>
          <p style={{...P,margin:0,fontSize:12,color:'#6b6350'}}>كَلِّمْني · تعلّم الإنجليزية</p>
        </div>
      </div>

      <h2 style={H}>الشخصية ثلاثية الأبعاد</h2>
      <p style={P}>
        الشخصية ثلاثية الأبعاد مبنية على نموذج Rabbitman من تصميم{' '}
        <bdi dir="ltr"><a style={LINK} href="https://opengameart.org/content/animated-character-rabbitman" target="_blank" rel="noopener noreferrer">Carlos Esteban García Sánchez،</a></bdi>
        مرخّص <bdi dir="ltr"><a style={LINK} href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a></bdi> — عدّلناه (ألوان كَلِّمْني، بلا سيف ودرع، حركات مضافة).
      </p>
      <p style={{...P,fontSize:13,color:'#6b6350'}}>
        التعديلات اللي عملناها على النموذج الأصلي:
      </p>
      <ul style={LIST}>
        <li>ألوان كَلِّمْني (الأزرق الداكن والذهبي) بدل ألوان النموذج الأصلية.</li>
        <li>حذف السيف والدرع من المجسم.</li>
        <li>حركات مضافة (ترحيب، كلام، احتفال) للاستخدام داخل التطبيق.</li>
      </ul>

      <h2 style={H}>الخطوط</h2>
      <p style={P}>
        الخطوط المستخدمة: <bdi dir="ltr">IBM Plex Sans Arabic</bdi>، <bdi dir="ltr">Inter</bdi>، <bdi dir="ltr">Oswald</bdi>، <bdi dir="ltr">Cinzel</bdi>، <bdi dir="ltr">Pinyon Script</bdi> — كلها مرخّصة بـ{' '}
        <bdi dir="ltr"><a style={LINK} href="https://openfontlicense.org/" target="_blank" rel="noopener noreferrer">SIL Open Font License 1.1</a></bdi>،
        وتُستعمل هنا كنصوص وصور فقط، بلا تعديل على ملفات الخطوط.
      </p>

      <h2 style={H}>المحتوى</h2>
      <p style={P}>
        الدروس والتمارين والترجمات من إعداد كَلِّمْني. مقاطع الفيديو المرتبطة بدروس{' '}
        <bdi dir="ltr">Let’s Learn English</bdi> من سلسلة <bdi dir="ltr">Voice of America</bdi> التعلّمية،
        ومصدرها مذكور مع كل درس داخل مكتبة الفيديو.
      </p>
      <a style={{...LINK,display:'inline-block',marginTop:10,fontSize:14}} href={BASE+'/'}>← رجوع لكَلِّمْني</a>
    </div>
  </main></>;
}
