'use client';
import {useEffect,useState} from 'react';
import {Home,BookOpen,Headphones,MessageCircle,Library,User,Flame,Zap,ArrowLeft,Play,Check,Volume2,Sun,Moon,Target,Clock,ChevronLeft,Lock,Star,Menu,X,RotateCcw, Mic, Languages, Trophy} from 'lucide-react';
import {levels,placementQuestions,extraWords,dialogueScenarios,dialogueAr,listeningItems,LevelId} from './curriculum';
import {videoSeries,VOA_CREDIT,VideoItem} from './videos';
import {lessonContent} from './lessons';


type Word={en:string,ar:string,example:string,exAr:string,category:string};
const words:Word[]=[
{en:'hello',ar:'مرحباً / أهلاً',example:'Hello, my name is Ali.',exAr:'أهلاً، اسمي علي.',category:'التحيات'}, {en:'thank you',ar:'شكراً',example:'Thank you for your help.',exAr:'شكراً على مساعدتك.',category:'التحيات'}, {en:'water',ar:'ماء',example:'Can I have some water, please?',exAr:'ممكن تعطيني شوية ماء، لو سمحت؟',category:'الأكل والشرب'}, {en:'home',ar:'بيت',example:'I am going home now.',exAr:'توا ماشي للبيت.',category:'البيت'}, {en:'friend',ar:'صديق / صاحبي',example:'She is my best friend.',exAr:'هي صاحبتي المقرّبة.',category:'الناس'}, {en:'coffee',ar:'قهوة',example:'I would like a coffee, please.',exAr:'نبي قهوة، لو سمحت.',category:'الأكل والشرب'}, {en:'where',ar:'وين / أين',example:'Where is the bus station?',exAr:'وين محطة الحافلات؟',category:'كلمات مهمة'}, {en:'work',ar:'شغل / عمل',example:'I work in a hospital.',exAr:'نخدم في مستشفى.',category:'الحياة اليومية'}, {en:'beautiful',ar:'جميل',example:'Tripoli is a beautiful city.',exAr:'طرابلس مدينة جميلة.',category:'صفات'}, {en:'learn',ar:'يتعلّم',example:'I learn English every day.',exAr:'نتعلّم إنجليزي كل يوم.',category:'أفعال'}, {en:'price',ar:'السعر',example:'How much is this?',exAr:'بكم هذا؟',category:'التسوّق'}, {en:'help',ar:'مساعدة',example:'Could you help me, please?',exAr:'ممكن تساعدني، لو سمحت؟',category:'كلمات مهمة'},
...extraWords
];
const audioSlug=(t:string)=>{const b=new TextEncoder().encode(t);let h=2166136261;for(const x of b){h^=x;h=Math.imul(h,16777619)>>>0}return h.toString(16).padStart(8,'0')};
const sayFallback=(text:string)=>{if('speechSynthesis'in window){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=.82;speechSynthesis.speak(u)}};
const playOne=(text:string)=>{const a=new Audio('/kalimni/audio/'+audioSlug(text)+'.mp3');a.play().catch(()=>sayFallback(text));return a};
const speak=(text:string)=>{try{playOne(text)}catch{sayFallback(text)}};
const speakSeq=(lines:string[])=>{let i=0;const next=()=>{if(i>=lines.length)return;const a=new Audio('/kalimni/audio/'+audioSlug(lines[i])+'.mp3');i++;a.onended=next;a.onerror=next;a.play().catch(next)};next()};

