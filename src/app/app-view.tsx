'use client';
import {useEffect,useRef,useState} from 'react';
import {BASE,IS_APP} from './base';
import {isNative,fileSrc,offlineLeft,offlineUsed,offlineFind,readOffline,savePdfOffline,saveVideoOffline,removeOffline,OFFLINE,installLinkHandler,mediaUrl,mediaReady,mediaPrep,notifyUiReady,ensureAudio,refreshOffline,subscribeOffline,nativeLoadProfile,nativeSaveProfile} from './appkit';
import { Home, BookOpen, Headphones, MessageCircle, Library, User, Flame, Zap, ArrowLeft, Play, Check, Volume2, Sun, Moon, Target, Clock, ChevronLeft, Lock, Star, Menu, X, RotateCcw, Mic, Languages, Trophy, FileText, Sparkles } from 'lucide-react';
import {levels,placementQuestions,dialogueScenarios,dialogueAr,listeningItems,LevelId} from './curriculum';
import type {VideoItem} from './videos';
import type {LessonContent} from './lessons';
import {getDailyMissions,claimMission,getDueSrsItems,getSrsMasteredCount,getWordOfDay,recordMissionProgress,addToReviewQueue,rateSrsItem,addMistake as addMistakeRaw,useKalimniStoreVersion,migrateMissionBonusToLegacyXp} from '../lib/kalimni/store';
import {getXp as getStoredXp,readLegacy} from '../lib/kalimni/legacy';
import {lessonIdByTitle} from '../lib/kalimni/content';
import type {ProductionItem} from './production';
import {STREAK_GRACE,nextStreak,shownStreak as shownStreakOf,recordActivity,smartReminderDue,showWebNotification,markSmartShown,askWebPermission,SMART_TEXT} from '../lib/kalimni/engagement';
import {patterns,lessonProduction,lessonContent,words,vocabWords,dataLoaded,loadData} from './data';
import {PdfView} from './pdf-view';
import {CertificateCard,prepareSignature} from '../components/kalimni/CertificateCard';
import {ReviewToday} from '../components/kalimni/ReviewToday';
import {WordOfDay} from '../components/kalimni/WordOfDay';
import {MistakesNotebook} from '../components/kalimni/MistakesNotebook';
import {AiTools} from '../components/kalimni/AiTools';
import {OfflineBanner} from '../components/kalimni/OfflineBanner';
import {announceOffline, guardDownload, isOffline, storedFile} from '../lib/kalimni/offline';
import {emitMascot,getMascotMoment,MOMENT_MS} from '../components/kalimni/mascotBus';
import type {MascotMoment} from '../components/kalimni/mascotBus';
import dynamic from 'next/dynamic';
const Mascot3D=dynamic(()=>import('../components/kalimni/Mascot3D').then(m=>m.Mascot3D),{ssr:false});



// digits shown to the user are always Latin (0-9); use arNum() at every display site
const arNum=(n:number|string)=>String(n).replace(/[٠١٢٣٤٥٦٧٨٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)));
// Lesson content carries {{NAME_EN}} / {{NAME_AR}} / {{SPELL}} tokens so the learner's own
// name shows up in the spelling lesson and the "my name is…" examples.
const LETTER_AR:Record<string,string>={a:'إيه',b:'بي',c:'سي',d:'دي',e:'إي',f:'إف',g:'جي',h:'إتش',i:'آي',j:'جيه',k:'كيه',l:'إل',m:'إم',n:'إن',o:'أو',p:'بي',q:'كيو',r:'آر',s:'إس',t:'تي',u:'يو',v:'في',w:'دبليو',x:'إكس',y:'واي',z:'زد'};
const spellToArabic=(spell:string)=>spell.split('-').map(c=>LETTER_AR[c.toLowerCase()]||c).join('، ');
const fillTokens=(v:any,nameAr:string,nameEn:string,spell:string):any=>{
  if(typeof v==='string')return v.replace(/\{\{SPELL_AR\}\}/g,spellToArabic(spell)).replace(/\{\{SPELL\}\}/g,spell).replace(/\{\{NAME_EN\}\}/g,nameEn).replace(/\{\{NAME_AR\}\}/g,nameAr).replace(/\{\{[^}]*\}\}/g,'').replace(/[ \t]{2,}/g,' ').trim();
  if(Array.isArray(v))return v.map(x=>fillTokens(x,nameAr,nameEn,spell));
  if(v&&typeof v==='object'){const out:any={};for(const k of Object.keys(v))out[k]=fillTokens(v[k],nameAr,nameEn,spell);return out}
  return v;
};
const daysLabel=(n:number)=>n===0?'أيام':n===1?'يوم واحد':n===2?'يومين':n<=10?'أيام':'يوم';
const perm=(n:number,seed:string)=>{let h=2166136261;for(const ch of seed){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)>>>0}const idx=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){h^=h<<13;h^=h>>>17;h^=h<<5;h>>>=0;const j=h%(i+1);const t=idx[i];idx[i]=idx[j];idx[j]=t}return idx};
const audioSlug=(t:string)=>{const b=new TextEncoder().encode(t);let h=2166136261;for(const x of b){h^=x;h=Math.imul(h,16777619)>>>0}return h.toString(16).padStart(8,'0')};
const sayFallback=(text:string)=>{if('speechSynthesis'in window){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=.82;speechSynthesis.speak(u)}};
const mascotTalk=(on:boolean)=>{try{window.dispatchEvent(new CustomEvent('kalimni:talk',{detail:{on}}))}catch{}};
// every screen reports what just happened here; the hero bubble and the 3D
// character both read it, so the mascot never lags behind the app
const mascotMood=(mood:'happy'|'sad'|'celebrate')=>{emitMascot(mood==='sad'?'oops':mood==='celebrate'?'celebrate':'cheer')};
const addMistake=(m:any)=>{mascotMood('sad');return addMistakeRaw(m)};
// the audio unpacks in the background on first launch: while that runs, a missing file is
// not a failure, so retry a few times before falling back to the browser voice
let audioPrepDone=true;
let currentAudio:HTMLAudioElement|null=null;
const stopAudio=()=>{try{if(currentAudio){currentAudio.pause();currentAudio.currentTime=0;currentAudio=null}}catch{};try{if('speechSynthesis'in window)speechSynthesis.cancel()}catch{}};
const playOne=(text:string,attempt=0):HTMLAudioElement|undefined=>{if(attempt===0)stopAudio();const a=new Audio(mediaUrl('audio',audioSlug(text)+'.mp3'));currentAudio=a;mascotTalk(true);const retry=()=>{if(!audioPrepDone&&attempt<8){try{ensureAudio()}catch{};setTimeout(()=>{try{playOne(text,attempt+1)}catch{}},600);return true}return false};a.onended=()=>mascotTalk(false);const noNet=()=>{if(isOffline()){mascotTalk(false);announceOffline('audio');return true}return false};a.onerror=()=>{if(retry())return;if(noNet())return;mascotTalk(false);sayFallback(text)};a.play().catch(()=>{if(retry())return;if(noNet())return;mascotTalk(false);sayFallback(text)});return a};
const speak=(text:string)=>{try{playOne(text)}catch{sayFallback(text)}};
const speakSeq=(lines:string[])=>{stopAudio();let i=0;const next=()=>{if(i>=lines.length){mascotTalk(false);currentAudio=null;return}const a=new Audio(mediaUrl('audio',audioSlug(lines[i])+'.mp3'));currentAudio=a;i++;mascotTalk(true);a.onended=next;a.onerror=()=>{if(!audioPrepDone){setTimeout(next,400);return}next()};a.play().catch(()=>{setTimeout(next,300)})};next()};

