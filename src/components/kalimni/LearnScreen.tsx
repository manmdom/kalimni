'use client';
// صفحة الدروس بالشكل المرجعي: بانر لكل مستوى + سطر أدوات + قائمة مرقّمة متصلة بخط.
// نفس منطق الفتح اللي كان في app-view: المقفول ما يتفتحش، والمراجعة تبقى مفتوحة.
import {useState} from 'react';
import {BookOpen, Lock, Play, Clock, Star, FileText, Download, ChevronDown, Check, Lightbulb, Trophy, MessageCircle, Dumbbell, SpellCheck, Mic, GitBranch, Repeat, Quote, Link2, FlipHorizontal, Filter, Type, Split, Puzzle, HelpCircle, History, CalendarPlus, CalendarClock, BarChart3, Package, Tag, CircleDot, Compass, MapPin, Users, UserRound, Hash, Palette, Globe, UtensilsCrossed, ShoppingBag, Home, HeartPulse, Brain, CloudSun, Leaf, Plane, PawPrint, Smile, Hand, Phone, Briefcase, Clapperboard, Cpu, Scale, Presentation, PenLine, GraduationCap, Building2, HandHelping, Timer, CheckCheck} from 'lucide-react';
import {BASE} from '../../app/base';
import {lessonIdByTitle} from '../../lib/kalimni/content';

const arNum=(n:number|string)=>String(n).replace(/[٠١٢٣٤٥٦٧٨٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)));
// أيقونة كل درس من محتواه: كلمات الدرس وعنوانه هي اللي تختار الأيقونة، مش ترتيب ثابت.
const RULES:[RegExp,any][]=[
  // ١) أولاً موضوع الدرس نفسه (مكان/حياة/مجال) — الأيقونة تطلع من الفكرة اللي الدرس بيعلمها
  [/مراجعة|review/i, CheckCheck],
  [/حروف|التهجّي|تهج|capital|spelling/i, SpellCheck],
  [/أصوات|صوت|نطق|pronunc|vowel|consonant/i, Mic],
  [/الألوان|اللون/i, Palette],
  [/الضمائر|من أنا|فعل «be»/i, UserRound],
  [/عائلت|العائلة|أصدقاء|العلاقات|الأقارب|المجتمع/i, Users],
  [/الجسم|الوجه|أعضاء/i, HeartPulse],
  [/الطقس|الجو|الفصول|الحرارة|المناخ|البيئة|المستدامة/i, Leaf],
  [/المقهى|المطعم|الأكل|الطبخ|الوصفات|الأطباق|المنيو|أطعمة|وصفة/i, UtensilsCrossed],
  [/المدينة|المدن|التنمية|التخطيط/i, Building2],
  [/الفنون|الثقافة|الأفلام|الموسيقى|الترفيه|هوايات|التقييم/i, Clapperboard],
  [/وصف الناس|الشكل|الصفات|وصف بسيط|الوصف الدقيق/i, UserRound],
  [/رأي|الرأي|I think|أتفق|me too/i, MessageCircle],
  [/الأشياء|الجمع|plural/i, Package],
  [/الأرقام|الأعداد|السن|السعر|الأسعار/i, Hash],
  [/البلدان|الجنسيات|العولمة|الثقافات|الاختلاف الثقافي|الدبلوماسية/i, Globe],
  [/الأيام|الشهور|الوقت|الساعة|التاريخ|المواعيد|موعد|المشاريع/i, CalendarClock],
  [/الملابس|الأحجام|التسوق|المحل|السوق|المال|الميزانية|الشراء|الاستبدال|الإرجاع/i, ShoppingBag],
  [/البيت|الأثاث|غرف|there is/i, Home],
  [/النفسية|التوتر|الانتباه/i, Brain],
  [/الطبيب|الصحة|الأعراض|العافية|الوقاية|السلامة|سلامة/i, HeartPulse],
  [/المطار|الرحلة|الفندق|السفر|العطلة|المغامرة|الحجز|المواصلات|التوصيل/i, Plane],
  [/الحيوانات|الحيوان/i, PawPrint],
  [/أهلاً|التحيات|تعارف|تحية|المشاعر|الحاجات|الترحيب/i, Hand],
  [/التلفون|الرسائل|التواصل|الإعلام|الأخبار|الرقمي|الشكوى/i, Phone],
  [/المهن|الشغل|الوظائف|مقابلة|السيرة|ريادة|الاقتصاد|التفاوض|القيادة|الإدارة|الأعمال/i, Briefcase],
  [/الرياضة|الفريق|العمل الجماعي|المنافسة/i, Dumbbell],
  [/العلوم|التكنولوجيا|التقنية|الذكاء|البحث/i, Cpu],
  [/الحقوق|القانون|العدالة|الأخلاق/i, Scale],
  [/العرض التقديمي|تقديم فكرة/i, Presentation],
  [/الكتابة|المقال|البريد|الأكاديمية|الرسائل الرسمية/i, PenLine],
  [/القراءة|تحليل نص/i, BookOpen],
  [/اللغة|اللهجات|الهوية/i, Globe],
  [/التعلم|المهارات|التعليم|الدراسة/i, GraduationCap],
  [/الاتجاهات|يسار|الطريق|left|right|straight|حروف المكان/i, Compass],
  // ٢) وبعدين القاعدة النحوية اللي الدرس شارحها
  [/الشرط|conditional|if \+/i, GitBranch],
  [/المجهول|passive/i, Repeat],
  [/المنقول|reported/i, Quote],
  [/الوصلية|relative|participle|who \/ which/i, Link2],
  [/التوكيد|inversion|cleft/i, FlipHorizontal],
  [/التحوط|hedging|التخفيف/i, Filter],
  [/الاسمية|nominalis/i, Type],
  [/التوازي|parallelism|antithesis|tricolon/i, Split],
  [/التعابير|idiom/i, Quote],
  [/المركبة|phrasal/i, Puzzle],
  [/الذيلية|question tag/i, HelpCircle],
  [/غير المباشرة|embedded|indirect question/i, HelpCircle],
  [/المضارع التام|present perfect|been \+ ing|had \+|الماضي التام|had been/i, History],
  [/المستقبل|will|going to|الخطط|الوعود/i, CalendarPlus],
  [/الماضي|was \/ were|was\/were|past|بـ-ed|شاذة/i, History],
  [/المضارع|الحاضر|present|am\/is\/are/i, Repeat],
  [/المقارنة|الأفضل|comparative|superlative|as \.\.\. as|the more|التفضيل|too و enough|too big/i, BarChart3],
  [/الكمي|some|any|much|many|few|little|enough/i, Package],
  [/أدوات التعريف|articles|a \/ an \/ the/i, Tag],
  [/أنماط الأفعال|gerund|infinitive|verb \+ to|المصدر/i, CircleDot],
  [/الغرض والتنازل|in order to|so as to|despite|الربط|however|although/i, Link2],
  [/حروف الجر|preposition/i, MapPin],
  [/الطلب|طلبات|المساعدة|الإلزام|السماح|النصيحة|الأوامر|can|should|must|have to|could|would/i, HandHelping],
];
function lessonIcon(l:any){const t=(l.title||'')+' '+(l.topic||'');for(const [re,I] of RULES){if(re.test(t))return I}return BookOpen}