const nav=[['الرئيسية','dashboard',Home],['مسار التعلّم','learn',BookOpen],['المفردات','vocabulary',Library],['الاستماع','listening',Headphones],['المحادثة','dialogues',MessageCircle],['مكتبة الفيديو','videos',Play],['تحديد المستوى','placement',Target],['إنجازاتي','achievements',Trophy]] as const;
const lessons=[{n:'أهلاً وسهلاً',sub:'التحيات والتعارف',level:'A0',time:'5 د',type:'درس تفاعلي',done:true},{n:'من أنا؟',sub:'الضمائر وفعل be',level:'A0',time:'8 د',type:'قواعد',done:false},{n:'في المقهى',sub:'اطلب قهوتك بالإنجليزي',level:'A1',time:'6 د',type:'موقف واقعي',done:false},{n:'يومي العادي',sub:'المضارع البسيط',level:'A1',time:'10 د',type:'قواعد',done:false}];
export default function App(){const [tab,setTab]=useState('dashboard'),[xp,setXp]=useState(0),[streak,setStreak]=useState(0),[done,setDone]=useState<string[]>([]),[modal,setModal]=useState(''),[dark,setDark]=useState(false),[wordIndex,setWordIndex]=useState(0),[flipped,setFlipped]=useState(false),[quiz,setQuiz]=useState(0),[quizAnswer,setQuizAnswer]=useState(''),[name,setName]=useState('صديقي'),[onboard,setOnboard]=useState(false),[mobileOpen,setMobileOpen]=useState(false),[level,setLevel]=useState<LevelId|null>(null),[placementAt,setPlacementAt]=useState(0),[placementScore,setPlacementScore]=useState(0),[placementFinished,setPlacementFinished]=useState(false),[placementAnswer,setPlacementAnswer]=useState<number|null>(null),[selectedLevel,setSelectedLevel]=useState<LevelId>('A0'),[reviewDue,setReviewDue]=useState<Record<string,number>>({}),[dailyMin,setDailyMin]=useState(0),[lastDay,setLastDay]=useState(''),[today,setToday]=useState(''),[toast,setToast]=useState(''),[awarded,setAwarded]=useState(true),[placementList,setPlacementList]=useState<number[]>(placementQuestions.map((_,i)=>i)),[placementPer,setPlacementPer]=useState<number[]>([0,0,0,0,0,0]),[placementIndex,setPlacementIndex]=useState(0),[goalMin,setGoalMin]=useState(20),[levelDone,setLevelDone]=useState<string[]>([]),[learned,setLearned]=useState<string[]>([]),[listenDone,setListenDone]=useState<string[]>([]),[dailyDay,setDailyDay]=useState('');
useEffect(()=>{try{const d=JSON.parse(localStorage.getItem('kalimni')||'{}');if(d.xp)setXp(d.xp);if(d.done)setDone(d.done);if(d.name)setName(d.name);if(d.streak)setStreak(d.streak);if(d.level)setLevel(d.level);if(d.dailyDay!==undefined&&d.dailyDay!==dayKey(0)){setDailyMin(0)}else if(typeof d.dailyMin==='number')setDailyMin(d.dailyMin);if(d.dailyDay)setDailyDay(d.dailyDay);if(typeof d.goalMin==='number')setGoalMin(d.goalMin);if(d.levelDone)setLevelDone(d.levelDone);if(d.learned)setLearned(d.learned);if(d.listenDone)setListenDone(d.listenDone);if(d.reviewDue)setReviewDue(d.reviewDue);if(d.lastDay)setLastDay(d.lastDay)}catch{}},[]);
useEffect(()=>{localStorage.setItem('kalimni',JSON.stringify({xp,done,name,streak,level,reviewDue,dailyMin,lastDay,goalMin,levelDone,learned,listenDone,dailyDay}))},[xp,done,name,streak,level,reviewDue,dailyMin,lastDay,goalMin,levelDone,learned,listenDone,dailyDay]);
useEffect(()=>{const d=new Date();const days=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];const months=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];const ar=(n:number)=>String(n).replace(/[0-9]/g,c=>'٠١٢٣٤٥٦٧٨٩'[+c]);setToday(days[d.getDay()]+'، '+ar(d.getDate())+' '+months[d.getMonth()]+' '+ar(d.getFullYear()))},[]);
useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),5000);return()=>clearTimeout(t)},[toast]);
const dayKey=(off=0)=>{const d=new Date();d.setDate(d.getDate()-off);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const markActive=()=>{const t=dayKey();if(lastDay===t)return;const cont=lastDay===dayKey(1);setStreak(cont?streak+1:1);setLastDay(t);if(cont)setToast('سلسلتك ولّت '+(streak+1)+' أيام ورا بعض 🔥')};
const finish=(id:string)=>{const isNew=!done.includes(id);const newDone=isNew?[...done,id]:done;if(isNew){setDone(newDone);setDailyMin(Math.min(goalMin,dailyMin+8));setDailyDay(dayKey(0))}setAwarded(isNew);markActive();const lv=levels.find(l=>l.lessons.some(x=>x.title===id));const lvFinished=!!lv&&isNew&&lv.lessons.every(x=>newDone.includes(x.title))&&!levelDone.includes(lv.id);if(isNew)setXp(xp+25);if(lvFinished){setLevelDone([...levelDone,lv.id]);setXp(xp+25+100);setModal('levelup:'+lv.id)}else setModal('done')};
const flat=levels.flatMap(lv=>lv.lessons.map(l=>({...l,lv:lv.id})));
const nextUp=flat.find(l=>!done.includes(l.title))||flat[flat.length-1];
const shownStreak=(lastDay===dayKey(0)||lastDay===dayKey(1))?streak:0;
const shuffleIdx=()=>{const idx=placementQuestions.map((_,i)=>i);for(let i=idx.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const t=idx[i];idx[i]=idx[j];idx[j]=t}return idx};
const startPlacement=()=>{setPlacementList(shuffleIdx());setPlacementAt(0);setPlacementScore(0);setPlacementPer([0,0,0,0,0,0]);setPlacementAnswer(null);setPlacementFinished(false)};
const curQ=placementQuestions[placementList[placementAt]]||placementQuestions[0];
const answerPlacement=()=>{if(placementAnswer===null)return;const ok=placementAnswer===curQ.correct;const per=[...placementPer];if(ok)per[curQ.level]=per[curQ.level]+1;setPlacementPer(per);setPlacementScore(placementScore+(ok?1:0));setPlacementAnswer(null);if(placementAt===placementQuestions.length-1){let idx=0;for(let i=0;i<6;i++){if(per[i]>=2)idx=i+1;else break}idx=Math.min(5,idx);setPlacementIndex(idx);setSelectedLevel(levels[idx].id);setLevel(levels[idx].id);setPlacementFinished(true)}else setPlacementAt(placementAt+1)};
const current=words[wordIndex];const scheduleReview=(quality:number)=>{const days=quality<2?1:quality===2?3:7;setReviewDue({...reviewDue,[current.en]:Date.now()+days*86400000});if(quality>=2){setXp(xp+2);markActive();if(!learned.includes(current.en))setLearned([...learned,current.en])}setFlipped(false);setWordIndex((wordIndex+1)%words.length)};
const content=()=>{if(tab==='placement')return <><Heading title={placementFinished?'نتيجة تحديد المستوى':'اختبار تحديد المستوى'} subtitle={placementFinished?'هذا اقتراح بداية مناسب بناءً على إجاباتك. تقدر تبدأ أقل للمراجعة.':'١٨ سؤالاً متدرجة، وترتيبها يتغيّر كل مرة. جاوب على اللي تعرفه عشان نحدد بداية مناسبة.'}/>{placementFinished?<div className="placement-result"><div className="result-level">{levels[placementIndex].id}</div><h2>نقترح تبدأ من مستوى {levels[placementIndex].name}</h2><p>إجابات صحيحة: {placementScore} من {placementQuestions.length}. تفصيل المستويات: {['A0','A1','A2','B1','B2','C1'].map((lv,i)=>lv+' '+placementPer[i]+'/3').join(' · ')}</p><p className="muted">نحدد مستواك من أعلى مستوى جاوبت فيه صح سؤالين من ثلاثة، وبعدها نوقف.</p><button className="primary-btn" onClick={()=>setTab('learn')}>شوف مسارك <ArrowLeft size={16}/></button><button className="text-button" onClick={startPlacement}>أعد الاختبار</button></div>:<><div className="placement-count">السؤال {placementAt+1} من {placementQuestions.length}<div className="mini-progress"><i style={{width:`${(placementAt+1)/placementQuestions.length*100}%`}}/></div></div><div className="quiz-card placement-card"><span className="tag">{curQ.skill} · {['A0','A1','A2','B1','B2','C1'][curQ.level]}</span><h2 dir="ltr">{curQ.q}</h2>{curQ.opts.map((o,i)=><button key={o} className={'answer-option '+(placementAnswer===i?(i===curQ.correct?'correct':'wrong'):'')} onClick={()=>setPlacementAnswer(i)} dir="auto">{o}</button>)}<button className="primary-btn full" disabled={placementAnswer===null} onClick={answerPlacement}>التالي <ArrowLeft size={16}/></button></div></>}</>;
if(tab==='learn')return <><Heading title="مسار التعلّم" subtitle="ستة مستويات واضحة. الدروس تفتح بالتتابع بعد إكمال اللي قبلها."/><div className="path-intro"><b>بدايتك المقترحة: {level??'ما تحدد بعد'}</b><button className="text-button" onClick={()=>setTab('placement')}>غيّر المستوى باختبار <ArrowLeft size={14}/></button><button className="text-button" onClick={()=>setTab('videos')}>شوف فيديوهات المستوى <ArrowLeft size={14}/></button></div>{levels.map((lv,li)=>{const startIndex=level?levels.findIndex(x=>x.id===level):0,eligible=li>=startIndex,priorCompleted=levels.slice(startIndex,li).every(prev=>prev.lessons.every(x=>done.includes(x.title))),levelLessons=lv.lessons,completed=levelLessons.filter(x=>done.includes(x.title)).length;return <div className={'catalog-level '+(!eligible?'review-level':'')} key={lv.id}><div className="catalog-head"><span className="level-dot">{lv.id}</span><div><b>{lv.name}</b><p>{lv.goal}</p></div><span className="progress-label">{Math.round(completed/levelLessons.length*100)}%</span>{completed===levelLessons.length&&<span className="level-done-chip">مكتمل ✓</span>}</div><div className="level-lessons">{levelLessons.map((l,idx)=>{const unlocked=!eligible||(priorCompleted&&(idx===0||done.includes(levelLessons[idx-1]?.title)));return <button className={'lesson-row '+(done.includes(l.title)?'completed':'')+(unlocked?'':' locked-row')} key={l.title} aria-disabled={!unlocked} onClick={()=>{if(!unlocked){setToast(eligible?'المستوى ده مقفول. كمّل دروس المستوى اللي قبله — وحدة وحدة — ويفتح.':'هذا المستوى مراجعة اختيارية. حدّد مستواك من «تحديد المستوى» عشان يفتح.');return}setModal('lesson:'+l.title)}}><span className="lesson-index">{done.includes(l.title)?<Check size={16}/>:String(idx+1).padStart(2,'0')}</span><span className="lesson-info"><b>{l.title}</b><small>{l.topic}</small></span><span className="lesson-meta">{l.minutes} د</span>{!unlocked?<Lock size={15} className="lock"/>:<ChevronLeft size={16}/>}</button>})}</div>{li<levels.length-1&&<div className="unlock-note"><Lock size={15}/><span>{!eligible?'مراجعة اختيارية — مهارات هذا المستوى سبق اختبارها':priorCompleted?'كمّل الدروس واختبر مستواك عشان تفتح المستوى الجاي':'كمّل الدروس السابقة لفتح المستوى التالي'}</span></div>}</div>})}</>;
if(tab==='vocabulary')return <><Heading title="مفرداتك" subtitle="كلمات عملية تستخدمها في حياتك كل يوم."/><div className="vocab-controls"><div className="chip active">الكل <b>{words.length}</b></div><div className="chip">التحيات</div><div className="chip">الحياة اليومية</div></div><div className="flashcard" onClick={()=>setFlipped(!flipped)}><div className="card-top"><span>{current.category}</span><span>{wordIndex+1} / {words.length}</span></div><div className="word-main" dir="ltr">{flipped?current.ar:current.en}</div>{flipped&&<><p className="meaning-example" dir="ltr">{current.example}</p><p className="arabic-example">{current.exAr}</p></>}<div className="card-hint">{flipped?'اضغط عشان تشوف الكلمة':'اضغط للكشف عن المعنى'}</div><button className="audio-btn" onClick={e=>{e.stopPropagation();speak(current.en)}}><Volume2 size={18}/> اسمع النطق</button></div><div className="review-actions"><button onClick={()=>scheduleReview(1)}>صعبة · بكرة</button><button onClick={()=>scheduleReview(2)}>عرفتها · ٣ أيام</button><button onClick={()=>scheduleReview(3)}>سهلة · أسبوع</button></div><div className="note-box">💡 <span>راجع الكلمات على فترات متباعدة عشان تثبت في ذاكرتك.</span></div></>;
if(tab==='listening')return <ListeningSection speak={speak} addXP={(id:number)=>{const k=String(id);if(listenDone.includes(k))return;setListenDone([...listenDone,k]);setXp(xp+5);markActive()}}/>;
if(tab==='videos')return <VideosSection/>;
if(tab==='dialogues')return <><Heading title="مواقف من الحياة" subtitle="١٨ حواراً من مواقف يومية في ليبيا والسفر والدراسة والعمل."/><div className="scenario-grid">{dialogueScenarios.map(([title,lvl,desc],i)=><button className="scenario" key={title} onClick={()=>setModal('dialogue:'+title)}><span className="scenario-icon">{['☕','✈️','🚕','🛍️','🏥','💊','🎓','💼','🤝','📦','🏨','🧭','🛒','☎️','🌊','💬','🧳','👪'][i]}</span><span className="tag">{lvl}</span><b>{title}</b><small>{desc}</small><ArrowLeft size={16}/></button>)}</div></>;
if(tab==='achievements')return <><Heading title="إنجازاتك" subtitle="كل خطوة صغيرة تستاهل الاحتفال."/><div className="achievement-stats"><Stat label="مجموع النقاط" value={xp+' XP'} icon={<Zap/>}/><Stat label="أيام متتالية" value={shownStreak+' أيام'} icon={<Flame/>}/></div><div className="section-head"><h2>الشارات</h2></div><div className="badges">{[['🌱','أول خطوة','أكمل أول درس',done.length>0],['📚','جامع الكلمات','تعلّم ١٠٠ كلمة',learned.length>=100],['🔥','أسبوع قوي','تعلّم ٧ أيام ورا بعض',streak>=7],['🎧','أذن ذهبية','أكمل ١٠ تمارين استماع',listenDone.length>=10]].map(([i,t,d,ok])=><div className={'badge '+(ok?'earned':'')} key={String(t)}><span>{i}</span><b>{t}</b><small>{d}</small></div>)}</div><div className="section-head"><h2>شارات المستويات</h2><span className="muted">{levelDone.length} من {levels.length}</span></div><div className="level-badges">{levels.map(lv=>{const earned=levelDone.includes(lv.id);return <button key={lv.id} className={'level-badge '+(earned?'earned':'')} onClick={()=>{if(earned)setModal('cert:'+lv.id)}} disabled={!earned}><span>{LEVEL_ICON[lv.id]||'🏅'}</span><b>{lv.id}</b><small>{earned?'شهادة':'مازال'}</small></button>})}</div><p className="muted level-badge-note">كل مستوى تكمّله يفتح شارته وشهادته باسمك.</p></>;
return <><div className="welcome"><div><p className="eyebrow">{today}</p><h1>أهلاً بيك، {name}! <span>👋</span></h1><p>يلا نكملوا تعلّم الإنجليزي اليوم؟</p></div><div className="streak-pill"><Flame size={19} fill="#ff9b50"/> {shownStreak} <small>أيام</small></div></div><div className="hero-card"><div className="hero-copy"><span className="hero-tag">{level?"مستواك الحالي · "+level:"مستواك مازال ما اتحدد"}</span><h2>أول خطوة هي<br/>أهم خطوة.</h2><p>كمّل رحلتك في تعلّم الإنجليزية، درس واحد كل يوم يصنع فرق.</p><button className="primary-btn" onClick={()=>setTab('learn')}>كمّل التعلّم <ArrowLeft size={17}/></button></div><div className="hero-art"><div className="orbit orbit1"></div><div className="orbit orbit2"></div><div className="floating-word fw1" dir="ltr">Hello! <small>أهلاً</small></div><div className="floating-word fw2" dir="ltr">Thank you <small>شكراً</small></div><div className="hero-circle"><span>أهلاً</span><b>HELLO</b><small> /həˈloʊ/</small></div><div className="sparkle s1">✦</div><div className="sparkle s2">✧</div></div></div><div className="stats-grid"><Stat label="مجموع النقاط" value={xp+' XP'} icon={<Zap/>}/><Stat label="سلسلتك الحالية" value={shownStreak+' أيام'} icon={<Flame/>}/><Stat label="هدف اليوم" value={dailyMin+" / ٢٠ د"} icon={<Target/>}/></div><div className="dashboard-path"><div className="section-head"><h2>رحلتك عبر المستويات</h2><button className="text-button" onClick={()=>setTab('learn')}>افتح المسار <ArrowLeft size={14}/></button></div><div className="path-levels">{levels.map((lv,i)=><button key={lv.id} className={level&&lv.id===level?"path-node current":level&&i<levels.findIndex(x=>x.id===level)?"path-node passed":level?"path-node locked-node":"path-node"} onClick={()=>setTab('learn')}><span>{level&&i<levels.findIndex(x=>x.id===level)?<Check size={14}/>:lv.id}</span><small>{lv.name}</small></button>)}</div></div><div className="dashboard-grid"><div className="main-column"><div className="section-head"><div><h2>كمّل من وين وقفت</h2><p className="muted">خطوتك الجاية جاهزة</p></div><button className="text-button" onClick={()=>setTab('learn')}>كل الدروس <ArrowLeft size={15}/></button></div><button className="continue-card" onClick={()=>setModal('lesson:'+nextUp.title)}><div className="continue-icon"><BookOpen/></div><div className="continue-info"><span className="tag">{nextUp.lv} · {nextUp.topic}</span><b>{nextUp.title}</b><small>{nextUp.minutes} دقايق</small></div><span className="continue-play"><Play size={18} fill="currentColor"/></span></button><div className="section-head task-heading"><h2>مهام اليوم</h2><span className="muted">١ من ٣</span></div><div className="task-list"><Task icon={<Library/>} name="راجع ٥ كلمات" sub="المفردات · ٣ دقايق" onClick={()=>setTab('vocabulary')} done={false}/><Task icon={<Headphones/>} name="اسمع جملة قصيرة" sub="الاستماع · دقيقتين" onClick={()=>setTab('listening')} done={false}/><Task icon={<Check/>} name={'كمّل درس: '+nextUp.title} sub={nextUp.lv+' · '+nextUp.minutes+' دقايق'} onClick={()=>setModal('lesson:'+nextUp.title)} done={done.includes(nextUp.title)}/></div></div><aside className="side-column"><div className="goal-card"><div className="section-head"><h3>هدفك اليومي</h3><span className="goal-edit" onClick={()=>setModal('goal')}>تعديل</span></div><div className="goal-ring"><div className="ring-inner"><b>{dailyMin}</b><small>من {goalMin} دقيقة</small></div></div><p>{dailyMin>=goalMin?'كمّلت هدف اليوم. عاش!':'باقي '+(goalMin-dailyMin)+' دقيقة وتحقق هدفك.'}</p><div className="week-row">{['ح','ن','ث','ر','خ','ج','س'].map((x,i)=>{const ti=new Date().getDay();const on=shownStreak>0&&((ti-i+7)%7)<Math.min(shownStreak,7);return <span key={i} className={'week-day '+(on?'active':'')}>{x}<i>{on?'✓':''}</i></span>})}</div></div><div className="quote-card"><span>كلمة اليوم</span><b dir="ltr">practice</b><p>ممارسة / يتدرّب</p><button onClick={()=>speak('practice')}>اسمعها <Volume2 size={14}/></button></div></aside></div></>};
return <div className={dark?'app dark':'app'}><aside className={'sidebar '+(mobileOpen?'mobile-show':'')}><div className="brand"><div className="brand-mark">ك</div><div><b>كَلِّمْني</b><small>ENGLISH, YOUR WAY</small></div><button className="close-menu" onClick={()=>setMobileOpen(false)}><X/></button></div><div className="profile-mini"><div className="avatar">{name.slice(0,1)}</div><div><b>{name}</b><small>متعلّم جديد{level?' · '+level:''}</small></div><span className="profile-xp"><Zap size={13}/>{xp}</span></div><span className="nav-label">قائمة التعلّم</span><nav>{nav.map(([label,id,Icon])=><button key={id} className={'nav-link '+(tab===id?'active':'')} onClick={()=>{if(id==='placement'&&(placementFinished||placementAt===0))startPlacement();setTab(id);setMobileOpen(false)}}><Icon size={19}/><span>{label}</span>{id==='vocabulary'&&<i className="nav-count">٥</i>}</button>)}</nav><div className="sidebar-bottom"><div className="sidebar-promo"><div className="promo-icon">✦</div><b>كل يوم كلمة جديدة</b><p>٢٠ دقيقة يومياً توصّلك لهدفك.</p><button onClick={()=>setTab('learn')}>ابدأ درس اليوم <ArrowLeft size={14}/></button></div><p className="storage-note mini">تقدمك محفوظ في متصفحك</p><div className="sidebar-foot"><button onClick={()=>setDark(!dark)}>{dark?<Sun size={17}/>:<Moon size={17}/>}<span>{dark?'الوضع الفاتح':'الوضع الداكن'}</span></button><button onClick={()=>setModal('profile')}><User size={17}/><span>حسابي</span></button></div></div></aside><main className="main"><header className="topbar"><button className="menu-btn" onClick={()=>setMobileOpen(true)}><Menu/></button><div className="crumb">كَلِّمْني <ChevronLeft size={14}/><b>{nav.find(x=>x[1]===tab)?.[0]||'الرئيسية'}</b></div><div className="top-actions"><button className="icon-button" onClick={()=>setDark(!dark)} aria-label="تغيير المظهر">{dark?<Sun size={18}/>:<Moon size={18}/>}</button><div className="top-xp"><Zap size={16}/>{xp} <small>XP</small></div><button className="top-avatar" onClick={()=>setModal('profile')}>{name.slice(0,1)}</button></div></header><section className="page-content">{content()}</section><footer>مصمّم بحب للمتعلّمين في ليبيا <span>✦</span></footer></main>{toast&&<div className="toast" onClick={()=>setToast('')}>{toast}</div>}{modal&&<div className="modal-backdrop" onClick={()=>setModal('')}><div className="modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setModal('')}><X/></button>{modal.startsWith('lesson:')?<LessonModal title={modal.split(':')[1]} onFinish={()=>finish(modal.split(':')[1])} speak={speak}/>:modal.startsWith('dialogue:')?<DialogueModal title={modal.split(':')[1]} speak={speak} onClose={()=>setModal('')}/>:modal.startsWith('levelup:')?<LevelUpModal lv={modal.split(':')[1]} onCert={()=>setModal('cert:'+modal.split(':')[1])} onClose={()=>setModal('')}/>:modal.startsWith('cert:')?<Certificate lv={modal.split(':')[1]} name={name}/>:modal==='done'?<div className="done-modal"><div className="done-icon">🎉</div><h2>{awarded?'ممتاز، كملت الدرس!':'راجعت الدرس من جديد'}</h2><p>{awarded?'خطوة حلوة في رحلتك. كسبت ٢٥ نقطة.':'المراجعة تنفع، بس النقاط تتحسب مرة وحدة لكل درس.'}</p><div className="xp-reward">{awarded?<><Zap/> +٢٥ XP</>:<>مراجعة</>}</div><button className="primary-btn" onClick={()=>setModal('')}>كمّل رحلتك <ArrowLeft size={16}/></button></div>:modal==='profile'?<><h2>أهلاً بيك في كَلِّمْني</h2><p className="muted">شنو تحب نناديك؟</p><input className="name-input" value={name} onChange={e=>setName(e.target.value)} placeholder="اسمك"/><p className="storage-note">تقدمك محفوظ في متصفحك بس. لو مسحت بيانات المتصفح أو فتحت الموقع من جهاز ثاني، النقاط والدروس يرجعوا من الأول — ماكو حساب ولا سيرفر.</p><button className="primary-btn full" onClick={()=>setModal('')}>حفظ <Check size={16}/></button></>:modal==='goal'?<><h2>هدفك اليومي</h2><p className="muted">اختار الوقت اللي يناسبك كل يوم.</p><div className="goal-options">{[10,20,30].map(n=><button key={n} className={goalMin===n?'active':''} onClick={()=>{setGoalMin(n);setModal('')}}>{n} دقيقة</button>)}</div></>:<div className="done-modal"><h2>أهلاً بيك!</h2><p>يلا نبدأوا أول درس إنجليزي.</p><button className="primary-btn" onClick={()=>{setModal('');setTab('learn')}}>ابدأ التعلّم <ArrowLeft size={16}/></button></div>}</div></div>}</div>}
function ListeningSection({speak,addXP}:{speak:(s:string)=>void,addXP:(id:number)=>void}){const [i,setI]=useState(0),[answer,setAnswer]=useState(-1),item=listeningItems[i],opts=[item[2],listeningItems[(i+2)%listeningItems.length][2],listeningItems[(i+5)%listeningItems.length][2]];return <><Heading title="تمارين الاستماع" subtitle="١٥ مقطعاً متدرجاً. شغّل الجملة وحاول تلتقط معناها."/><div className="listen-card"><div className="listen-icon"><Headphones/></div><span className="tag">{item[0]} · {i+1} / {listeningItems.length}</span><h2>اسمع واختار</h2><p>اسمع الجملة أكثر من مرة إذا احتجت.</p><button className="play-large" onClick={()=>speak(item[1])}><Play fill="currentColor"/> شغّل الجملة</button><div className="speed">تسجيل صوتي مرفق مع الموقع · يشتغل بدون إنترنت خارجي</div></div><div className="quiz-card"><h3>شن معناها الجملة؟</h3>{opts.map((x,j)=><button key={j} className={'answer-option '+(answer===j?(j===0?'correct':'wrong'):'')} onClick={()=>{setAnswer(j);if(j===0&&answer!==0)addXP(i)}} dir="auto">{x}{answer===j&&j===0&&<Check size={16}/>}</button>)}<button className="text-button" style={{marginTop:12}} onClick={()=>{setI((i+1)%listeningItems.length);setAnswer(-1)}}>الجملة التالية <ArrowLeft size={14}/></button></div></>}
function Heading({title,subtitle}:{title:string,subtitle:string}){return <div className="page-heading"><h1>{title}</h1><p>{subtitle}</p></div>}
function Stat({label,value,icon}:{label:string,value:string,icon:React.ReactNode}){return <div className="stat-card"><div className="stat-icon">{icon}</div><div><small>{label}</small><b>{value}</b></div></div>}
function Task({icon,name,sub,onClick,done}:{icon:React.ReactNode,name:string,sub:string,onClick:()=>void,done:boolean}){return <button className="task-row" onClick={onClick}><span className="task-icon">{icon}</span><span className="task-info"><b>{name}</b><small>{sub}</small></span><span className={'task-check '+(done?'checked':'')}>{done?<Check size={14}/>:<ChevronLeft size={16}/>}</span></button>}
function LessonModal({title,onFinish,speak}:{title:string,onFinish:()=>void,speak:(s:string)=>void}){
  const data=lessonContent[title];
  const lvl=levels.find(lv=>lv.lessons.some(l=>l.title===title))?.id||'';
  const [step,setStep]=useState(0),[answer,setAnswer]=useState(-1);
  if(!data) return <div className="lesson-modal"><p className="eyebrow">{title}</p><h2>الدرس قيد الإعداد</h2><button className="primary-btn full" onClick={onFinish}>رجوع <ArrowLeft size={16}/></button></div>;
  const st=data.steps[step];
  const last=step===data.steps.length-1;
  return <div className="lesson-modal">
    <div className="lesson-modal-top"><span className="tag">درس تفاعلي · {lvl}</span><span>{step+1} / {data.steps.length}</span></div>
    <div className="lesson-progress"><i style={{width:((step+1)/data.steps.length*100)+'%'}}/></div>
    <p className="eyebrow">{title}</p>
    <h2>{st.title}</h2>
    <p className="lesson-goal">{data.goal}</p>
    <div className="lesson-explain">
      {st.examples.map((ex,i)=><div className="ex-row" key={i}><div className="ex-en" dir="ltr">{ex.en}<button onClick={()=>speak(ex.en)}><Volume2 size={16}/></button></div><div className="ex-ar">{ex.ar}</div></div>)}
      <p className="ex-note">{st.note}</p>
    </div>
    <div className="quiz-card"><h3>{st.quiz.q}</h3>{st.quiz.opts.map((o,i)=><button key={o} className={'answer-option '+(answer===i?(i===st.quiz.correct?'correct':'wrong'):'')} onClick={()=>setAnswer(i)} dir="auto">{o}</button>)}</div>
    {answer>=0&&<p className={'quiz-why '+(answer===st.quiz.correct?'ok':'no')}>{answer===st.quiz.correct?'صح! ':'تقريباً. '}{st.quiz.why}</p>}
    <button className="primary-btn full" onClick={()=>{if(answer<0)return;if(last)onFinish();else{setStep(step+1);setAnswer(-1)}}}>{last?'كمّل الدرس':'تحقّق وكمل'} <ArrowLeft size={16}/></button>
    {answer<0&&<small className="answer-hint">اختار إجابة عشان تكمل</small>}
  </div>}
function DialogueModal({title,speak,onClose}:{title:string,speak:(s:string)=>void,onClose:()=>void}){
  const scenario=dialogueScenarios.find(x=>x[0]===title)||dialogueScenarios[0];
  const arLines=dialogueAr[title]||[];
  const lines=scenario.slice(3).map((line,i)=>[i%2===0?'Staff':'You',line,arLines[i]||''] as [string,string,string]);
  const userTurns=lines.filter(l=>l[0]==='You');
  const [mode,setMode]=useState('listen');
  const [ti,setTi]=useState(0);
  const [shown,setShown]=useState(false);
  const startRole=()=>{if('speechSynthesis' in window)speechSynthesis.cancel();setTi(0);setShown(false);setMode('practice')};
  if(mode==='practice'){
    const cur=userTurns[Math.min(ti,userTurns.length-1)];
    return <div><span className="tag">تدريب الدور · {scenario[1]}</span><h2 className="dialogue-title">{title}</h2>
      <p className="muted">دورك تتكلم: {ti+1} من {userTurns.length}</p>
      <div className="role-box">
        <p className="role-turn">المعنى اللي تبي توصّله</p>
        <div className="role-line">{cur[2]}</div>
        {shown&&<><p className="role-turn" style={{marginTop:12}}>بالإنجليزي</p><div className="role-line" dir="ltr">{cur[1]}</div></>}
        <div className="role-actions">
          {!shown&&<button className="primary" onClick={()=>{setShown(true);speak(cur[1])}}>شوف الجملة واسمعها</button>}
          {shown&&ti<userTurns.length-1&&<button className="primary" onClick={()=>{setTi(ti+1);setShown(false)}}>الدور اللي بعده</button>}
          {shown&&ti>=userTurns.length-1&&<button className="primary" onClick={onClose}>كمّلت، ارجع للدروس</button>}
          <button onClick={()=>setMode('listen')}>رجوع للحوار كامل</button>
        </div>
      </div>
      <div className="note-box">💡 <span>جرّب تقول الجملة بصوت عالي من المعنى، وبعدين اضغط وشوف الصح واسمع النطق.</span></div>
    </div>;
  }
  return <div><span className="tag">موقف واقعي · {scenario[1]}</span><h2 className="dialogue-title">{title}</h2><p className="muted">{scenario[2]}. اسمع الحوار وجرّب تقوله بصوت عالي.</p><div className="dialogue-lines">{lines.map(([who,en,ar],i)=><div className={'dialogue-line '+(who==='You'?'mine':'')} key={i}><div className="line-speaker">{who==='You'?'أنت':'المتحدث'}</div><div className="line-en" dir="ltr">{en}<button onClick={()=>speak(en)}><Volume2 size={15}/></button></div><div className="line-ar">{ar}</div></div>)}</div><div className="dialogue-actions"><button onClick={()=>speakSeq(lines.map(x=>x[1]))}><Play size={15} fill="currentColor"/> استمع للحوار</button><button onClick={startRole}><Mic size={15}/> جرّب الدور</button></div></div>}
function VideosSection(){
  const [sid,setSid]=useState('LLE1');
  const [arOn,setArOn]=useState(false);
  const [enOn,setEnOn]=useState(false);
  const [play,setPlay]=useState<{i:number;t:number}>({i:-1,t:0});
  const active=videoSeries.find(x=>x.id===sid)||videoSeries[0];
  return <><Heading title="مكتبة الفيديو" subtitle="دروس فيديو حقيقية من Voice of America Learning English — صوت واضح ومتدرّج، مادة في الملكية العامة."/>
  <div className="video-series">{videoSeries.map(sv=><button key={sv.id} className={'chip '+(sv.id===sid?'active':'')} onClick={()=>{setSid(sv.id);setPlay({i:-1,t:0})}}>{sv.name} <b>{sv.level}</b></button>)}</div>
  <p className="video-series-note">{active.note}</p>
  <div className="video-list">{active.items.map((it,i)=>{
    const cues=it.cues||[];
    const cue=cues.find(c=>play.i===i&&play.t>=c.s&&play.t<c.e);
    return <div className="video-card" key={it.page+i}>
    <div className="video-head"><span className="tag">{it.level}</span>{!it.mp4&&<span className="tag tag-audio">صوت فقط</span>}<b dir="ltr">{it.short}</b></div>
    {it.mp4?<video className="video-player" controls preload="none" playsInline src={it.mp4} onTimeUpdate={(e)=>setPlay({i,t:(e.target as HTMLVideoElement).currentTime})}></video>
          :<><audio className="video-player" controls preload="none" src={it.audio}></audio><p className="video-note">درس صوتي — بدون فيديو، ومافيهوش كابشن. شغّله واسمع.</p></>}
    {it.mp4&&cues.length>0&&<div className="cap-tools">
      <button className={'cap-toggle '+(arOn?'on':'')} onClick={()=>setArOn(!arOn)}>ترجمة عربية</button>
      <button className={'cap-toggle '+(enOn?'on':'')} onClick={()=>setEnOn(!enOn)}>English</button>
      <small>توقيت الترجمة تقديري من الصوت</small>
    </div>}
    {arOn&&play.i===i&&<p className="cap-ar">{cue?cue.ar:'…'}</p>}
    {enOn&&play.i===i&&<p className="cap-en" dir="ltr">{cue?cue.en:'…'}</p>}
    <p className="video-note">{it.note}</p>
    <div className="video-foot"><a href={it.page} target="_blank" rel="noopener noreferrer">صفحة الدرس على VOA</a><small>{VOA_CREDIT}</small></div>
  </div>})}</div>
  <div className="note-box">💡 <span>الترجمة العربية اختيارية: شغّلها من زر «ترجمة عربية» تحت الفيديو. التوقيت تقديري من الصوت، والمصدر الأصلي في صفحة الدرس.</span></div>
  </>;
}

const LEVEL_ICON:Record<string,string>={A0:'🌱',A1:'🌿',A2:'🌳',B1:'⭐',B2:'🏅',C1:'🏆'};
function LevelUpModal({lv,onCert,onClose}:{lv:string,onCert:()=>void,onClose:()=>void}){
  const l=levels.find(x=>x.id===lv)||levels[0];
  const idx=levels.findIndex(x=>x.id===lv);const next=levels[idx+1];
  return <div className="levelup-modal">
    <div className="levelup-icon">{LEVEL_ICON[l.id]||'🏆'}</div>
    <span className="levelup-tag">مستوى مكتمل · {l.id}</span>
    <h2>كمّلت مستوى {l.id} كامل!</h2>
    <p className="levelup-name">{l.name}</p>
    <p className="levelup-can">{l.goal}</p>
    <div className="xp-reward"><Zap/> +١٠٠ نقطة زيادة</div>
    {next?<div className="levelup-next"><span>فتح لك</span><b>{next.id} · {next.name}</b></div>:<div className="levelup-next"><span>وصلت</span><b>آخر مستوى في المسار</b></div>}
    <button className="primary-btn full" onClick={onCert}>شهادتك <Trophy size={16}/></button>
    <button className="text-button" onClick={onClose}>كمّل رحلتك <ArrowLeft size={16}/></button>
  </div>;
}
const LEVEL_EN:Record<string,string>={A0:'Beginner',A1:'Elementary',A2:'Pre-Intermediate',B1:'Intermediate',B2:'Upper-Intermediate',C1:'Advanced'};
function certNo(lv:string,name:string,d:Date){const base=name+'|'+lv+'|'+d.toDateString();let h=2166136261;for(const ch of base){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)>>>0}return 'KLM-'+lv+'-'+d.getFullYear()+'-'+String(h%10000).padStart(4,'0')}
const SIGNATURE_PHOTO:string|null=null; // drop a data URL or /kalimni/signature.png here when his handwritten signature arrives
const signatureSvg=(color:string)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 120"><g fill="none" stroke="${color}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 78C30 30 52 26 62 62c8 30 18 34 30 6 9-21 22-20 28 6"/><path d="M136 66c8-28 30-26 36 2 5 24-18 28-26 10"/><path d="M196 70c10-30 34-26 40 2 4 22-20 28-28 10"/><path d="M262 64c14-30 38-24 40 4"/><path d="M24 96c78 14 200 12 292-6"/></g><text x="170" y="46" text-anchor="middle" font-family="'IBM Plex Sans Arabic',sans-serif" font-style="italic" font-weight="700" font-size="34" fill="${color}" transform="rotate(-5 170 46)">محمد منصور</text></svg>`;
function Certificate({lv,name}:{lv:string,name:string}){
  const l=levels.find(x=>x.id===lv)||levels[0];
  const d=new Date();const months=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  const enMonths=['January','February','March','April','May','June','July','August','September','October','November','December'];
  const ar=(n:number)=>String(n).replace(/[0-9]/g,c=>'٠١٢٣٤٥٦٧٨٩'[+c]);
  const dateStr=ar(d.getDate())+' '+months[d.getMonth()]+' '+ar(d.getFullYear());
  const enDate=d.getDate()+' '+enMonths[d.getMonth()]+' '+d.getFullYear();
  const no=certNo(l.id,name,d);
  const en=LEVEL_EN[l.id]||'';
  const save=async()=>{
    try{await (document as any).fonts?.ready}catch{}
    const c=document.createElement('canvas');c.width=1080;c.height=1400;const g=c.getContext('2d');if(!g)return;
    g.fillStyle='#f7f8fc';g.fillRect(0,0,1080,1400);
    g.fillStyle='#ffffff';g.fillRect(28,28,1024,1344);
    g.strokeStyle='#5145d8';g.lineWidth=6;g.strokeRect(56,56,968,1288);
    g.strokeStyle='#c9c4f5';g.lineWidth=2;g.strokeRect(76,76,928,1248);
    g.fillStyle='#5145d8';[[56,56],[1024,56],[56,1344],[1024,1344]].forEach(([x,y])=>{g.beginPath();g.arc(x,y,9,0,7);g.fill()});
    // header
    g.direction='rtl';g.textAlign='center';
    g.fillStyle='#6459e6';g.font='700 56px "IBM Plex Sans Arabic",sans-serif';g.fillText('كَلِّمْني',540,175);
    g.direction='ltr';
    g.fillStyle='#8b93a8';g.font='400 22px "Inter",sans-serif';g.fillText('E N G L I S H ,   Y O U R   W A Y',540,212);
    g.fillStyle='#182033';g.font='700 38px "Inter",sans-serif';g.fillText('CERTIFICATE OF COMPLETION',540,300);
    g.direction='rtl';
    g.fillStyle='#5145d8';g.font='600 32px "IBM Plex Sans Arabic",sans-serif';g.fillText('شهادة إتمام مستوى',540,350);
    g.fillStyle='#5a6480';g.font='400 26px "IBM Plex Sans Arabic",sans-serif';g.fillText('تشهد منصة كَلِّمْني أن',540,425);
    g.fillStyle='#182033';g.font='700 60px "IBM Plex Sans Arabic",sans-serif';g.fillText(name,540,510);
    g.fillStyle='#5a6480';g.font='400 25px "IBM Plex Sans Arabic",sans-serif';g.fillText('أكمل بنجاح كل دروس المستوى التالي',540,562);
    g.fillStyle='#5145d8';g.font='700 92px "Inter","IBM Plex Sans Arabic",sans-serif';g.fillText(l.id,540,665);
    g.fillStyle='#182033';g.font='600 32px "IBM Plex Sans Arabic",sans-serif';g.fillText(l.name+' · '+en,540,715);
    // full english sentence, one LTR line, name and date included
    g.direction='ltr';g.fillStyle='#5a6480';g.font='400 21px "Inter","IBM Plex Sans Arabic",sans-serif';
    g.fillText('This is to certify that '+name+' has completed all lessons of level '+l.id+' on '+enDate+'.',540,772);
    g.strokeStyle='#e3e6f2';g.lineWidth=2;g.beginPath();g.moveTo(150,820);g.lineTo(930,820);g.stroke();
    // number and date, two separate columns
    g.direction='ltr';g.fillStyle='#182033';g.font='600 24px "Inter",sans-serif';g.fillText(no,300,900);
    g.direction='rtl';g.fillStyle='#8b93a8';g.font='400 19px "IBM Plex Sans Arabic",sans-serif';g.fillText('رقم الشهادة',300,932);
    g.fillStyle='#182033';g.font='600 24px "IBM Plex Sans Arabic",sans-serif';g.fillText(dateStr,780,900);
    g.fillStyle='#8b93a8';g.font='400 19px "IBM Plex Sans Arabic",sans-serif';g.fillText('تاريخ الإصدار',780,932);
    // signature block (left) and seal (right), no overlap
    const sigSrc=SIGNATURE_PHOTO?SIGNATURE_PHOTO:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(signatureSvg('#182033'));
    await new Promise<void>(res=>{const img=new Image();img.onload=()=>{const w=340,h=120,scale=Math.min(330/w,110/h);g.drawImage(img,305-(w*scale)/2,1140-h*scale,w*scale,h*scale);res()};img.onerror=()=>res();img.src=sigSrc});
    g.fillStyle='#8b93a8';g.font='400 19px "IBM Plex Sans Arabic",sans-serif';g.fillText('التوقيع · مؤسس كَلِّمْني',305,1184);
    g.save();g.translate(830,1110);g.rotate(-0.1);
    g.strokeStyle='#5145d8';g.lineWidth=4;g.beginPath();g.arc(0,0,84,0,7);g.stroke();
    g.strokeStyle='#a9a2ee';g.lineWidth=2;g.beginPath();g.arc(0,0,68,0,7);g.stroke();
    g.fillStyle='#5145d8';g.font='700 32px "IBM Plex Sans Arabic",sans-serif';g.textAlign='center';g.fillText('كَلِّمْني',0,-8);
    g.fillStyle='#7b74d9';g.font='400 15px "Inter",sans-serif';g.fillText('CERTIFIED',0,22);
    g.fillStyle='#9aa1b5';g.font='400 13px "Inter",sans-serif';g.fillText(no,0,44);
    g.restore();
    g.textAlign='center';g.fillStyle='#8b93a8';g.font='400 17px "IBM Plex Sans Arabic",sans-serif';
    g.fillText('شهادة صادرة من منصة كَلِّمْني لتعلّم الإنجليزية — لا تمثّل أي جهة أكاديمية معتمدة',540,1250);
    g.direction='ltr';g.fillText('kalimni.github.io',540,1278);
    const a=document.createElement('a');a.download='kalimni-certificate-'+l.id+'.png';a.href=c.toDataURL('image/png');a.click();
  };
  return <div className="cert-wrap">
    <div className="cert-card">
      <div className="cert-inner">
        <div className="cert-brand">كَلِّمْني<small>ENGLISH, YOUR WAY</small></div>
        <div className="cert-en">CERTIFICATE OF COMPLETION</div>
        <div className="cert-title">شهادة إتمام مستوى</div>
        <p className="cert-line">تشهد منصة كَلِّمْني أن</p>
        <div className="cert-name">{name}</div>
        <p className="cert-line">أكمل بنجاح كل دروس المستوى التالي</p>
        <div className="cert-level">{l.id}</div>
        <div className="cert-level-name">{l.name} · {en}</div>
        <div className="cert-meta"><div><b>{no}</b><small>رقم الشهادة</small></div><div><b>{dateStr}</b><small>تاريخ الإصدار</small></div></div>
        <div className="cert-foot">
          <div className="cert-sign"><img className="cert-sign-img" alt="توقيع" src={"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(SIGNATURE_PHOTO?signatureSvg("#182033"):signatureSvg("#182033"))}/><small>التوقيع · مؤسس كَلِّمْني</small></div>
          <div className="cert-seal">كَلِّمْني<small>CERTIFIED</small></div>
        </div>
        <p className="cert-note">شهادة صادرة من منصة كَلِّمْني — لا تمثّل جهة أكاديمية معتمدة</p>
      </div>
    </div>
    <button className="primary-btn full" onClick={save}>حفظ الشهادة كصورة</button>
    <p className="muted cert-hint">تنزل صورة PNG بحجم ١٠٨٠×١٤٠٠ تقدر تحفظها أو تبعتها.</p>
  </div>;
}