const HASH_TAB:Record<string,string>={'':'dashboard','learn':'learn','vocab':'vocabulary','patterns':'patterns','listening':'listening','dialogues':'dialogues','videos':'videos','placement':'placement','achievements':'achievements','tools':'aitools'};
const nav=[['الرئيسية','dashboard',Home],['مسار التعلّم','learn',BookOpen],['المفردات','vocabulary',Library],['الأنماط','patterns',Languages],['الاستماع','listening',Headphones],['المحادثة','dialogues',MessageCircle],['أدوات الذكاء','aitools',Sparkles],['مكتبة الفيديو','videos',Play],['تحديد المستوى','placement',Target],['إنجازاتك','achievements',Trophy]] as const;
const lessons=[{n:'هلا بيك',sub:'التحيات والتعارف',level:'A0',time:'5 د',type:'درس تفاعلي',done:true},{n:'من أنا؟',sub:'الضمائر وفعل be',level:'A0',time:'8 د',type:'قواعد',done:false},{n:'في المقهى',sub:'اطلب قهوتك بالإنجليزي',level:'A1',time:'6 د',type:'موقف واقعي',done:false},{n:'يومي العادي',sub:'المضارع البسيط',level:'A1',time:'10 د',type:'قواعد',done:false}];
const learnerRank=(lv:string|null|undefined):string=>{if(!lv)return 'متعلّم جديد';if(lv==='A0'||lv==='A1')return 'متعلّم مبتدئ';if(lv==='A2'||lv==='B1')return 'متعلّم متوسّط';return 'متعلّم متقدّم'};
export default function App(){useKalimniStoreVersion();const [mascotMoment,setMascotMoment]=useState<MascotMoment|null>(null);const [importGate,setImportGate]=useState(false);const [offlineTick,setOfflineTick]=useState(0);const [mounted,setMounted]=useState(false);// every open and every return to the foreground reports activity: the app keeps the clock natively,
// the site keeps it in localStorage (../lib/kalimni/engagement decides, this only delivers)
const reportActivity=()=>{recordActivity()};
useEffect(()=>{setMounted(true);installLinkHandler();if(isNative())refreshOffline();// site only, and before activity is recorded: the app's own alarm handles this natively. One
// notice per absence; if the browser will not show a notification, the page says it instead.
if(!isNative()&&smartReminderDue()){(async()=>{let ok=false;try{ok=await showWebNotification(SMART_TEXT.title,SMART_TEXT.body)}catch{}markSmartShown();if(!ok)setComeback(true)})()}
reportActivity();const onVis=()=>{if(isNative()&&document.visibilityState==='visible'){refreshOffline();reportActivity()}};
document.addEventListener('visibilitychange',onVis);window.addEventListener('focus',onVis);const un=subscribeOffline(()=>setOfflineTick(t=>t+1));return()=>{document.removeEventListener('visibilitychange',onVis);window.removeEventListener('focus',onVis);un()}},[]);const [prep,setPrep]=useState<{audio:boolean;started:boolean;pct:number}|null>(null);useEffect(()=>{if(!isNative())return;let alive=true;try{const n:any=(window as any).KalimniNative;n&&n.log&&n.log('boot step: app mounted')}catch{}const first=mediaPrep();audioPrepDone=first.audio;setPrep({audio:first.audio,started:first.started,pct:first.pct});requestAnimationFrame(()=>requestAnimationFrame(()=>{try{notifyUiReady()}catch{}try{const n:any=(window as any).KalimniNative;n&&n.log&&n.log('boot ok')}catch{}// the audio unpacks on its own 2s after the first frame: off the boot path, ready before it is needed
setTimeout(()=>{try{ensureAudio();const n:any=(window as any).KalimniNative;n&&n.log&&n.log('audio unpack scheduled')}catch{}},2000);}));const t=setInterval(()=>{const st=mediaPrep();audioPrepDone=st.audio;if(!alive)return;setPrep({audio:st.audio,started:st.started,pct:st.pct});if(st.audio)clearInterval(t)},500);return()=>{alive=false;clearInterval(t)}},[]);const [tab,setTab]=useState('dashboard'),[xp,setXp]=useState(0),[streak,setStreak]=useState(0),[done,setDone]=useState<string[]>([]),[modal,setModal]=useState(''),[dark,setDark]=useState(false),[wordIndex,setWordIndex]=useState(0),[vocabLevel,setVocabLevel]=useState(''),[certName,setCertName]=useState(''),[openLevels,setOpenLevels]=useState<string[]>([]),[sitDone,setSitDone]=useState<string[]>([]),[sitXp,setSitXp]=useState<string[]>([]),[hw,setHw]=useState<Record<string,{score:number;passed:boolean;attempts:number;remPassed?:boolean;remAttempts?:number}>>({}),[lastLesson,setLastLesson]=useState(''),[flipped,setFlipped]=useState(false),[quiz,setQuiz]=useState(0),[quizAnswer,setQuizAnswer]=useState(''),[name,setName]=useState('صديقي'),[onboard,setOnboard]=useState(false),[mobileOpen,setMobileOpen]=useState(false),[level,setLevel]=useState<LevelId|null>(null),[placementAt,setPlacementAt]=useState(0),[placementScore,setPlacementScore]=useState(0),[placementFinished,setPlacementFinished]=useState(false),[placementAnswer,setPlacementAnswer]=useState<number|null>(null),[placementLocked,setPlacementLocked]=useState(false),[selectedLevel,setSelectedLevel]=useState<LevelId>('A0'),[reviewDue,setReviewDue]=useState<Record<string,number>>({}),[dailyMin,setDailyMin]=useState(0),[lastDay,setLastDay]=useState(''),[today,setToday]=useState(''),[toast,setToast]=useState(''),[awarded,setAwarded]=useState(true),[placementList,setPlacementList]=useState<number[]>(placementQuestions.map((_,i)=>i)),[placementPer,setPlacementPer]=useState<number[]>([0,0,0,0,0,0]),[placementIndex,setPlacementIndex]=useState(0),[goalMin,setGoalMin]=useState(20),[goalAlt,setGoalAlt]=useState(0),[goalAltDay,setGoalAltDay]=useState(''),[weekLog,setWeekLog]=useState<Record<string,{l:number;w:number;m:number}>>({}),[nameGate,setNameGate]=useState(false),[gateName,setGateName]=useState(''),[levelDone,setLevelDone]=useState<string[]>([]),[learned,setLearned]=useState<string[]>([]),[listenDone,setListenDone]=useState<string[]>([]),[dailyDay,setDailyDay]=useState(''),[dataTick,setDataTick]=useState(0),[reminderOn,setReminderOn]=useState(false),[reminderTime,setReminderTime]=useState(''),[comeback,setComeback]=useState(false),[gateStep,setGateStep]=useState(0);
const [pdfOpen,setPdfOpen]=useState<{url:string;title:string}|null>(null);
const [heroArtFailed,setHeroArtFailed]=useState(false);
const modalRef=useRef<HTMLDivElement|null>(null);
const lastFocus=useRef<HTMLElement|null>(null);
const dialogLabel=modal.startsWith('lesson:')?'درس: '+modal.slice(7):modal.startsWith('dialogue:')?'حوار: '+modal.slice(9):modal.startsWith('homework:')?'واجب: '+modal.slice(9):modal.startsWith('cert:')?'شهادة '+modal.slice(5):modal.startsWith('levelup:')?'مستوى جديد':modal.startsWith('openlevel:')?'فتح المستوى':modal==='profile'?'حسابي':modal==='stats'?'تقدّمك':modal==='mistakes'?'دفتر الأخطاء':modal==='offline'?'المحمّل أوفلاين':modal==='review'?'مراجعة اليوم':modal==='wordquiz'?'اختبر نفسك':modal==='goal'?'هدفك اليومي':modal==='done'?'تم':'نافذة';
// the modal keeps the keyboard inside it, Escape closes it, and focus goes back where it was
useEffect(()=>{
  if(!modal){const el=lastFocus.current;if(el){lastFocus.current=null;try{el.focus()}catch{}}return}
  lastFocus.current=(document.activeElement as HTMLElement)||null;
  const t=setTimeout(()=>{try{modalRef.current&&modalRef.current.focus()}catch{}},60);
  const onKey=(e:KeyboardEvent)=>{
    if(e.key==='Escape'){setModal('');return}
    if(e.key!=='Tab'||!modalRef.current)return;
    const nodes=modalRef.current.querySelectorAll<HTMLElement>('button:not([disabled]),[href],input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])');
    const list=[...nodes].filter(el=>el.offsetParent!==null);
    if(!list.length)return;
    const first=list[0],last=list[list.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  };
  document.addEventListener('keydown',onKey);
  return()=>{clearTimeout(t);document.removeEventListener('keydown',onKey)};
},[modal]);
// in the app a PDF never navigates: every PDF link opens the bundled viewer in an overlay
useEffect(()=>{
  if(!IS_APP)return;
  const onClick=(ev:MouseEvent)=>{
    const a=(ev.target as HTMLElement|null)?.closest?.('a') as HTMLAnchorElement|null;
    if(!a)return;
    const href=a.getAttribute('href')||'';
    if(!/\/pdf(viewer)?\//.test(href))return;
    ev.preventDefault();ev.stopPropagation();
    try{
      const u=new URL(href,location.href);
      const f=u.searchParams.get('f')||u.pathname;
      setPdfOpen({url:f,title:u.searchParams.get('t')||(a.textContent||'').trim()||'الدرس'});
    }catch{}
  };
  document.addEventListener('click',onClick,true);
  return()=>document.removeEventListener('click',onClick,true);
},[]);
// each section has its own address, so a link can be shared and the back button works
useEffect(()=>{
  const fromHash=()=>{const h=location.hash.replace(/^#\/?/,'');setTab(HASH_TAB[h]||'dashboard')};
  fromHash();
  window.addEventListener('hashchange',fromHash);
  window.addEventListener('popstate',fromHash);
  return()=>{window.removeEventListener('hashchange',fromHash);window.removeEventListener('popstate',fromHash)};
},[]);
useEffect(()=>{
  const id=Object.keys(HASH_TAB).find(k=>HASH_TAB[k]===tab)||'';
  const want='#/'+id;
  if(location.hash!==want){try{history.pushState(null,'',want)}catch{}}
},[tab]);
const [certSign,setCertSign]=useState('');
useEffect(()=>{try{setCertSign(localStorage.getItem('kalimni:signature')||'')}catch{}},[]);
const saveCertSign=(v:string)=>{setCertSign(v);try{if(v)localStorage.setItem('kalimni:signature',v);else localStorage.removeItem('kalimni:signature')}catch{}};
const onSignFile=async(e:any)=>{const f=e&&e.target&&e.target.files&&e.target.files[0];if(!f)return;try{const url=await prepareSignature(f);saveCertSign(url);setToast('حفظنا توقيعك على الشهادة.')}catch{setToast('ما قدرناش نقرو الصورة.')}};
const hydrated=useRef(false);
useEffect(()=>{try{const n:any=(window as any).KalimniNative;if(n&&n.log){let keys=0,kb=0;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i)||'';keys++;kb+=(k.length+(localStorage.getItem(k)||'').length)/1024}n.log('storage ls keys='+keys+' totalKB='+Math.round(kb))}}catch(e){}
// an update can empty the WebView store: bring the mirror back before anything reads it
try{if(IS_APP&&!localStorage.getItem('kalimni')){const bak=nativeLoadProfile();if(bak&&bak.length>2){let restored=0;try{const j=JSON.parse(bak);if(j&&j.keys&&typeof j.keys==='object'){for(const k of Object.keys(j.keys)){try{localStorage.setItem(k,String(j.keys[k]))}catch{}restored++}}else{localStorage.setItem('kalimni',bak);restored=1}}catch(e){localStorage.setItem('kalimni',bak);restored=1}try{const n:any=(window as any).KalimniNative;n&&n.log&&n.log('profile restored from backup: '+restored+' keys, '+bak.length+' bytes')}catch{}}}}catch(e){}
try{const d=JSON.parse(localStorage.getItem('kalimni')||'{}');if(d.xp)setXp(d.xp);if(d.done)setDone(d.done);if(d.name)setName(d.name);if(d.streak)setStreak(d.streak);if(d.level)setLevel(d.level);if(d.dailyDay!==undefined&&d.dailyDay!==dayKey(0)){setDailyMin(0)}else if(typeof d.dailyMin==='number')setDailyMin(d.dailyMin);if(d.dailyDay)setDailyDay(d.dailyDay);if(typeof d.goalMin==='number')setGoalMin(d.goalMin);if(d.weekLog)setWeekLog(d.weekLog);if(IS_APP&&!localStorage.getItem('kalimni'))setImportGate(true);if(!d.name||d.name==='صديقي')setNameGate(true);if(typeof d.goalAlt==='number')setGoalAlt(d.goalAlt);if(d.goalAltDay)setGoalAltDay(d.goalAltDay);if(d.levelDone)setLevelDone(d.levelDone);if(d.learned)setLearned(d.learned);if(d.listenDone)setListenDone(d.listenDone);if(d.reviewDue)setReviewDue(d.reviewDue);if(d.openLevels)setOpenLevels(d.openLevels);if(d.certName)setCertName(d.certName);if(d.sitDone)setSitDone(d.sitDone);if(d.sitXp)setSitXp(d.sitXp);if(d.hw)setHw(d.hw);if(typeof d.dark==='boolean')setDark(d.dark);if(d.lastDay)setLastDay(d.lastDay)}catch{}hydrated.current=true;try{const moved=migrateMissionBonusToLegacyXp();if(moved>0)setXp(getStoredXp())}catch{};},[]);
useEffect(()=>{let alive=true;loadData().then(()=>{if(alive)setDataTick(t=>t+1)}).catch(()=>{});return()=>{alive=false}},[]);
useEffect(()=>{try{const n:any=(window as any).KalimniNative;if(n&&typeof n.setDark==='function')n.setDark(!!dark)}catch{}},[dark]);
// No default hour: a daily reminder only exists once the learner picks a time. Calling this with
// an empty time switches it off instead of quietly arming 20:00.
const applyReminder=(on:boolean,time:string)=>{const wanted=on&&/^\d{1,2}:\d{2}$/.test(time);setReminderOn(wanted);setReminderTime(time);const parts=time.split(':');const h=Number(parts[0])||0,m=Number(parts[1])||0;try{localStorage.setItem('kalimni:reminder',JSON.stringify({on,h,m}))}catch{}try{const n:any=(window as any).KalimniNative;if(n&&typeof n.setReminder==='function')n.setReminder(h,m,wanted)}catch{}};
useEffect(()=>{try{const r=JSON.parse(localStorage.getItem('kalimni:reminder')||'{}');const h=typeof r.h==='number'?r.h:null,m=typeof r.m==='number'?r.m:0;setReminderTime(h===null?'':String(h).padStart(2,'0')+':'+String(m).padStart(2,'0'));setReminderOn(!!r.on&&h!==null);const n:any=(window as any).KalimniNative;if(r.on&&h!==null&&n&&typeof n.setReminder==='function')n.setReminder(h,m,true)}catch{}},[]);
useEffect(()=>{if(!hydrated.current)return;const json=JSON.stringify({xp,done,name,streak,level,reviewDue,dailyMin,lastDay,goalMin,levelDone,learned,listenDone,dailyDay,hw,dark,openLevels,certName,goalAlt,goalAltDay,weekLog,sitDone,sitXp});localStorage.setItem('kalimni',json);if(IS_APP){const dump:Record<string,string>={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.indexOf('kalimni')===0)dump[k]=localStorage.getItem(k)||''}nativeSaveProfile(JSON.stringify({v:2,keys:dump}))}},[xp,done,name,streak,level,reviewDue,dailyMin,lastDay,goalMin,levelDone,learned,listenDone,dailyDay,hw,dark,openLevels,certName,goalAlt,goalAltDay,weekLog,sitDone,sitXp]);
useEffect(()=>{if(tab!=='learn')return;const id=level?'lvl-'+level:'';if(!id)return;const t=setTimeout(()=>{try{document.getElementById(id)?.scrollIntoView({block:'start'})}catch{}},120);return()=>clearTimeout(t)},[tab,level]);
useEffect(()=>{const d=new Date();const days=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];const months=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];setToday(days[d.getDay()]+'، '+arNum(d.getDate())+' '+months[d.getMonth()]+' '+arNum(d.getFullYear()))},[]);
useEffect(()=>{if(dailyMin<goalMin)return;const t=dayKey(0);if(goalAltDay===t)return;setGoalAlt(a=>a?0:1);setGoalAltDay(t)},[dailyMin,goalMin,goalAltDay]);
useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),5000);return()=>clearTimeout(t)},[toast]);
// the hero bubble follows the last mascot moment from any screen, then falls back
useEffect(()=>{
  let clearT:any=0;
  const onMoment=(e:any)=>{const d=e&&e.detail;if(!d)return;setMascotMoment(d);if(clearT)clearTimeout(clearT);clearT=setTimeout(()=>setMascotMoment(null),MOMENT_MS)};
  window.addEventListener('kalimni:mascot',onMoment as any);
  setMascotMoment(getMascotMoment());
  return()=>{window.removeEventListener('kalimni:mascot',onMoment as any);if(clearT)clearTimeout(clearT)};
},[]);
// a small hop when any real button is pressed (throttled, never on the mascot itself)
useEffect(()=>{
  let last=0;
  const onClick=(e:MouseEvent)=>{
    const t=e.target as HTMLElement|null;if(!t)return;
    const b=t.closest('button');if(!b||b.id==='kalimni-mascot-stage')return;
    const now=Date.now();if(now-last<900)return;last=now;
    emitMascot('press');
  };
  document.addEventListener('click',onClick,true);
  return()=>document.removeEventListener('click',onClick,true);
},[]);
// finishing the daily goal is celebrated once per day, from whatever screen did it
useEffect(()=>{
  if(dailyMin<goalMin)return;
  const t=dayKey(0);
  try{if(localStorage.getItem('kalimni:mascotGoalDay')===t)return;localStorage.setItem('kalimni:mascotGoalDay',t)}catch{}
  emitMascot('celebrate');
},[dailyMin,goalMin]);
const dayKey=(off=0)=>{const d=new Date();d.setDate(d.getDate()-off);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const goMission=(t:string)=>{
  if(t==='complete-lesson'){setModal('lesson:'+nextUp.title);return}
  if(t==='review-words'){setModal('review');return}
  if(t==='learn-words'){setTab('vocabulary');return}
  if(t==='listening-exercises'){setTab('listening');return}
  if(t==='correct-answers'){setTab('learn');return}
  setTab('dialogues');
};
const exportProgress=()=>{
  const dump:Record<string,string>={};
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k)continue;if(k.indexOf('kalimni')===0)dump[k]=localStorage.getItem(k)||''}
  const payload={app:'kalimni',version:1,exportedAt:new Date().toISOString(),data:dump};
  const json=JSON.stringify(payload,null,2);
  const fname='kalimni-progress-'+dayKey(0)+'.json';
  const bridge=(window as any).KalimniNative;
  if(bridge&&typeof bridge.saveFile==='function'){
    let ok=false;
    try{ok=bridge.saveFile(fname,json,'application/json',false)===true}catch(e){ok=false}
    setToast(ok?'حفظنا ملف تقدمك في مجلد التنزيلات.':'ما قدرناش نحفظوا الملف في التنزيلات — جرّب من متصفح عادي.');
    return;
  }
  const inWebView=/; wv\)/.test(navigator.userAgent)&&!/Chrome\/\d+\.\d+\.\d+\.\d+ Mobile/.test(navigator.userAgent);
  if(inWebView){setToast('التصدير ما يشتغلش داخل التطبيق — افتح الموقع في المتصفح وصدّر من هناك');return}
  try{
    const blob=new Blob([json],{type:'application/json'});
    const url=URL.createObjectURL(blob);const a=document.createElement('a');
    a.href=url;a.download=fname;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),5000);setToast('حمّلنا ملف تقدمك — احتفظ بيه.');
  }catch{setToast('ما قدرناش نحملوا الملف — جرّب من متصفح عادي.')}
};
const importProgress=async(e:any)=>{
  const f=e&&e.target&&e.target.files?e.target.files[0]:null;if(!f)return;
  try{
    const j=JSON.parse(await f.text());const data=j&&j.data?j.data:null;
    if(!data||typeof data!=='object')throw new Error('bad');
    let n=0;Object.keys(data).forEach(k=>{if(k==='kalimni'||k.indexOf('kalimni:')===0){localStorage.setItem(k,String(data[k]));n++}});
    if(!n)throw new Error('empty');
    setToast('تم استيراد تقدمك ('+arNum(n)+' ملف) — نعيد التحميل');
    setTimeout(()=>location.reload(),1000);
  }catch{setToast('الملف هدا مش صالح — لازم يكون ملف صدّرته من كَلِّمْني.')}
};
// Streak rules live in ../lib/kalimni/engagement so the site and the app cannot drift.
const markActive=()=>{reportActivity();const t=dayKey();if(lastDay===t)return;const r=nextStreak(lastDay,streak);setStreak(r.streak);setLastDay(t);if(r.continued&&streak>0)setToast('كمّلت سلسلتك: '+arNum(r.streak)+' '+daysLabel(r.streak)+' متتالية 🔥')};
const levelStatus=(lid:string)=>{const lv=levels.find(l=>l.id===lid);if(!lv)return null;const titles=lv.lessons.map(x=>x.title);const lessonsDone=titles.filter(t=>done.includes(t)).length;const allLessons=lessonsDone===titles.length;const hwPassed=titles.filter(t=>hw&&hw[t]&&hw[t].passed).length;const allHomework=titles.every(t=>hw&&hw[t]&&hw[t].passed);return {lv,titles,lessonsDone,total:titles.length,allLessons,hwPassed,allHomework,eligible:allLessons&&allHomework};};
const finish=(id:string)=>{const isNew=!done.includes(id);if(isNew)mascotMood('happy');const newDone=isNew?[...done,id]:done;if(isNew){setDone(newDone);setDailyMin(Math.min(goalMin,dailyMin+8));setDailyDay(dayKey(0))}setAwarded(isNew);setLastLesson(id);markActive();const lv=levels.find(l=>l.lessons.some(x=>x.title===id));const lvTitles=lv?lv.lessons.map(x=>x.title):[];const lvLessonsAll=!!lv&&lvTitles.every(x=>newDone.includes(x));const lvHwAll=!!lv&&lvTitles.every(x=>hw&&hw[x]&&hw[x].passed);const lvFinished=!!lv&&isNew&&lvLessonsAll&&lvHwAll&&!levelDone.includes(lv.id);if(isNew){setXp(xp+25);recordMissionProgress('complete-lesson');bumpWeek('l',1);bumpWeek('m',8)}if(lvFinished){setLevelDone([...levelDone,lv.id]);setXp(xp+25+100);setModal('cert:'+lv.id+':fresh')}else{if(lv&&lvLessonsAll&&!lvHwAll&&!levelDone.includes(lv.id)){setToast('باقي واجبات المستوى عشان تنفتح الشهادة')}setModal('done')}};
const flat=levels.flatMap(lv=>lv.lessons.map(l=>({...l,lv:lv.id})));
const nextUp=flat.find(l=>!done.includes(l.title))||flat[flat.length-1];
const shownStreak=shownStreakOf(lastDay,streak);
const shuffleIdx=()=>placementQuestions.map((_,i)=>i).sort((a,b)=>placementQuestions[a].level-placementQuestions[b].level);
const startPlacement=()=>{setPlacementList(shuffleIdx());setPlacementAt(0);setPlacementScore(0);setPlacementPer([0,0,0,0,0,0]);setPlacementAnswer(null);setPlacementFinished(false)};
const curQ=placementQuestions[placementList[placementAt]]||placementQuestions[0];const placementTotal=levels.map((_,i)=>placementQuestions.filter(q=>Math.min(q.level,levels.length-1)===i).length);
const answerPlacement=()=>{if(placementAnswer===null)return;const ok=placementAnswer===curQ.correct;if(!ok)addMistake({source:'placement-test',lessonId:'placement-'+placementAt,lessonTitle:'تحديد المستوى',question:curQ.q,userAnswer:curQ.opts[placementAnswer]||'',correctAnswer:curQ.opts[curQ.correct]||'',explanation:curQ.skill||''});const per=[...placementPer];const ql=Math.min(curQ.level,levels.length-1);if(ok)per[ql]=per[ql]+1;setPlacementPer(per);setPlacementScore(placementScore+(ok?1:0));setPlacementAnswer(null);setPlacementLocked(false);if(placementAt===placementQuestions.length-1){let idx=0;for(let i=0;i<levels.length;i++){if(per[i]>=2)idx=Math.min(i+1,levels.length-1);else break}idx=Math.min(levels.length-1,idx);setPlacementIndex(idx);setSelectedLevel(levels[idx].id);setLevel(levels[idx].id);setPlacementFinished(true)}else setPlacementAt(placementAt+1)};
const shownXp=xp;const offlinePdfIds=readOffline().items.filter(i=>i.kind==='pdf').map(i=>i.id);
const vocabList=vocabLevel?words.filter(w=>w.level===vocabLevel):words;const current=vocabList[wordIndex%vocabList.length]||words[0];const scheduleItem=(kind:'w'|'p',en:string,back:string,quality:number)=>{const rating=quality<2?'hard':quality===2?'good':'easy';const item={kind:(kind==='w'?'word':'pattern') as 'word'|'pattern',id:en,front:en,back};addToReviewQueue(item);rateSrsItem(item,rating);recordMissionProgress('review-words');if(quality>=2){setXp(xp+2);markActive();if(kind==='w'&&!learned.includes(en)){setLearned([...learned,en]);recordMissionProgress('learn-words');bumpWeek('w',1)}}};
const scheduleReview=(quality:number)=>{scheduleItem('w',current.en,current.ar,quality);setFlipped(false);setWordIndex((wordIndex+1)%vocabList.length)};
const bumpWeek=(field:'l'|'w'|'m',amount:number)=>{const k=dayKey(0);setWeekLog(prev=>{const cur=prev[k]||{l:0,w:0,m:0};return {...prev,[k]:{...cur,[field]:(cur[field]||0)+amount}}})};
const weekTotals=(()=>{let l=0,w=0,m=0;for(let i=0;i<7;i++){const v=weekLog[dayKey(i)];if(v){l+=v.l||0;w+=v.w||0;m+=v.m||0}}return {l,w,m}})();
const srsMastered=getSrsMasteredCount();
const nextProgress=(()=>{const lv=levels.find(l=>l.lessons.some(x=>x.title===nextUp.title));if(!lv)return 0;const idx=lv.lessons.findIndex(x=>x.title===nextUp.title);const doneCount=lv.lessons.slice(0,Math.max(0,idx)).filter(x=>done.includes(x.title)).length;return idx<=0?0:Math.round(doneCount/idx*100)})();
const dueLabel=(n:number)=>n===0?'مافيش حاجات مستحقة للمراجعة.':n===1?'عنصر واحد مستحق':n===2?'عنصرين مستحقين':n<=10?arNum(n)+' عناصر مستحقة':arNum(n)+' عنصر مستحق';
const countLabel=(n:number,one:string,two:string,few:string,many:string)=>n===0?many:n===1?one:n===2?two:n<=10?arNum(n)+' '+few:arNum(n)+' '+many;
const missions=mounted?getDailyMissions():[];
const missionsDone=missions.filter(m=>m.completed).length;
const dueSrs=mounted?getDueSrsItems():[];
const dueCount=dueSrs.length;
const wod=mounted?getWordOfDay(vocabWords):null;
const heroLines=['يلا ناخدوا 10 دقايق إنجليزي ونبدوا بالدرس اللي وقفت فيه.','هلا بيك! نكمّلوا من وين وقفنا؟','يوم جديد، خطوة جديدة — نبدوا؟'];
const heroLine=mounted?heroLines[new Date().getDate()%heroLines.length]:heroLines[0];
const nameEn=(certName.trim()||translit(name)||name);
const spell=((nameEn.replace(/[^A-Za-z]/g,'').toUpperCase().split('').join('-'))||'A-L-I');
const fillContent=(v:any)=>fillTokens(v,name,nameEn,spell);
const badges=[
  {id:'first',title:'أول درس',icon:'🌱',earned:done.length>=1},
  {id:'streak7',title:'أسبوع قوي',icon:'🔥',earned:streak>=7},
  {id:'words100',title:'جامع الكلمات',icon:'📚',earned:learned.length>=100},
  {id:'listen10',title:'أذن ذهبية',icon:'🎧',earned:listenDone.length>=10},
  {id:'level1',title:'مستوى كامل',icon:'🏅',earned:levelDone.length>=1},
  {id:'xp1000',title:'1000 نقطة',icon:'⚡',earned:xp>=1000},
];
const missionIcon=(t:string)=>t==='complete-lesson'?'📘':t==='review-words'?'🔁':t==='learn-words'?'📚':t==='listening-exercises'?'🎧':t==='correct-answers'?'✅':'🗣️';
const reviewItems=(()=>{const now=Date.now();const out:{kind:'w'|'p';en:string;ar:string;use?:string}[]=[];for(const k of Object.keys(reviewDue)){const t=reviewDue[k];if(typeof t!=='number'||t>now)continue;const cut=k.indexOf('|');const kind=(cut>0?k.slice(0,cut):'w') as 'w'|'p';const en=cut>0?k.slice(cut+1):k;if(kind==='w'){const w=words.find(x=>x.en===en);if(w)out.push({kind:'w',en,ar:w.ar})}else{const pa=patterns.find(x=>x.en===en);if(pa)out.push({kind:'p',en,ar:pa.ar,use:pa.use})}}return out.sort((a,b)=>reviewDue[a.kind+'|'+a.en]-reviewDue[b.kind+'|'+b.en]).slice(0,20)})();
const content=()=>{if(tab==='placement')return <><Heading title={placementFinished?'نتيجة تحديد المستوى':'اختبار تحديد المستوى'} subtitle={placementFinished?'هدا مستوى بداية مقترح حسب إجاباتك. تقدر تبدأ من مستوى أقل لو تبي تراجع.':''+arNum(placementQuestions.length)+' سؤالاً من السهل للصعب. جاوب على اللي تعرفه باش نحدد بداية مناسبة.'}/>{placementFinished?<div className="placement-result"><div className="result-level">{levels[placementIndex].id}</div><h2>نقترح تبدأ من مستوى {levels[placementIndex].name}</h2><p>إجابات صحيحة: {arNum(placementScore)} من {arNum(placementQuestions.length)}. تفصيل المستويات: {levels.map((lv,i)=>lv.id+' '+arNum(placementPer[i])+'/'+arNum(placementTotal[i])).join(' · ')}</p><p className="muted">بنحددوا مستواك من أعلى مستوى جاوبت فيه على سؤالين من ثلاثة صح، وبعدها نوقفوا.</p><button className="primary-btn" onClick={()=>setTab('learn')}>شوف مسارك <ArrowLeft size={16}/></button><button className="text-button" onClick={startPlacement}>عاود الاختبار</button></div>:<><div className="placement-count">السؤال {arNum(placementAt+1)} من {arNum(placementQuestions.length)}<div className="mini-progress"><i style={{width:`${(placementAt+1)/placementQuestions.length*100}%`}}/></div></div><div className="quiz-card placement-card"><span className="tag">{curQ.skill} · {levels[Math.min(curQ.level,levels.length-1)].id}</span><h2 dir="ltr">{curQ.q}</h2>{(()=>{const ord=perm(curQ.opts.length,'pl|'+placementAt+'|'+curQ.q);return ord.map(real=><button key={real} disabled={placementLocked} className={'answer-option '+(placementLocked?(real===curQ.correct?'correct':(placementAnswer===real?'wrong':'')):(placementAnswer===real?'picked':''))} onClick={()=>{if(!placementLocked)setPlacementAnswer(real)}} dir="auto">{curQ.opts[real]}</button>)})()}<button className="primary-btn full" disabled={placementAnswer===null} onClick={()=>{if(!placementLocked){setPlacementLocked(true);return}answerPlacement()}}>{placementLocked?'التالي':'تأكيد الإجابة'} <ArrowLeft size={16}/></button></div></>}</>;
if(tab==='learn')return <><Heading title="مسار التعلّم" subtitle="عندك ستة مستويات واضحة. كل درس يفتح بعد ما تكمّل اللي قبله."/><div className="path-intro"><b>بدايتك المقترحة: {level??'مستواك ما تحددش توا.'}</b><button className="text-button" onClick={()=>setTab('placement')}>تقدر تغيّر مستواك عن طريق الاختبار. <ArrowLeft size={14}/></button><button className="text-button" onClick={()=>setTab('videos')}>شوف فيديوهات المستوى <ArrowLeft size={14}/></button></div>{levels.map((lv,li)=>{const startIndex=level?levels.findIndex(x=>x.id===level):0,review=li<startIndex,eligible=li>=startIndex,hwOK=(t:string)=>!!(hw[t]&&(hw[t].passed||hw[t].remPassed)),priorCompleted=levels.slice(startIndex,li).every(prev=>prev.lessons.every(x=>done.includes(x.title)&&hwOK(x.title))),levelLessons=lv.lessons,freeLevel=openLevels.includes(lv.id),completed=levelLessons.filter(x=>done.includes(x.title)).length,allDone=completed===levelLessons.length,levelComplete=allDone&&levelLessons.every(x=>hwOK(x.title));return <div className='catalog-level' key={lv.id} id={'lvl-'+lv.id}><div className="catalog-head"><span className="level-dot">{lv.id}</span><div><b>{lv.name}</b><p>{lv.goal}</p></div><span className="progress-label">{Math.round(completed/levelLessons.length*100)}%</span>{li===startIndex?<span className="level-done-chip mine">مستواك الحالي</span>:null}{review?<span className="level-done-chip review">مراجعة — تعرفه</span>:null}{levelComplete?<span className="level-done-chip">مكتمل ✓</span>:allDone?<span className="level-done-chip pending">كملت الدروس، باقي الواجب.</span>:null}{!freeLevel&&<button className="level-open-btn" onClick={()=>setModal('openlevel:'+lv.id)}>شوف كل الدروس</button>}</div><div className="level-lessons">{levelLessons.map((l,idx)=>{const prevL=levelLessons[idx-1],prevHw=prevL?hw[prevL.title]:undefined,prevOK=idx===0||(done.includes(prevL?.title)&&(!!prevHw?.passed||!!prevHw?.remPassed));const unlocked=freeLevel||review||(priorCompleted&&prevOK);return <div className="lesson-row-wrap" key={l.title}><button className={'lesson-row '+(done.includes(l.title)?'completed':'')+(unlocked?'':' locked-row')} key={l.title} aria-disabled={!unlocked} onClick={()=>{if(!unlocked){setToast('المستوى هذا مسكّر توه — كمّل دروس المستوى اللي قبله وحدة وحدة وينفتح');return}setModal('lesson:'+l.title)}}><span className="lesson-index">{done.includes(l.title)?<Check size={16}/>:String(idx+1).padStart(2,'0')}</span><span className="lesson-info"><b>{l.title}</b><small>{l.topic}</small></span><span className="lesson-meta">{l.minutes} د</span>{!unlocked?<Lock size={15} className="lock"/>:<ChevronLeft size={16}/>}</button>{unlocked&&<a className={'hw-btn pdf-btn'+(offlinePdfIds.includes('pdf:'+(lessonIdByTitle[l.title]||''))?' saved':'')} title="درس PDF" href={IS_APP?(IS_APP?BASE+'/pdfviewer/index.html?f=':BASE+'/pdfviewer/?f=')+encodeURIComponent(mediaUrl('pdf',(lessonIdByTitle[l.title]||'')+'.pdf'))+'&t='+encodeURIComponent(l.title):BASE+'/pdf/'+(lessonIdByTitle[l.title]||'')+'.pdf'} {...(IS_APP?{}:{download:true})} onClick={e=>{e.stopPropagation();guardDownload(e,IS_APP?(IS_APP?BASE+'/pdfviewer/index.html?f=':BASE+'/pdfviewer/?f=')+encodeURIComponent(mediaUrl('pdf',(lessonIdByTitle[l.title]||'')+'.pdf'))+'&t='+encodeURIComponent(l.title):BASE+'/pdf/'+(lessonIdByTitle[l.title]||'')+'.pdf')}}>{offlinePdfIds.includes('pdf:'+(lessonIdByTitle[l.title]||''))?<Check size={14}/>:<FileText size={14}/>}<span>PDF</span></a>}{unlocked&&<button className={'hw-btn '+((hw[l.title]?.passed||hw[l.title]?.remPassed)?'done':'')} title="واجب الدرس" onClick={e=>{e.stopPropagation();setModal('homework:'+l.title)}}>{hw[l.title]?.passed||hw[l.title]?.remPassed?<Check size={14}/>:<Star size={14}/>}<span>الواجب</span></button>}</div>})}</div>{li<levels.length-1&&<div className="unlock-note"><Lock size={15}/><span>{freeLevel?'كل دروس المستوى مفتوحة للتجربة':!eligible?'مراجعة اختيارية — مهارات هذا المستوى سبق اختبارها':levelComplete?'المستوى مكتمل — تقدر تراجع أي درس':allDone?'باقي واجبات الدروس — النجاح في واجب كل درس يفتح المستوى الجاي':priorCompleted?'كمّل الدروس واختبر مستواك باش ينفتح المستوى الجاي':'كمّل دروس المستوى اللي قبله وحدة وحدة وينفتح'}</span></div>}</div>})}</>;
if(tab==='patterns')return <PatternsSection speak={speak} level={level} onSeen={(en:string,q:number)=>{scheduleItem('p',en,patterns.find(x=>x.en===en)?.ar||'',q);if(q>=2){if(!learned.includes('p:'+en))setLearned([...learned,'p:'+en]);setXp(xp+3);markActive()}}}/>;
if(tab==='vocabulary'){if(!dataLoaded)return <><Heading title="مفرداتك" subtitle="كلمات مفيدة تستعملها في حياتك كل يوم."/><Skeleton rows={2} label="قاعدين نحملوا المفردات…"/></>;return <><Heading title="مفرداتك" subtitle="كلمات مفيدة تستعملها في حياتك كل يوم."/><div className="vocab-controls"><div className={"chip "+(vocabLevel===""?"active":"")} {...kbAct(()=>{setVocabLevel("");setWordIndex(0);setFlipped(false)})}>الكل <b>{arNum(words.length)}</b></div>{levels.map(l=>l.id).filter(lv=>words.some(w=>w.level===lv)).map(lv=><div key={lv} className={"chip "+(vocabLevel===lv?"active":"")} {...kbAct(()=>{setVocabLevel(lv);setWordIndex(0);setFlipped(false)})}>{lv} <b>{arNum(words.filter(w=>w.level===lv).length)}</b></div>)}</div><div className="flashcard" {...kbAct(()=>setFlipped(!flipped))}><div className="card-top"><span>{current.category}</span><span dir="ltr">{arNum(wordIndex+1)} / {arNum(vocabList.length)}</span></div><div className="word-main" dir="ltr">{flipped?current.ar:current.en}</div>{flipped&&<><p className="meaning-example" dir="ltr">{current.example}</p><p className="arabic-example">{current.exAr}</p></>}<div className="card-hint">{flipped?'اضغط باش تشوف الكلمة':'اضغط للكشف عن المعنى'}</div><button className="audio-btn" onClick={e=>{e.stopPropagation();speak(current.en)}}><Volume2 size={18}/> اسمع النطق</button></div><div className="review-actions"><button onClick={()=>scheduleReview(1)}>صعبة · بكرة</button><button onClick={()=>scheduleReview(2)}>عرفتها · 3 أيام</button><button onClick={()=>scheduleReview(3)}>سهلة · أسبوع</button></div><div className="note-box">💡 <span>راجع الكلمات من وقت لوقت باش تثبت في ذاكرتك.</span></div></>;}
if(tab==='listening')return <ListeningSection speak={speak} addXP={(id:number)=>{const k=String(id);if(listenDone.includes(k))return;setListenDone([...listenDone,k]);setXp(xp+5);markActive();recordMissionProgress('listening-exercises');bumpWeek('m',2)}}/>;
if(tab==='videos')return <VideosSection/>;
if(tab==='dialogues')return <><Heading title="مواقف من الحياة" subtitle={arNum(dialogueScenarios.length)+" حوارات من مواقف يومية في ليبيا والسفر والدراسة والخدمة، من الصفر للمستوى المتقدم."}/><div className="scenario-grid">{dialogueScenarios.map(([title,lvl,desc],i)=><button className="scenario" key={title} onClick={()=>setModal('dialogue:'+title)}><span className="scenario-icon">{['🔤','📝','🛎️','☎️','💼','🎓','🏅','🎨','🏨','👨‍👩‍👧','🩺','☕','🛍️','🧳','🏠','💬','🙋','🤝','👕','🔑','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬'][i]}</span><span className="tag">{lvl}</span><b>{title}</b><small>{desc}</small><ArrowLeft size={16}/></button>)}</div></>;
if(tab==='aitools')return <AiTools speak={speak} onToast={setToast} onXp={(n:number)=>setXp(xp+n)} level={level} sitDone={sitDone} sitXp={sitXp} onToggleSituation={(id:string)=>{const has=sitDone.includes(id);if(has){setSitDone(sitDone.filter(x=>x!==id));setToast('شلنا العلامة — تقدر ترجع تعلّمه كمخلص وقت ما تحب.');return}setSitDone([...sitDone,id]);if(!sitXp.includes(id)){setSitXp([...sitXp,id]);setXp(xp+15);setToast('تعلّم كمخلص ✓ و15 XP')}else setToast('تعلّم كمخلص ✓')}} onOpenLesson={(t:string)=>{const lv=levels.find(l=>l.lessons.some(x=>x.title===t));if(!lv){setToast('الدرس «'+t+'» مش في النسخة اللي عندك.');return}setModal('lesson:'+t)}}/>;
if(tab==='achievements')return <><Heading title="إنجازاتك" subtitle="كل خطوة صغيرة تستاهل الاحتفال."/><button className="text-button" style={{marginBottom:12}} onClick={()=>setModal('mistakes')}>دفتر الأخطاء ←</button><div className="achievement-stats"><Stat label="مجموع النقاط" value={arNum(xp)+' XP'} icon={<Zap/>}/><Stat label="أيام متتالية" value={arNum(shownStreak)+' '+daysLabel(shownStreak)} icon={<Flame/>}/></div><div className="section-head"><h2>الشارات</h2></div><div className="badges">{[['🌱','أول خطوة','كمّل أول درس',done.length>0],['📚','جامع الكلمات','تعلّم 100 كلمة',learned.length>=100],['🔥','أسبوع قوي','تعلّم لمدة 7 أيام متتالية',streak>=7],['🎧','أذن ذهبية','كمّل 10 تمارين استماع',listenDone.length>=10],['🗣️','متكلّم المواقف','خلّص 10 مواقف من «أدوات الذكاء»',(readLegacy().sitDone||[]).length>=10],['🏁','صيّاد المواقف','خلّص 25 موقف',(readLegacy().sitDone||[]).length>=25]].map(([i,t,d,ok])=><div className={'badge '+(ok?'earned':'')} key={String(t)}><span>{i}</span><b>{t}</b><small>{d}</small></div>)}</div><div className="section-head"><h2>شارات المستويات</h2><span className="muted">{arNum(levelDone.length)} من {arNum(levels.length)}</span></div><div className="level-badges">{levels.map(lv=>{const st=levelStatus(lv.id);const earned=levelDone.includes(lv.id)||!!(st&&st.eligible);const pending=!!(st&&st.allLessons&&!st.eligible&&!earned);return <button key={lv.id} className={'level-badge '+(earned?'earned':'')} onClick={()=>{if(earned)setModal('cert:'+lv.id)}} disabled={!earned}><span>{LEVEL_ICON[lv.id]||'🏅'}</span><b>{lv.id}</b><small>{earned?'شهادة':(pending?'باقي الواجبات':'مازال')}</small></button>})}</div><p className="muted level-badge-note">كل مستوى تكمّله يفتح شارته وشهادته باسمك.</p></>;
return <>
<div className="hx-hero">
  <p className="hx-eyebrow">{today}</p>
  <div className="hx-greet"><h1>أهلاً بيك، {name}!</h1></div>
  <div className="hx-mascot-row">
    {/* the app ships the still frame as plain html: no chunk, no WebGL, nothing to fail */}
    {IS_APP?(heroArtFailed?<span className="hx-stage hx-art-fallback" aria-hidden="true"><b>ك</b><small>كَلِّمْني</small></span>:<span className="hx-stage" aria-hidden="true"><img src={BASE+'/models/bunny-hero.png'} alt="" className="hx-poster" onError={()=>setHeroArtFailed(true)}/></span>):<Mascot3D level={level||''}/>}
    <div className={"hx-bubble"+(mascotMoment?" hx-bubble-live":"")}>{mascotMoment?mascotMoment.line:heroLine}</div>
  </div>
  <div className="hx-goal">
    <div className="hx-goal-top"><span>هدف اليوم</span><b>{arNum(dailyMin)} من {arNum(goalMin)} دقيقة</b></div>
    <div className="hx-bar"><i style={{width:Math.min(100,Math.round((dailyMin/(goalMin||1))*100))+'%'}}/></div>
    <div className="hx-goal-foot">{dailyMin>=goalMin?'كملت هدف اليوم. '+(goalAlt?'مبروك!':'صحّيت!'):'باقي '+arNum(goalMin-dailyMin)+' باقي شوية دقايق وتحقق هدفك.'}</div>
  </div>
</div>
<div className="hx-stats">
  <button className="hx-stat" onClick={()=>setModal('stats')}><i>🔥</i><b>{arNum(shownStreak)}</b><small>أيام متتالية</small></button>
  <button className="hx-stat" onClick={()=>setModal('stats')}><i>⚡</i><b>{arNum(xp)}</b><small>XP</small></button>
  <button className="hx-stat" onClick={()=>setModal('stats')}><i>🏅</i><b>{level||'—'}</b><small>مستواك</small></button>
</div>
<button className="hx-continue" onClick={()=>setModal('lesson:'+nextUp.title)}>
  <div className="txt"><small>{nextProgress>0?'كمّل من وين وقفت':'درس اليوم'}</small><b>{nextUp.title}</b><div className="meta">{nextUp.lv} · {arNum(nextUp.minutes)} دقايق</div>
    {nextProgress>0&&nextProgress<100&&<div className="hx-continue-bar"><i style={{width:nextProgress+'%'}}/></div>}
  </div>
  <span className="play"><Play size={16} fill="currentColor"/></span>
</button>
<div className="hx-card">
  <div className="hx-card-head"><h2>مهام اليوم</h2><span>{arNum(missionsDone)} من {arNum(missions.length)}</span></div>
  <div className="hx-bar hx-bar-soft"><i style={{width:(missions.length?Math.round(missionsDone/missions.length*100):0)+'%'}}/></div>
  {missions.length>0&&missionsDone===missions.length&&<p className="hx-cheer">🎉 كملت مهام اليوم كلهن — كمّل شوية زيادة باش تكسب مكافأة اليوم.</p>}
  {missions.map(m=><div className={'hx-mission'+(m.completed?' is-done':'')} key={m.id}>
    <button className="hx-mission-go" onClick={()=>goMission(m.type)} aria-label={m.title}>
      <div className="hx-mission-ico">{missionIcon(m.type)}</div>
      <div className="hx-mission-txt"><b>{m.title}</b><small>{arNum(m.progress)} من {arNum(m.target)} · {arNum(m.rewardXp)} XP</small></div>
    </button>
    {m.claimed?<span className="hx-done">✓</span>:m.completed?<button className="hx-claim" onClick={()=>{const gained=claimMission(m.id);if(gained>0){setXp(getStoredXp());setToast('خدت '+arNum(m.rewardXp)+' نقطة — كمّل!')}}}>خُذ {arNum(m.rewardXp)} XP</button>:<span className="hx-pending">{arNum(m.progress)}/{arNum(m.target)}</span>}
  </div>)}
  {!missions.length&&<p className="muted" style={{fontSize:12}}>تجهيز مهام اليوم…</p>}
</div>
<div className="hx-duo">
  <div className="hx-card hx-word">
    <small>كلمة اليوم</small>
    {wod?<><b dir="ltr">{wod.english}</b><p>{wod.arabic}</p><em dir="ltr">{wod.example}</em>
      <div className="hx-word-actions"><button onClick={()=>speak(wod.english)} aria-label={'اسمع نطق الكلمة: '+wod.english}>🔊 اسمع</button><button onClick={()=>setModal('wordquiz')}>اختبر نفسك</button></div></>:<p>—</p>}
  </div>
  <button className="hx-card hx-review" onClick={()=>setModal('review')}>
    <b>{arNum(dueCount)}</b><span>{countLabel(dueCount,'عنصر مستحق','عنصرين مستحقين','عناصر مستحقة','عنصر مستحق')} للمراجعة</span><small className="hx-review-mastered">متقن: {arNum(srsMastered)}</small><em>ابدأ المراجعة ←</em>
  </button>
</div>
<div className="hx-card">
  <div className="hx-card-head"><h2>تقدمك هذا الأسبوع</h2><span>آخر 7 أيام</span></div>
  <div className="hx-week">
    <div className="hx-week-item"><b>{arNum(weekTotals.l)}</b><small>دروس</small></div>
    <div className="hx-week-item"><b>{arNum(weekTotals.w)}</b><small>كلمات</small></div>
    <div className="hx-week-item"><b>{arNum(weekTotals.m)}</b><small>دقيقة</small></div>
  </div>
</div>
<div className="hx-card">
  <div className="hx-card-head"><h2>إنجازاتك</h2><button className="text-button" onClick={()=>setTab('achievements')}>الكل ←</button></div>
  <div className="hx-badges">{badges.slice(0,3).map(b=><div key={b.id} className={'hx-badge'+(b.earned?'':' locked')}><i>{b.icon}</i><small>{b.title}</small></div>)}</div>
</div>
</>};
// Android back: the native side asks this before touching WebView history, so a press
// closes the PDF overlay, then a modal, then the menu, then returns to the home tab.
const backRef=useRef<()=>boolean>(()=>false);
backRef.current=()=>{
  const say=(m:string)=>{try{console.log('back: '+m)}catch{}};
  if(pdfOpen){say('closed pdf');setPdfOpen(null);return true}
  if(modal){say('closed modal');setModal('');return true}
  if(mobileOpen){say('closed menu');setMobileOpen(false);return true}
  if(tab!=='dashboard'){say('tab to dashboard');setTab('dashboard');return true}
  say('nothing to close');
  return false;
};
useEffect(()=>{(window as any).__kalimniBack=()=>{try{return backRef.current()}catch{return false}};return()=>{delete (window as any).__kalimniBack}},[]);