function HeroMascot(){
  // صورة الكبش بالكتاب والنظارة، خلفيتها مقصوصة بـ u2net (مفيش مستطيل وراها).
  return <img className="ls-hero-mascot" src={BASE+'/mascot/ram-book.webp'} alt="" width={290} height={380} aria-hidden="true"/>;
}

export function LearnScreen({levels,level,done,hw,openLevels,setOpenLevels,setModal,setToast,setTab,avatar,name}:{
  levels:any[];level:string|null;done:string[];hw:any;openLevels:string[];
  setOpenLevels:(v:string[])=>void;setModal:(v:string)=>void;setToast:(v:string)=>void;setTab:(v:string)=>void;avatar?:string;name?:string;
}){
  const [desc,setDesc]=useState(false);
  const hwOK=(t:string)=>!!(hw[t]&&(hw[t].passed||hw[t].remPassed));
  const startIndex=level?levels.findIndex((x:any)=>x.id===level):0;
  return <>
    <div className="ls-head">
      <h1>مسار التعلّم</h1>
      <p>دروس مرتّبة من الأول إلى الأخير — كل درس يفتح اللي بعده.</p>
    </div>
    {levels.map((lv:any,li:number)=>{
      const review=li<startIndex,freeLevel=openLevels.includes(lv.id);
      const priorCompleted=levels.slice(startIndex,li).every((prev:any)=>prev.lessons.every((x:any)=>done.includes(x.title)&&hwOK(x.title)));
      const total=lv.lessons.length,completed=lv.lessons.filter((x:any)=>done.includes(x.title)).length;
      const pct=Math.round(completed/total*100);
      const allDone=completed===total,levelComplete=allDone&&lv.lessons.every((x:any)=>hwOK(x.title));
      const list=desc?[...lv.lessons].reverse():lv.lessons;
      // الدرس الجاي في المسار: أول درس مازال ما اتكملش — يتعلّم عليه بشكل مميّز
      const firstOpen=lv.lessons.findIndex((x:any)=>!done.includes(x.title));
      return <section className="ls-level" key={lv.id} id={'lvl-'+lv.id}>
        <div className="ls-hero">
          <div className="ls-hero-art"><HeroMascot/></div>
          <div className="ls-hero-mid">
            <span className="ls-chip"><Trophy size={12}/> المستوى: {lv.id}</span>
            <b className="ls-hero-title">{lv.name}</b>
            <span className="ls-hero-sub">تعلّم المزيد وطوّر مهاراتك</span>
          </div>
          <div className="ls-ring" style={{background:`conic-gradient(#5145d8 0 ${pct}%, rgba(255,255,255,.45) 0)`}}>
            <span><b>{arNum(pct)}%</b><small>تم إكمال الدورة</small></span>
          </div>
        </div>
        <div className="ls-toolbar">
          <label className="ls-sort">
            <span>ترتيب الدروس:</span>
            <button onClick={()=>setDesc(!desc)}>{desc?'من الأخير إلى الأول':'من الأول إلى الأخير'}<ChevronDown size={14}/></button>
          </label>
          <button className="ls-tool" onClick={()=>{
            const l=lv.lessons.find((x:any)=>done.includes(x.title))||lv.lessons[0];
            setModal('lesson:'+l.title);
          }}><FileText size={15}/> ملف الدورة PDF</button>
          <button className="ls-tool" onClick={()=>setToast('كل درس فيه ملف PDF وصوت — نزّلهم من جوّا الدرس.')}><Download size={15}/> تحميل الدروس</button>
        </div>
        <ol className="ls-list">
          {list.map((l:any)=>{
            const idx=lv.lessons.indexOf(l);
            const prevL=lv.lessons[idx-1];
            const prevOK=idx===0||(done.includes(prevL?.title)&&(!!hw[prevL?.title]?.passed||!!hw[prevL?.title]?.remPassed));
            const unlocked=freeLevel||review||(priorCompleted&&prevOK);
            const isDone=done.includes(l.title);
            const isCur=idx===firstOpen;
            const I=lessonIcon(l);
            return <li className={'ls-row'+(isDone?' done':'')+(unlocked?'':' locked')+(isCur?' cur':'')} key={l.title}>
              <span className="ls-num">{String(idx+1).padStart(2,'0')}</span>
              <span className="ls-ico ls-thumb">{lessonIdByTitle[l.title]?<img src={BASE+'/lessons/'+lessonIdByTitle[l.title]+'.webp'} alt="" width={1200} height={675} loading="lazy" decoding="async"/>:<I size={20}/>}</span>
              <span className="ls-txt">
                <b>{l.title}{isDone?<Check size={12} className="ls-check"/>:null}</b>
                <small dir="ltr">{l.topic}</small>
                <span className="ls-inline"><Clock size={12}/>{arNum(l.minutes)} دقيقة<span className="ls-dot">·</span><Star size={12}/>+{arNum(25)} XP</span>
              </span>
              {unlocked
                ? <button className="ls-btn" onClick={()=>setModal('lesson:'+l.title)}><Play size={14} fill="currentColor"/> بدء الدرس</button>
                : <button className="ls-btn locked" onClick={()=>setToast('الدرس هذا مسكّر — كمّل اللي قبله أول.')}><Lock size={14}/> مغلق</button>}
            </li>;
          })}
        </ol>
        {li<levels.length-1&&<div className="ls-tip"><Lightbulb size={16}/><span>{freeLevel?'كل دروس المستوى مفتوحة للتجربة':levelComplete?'المستوى مكتمل — تقدر تراجع أي درس':allDone?'باقي واجبات الدروس — النجاح في واجب كل درس يفتح المستوى الجاي':'يمكنك إكمال الدروس بالترتيب المقترح، لكن يمكنك أيضاً اختيار أي درس تريد البدء به.'}</span></div>}
      </section>;
    })}
  </>;
}