return <div className={dark?'app dark':'app'}><OfflineBanner/>{prep&&prep.started&&!prep.audio&&<div className="media-prep" role="status" aria-live="polite"><span>{'تجهيز الصوت'}{prep.pct>0?' '+arNum(prep.pct)+'%':''}</span><div className="media-prep-bar"><i style={{width:Math.max(6,prep.pct)+'%'}}/></div></div>}<div className={'sidebar-scrim '+(mobileOpen?'show':'')}/><aside className={'sidebar '+(mobileOpen?'mobile-show':'')}><div className="brand"><div className="brand-mark">ك</div><div><b>كَلِّمْني</b><small>ENGLISH, YOUR WAY</small></div><button className="close-menu" aria-label="إغلاق القائمة" onClick={()=>setMobileOpen(false)}><X/></button></div><button className="profile-mini" onClick={()=>setModal('profile')} aria-label="حسابي"><div className="avatar">{name.slice(0,1)}</div><div><b>{name}</b><small>{learnerRank(level)}{level?' · '+level:''}</small></div><span className="profile-xp"><Zap size={13}/>{arNum(shownXp)}</span></button><span className="nav-label">قائمة التعلّم</span><nav>{nav.map(([label,id,Icon])=><button key={id} className={'nav-link '+(tab===id?'active':'')} onClick={()=>{try{const n:any=(window as any).KalimniNative;n&&n.log&&n.log('nav start '+id);setTimeout(()=>{try{n&&n.log&&n.log('nav done '+id)}catch{}},1200)}catch{}if(id==='placement'&&(placementFinished||placementAt===0))startPlacement();setTab(id);setMobileOpen(false)}}><Icon size={19}/><span>{label}</span>{id==='vocabulary'&&dueCount>0&&<i className="nav-count">{arNum(dueCount)}</i>}</button>)}</nav><div className="sidebar-bottom"><div className="sidebar-promo"><div className="promo-icon">✦</div><b>كل يوم كلمة جديدة</b><p>20 دقيقة يومياً توصّلك لهدفك.</p><button onClick={()=>setTab('learn')}>ابدأ درس اليوم <ArrowLeft size={14}/></button></div><p className="storage-note mini">تقدمك محفوظ في متصفحك</p><div className="sidebar-foot"><button onClick={()=>setDark(!dark)}>{dark?<Sun size={17}/>:<Moon size={17}/>}<span>{dark?'الوضع الفاتح':'الوضع الداكن'}</span></button><button onClick={()=>setModal('profile')}><User size={17}/><span>حسابي</span></button></div></div></aside><a className="skip-link" href="#main-content" onClick={(e)=>{e.preventDefault();const el=document.getElementById('main-content');if(el){el.focus();el.scrollIntoView()}}}>تخطى إلى المحتوى</a><main className="main" id="main-content" tabIndex={-1}><header className="topbar"><button className="menu-btn" onClick={()=>setMobileOpen(true)} aria-label="القائمة"><Menu/></button><div className="crumb">كَلِّمْني <ChevronLeft size={14}/><b>{nav.find(x=>x[1]===tab)?.[0]||'الرئيسية'}</b></div><div className="top-actions"><button className="icon-button" onClick={()=>setDark(!dark)} aria-label="تغيير المظهر">{dark?<Sun size={18}/>:<Moon size={18}/>}</button><div className="top-xp"><Zap size={16}/>{arNum(shownXp)} <small>XP</small></div><button className="top-avatar" onClick={()=>setModal('profile')}>{name.slice(0,1)}</button></div></header><section className="page-content">{content()}</section><footer>مصمّم بحب للمتعلّمين في ليبيا <span>✦</span><a className="footer-legal" href={BASE+'/licenses/'}>الحقوق والتراخيص</a></footer></main>{importGate&&<div className="name-gate"><div className="name-gate-card import-card"><div className="name-gate-brand">كَلِّمْني</div><h1>هذا التطبيق الجديد</h1><p>كل الدروس والصوت والـPDF جوّا التطبيق، ويخدم بلا نت. لو كنت تستعمل الموقع من قبل، صدّر تقدمك من «حسابي» في المتصفح (ملف JSON) واستورده هنا باش ما تخسروش.</p><label className="primary-btn full import-btn">استورد تقدمك من الموقع<input type="file" accept="application/json,.json" onChange={async(e)=>{await importProgress(e);setImportGate(false);setTimeout(()=>location.reload(),600)}}/></label>{(window as any).KalimniNative&&<button className="text-button import-skip import-old" onClick={()=>{(window as any).KalimniNative.openOldApp()}}>افتح النسخة القديمة باش تصدّر تقدمك</button>}<button className="text-button import-skip" onClick={()=>setImportGate(false)}>ابدأ من جديد</button></div></div>}{nameGate&&<div className="name-gate"><div className="name-gate-card"><div className="name-gate-brand">كَلِّمْني</div>{gateStep===0?<><h1>شنو تحب نناديك؟</h1><p>الاسم يبان في الترحيب وفي تمارين التهجئة، وتقدر تبدّلو وقت ما تحب من «حسابي».</p><label className="sr-only" htmlFor="gate-name">اسمك</label><input id="gate-name" autoFocus value={gateName} onChange={e=>setGateName(e.target.value)} placeholder="اسمك" maxLength={24} onKeyDown={e=>{if(e.key==='Enter'&&gateName.trim())setGateStep(1)}} /><button className="primary-btn full" disabled={!gateName.trim()} onClick={()=>{if(gateName.trim())setGateStep(1)}}>التالي <ArrowLeft size={16}/></button><small className="name-gate-note">تقدّمك محفوظ في متصفحك بس.</small></>:gateStep===1?<><h1>توقيعك على الشهادة</h1><p>اختياري — لو حبيت، ارفع صورة توقيعك وتنحط في شهادتك. تقدر تضيفه بعدين من «إنجازاتك».</p>{certSign?<div className="sign-preview"><img src={certSign} alt="توقيعك"/><div className="sign-btns"><label className="text-button sign-file">بدّلو<input type="file" accept="image/png,image/jpeg" onChange={onSignFile}/></label><button className="text-button" onClick={()=>saveCertSign('')}>امسحو</button></div></div>:<label className="primary-btn full sign-file">ارفع صورة توقيعك<input type="file" accept="image/png,image/jpeg" onChange={onSignFile}/></label>}<button className="primary-btn full" onClick={()=>setGateStep(2)}>التالي <ArrowLeft size={16}/></button><button className="text-button import-skip" onClick={()=>setGateStep(2)}>فوته</button></>:<><h1>تذكير بدرسك</h1><p>اختياري — ننبّهك على وقت تختاره انت. بلا وقت، ما نفعّلوش.</p><div className="reminder-controls"><input className="name-input reminder-time" type="time" dir="ltr" value={reminderTime} onChange={e=>applyReminder(reminderOn,e.target.value)} aria-label="وقت التذكير"/><button className={'reminder-toggle '+(reminderOn?'on':'')} onClick={()=>applyReminder(!reminderOn,reminderTime)} aria-pressed={reminderOn}>{reminderOn?'مفعّل':'مطفي'}</button></div><small className="name-gate-note">وفي كل الأحوال، لو غبت 3 أيام نذكّرك مرة وحدة بس.</small><button className="primary-btn full" onClick={()=>{const v=gateName.trim()||'صديقي';setName(v);if(reminderOn&&reminderTime){applyReminder(true,reminderTime);if(!isNative())askWebPermission()}setNameGate(false);setGateStep(0);setToast('أهلاً بيك، '+v+'!')}}>يلا نبدوا <ArrowLeft size={16}/></button><button className="text-button import-skip" onClick={()=>{const v=gateName.trim()||'صديقي';setName(v);applyReminder(false,'');setNameGate(false);setGateStep(0);setToast('أهلاً بيك، '+v+'!')}}>بلا تذكير، نبدوا</button></>}</div></div>}{toast&&<div className="toast" role="status" aria-live="polite">{toast}</div>}{comeback&&<div className="comeback" role="status"><div><b>{SMART_TEXT.title}</b><small>{SMART_TEXT.body}</small></div><button className="primary-btn" onClick={()=>setComeback(false)}>يلا نكمّل</button></div>}{modal&&<div className="modal-backdrop"><div className={"modal"+(modal.startsWith("cert:")?" cert-modal":"")} role="dialog" aria-modal="true" aria-label={dialogLabel} tabIndex={-1} ref={modalRef}><button className="modal-close" onClick={()=>setModal('')} aria-label="إغلاق"><X/></button>{modal.startsWith('lesson:')?<LessonModal title={modal.slice(7)} content={fillContent(lessonContent[modal.slice(7)])} fill={fillContent} onFinish={()=>finish(modal.slice(7))} speak={speak}/>:modal.startsWith('dialogue:')?<DialogueModal title={modal.slice(9)} arLines={fillContent(dialogueAr[modal.slice(9)])} speak={speak} onClose={()=>setModal('')}/>:modal.startsWith('levelup:')?<LevelUpModal lv={modal.slice(8)} onCert={()=>setModal('cert:'+modal.slice(8))} onClose={()=>setModal('')}/>:modal.startsWith('cert:')?<Certificate studentSignature={certSign} done={done} hw={hw} weekLog={weekLog} lv={modal.slice(5).split(':')[0]} fresh={modal.slice(5).indexOf(':fresh')>=0} name={name} certName={certName} onAchievements={()=>{setModal('');setTab('achievements')}}/>:modal.startsWith('homework:')?<HomeworkModal title={modal.slice(9)} content={fillContent(lessonContent[modal.slice(9)])} state={hw[modal.slice(9)]||{score:0,passed:false,attempts:0}} speak={speak} onClose={()=>setModal('')} onResult={(sc:number,passed:boolean)=>{const t=modal.slice(9);const cur=hw[t]||{score:0,passed:false,attempts:0};const nextHw={...hw,[t]:{...cur,score:Math.max(cur.score,sc),passed:cur.passed||passed,attempts:cur.attempts+1}};setHw(nextHw);recordMissionProgress('correct-answers',sc);if(passed){const lv=levels.find(l=>l.lessons.some(x=>x.title===t));if(lv){const titles=lv.lessons.map(x=>x.title);const allLessons=titles.every(x=>done.includes(x));const allHw=titles.every(x=>nextHw[x]&&nextHw[x].passed);if(allLessons&&allHw&&!levelDone.includes(lv.id)){setLevelDone([...levelDone,lv.id]);setXp(xp+100);setToast('كملت مستوى '+lv.id+' كامل — شهادتك جاهزة');setModal('cert:'+lv.id+':fresh')}}}}} onRemediation={(sc:number,passed:boolean)=>{const t=modal.slice(9);const cur=hw[t]||{score:0,passed:false,attempts:0};setHw({...hw,[t]:{...cur,remPassed:cur.remPassed||passed,remAttempts:(cur.remAttempts||0)+1}})}} onMistake={(m)=>{const t=modal.slice(9);addMistake({source:'homework',lessonId:lessonIdByTitle[t]||t,lessonTitle:t,...m})}}/>:modal==='review'?<ReviewToday/>:modal==='wordquiz'?<WordOfDay vocabulary={vocabWords}/>:modal==='stats'?<div className="hx-sheet"><h2>تقدّمك</h2><div className="hx-sheet-row"><span>مجموع النقاط</span><b>{arNum(xp)} XP</b></div><div className="hx-sheet-row"><span>السلسلة</span><b>{arNum(shownStreak)} أيام</b></div><div className="hx-sheet-row"><span>مستواك</span><b>{level||'ما تحدد'}</b></div><div className="hx-sheet-row"><span>دروس مكتملة</span><b>{arNum(done.length)}</b></div><div className="hx-sheet-row"><span>كلمات تعلمتها</span><b>{arNum(learned.length)}</b></div><div className="hx-sheet-row"><span>هذا الأسبوع</span><b>{arNum(weekTotals.l)} درس · {arNum(weekTotals.w)} كلمة · {arNum(weekTotals.m)} دقيقة</b></div><button className="primary-btn full" onClick={()=>setModal('')}>إغلاق</button></div>:modal==='mistakes'?<MistakesNotebook/>:modal==='offline'?<OfflineModal tick={offlineTick} onChange={()=>setOfflineTick(offlineTick+1)}/>:modal.startsWith('openlevel:')?<div className="done-modal"><h2>تنفتح كل دروس مستوى {modal.split(':')[1]}؟</h2><p>كل دروس المستوى تنفتح للتجربة، والنقاط ما تتحسبش إلا على الدروس اللي تكمّلها فعلاً.</p><button className="primary-btn full" onClick={()=>{const id=modal.split(':')[1];if(!openLevels.includes(id))setOpenLevels([...openLevels,id]);setModal('')}}>افتح الكل <Check size={16}/></button><button className="text-button" onClick={()=>setModal('')}>إلغاء</button></div>:modal==='done'?<div className="done-modal"><div className="done-icon">🎉</div><h2>{awarded?'ممتاز، كملت الدرس!':'راجعت الدرس من جديد'}</h2><p>{awarded?'خطوة حلوة في رحلتك. كسبت 25 نقطة.':'المراجعة تنفع، بس النقاط تتحسب مرة وحدة لكل درس.'}</p><div className="xp-reward">{awarded?<><Zap/> +25 XP</>:<>مراجعة</>}</div><button className="primary-btn" onClick={()=>setModal('homework:'+lastLesson)}>افتح الواجب <ArrowLeft size={16}/></button><button className="text-button" style={{marginTop:10,justifyContent:'center',width:'100%'}} onClick={()=>setModal('')}>بعدين</button></div>:modal==='profile'?<><h2>أهلاً بيك في كَلِّمْني</h2><p className="muted">شنو تحب نناديك؟</p><input className="name-input" value={name} onChange={e=>setName(e.target.value)} placeholder="اسمك"/><p className="muted" style={{marginTop:12,marginBottom:4,fontSize:13}}>الاسم كما يظهر في الشهادة (بالإنجليزي)</p><input className="name-input" dir="ltr" value={certName} onChange={e=>setCertName(e.target.value)} placeholder="Salem Ali"/>{/* توقيع الطالب على الشهادة */}<div className="sign-box"><div className="sign-head"><b>توقيعك على الشهادة</b><small>ارفع صورة توقيعك (PNG أو JPG) وتنحط في خانة الطالب.</small></div>{certSign?<div className="sign-preview"><img src={certSign} alt="توقيعك"/><div className="sign-btns"><label className="text-button sign-file">بدّلو<input type="file" accept="image/png,image/jpeg" onChange={onSignFile}/></label><button className="text-button" onClick={()=>saveCertSign('')}>امسحو</button></div></div>:<label className="text-button sign-file">ارفع صورة توقيعك<input type="file" accept="image/png,image/jpeg" onChange={onSignFile}/></label>}<small className="muted sign-note">لو ما رفعت، نكتب اسمك بخط اليد في الشهادة.</small></div>{IS_APP&&<div className="reminder-box"><div className="reminder-head"><b>تذكير يومي</b><small>ننبّهك كل يوم باش ما يطيرش درس اليوم. اختياري — بلا وقت ما نفعّلوش، وفي كل الأحوال لو غبت 3 أيام نذكّرك مرة وحدة.</small></div><div className="reminder-controls"><input className="name-input reminder-time" type="time" dir="ltr" value={reminderTime} onChange={e=>applyReminder(reminderOn,e.target.value)} aria-label="وقت التذكير"/><button className={'reminder-toggle '+(reminderOn?'on':'')} onClick={()=>applyReminder(!reminderOn,reminderTime)} aria-pressed={reminderOn}>{reminderOn?'مفعّل':'مطفي'}</button></div></div>}<div className="backup-row"><button className="text-button" onClick={()=>setModal('offline')}>المحمّل أوفلاين</button><button className="text-button" onClick={exportProgress}>صدّر تقدمك (ملف JSON)</button><label className="text-button backup-import">استورد تقدمك<input type="file" accept="application/json,.json" onChange={importProgress}/></label></div><p className="storage-note">تقدمك محفوظ في متصفحك بس. لو مسحت بيانات المتصفح أو فتحت الموقع من جهاز ثاني، النقاط والدروس يرجعوا من الأول — مافيش حساب ولا سيرفر.</p><button className="primary-btn full" onClick={()=>setModal('')}>حفظ <Check size={16}/></button></>:modal==='goal'?<><h2>هدفك اليومي</h2><p className="muted">اختار الوقت اللي يناسبك كل يوم.</p><div className="goal-options">{[10,20,30].map(n=><button key={n} className={goalMin===n?'active':''} onClick={()=>{setGoalMin(n);setModal('')}}>{arNum(n)} دقيقة</button>)}</div></>:<div className="done-modal"><h2>أهلاً بيك!</h2><p>يلا نبدوا أول درس إنجليزي.</p><button className="primary-btn" onClick={()=>{setModal('');setTab('learn')}}>ابدأ التعلّم <ArrowLeft size={16}/></button></div>}</div></div>}{pdfOpen&&<div className="pdfview-overlay"><PdfView file={pdfOpen.url} title={pdfOpen.title} onClose={()=>setPdfOpen(null)}/></div>}</div>}
function ListeningSection({speak,addXP}:{speak:(s:string)=>void,addXP:(id:number)=>void}){
  const [lvl,setLvl]=useState(''),[i,setI]=useState(0),[answer,setAnswer]=useState(-1),[picked,setPicked]=useState(-1);
  const list=lvl?listeningItems.filter(x=>x[0]===lvl):listeningItems;
  const item=list[i%list.length],gid=listeningItems.indexOf(item);
  const pool=listeningItems.map(x=>x[2]).filter(t=>t!==item[2]);
  const d1=pool[i%pool.length];
  const d2=pool.filter(t=>t!==d1)[(i*5+1)%(pool.length-1)];
  const pos=i%3;
  const shown=[d1,d2].slice(0,pos).concat([item[2]], [d1,d2].slice(pos));
  const levelCount=(lv:string)=>listeningItems.filter(x=>x[0]===lv).length;
  return <><Heading title="تمارين الاستماع" subtitle={arNum(listeningItems.length)+' مقاطع متدرجة — كل مستوى فيه جمل خاصة بيه. شغّل الجملة وحاول تفهم معناها.'}/>
    <div className="vocab-controls">
      <div className={'chip '+(lvl===''?'active':'')} {...kbAct(()=>{setLvl('');setI(0);setAnswer(-1)})}>الكل <b>{arNum(listeningItems.length)}</b></div>
      {levels.map(l=>l.id).filter(x=>levelCount(x)>0).map(x=><div key={x} className={'chip '+(lvl===x?'active':'')} {...kbAct(()=>{setLvl(x);setI(0);setAnswer(-1)})}>{x} <b>{levelCount(x)}</b></div>)}
    </div>
    <div className="listen-card"><div className="listen-icon"><Headphones/></div><span className="tag">{item[0]} · {arNum((i%list.length)+1)} / {arNum(list.length)}</span><h2>اسمع واختار</h2><p>لو احتجت، اسمع الجملة أكثر من مرة.</p><button className="play-large" onClick={()=>speak(item[1])} aria-label="شغّل الجملة"><Play fill="currentColor"/> شغّل الجملة</button><div className="speed">تسجيل صوتي مرفق مع الموقع · يشتغل بدون إنترنت خارجي</div></div>
    <div className="quiz-card"><h3>شن معنى الجملة؟</h3>{shown.map((x,j)=><button key={j} className={'answer-option '+(answer>=0?(j===pos?'correct':(j===answer?'wrong':'')):(picked===j?'picked':''))} onClick={()=>{if(answer<0)setPicked(j)}} dir="auto">{x}{answer>=0&&j===pos&&<Check size={16}/>}</button>)}
    {answer<0?<div className="lesson-actions"><button className="primary-btn full" disabled={picked<0} onClick={()=>{setAnswer(picked);if(picked===pos)addXP(gid)}}>أكّد</button></div>
      :<><p className={'quiz-why '+(answer===pos?'ok':'no')} dir={textDir(item[2])}>{answer===pos?'صح! ':'مش الصح. '}الجملة: <bdi dir="ltr">{item[1]}</bdi> — معناها: {item[2]}</p>
      <div className="lesson-actions"><button className="primary-btn full" onClick={()=>{setI(i+1);setAnswer(-1);setPicked(-1)}}>الجملة التالية <ArrowLeft size={14}/></button></div></>}</div></>}
function Skeleton({rows=3,lines=2,label='قاعدين نحملوا…'}:{rows?:number;lines?:number;label?:string}){
  return <div className="skel-wrap" role="status" aria-live="polite" aria-busy="true">
    <span className="skel-label">{label}</span>
    {Array.from({length:rows}).map((_,i)=><div className="skel-card" key={i} aria-hidden="true">
      <span className="skel-bar skel-title"/>
      <span className="skel-bar skel-line"/>
      {lines>2&&<span className="skel-bar skel-line short"/>}
    </div>)}
  </div>;
}
function PatternsSection({speak,level,onSeen}:{speak:(s:string)=>void,level:string|null,onSeen:(en:string,q:number)=>void}){
  const [lvl,setLvl]=useState(level||''),[i,setI]=useState(0),[flipped,setFlipped]=useState(false);
  if(!dataLoaded)return <><Heading title="أنماط الكلام" subtitle="عبارات جاهزة تستعملها في كلامك اليومي."/><Skeleton rows={3} label="جاري تحميل الأنماط…"/></>;
  const list=lvl?patterns.filter(x=>x.level===lvl):patterns;
  const cur=list[i%list.length];
  const next=(q:number)=>{onSeen(cur.en,q);setFlipped(false);setI(i+1)};
  return <><Heading title="أنماط الكلام" subtitle={arNum(patterns.length)+' نمط جاهز تستعمله في كلامك اليومي، مش مجرد كلمات. اضغط على البطاقة باش تعرف معناه ووين تستعمله.'}/>
    <div className="vocab-controls">
      <div className={'chip '+(lvl===''?'active':'')} {...kbAct(()=>{setLvl('');setI(0);setFlipped(false)})}>الكل <b>{arNum(patterns.length)}</b></div>
      {['A0','A1','A2','B1','B2','C1'].filter(x=>patterns.some(p=>p.level===x)).map(x=><div key={x} className={'chip '+(lvl===x?'active':'')} {...kbAct(()=>{setLvl(x);setI(0);setFlipped(false)})}>{x} <b>{arNum(patterns.filter(p=>p.level===x).length)}</b></div>)}
    </div>
    <div className="flashcard" {...kbAct(()=>setFlipped(!flipped))}>
      <div className="card-top"><span>{cur.lesson} · {cur.level}</span><span dir="ltr">{arNum((i%list.length)+1)} / {arNum(list.length)}</span></div>
      <div className="word-main" dir="ltr" style={{fontSize:24,lineHeight:1.6,marginTop:38}}>{cur.en}</div>
      {flipped&&<><p className="meaning-example">{cur.ar}</p><p className="arabic-example">استخدمه: {cur.use}</p></>}
      <div className="card-hint">{flipped?'اضغط باش ترجع للإنجليزي':'اضغط باش تشوف المعنى ووقت استعماله.'}</div>
      <button className="audio-btn" onClick={e=>{e.stopPropagation();speak(cur.en)}}><Volume2 size={18}/> اسمع النمط</button>
    </div>
    <div className="review-actions"><button onClick={()=>next(1)}>صعبة · بكرة</button><button onClick={()=>next(2)}>عرفتها · 3 أيام</button><button onClick={()=>next(3)}>سهلة · أسبوع</button></div>
    <div className="note-box">💡 <span>النمط الجاهز يخليك تحكي بسرعة من غير ما تركّب الجملة كلمة كلمة. راجعه من وقت لوقت، واستعمله في نفس الموقف.</span></div></>;
}
function HomeworkModal({title,content,state,onClose,onResult,onRemediation,onMistake,speak}:{title:string;content?:LessonContent;state:{score:number;passed:boolean;attempts:number;remPassed?:boolean;remAttempts?:number},onClose:()=>void,onResult:(score:number,passed:boolean)=>void,onRemediation:(score:number,passed:boolean)=>void,onMistake:(m:{question:string;userAnswer:string;correctAnswer:string;explanation:string})=>void,speak:(s:string)=>void}){
  if(!dataLoaded)return <div className="lesson-modal"><Skeleton rows={3} label="قاعدين نحملوا الدرس…"/></div>;
  const data=(content||lessonContent[title]) as LessonContent;
  const [mode,setMode]=useState<'hw'|'rem'>('hw');
  const [i,setI]=useState(0),[choice,setChoice]=useState(''),[built,setBuilt]=useState<number[]>([]),[checked,setChecked]=useState(false),[score,setScore]=useState(0),[finished,setFinished]=useState(false);
  if(!data) return <div><p className="eyebrow">{title}</p><h2>الواجب قيد الإعداد</h2><button className="primary-btn full" onClick={onClose}>رجوع <ArrowLeft size={16}/></button></div>;
  const hwItems=data.homework||[];
  const remItems=(()=>{
    const ps=(data.patterns||[]).slice(0,2).map((p:any)=>({type:'choice' as const,prompt:'شن معنى النمط هدا؟',sentence:p.en,options:[p.ar,...(data.patterns||[]).filter((x:any)=>x.ar!==p.ar).slice(0,2).map((x:any)=>x.ar)],answer:p.ar,why:p.use}));
    const ws=(data.words||[]).slice(0,3).map((w:any)=>({type:'choice' as const,prompt:'شن معنى هذه الكلمة؟',sentence:w.en,options:[w.ar,...(data.words||[]).filter((x:any)=>x.ar!==w.ar).slice(0,2).map((x:any)=>x.ar)],answer:w.ar,why:'كلمة من درس «'+title+'».'}));
    return [...ps,...ws];
  })();
  const items=mode==='hw'?hwItems:remItems;
  const need=mode==='hw'?Math.max(4,Math.ceil(items.length*0.7)):Math.max(3,Math.ceil(items.length*0.7));
  const restart=()=>{setI(0);setChoice('');setBuilt([]);setChecked(false);setScore(0);setFinished(false)};
  if(finished){
    const passed=score>=need;
    const canRemediate=mode==='hw'&&!passed&&state.attempts>=2;
    return <div><span className="tag">{mode==='hw'?'واجب الدرس':'اختبار المراجعة'} · {title}</span><h2>{passed?(mode==='hw'?'نجحت في الواجب!':'نجحت في اختبار المراجعة!'):'قريب! عاود حاول.'}</h2>
      <p className="muted">نتيجتك {arNum(score)} من {arNum(items.length)}. النجاح يحتاج {arNum(need)} صح.</p>
      {passed?<div className="note-box">✓ <span>{mode==='hw'?'الدرس اللي بعده تفتح. والنتيجة اتحفظت كنجاح.':'اختبار المراجعة نجح، والدرس اللي بعده تفتح. والنتيجة اتحفظت كنجاح.'}</span></div>:
        <><div className="note-box">💡 <span>اقرا أنماط الدرس وكلماته مرة ثانية، وبعدها عاود المحاولة. الدرس اللي بعده ما يفتحش إلا لو تنجح فعلاً.</span></div>
        <div className="quiz-card"><h3>أنماط الدرس</h3>{(data.patterns||[]).map(p=><div className="ex-row" key={p.en}><div className="ex-en" dir="ltr">{p.en}</div><div className="ex-ar">{p.ar} — {p.use}</div></div>)}</div></>}
      <div className="dialogue-actions">
        {passed?<button onClick={onClose}>كمّل</button>:<button onClick={onClose}>احفظ المحاولة</button>}
        <button onClick={restart}>عاود المحاولة</button>
      </div>
      {canRemediate&&<button className="primary-btn full" style={{marginTop:10}} onClick={()=>{setMode('rem');restart()}}>افتح اختبار المراجعة</button>}
      {state.attempts>0&&<p className="muted" style={{marginTop:10}}>محاولات الواجب: {arNum(state.attempts)} · أعلى نتيجة {arNum(state.score)}{state.remAttempts?` · محاولات المراجعة: ${arNum(state.remAttempts)}`:''}</p>}
    </div>;
  }
  const item=items[i];const hwOrd=item.type==='order'?item.options.map((_,k)=>k):perm(item.options.length,'hw|'+title+'|'+mode+'|'+i);
  const builtWords=built.map(k=>item.options[k]);const ok=item.type==='order'?builtWords.join(' ')===item.answer:choice===item.answer;
  const advance=()=>{ if(!checked){setChecked(true);if(ok)setScore(score+1);else onMistake({question:item.prompt,userAnswer:item.type==='order'?builtWords.join(' '):choice,correctAnswer:item.answer,explanation:item.why});return;} if(i===items.length-1){const finalScore=score;const p=finalScore>=need;setFinished(true);if(mode==='hw')onResult(finalScore,p);else onRemediation(finalScore,p);return;} setI(i+1);setChoice('');setBuilt([]);setChecked(false) };
  return <div><div className="lesson-modal-top"><span className="tag">{mode==='hw'?'واجب الدرس':'اختبار المراجعة'} · {title}</span><span dir="ltr">{arNum(i+1)} / {arNum(items.length)}</span></div>
    <div className="lesson-progress"><i style={{width:((i+1)/items.length*100)+'%'}}/></div>
    <h2>{item.prompt}</h2>
    {item.sentence&&<p className="ex-note" dir="auto" style={{marginBottom:10}}>{item.sentence}</p>}
    {item.type==='order'?
      <><div className="role-line" dir="ltr" style={{minHeight:38}}>{builtWords.join(' ')||'…'}</div>
        <div className="vocab-controls" style={{marginTop:12}}>{item.options.map((o,k)=>built.includes(k)?null:<div key={k} className="chip" dir="ltr" {...kbAct(()=>!checked&&setBuilt([...built,k]))}>{o}</div>)}</div>
        {built.length>0&&!checked&&<button className="text-button" style={{marginTop:8}} onClick={()=>setBuilt([])}>امسح</button>}</>:
      <>{hwOrd.map(j=>item.options[j]).map((o,k)=><button key={k} dir="auto" className={'answer-option '+(checked?(o===item.answer?'correct':(choice===o?'wrong':'')):'')} onClick={()=>{if(!checked)setChoice(o)}}>{o}</button>)}</>}
    {checked&&<p className={'quiz-why '+(ok?'ok':'no')} dir={textDir(item.why)}>{ok?'صح! ':'الإجابة الصح: '+item.answer+'. '}{item.why}</p>}
    <button className="primary-btn full" onClick={advance} disabled={!checked&&(item.type==='order'?built.length===0:!choice)}>{checked?(i===items.length-1?'شوف النتيجة':'التالي'):'تأكّد'}</button>
    {!checked&&<small className="answer-hint">جاوب باش تتأكد.</small>}
  </div>;
}
function Heading({title,subtitle}:{title:string,subtitle:string}){return <div className="page-heading"><h1>{title}</h1><p>{subtitle}</p></div>}
function Stat({label,value,icon}:{label:string,value:string,icon:React.ReactNode}){return <div className="stat-card"><div className="stat-icon">{icon}</div><div><small>{label}</small><b>{value}</b></div></div>}
function Task({icon,name,sub,onClick,done}:{icon:React.ReactNode,name:string,sub:string,onClick:()=>void,done:boolean}){return <button className="task-row" onClick={onClick}><span className="task-icon">{icon}</span><span className="task-info"><b>{name}</b><small>{sub}</small></span><span className={'task-check '+(done?'checked':'')}>{done?<Check size={14}/>:<ChevronLeft size={16}/>}</span></button>}
function LessonModal({title,content,fill,onFinish,speak}:{title:string;content?:LessonContent;fill:(v:any)=>any;onFinish:()=>void;speak:(s:string)=>void}){
  if(!dataLoaded)return <div className="lesson-modal"><Skeleton rows={3} label="قاعدين نحملوا الدرس…"/></div>;
  const data=(content||lessonContent[title]) as LessonContent;
  const lvl=levels.find(lv=>lv.lessons.some(l=>l.title===title))?.id||'';
  const [step,setStep]=useState(0),[answer,setAnswer]=useState(-1),[picked,setPicked]=useState(-1),[visit]=useState(()=>Date.now().toString(36));
  const prod:ProductionItem[]=(lessonProduction[title]||[]).map((x:any)=>fill(x));
  const offlinePdfIds=readOffline().items.filter(i=>i.kind==='pdf').map(i=>i.id);
  if(!data) return <div className="lesson-modal"><p className="eyebrow">{title}</p><h2>الدرس قيد الإعداد</h2><button className="primary-btn full" onClick={onFinish}>رجوع <ArrowLeft size={16}/></button></div>;
  if(step>=data.steps.length&&prod.length) return <div className="lesson-modal"><ProductionStep title={title} lessonId={data.id||title} items={prod} fill={fill} speak={speak} onDone={onFinish}/></div>;
  const st=data.steps[step];
  const last=step===data.steps.length-1;
  return <div className="lesson-modal">
    <div className="lesson-modal-top"><span className="tag">درس تفاعلي · {lvl}</span><span className="lesson-top-end">{data.id&&<a className={'pdf-chip'+(offlinePdfIds.includes('pdf:'+data.id)?' saved':'')} href={IS_APP?(IS_APP?BASE+'/pdfviewer/index.html?f=':BASE+'/pdfviewer/?f=')+encodeURIComponent(mediaUrl('pdf',data.id+'.pdf'))+'&t='+encodeURIComponent(title):BASE+'/pdf/'+data.id+'.pdf'} {...(IS_APP?{}:{download:true})}>{offlinePdfIds.includes('pdf:'+data.id)?'PDF ✓':'PDF'}</a>}{IS_APP&&offlinePdfIds.includes('pdf:'+data.id)&&<button className="pdf-del" title="احذف تحميل الـPDF" onClick={async()=>{await removeOffline('pdf:'+data.id);refreshOffline()}}>×</button>}<span dir="ltr">{arNum(step+1)} / {arNum(data.steps.length)}</span></span></div>
    <div className="lesson-progress"><i style={{width:((step+1)/data.steps.length*100)+'%'}}/></div>
    <p className="eyebrow">{title}</p>
    <h2>{st.title}</h2>
    <p className="lesson-goal">{data.goal}</p>
    <div className="lesson-explain">
      {st.examples.map((ex,i)=><div className="ex-row" key={i}><div className="ex-en" dir="ltr">{ex.en}<button onClick={()=>speak(ex.en)} aria-label={'اسمع نطق: '+ex.en}><Volume2 size={16}/></button></div><div className="ex-ar">{ex.ar}</div></div>)}
      <p className="ex-note" dir={textDir(st.note)}>{st.note}</p>
    </div>
    <div className="quiz-card"><h3>{st.quiz.q}</h3>{(()=>{const ord=perm(st.quiz.opts.length,title+'|'+step+'|'+visit);return ord.map((real,j)=><button key={j} className={'answer-option '+(answer>=0?(answer===real?(real===st.quiz.correct?'correct':'wrong'):(real===st.quiz.correct?'correct':'')):(picked===real?'picked':''))} aria-pressed={picked===real} onClick={()=>{if(answer<0)setPicked(real)}} dir="auto">{st.quiz.opts[real]}</button>)})()}</div>
    {answer>=0&&<p className={'quiz-why '+(answer===st.quiz.correct?'ok':'no')} dir={textDir(st.quiz.why)}>{answer===st.quiz.correct?'صح! ':<><b>مش صحيح.</b>{' الإجابة الصح: '}<b dir="auto">{st.quiz.opts[st.quiz.correct]}</b>{' — '}</>}{st.quiz.why}</p>}
    {data.id&&(IS_APP?<a className="text-button lesson-pdf-link" href={(IS_APP?BASE+'/pdfviewer/index.html?f=':BASE+'/pdfviewer/?f=')+encodeURIComponent('/pdf/'+data.id+'.pdf')+'&t='+encodeURIComponent(title)}>افتح الدرس PDF <ArrowLeft size={14}/></a>:<a className="text-button lesson-pdf-link" href={BASE+'/pdf/'+data.id+'.pdf'} download>حمّل الدرس PDF <ArrowLeft size={14}/></a>)}
    <div className="lesson-actions"><button className="primary-btn full" disabled={answer<0&&picked<0} onClick={()=>{if(answer<0){if(picked<0)return;setAnswer(picked);return}if(last){if(prod.length){setStep(step+1);setAnswer(-1);setPicked(-1);return}onFinish()}else{setStep(step+1);setAnswer(-1);setPicked(-1)}}}>{answer<0?'أكّد':(last?(prod.length?'كمّل لتمارين الكتابة':'كمّل الدرس'):'التالي')} <ArrowLeft size={16}/></button></div>

    {answer<0&&<small className="answer-hint">اختار إجابة، وبعدها اضغط على «تأكيد».</small>}
  </div>}
function DialogueModal({title,arLines:arLinesProp,speak,onClose}:{title:string;arLines?:string[];speak:(s:string)=>void;onClose:()=>void}){
  const scenario=dialogueScenarios.find(x=>x[0]===title)||dialogueScenarios[0];
  const arLines=(arLinesProp||dialogueAr[title])||[];
  const lines=scenario.slice(3).map((line,i)=>[i%2===0?'Staff':'You',line,arLines[i]||''] as [string,string,string]);
  const userTurns=lines.filter(l=>l[0]==='You');
  const [mode,setMode]=useState('listen');
  const [ti,setTi]=useState(0);
  const [shown,setShown]=useState(false);
  const startRole=()=>{if('speechSynthesis' in window)speechSynthesis.cancel();setTi(0);setShown(false);setMode('practice')};
  if(mode==='practice'){
    const cur=userTurns[Math.min(ti,userTurns.length-1)];
    return <div><span className="tag">تدريب الدور · {scenario[1]}</span><h2 className="dialogue-title">{title}</h2>
      <p className="muted">دورك تتكلم: {arNum(ti+1)} من {arNum(userTurns.length)}</p>
      <div className="role-box">
        <p className="role-turn">المعنى اللي تبي توصّله</p>
        <div className="role-line">{cur[2]}</div>
        {shown&&<><p className="role-turn" style={{marginTop:12}}>بالإنجليزي</p><div className="role-line" dir="ltr">{cur[1]}</div></>}
        <div className="role-actions">
          {!shown&&<button className="primary" onClick={()=>{setShown(true);speak(cur[1]);recordMissionProgress('speaking-practice')}}>شوف الجملة واسمعها.</button>}
          {shown&&ti<userTurns.length-1&&<button className="primary" onClick={()=>{setTi(ti+1);setShown(false)}}>الدور اللي بعده</button>}
          {shown&&ti>=userTurns.length-1&&<button className="primary" onClick={onClose}>كملت، ارجع للدروس.</button>}
          <button onClick={()=>setMode('listen')}>رجوع للحوار كامل</button>
        </div>
      </div>
      <div className="note-box">💡 <span>حاول تقول الجملة بصوت عالي من معناها، وبعدها اضغط باش تشوف الإجابة الصح وتسمع النطق.</span></div>
    </div>;
  }
  return <div><span className="tag">موقف واقعي · {scenario[1]}</span><h2 className="dialogue-title">{title}</h2><p className="muted">{scenario[2]}. اسمع الحوار وجرّب تقوله بصوت عالي.</p><div className="dialogue-lines">{lines.map(([who,en,ar],i)=><div className={'dialogue-line '+(who==='You'?'mine':'')} key={i}><div className="line-speaker">{who==='You'?'أنت':'المتحدث'}</div><div className="line-en" dir="ltr">{en}<button onClick={()=>speak(en)} aria-label={'اسمع نطق: '+en}><Volume2 size={15}/></button></div><div className="line-ar">{ar}</div></div>)}</div><div className="dialogue-actions"><button onClick={()=>speakSeq(lines.map(x=>x[1]))}><Play size={15} fill="currentColor"/> اسمع الحوار</button><button onClick={startRole}><Mic size={15}/> جرّب الدور</button></div></div>}
function VideosSection(){
  const [sid,setSid]=useState('LLE1');
  const [series,setSeries]=useState<any[]|null>(null);
  const [credit,setCredit]=useState('');
  useEffect(()=>{let live=true;import('./videos').then(m=>{if(live){setSeries(m.videoSeries);setCredit(m.VOA_CREDIT)}}).catch(()=>{if(live)setSeries([])}) ;return()=>{live=false}},[]);
  const [off,setOff]=useState<Record<string,string>>(()=>offlineMap());
  const [arOn,setArOn]=useState(false);
  const [enOn,setEnOn]=useState(false);
  const [play,setPlay]=useState<{i:number;t:number}>({i:-1,t:0});
  const videoSeries=series||[];
  if(!series)return <><Heading title="مكتبة الفيديو" subtitle="فيديوهات تعليمية من Voice of America Learning English."/><Skeleton rows={3} label="قاعدين نحملوا مكتبة الفيديو…"/></>;
  const active=videoSeries.find((x:any)=>x.id===sid)||videoSeries[0];
  return <><Heading title="مكتبة الفيديو" subtitle="فيديوهات تعليمية من Voice of America Learning English — صوت واضح ومتدرّج، ومحتواها متاح للاستخدام العام."/>
  <div className="video-series">{videoSeries.map(sv=><button key={sv.id} className={'chip '+(sv.id===sid?'active':'')} onClick={()=>{setSid(sv.id);setPlay({i:-1,t:0})}}>{sv.name} <b>{sv.level}</b></button>)}</div>
  <p className="video-series-note">{active.note}</p>
  <div className="video-list">{active.items.map((it:any,i:number)=>{
    const cues=it.cues||[];
    const cue=cues.find((c:any)=>play.i===i&&play.t>=c.s&&play.t<c.e);
    return <div className="video-card" key={it.page+i}>
    <div className="video-head"><span className="tag">{it.level}</span>{!it.mp4&&<span className="tag tag-audio">صوت فقط</span>}<b dir="ltr">{it.short}</b></div>
    {it.mp4?<LazyMedia kind="video" local={off[it.mp4]} remote={it.mp4} onTime={(t)=>setPlay({i,t})}/>
          :<><LazyMedia kind="audio" remote={it.audio}/><p className="video-note">درس صوتي من غير فيديو ولا ترجمة مكتوبة. شغّله واسمع.</p></>}
    {it.mp4&&cues.length>0&&<div className="cap-tools">
      <button className={'cap-toggle '+(arOn?'on':'')} onClick={()=>setArOn(!arOn)}>ترجمة عربية</button>
      <button className={'cap-toggle '+(enOn?'on':'')} onClick={()=>setEnOn(!enOn)}>English</button>
      <small>توقيت الترجمة تقريبي ومأخوذ من الصوت.</small>
    </div>}
    {arOn&&play.i===i&&<p className="cap-ar">{cue?cue.ar:'…'}</p>}
    {enOn&&play.i===i&&<p className="cap-en" dir="ltr">{cue?cue.en:'…'}</p>}
    <p className="video-note">{it.note}</p>
    {it.mp4&&<VideoSave url={it.mp4} title={it.short} saved={!!off[it.mp4]} onSaved={()=>setOff(offlineMap())}/>}
    <div className="video-foot"><a href={it.page} target="_blank" rel="noopener noreferrer">صفحة الدرس على VOA</a><small>{credit}</small></div>
  </div>})}</div>
  <div className="note-box">💡 <span>الترجمة العربية اختيارية: تقدر تشغّلها من زر «ترجمة عربية» اللي تحت الفيديو. توقيتها تقريبي، وتلقى المصدر الأصلي في صفحة الدرس.</span></div>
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
    <div className="xp-reward"><Zap/> +100 نقطة زيادة</div>
    {next?<div className="levelup-next"><span>فتحلك</span><b>{next.id} · {next.name}</b></div>:<div className="levelup-next"><span>وصلت</span><b>آخر مستوى في المسار</b></div>}
    <button className="primary-btn full" onClick={onCert}>شهادتك <Trophy size={16}/></button>
    <button className="text-button" onClick={onClose}>كمّل رحلتك <ArrowLeft size={16}/></button>
  </div>;
}
function certNo(lv:string,name:string,d:Date){const base=name+'|'+lv+'|'+d.toDateString();let h=2166136261;for(const ch of base){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)>>>0}return 'KLM-'+lv+'-'+d.getFullYear()+'-'+String(h%10000).padStart(4,'0')}
const AR2LAT:Record<string,string>={'ا':'a','أ':'a','إ':'i','آ':'aa','ب':'b','ت':'t','ث':'th','ج':'j','ح':'h','خ':'kh','د':'d','ذ':'dh','ر':'r','ز':'z','س':'s','ش':'sh','ص':'s','ض':'d','ط':'t','ظ':'dh','ع':'a','غ':'gh','ف':'f','ق':'q','ك':'k','ل':'l','م':'m','ن':'n','ه':'h','و':'ou','ي':'i','ى':'a','ة':'a','ء':'','ئ':'i','ؤ':'ou','ّ':'','َ':'a','ُ':'ou','ِ':'i','ْ':''};
const NAME_LAT:Record<string,string>={'محمد':'Mohammed','أحمد':'Ahmed','على':'Ali','علي':'Ali','مصطفى':'Mustafa','عمر':'Omar','يوسف':'Yousef','خالد':'Khaled','سالم':'Salem','فاطمة':'Fatima','مريم':'Mariam','نور':'Noor','أمينة':'Amina','حسن':'Hassan','حسين':'Hussein','إبراهيم':'Ibrahim','عبدالله':'Abdullah','عبد الله':'Abdullah','منصور':'Mansour','عائشة':'Aisha','سارة':'Sara','هدى':'Huda','ليلى':'Layla','ريم':'Reem','طارق':'Tarek','ياسين':'Yaseen','أنس':'Anas','زياد':'Ziad','مالك':'Malek','إيمان':'Iman','أسماء':'Asma'};
const translit=(n:string)=>n.trim().split(/\s+/).map(w=>{const known=NAME_LAT[w];if(known)return known;const t=[...w].map(ch=>AR2LAT[ch]!==undefined?AR2LAT[ch]:/[A-Za-z]/.test(ch)?ch:'').join('');return t?t.charAt(0).toUpperCase()+t.slice(1):''}).filter(Boolean).join(' ');
const enName=(n:string)=>{const t=n.trim();if(/[A-Za-z]/.test(t))return t;return translit(t)||t};
function Certificate({lv,name,certName,fresh,studentSignature,done,hw,weekLog,onAchievements}:{lv:string,name:string,certName:string,fresh?:boolean,studentSignature?:string,done:string[],hw:any,weekLog:any,onAchievements?:()=>void}){
  const l=levels.find(x=>x.id===lv)||levels[0];
  const nextLevel=levels[levels.findIndex(x=>x.id===l.id)+1];
  const who=(certName.trim()||translit(name)||name);
  const titles=l.lessons.map((x:any)=>x.title);
  const doneHere=titles.filter((t:string)=>done.includes(t));
  // study hours: the minutes actually logged in the progress, else an estimate from finished lessons
  let logged=0;try{Object.keys(weekLog||{}).forEach(k=>{const d=weekLog[k];if(d&&typeof d.m==='number')logged+=d.m})}catch{}
  const est=doneHere.reduce((s:number,t:string)=>{const x=l.lessons.find((y:any)=>y.title===t);return s+(x?x.minutes:0)},0);
  const hours=logged>0?(logged/60).toFixed(1)+' h':'≈ '+(est/60).toFixed(1)+' h';
  // assessment: first-try accuracy on this level's production + homework passed
  let fc=0,ft=0;try{const pr=JSON.parse(localStorage.getItem('kalimni:v1:production')||'{}');Object.keys(pr).forEach(k=>{if(k.indexOf(l.id.toLowerCase()+'-')===0){fc+=pr[k].firstTryCorrect||0;ft+=pr[k].firstTryTotal||0}})}catch{}
  const acc=ft>0?Math.round((fc/ft)*100):null;
  const hwPassed=titles.filter((t:string)=>hw&&hw[t]&&hw[t].passed).length;
  const assessment=(acc===null?'—':acc+'%')+' · '+hwPassed+'/'+arNum(titles.length)+' homework passed';

  const freshNote=fresh?{
    title:'كمّلت مستوى '+l.id+' كامل 🎉',
    sub:'مستوى '+l.name+' · +'+arNum(100)+' نقطة'+(nextLevel?' · فتح لك '+nextLevel.id:''),
  }:undefined;
  return <CertificateCard name={who} level={l.id} number={certNo(l.id,name,new Date())} fresh={freshNote} studentSignature={studentSignature} hours={hours} assessment={assessment} onAchievements={onAchievements}/>;
}

function ReviewModal({items,onGrade,onClose}:{items:{kind:'w'|'p';en:string;ar:string;use?:string}[];onGrade:(kind:'w'|'p',en:string,q:number)=>void;onClose:()=>void}){
  const [i,setI]=useState(0),[show,setShow]=useState(false);
  if(!items.length) return <div><span className="tag">مراجعة اليوم</span><h2>مافيش حاجة مستحقة للمراجعة.</h2><p className="muted">عاود بكرة — الكلمات اللي تعرفها ترجع بعد 3 أيام.</p><button className="primary-btn full" onClick={onClose}>إغلاق</button></div>;
  if(i>=items.length) return <div><span className="tag">مراجعة اليوم</span><h2>كملت مراجعة اليوم.</h2><p className="muted">الكلمات اللي تعرفها ترجع بعد 3 أيام، والسهلة بعد أسبوع، والصعبة بكرة.</p><button className="primary-btn full" onClick={onClose}>إغلاق</button></div>;
  const it=items[i];
  const grade=(q:number)=>{onGrade(it.kind,it.en,q);setShow(false);setI(i+1)};
  return <div>
    <div className="review-top"><span className="tag">{it.kind==='w'?'كلمة':'نمط'}</span><span dir="ltr">{arNum(i+1)} / {arNum(items.length)}</span></div>
    <div className="review-en" dir="ltr" {...kbAct(()=>setShow(!show))}>{it.en}</div>
    {show?<div className="review-ar">{it.ar}{it.use?<small>استخدمه: {it.use}</small>:null}</div>:<p className="muted">اضغط على النص باش تشوف معناه.</p>}
    <div className="review-actions"><button onClick={()=>grade(1)}>صعبة · بكرة</button><button onClick={()=>grade(2)}>عرفتها · 3 أيام</button><button onClick={()=>grade(3)}>سهلة · أسبوع</button></div>
    <button className="text-button" onClick={onClose}>وقّف المراجعة</button>
  </div>;
}


// A note or a why-line that is mostly Latin reads wrong when the RTL paragraph pushes its
// closing full stop to the left end; pick the direction from the script that dominates.
// divs that behave like buttons: give them the role and the keys a button would have
const kbAct=(fn:()=>void)=>({role:'button' as const,tabIndex:0,onClick:fn,onKeyDown:(e:any)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn()}}});

function textDir(t:string){const ar=(t.match(/[\u0600-\u06FF]/g)||[]).length;const la=(t.match(/[A-Za-z]/g)||[]).length;return la>ar?'ltr':'rtl'}

function offlineMap():Record<string,string>{const m:Record<string,string>={};readOffline().items.forEach(it=>{if(it.kind==='video')m[it.id.replace('video:','')]=it.uri});return m}

function VideoSave({url,title,saved,onSaved}:{url:string;title:string;saved:boolean;onSaved:()=>void}){
  const [busy,setBusy]=useState(false);
  const [msg,setMsg]=useState('');
  const left=offlineLeft();
  if(!isNative())return null;
  if(saved)return <p className="offline-saved">✓ محمّل من غير نت — يخدم من غير إنترنت <button className="offline-del" onClick={async()=>{setBusy(true);try{await removeOffline('video:'+url);onSaved()}finally{setBusy(false)}}} disabled={busy}>{busy?'…':'امسح التحميل'}</button></p>;
  const go=async()=>{
    await refreshOffline();
    if(offlineLeft()<=0){setMsg('وصلت للحد ('+arNum(OFFLINE.perDay)+' تحميلات أوفلاين).');return}
    setBusy(true);setMsg('');
    try{await saveVideoOffline(url,url,title);onSaved();setMsg('تم التحميل.')}
    catch(e:any){setMsg('ما قدرناش نحملوه: '+(e&&e.message?e.message:'خطأ'))}
    finally{setBusy(false)}
  };
  return <div className="offline-row"><button className="offline-btn" disabled={busy} onClick={go}>{busy?'قاعدين نحملوا…':'حمّله باش تشوفه من غير نت'}</button><small className={left<=0?'offline-msg':''}>باقي لك {arNum(left)} من {arNum(OFFLINE.perDay)} اليوم</small>{msg&&<small className="offline-msg">{msg}</small>}</div>
}

function OfflineModal({tick,onChange}:{tick:number;onChange:()=>void}){
  useEffect(()=>{if(isNative())refreshOffline()},[]);
  const st=readOffline();
  const del=async(id:string)=>{await removeOffline(id);onChange()};
  return <div className="offline-sheet"><h2>المحمّل أوفلاين</h2><p className={'muted'+(offlineLeft()<=0?' offline-msg':'')}>باقي لك {arNum(offlineLeft())} من {arNum(OFFLINE.perDay)} اليوم — والحد {arNum(OFFLINE.stored)} ملفات محفوظة في نفس الوقت ({arNum(offlineUsed())} محفوظة توا).</p>
  {st.items.length===0?<p className="muted">مافيش حاجة محمّلة توا. افتح درس وحمّل ملف الـPDF، أو حمّل فيديو من مكتبة الفيديو.</p>:
  <div className="offline-list">{st.items.map(it=><div className="offline-item" key={it.id}><span className="offline-kind">{it.kind==='pdf'?'PDF':'فيديو'}</span><b>{it.title||'درس'}</b><div className="offline-actions"><button className="text-button" onClick={()=>{if(it.kind==='pdf')location.href=(IS_APP?BASE+'/pdfviewer/index.html?f=':BASE+'/pdfviewer/?f=')+encodeURIComponent(it.uri)+'&t='+encodeURIComponent(it.title||'')}}>افتح</button><button className="text-button danger" onClick={()=>del(it.id)}>امسح</button></div></div>)}</div>}
  </div>
}


// ---- production exercises (2.0): the learner writes English, then confirms ----
const normProd=(v:string)=>v.normalize('NFC').replace(/[’‘]/g,"'").replace(/[\u064B-\u0652]/g,'').trim().replace(/\s+/g,' ').replace(/^[.؟!,;:\"«»]+|[.؟!,;:\"«»]+$/g,'').toLowerCase();
const decontract=(v:string)=>v.replace(/\b(i'm|im)\b/g,'i am').replace(/\b(i've|ive)\b/g,'i have').replace(/\b(i'll|ill)\b/g,'i will').replace(/\b(i'd|id)\b/g,'i would').replace(/\b(you're|youre)\b/g,'you are').replace(/\b(we're|were)\b/g,'we are').replace(/\b(they're|theyre)\b/g,'they are').replace(/\b(he's|hes)\b/g,'he is').replace(/\b(she's|shes)\b/g,'she is').replace(/\b(it's|its)\b/g,'it is').replace(/\b(that's|thats)\b/g,'that is').replace(/\b(there's|theres)\b/g,'there is').replace(/\b(let's|lets)\b/g,'let us').replace(/\b(don't|dont)\b/g,'do not').replace(/\b(doesn't|doesnt)\b/g,'does not').replace(/\b(didn't|didnt)\b/g,'did not').replace(/\b(isn't|isnt)\b/g,'is not').replace(/\b(aren't|arent)\b/g,'are not').replace(/\b(wasn't|wasnt)\b/g,'was not').replace(/\b(weren't|werent)\b/g,'were not').replace(/\b(can't|cant)\b/g,'cannot').replace(/\b(won't|wont)\b/g,'will not').replace(/\b(haven't|havent)\b/g,'have not').replace(/\b(hasn't|hasnt)\b/g,'has not');
const normAns=(v:string)=>decontract(normProd(v));
const isRealEnglishWord=(w:string)=>{try{return (words||[]).some((x:any)=>String(x&&x.en||'').toLowerCase().replace(/[^a-z']/g,'').trim()===w)}catch{return false}};
const spellOnly=(v:string)=>v.toLowerCase().replace(/[^a-z]/g,'');
const osa=(a:string,b:string)=>{const m=a.length,n2=b.length;const d:number[][]=Array.from({length:m+1},(_,i)=>[i,...Array(n2).fill(0)]);for(let j=0;j<=n2;j++)d[0][j]=j;for(let i=1;i<=m;i++)for(let j=1;j<=n2;j++){const c=a[i-1]===b[j-1]?0:1;d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+c);if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}return d[m][n2]};

function ProductionStep({title,lessonId,items,fill,speak,onDone}:{title:string;lessonId:string;items:ProductionItem[];fill:(v:any)=>any;speak:(s:string)=>void;onDone:()=>void}){
  const [queue,setQueue]=useState<number[]>(()=>items.map((_,i)=>i));
  const [pos,setPos]=useState(0);
  const [val,setVal]=useState('');
  const [state,setState]=useState<'ask'|'ok'|'near'|'wrong'|'done'>('ask');
  const [round,setRound]=useState<'main'|'remedial'>('main');
  const [tries,setTries]=useState(0);
  const [first,setFirst]=useState<Record<string,'correct'|'near'|'wrong'>>({});
  const item=items[queue[pos]];
  const save=()=>{
    try{
      const key='kalimni:v1:production';
      const all=JSON.parse(localStorage.getItem(key)||'{}');
      const vals=Object.values(first);
      const firstTryCorrect=vals.filter(v=>v==='correct').length;
      const firstTryTotal=Object.keys(first).length;
      all[lessonId]={lessonId,items:first,firstTryCorrect,firstTryTotal,accuracy:firstTryTotal?Math.round((firstTryCorrect/firstTryTotal)*100)/100:0,attempts:((all[lessonId]&&all[lessonId].attempts)||0)+1,updatedAt:Date.now()};
      localStorage.setItem(key,JSON.stringify(all));
    }catch{}
  };
  if(!item||state==='done')return <div className="prod"><h2>{round==='remedial'?'خلصت جولة العلاج ✍️':'كملت الكتابة ✍️'}</h2><p className="prod-acc">دقة المحاولة الأولى: {arNum(Object.values(first).filter(v=>v==='correct').length)} من {arNum(Object.keys(first).length)}</p><button className="primary-btn full" onClick={()=>{save();onDone()}}>كمّل الدرس <ArrowLeft size={16}/></button></div>;
  const check=()=>{
    const given=item.type==='spell'?spellOnly(val):normAns(val);
    const answers=[item.answer,...(item.accepted||[])].map(x=>item.type==='spell'?spellOnly(x):normAns(x));
    const key=item.id;
    const record=(r:'correct'|'near'|'wrong')=>{if(!first[key]){setFirst(f=>({...f,[key]:r}))}};
    if(answers.includes(given)){record('correct');setState('ok');return}
    const close=answers.some(a=>a.length>=4&&osa(given,a)===1)&&!(given.indexOf(' ')>=0?false:isRealEnglishWord(given));
    if(close){record('near');setState('near');return}
    record('wrong');setState('wrong');
  };
  const next=()=>{
    const wrong=state==='wrong';
    const q=[...queue];
    if(wrong)q.push(queue[pos]);
    const np=pos+1;
    setVal('');setTries(0);
    if(np>=q.length){
      setQueue(q);setPos(np);
      const vals=Object.values(first);
      const total=Object.keys(first).length;
      const acc=total?vals.filter(v=>v==='correct').length/total:1;
      if(round==='main'&&acc<0.5){
        const bad=items.map((it,i)=>({it,i})).filter(({it})=>first[it.id]&&first[it.id]!=='correct').map(({i})=>i);
        setRound('remedial');
        setQueue(bad.length?bad:items.map((_,i)=>i));
        setPos(0);setState('ask');
        return;
      }
      setState('done');return;
    }
    setQueue(q);setPos(np);setState('ask');
  };
  return <div className="prod">
    <div className="lesson-modal-top"><span className="tag">اكتب بنفسك</span><span dir="ltr">{arNum(pos+1)} / {arNum(queue.length)}</span></div>
    <h2 className="prod-cue">{item.type==='translate'?item.cue:item.cue}</h2>
    <p className="prod-kind">{item.type==='type_word'?'اكتب الكلمة بالإنجليزي':item.type==='spell'?'تهجّى الكلمة حرف حرف (مثال: c-a-t)':'ترجم الجملة للإنجليزي'}</p>
    {item.type==='spell'&&item.word&&<button className="text-button prod-hear" onClick={()=>speak(item.word||'')}>اسمع الكلمة</button>}
    <input className="prod-input" dir="ltr" lang="en" autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} value={val} disabled={state!=='ask'} onChange={e=>setVal(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&val.trim()){state==='ask'?check():next()}}}/>
    {state==='ask'&&<div className="lesson-actions"><button className="primary-btn full" disabled={!val.trim()} onClick={check}>أكّد</button></div>}
    {state!=='ask'&&<div className={'prod-fb '+(state==='wrong'?'no':state==='near'?'near':'ok')}>
      <b>{state==='ok'?'صح!':state==='near'?'قريب! راجع الإملاء.':'مش صحيح.'}</b>
      {state!=='ok'&&<p>الجواب: <bdi dir="ltr">{item.answer}</bdi></p>}
      <p>{fill(item.why)}</p>
      {state!=='ok'&&item.hint&&<p className="prod-hint">تلميح: {item.hint}</p>}
    </div>}
    {state!=='ask'&&<div className="lesson-actions"><button className="primary-btn full" onClick={next}>التالي <ArrowLeft size={16}/></button></div>}
  </div>;
}


// Nothing external is requested until the learner presses play: the app must open offline.
function LazyMedia({kind,remote,local,onTime}:{kind:'video'|'audio';remote:string;local?:string;onTime?:(t:number)=>void}){
  const [on,setOn]=useState(false);
  const [failed,setFailed]=useState(false);
  const src=local?fileSrc(local):remote;
  if(!on)return <button className="media-start" onClick={()=>setOn(true)}><Play fill="currentColor"/> {kind==='video'?'شغّل الفيديو':'شغّل الصوت'}</button>;
  if(failed)return <p className="video-note media-fail">الفيديو هدا يحتاج اتصال بالنت. جرّب لما يرجع النت، أو حمّله وخليه عندك باش تشوفه من غير نت.</p>;
  return kind==='video'
    ? <video className="video-player" controls autoPlay playsInline preload="none" src={src} onError={()=>{setFailed(true);if(isOffline())announceOffline('video')}} onTimeUpdate={(e)=>onTime&&onTime((e.target as HTMLVideoElement).currentTime)}/>
    : <audio className="video-player" controls autoPlay preload="none" src={src} onError={()=>{setFailed(true);if(isOffline())announceOffline('audio')}}/>;
}
