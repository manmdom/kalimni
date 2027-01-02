'use client';
import {useEffect,useRef,useState} from 'react';
import facts from '../../content/generated/facts.json';
import {startSync,mergeProgress} from './sync';
import {BASE,IS_APP,mediaHref} from './base';
import {isNative,fileSrc,offlineLeft,offlineUsed,offlineFind,readOffline,savePdfOffline,saveVideoOffline,removeOffline,OFFLINE,installLinkHandler,mediaUrl,mediaReady,mediaPrep,notifyUiReady,ensureAudio,refreshOffline,subscribeOffline,nativeLoadProfile,nativeSaveProfile} from './appkit';
import {downloadEpisode,removeEpisode,podcastLocalSrc,podcastSaved} from './podcast-offline';
import { setStatus, setPlayer, getEntry } from '../lib/kalimni/audioStatus';
import { SayBtn } from '../components/kalimni/SayBtn';
import { Calendar, RefreshCw, Layers, CheckCircle2, Home, BookOpen, Headphones, MessageCircle, Library, User, Flame, Zap, ArrowLeft, Play, Check, Volume2, Sun, Moon, Target, Clock, ChevronLeft, Lock, Star, Menu, X, RotateCcw, Mic, Languages, Trophy, FileText, Sparkles, Mail, Camera, Maximize, Download, Minimize, Pause, Square, Settings, LifeBuoy, GraduationCap } from 'lucide-react';
import {levels,placementQuestions,dialogueScenarios,dialogueAr,listeningItems,LevelId} from './curriculum';
import type {VideoItem} from './videos';
import {podcastEpisodes} from './podcasts';
import {checkSlot,checkOpenAnswer} from './grammar';
import {assessSpeech,assessSignal,arSpell,applyAcoustic,applyVosk} from './assess';
import {voskText as runVosk,voskReady,voskDownload,MODEL_MB} from './vosk-check';
import {acousticFor} from './acoustic';
import {audioUrl} from '../lib/kalimni/audio';
import type {Take} from './assess';
import {startNativeSpeech,stopNativeSpeech} from './native-speech';
import {transcribeCloud,cloudFailText} from './web-asr';
import {PronunciationReport} from '../components/kalimni/PronunciationReport';
import {TongueChallenge} from '../components/kalimni/TongueChallenge';
import type {LessonContent} from './lessons';
import {getDailyMissions,claimMission,getDueSrsItems,getSrsMasteredCount,getWordOfDay,recordMissionProgress,addToReviewQueue,rateSrsItem,addMistake as addMistakeRaw,useKalimniStoreVersion,migrateMissionBonusToLegacyXp} from '../lib/kalimni/store';
import {getXp as getStoredXp,readLegacy} from '../lib/kalimni/legacy';
import {lessonIdByTitle} from '../lib/kalimni/content';
import type {ProductionItem} from './production';
import {STREAK_GRACE,nextStreak,shownStreak as shownStreakOf,recordActivity,smartReminderDue,showWebNotification,markSmartShown,askWebPermission,SMART_TEXT} from '../lib/kalimni/engagement';
import {patterns,lessonProduction,lessonContent,words,vocabWords,dataLoaded,dataError,loadData,retryLoadData} from './data';
import {PdfView} from './pdf-view';
import {CertificateCard,prepareSignature} from '../components/kalimni/CertificateCard';
import {ReviewToday} from '../components/kalimni/ReviewToday';
import {WordOfDay} from '../components/kalimni/WordOfDay';
import './k-home.css';
import dynamic from 'next/dynamic';
import {AnimatePresence,m} from 'motion/react';
// مسار الجمل: المنهج الجديد (قوالب جمل) — يتنزّل وقت ما ينفتح، ما يثقلش البداية
const JomalTrack=dynamic(()=>import('../components/kalimni/JomalTrack').then(m=>m.JomalTrack),{ssr:false});
// «جرّب ٦٠ ثانية» (…/#/try): مسار مستقل للزائر الجديد. يتحمّل وقت ما ينفتح بس —
// الجملة والـcanvas والـQR ما يدخلوش في حزمة الرئيسية.
const TrySixty=dynamic(()=>import('../components/kalimni/TrySixty').then(m=>m.TrySixty),{ssr:false});
import './k-screens.css';
import './redesign.css';
import {PrepSection} from '../components/kalimni/PrepSection';
import {react,playFeedback,soundOn,setSoundOn} from '../components/kalimni/feedback';
import {MistakesNotebook} from '../components/kalimni/MistakesNotebook';
import {AiTools} from '../components/kalimni/AiTools';
import {LearnScreen} from '../components/kalimni/LearnScreen';

import {OfflineBanner} from '../components/kalimni/OfflineBanner';
import {announceOffline, guardDownload, isOffline, storedFile} from '../lib/kalimni/offline';
import {MascotClip} from '../components/kalimni/MascotClip';
import {MotionRoot,Screen,Num,EASE} from '../components/kalimni/motionx';
import type {ClipName} from '../components/kalimni/MascotClip';
import {emitMascot,getMascotMoment,MOMENT_MS} from '../components/kalimni/mascotBus';
import type {MascotMoment} from '../components/kalimni/mascotBus';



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
const EmailLine=({email}:{email:string})=><span className="acct-email" dir="ltr">{email.split(/([.@_-])/).map((part,i)=><span key={i}>{part}{part.length===1&&'.@_-'.indexOf(part)>=0?<wbr/>:null}</span>)}</span>;
const daysLabel=(n:number)=>n===0?'أيام':n===1?'يوم واحد':n===2?'يومين':n<=10?'أيام':'يوم';
const perm=(n:number,seed:string)=>{let h=2166136261;for(const ch of seed){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)>>>0}const idx=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){h^=h<<13;h^=h>>>17;h^=h<<5;h>>>=0;const j=h%(i+1);const t=idx[i];idx[i]=idx[j];idx[j]=t}return idx};
const audioSlug=(t:string)=>{const b=new TextEncoder().encode(t);let h=2166136261;for(const x of b){h^=x;h=Math.imul(h,16777619)>>>0}return h.toString(16).padStart(8,'0')};
const sayFallback=(text:string)=>{if('speechSynthesis'in window){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=.82;speechSynthesis.speak(u)}};
const mascotTalk=(on:boolean)=>{try{window.dispatchEvent(new CustomEvent('kalimni:talk',{detail:{on}}))}catch{}};
// every screen reports what just happened here; the hero bubble and the 3D
// character both read it, so the mascot never lags behind the app
const mascotMood=(mood:'happy'|'sad'|'celebrate')=>{react(mood==='sad'?'wrong':mood==='celebrate'?'complete':'correct')};
const addMistake=(m:any)=>{mascotMood('sad');return addMistakeRaw(m)};
// the audio unpacks in the background on first launch: while that runs, a missing file is
// not a failure, so retry a few times before falling back to the browser voice
let audioPrepDone=true;
let currentAudio:HTMLAudioElement|null=null;
const stopAudio=()=>{try{if(currentAudio){currentAudio.pause();currentAudio.currentTime=0;currentAudio=null}}catch{};try{if('speechSynthesis'in window)speechSynthesis.cancel()}catch{}};
const audioCache:Record<string,HTMLAudioElement>={};
const preloadAudio=(text:string)=>{try{const u=mediaUrl('audio',audioSlug(text)+'.mp3');if(audioCache[u])return;const el=new Audio(u);el.preload='auto';audioCache[u]=el;try{el.load()}catch{}}catch{}};
const playOne=(text:string,attempt=0):HTMLAudioElement|undefined=>{if(attempt===0)stopAudio();const au=mediaUrl('audio',audioSlug(text)+'.mp3');const a=audioCache[au]||new Audio(au);a.preload='auto';a.setAttribute('playsinline','');a.setAttribute('webkit-playsinline','');audioCache[au]=a;try{a.currentTime=0}catch{}currentAudio=a;mascotTalk(true);setStatus(text,a.readyState>=3?'playing':'loading',0);
const __ready=()=>{try{if(getEntry(text).s==='loading')setStatus(text,'ready')}catch{}};
a.oncanplaythrough=__ready;a.onloadeddata=__ready;a.onprogress=()=>{try{if(a.buffered.length&&isFinite(a.duration)&&a.duration>0){const b=a.buffered.end(a.buffered.length-1);setStatus(text,Math.min(99,Math.round(b/a.duration*100))>=99?'ready':'loading',Math.min(99,Math.round(b/a.duration*100)))}}catch{}};a.onplaying=()=>setStatus(text,'playing');const retry=()=>{if(!audioPrepDone&&attempt<8){try{ensureAudio()}catch{};setTimeout(()=>{try{playOne(text,attempt+1)}catch{}},600);return true}return false};a.onended=()=>{mascotTalk(false);setStatus(text,'idle')};const noNet=()=>{if(isOffline()){mascotTalk(false);setStatus(text,'error');announceOffline('audio');return true}return false};a.onerror=()=>{if(retry())return;if(noNet())return;mascotTalk(false);setStatus(text,(a.error&&a.error.code===4)?'missing':'error');sayFallback(text)};a.play().catch(()=>{if(retry())return;if(noNet())return;mascotTalk(false);setStatus(text,'error');sayFallback(text)});return a};
const speak=(text:string)=>{try{playOne(text)}catch{sayFallback(text)}};setPlayer(speak);
const speakSeq=(lines:string[])=>{stopAudio();let i=0;const next=()=>{if(i>=lines.length){mascotTalk(false);currentAudio=null;return}const a=new Audio(mediaUrl('audio',audioSlug(lines[i])+'.mp3'));currentAudio=a;i++;mascotTalk(true);a.onended=next;a.onerror=()=>{if(!audioPrepDone){setTimeout(next,400);return}next()};a.play().catch(()=>{setTimeout(next,300)})};next()};

const HASH_TAB:Record<string,string>={'':'dashboard','home':'dashboard','jomal':'jomal','try':'try','lessons':'learn','lesson':'learn','word':'vocabulary','words':'vocabulary','video':'videos','podcast':'podcasts','tongue':'tongue','tongue-twister':'tongue','challenge':'tongue','achievement':'achievements','learn':'learn','prep':'prep','preparatory':'prep','vocab':'vocabulary','vocabulary':'vocabulary','patterns':'patterns','listening':'listening','dialogues':'dialogues','videos':'videos','placement':'placement','achievements':'achievements','podcasts':'podcasts','tools':'aitools','aitools':'aitools'};
const nav=[['الرئيسية','dashboard',Home],['مسار التعلّم','learn',BookOpen],['الإعدادي','prep',GraduationCap],['المفردات','vocabulary',Library],['الأنماط','patterns',Languages],['الاستماع','listening',Headphones],['المحادثة','dialogues',MessageCircle],['أدوات الذكاء','aitools',Sparkles],['مكتبة الفيديو','videos',Play],['البودكاست','podcasts',Volume2],['تحدي اللهجة','tongue',Mic],['تحديد المستوى','placement',Target],['إنجازاتك','achievements',Trophy]] as const;
const lessons=[{n:'هلا بيك',sub:'التحيات والتعارف',level:'A0',time:'5 د',type:'درس تفاعلي',done:true},{n:'من أنا؟',sub:'الضمائر وفعل be',level:'A0',time:'8 د',type:'قواعد',done:false},{n:'في المقهى',sub:'اطلب قهوتك بالإنجليزي',level:'A1',time:'6 د',type:'موقف واقعي',done:false},{n:'يومي العادي',sub:'المضارع البسيط',level:'A1',time:'10 د',type:'قواعد',done:false}];
const learnerRank=(lv:string|null|undefined):string=>{if(!lv)return 'متعلّم جديد';if(lv==='A0'||lv==='A1')return 'متعلّم مبتدئ';if(lv==='A2'||lv==='B1')return 'متعلّم متوسّط';return 'متعلّم متقدّم'};
export default function App(){useKalimniStoreVersion();const [mascotMoment,setMascotMoment]=useState<MascotMoment|null>(null);const [rdPractice,setRdPractice]=useState('');const [rdFeed,setRdFeed]=useState('');const [rdSound,setRdSound]=useState(true);useEffect(()=>{setRdSound(soundOn());const t=setTimeout(()=>react('greet'),700);return()=>clearTimeout(t)},[]);const [importGate,setImportGate]=useState(false);const [offlineTick,setOfflineTick]=useState(0);const [mounted,setMounted]=useState(false);// every open and every return to the foreground reports activity: the app keeps the clock natively,
// the site keeps it in localStorage (../lib/kalimni/engagement decides, this only delivers)
const reportActivity=()=>{recordActivity()};
useEffect(()=>{setMounted(true);installLinkHandler();if(isNative())refreshOffline();// site only, and before activity is recorded: the app's own alarm handles this natively. One
// notice per absence; if the browser will not show a notification, the page says it instead.
if(!isNative()&&smartReminderDue()){(async()=>{let ok=false;try{ok=await showWebNotification(SMART_TEXT.title,SMART_TEXT.body)}catch{}markSmartShown();if(!ok)setComeback(true)})()}
reportActivity();const onVis=()=>{if(isNative()&&document.visibilityState==='visible'){refreshOffline();reportActivity()}};
document.addEventListener('visibilitychange',onVis);window.addEventListener('focus',onVis);const un=subscribeOffline(()=>setOfflineTick(t=>t+1));return()=>{document.removeEventListener('visibilitychange',onVis);window.removeEventListener('focus',onVis);un()}},[]);const [prep,setPrep]=useState<{audio:boolean;started:boolean;pct:number}|null>(null);useEffect(()=>{if(!isNative())return;let alive=true;try{const n:any=(window as any).KalimniNative;n&&n.log&&n.log('boot step: app mounted')}catch{}const first=mediaPrep();audioPrepDone=first.audio;setPrep({audio:first.audio,started:first.started,pct:first.pct});requestAnimationFrame(()=>requestAnimationFrame(()=>{try{notifyUiReady()}catch{}try{const n:any=(window as any).KalimniNative;n&&n.log&&n.log('boot ok')}catch{}// the audio unpacks on its own 2s after the first frame: off the boot path, ready before it is needed
setTimeout(()=>{try{ensureAudio();const n:any=(window as any).KalimniNative;n&&n.log&&n.log('audio unpack scheduled')}catch{}},2000);}));const t=setInterval(()=>{const st=mediaPrep();audioPrepDone=st.audio;if(!alive)return;setPrep({audio:st.audio,started:st.started,pct:st.pct});if(st.audio)clearInterval(t)},500);return()=>{alive=false;clearInterval(t)}},[]);const [tab,setTab]=useState('dashboard'),[xp,setXp]=useState(0),[streak,setStreak]=useState(0),[done,setDone]=useState<string[]>([]),[modal,setModal]=useState(''),[dark,setDark]=useState(false),[wordIndex,setWordIndex]=useState(0),[vocabLevel,setVocabLevel]=useState(''),[certName,setCertName]=useState(''),[openLevels,setOpenLevels]=useState<string[]>([]),[sitDone,setSitDone]=useState<string[]>([]),[sitXp,setSitXp]=useState<string[]>([]),[hw,setHw]=useState<Record<string,{score:number;passed:boolean;attempts:number;remPassed?:boolean;remAttempts?:number}>>({}),[lastLesson,setLastLesson]=useState(''),[flipped,setFlipped]=useState(false),[quiz,setQuiz]=useState(0),[quizAnswer,setQuizAnswer]=useState(''),[name,setName]=useState('صديقي'),[onboard,setOnboard]=useState(false),[mobileOpen,setMobileOpen]=useState(false),[level,setLevel]=useState<LevelId|null>(null),[levelAt,setLevelAt]=useState(0),[placementAt,setPlacementAt]=useState(0),[placementScore,setPlacementScore]=useState(0),[placementFinished,setPlacementFinished]=useState(false),[placementAnswer,setPlacementAnswer]=useState<number|null>(null),[placementLocked,setPlacementLocked]=useState(false),[selectedLevel,setSelectedLevel]=useState<LevelId>('A0'),[reviewDue,setReviewDue]=useState<Record<string,number>>({}),[dailyMin,setDailyMin]=useState(0),[lastDay,setLastDay]=useState(''),[today,setToday]=useState(''),[toast,setToast]=useState(''),[awarded,setAwarded]=useState(true),[placementList,setPlacementList]=useState<number[]>(placementQuestions.map((_,i)=>i)),[placementPer,setPlacementPer]=useState<number[]>([0,0,0,0,0,0]),[placementIndex,setPlacementIndex]=useState(0),[goalMin,setGoalMin]=useState(20),[goalAlt,setGoalAlt]=useState(0),[goalAltDay,setGoalAltDay]=useState(''),[weekLog,setWeekLog]=useState<Record<string,{l:number;w:number;m:number}>>({}),[nameGate,setNameGate]=useState(false),[gateName,setGateName]=useState(''),[levelDone,setLevelDone]=useState<string[]>([]),[learned,setLearned]=useState<string[]>([]),[listenDone,setListenDone]=useState<string[]>([]),[dailyDay,setDailyDay]=useState(''),[dataTick,setDataTick]=useState(0),[reminderOn,setReminderOn]=useState(false),[reminderTime,setReminderTime]=useState(''),[comeback,setComeback]=useState(false),[gateStep,setGateStep]=useState(0),[account,setAccount]=useState<{type:string;email?:string;pw?:string;uid?:string;verified?:boolean;skipped?:boolean}|null>(null),[syncInfo,setSyncInfo]=useState<{state:string;at:number|null}>({state:'off',at:null}),[verifyNote,setVerifyNote]=useState(''),[avatar,setAvatar]=useState(''),[signupOpen,setSignupOpen]=useState(false),[signupMode,setSignupMode]=useState<'choose'|'email'|'signin'|'verify'>('choose'),[signupEmail,setSignupEmail]=useState(''),[signupPass,setSignupPass]=useState(''),[signupErr,setSignupErr]=useState(''),[introDone,setIntroDone]=useState(false),[levelPrompt,setLevelPrompt]=useState(false),[signupBusy,setSignupBusy]=useState(false),[pkey,setPkey]=useState<number[]|null>(null);
const [pdfOpen,setPdfOpen]=useState<{url:string;title:string}|null>(null);
const [podFocus,setPodFocus]=useState('');
const [heroArtFailed,setHeroArtFailed]=useState(false);
const modalRef=useRef<HTMLDivElement|null>(null);
// أثناء خروج النافذة المحتوى يبقى على آخر قيمة: لو قرا modal الفاضي كان يتبدّل لنافذة ثانية قبل ما يختفي.
const [modalKeep,setModalKeep]=useState('');
useEffect(()=>{if(modal)setModalKeep(modal)},[modal]);
const lastFocus=useRef<HTMLElement|null>(null);
const dialogLabel=modalKeep.startsWith('lesson:')?'درس: '+modalKeep.slice(7):modalKeep.startsWith('dialogue:')?'حوار: '+modalKeep.slice(9):modalKeep.startsWith('homework:')?'واجب: '+modalKeep.slice(9):modalKeep.startsWith('cert:')?'شهادة '+modalKeep.slice(5):modalKeep.startsWith('levelup:')?'مستوى جديد':modalKeep.startsWith('openlevel:')?'فتح المستوى':modalKeep==='profile'?'حسابي':modal==='stats'?'تقدّمك':modal==='mistakes'?'دفتر الأخطاء':modal==='offline'?'المحمّل أوفلاين':modal==='review'?'مراجعة اليوم':modal==='wordquiz'?'اختبر نفسك':modal==='goal'?'هدفك اليومي':modal==='done'?'تم':'نافذة';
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
  const fromHash=()=>{const h=location.hash.replace(/^#\/?/,'');const known=HASH_TAB[h];if(h&&!known){try{history.replaceState(null,'','#/')}catch{}setToast('الصفحة اللي طلبتها ماكو — رجعناك للرئيسية.')}setTab(known||'dashboard')};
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
try{const d=JSON.parse(localStorage.getItem('kalimni')||'{}');if(d.xp)setXp(d.xp);try{const lx=getStoredXp();if(typeof lx==='number'&&lx>(d.xp||0))setXp(lx)}catch{}if(d.done)setDone(d.done);if(d.name)setName(d.name);if(d.streak)setStreak(d.streak);if(d.level)setLevel(d.level);if(typeof d.levelAt==='number')setLevelAt(d.levelAt);if(d.dailyDay!==undefined&&d.dailyDay!==dayKey(0)){setDailyMin(0)}else if(typeof d.dailyMin==='number')setDailyMin(d.dailyMin);if(d.dailyDay)setDailyDay(d.dailyDay);if(typeof d.goalMin==='number')setGoalMin(d.goalMin);if(d.weekLog)setWeekLog(d.weekLog);if(IS_APP&&!localStorage.getItem('kalimni'))setImportGate(true);if(!d.name||d.name==='صديقي')setNameGate(true);if(typeof d.goalAlt==='number')setGoalAlt(d.goalAlt);if(d.goalAltDay)setGoalAltDay(d.goalAltDay);if(d.levelDone)setLevelDone(d.levelDone);if(d.learned)setLearned(d.learned);if(d.listenDone)setListenDone(d.listenDone);if(d.reviewDue)setReviewDue(d.reviewDue);if(d.openLevels)setOpenLevels(d.openLevels);if(d.certName)setCertName(d.certName);if(d.account)setAccount(d.account);if(d.avatar)setAvatar(d.avatar);if(d.introDone)setIntroDone(true);if(!d.account)setSignupOpen(true);if(d.account&&!d.introDone)setLevelPrompt(true);if(d.sitDone)setSitDone(d.sitDone);if(d.sitXp)setSitXp(d.sitXp);if(d.hw)setHw(d.hw);if(typeof d.dark==='boolean')setDark(d.dark);if(d.lastDay)setLastDay(d.lastDay)}catch{}hydrated.current=true;try{const moved=migrateMissionBonusToLegacyXp();if(moved>0)setXp(getStoredXp())}catch{};},[]);
useEffect(()=>{let alive=true;loadData().then(()=>{if(alive)setDataTick(t=>t+1)}).catch(()=>{});return()=>{alive=false}},[]);
useEffect(()=>{try{const n:any=(window as any).KalimniNative;if(n&&typeof n.setDark==='function')n.setDark(!!dark)}catch{}},[dark]);
// No default hour: a daily reminder only exists once the learner picks a time. Calling this with
// an empty time switches it off instead of quietly arming 20:00.
const applyReminder=(on:boolean,time:string)=>{const wanted=on&&/^\d{1,2}:\d{2}$/.test(time);setReminderOn(wanted);setReminderTime(time);const parts=time.split(':');const h=Number(parts[0])||0,m=Number(parts[1])||0;try{localStorage.setItem('kalimni:reminder',JSON.stringify({on,h,m}))}catch{}try{const n:any=(window as any).KalimniNative;if(n&&typeof n.setReminder==='function')n.setReminder(h,m,wanted)}catch{}};
useEffect(()=>{try{const r=JSON.parse(localStorage.getItem('kalimni:reminder')||'{}');const h=typeof r.h==='number'?r.h:null,m=typeof r.m==='number'?r.m:0;setReminderTime(h===null?'':String(h).padStart(2,'0')+':'+String(m).padStart(2,'0'));setReminderOn(!!r.on&&h!==null);const n:any=(window as any).KalimniNative;if(r.on&&h!==null&&n&&typeof n.setReminder==='function')n.setReminder(h,m,true)}catch{}},[]);
useEffect(()=>{(async()=>{try{const d=JSON.parse(localStorage.getItem('kalimni')||'{}');const acc=d&&d.account;if(!acc||!acc.uid)return;const fb=await getFirebase();fb.auth().onAuthStateChanged((u:any)=>{if(u&&u.uid===acc.uid){const ok=(acc.type==='google')||!!u.emailVerified;setAccount({...acc,verified:ok});if(ok){try{beginSync(u.uid)}catch{}}else if(!acc.skipped){setSignupOpen(true);setSignupMode('verify')}}})}catch{}})()},[]);
useEffect(()=>{if(!mobileOpen)return;const y=window.scrollY||0;const b=document.body;const prev={position:b.style.position,top:b.style.top,left:b.style.left,right:b.style.right,width:b.style.width,overflow:b.style.overflow};b.classList.add('nav-lock');b.style.position='fixed';b.style.top=(-y)+'px';b.style.left='0';b.style.right='0';b.style.width='100%';b.style.overflow='hidden';return()=>{b.classList.remove('nav-lock');b.style.position=prev.position;b.style.top=prev.top;b.style.left=prev.left;b.style.right=prev.right;b.style.width=prev.width;b.style.overflow=prev.overflow;window.scrollTo(0,y)}},[mobileOpen]);
useEffect(()=>{if(!hydrated.current)return;const json=JSON.stringify({xp,done,name,streak,level,levelAt,reviewDue:{...reviewDue,...readLegacy().reviewDue},dailyMin,lastDay,goalMin,levelDone,learned,listenDone,dailyDay,hw,dark,openLevels,certName,goalAlt,goalAltDay,weekLog,sitDone,sitXp,account,avatar,introDone});localStorage.setItem('kalimni',json);try{if(account&&account.uid&&syncRef.current)syncRef.current.push({xp,done,name,streak,level,levelAt,reviewDue,dailyMin,lastDay,goalMin,levelDone,learned,listenDone,dailyDay,hw,openLevels,certName,weekLog,sitDone,sitXp,avatar,introDone,account})}catch{}if(IS_APP){const dump:Record<string,string>={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.indexOf('kalimni')===0)dump[k]=localStorage.getItem(k)||''}nativeSaveProfile(JSON.stringify({v:2,keys:dump}))}},[xp,done,name,streak,level,levelAt,reviewDue,dailyMin,lastDay,goalMin,levelDone,learned,listenDone,dailyDay,hw,dark,openLevels,certName,goalAlt,goalAltDay,weekLog,sitDone,sitXp,account,avatar,introDone]);
useEffect(()=>{if(level)setVocabLevel(prev=>prev||level)},[level]);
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
// بوّابة المستوى: نفس القاعدة اللي تتسكّر بيها الدروس بالضبط — مستوى سابق مكمّل (دروس + واجب)،
// ولا مستوى مفتوح بيد المتعلم، ولا مستوى مراجعة تحت مستواك الحالي. مكتبة الفيديو والبودكاست
// تتبع نفس البوّابة، فما ينفتح محتوى مستوى قبل دروسه.
const levelOpen=(lid:string):boolean=>{
  const li=levels.findIndex(x=>x.id===lid);
  if(li<0)return false;
  if(openLevels.includes(lid))return true;
  const startIndex=level?levels.findIndex(x=>x.id===level):0;
  if(li<startIndex)return true;
  const hwOK=(t:string)=>!!(hw[t]&&(hw[t].passed||hw[t].remPassed));
  return levels.slice(startIndex,li).every(prev=>prev.lessons.every(x=>done.includes(x.title)&&hwOK(x.title)));
};
const LOCKED_LEVEL_MSG='المستوى هذا مسكّر توه — كمّل دروس المستوى اللي قبله وحدة وحدة وينفتح';
const levelStatus=(lid:string)=>{const lv=levels.find(l=>l.id===lid);if(!lv)return null;const titles=lv.lessons.map(x=>x.title);const lessonsDone=titles.filter(t=>done.includes(t)).length;const allLessons=lessonsDone===titles.length;const hwPassed=titles.filter(t=>hw&&hw[t]&&hw[t].passed).length;const allHomework=titles.every(t=>hw&&hw[t]&&hw[t].passed);return {lv,titles,lessonsDone,total:titles.length,allLessons,hwPassed,allHomework,eligible:allLessons&&allHomework};};
const finish=(id:string)=>{const isNew=!done.includes(id);if(isNew)react('complete');const newDone=isNew?[...done,id]:done;if(isNew){setDone(newDone);setDailyMin(Math.min(goalMin,dailyMin+8));setDailyDay(dayKey(0))}setAwarded(isNew);setLastLesson(id);markActive();const lv=levels.find(l=>l.lessons.some(x=>x.title===id));const lvTitles=lv?lv.lessons.map(x=>x.title):[];const lvLessonsAll=!!lv&&lvTitles.every(x=>newDone.includes(x));const lvHwAll=!!lv&&lvTitles.every(x=>hw&&hw[x]&&hw[x].passed);const lvFinished=!!lv&&isNew&&lvLessonsAll&&lvHwAll&&!levelDone.includes(lv.id);if(isNew){setXp(v=>v+25);recordMissionProgress('complete-lesson');bumpWeek('l',1);bumpWeek('m',8);try{const c=lessonContent[id];if(c){(c.words||[]).forEach((w:any)=>addToReviewQueue({kind:'word',id:w.en,front:w.en,back:w.ar} as any));(c.patterns||[]).forEach((p:any)=>addToReviewQueue({kind:'pattern',id:p.en,front:p.en,back:p.ar,example:p.use} as any));(lessonProduction[id]||[]).filter((x:any)=>x.type==='translate').forEach((x:any)=>addToReviewQueue({kind:'speak',id:x.answer,front:x.answer,back:x.cue} as any))}}catch{}}if(lvFinished){react('achievement');setLevelDone([...levelDone,lv.id]);setXp(v=>v+125);setModal('cert:'+lv.id+':fresh')}else{if(lv&&lvLessonsAll&&!lvHwAll&&!levelDone.includes(lv.id)){setToast('باقي واجبات المستوى عشان تنفتح الشهادة')}setModal('done')}};
const flat=levels.flatMap(lv=>lv.lessons.map(l=>({...l,lv:lv.id})));
const myLevelId=(level||levels[0].id) as string;const myLevelLessons=flat.filter(l=>l.lv===myLevelId);const nextUp=(myLevelLessons.find(l=>!done.includes(l.title))||myLevelLessons[0]||flat.find(l=>!done.includes(l.title))||flat[0]);
const shownStreak=shownStreakOf(lastDay,streak);
const shuffleIdx=()=>placementQuestions.map((_,i)=>i).sort((a,b)=>placementQuestions[a].level-placementQuestions[b].level);
const startPlacement=async()=>{setPlacementList(shuffleIdx());setPlacementAt(0);setPlacementScore(0);setPlacementPer([0,0,0,0,0,0]);setPlacementAnswer(null);setPlacementFinished(false);// مفتاح الإجابات ماشي في حزمة الصفحة: نحمّلوه وقت ما يبدا الاختبار بس (ملف منفصل)
if(!pkey){try{const m=await import('./placement-key');setPkey(m.placementKey)}catch{}}};
const curQ=placementQuestions[placementList[placementAt]]||placementQuestions[0];const curCorrect=pkey?pkey[placementList[placementAt]]:-1;const placementTotal=levels.map((_,i)=>placementQuestions.filter(q=>Math.min(q.level,levels.length-1)===i).length);
const answerPlacement=()=>{if(placementAnswer===null||!pkey)return;const correctIdx=pkey[placementList[placementAt]];const ok=placementAnswer===correctIdx;if(!ok)addMistake({source:'placement-test',lessonId:'placement-'+placementAt,lessonTitle:'تحديد المستوى',question:curQ.q,userAnswer:curQ.opts[placementAnswer]||'',correctAnswer:curQ.opts[correctIdx]||'',explanation:curQ.skill||''});const per=[...placementPer];const ql=Math.min(curQ.level,levels.length-1);if(ok)per[ql]=per[ql]+1;setPlacementPer(per);setPlacementScore(placementScore+(ok?1:0));setPlacementAnswer(null);setPlacementLocked(false);if(placementAt===placementQuestions.length-1){const passed=(i:number)=>placementTotal[i]>0&&per[i]>=Math.ceil(placementTotal[i]*0.6);let idx=0;for(let i=0;i<levels.length;i++){if(passed(i))idx=Math.min(i+1,levels.length-1);else break}const acc=(placementScore+(ok?1:0))/Math.max(1,placementQuestions.length);if(acc<0.5)idx=0;if(idx>0&&per[0]<2)idx=Math.min(idx,1);idx=Math.max(0,Math.min(levels.length-1,idx));setPlacementIndex(idx);setSelectedLevel(levels[idx].id);setPlacementFinished(true);setIntroDone(true);chooseLevel(levels[idx].id)}else setPlacementAt(placementAt+1)};
const shownXp=xp;const offlinePdfIds=readOffline().items.filter(i=>i.kind==='pdf').map(i=>i.id);
const vocabList=vocabLevel?words.filter(w=>w.level===vocabLevel):words;const current=vocabList[wordIndex%vocabList.length]||words[0];const scheduleItem=(kind:'w'|'p'|'s',en:string,back:string,quality:number)=>{const rating=quality<2?'hard':quality===2?'good':'easy';const item={kind:(kind==='w'?'word':kind==='s'?'speak':'pattern') as 'word'|'pattern'|'speak',id:en,front:en,back};addToReviewQueue(item);rateSrsItem(item,rating);recordMissionProgress('review-words');if(quality>=2){setXp(v=>v+2);markActive();if(kind==='w'&&!learned.includes(en)){setLearned([...learned,en]);recordMissionProgress('learn-words');bumpWeek('w',1)}}};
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
const missionIconNode=(t:string)=>t==='complete-lesson'?<BookOpen size={17}/>:t==='review-words'?<RefreshCw size={17}/>:t==='learn-words'?<Layers size={17}/>:t==='listening-exercises'?<Headphones size={17}/>:t==='correct-answers'?<CheckCircle2 size={17}/>:<Mic size={17}/>;
const missionDesc=(t:string)=>t==='complete-lesson'?'كمّل درس واحد كامل':t==='review-words'?'راجع الكلمات المستحقة عليك':t==='learn-words'?'تعلّم كلمات جديدة':t==='listening-exercises'?'تمرين استماع واحد':t==='correct-answers'?'جاوب صح على أسئلة الدرس':'اتكلم بصوت عالي';
const speakAr=(en:string)=>{for(const kk of Object.keys(lessonProduction)){const it=(lessonProduction as any)[kk].find((x:any)=>x.answer===en);if(it)return it.cue as string}return ''};
const FIREBASE_CONFIG={apiKey:'AIzaSyBcc9F1EpqnPdizN4T61lUl9r1WMRgH5Gs',authDomain:'kalimni-ceaa6.firebaseapp.com',projectId:'kalimni-ceaa6',storageBucket:'kalimni-ceaa6.firebasestorage.app',messagingSenderId:'783592897722',appId:'1:783592897722:web:7a1a8e4ad81bfafe0e9683'};
const loadScript=(src:string)=>new Promise<void>((res,rej)=>{const sc=document.createElement('script');sc.src=src;sc.async=true;sc.onload=()=>res();sc.onerror=()=>rej(new Error('script'));document.head.appendChild(sc)});
const getFirebase=async()=>{const w:any=window as any;if(w.__kalimniFb)return w.__kalimniFb;await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js');await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js');const fb=w.firebase;if(!fb)throw new Error('no-firebase');if(!fb.apps.length)fb.initializeApp(FIREBASE_CONFIG);w.__kalimniFb=fb;return fb};
const authMsg=(e:any)=>{const c=String((e&&e.code)||'');const m:Record<string,string>={'auth/invalid-email':'الإيميل ما يبانش صحيح.','auth/user-not-found':'ما فيهش حساب بهذا الإيميل — جرّب «أنشئ الحساب».','auth/wrong-password':'كلمة السر غلط.','auth/invalid-credential':'الإيميل ولا كلمة السر غلط.','auth/email-already-in-use':'الإيميل مستعمل من قبل — دوس «عندي حساب».','auth/weak-password':'كلمة السر ضعيفة — 6 حروف على الأقل.','auth/popup-closed-by-user':'سكّرت نافذة جوجل قبل ما تكمّل.','auth/popup-blocked':'المتصفح منع نافذة جوجل — جرّب مرة ثانية.','auth/network-request-failed':'ما فيهش نت توا — جرّب لما يرجع.','auth/unauthorized-domain':'النطاق هذا مش مصرّح في Firebase.','auth/operation-not-allowed':'تسجيل جوجل مش مفعّل.','auth/too-many-requests':'محاولات هلبا — استنى شوية وجرّب.'};return m[c]||('ما قدرناش نكمّل — '+c)};
const afterAuth=(u:any)=>{const isG=!!(u.providerData&&u.providerData[0]&&u.providerData[0].providerId==='google.com');const ok=isG||!!u.emailVerified;const acc:any={type:isG?'google':'email',email:u.email||'',uid:u.uid,verified:ok};setAccount(acc);try{if(u.displayName&&(!name||name==='صديقي'||name.trim().length<=2))setName(u.displayName)}catch{}if(u.photoURL)setAvatar(u.photoURL);if(ok){setSignupOpen(false);setSignupMode('choose');setSignupErr('');setSignupPass('');setNameGate(false);if(!introDone)setLevelPrompt(true);setToast('أهلاً بيك!');try{beginSync(u.uid)}catch{}}else{setSignupMode('verify');setSignupErr('');setVerifyNote('');if(u.email)setSignupEmail(u.email);setToast('حسابك جاهز — باقي تأكيد الإيميل')}};
const googleSignIn=async()=>{setSignupErr('');setSignupBusy(true);try{const fb=await getFirebase();const p=new fb.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});const r=await fb.auth().signInWithPopup(p);afterAuth(r.user)}catch(e:any){setSignupErr(authMsg(e))}finally{setSignupBusy(false)}};
const emailAuth=async(mode:'signup'|'signin')=>{setSignupErr('');const em=signupEmail.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)){setSignupErr('الإيميل ما يبانش صحيح — مثال: ali@example.com');return}if(signupPass.length<6){setSignupErr('كلمة السر لازم 6 حروف على الأقل');return}setSignupBusy(true);try{const fb=await getFirebase();const au=fb.auth();const r=mode==='signup'?await au.createUserWithEmailAndPassword(em,signupPass):await au.signInWithEmailAndPassword(em,signupPass);if(mode==='signup'){try{await r.user.sendEmailVerification()}catch{}}afterAuth(r.user)}catch(e:any){setSignupErr(authMsg(e))}finally{setSignupBusy(false)}};
const resetPassword=async()=>{const em=signupEmail.trim();if(!em){setSignupErr('اكتب إيميلك الأول وبعدين دوس «نسيت كلمة السر».');return}setSignupBusy(true);try{const fb=await getFirebase();await fb.auth().sendPasswordResetEmail(em);setSignupErr('بعتنا رابط تغيير كلمة السر على '+em+' — شوف بريدك.')}catch(e:any){setSignupErr(authMsg(e))}finally{setSignupBusy(false)}};
const syncRef=useRef<any>(null);
const localRef=useRef<any>(null);
const chooseLevel=(id:LevelId)=>{const t=Date.now();setLevel(id);setLevelAt(t);try{syncRef.current?.push({...localRef.current,level:id,levelAt:t})}catch{}};
const applyRemoteProgress=(p:any)=>{if(!p)return;try{if(typeof p.xp==='number')setXp(p.xp);if(typeof p.streak==='number')setStreak(p.streak);if(typeof p.levelAt==='number')setLevelAt(p.levelAt);if(p.level)setLevel(p.level);if(p.done)setDone(p.done);if(p.learned)setLearned(p.learned);if(p.listenDone)setListenDone(p.listenDone);if(p.levelDone)setLevelDone(p.levelDone);if(p.sitDone)setSitDone(p.sitDone);if(p.sitXp)setSitXp(p.sitXp);if(p.openLevels)setOpenLevels(p.openLevels);if(p.hw)setHw(p.hw);if(p.reviewDue)setReviewDue(p.reviewDue);if(p.weekLog)setWeekLog(p.weekLog);if(p.name)setName(p.name);if(p.avatar)setAvatar(p.avatar);if(p.certName)setCertName(p.certName);if(p.goalMin)setGoalMin(p.goalMin);if(typeof p.dailyMin==='number')setDailyMin(p.dailyMin);if(p.lastDay)setLastDay(p.lastDay);if(p.dailyDay)setDailyDay(p.dailyDay);if(p.introDone)setIntroDone(true);if(p.account)setAccount(p.account)}catch{}};
const beginSync=async(uid:string)=>{if(!uid)return;try{const fb=await getFirebase();try{syncRef.current&&syncRef.current.stop()}catch{}syncRef.current=await startSync(fb,uid,()=>(localRef.current||{}),(p:any)=>applyRemoteProgress(p),(st:string,at?:number)=>setSyncInfo({state:st,at:at||null}))}catch{setSyncInfo({state:'error',at:null})}};
const onAvatarFile=async(e:any)=>{const f=e.target.files&&e.target.files[0];try{e.target.value=''}catch{}if(!f)return;try{const url=await new Promise<string>((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(String(fr.result));fr.onerror=rej;fr.readAsDataURL(f)});const img=await new Promise<HTMLImageElement>((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=url});const S=200;const cv=document.createElement('canvas');cv.width=S;cv.height=S;const cx=cv.getContext('2d');if(!cx)throw 0;const m=Math.min(img.width,img.height);cx.drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,0,0,S,S);setAvatar(cv.toDataURL('image/jpeg',.86));setToast('تبدّلت صورتك')}catch{setToast('ما قدرناش نقراو الصورة — جرّب صورة ثانية')}};
const sendVerifyEmail=async()=>{setVerifyNote('');try{const fb=await getFirebase();const u=fb.auth().currentUser;if(!u){setVerifyNote('ما لقيناش حساب مفتوح — ارجع وسجّل من جديد.');return}await u.sendEmailVerification();setVerifyNote('بعثنا رابط جديد على '+((u.email)||'إيميلك')+' — شوف بريدك (ومجلد السبام).')}catch(e:any){setVerifyNote(authMsg(e))}};
const checkVerified=async()=>{setVerifyNote('');try{const fb=await getFirebase();const u=fb.auth().currentUser;if(!u){setVerifyNote('ما لقيناش حساب مفتوح — ارجع وسجّل من جديد.');return}await u.reload();if(u.emailVerified){setAccount({type:'email',email:u.email||'',uid:u.uid,verified:true});setSignupOpen(false);setSignupMode('choose');setToast('اتأكد إيميلك — تقدّمك توا يتحفظ في حسابك');try{beginSync(u.uid)}catch{}}else{setVerifyNote('الإيميل بعدو مش مؤكد — افتح الرابط اللي بعثناه وجرّب توا.')}}catch(e:any){setVerifyNote(authMsg(e))}};
const signOutNow=async()=>{try{const fb=await getFirebase();try{syncRef.current&&syncRef.current.stop()}catch{}syncRef.current=null;await fb.auth().signOut()}catch{}setSyncInfo({state:'off',at:null});setAccount({type:'guest'});setSignupOpen(false);setSignupMode('choose');setVerifyNote('');setToast('خرجت من الحساب — تقدّمك باقي في هذا الجهاز')};
const finishSignup=(acc:{type:string;email?:string;pw?:string})=>{setAccount(acc);setSignupOpen(false);setSignupMode('choose');setSignupErr('');setSignupPass('');if(!introDone)setLevelPrompt(true)};
const content=()=>{if(tab==='placement')return <><Heading title={placementFinished?'نتيجة تحديد المستوى':'اختبار تحديد المستوى'} subtitle={placementFinished?'هدا مستواك حسب إجاباتك — اتحفظ في حسابك. تقدر تبدأ من مستوى أقل لو تبي تراجع.':''+arNum(placementQuestions.length)+' سؤالاً من السهل للصعب. جاوب على اللي تعرفه باش نحدد بداية مناسبة.'}/>{placementFinished?<div className="placement-result"><span className="tag tag-ok"><Check size={12}/> تم تحديد مستواك</span><div className="result-level">{levels[placementIndex].id}</div><h2>مستواك: {levels[placementIndex].id} — {levels[placementIndex].name}</h2><p>إجابات صحيحة: {arNum(placementScore)} من {arNum(placementQuestions.length)} · {levels.map((lv,i)=>lv.id+' '+arNum(placementPer[i])+'/'+arNum(placementTotal[i])).join(' · ')}</p><p className="muted">المستوى اتحفظ في حسابك، والرئيسية والمفردات والفيديوهات صاروا يعرضوا محتوى {levels[placementIndex].id}. تقدر تختار تبدأ من الأول، وتبدّل مستواك وقت ما تحب من «حسابي».</p><div className="result-actions"><button className="primary-btn" onClick={()=>{setTab('learn')}}>يلا نبدأ من {levels[placementIndex].id} <ArrowLeft size={16}/></button><button className="text-button result-alt" onClick={()=>{chooseLevel(levels[0].id);setTab('learn');setToast('مستواك: '+levels[0].id+' — بنبدأ من الأول')}}>أفضّل أبدأ من {levels[0].id} (من الأول)</button></div><button className="text-button" onClick={startPlacement}>عاود الاختبار</button></div>:<><div className="placement-count">السؤال {arNum(placementAt+1)} من {arNum(placementQuestions.length)}<div className="mini-progress"><i style={{width:`${(placementAt+1)/placementQuestions.length*100}%`}}/></div></div><div className="quiz-card placement-card"><span className="tag">{curQ.skill} · {levels[Math.min(curQ.level,levels.length-1)].id}</span><h2 dir="ltr">{curQ.q}</h2>{(()=>{const ord=perm(curQ.opts.length,'pl|'+placementAt+'|'+curQ.q);return ord.map(real=><button key={real} disabled={placementLocked} className={'answer-option '+(placementLocked?(real===curCorrect?'correct':(placementAnswer===real?'wrong':'')):(placementAnswer===real?'picked':''))} onClick={()=>{if(!placementLocked)setPlacementAnswer(real)}} dir="auto">{curQ.opts[real]}</button>)})()}<button className="primary-btn full" disabled={placementAnswer===null} onClick={()=>{if(!placementLocked){setPlacementLocked(true);return}answerPlacement()}}>{placementLocked?'التالي':'تأكيد الإجابة'} <ArrowLeft size={16}/></button></div></>}</>;
if(tab==='jomal')return <JomalTrack speak={speak} onAward={()=>{setXp(v=>v+5);markActive();recordMissionProgress('complete-lesson')}}/>;
if(tab==='learn')return <div className="rd-lessons"><div className="rd-main">
<div className="k-head"><h1>مسار التعلّم</h1><p>ستة مستويات واضحة — كل درس يفتح بعد ما تكمّل اللي قبله.</p></div>
<div className="rd-headstats">
  <div className="rd-headstat"><span className="ic"><Flame size={22}/></span><span><b>{arNum(shownStreak)}</b><small>يوم سلسلة</small></span></div>
  <div className="rd-headstat"><span className="ic"><Zap size={22}/></span><span><b>{arNum(xp)} XP</b><small>نقاطك</small></span></div>
  <div className="rd-headstat"><span className="ic"><Target size={22}/></span><span><b>{level||'—'}</b><small>مستواك الحالي</small></span></div>
</div>
{(()=>{const totalLessons=levels.reduce((a,l)=>a+l.lessons.length,0);
  const hwPassed=Object.values(hw).filter((h:any)=>h&&(h.passed||h.remPassed)).length;
  const rows:[string,string,string,number][]=[
    ['د','الدروس','دروس كملتها من المسار',Math.round(done.length/Math.max(1,totalLessons)*100)],
    ['س','الاستماع','تمارين استماع منجزة',Math.round(listenDone.length/Math.max(1,listeningItems.length)*100)],
    ['ح','المحادثة','حوارات ومواقف',Math.round(sitDone.length/Math.max(1,dialogueScenarios.length)*100)],
    ['ك','المفردات','كلمات تعلمتها',Math.round(learned.filter((x:string)=>!x.startsWith('p:')).length/Math.max(1,vocabWords.length)*100)],
    ['ن','الأنماط','أنماط جاهزة للكلام',Math.round(learned.filter((x:string)=>x.startsWith('p:')).length/Math.max(1,patterns.length)*100)],
    ['و','الواجب','واجبات ناجحة',Math.round(hwPassed/Math.max(1,totalLessons)*100)],
  ];
  return <section className="rd-panel"><h2>تقدّمي</h2><p>نسب حقيقية من نشاطك، تتحدث مع كل درس تكمله.</p>
    {rows.map(([tile,title,sub,pct])=><div className="rd-skill" key={title}>
      <span className="tile">{tile}</span>
      <span className="tx"><b>{title}</b><small>{sub}</small></span>
      <span className="bar"><i style={{width:Math.min(100,Math.max(0,pct))+'%'}}/></span>
      <span className="pct">{arNum(Math.min(100,Math.max(0,pct)))}%</span>
    </div>)}
  </section>})()}
<section className="rd-panel"><h2>استكشف الدروس</h2><p>مستويات المسار — اختار وكمّل من وين وقفت.</p>
  <div className="rd-explore">
  {levels.slice(0,4).map(lv=><button key={lv.id} className="rd-card" onClick={()=>{chooseLevel(lv.id);setTimeout(()=>document.getElementById('lvl-'+lv.id)?.scrollIntoView({behavior:'smooth',block:'start'}),80)}}>
    <img src={BASE+'/lessons/'+(lessonIdByTitle[lv.lessons[0]?.title]||'')+'.webp'} alt="" loading="lazy"/>
    <b>{lv.id} · {lv.name}</b><span>{lv.goal}</span>
    <span className="meta">{lv.id} · {arNum(lv.lessons.length)} درس · كملت {arNum(lv.lessons.filter(x=>done.includes(x.title)).length)}</span>
  </button>)}
  </div>
</section>

<button className="k-jomal-banner" onClick={()=>setTab('jomal')}>
  <span className="k-jomal-icon"><Languages size={18}/></span>
  <span className="k-jomal-copy"><b>مسار الجمل — المنهج الجديد</b><small>قسم داخل مسار التعلّم · 30 جملة جاهزة في مستوى A0: تسمعها، تقولها، ونحكموا على نطقك.</small></span>
  <ArrowLeft size={16}/>
</button>

<div className="k-intro">
  <b>بدايتك المقترحة: {level??'مستواك ما تحددش توا.'}</b>
  <div className="k-intro-links">
    <button onClick={()=>setTab('placement')}>تغيّر مستواك بالاختبار <ArrowLeft size={13}/></button>
    <button onClick={()=>setTab('videos')}>فيديوهات المستوى <ArrowLeft size={13}/></button>
  </div>
</div>

{levels.map((lv,li)=>{
  const startIndex=level?levels.findIndex(x=>x.id===level):0;
  const review=li<startIndex;
  const eligible=li>=startIndex;
  const hwOK=(t:string)=>!!(hw[t]&&(hw[t].passed||hw[t].remPassed));
  const priorCompleted=levels.slice(startIndex,li).every(prev=>prev.lessons.every(x=>done.includes(x.title)&&hwOK(x.title)));
  const levelLessons=lv.lessons;
  const freeLevel=openLevels.includes(lv.id);
  const completed=levelLessons.filter(x=>done.includes(x.title)).length;
  const allDone=completed===levelLessons.length;
  const levelComplete=allDone&&levelLessons.every(x=>hwOK(x.title));
  const pct=Math.round(completed/levelLessons.length*100);
  return <section className="k-lvl" key={lv.id} id={'lvl-'+lv.id}>
    <div className="k-lvl-top">
      <span className="k-lvl-dot">{lv.id}</span>
      <div className="k-lvl-name"><b>{lv.name}</b><p>{lv.goal}</p></div>
      <span className="k-lvl-pct">{arNum(pct)}%</span>
    </div>
    <div className="k-lvl-bar"><i style={{width:pct+'%'}}/></div>
    <div className="k-lvl-chips">
      {li===startIndex&&<span className="k-chip mine">مستواك الحالي</span>}
      {review&&<span className="k-chip review">مراجعة — تعرفه</span>}
      {levelComplete&&<span className="k-chip done">مكتمل ✓</span>}
      {!levelComplete&&allDone&&<span className="k-chip pending">باقي الواجب</span>}
      {!freeLevel&&<button className="k-lvl-open" onClick={()=>setModal('openlevel:'+lv.id)}>شوف كل الدروس</button>}
    </div>
    <div className="k-lessons">
      {levelLessons.map((l,idx)=>{
        const prevL=levelLessons[idx-1];
        const prevHw=prevL?hw[prevL.title]:undefined;
        const prevOK=idx===0||(done.includes(prevL?.title)&&(!!prevHw?.passed||!!prevHw?.remPassed));
        const unlocked=freeLevel||review||(priorCompleted&&prevOK);
        const pdfHref=IS_APP?(BASE+'/pdfviewer/index.html?f=')+encodeURIComponent(mediaUrl('pdf',(lessonIdByTitle[l.title]||'')+'.pdf'))+'&t='+encodeURIComponent(l.title):BASE+'/pdf/'+(lessonIdByTitle[l.title]||'')+'.pdf';
        const hwDone=!!(hw[l.title]?.passed||hw[l.title]?.remPassed);
        return <div key={l.title}>
          <button className={'k-lrow'+(done.includes(l.title)?' done':'')+(unlocked?'':' locked')}
            aria-disabled={!unlocked}
            onClick={()=>{if(!unlocked){setToast('المستوى هذا مسكّر توه — كمّل دروس المستوى اللي قبله وحدة وحدة وينفتح');return}setModal('lesson:'+l.title)}}>
            <span className="k-lrow-idx">{done.includes(l.title)?<Check size={15}/>:String(idx+1).padStart(2,'0')}</span>
            <span className="k-lrow-thumb"><img src={BASE+'/lessons/'+(lessonIdByTitle[l.title]||'')+'.webp'} alt="" width={1200} height={675} loading="lazy" decoding="async"/></span>
            <span className="k-lrow-txt"><b>{l.title}</b><small>{l.topic}</small></span>
            <span className="k-lrow-meta">{arNum(l.minutes)} د</span>
            {!unlocked?<Lock size={14} className="lock"/>:<ChevronLeft size={15}/>}
          </button>
          {unlocked&&<div className="k-lrow-tools" style={{marginInlineStart:42,marginBottom:6}}>
            <a className={'k-tool'+(offlinePdfIds.includes('pdf:'+(lessonIdByTitle[l.title]||''))?' done':'')}
              href={pdfHref} {...(IS_APP?{}:{download:true})} title="درس PDF"
              onClick={e=>{e.stopPropagation();guardDownload(e,pdfHref)}}>
              {offlinePdfIds.includes('pdf:'+(lessonIdByTitle[l.title]||''))?<Check size={12}/>:<FileText size={12}/>} PDF
            </a>
            <button className={'k-tool'+(hwDone?' done':'')} title="واجب الدرس"
              onClick={e=>{e.stopPropagation();setModal('homework:'+l.title)}}>
              {hwDone?<Check size={12}/>:<Star size={12}/>} الواجب
            </button>
          </div>}
        </div>;
      })}
    </div>
    {li<levels.length-1&&<div className="k-unlock"><Lock size={13}/><span>{freeLevel?'كل دروس المستوى مفتوحة للتجربة':!eligible?'مراجعة اختيارية — مهارات هذا المستوى سبق اختبارها':levelComplete?'المستوى مكتمل — تقدر تراجع أي درس':allDone?'باقي واجبات الدروس — النجاح في واجب كل درس يفتح المستوى الجاي':priorCompleted?'كمّل الدروس واختبر مستواك باش ينفتح المستوى الجاي':'كمّل دروس المستوى اللي قبله وحدة وحدة وينفتح'}</span></div>}
  </section>;
})}
</div>
<aside className="rd-practice">
  <h2>تدريب اليوم</h2>
  <div className="rd-mascot"><MascotHero state={mascotMoment?mascotMoment.state:undefined}/></div>
  {(()=>{const pat=patterns.length?patterns[Math.floor(Date.now()/864e5)%patterns.length]:null;
    const sentence=pat?pat.en:'I am learning English every day.';
    const meaning=pat?pat.ar:'نتعلم في الإنجليزي كل يوم.';
    return <>
      <div className="rd-sentence"><b>{sentence}</b><small>{meaning}</small>
        <div style={{marginTop:10}}><button className="text-button" onClick={()=>speak(sentence)}><Volume2 size={15}/> اسمعها</button></div>
      </div>
      {rdFeed?<div className={'rd-feed '+(rdFeed==='ok'?'ok':'no')}>{rdFeed==='ok'?'صح! كتبتها زي ما هي، يعطيك الصحة.':'قريب! راجع الجملة وعاود اكتبها.'}</div>:null}
      <div className="rd-bottom">
        <input dir="ltr" lang="en" value={rdPractice} onChange={e=>setRdPractice(e.target.value)}
          placeholder="اكتب الجملة بالإنجليزي هنا"
          onKeyDown={e=>{if(e.key==='Enter'&&rdPractice.trim()){const ok=rdPractice.trim().toLowerCase().replace(/[.!?]+$/,'')===sentence.toLowerCase().replace(/[.!?]+$/,'');setRdFeed(ok?'ok':'no');react(ok?'correct':'wrong')}}}/>
        <button className="primary-btn full" disabled={!rdPractice.trim()}
          onClick={()=>{const ok=rdPractice.trim().toLowerCase().replace(/[.!?]+$/,'')===sentence.toLowerCase().replace(/[.!?]+$/,'');setRdFeed(ok?'ok':'no');react(ok?'correct':'wrong')}}>تحقق</button>
      </div>
    </>})()}
</aside>
</div>;
if(tab==='prep')return <PrepSection speak={speak} onAward={()=>{setXp(v=>v+10);markActive()}}/>;
if(tab==='patterns')return <PatternsSection speak={speak} level={level} onSeen={(en:string,q:number)=>{scheduleItem('p',en,patterns.find(x=>x.en===en)?.ar||'',q);if(q>=2){if(!learned.includes('p:'+en))setLearned([...learned,'p:'+en]);setXp(v=>v+3);markActive()}}}/>;
if(tab==='vocabulary'){
  if(!dataLoaded)return <>
    <div className="k-head"><h1>مفرداتك</h1><p>كلمات مفيدة تستعملها في حياتك كل يوم.</p></div>
    <div className="k-skel"/><div className="k-skel" style={{height:220}}/>
  </>;
  return <>
  <div className="k-head"><h1>مفرداتك</h1><p>كلمات مفيدة تستعملها في حياتك كل يوم.</p></div>

  <div className="k-chips">
    <button className={vocabLevel===''?'active':''} {...kbAct(()=>{setVocabLevel('');setWordIndex(0);setFlipped(false)})}>الكل <b>{arNum(words.length)}</b></button>
    {levels.map(l=>l.id).filter(lv=>words.some(w=>w.level===lv)).map(lv=>
      <button key={lv} className={vocabLevel===lv?'active':''} {...kbAct(()=>{setVocabLevel(lv);setWordIndex(0);setFlipped(false)})}>
        {lv} <b>{arNum(words.filter(w=>w.level===lv).length)}</b>
      </button>)}
  </div>

  <div className="k-flash" {...kbAct(()=>setFlipped(!flipped))}>
    <div className="k-flash-top"><span>{current.category}</span><span dir="ltr">{arNum(wordIndex+1)} / {arNum(vocabList.length)}</span></div>
    <div className="k-flash-word">{flipped?current.ar:current.en}</div>
    {flipped&&<><p className="k-flash-ex">{current.example}</p><p className="k-flash-ar">{current.exAr}</p></>}
    <div className="k-flash-hint">{flipped?'اضغط باش ترجع للكلمة':'اضغط للكشف عن المعنى'}</div>
    <button className="k-audio" onClick={e=>{e.stopPropagation();speak(current.en)}}><Volume2 size={16}/> اسمع النطق</button>
  </div>

  <div className="k-review-row">
    <button onClick={()=>scheduleReview(1)}>صعبة · بكرة</button>
    <button onClick={()=>scheduleReview(2)}>عرفتها · 3 أيام</button>
    <button onClick={()=>scheduleReview(3)}>سهلة · أسبوع</button>
  </div>

  <div className="k-note">💡 <span>راجع الكلمات من وقت لوقت باش تثبت في ذاكرتك.</span></div>
  </>;
}
if(tab==='listening')return <ListeningSection speak={speak} addXP={(id:number)=>{const k=String(id);if(listenDone.includes(k))return;setListenDone([...listenDone,k]);setXp(v=>v+5);markActive();recordMissionProgress('listening-exercises');bumpWeek('m',2)}}/>;
if(tab==='videos')return <VideosSection level={level} levelOpen={levelOpen} onLocked={()=>setToast(LOCKED_LEVEL_MSG)}/>;
if(tab==='podcasts')return <PodcastsSection level={level} focus={podFocus} levelOpen={levelOpen} onLocked={()=>setToast(LOCKED_LEVEL_MSG)}/>;
if(tab==='tongue')return <TongueChallenge/>;
if(tab==='dialogues')return <><Heading title="مواقف من الحياة" subtitle={arNum(dialogueScenarios.length)+" حوار قصير، واحد لكل درس — و"+arNum(facts.situations)+" موقف من الحياة اليومية في قسم المواقف، كل موقف فيه ٦ كلمات و٥ جُمل وحوار ونصيحة ليبية."}/><div className="scenario-grid">{dialogueScenarios.map(([title,lvl,desc],i)=><button className="scenario" key={title} onClick={()=>setModal('dialogue:'+title)}><span className="scenario-icon">{scenarioIconNode(i)}</span><span className="tag">{lvl}</span><b>{title}</b><small>{desc}</small><span className="scenario-bar"><i style={{width:'0%'}}/></span><span className="scenario-foot"><span className="scenario-lvl">Lvl {lvl}</span><span className="scenario-play">ابدأ <Play size={11} fill="currentColor"/></span></span></button>)}</div></>;
if(tab==='aitools')return <AiTools speak={speak} onToast={setToast} onXp={(n:number)=>setXp(v=>v+n)} level={level} sitDone={sitDone} sitXp={sitXp} onToggleSituation={(id:string)=>{const has=sitDone.includes(id);if(has){setSitDone(sitDone.filter(x=>x!==id));setToast('شلنا العلامة — تقدر ترجع تعلّمه كمخلص وقت ما تحب.');return}setSitDone([...sitDone,id]);if(!sitXp.includes(id)){setSitXp([...sitXp,id]);setXp(v=>v+15);setToast('تعلّم كمخلص ✓ و15 XP')}else setToast('تعلّم كمخلص ✓')}} onOpenLesson={(t:string)=>{const lv=levels.find(l=>l.lessons.some(x=>x.title===t));if(!lv){setToast('الدرس «'+t+'» مش في النسخة اللي عندك.');return}setModal('lesson:'+t)}}/>;
if(tab==='achievements')return <>
<div className="k-head"><h1>إنجازاتك</h1><p>كل خطوة صغيرة تستاهل الاحتفال.</p></div>
<button className="text-button" style={{marginBottom:14}} onClick={()=>setModal('mistakes')}>دفتر الأخطاء ←</button>

<div className="k-ach-stats">
  <div className="k-ach-stat">
    <span className="tile"><Zap size={17}/></span>
    <div><b>{arNum(xp)} XP</b><small>مجموع النقاط</small></div>
  </div>
  <div className="k-ach-stat">
    <span className="tile"><Flame size={17}/></span>
    <div><b>{arNum(shownStreak)} {daysLabel(shownStreak)}</b><small>سلسلة متواصلة</small></div>
  </div>
</div>

<h2 className="k-section-title">الشارات</h2>
<div className="k-badges-grid">
  {[[<Sparkles size={18}/>,'أول خطوة','كمّل أول درس',done.length>0],
    [<BookOpen size={18}/>,'جامع الكلمات','تعلّم 100 كلمة',learned.length>=100],
    [<Flame size={18}/>,'أسبوع قوي','تعلّم 7 أيام متتالية',streak>=7],
    [<Headphones size={18}/>,'أذن ذهبية','كمّل 10 تمارين استماع',listenDone.length>=10],
    [<Mic size={18}/>,'متكلّم المواقف','خلّص 10 مواقف',(readLegacy().sitDone||[]).length>=10],
    [<Target size={18}/>,'صيّاد المواقف','خلّص 25 موقف',(readLegacy().sitDone||[]).length>=25]
  ].map(([i,t,d,ok])=>
    <div className={'k-badge-card '+(ok?'earned':'')} key={String(t)}>
      <span>{i}</span><b>{t}</b><small>{d}</small>
    </div>)}
</div>

<h2 className="k-section-title">شارات المستويات <span className="muted" style={{fontSize:11,fontWeight:400}}>{arNum(levelDone.length)} من {arNum(levels.length)}</span></h2>
<div className="k-lvl-badges">
  {levels.map(lv=>{
    const st=levelStatus(lv.id);
    const earned=levelDone.includes(lv.id)||!!(st&&st.eligible);
    const pending=!!(st&&st.allLessons&&!st.eligible&&!earned);
    return <button key={lv.id} className={'k-lvl-badge '+(earned?'earned':'')}
      onClick={()=>{if(earned)setModal('cert:'+lv.id)}} disabled={!earned}>
      <span className="k-lvl-art"><img src={BASE+'/badges/'+lv.id.toLowerCase()+'.webp'} alt="" width={34} height={64} loading="lazy"/></span><b>{lv.id}</b>
      <small>{earned?'شهادة':(pending?'باقي الواجبات':'مازال')}</small>
    </button>;
  })}
</div>
<p className="muted" style={{fontSize:11,marginTop:12,lineHeight:1.7}}>كل مستوى تكمّله يفتح شارته وشهادته باسمك.</p>
</>;
return <>
{!mounted?<div className="hm-loading" role="status" aria-live="polite"><MascotHero state="think" className="hm-loading-mascot"/><span className="hm-spinner" aria-hidden="true"/><b>قاعدين نحمّلوا لوحتك…</b><small>ثانية وحدة وكل حاجة تظهر.</small></div>:<>
{/* ---------- شريط علوي (ديسكتوب فقط) ---------- */}
<div className="k-top">
  <button className="k-burger" onClick={()=>setMobileOpen(true)} aria-label="القائمة"><Menu size={18}/></button>
  <div className="k-xp"><Zap size={13}/> {arNum(shownXp)} XP</div>
  <button className="k-moon" onClick={()=>setDark(!dark)} aria-label="تغيير المظهر">{dark?<Sun size={18}/>:<Moon size={18}/>}</button>
  <button className="k-avatar" onClick={()=>setModal('profile')} aria-label={name}>{name.slice(0,1)}</button>
</div>

{/* ---------- الهيرو: الماسكوت المتحرك شفاف على التدرّج، والكابشن ثابت ---------- */}
<section className="k-hero">
  <span className="k-stage" aria-hidden="true"><MascotHero className="k-hero-mascot"/></span>
  <div className="k-hero-copy">
    <div className="k-hero-date">{today}</div>
    <h1>أهلاً بيك، {name}!</h1>
    <p className="k-hero-sub">مستعد تكمّل رحلتك في تعلّم الإنجليزية؟</p>
    <span className="k-pill"><Target size={12}/> هدف اليوم · {arNum(goalMin)} دقيقة</span>
    <div className="k-bar"><i style={{width:Math.min(100,Math.round((dailyMin/(goalMin||1))*100))+'%'}}/></div>
    <div className="k-hero-foot"><span>{dailyMin>=goalMin?'كملت هدف اليوم':'تقدمك نحو هدف اليوم'}</span><b><Num value={Math.min(100,Math.round((dailyMin/(goalMin||1))*100))} suffix="%"/></b></div>
  </div>
</section>

{/* ---------- جرّب ٦٠ ثانية: مدخل الزائر الجديد، فوق الطيّة ---------- */}
<button className="k-try" onClick={()=>setTab('try')}>
  <span className="k-try-copy">
    <span className="k-try-badge">60 ثانية · بلا تسجيل</span>
    <b>جرّب جملة إنجليزي توا</b>
    <small>تسمعها، تقولها بصوتك، وتطلع ببطاقة تشاركها.</small>
  </span>
  <span className="k-try-go" aria-hidden="true"><ArrowLeft size={16}/></span>
</button>

{/* ---------- تحدي اللهجة: اقرا جملة وقيس الوقت والدقة ---------- */}
<button className="k-try k-tongue" onClick={()=>setTab('tongue')}>
  <span className="k-try-copy">
    <span className="k-try-badge">جديد · مجاني</span>
    <b>تحدي اللهجة</b>
    <small>اقرا جملة بصوت عالي — نحسبوا الوقت والدقة والكلمات الغلط.</small>
  </span>
  <span className="k-try-go" aria-hidden="true"><Mic size={16}/></span>
</button>

{/* ---------- بطاقات الإحصاء ---------- */}
<section className="k-stats">
  <button className="k-stat s1" onClick={()=>{if(level){setModal('stats');return}if(placementFinished||placementAt===0)startPlacement();setTab('placement')}}>
    <span className="tile"><Trophy size={16}/></span>
    <b>{level||levels[0].id}</b><small>مستواك الحالي</small><em>{learnerRank(level)}</em>
  </button>
  <button className="k-stat s2" onClick={()=>setModal('stats')}>
    <span className="tile"><Zap size={16}/></span>
    <b><Num value={xp}/></b><small>XP الخاص بك</small><em>نقطة</em>
  </button>
  <button className="k-stat s3" onClick={()=>setModal('stats')}>
    <span className="tile"><Flame size={16}/></span>
    <b><Num value={shownStreak}/></b><small>أيام متتالية</small><em>{shownStreak>0?'استمرار رائع!':'ابدأ اليوم'}</em>
  </button>
</section>

{/* ---------- كارت الدرس ---------- */}
<button className="k-lesson" onClick={()=>setModal('lesson:'+nextUp.title)}>
  <span className="k-play" aria-hidden="true"><Play size={16}/></span>
  <span className="k-lesson-copy">
    <span className="k-eyebrow">{nextProgress>0?'كمّل من وين وقفت':'الدرس اليوم'}</span>
    <b>{nextUp.title}</b>
    <span className="k-chip">{nextUp.lv} · {arNum(nextUp.minutes)} دقايق</span>
  </span>
  <span className="k-btn-start">{nextProgress>0?'كمّل':'ابدأ الدرس'}</span>
</button>

{/* ---------- مهام اليوم ---------- */}
<section className="k-card">
  <div className="k-card-head"><h2>مهام اليوم</h2><span className="k-chip-count">{arNum(Math.max(0,missions.length-missionsDone))} مهام متبقية</span></div>
  {missions.map(m=>(
    <div className={'k-task'+(m.claimed?' is-done':'')} key={m.id}>
      <button className="k-task-info" onClick={()=>goMission(m.type)} aria-label={m.title} style={{border:0,background:'transparent',padding:0,textAlign:'right',fontFamily:'inherit',color:'inherit',cursor:'pointer'}}>
        <b>{m.title}</b>
        <div className="k-mini"><i style={{width:(m.target?Math.min(100,Math.round(m.progress/m.target*100)):0)+'%'}}/></div>
      </button>
      <span className="frac">{arNum(m.progress)}/{arNum(m.target)}</span>
      {m.claimed?<span className="k-done"><Check size={14}/></span>:m.completed?<button className="k-claim" onClick={()=>{const gained=claimMission(m.id);if(gained>0){setXp(getStoredXp());setToast('خدت '+arNum(m.rewardXp)+' نقطة — كمّل!')}}}>خُذ {arNum(m.rewardXp)} XP</button>:null}
    </div>
  ))}
  {!missions.length&&<p className="muted" style={{fontSize:12}}>تجهيز مهام اليوم…</p>}
</section>

{/* ---------- كلمة اليوم + المراجعة ---------- */}
<div className="k-duo">
  <div className="k-card k-word">
    <small>كلمة اليوم</small>
    {wod?<><b dir="ltr">{wod.english}</b><p>{wod.arabic}</p><em dir="ltr">{wod.example}</em>
      <div className="k-word-actions"><button onClick={()=>speak(wod.english)} aria-label={'اسمع نطق الكلمة: '+wod.english}>🔊 اسمع</button><button onClick={()=>setModal('wordquiz')}>اختبر نفسك</button></div></>:<p>—</p>}
  </div>
  <button className="k-card k-review" onClick={()=>setModal('review')}>
    <b><Num value={dueCount}/></b>
    <span>{countLabel(dueCount,'عنصر مستحق','عنصرين مستحقين','عناصر مستحقة','عنصر مستحق')} للمراجعة</span>
    <em>ابدأ المراجعة ←</em>
  </button>
</div>

{/* ---------- تقدم الأسبوع ---------- */}
<div className="k-card">
  <div className="k-card-head"><h2>تقدمك هذا الأسبوع</h2><span>آخر 7 أيام</span></div>
  <div className="k-week">
    <div className="k-week-item"><b><Num value={weekTotals.l}/></b><small>دروس</small></div>
    <div className="k-week-item"><b><Num value={weekTotals.w}/></b><small>كلمات</small></div>
    <div className="k-week-item"><b><Num value={weekTotals.m}/></b><small>دقيقة</small></div>
  </div>
</div>

{/* ---------- الشارات ---------- */}
<div className="k-card">
  <div className="k-card-head"><h2>إنجازاتك</h2><button className="text-button" onClick={()=>setTab('achievements')}>الكل ←</button></div>
  <div className="k-badges">{badges.slice(0,3).map(b=><div key={b.id} className={'k-badge'+(b.earned?' earned':'')}><i>{b.icon}</i><small>{b.title}</small></div>)}</div>
</div>
</>}
</>};

// Android back: the native side asks this before touching WebView history, so a press
// closes the PDF overlay, then a modal, then the menu, then returns to the home tab.
const backRef=useRef<()=>boolean>(()=>false);
backRef.current=()=>{
  const say=(m:string)=>{try{console.log('back: '+m)}catch{}};
  if(pdfOpen){say('closed pdf');setPdfOpen(null);return true}
  if(modal){say('closed modal');setModal('');return true}
  if(mobileOpen){say('closed menu');setMobileOpen(false);return true}
  if(tab==='try'){say('closed try');setTab('dashboard');return true}
  if(tab!=='dashboard'){say('tab to dashboard');setTab('dashboard');return true}
  say('nothing to close');
  return false;
};
useEffect(()=>{(window as any).__kalimniBack=()=>{try{return backRef.current()}catch{return false}};return()=>{delete (window as any).__kalimniBack}},[]);

localRef.current={xp,done,name,streak,level,levelAt,reviewDue,dailyMin,lastDay,goalMin,levelDone,learned,listenDone,dailyDay,hw,openLevels,certName,weekLog,sitDone,sitXp,avatar,introDone,account};
return <MotionRoot><div className={(dark?'app dark':'app')+(mobileOpen?' nav-open':'')}><OfflineBanner/>{tab==='try'&&<TrySixty speak={speak} onClose={()=>setTab('dashboard')} onStart={()=>setTab('learn')}/>}{prep&&prep.started&&!prep.audio&&<div className="media-prep" role="status" aria-live="polite"><span>{'تجهيز الصوت'}{prep.pct>0?' '+arNum(prep.pct)+'%':''}</span><div className="media-prep-bar"><i style={{width:Math.max(6,prep.pct)+'%'}}/></div></div>}<div className={'sidebar-scrim '+(mobileOpen?'show':'')}/><aside className={'sidebar '+(mobileOpen?'mobile-show':'')}><div className="brand"><div className="brand-mark"><img src={BASE+'/mascot/avatar-ram.webp'} alt=""/></div><div><b>كَلِّمْني</b><small>ENGLISH, YOUR WAY</small></div><button className="close-menu" aria-label="إغلاق القائمة" onClick={()=>setMobileOpen(false)}><X/></button></div><button className="profile-mini" onClick={()=>setModal('profile')} aria-label="حسابي"><div className="avatar"><img src={avatar||BASE+'/mascot/avatar-ram-round.webp'} alt=""/></div><div><b>{name}</b><small>{learnerRank(level)}{level?' · '+level:''}</small></div><span className="profile-xp"><Zap size={13}/><Num value={shownXp}/> XP</span></button><nav>{nav.map(([label,id,Icon],ni)=>[ni===0?<span className="nav-label" key="g1">قائمة التعلّم</span>:ni===5?<span className="nav-label" key="g2">مهارات ومحتوى</span>:ni===10?<span className="nav-label" key="g3">مستواك وإنجازك</span>:null,<button key={id} className={'nav-link '+(tab===id?'active':'')} onClick={()=>{try{const n:any=(window as any).KalimniNative;n&&n.log&&n.log('nav start '+id);setTimeout(()=>{try{n&&n.log&&n.log('nav done '+id)}catch{}},1200)}catch{}if(id==='placement'&&(placementFinished||placementAt===0))startPlacement();setTab(id);setMobileOpen(false)}}><Icon size={19}/><span>{label}</span>{id==='vocabulary'&&dueCount>0&&<i className="nav-count">{arNum(dueCount)}</i>}</button>])}</nav><div className="sidebar-bottom"><div className="sidebar-promo"><div className="promo-icon">✦</div><b>كل يوم كلمة جديدة</b><p>20 دقيقة يومياً توصّلك لهدفك.</p><button onClick={()=>setTab('learn')}>ابدأ درس اليوم <ArrowLeft size={14}/></button></div><p className="storage-note mini">{account&&account.uid?(account.verified===false?'تقدّمك محفوظ في هذا الجهاز — أكّد إيميلك باش يتزامن':'تقدّمك محفوظ في حسابك ويتزامن بين أجهزتك'):'تقدمك محفوظ في متصفحك'}</p><div className="sidebar-foot"><button onClick={()=>setModal('settings')}><Settings size={17}/><span>الإعدادات</span></button><button onClick={()=>setModal('help')}><LifeBuoy size={17}/><span>المساعدة</span></button></div><div className="sidebar-foot"><button onClick={()=>setDark(!dark)}>{dark?<Sun size={17}/>:<Moon size={17}/>}<span>{dark?'الوضع الفاتح':'الوضع الداكن'}</span></button><button onClick={()=>setModal('profile')}><User size={17}/><span>حسابي</span></button></div></div></aside><a className="skip-link" href="#main-content" onClick={(e)=>{e.preventDefault();const el=document.getElementById('main-content');if(el){el.focus();el.scrollIntoView()}}}>تخطى إلى المحتوى</a><main className="main" id="main-content" tabIndex={-1}><header className="topbar"><button className="menu-btn" onClick={()=>setMobileOpen(true)} aria-label="القائمة"><Menu/></button><div className="crumb">كَلِّمْني <ChevronLeft size={14}/><b>{nav.find(x=>x[1]===tab)?.[0]||(tab==='jomal'?'مسار التعلّم':'الرئيسية')}</b></div><div className="top-actions"><button className="icon-button" onClick={()=>setDark(!dark)} aria-label="تغيير المظهر">{dark?<Sun size={18}/>:<Moon size={18}/>}</button><div className="top-xp"><Zap size={16}/><Num value={shownXp}/> <small>XP</small></div><button type="button" className="top-avatar" title="حسابي" aria-label="حسابي" onClick={()=>setModal('profile')}><img src={avatar||BASE+'/mascot/avatar-ram-round.webp'} alt="حسابي"/></button></div></header><section className="page-content">{dataError?<div className="data-error" role="alert"><span>ما قدرناش نحمّل الدروس — يمكن النت قطع.</span><button className="primary-btn" onClick={()=>{retryLoadData().then(()=>setDataTick(t=>t+1)).catch(()=>{})}}>عاود التحميل</button></div>:null}<Screen key={tab}>{content()}</Screen></section><footer>مصمّم بحب للمتعلّمين في ليبيا <span>✦</span><a className="footer-legal" href={BASE+'/licenses/'}>الحقوق والتراخيص</a></footer><nav className="k-nav" aria-label="تنقل سريع">
  {[['الرئيسية','dashboard',Home],['الدروس','learn',BookOpen],['المفردات','vocabulary',Languages],['تحدي اللهجة','tongue',Mic],['البودكاست','podcasts',Volume2],['الإنجازات','achievements',Trophy]].map(([label,id,Icon]:any)=>
    <button key={id} className={tab===id?'on':''} aria-current={tab===id?'page':undefined} onClick={()=>{setTab(id);setMobileOpen(false)}} aria-label={label}>
      <Icon size={19}/><span>{label}</span>
    </button>)}
</nav></main>{importGate&&<div className="name-gate"><div className="name-gate-card import-card"><div className="gate-mascot"><img className="gate-mascot-still" src={BASE+'/mascot/hero-flags.webp'} alt="" width={758} height={760}/></div><div className="name-gate-brand">كَلِّمْني</div><h1>هذا التطبيق الجديد</h1><p>كل الدروس والصوت والـPDF جوّا التطبيق، ويخدم بلا نت. لو كنت تستعمل الموقع من قبل، صدّر تقدمك من «حسابي» في المتصفح (ملف JSON) واستورده هنا باش ما تخسروش.</p><label className="primary-btn full import-btn">استورد تقدمك من الموقع<input type="file" accept="application/json,.json" onChange={async(e)=>{await importProgress(e);setImportGate(false);setTimeout(()=>location.reload(),600)}}/></label>{(window as any).KalimniNative&&<button className="text-button import-skip import-old" onClick={()=>{(window as any).KalimniNative.openOldApp()}}>افتح النسخة القديمة باش تصدّر تقدمك</button>}<button className="text-button import-skip" onClick={()=>setImportGate(false)}>ابدأ من جديد</button></div></div>}{nameGate&&<div className="name-gate"><div className="name-gate-card"><div className="gate-mascot"><img className="gate-mascot-still" src={BASE+'/mascot/hero-flags.webp'} alt="" width={758} height={760}/></div><div className="name-gate-brand">كَلِّمْني</div>{gateStep===0?<><h1>شنو تحب نناديك؟</h1><p>الاسم يبان في الترحيب وفي تمارين التهجئة، وتقدر تبدّلو وقت ما تحب من «حسابي».</p><label className="sr-only" htmlFor="gate-name">اسمك</label><input id="gate-name" autoFocus value={gateName} onChange={e=>setGateName(e.target.value)} placeholder="اسمك" maxLength={24} onKeyDown={e=>{if(e.key==='Enter'&&gateName.trim())setGateStep(1)}} /><button className="primary-btn full" disabled={!gateName.trim()} onClick={()=>{if(gateName.trim())setGateStep(1)}}>التالي <ArrowLeft size={16}/></button><small className="name-gate-note">تقدّمك محفوظ في هذا الجهاز — وتقدر تسجّل حساب بعدين باش يمشي معاك بين الأجهزة.</small></>:gateStep===1?<><h1>توقيعك على الشهادة</h1><p>اختياري — لو حبيت، ارفع صورة توقيعك وتنحط في شهادتك. تقدر تضيفه بعدين من «إنجازاتك».</p>{certSign?<div className="sign-preview"><img src={certSign} alt="توقيعك"/><div className="sign-btns"><label className="text-button sign-file">بدّلو<input type="file" accept="image/png,image/jpeg" onChange={onSignFile}/></label><button className="text-button" onClick={()=>saveCertSign('')}>امسحو</button></div></div>:<label className="primary-btn full sign-file">ارفع صورة توقيعك<input type="file" accept="image/png,image/jpeg" onChange={onSignFile}/></label>}<button className="primary-btn full" onClick={()=>setGateStep(2)}>التالي <ArrowLeft size={16}/></button><button className="text-button import-skip" onClick={()=>setGateStep(2)}>فوته</button></>:<><h1>تذكير بدرسك</h1><p>اختياري — ننبّهك على وقت تختاره انت. بلا وقت، ما نفعّلوش.</p><div className="reminder-controls"><input className="name-input reminder-time" type="time" dir="ltr" value={reminderTime} onChange={e=>applyReminder(reminderOn,e.target.value)} aria-label="وقت التذكير"/><button className={'reminder-toggle '+(reminderOn?'on':'')} onClick={()=>applyReminder(!reminderOn,reminderTime)} aria-pressed={reminderOn}>{reminderOn?'مفعّل':'مطفي'}</button></div><small className="name-gate-note">وفي كل الأحوال، لو غبت 3 أيام نذكّرك مرة وحدة بس.</small><button className="primary-btn full" onClick={()=>{const v=gateName.trim()||'صديقي';setName(v);if(reminderOn&&reminderTime){applyReminder(true,reminderTime);if(!isNative())askWebPermission()}setNameGate(false);setGateStep(0);setSignupOpen(true);setToast('أهلاً بيك، '+v+'!')}}>يلا نبدوا <ArrowLeft size={16}/></button><button className="text-button import-skip" onClick={()=>{const v=gateName.trim()||'صديقي';setName(v);applyReminder(false,'');setNameGate(false);setGateStep(0);setSignupOpen(true);setToast('أهلاً بيك، '+v+'!')}}>بلا تذكير، نبدوا</button></>}</div></div>}{signupOpen&&!nameGate&&!importGate&&<div className="name-gate"><div className="name-gate-card signup-card"><div className="gate-mascot"><img className="gate-mascot-still" src={BASE+'/mascot/hero-flags.webp'} alt="" width={758} height={760}/></div><div className="name-gate-brand">كَلِّمْني</div>{signupMode==='choose'?<><h1>سجّل حسابك</h1><p>الحساب يحفظ تقدّمك على السيرفر، ويلقاه معاك في أي جهاز ولا في التطبيق. تقدر تكمّل كضيف — كل الدروس مفتوحة، بس التقدّم يبقى في هذا الجهاز.</p><button className="auth-btn email" onClick={()=>{setSignupMode('email');setSignupErr('')}}><Mail size={18}/> سجّل بالإيميل</button><button className="auth-btn google" disabled={signupBusy} onClick={googleSignIn}><span className="g-ico">G</span> سجّل بحساب جوجل</button>{signupErr?<small className="auth-err">{signupErr}</small>:null}<button className="text-button import-skip" onClick={()=>finishSignup({type:'guest'})}>كمّل كضيف</button></>:signupMode==='signin'?<><h1>سجّل دخول</h1><p>ادخل بحسابك وتقدّمك يرجع معاك زي ما خليته.</p><input className="name-input" dir="ltr" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={signupEmail} onChange={e=>setSignupEmail(e.target.value)}/><input className="name-input" dir="ltr" type="password" autoComplete="current-password" placeholder="كلمة السر" value={signupPass} onChange={e=>setSignupPass(e.target.value)}/>{signupErr?<small className="auth-err">{signupErr}</small>:null}<button className="primary-btn full" disabled={signupBusy} onClick={()=>emailAuth('signin')}>{signupBusy?<><span className="auth-spin" aria-hidden="true"/>ننتظر…</>:'سجّل دخول'} <ArrowLeft size={16}/></button><button className="text-button import-skip" onClick={resetPassword}>نسيت كلمة السر؟</button><button className="text-button import-skip" onClick={()=>{setSignupMode('email');setSignupErr('')}}>ما عنديش حساب — أنشئ حساب</button></>:signupMode==='verify'?<><h1>أكّد إيميلك</h1><p>بعثنا رابط تأكيد على <span className="acct-email-inline" dir="ltr">{signupEmail||(account&&account.email)||'إيميلك'}</span>. افتحه ودوس على الرابط — لين تأكّد، تقدّمك يبقى في هذا الجهاز بس، وبعدها يتحفظ في حسابك ويتزامن بين أجهزتك.</p>{verifyNote?<small className="auth-err">{verifyNote}</small>:null}<button className="primary-btn full" disabled={signupBusy} onClick={checkVerified}>{signupBusy?<><span className="auth-spin" aria-hidden="true"/>ننتظر…</>:'أكّدت — تحقّق توا'} <Check size={16}/></button><button className="text-button import-skip" onClick={sendVerifyEmail}>أعد إرسال الرابط</button><button className="text-button import-skip" style={{border:'1px solid rgba(81,69,216,.35)',borderRadius:14,padding:'12px 16px',width:'100%',justifyContent:'center'}} onClick={()=>{setAccount((a:any)=>({...(a||{type:'guest'}),skipped:true}));setSignupOpen(false);setSignupMode('choose');setToast('كمّل كضيف — تقدّمك في هذا الجهاز، وتقدر تأكّد إيميلك وقت ما تحب من «حسابي»')}}>كمّل كضيف توا</button><button className="text-button import-skip" onClick={signOutNow}>تسجيل الخروج</button></>:<><h1>سجّل بالإيميل</h1><p>بنبعثلك رابط تأكيد على إيميلك، وبعد ما تدوس عليه تقدّمك يتحفظ في حسابك. كلمة السر ما تنحفظش عندنا.</p><input className="name-input" dir="ltr" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={signupEmail} onChange={e=>setSignupEmail(e.target.value)}/><input className="name-input" dir="ltr" type="password" autoComplete="new-password" placeholder="كلمة السر (6 حروف على الأقل)" value={signupPass} onChange={e=>setSignupPass(e.target.value)}/>{signupErr?<small className="auth-err">{signupErr}</small>:null}<button className="primary-btn full" disabled={signupBusy} onClick={()=>emailAuth('signup')}>{signupBusy?<><span className="auth-spin" aria-hidden="true"/>بنبعثلك رابط التأكيد…</>:'أنشئ الحساب'} <ArrowLeft size={16}/></button><button className="text-button import-skip" onClick={()=>{setSignupMode('signin');setSignupErr('')}}>عندي حساب — سجّل دخول</button><button className="text-button import-skip" onClick={resetPassword}>نسيت كلمة السر؟</button><button className="text-button import-skip" onClick={()=>{setSignupMode('choose');setSignupErr('')}}>رجّع للخلف</button></>}</div></div>}{levelPrompt&&!signupOpen&&!nameGate&&!importGate&&<div className="modal-backdrop level-prompt-backdrop"><div className="modal level-prompt" role="dialog" aria-modal="true" aria-label="من وين تحب تبدأ"><button className="modal-close" onClick={()=>{setLevelPrompt(false);setIntroDone(true)}} aria-label="إغلاق"><X/></button><div className="lp-mascot"><img src={BASE+'/mascot/hero-flags.webp'} alt="" width={758} height={760}/></div><h2>من وين تحب تبدأ؟</h2><p>تقدر تدير اختبار قصير يقيس مستواك في دقايق، ولا تبدأ من الأول خطوة بخطوة. تقدر تبدّل رأيك في أي وقت من «تحديد المستوى».</p><button className="primary-btn full" onClick={()=>{setLevelPrompt(false);setIntroDone(true);if(placementFinished||placementAt===0)startPlacement();setTab('placement')}}>اختبار تحديد المستوى</button><button className="text-button lp-skip" onClick={()=>{setLevelPrompt(false);setIntroDone(true);setTab('dashboard');setToast('يلا نبدأ من الأول — بالتوفيق!')}}>ابدأ من الأول</button></div></div>}{!mounted&&<div className="boot-cover" aria-hidden="true"/>}{toast&&<div className="toast" role="status" aria-live="polite">{toast}</div>}{comeback&&<div className="comeback" role="status"><div><b>{SMART_TEXT.title}</b><small>{SMART_TEXT.body}</small></div><button className="primary-btn" onClick={()=>setComeback(false)}>يلا نكمّل</button></div>}{<AnimatePresence>{modal&&<m.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0,transition:{duration:0.16}}} transition={{duration:0.18}}><m.div className={"modal"+(modalKeep.startsWith("cert:")?" cert-modal":"")} role="dialog" initial={{opacity:0,scale:0.97,y:10}} animate={{opacity:1,scale:1,y:0}} exit={{opacity:0,scale:0.985,y:6,transition:{duration:0.16}}} transition={{duration:0.24,ease:EASE}} aria-modal="true" aria-label={dialogLabel} tabIndex={-1} ref={modalRef}><button className="modal-close" onClick={()=>setModal('')} aria-label="إغلاق"><X/></button>{modalKeep.startsWith('lesson:')?<LessonModal title={modalKeep.slice(7)} content={fillContent(lessonContent[modalKeep.slice(7)])} fill={fillContent} onFinish={()=>finish(modalKeep.slice(7))} speak={speak}/>:modalKeep.startsWith('dialogue:')?<DialogueModal title={modalKeep.slice(9)} arLines={fillContent(dialogueAr[modalKeep.slice(9)])} speak={speak} onClose={()=>setModal('')}/>:modalKeep.startsWith('levelup:')?<LevelUpModal lv={modalKeep.slice(8)} onCert={()=>setModal('cert:'+modalKeep.slice(8))} onClose={()=>setModal('')}/>:modalKeep.startsWith('cert:')?<Certificate studentSignature={certSign} done={done} hw={hw} weekLog={weekLog} lv={modalKeep.slice(5).split(':')[0]} fresh={modalKeep.slice(5).indexOf(':fresh')>=0} name={name} certName={certName} onAchievements={()=>{setModal('');setTab('achievements')}}/>:modalKeep.startsWith('homework:')?<HomeworkModal title={modalKeep.slice(9)} content={fillContent(lessonContent[modalKeep.slice(9)])} state={hw[modalKeep.slice(9)]||{score:0,passed:false,attempts:0}} speak={speak} onClose={()=>setModal('')} onResult={(sc:number,passed:boolean)=>{const t=modalKeep.slice(9);const cur=hw[t]||{score:0,passed:false,attempts:0};const nextHw={...hw,[t]:{...cur,score:Math.max(cur.score,sc),passed:cur.passed||passed,attempts:cur.attempts+1}};setHw(nextHw);recordMissionProgress('correct-answers',sc);if(passed){const lv=levels.find(l=>l.lessons.some(x=>x.title===t));if(lv){const titles=lv.lessons.map(x=>x.title);const allLessons=titles.every(x=>done.includes(x));const allHw=titles.every(x=>nextHw[x]&&nextHw[x].passed);if(allLessons&&allHw&&!levelDone.includes(lv.id)){setLevelDone([...levelDone,lv.id]);setXp(v=>v+100);setToast('كملت مستوى '+lv.id+' كامل — شهادتك جاهزة');setModal('cert:'+lv.id+':fresh')}}}}} onRemediation={(sc:number,passed:boolean)=>{const t=modalKeep.slice(9);const cur=hw[t]||{score:0,passed:false,attempts:0};setHw({...hw,[t]:{...cur,remPassed:cur.remPassed||passed,remAttempts:(cur.remAttempts||0)+1}})}} onMistake={(m)=>{const t=modalKeep.slice(9);addMistake({source:'homework',lessonId:lessonIdByTitle[t]||t,lessonTitle:t,...m})}}/>:modalKeep==='review'?<ReviewToday/>:modalKeep==='wordquiz'?<WordOfDay vocabulary={vocabWords}/>:modalKeep==='stats'?<div className="hx-sheet"><h2>تقدّمك</h2><div className="hx-sheet-row"><span>مجموع النقاط</span><b>{arNum(xp)} XP</b></div><div className="hx-sheet-row"><span>السلسلة</span><b>{arNum(shownStreak)} أيام</b></div><div className="hx-sheet-row"><span>مستواك</span><b>{level||'ما تحدد'}</b></div><div className="hx-sheet-row"><span>دروس مكتملة</span><b>{arNum(done.length)}</b></div><div className="hx-sheet-row"><span>كلمات تعلمتها</span><b>{arNum(learned.length)}</b></div><div className="hx-sheet-row"><span>هذا الأسبوع</span><b>{arNum(weekTotals.l)} درس · {arNum(weekTotals.w)} كلمة · {arNum(weekTotals.m)} دقيقة</b></div><button className="primary-btn full" onClick={()=>setModal('')}>إغلاق</button></div>:modalKeep==='mistakes'?<MistakesNotebook/>:modalKeep==='offline'?<OfflineModal tick={offlineTick} onChange={()=>setOfflineTick(offlineTick+1)}/>:modalKeep.startsWith('openlevel:')?<div className="done-modal"><h2>تنفتح كل دروس مستوى {modal.split(':')[1]}؟</h2><p>كل دروس المستوى تنفتح للتجربة، والنقاط ما تتحسبش إلا على الدروس اللي تكمّلها فعلاً.</p><button className="primary-btn full" onClick={()=>{const id=modal.split(':')[1];if(!openLevels.includes(id))setOpenLevels([...openLevels,id]);setModal('')}}>افتح الكل <Check size={16}/></button><button className="text-button" onClick={()=>setModal('')}>إلغاء</button></div>:modalKeep==='done'?<div className="done-modal"><div className="done-icon"><Trophy size={44}/></div><h2>{awarded?'ممتاز، كملت الدرس!':'راجعت الدرس من جديد'}</h2><p>{awarded?'خطوة حلوة في رحلتك. كسبت 25 نقطة.':'المراجعة تنفع، بس النقاط تتحسب مرة وحدة لكل درس.'}</p><div className="xp-reward">{awarded?<><Zap/> +25 XP</>:<>مراجعة</>}</div><button className="primary-btn" onClick={()=>setModal('homework:'+lastLesson)}>افتح الواجب <ArrowLeft size={16}/></button>{podFor(lastLesson)&&<button className="primary-btn pod-cta" onClick={()=>{setModal('');setPodFocus(podFor(lastLesson)!.id);setTab('podcasts')}}>اسمع بودكاست الدرس <Headphones size={16}/></button>}<button className="text-button" style={{marginTop:10,justifyContent:'center',width:'100%'}} onClick={()=>setModal('')}>بعدين</button></div>:modalKeep==='profile'?<><h2>أهلاً بيك في كَلِّمْني</h2><div className="avatar-row"><label className="avatar-big"><img src={avatar||BASE+'/mascot/avatar-ram-round.webp'} alt="صورة الحساب"/><input type="file" accept="image/*" onChange={onAvatarFile} hidden/><span className="avatar-cam"><Camera size={13}/></span></label><div className="avatar-copy"><b>صورة الحساب</b><small>دوس على الصورة واختار صورة من تلفونك.</small>{avatar?<button className="text-button" onClick={()=>setAvatar('')}>شيل الصورة</button>:null}</div></div><div className="level-pick"><b>مستواك الحالي</b><div className="level-chips">{levels.map(lv=><button key={lv.id} className={'chip '+(level===lv.id?'active':'')} onClick={()=>{chooseLevel(lv.id);setToast('مستواك صار '+lv.id)}}>{lv.id}</button>)}</div><small className="muted">تبديل المستوى يفتح دروسه، وتقدمك القديم ما يضيعش.</small></div><p className="muted">شنو تحب نناديك؟</p><input className="name-input" value={name} onChange={e=>setName(e.target.value)} placeholder="اسمك"/><p className="muted" style={{marginTop:12,marginBottom:4,fontSize:13}}>الاسم كما يظهر في الشهادة (بالإنجليزي)</p><input className="name-input" dir="ltr" value={certName} onChange={e=>setCertName(e.target.value)} placeholder="Salem Ali"/>{/* توقيع الطالب على الشهادة */}<div className="sign-box"><div className="sign-head"><b>توقيعك على الشهادة</b><small>ارفع صورة توقيعك (PNG أو JPG) وتنحط في خانة الطالب.</small></div>{certSign?<div className="sign-preview"><img src={certSign} alt="توقيعك"/><div className="sign-btns"><label className="text-button sign-file">بدّلو<input type="file" accept="image/png,image/jpeg" onChange={onSignFile}/></label><button className="text-button" onClick={()=>saveCertSign('')}>امسحو</button></div></div>:<label className="text-button sign-file">ارفع صورة توقيعك<input type="file" accept="image/png,image/jpeg" onChange={onSignFile}/></label>}<small className="muted sign-note">لو ما رفعت، نكتب اسمك بخط اليد في الشهادة.</small></div>{IS_APP&&<div className="reminder-box"><div className="reminder-head"><b>تذكير يومي</b><small>ننبّهك كل يوم باش ما يطيرش درس اليوم. اختياري — بلا وقت ما نفعّلوش، وفي كل الأحوال لو غبت 3 أيام نذكّرك مرة وحدة.</small></div><div className="reminder-controls"><input className="name-input reminder-time" type="time" dir="ltr" value={reminderTime} onChange={e=>applyReminder(reminderOn,e.target.value)} aria-label="وقت التذكير"/><button className={'reminder-toggle '+(reminderOn?'on':'')} onClick={()=>applyReminder(!reminderOn,reminderTime)} aria-pressed={reminderOn}>{reminderOn?'مفعّل':'مطفي'}</button></div></div>}<div className="backup-row"><button className="text-button" onClick={()=>setModal('offline')}>المحمّل أوفلاين</button><button className="text-button" onClick={exportProgress}>صدّر تقدمك (ملف JSON)</button><label className="text-button backup-import">استورد تقدمك<input type="file" accept="application/json,.json" onChange={importProgress}/></label></div>{account&&account.uid?<div style={{marginTop:10,paddingTop:10,borderTop:'1px solid rgba(0,0,0,.08)'}}><p className="storage-note"><b>{(account.type==='google'?'حساب جوجل':'حساب إيميل')}</b>{account.email?<EmailLine email={account.email}/>:null}<br/>{account.type==='email'&&!account.verified?'إيميلك مش مؤكد — تقدّمك باقي في هذا الجهاز. أكّد الإيميل باش يتحفظ في حسابك.':(syncInfo.state==='syncing'?'جاري الحفظ في حسابك…':syncInfo.state==='error'?'المزامنة واقفة توا — بنعاودو لما يرجع النت.':syncInfo.at?'آخر مزامنة: '+new Date(syncInfo.at).toLocaleString('en-GB',{dateStyle:'short',timeStyle:'short'}):'تقدّمك محفوظ في حسابك ويتزامن بين أجهزتك.')}</p>{account.type==='email'&&!account.verified?<button className="primary-btn full" onClick={()=>{setModal('');setSignupOpen(true);setSignupMode('verify')}}>أكّد إيميلك <Mail size={16}/></button>:null}<button className="text-button" onClick={signOutNow}>تسجيل الخروج من هذا الجهاز</button></div>:<div style={{marginTop:10,paddingTop:10,borderTop:'1px solid rgba(0,0,0,.08)'}}><p className="storage-note">{account&&account.uid?(account.verified===false?'إيميلك مازال ما اتأكّدش: تقدّمك محفوظ في هذا الجهاز، وأول ما تدوس على رابط التأكيد يتزامن مع حسابك.':'تقدّمك محفوظ في حسابك ويتزامن بين أجهزتك — سجّل الدخول من أي جهاز وتلقاه.'):'تقدّمك محفوظ في هذا الجهاز بس — لو مسحت بيانات المتصفح ولا فتحت الموقع من جهاز ثاني، النقاط والدروس يرجعوا من الأول. سجّل حساب باش تقدّمك يمشي معاك.'}</p><button className="primary-btn full" onClick={()=>{setModal('');setSignupOpen(true);setSignupMode('choose')}}>سجّل حسابك <ArrowLeft size={16}/></button></div>}<button className="primary-btn full" onClick={()=>setModal('')}>حفظ <Check size={16}/></button></>:modalKeep==='settings'?<><h2>الإعدادات</h2>
<div className="rd-set-row"><span><b>أصوات الإجابة</b><small>صوت للصح وصوت مختلف للغلط</small></span><button className={'rd-toggle'+(rdSound?' on':'')} onClick={()=>{const v=!rdSound;setRdSound(v);setSoundOn(v);if(v)playFeedback('correct')}}>{rdSound?'مفعّلة':'مطفية'}</button></div>
<div className="rd-set-row"><span><b>الوضع الداكن</b><small>مظهر ليلي مريح للعين</small></span><button className={'rd-toggle'+(dark?' on':'')} onClick={()=>setDark(!dark)}>{dark?'مفعّل':'مطفي'}</button></div>
<div className="rd-set-row"><span><b>هدفك اليومي</b><small>{arNum(goalMin)} دقيقة في اليوم</small></span><button className="rd-toggle" onClick={()=>setModal('goal')}>بدّل</button></div>
<div className="rd-set-row"><span><b>المحمّل أوفلاين</b><small>دروس وصوت محفوظة على جهازك</small></span><button className="rd-toggle" onClick={()=>setModal('offline')}>شوف</button></div>
<div className="rd-set-row"><span><b>تقدّمك</b><small>صدّر نسخة احتياطية ولا استورد وحدة</small></span><span style={{display:'flex',gap:8}}><button className="rd-toggle" onClick={exportProgress}>صدّر</button><label className="rd-toggle" style={{cursor:'pointer'}}>استورد<input type="file" accept="application/json,.json" hidden onChange={importProgress}/></label></span></div>
<button className="primary-btn full" onClick={()=>setModal('')}>حفظ</button></>:modalKeep==='help'?<><h2>المساعدة</h2>
<p style={{fontWeight:600,lineHeight:1.9}}>كلّمني منصة ليبية مجانية لتعليم الإنجليزي: مسار من A0 لـ C1، منهج الإعدادي (أولى وثانية وثالثة)، مفردات وأنماط واستماع ومحادثة وبودكاست وتحدي لهجة. تقدّمك وشهاداتك محفوظة زي ما هي — التصميم بس هو اللي تبدّل.</p>
<div className="rd-set-row"><span><b>حدّد مستواك</b><small>اختبار قصير يقولك من وين تبدأ</small></span><button className="rd-toggle" onClick={()=>{setModal('');if(placementFinished||placementAt===0)startPlacement();setTab('placement')}}>ابدأ</button></div>
<div className="rd-set-row"><span><b>كلمة اليوم ومراجعة اليوم</b><small>مراجعة سريعة تثبّت اللي تعلمته</small></span><button className="rd-toggle" onClick={()=>setModal('review')}>افتح</button></div>
<div className="rd-set-row"><span><b>دفتر الأخطاء</b><small>أخطاءك محفوظة باش تراجعها</small></span><button className="rd-toggle" onClick={()=>setModal('mistakes')}>افتح</button></div>
<div className="rd-set-row"><span><b>الحقوق والتراخيص</b><small>مصادر المحتوى وتراخيصه</small></span><a className="rd-toggle" style={{textDecoration:'none'}} href={BASE+'/licenses/'}>شوف</a></div>
<button className="primary-btn full" onClick={()=>setModal('')}>تمام</button></>:modalKeep==='goal'?<><h2>هدفك اليومي</h2><p className="muted">اختار الوقت اللي يناسبك كل يوم.</p><div className="goal-options">{[10,20,30].map(n=><button key={n} className={goalMin===n?'active':''} onClick={()=>{setGoalMin(n);setModal('')}}>{arNum(n)} دقيقة</button>)}</div></>:<div className="done-modal"><h2>أهلاً بيك!</h2><p>يلا نبدوا أول درس إنجليزي.</p><button className="primary-btn" onClick={()=>{setModal('');setTab('learn')}}>ابدأ التعلّم <ArrowLeft size={16}/></button></div>}</m.div></m.div>}</AnimatePresence>}{pdfOpen&&<div className="pdfview-overlay"><PdfView file={pdfOpen.url} title={pdfOpen.title} onClose={()=>setPdfOpen(null)}/></div>}</div></MotionRoot>}
function ListeningSection({speak,addXP}:{speak:(s:string)=>void,addXP:(id:number)=>void}){
  const [lvl,setLvl]=useState(''),[i,setI]=useState(0),[answer,setAnswer]=useState(-1),[picked,setPicked]=useState(-1);
  const list=lvl?listeningItems.filter(x=>x[0]===lvl):listeningItems;
  const item=list[i%list.length],gid=listeningItems.indexOf(item);
  const pool=listeningItems.map(x=>x[2]).filter(t=>t!==item[2]);
  // one option per meaning: a repeated distractor made two identical choices
  const uniq=[...new Set(pool)];
  const d1=uniq.length?uniq[i%uniq.length]:'';
  const rest=uniq.filter(t=>t!==d1);
  const d2=rest.length?rest[(i*5+1)%rest.length]:'';
  const others=[d1,d2].filter(Boolean) as string[];
  const pos=Math.min(i%3,others.length);
  const shown=[...others.slice(0,pos),item[2],...others.slice(pos)];
  const levelCount=(lv:string)=>listeningItems.filter(x=>x[0]===lv).length;
  return <><Heading title="تمارين الاستماع" subtitle={arNum(listeningItems.length)+' مقاطع متدرجة — كل مستوى فيه جمل خاصة بيه. شغّل الجملة وحاول تفهم معناها.'}/>
    <div className="vocab-controls">
      <div className={'chip '+(lvl===''?'active':'')} {...kbAct(()=>{setLvl('');setI(0);setAnswer(-1)})}>الكل <b>{arNum(listeningItems.length)}</b></div>
      {levels.map(l=>l.id).filter(x=>levelCount(x)>0).map(x=><div key={x} className={'chip '+(lvl===x?'active':'')} {...kbAct(()=>{setLvl(x);setI(0);setAnswer(-1)})}>{x} <b>{levelCount(x)}</b></div>)}
    </div>
    <div className="listen-card"><div className="listen-icon"><Headphones/></div><span className="tag">{item[0]} · {arNum((i%list.length)+1)} / {arNum(list.length)}</span><h2>اسمع واختار</h2><p>لو احتجت، اسمع الجملة أكثر من مرة.</p><span className="play-large-wrap"><SayBtn text={item[1]} size={18} label="شغّل الجملة"/><button className="play-large" onClick={()=>speak(item[1])} aria-label="شغّل الجملة"><Play fill="currentColor"/> شغّل الجملة</button></span><div className="speed">تسجيل صوتي مرفق مع الموقع · يشتغل بدون إنترنت خارجي</div></div>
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
function PatternsSection(props:{speak:(s:string)=>void,level:string|null,onSeen:(en:string,q:number)=>void}){
  // الهيكل العظمي يبقى على الشاشة ثواني على نت ضعيف (حزمة الأنماط ثقيلة)، فالتبديل صار crossfade:
  // يختفي الهيكل 130ms ثم يدخل المحتوى بتلاشي — بدل ما ينقز من هيكل لمحتوى.
  return <AnimatePresence mode="wait" initial={false}>
    {dataLoaded
      ? <m.div key="ready" initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{duration:0.22,ease:EASE}}><PatternsBody {...props}/></m.div>
      : <m.div key="skel" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0,transition:{duration:0.13}}} transition={{duration:0.15}}><Heading title="أنماط الكلام" subtitle="عبارات جاهزة تستعملها في كلامك اليومي."/><Skeleton rows={3} label="جاري تحميل الأنماط…"/></m.div>}
  </AnimatePresence>;
}
function PatternsBody({speak,level,onSeen}:{speak:(s:string)=>void;level:string|null;onSeen:(en:string,q:number)=>void}){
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
      <span onClick={e=>e.stopPropagation()}><SayBtn text={cur.en} size={18} label="اسمع النمط"/></span>
    </div>
    <div className="review-actions"><button onClick={()=>next(1)}>صعبة · بكرة</button><button onClick={()=>next(2)}>عرفتها · 3 أيام</button><button onClick={()=>next(3)}>سهلة · أسبوع</button></div>
    <div className="note-box"><Sparkles size={14}/> <span>النمط الجاهز يخليك تحكي بسرعة من غير ما تركّب الجملة كلمة كلمة. راجعه من وقت لوقت، واستعمله في نفس الموقف.</span></div></>;
}
function HomeworkModal({title,content,state,onClose,onResult,onRemediation,onMistake,speak}:{title:string;content?:LessonContent;state:{score:number;passed:boolean;attempts:number;remPassed?:boolean;remAttempts?:number},onClose:()=>void,onResult:(score:number,passed:boolean)=>void,onRemediation:(score:number,passed:boolean)=>void,onMistake:(m:{question:string;userAnswer:string;correctAnswer:string;explanation:string})=>void,speak:(s:string)=>void}){
  // hooks first: never after an early return (the first open can happen before data lands)
  const [mode,setMode]=useState<'hw'|'rem'>('hw');
  const [i,setI]=useState(0),[choice,setChoice]=useState(''),[built,setBuilt]=useState<number[]>([]),[checked,setChecked]=useState(false),[score,setScore]=useState(0),[finished,setFinished]=useState(false);
  if(!dataLoaded)return <div className="lesson-modal"><Skeleton rows={3} label="قاعدين نحملوا الدرس…"/></div>;
  const data=(content||lessonContent[title]) as LessonContent;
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
      <p className="muted">نتيجتك <Num value={score}/> من {arNum(items.length)}. النجاح يحتاج {arNum(need)} صح.</p>
      {passed?<div className="note-box">✓ <span>{mode==='hw'?'الدرس اللي بعده تفتح. والنتيجة اتحفظت كنجاح.':'اختبار المراجعة نجح، والدرس اللي بعده تفتح. والنتيجة اتحفظت كنجاح.'}</span></div>:
        <><div className="note-box"><Sparkles size={14}/> <span>اقرا أنماط الدرس وكلماته مرة ثانية، وبعدها عاود المحاولة. الدرس اللي بعده ما يفتحش إلا لو تنجح فعلاً.</span></div>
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
function isoAr(txt:any){if(txt===undefined||txt===null)return null;const t=String(txt);const out:any[]=[];const re=/(\/[^\s\/]{1,24}\/)|([A-Za-z][A-Za-z0-9'\u2019.\-]*(?:\s+[A-Za-z][A-Za-z0-9'\u2019.\-]*)*)/g;let last=0,m:RegExpExecArray|null;while((m=re.exec(t))){if(m.index>last)out.push(t.slice(last,m.index));out.push(<bdi key={'b'+out.length} dir="ltr">{m[0]}</bdi>);last=m.index+m[0].length}if(last<t.length)out.push(t.slice(last));return out}
function LessonModal({title,content,fill,onFinish,speak}:{title:string;content?:LessonContent;fill:(v:any)=>any;onFinish:()=>void;speak:(s:string)=>void}){
  // hooks first: never after an early return
  const [step,setStep]=useState(0),[answer,setAnswer]=useState(-1),[picked,setPicked]=useState(-1),[visit]=useState(()=>Date.now().toString(36));
  if(!dataLoaded)return <div className="lesson-modal"><Skeleton rows={3} label="قاعدين نحملوا الدرس…"/></div>;
  const data=(content||lessonContent[title]) as LessonContent;
  const lvl=levels.find(lv=>lv.lessons.some(l=>l.title===title))?.id||'';
  const prod:ProductionItem[]=(lessonProduction[title]||[]).map((x:any)=>fill(x));
  const offlinePdfIds=readOffline().items.filter(i=>i.kind==='pdf').map(i=>i.id);
  if(!data) return <div className="lesson-modal"><p className="eyebrow">{title}</p><h2>الدرس قيد الإعداد</h2><button className="primary-btn full" onClick={onFinish}>رجوع <ArrowLeft size={16}/></button></div>;
  const lvlId=lvl||'A1';
  const speakItems=buildSpeakItems(title,data,lvlId);
  const openItems=(data.patterns||[]).slice(0,2).map((p:any)=>({en:p.en,ar:p.ar}));
  if(step===data.steps.length&&prod.length) return <div className="lesson-modal"><ProductionStep title={title} lessonId={data.id||title} items={prod} fill={fill} speak={speak} onDone={()=>setStep(step+1)}/></div>;
  if(step===data.steps.length+1&&speakItems.length) return <div className="lesson-modal"><SpeakStep lessonId={data.id||title} lvl={lvlId} items={speakItems} speak={speak} onDone={()=>setStep(step+1)}/></div>;
  if(step===data.steps.length+2&&openItems.length&&['B1','B2','C1','C2'].includes(lvlId)) return <div className="lesson-modal"><OpenAnswerStep lessonId={data.id||title} title={title} data={data} items={openItems} speak={speak} onDone={onFinish}/></div>;
  if(step>data.steps.length) return <div className="lesson-modal"><h2>كمّلت الدرس 👏</h2><p className="muted">كل خطوات الدرس كملت.</p><LessonPodcast lesson={title}/><button className="primary-btn full" onClick={onFinish}>كمّل <ArrowLeft size={16}/></button></div>;
  const st=data.steps[step];
  if(!st) return <div className="lesson-modal"><p className="eyebrow">{title}</p><h2>الدرس قيد الإعداد</h2><button className="primary-btn full" onClick={onFinish}>رجوع <ArrowLeft size={16}/></button></div>;
  const last=step===data.steps.length-1;
  const ord=perm(st.quiz.opts.length,title+'|'+step+'|'+visit);
  const shortEx=st.examples.length>0&&st.examples.every((ex:any)=>String(ex.en).trim().length<=4);
  const gridEx:any[]=shortEx?st.examples.slice(0,4):[];
  const detailEx:any[]=shortEx?st.examples.slice(4):[];
  const shortOpts=st.quiz.opts.every((o:any)=>String(o).length<=8);
  return <div className="lesson-modal ls">
    <div className="lesson-modal-top"><span className="tag">درس تفاعلي · {lvl}</span><span className="lesson-top-end">{data.id&&<a className={'pdf-chip'+(offlinePdfIds.includes('pdf:'+data.id)?' saved':'')} href={IS_APP?(IS_APP?BASE+'/pdfviewer/index.html?f=':BASE+'/pdfviewer/?f=')+encodeURIComponent(mediaUrl('pdf',data.id+'.pdf'))+'&t='+encodeURIComponent(title):BASE+'/pdf/'+data.id+'.pdf'} {...(IS_APP?{}:{download:true})}>{offlinePdfIds.includes('pdf:'+data.id)?'PDF ✓':'PDF'}</a>}{IS_APP&&offlinePdfIds.includes('pdf:'+data.id)&&<button className="pdf-del" title="احذف تحميل الـPDF" onClick={async()=>{try{await removeOffline('pdf:'+data.id)}catch{}finally{refreshOffline()}}}>×</button>}<span dir="ltr">{arNum(step+1)} / {arNum(data.steps.length)}</span></span></div>
    <div className="lesson-progress"><i style={{width:((step+1)/data.steps.length*100)+'%'}}/></div>
    {step===0&&lessonIdByTitle[title]?<figure className="ls-cover"><img src={BASE+'/lessons/'+lessonIdByTitle[title]+'.webp'} alt={'صورة الدرس: '+title} width={1200} height={675} loading="eager" decoding="async"/></figure>:null}
    <LessonPodcast lesson={title}/>
    <div className="ls-banner">
      <div className="ls-banner-txt"><h2>{st.title}</h2><p>{data.goal}</p></div>
      <span className="ls-banner-art" aria-hidden="true"><BookOpen size={38}/></span>
      <img className="ls-banner-mascot" src={BASE+'/mascot/ram-book.webp'} alt="" width={290} height={380} loading="eager" decoding="async" aria-hidden="true"/>
    </div>
    {shortEx?<div className="ls-letters">{gridEx.map((ex:any,i:number)=><div className="ls-letter" key={i}>
      <div className="ls-letter-top"><b dir="ltr">{ex.en}</b><SayBtn text={ex.en} size={16} label={'اسمع نطق: '+ex.en}/></div>
      <small className="ls-letter-ar">{isoAr(ex.ar)}</small>
      <span className="ls-listen">اسمع النطق</span>
    </div>)}</div>:<div className="ls-examples">{st.examples.map((ex:any,i:number)=><div className="ls-example-row" key={i}>
      <div className="ls-example-head"><b dir="ltr">{ex.en}</b><SayBtn text={ex.en} size={15} label={'اسمع نطق: '+ex.en}/></div>
      <small className="ls-example-ar">{isoAr(ex.ar)}</small>
    </div>)}</div>}
    <div className="ls-info">
      <span className="ls-badge"><Star size={11}/> معلومة مهمة</span>
      <p>{isoAr(st.note)}</p>
      <span className="ls-info-ico" aria-hidden="true"><Sparkles size={24}/></span>
    </div>
    {detailEx.length>0?<div className="ls-detail">
      <span className="ls-detail-tag">مثال: {detailEx[0].en}</span>
      <div className="ls-detail-split">
        <div className="ls-half"><small>اسم الحرف</small><span className="ls-half-val"><b dir="ltr">{detailEx[0].en}</b><SayBtn text={detailEx[0].en} size={15} label={'اسمع نطق: '+detailEx[0].en}/></span></div>
        <span className="ls-divider" aria-hidden="true"/>
        <div className="ls-half"><small>نطقه</small><b>{isoAr(detailEx[0].ar)}</b></div>
      </div>
      {detailEx.length>1?<div className="ls-detail-more">{detailEx.slice(1).map((ex:any,j:number)=><span key={j}><b dir="ltr">{ex.en}</b> — <span>{isoAr(ex.ar)}</span></span>)}</div>:null}
      <div className="ls-strip"><b>i</b><span>الرمز بين الشرطتين المايلتين ({(String(detailEx[0].ar).match(/\/[^\s\/]{1,24}\//)||[''])[0]||'/…/'}) هو النطق الدقيق، واللي بعد كلمة «تقريب» مساعدة بالعربي.</span></div>
    </div>:null}
    <div className="ls-quiz">
      <span className="ls-quiz-tag"><Zap size={11}/> سؤال سريع</span>
      <h3>{isoAr(st.quiz.q)}</h3>
      <div className={'ls-opts'+(shortOpts?' short':'')}>{ord.map((real,j)=><button key={j} className={'ls-opt '+(answer>=0?(answer===real?(real===st.quiz.correct?'correct':'wrong'):(real===st.quiz.correct?'correct':'')):(picked===real?'picked':''))} aria-pressed={picked===real} onClick={()=>{if(answer<0)setPicked(real)}} dir="auto">{st.quiz.opts[real]}</button>)}</div>
    </div>
    {answer>=0&&<p className={'quiz-why '+(answer===st.quiz.correct?'ok':'no')} dir={textDir(st.quiz.why)}>{answer===st.quiz.correct?'صح! ':<><b>مش صحيح.</b>{' الإجابة الصح: '}<b dir="auto">{st.quiz.opts[st.quiz.correct]}</b>{' — '}</>}{isoAr(st.quiz.why)}</p>}
    {data.id&&(IS_APP?<a className="text-button lesson-pdf-link" href={(IS_APP?BASE+'/pdfviewer/index.html?f=':BASE+'/pdfviewer/?f=')+encodeURIComponent(mediaUrl('pdf',data.id+'.pdf'))+'&t='+encodeURIComponent(title)}>افتح الدرس PDF <ArrowLeft size={14}/></a>:<a className="text-button lesson-pdf-link" href={BASE+'/pdf/'+data.id+'.pdf'} download>حمّل الدرس PDF <ArrowLeft size={14}/></a>)}
    <div className="lesson-actions"><button className="primary-btn full" disabled={answer<0&&picked<0} onClick={()=>{if(answer<0){if(picked<0)return;setAnswer(picked);return}if(last){if(prod.length){setStep(step+1);setAnswer(-1);setPicked(-1);return}onFinish()}else{setStep(step+1);setAnswer(-1);setPicked(-1)}}}>{answer<0?'أكّد':(last?(prod.length?'كمّل لتمارين الكتابة':'كمّل الدرس'):'التالي')} <ArrowLeft size={16}/></button></div>
    {answer<0&&<small className="answer-hint">اختار إجابة، وبعدها اضغط على «أكّد».</small>}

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
          {!shown&&<button className="primary" onClick={()=>{setShown(true);speak(cur[1])}}>شوف الجملة واسمعها.</button>}
          {shown&&ti<userTurns.length-1&&<button className="primary" onClick={()=>{setTi(ti+1);setShown(false)}}>الدور اللي بعده</button>}
          {shown&&ti>=userTurns.length-1&&<button className="primary" onClick={onClose}>كملت، ارجع للدروس.</button>}
          <button onClick={()=>setMode('listen')}>رجوع للحوار كامل</button>
        </div>
      </div>
      <div className="note-box"><Sparkles size={14}/> <span>حاول تقول الجملة بصوت عالي من معناها، وبعدها اضغط باش تشوف الإجابة الصح وتسمع النطق.</span></div>
    </div>;
  }
  return <div><span className="tag">موقف واقعي · {scenario[1]}</span><h2 className="dialogue-title">{title}</h2><p className="muted">{scenario[2]}. اسمع الحوار وجرّب تقوله بصوت عالي.</p><div className="dialogue-lines">{lines.map(([who,en,ar],i)=><div className={'dialogue-line '+(who==='You'?'mine':'')} key={i}><div className="line-speaker">{who==='You'?'أنت':'المتحدث'}</div><div className="line-en" dir="ltr">{en}<SayBtn text={en} size={15} label={'اسمع نطق: '+en}/></div><div className="line-ar">{ar}</div></div>)}</div><div className="dialogue-actions"><button onClick={()=>speakSeq(lines.map(x=>x[1]))}><Play size={15} fill="currentColor"/> اسمع الحوار</button><button onClick={startRole}><Mic size={15}/> جرّب الدور</button></div></div>}
const TED_CREDIT='المصدر: TED-Ed على يوتيوب — الترجمة العربية من عندنا.';
const seriesFor=(lv:string|null)=>{switch(lv){case 'A0':return 'LLE1-0';case 'A1':return 'LLE1';case 'A2':return 'LLE2';case 'B1':return 'EIM';case 'B2':return 'NW';case 'C1':return 'TED-C1';case 'C2':return 'TED-C2';default:return 'LLE1'}};
function VideosSection({level,levelOpen,onLocked}:{level:string|null;levelOpen:(l:string)=>boolean;onLocked:()=>void}){
  const [sid,setSid]=useState(seriesFor(level));
  useEffect(()=>{setSid(seriesFor(level))},[level]);
  const [series,setSeries]=useState<any[]|null>(null);
  const [credit,setCredit]=useState('');
  useEffect(()=>{let live=true;import('./videos').then(m=>{if(live){setSeries(m.videoSeries);setCredit(m.VOA_CREDIT)}}).catch(()=>{if(live)setSeries([])}) ;return()=>{live=false}},[]);
  const [off,setOff]=useState<Record<string,string>>(()=>offlineMap());
  // مشغّل يوتيوب ما يتحمّلش مع الصفحة: كل كارت يتفتح بضغطة
  const [ytLoaded,setYtLoaded]=useState<Record<string,boolean>>({});
  // لغة الترجمة اختيار عام للمكتبة كلها: يبقى محفوظ، ويخدم على كل مشغّل (فيديو مرفوع أو يوتيوب)
  const [capMode,setCapMode]=useState<'off'|'ar'|'en'>(()=>{try{const v=localStorage.getItem('kalimni:captions');return v==='ar'||v==='en'?v:'off'}catch{return 'off'}});
  const pickCap=(m:'off'|'ar'|'en')=>{setCapMode(m);try{localStorage.setItem('kalimni:captions',m)}catch{}};
  const [lvl,setLvl]=useState<string>(level||'A1');
  const [lockedPick,setLockedPick]=useState('');
  useEffect(()=>{if(level)setLvl(level)},[level]);
  const cycleCap=()=>pickCap(capMode==='off'?'ar':capMode==='ar'?'en':'off');
  const [play,setPlay]=useState<{i:number;t:number}>({i:-1,t:0});
  const stages=useRef<Record<string,any>>({});
  const [isFs,setIsFs]=useState('');
  const toggleFs=(key:string)=>{const el=stages.current[key];if(!el)return;const cur0=(document as any).fullscreenElement||(document as any).webkitFullscreenElement;if(!cur0){try{document.querySelectorAll('.video-stage video').forEach((v:any)=>{if(!el.contains(v))try{v.pause()}catch{}})}catch{}}const d:any=document;const cur=d.fullscreenElement||d.webkitFullscreenElement;if(cur){(d.exitFullscreen||d.webkitExitFullscreen||function(){}).call(d);return}const r=el.requestFullscreen||el.webkitRequestFullscreen;if(r){try{const pr:any=r.call(el);if(pr&&typeof pr.catch==='function')pr.catch(()=>{})}catch{}}};
  useEffect(()=>{const h=()=>{const d:any=document;const cur=d.fullscreenElement||d.webkitFullscreenElement;setIsFs(cur&&cur.dataset?cur.dataset.stage||'':'')};document.addEventListener('fullscreenchange',h);document.addEventListener('webkitfullscreenchange',h);return()=>{document.removeEventListener('fullscreenchange',h);document.removeEventListener('webkitfullscreenchange',h)}},[]);
  const videoSeries=series||[];
  if(!series)return <><Heading title="مكتبة الفيديو" subtitle="فيديوهات تعليمية من Voice of America Learning English وTED-Ed."/><Skeleton rows={3} label="قاعدين نحملوا مكتبة الفيديو…"/></>;
  const LV=['A0','A1','A2','B1','B2','C1','C2'];
  const seriesLevels=(sv:any)=>String(sv.level||'').split(/[–-]/).map((t:string)=>t.trim());
  const countAt=(l:string)=>videoSeries.filter((sv:any)=>seriesLevels(sv).includes(l)).reduce((n:number,sv:any)=>n+sv.items.length,0);
  const visible=videoSeries.filter((sv:any)=>seriesLevels(sv).includes(lvl));
  const active=visible.find((x:any)=>x.id===sid)||visible[0];
  return <div className="k-videos"><Heading title="مكتبة الفيديو" subtitle="فيديوهات تعليمية من Voice of America Learning English وTED-Ed — صوت واضح ومتدرّج."/>
  <div className="video-series video-levels">{LV.map(l=>{const ok=levelOpen(l);return <button key={l} className={'chip '+(lvl===l?'active':'')+(ok?'':' chip-locked')} aria-disabled={!ok} onClick={()=>{if(!ok){onLocked();setLockedPick(l);return}setLockedPick('');setLvl(l);setPlay({i:-1,t:0})}}>{ok?null:<Lock size={11} className="lock"/>} {l} <b>{arNum(countAt(l))}</b></button>})}</div>
  {lvl===level&&<p className="video-mine">محتوى لمستواك · {lvl}</p>}
  {(lockedPick||!levelOpen(lvl))?<p className="video-note">مكتبة المستوى {lockedPick||lvl} تتفتح مع دروسه — كمّل دروس المستوى اللي قبله وحدة وحدة وينفتح.</p>:!active?<p className="video-note">ما زال ما عندناش فيديوهات لهذا المستوى — قاعدين نجهّزوا محتواه.</p>:<>
  <div className="video-series">{visible.map(sv=><button key={sv.id} className={'chip '+(sv.id===sid?'active':'')} onClick={()=>{setSid(sv.id);setPlay({i:-1,t:0})}}>{sv.name} <b>{sv.level}</b></button>)}</div>
  <p className="video-series-note">{active.note}</p>
  <div className="video-list">{active.items.map((it:any,i:number)=>{
    const cues=it.cues||[];
    // آخر جملة بدات، وتنطفي كي يخلص وقتها (بين الجمل فترات سكوت)
    let cue:any=null;if(play.i===i){for(const c of cues){if(play.t>=c.s)cue=c;else break}if(cue&&play.t>cue.e+0.35)cue=null}
    return <div className="video-card" key={it.page+i}>
    <div className="video-head"><span className="tag">{it.level}</span>{!it.mp4&&!it.yt&&<span className="tag tag-audio">صوت فقط</span>}<b dir="ltr">{it.short}</b></div>
    {it.mp4?<div className="video-stage" data-stage={it.page+i} ref={(el:any)=>{stages.current[it.page+i]=el}}>
      <VideoPlayer src={off[it.mp4]?fileSrc(off[it.mp4]):it.mp4} poster={it.poster} onTime={(t)=>setPlay({i,t})} onFail={()=>{if(isOffline())announceOffline('video')}} capMode={capMode} onCap={cues.length?cycleCap:undefined}>
        {capMode!=='off'&&<div className="cap-overlay" aria-live="polite">
          {capMode==='ar'&&play.i===i&&cue&&<p className="cap-ar">{cue.ar}</p>}
          {capMode==='en'&&play.i===i&&cue&&<p className="cap-en" dir="ltr">{cue.en}</p>}
        </div>}
      </VideoPlayer>
      <button className="stage-fs" onClick={()=>toggleFs(it.page+i)} aria-label={isFs===String(it.page+i)?'اخرج من الشاشة الكاملة':'شاشة كاملة'}>{isFs===String(it.page+i)?<Minimize size={17}/>:<Maximize size={17}/>}</button>
    </div>
    :it.yt?<div className="video-stage yt-stage" data-stage={it.page+i} ref={(el:any)=>{stages.current[it.page+i]=el}}>
      {ytLoaded[it.yt]?<YouTubePlayer id={it.yt} capMode={capMode} onCap={cues.length?cycleCap:undefined} cues={cues} onTime={(t)=>setPlay({i,t})}>
        {capMode==='ar'&&play.i===i&&cue&&<div className="cap-overlay" aria-live="polite"><p className="cap-ar">{cue.ar}</p></div>}
        {capMode==='en'&&play.i===i&&cue&&<div className="cap-overlay" aria-live="polite"><p className="cap-en" dir="ltr">{cue.en}</p></div>}
      </YouTubePlayer>:<button type="button" className="yt-lazy" onClick={()=>setYtLoaded(p=>({...p,[it.yt]:true}))}><Play size={20}/><b>شغّل الفيديو</b><small>يوتيوب ما يتحمّلش إلا لما تضغط</small></button>}
      <button className="stage-fs" onClick={()=>toggleFs(it.page+i)} aria-label={isFs===String(it.page+i)?'اخرج من الشاشة الكاملة':'شاشة كاملة'}>{isFs===String(it.page+i)?<Minimize size={17}/>:<Maximize size={17}/>}</button>
    </div>
          :<><LazyMedia kind="audio" remote={it.audio}/><p className="video-note">درس صوتي: ما فيهاش ترجمة مكتوبة. شغّله واسمع.</p></>}
    {it.mp4&&cues.length===0&&<p className="cap-note cap-none">ما فيهاش ترجمة مكتوبة لهذا الفيديو.</p>}
    {it.yt&&cues.length===0&&<p className="cap-note cap-none">ما فيهاش ترجمة مكتوبة لهذا الفيديو.</p>}
    {it.yt&&cues.length>0&&<p className="cap-note">الترجمة العربية من عندنا: اضغط زر الترجمة جوّا المشغّل تبدّل عربي / إنجليزي / بدون.</p>}
    {it.mp4&&cues.length>0&&<div className="cap-tools">
      <div className="cap-langs">
        <button className={'cap-toggle '+(capMode==='ar'?'on':'')} onClick={()=>pickCap(capMode==='ar'?'off':'ar')} aria-pressed={capMode==='ar'}><bdi>عربي</bdi></button>
        <button className={'cap-toggle '+(capMode==='en'?'on':'')} onClick={()=>pickCap(capMode==='en'?'off':'en')} aria-pressed={capMode==='en'}><bdi dir="ltr">English</bdi></button>
      </div>
      <small className="cap-note">توقيت الترجمة تقريبي ومأخوذ من الصوت.</small>
    </div>}
    <p className="video-note">{it.note}</p>
    {it.mp4&&<VideoSave url={it.mp4} title={it.short} saved={!!off[it.mp4]} onSaved={()=>setOff(offlineMap())}/>}
    <div className="video-foot"><a href={it.page} target="_blank" rel="noopener noreferrer">{it.yt?'الفيديو على يوتيوب':'صفحة الدرس على VOA'}</a><small>{it.yt?TED_CREDIT:credit}</small></div>
  </div>})}</div></>}
  <div className="note-box"><Sparkles size={14}/> <span>الترجمة اختيارية وبتتخزن: اضغط زر <bdi>CC</bdi> جوّا المشغّل (حتى في الشاشة الكاملة) تبدّل عربي / إنجليزي / بدون، والفيديو ما يوقفش. توقيتها تقريبي، وتلقى المصدر الأصلي في صفحة الدرس.</span></div>
  </div>;
}

const POD_LEVELS=['A0','A1','A2','B1','B2','C1'];
const podFor=(lesson:string)=>podcastEpisodes.find(e=>e.lessons.includes(lesson));
const bidiAr=(s:string)=>s.split(/([A-Za-z][A-Za-z\u2019'.,!?\-]*(?:\s+[A-Za-z][A-Za-z\u2019'.,!?\-]*)*)/g).map((p,i)=>/[A-Za-z]/.test(p)?<bdi key={i} dir="ltr">{p}</bdi>:p);
const podClock=(s:number)=>{const m=Math.floor(s/60),r=Math.floor(s%60);return m+':'+(r<10?'0':'')+r};
function LessonPodcast({lesson}:{lesson:string}){
  const ep=podFor(lesson);
  const [open,setOpen]=useState(false);
  const [playing,setPlaying]=useState(false);
  const [t,setT]=useState(0);
  const [dur,setDur]=useState(0);
  const ref=useRef<HTMLAudioElement|null>(null);
  useEffect(()=>{setPlaying(false);setT(0);setDur(0)},[lesson]);
  const [dl,setDl]=useState<'idle'|'busy'|'done'|'err'>(ep&&podcastSaved(ep.id)?'done':'idle');
  const [local,setLocal]=useState(ep?podcastLocalSrc(ep.id):'');
  useEffect(()=>{setDl(ep&&podcastSaved(ep.id)?'done':'idle');setLocal(ep?podcastLocalSrc(ep.id):'')},[lesson]);
  const grab=async()=>{if(!ep)return;setDl('busy');try{const row=await downloadEpisode(ep.id,ep.audio);setLocal(fileSrc(row.uri));setDl('done')}catch(e){setDl('err')}};
  if(!ep)return null;   // درس بلا حلقة: ما يظهرش الكارت أصلاً
  // أغلفة البودكاست (/podcast/<id>.jpg) ما موجودة في الريبو، فالمشغّل يعرض صورة الدرس بدلها
  const coverSrc=lessonIdByTitle[lesson]?BASE+'/lessons/'+lessonIdByTitle[lesson]+'.webp':mediaHref(ep.image);
  const toggle=()=>{const el=ref.current;if(!el)return;if(el.paused){el.play().catch(()=>{})}else{el.pause()}};
  const seek=(s0:number)=>{const el=ref.current;if(!el)return;el.currentTime=s0;if(el.paused)el.play().catch(()=>{})};
  return <div className="lp">
    <audio ref={ref} src={local||mediaHref(ep.audio)} preload="none" onTimeUpdate={(e)=>setT(e.currentTarget.currentTime)} onLoadedMetadata={(e)=>setDur(e.currentTarget.duration)} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)}/>
    <div className="lp-row">
      <img className="lp-cover" src={coverSrc} alt="" width={38} height={38}/>
      <button className="lp-play" onClick={toggle} aria-label={playing?'وقفة':'شغّل بودكاست الدرس'}>{playing?<Volume2 size={16}/>:<Play size={14} fill="currentColor"/>}</button>
      <button className="lp-info" onClick={()=>setOpen(!open)} aria-expanded={open}>
        <b>بودكاست الدرس</b>
        <small dir="ltr">{ep.title}</small>
        <span className="lp-meta">{arNum(Math.round(ep.dur/60))} دقايق · {ep.level}</span>
      </button>
      <button type="button" className={"lp-tx"+(open?" on":"")} onClick={()=>setOpen(!open)} aria-expanded={open} aria-label={open?"سكّر نص الحلقة":"افتح نص الحلقة"}>{open?<X size={14}/>:<FileText size={14}/>}<span>{open?"سكّر":"النص"}</span></button>
      <small className="lp-time" dir="ltr">{podClock(t)} / {podClock(dur||ep.dur)}</small>
      {IS_APP?<button className="lp-dl" onClick={grab} disabled={dl==='busy'} aria-label="نزّل الحلقة" title={dl==='done'?'محمّلة — تشتغل بلا نت':(dl==='busy'?'قاعدين ننزّلوا…':'نزّل الحلقة ('+arNum(ep.mb)+' ميغا)')}>{dl==='done'?<Check size={15}/>:<Download size={15}/>}</button>:<a className="lp-dl" href={mediaHref(ep.audio)} download={'kalimni-'+ep.id+'.mp3'} aria-label="نزّل الحلقة" title={'نزّل الحلقة ('+arNum(ep.mb)+' ميغا)'}><Download size={15}/></a>}
    </div>
    {open&&<div className="lp-lines"><div className="lp-tx-head"><b>نص الحلقة — إنجليزي وترجمة</b><button type="button" className="lp-tx-close" onClick={()=>setOpen(false)} aria-label="سكّر النص"><X size={14}/></button></div>{ep.cues.map((c,i)=><button key={i} className={'lp-line'+(t>=c.s&&t<=c.e+0.5?' on':'')} onClick={()=>seek(c.s)}><span className="lp-en" dir="ltr">{c.en}</span><span className="lp-ar">{bidiAr(c.ar)}</span></button>)}</div>}
  </div>;
}

function PodcastsSection({level,focus,levelOpen,onLocked}:{level:string|null;focus?:string;levelOpen:(l:string)=>boolean;onLocked:()=>void}){
  const [lvl,setLvl]=useState<string>(level&&POD_LEVELS.includes(level)?level:'A1');
  const [lockedPick,setLockedPick]=useState('');
  useEffect(()=>{if(level&&POD_LEVELS.includes(level))setLvl(level)},[level]);
  const [open,setOpen]=useState('');
  useEffect(()=>{if(focus)setOpen(focus)},[focus]);
  const [showTx,setShowTx]=useState(true);
  const audio=useRef<HTMLAudioElement|null>(null);
  const [playing,setPlaying]=useState(false);
  const [buffering,setBuffering]=useState(false);
  const [audioErr,setAudioErr]=useState('');
  const [t,setT]=useState(0);
  const [dur,setDur]=useState(0);
  const eps=podcastEpisodes.filter(e=>e.level===lvl);
  const ep=eps.find(e=>e.id===open)||eps[0]||null;
  const epId=ep?ep.id:'';
  const [localSrc,setLocalSrc]=useState('');
  const [dlState,setDlState]=useState<'idle'|'busy'|'done'|'err'>('idle');
  useEffect(()=>{setT(0);setDur(0);setPlaying(false);setLocalSrc(ep?podcastLocalSrc(ep.id):'');setDlState(ep&&podcastSaved(ep.id)?'done':'idle')},[epId]);
  useEffect(()=>{const a=audio.current;if(a&&localSrc){try{a.load()}catch{}}},[localSrc]);
  const grab=async()=>{const cur=ep;if(!cur)return;setDlState('busy');try{const row=await downloadEpisode(cur.id,cur.audio);setLocalSrc(fileSrc(row.uri));setDlState('done')}catch(e){setDlState('err')}};
  const drop=async()=>{const cur=ep;if(!cur)return;try{await removeEpisode(cur.id)}catch{}setLocalSrc('');setDlState('idle')};
  const countAt=(l:string)=>podcastEpisodes.filter(e=>e.level===l).length;
  const toggle=async()=>{const a=audio.current;if(!a)return;
    if(!a.paused){a.pause();return}
    try{ a.muted=false; if(a.volume===0)a.volume=1; setAudioErr(''); setBuffering(true);
      if(a.readyState<2){try{a.load()}catch(e){}}
      await a.play();
    }catch(e){ setAudioErr('الصوت ما بداش — اضغط هنا تسمعه في المشغّل') }
    finally{ setBuffering(false) }
  };
  const seek=(s:number)=>{const a=audio.current;if(!a)return;a.currentTime=s;if(a.paused)a.play().catch(()=>{})};
  const active=ep?[...ep.cues].reverse().find(c=>t>=c.s-0.15&&t<=c.e+0.5):undefined;
  return <div className="k-pods">
    <Heading title="مكتبة البودكاست" subtitle="حلقات صوتية من إنتاج كَلِّمْني — كلام واضح بسرعة طبيعية، بكلمات مستواك بالضبط، ومعاها النص بالعربي."/>
    <div className="pod-levels">{POD_LEVELS.map(l=>{const ok=levelOpen(l);return <button key={l} className={'chip '+(lvl===l?'active':'')+(ok?'':' chip-locked')} aria-disabled={!ok} onClick={()=>{if(!ok){onLocked();setLockedPick(l);return}setLockedPick('');setLvl(l);setOpen('')}}>{ok?null:<Lock size={11} className="lock"/>} {l} <b>{arNum(countAt(l))}</b></button>})}</div>
    {level&&lvl===level&&<p className="pod-mine">محتوى لمستواك · {level}</p>}
    {(lockedPick||!levelOpen(lvl))?<p className="pod-note">بودكاست المستوى {lockedPick||lvl} يتفتح مع دروسه — كمّل دروس المستوى اللي قبله وحدة وحدة وينفتح.</p>:!eps.length?<p className="pod-note">ما زال ما عندناش بودكاست لهذا المستوى — قاعدين نجهّزوا حلقته.</p>:<>
      <div className="pod-list">{eps.map(e=>{const on=!!(ep&&e.id===ep.id);return <div className={'pod-card'+(on?' open':'')} key={e.id}>
        <button className="pod-head" onClick={()=>setOpen(on?'':e.id)} aria-expanded={on}>
          <img className="pod-cover" src={mediaHref(e.image)} alt="" width={72} height={72}/>
          <span className="pod-title"><span className="tag">{e.level}</span><b dir={/[\u0600-\u06FF]/.test(e.title)?'rtl':'ltr'}>{e.title}</b><small>{e.titleAr} · {arNum(Math.round(e.dur/60))} دقيقة</small></span>
          <span className="pod-toggle">{on?'−':'+'}</span>
        </button>
        {on&&<div className="pod-body">
          <p className="pod-what">{e.what}</p>
          <div className="pod-player">
            <audio key={e.id} ref={audio} src={localSrc||mediaHref(e.audio)} preload="auto" onTimeUpdate={ev=>setT(ev.currentTarget.currentTime)} onLoadedMetadata={ev=>setDur(ev.currentTarget.duration)} onPlay={()=>setPlaying(true)} onPlaying={()=>{setPlaying(true);setBuffering(false)}} onWaiting={()=>setBuffering(true)} onCanPlay={()=>setBuffering(false)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} onError={()=>{setBuffering(false);setAudioErr('الصوت ما تحمّلش — اضغط هنا تسمعه في المشغّل')}}/>
            <button className="pod-play" onClick={toggle} aria-label={playing?'وقفة':'شغّل'}>{buffering?<span className="pod-spin" aria-hidden="true"/>:playing?<Volume2 size={20}/>:<Play size={20} fill="currentColor"/>}</button>
            <div className="pod-bar" onClick={ev=>{const r=ev.currentTarget.getBoundingClientRect();const x=Math.max(0,Math.min(1,(ev.clientX-r.left)/r.width));seek(x*(dur||e.dur))}} role="slider" aria-label="موضع التشغيل" aria-valuenow={Math.round(t)} aria-valuemin={0} aria-valuemax={Math.round(dur||e.dur)} tabIndex={0}>
              <i style={{width:((dur?t/dur:t/e.dur)*100).toFixed(1)+'%'}}/>
            </div>
            <small className="pod-time" dir="ltr">{podClock(t)} / {podClock(dur||e.dur)}</small>
          </div>
          {audioErr&&<a className="pod-fallback" href={mediaHref(e.audio)} target="_blank" rel="noreferrer">{audioErr}</a>}
          <div className="pod-tools">
            {IS_APP?<button className="pod-dl" onClick={grab} disabled={dlState==='busy'}>{dlState==='done'?<><Check size={14}/> محمّلة — تشتغل بلا نت</>:<><Download size={14}/> {dlState==='busy'?'قاعدين ننزّلوا…':dlState==='err'?'ما نزّلتش — جرّب من جديد':'نزّل الحلقة'} <small>{arNum(e.mb)} ميغا</small></>}</button>:<a className="pod-dl" href={mediaHref(e.audio)} download={'kalimni-'+e.id+'.mp3'}><Download size={14}/> نزّل الحلقة <small>{arNum(e.mb)} ميغا</small></a>}
            {IS_APP&&dlState==='done'&&<button className="text-button" onClick={drop}>امسح التحميل</button>}
            <button className="pod-tx-toggle" onClick={()=>setShowTx(!showTx)}>{showTx?'خبّي النص':'وريّني النص'}</button>
          </div>
          {showTx&&<div className="pod-lines">{e.cues.map((c,i)=>{const sec=e.sections.find(s=>Math.abs(s.s-c.s)<0.25);const act=!!(active&&active.s===c.s);return <div key={i}>
            {sec&&<p className="pod-sec">{sec.ar}</p>}
            <button className={'pod-line'+(act?' on':'')} onClick={()=>seek(c.s)}>
              <span className="pod-who">{c.sp==='M'?'مايا':'دانيال'}</span>
              <span className="pod-en" dir="ltr">{c.en}</span>
              <span className="pod-ar">{bidiAr(c.ar)}</span>
            </button></div>})}</div>}
        </div>}
      </div>})}
    </div></>}
    <div className="note-box"><Sparkles size={14}/> <span>الحلقة من إنتاج كَلِّمْني، بكلمات مستواك. دوس على أي جملة في النص تسمعها من مكانها، وكرّر ورا الصوت.</span></div>
  </div>;
}

const SCEN_ICONS=[MessageCircle,Mic,Languages,BookOpen,Headphones,Library,Star,Trophy,Sparkles,Clock,User,Target];
const scenarioIconNode=(i:number)=>{const I=SCEN_ICONS[i%SCEN_ICONS.length];return <I size={22}/>;};
const BADGE_ICON:Record<string,any>={
  '\u{1F331}':<Sparkles size={24}/>,
  '\u{1F4DA}':<BookOpen size={24}/>,
  '\u{1F525}':<Flame size={24}/>,
  '\u{1F3A7}':<Headphones size={24}/>,
  '\u{1F5E3}\u{FE0F}':<MessageCircle size={24}/>,
  '\u{1F3C1}':<Star size={24}/>};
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
  // study hours for THIS level: the minutes of the lessons finished here. weekLog counts days,
  // not levels, so summing it put another level's study time on this certificate.
  const est=doneHere.reduce((s:number,t:string)=>{const x=l.lessons.find((y:any)=>y.title===t);return s+(x?x.minutes:0)},0);
  const hours=est>0?(est/60).toFixed(1)+' h':'—';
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
    if(offlineLeft()<=0){setMsg('وصلت للحد ('+arNum(OFFLINE.stored)+' ملفات محفوظة). امسح ملف باش تفضّي مكان.');return}
    setBusy(true);setMsg('');
    try{await saveVideoOffline(url,url,title);onSaved();setMsg('تم التحميل.')}
    catch(e:any){setMsg('ما قدرناش نحملوه: '+(e&&e.message?e.message:'خطأ'))}
    finally{setBusy(false)}
  };
  return <div className="offline-row"><button className="offline-btn" disabled={busy} onClick={go}>{busy?'قاعدين نحملوا…':'حمّله باش تشوفه من غير نت'}</button><small className={left<=0?'offline-msg':''}>باقي لك {arNum(left)} من {arNum(OFFLINE.stored)} ملفات</small>{msg&&<small className="offline-msg">{msg}</small>}</div>
}

function OfflineModal({tick,onChange}:{tick:number;onChange:()=>void}){
  useEffect(()=>{if(isNative())refreshOffline()},[]);
  const st=readOffline();
  const del=async(id:string)=>{try{await removeOffline(id)}catch{}finally{onChange()}};
  return <div className="offline-sheet"><h2>المحمّل أوفلاين</h2><p className={'muted'+(offlineLeft()<=0?' offline-msg':'')}>باقي لك {arNum(offlineLeft())} من {arNum(OFFLINE.stored)} ملفات محفوظة ({arNum(offlineUsed())} محفوظة توا). امسح ملف باش تفضّي مكان.</p>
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
  if(!item||state==='done')return <div className="prod"><h2>{round==='remedial'?'كمّلت جولة العلاج ✍️':'كملت الكتابة ✍️'}</h2><p className="prod-acc">دقة المحاولة الأولى: {arNum(Object.values(first).filter(v=>v==='correct').length)} من {arNum(Object.keys(first).length)}</p><button className="primary-btn full" onClick={()=>{save();onDone()}}>كمّل الدرس <ArrowLeft size={16}/></button></div>;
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


// الماسكوت الحيّ: نفس الصورة تبقى poster وfallback، والمقطع يتغيّر مع حالة اللحظة
// (idle=blink · greet=wave · cheer/celebrate=happy · oops=sad · think=انتظار)

/* ===== «قولها»: تسجيل صوت المتعلم داخل الدرس — بلا سيرفر وبلا فلوس ===== */
const STOP=new Set(['the','a','an','to','of','in','on','at','is','are','am','was','were','and','or','but','for','with','my','your','his','her','it','this','that','these','those','you','i','we','they','he','she','do','does','did','not','no','yes','have','has','had','can','could','would','will','be','been','from','by','as','so','if','please','very','quite','just','about','into','over','up','out','me','him','them','us','what','how','when','where','who','why','which','there','here']);
function blankOf(en:string){
  const parts=en.split(/\s+/);
  let best=-1,bestLen=0;
  parts.forEach((w,i)=>{const c=w.replace(/[^A-Za-z']/g,'');if(c.length>=4&&!STOP.has(c.toLowerCase())&&c.length>bestLen){best=i;bestLen=c.length}});
  if(best<0){for(let i=parts.length-1;i>=0;i--){const c=parts[i].replace(/[^A-Za-z']/g,'');if(c.length>=3){best=i;break}}}
  if(best<0)return null;
  const before=parts.slice(0,best).join(' ');
  const word=parts[best].replace(/[^A-Za-z'\-]/g,'');
  const after=parts.slice(best+1).join(' ');
  if(!word)return null;
  return {before,word,after};
}
function buildSpeakItems(title:string,data:LessonContent,lvl:string){
  const out:{kind:'word'|'sentence'|'template';en:string;ar:string;use?:string}[]=[];
  if(lvl==='A0'){
    (data.words||[]).slice(0,3).forEach(w=>out.push({kind:'word',en:w.en,ar:w.ar}));
    return out;
  }
  const tr=(lessonProduction[title]||[]).filter((x:any)=>x.type==='translate')[0];
  if(tr)out.push({kind:'sentence',en:tr.answer,ar:tr.cue});
  (data.patterns||[]).slice(0,2).forEach((p:any)=>out.push({kind:'template',en:p.en,ar:p.ar,use:p.use}));
  return out;
}
const sleepMs=(ms:number)=>new Promise(r=>setTimeout(r,ms));
function openRecDB():Promise<any>{return new Promise((res,rej)=>{try{const r=indexedDB.open('kalimni-rec',1);r.onupgradeneeded=()=>{try{r.result.createObjectStore('rec')}catch{}};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}})}
async function recSave(k:string,b:Blob){try{const db=await openRecDB();await new Promise((res,rej)=>{const tx=db.transaction('rec','readwrite');tx.objectStore('rec').put(b,k);tx.oncomplete=()=>res(null);tx.onerror=()=>rej(tx.error)})}catch{}}
async function recLoad(k:string):Promise<Blob|null>{try{const db=await openRecDB();return await new Promise((res,rej)=>{const tx=db.transaction('rec','readonly');const g=tx.objectStore('rec').get(k);g.onsuccess=()=>res(g.result||null);g.onerror=()=>rej(g.error)})}catch{return null}}
function SpeakStep({lessonId,lvl,items,speak,onDone}:{lessonId:string;lvl:string;items:{kind:'word'|'sentence'|'template';en:string;ar:string;use?:string}[];speak:(s:string)=>void;onDone:()=>void}){
  const [i,setI]=useState(0);
  const [typing,setTyping]=useState('');
  const [built,setBuilt]=useState<string>('');
  const [note,setNote]=useState<string>('');
  const [state,setState]=useState<'ask'|'rec'|'ready'>('ask');
  const [url,setUrl]=useState<string>('');
  const [err,setErr]=useState('');
  const [take,setTake]=useState<Take|null>(null);
  const [tries,setTries]=useState(0);
  const [voskCached,setVoskCached]=useState(false);
  const [voskDl,setVoskDl]=useState<number|null>(null);
  const takeBlob=useRef<Blob|null>(null);
  useEffect(()=>{let on=true;voskReady().then(ok=>{if(on)setVoskCached(ok)});return()=>{on=false}},[]);
  const recog=useRef<any>(null);const heard=useRef<string>('');const startedAt=useRef<number>(0);const nativeRec=useRef<boolean>(false);
  const rec=useRef<any>(null);const chunks=useRef<Blob[]>([]);const item=items[i];
  useEffect(()=>{let on=true;if(!item)return;recLoad('rec:'+lessonId+':'+i).then(b=>{if(on&&b){setUrl(URL.createObjectURL(b));setState('ready')}});return()=>{on=false}}, [lessonId,i]);
  if(!item)return null;
  const blank=item.kind==='template'?blankOf(item.en):null;
  const target=item.kind==='template'?(built||item.en):item.en;
  const startRec=async()=>{
    setErr('');
    try{
      const st=await navigator.mediaDevices.getUserMedia({audio:true});
      const mr=new MediaRecorder(st);
      chunks.current=[];
      mr.ondataavailable=(e:any)=>{if(e.data&&e.data.size)chunks.current.push(e.data)};
      mr.onstop=async()=>{
        st.getTracks().forEach((t:any)=>t.stop());
        const blob=new Blob(chunks.current,{type:chunks.current[0]?.type||'audio/webm'});
        takeBlob.current=blob;
        const durMs=Date.now()-startedAt.current;
        await recSave('rec:'+lessonId+':'+i,blob);
        setUrl(URL.createObjectURL(blob));
        setState('ready');
        try{recog.current&&recog.current.stop()}catch{}
        if(nativeRec.current){try{await stopNativeSpeech()}catch{};nativeRec.current=false}
        const w=sleepMs(700);await w;
        let res:Take|null=null;
        if(heard.current.trim().length>1){res=assessSpeech(target,heard.current,durMs);res.source='browser'}
        let cloudWhy:string|null=null;
        // متصفح بلا SpeechRecognition (هواوي مثلًا): نرفعوا التسجيل لسيرفر كَلِّمْني ونسمعوه هناك
        if(!res){
          const c=await transcribeCloud(blob);
          if(c.ok){
            const t=assessSpeech(target,c.text,durMs,c.words.map(w=>({word:w.word,conf:-1,start:w.start,end:w.end})));
            t.source='cloud';res=t;
          }else cloudWhy=cloudFailText(c.reason);
        }
        if(res&&res.method==='speech'){
          const ac=await acousticFor(blob,audioUrl(target));
          if(ac)applyAcoustic(res,ac.score);
          const vt=await runVosk(blob);
          if(vt)applyVosk(res,target,vt);
        }
        if(!res)res=await assessSignal(blob,target,cloudWhy?('ما قدرناش نسمعوا كلامك — '+cloudWhy+' قارن تسجيلك بالأصل، ولا عاود جرّب لما يتحسّن النت.'):undefined);
        setTake(res);
        setTries(t=>t+1);
        if(res.level==='again'){
          try{
            const key='kalimni:v1:weak-words';
            const all=JSON.parse(localStorage.getItem(key)||'{}');
            (res.missed||[]).slice(0,6).forEach((w:any)=>{
              if(w.length>2){
                const it={kind:'word' as any,id:w,front:w,back:''};
                addToReviewQueue(it as any);rateSrsItem(it as any,'hard' as any);
                all[w]=(all[w]||0)+1;
              }
            });
            localStorage.setItem(key,JSON.stringify(all));
          }catch{}
        } else recordMissionProgress('speaking-practice');
      };
      startedAt.current=Date.now();heard.current='';
      mr.start();rec.current=mr;setState('rec');setTake(null);
      const SR=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
      if(SR){try{const r=new SR();r.lang='en-US';r.continuous=true;r.interimResults=true;r.onresult=(e:any)=>{let t='';for(let k=0;k<e.results.length;k++){t+=e.results[k][0].transcript+' '}heard.current=t};r.onerror=()=>{};r.start();recog.current=r}catch{}}
      else {const started=await startNativeSpeech((t:string)=>{heard.current=t});if(started)nativeRec.current=true}

    }catch(e:any){const nm=String((e&&e.name)||'');
      setErr(nm==='NotFoundError'||nm==='DevicesNotFoundError'||nm==='OverconstrainedError'
        ?'ما لقيناش مايك في هذا الجهاز. التسجيل اختياري — تقدر تكمّل بلا تسجيل.'
        :nm==='NotAllowedError'||nm==='SecurityError'
        ?'ما عندناش صلاحية المايك. التسجيل اختياري — تقدر تكمّل بلا تسجيل، ولا تسمح بالميكروفون من إعدادات المتصفح وتجرّب.'
        :'ما قدرناش نوصلوا للمايك في المتصفح هذا. التسجيل اختياري — تقدر تكمّل بلا تسجيل.');
      setState('ask')}
  };
  const doVosk=async()=>{
    setVoskDl(0);
    const ok=await voskDownload(setVoskDl);
    setVoskDl(null);
    if(!ok)return;
    setVoskCached(true);
    const b=takeBlob.current;
    if(b&&take){const vt=await runVosk(b);if(vt){applyVosk(take,target,vt);setTake({...take})}}
  };
  const stopRec=()=>{try{rec.current&&rec.current.state!=='inactive'&&rec.current.stop()}catch{}};
  const rate=(q:number)=>{
    const rating=q<2?'hard':q===2?'good':'easy';
    const it={kind:'speak' as any,id:target,front:target,back:item.ar};
    addToReviewQueue(it as any);rateSrsItem(it as any,rating as any);
    if(i+1>=items.length){onDone();return}
    setI(i+1);setState('ask');setTyping('');setBuilt('');setUrl('');setErr('');setTake(null);
  };
  const skipSpeak=()=>{if(i+1>=items.length){onDone();return}setI(i+1);setState('ask');setTyping('');setBuilt('');setUrl('');setErr('');setNote('');setTake(null)};
  const nextFromVerdict=()=>{const q=take?take.level==='clear'?3:take.level==='almost'?2:0:2;rate(q)};
  return <div className="sayit">
    <div className="lesson-modal-top"><span className="tag">قولها بصوتك</span><span dir="ltr">{arNum(i+1)} / {arNum(items.length)}</span></div>
    <div className="lesson-progress"><i style={{width:((i+1)/items.length*100)+'%'}}/></div>
    <h2 className="sayit-title">{item.kind==='word'?'قول الكلمة':item.kind==='template'?'كمّل القالب وقوله':'قول الجملة'}</h2>
    {item.kind==='template'&&blank&&!built?<>
      <p className="sayit-ar">{isoAr(item.ar)}</p>
      <p className="sayit-tmpl" dir="ltr">{blank.before} <span className="sayit-blank">___</span> {blank.after}</p>
      <p className="sayit-hint">القالب هذا تستعمله {item.use||'في الكلام اليومي'} — اكتب كلمة من عندك تملا الفراغ.</p>
      <input className="prod-input" dir="ltr" lang="en" autoCapitalize="off" autoCorrect="off" spellCheck={false} value={typing} placeholder="كلمتك" onChange={e=>setTyping(e.target.value)}/>
      <div className="lesson-actions"><button className="primary-btn full" disabled={!/^[A-Za-z][A-Za-z'\-]{1,20}$/.test(typing.trim())} onClick={()=>{const chk=checkSlot(item.en,blank.word,typing.trim(),isRealEnglishWord);setBuilt(chk.corrected);setNote(chk.ok?'':chk.note)}}>ركّب الجملة</button></div>
    </>:<>
      <p className="sayit-sentence" dir="ltr">{target}</p>
      {note&&<p className="sayit-fix"><b>صحّحناها:</b> {note} قول الجملة الصحيحة.</p>}
      {item.ar&&<p className="sayit-ar">{isoAr(item.kind==='template'?(item.ar||''):item.ar)}</p>}
      <div className="sayit-row">
        <button className="sayit-listen" onClick={()=>speak(target)}><Volume2 size={16}/> اسمع الأصلي</button>
        {state!=='rec'?<button className="sayit-rec" onClick={startRec}><Mic size={16}/> {url?'سجّل من جديد':'سجّل صوتك'}</button>:<button className="sayit-rec on" onClick={stopRec}><Square size={14}/> وقّف التسجيل</button>}
      </div>
      {err&&<p className="sayit-err">{err}</p>}
      {state!=='rec'&&<p className="sayit-opt">التسجيل اختياري — تقدر تسمع وتكرّر وتكمّل بلا تسجيل.</p>}
      {state!=='rec'&&<div className="lesson-actions"><button className="primary-btn full skip-btn" onClick={skipSpeak}>تخطّي وكمّل بلا تسجيل <ArrowLeft size={16}/></button></div>}
      {url&&<div className="sayit-play"><span>تسجيلك:</span><audio src={url} controls preload="metadata"/></div>}
      {state==='ready'&&!take&&<p className="sayit-checking">قاعدين نقيّموا نطقك…</p>}
      {state==='ready'&&take&&<div className={'sayit-verdict '+take.level}>
        <b className="verdict-label">{take.label}</b>
        {take.method==='speech'?<span className="verdict-acc">{arNum(Math.round(take.accuracy*100))}% من الكلمات واضح</span>:<span className="verdict-acc">تقييم تقريبي</span>}
        <p className="verdict-note">{take.note}</p>
        {take.report&&<PronunciationReport report={take.report} speak={speak} vosk={take.vosk}/>}
        {!voskCached&&<div className="vosk-cta">
          <b>تبي رأي ثاني؟</b>
          <p>محرّك يسمع تسجيلك في جهازك ويقارنو حرف بحرف — يمسك الأزواج المتقاربة (letter / ladder) اللي Whisper يطبّعها.</p>
          {voskDl===null
            ?<button type="button" className="vosk-btn" onClick={doVosk}>نزّل محرّك Vosk ({MODEL_MB} ميغا، مرة وحدة)</button>
            :<div className="vosk-bar"><i style={{width:voskDl+'%'}}/><span>{arNum(voskDl)}%</span></div>}
        </div>}
        {take.missed.length>0&&<div className="verdict-missed">
          <b className="missed-title">هذي نقاط ضعفك في الجملة — قولها معايا:</b>
          {take.missed.slice(0,8).map((w:any,k:number)=>{let rep=0;try{rep=(JSON.parse(localStorage.getItem('kalimni:v1:weak-words')||'{}')[w]||0)}catch{};return <button className="missed-word" key={k} onClick={()=>speak(w)}>
            <span className="mw-en" dir="ltr">{w}</span>
            <span className="mw-ar">{arSpell(w)}</span>
            {rep>1&&<span className="mw-rep">ثاني مرة تغلط فيها</span>}
          </button>})}
        </div>}
        {take.level==='again'&&tries>0&&<small className="verdict-try">محاولة {arNum(tries)} — قولها معايا: اسمع الأصلي وقولها كلمة كلمة.</small>}
        <small className="verdict-src">{take.source==='cloud'?'التقييم من سمع الكلام على سيرفر كَلِّمْني (Whisper)، مقارن بكلمات الجملة — الصوت ما يتخزّنش.':take.method==='speech'?'التقييم من تعرّف المتصفح على كلامك، مقارن بكلمات الجملة.':'التقييم من المدة والصوت برك.'}</small>
      </div>}
      {state==='ready'&&take&&take.level!=='again'&&<div className="lesson-actions"><button className="primary-btn full" onClick={nextFromVerdict}>التالي <ArrowLeft size={16}/></button></div>}
      {state==='ready'&&take&&take.level==='again'&&tries<3&&<div className="lesson-actions"><button className="primary-btn full" onClick={()=>{setTake(null);setState('ask')}}>جرّب مرة ثانية <Mic size={16}/></button></div>}
      {state==='ready'&&take&&take.level==='again'&&tries>=3&&<div className="lesson-actions"><button className="primary-btn full" onClick={nextFromVerdict}>كمّل (ترجع في المراجعة)</button></div>}
      {state==='ready'&&take&&take.level!=='again'&&<button className="text-button sayit-retry" onClick={()=>{setTake(null);setState('ask')}}>سجّل من جديد</button>}
    </>}
  </div>;
}
function OpenAnswerStep({lessonId,title,data,items,speak,onDone}:{lessonId:string;title:string;data:LessonContent;items:{en:string;ar:string}[];speak:(s:string)=>void;onDone:()=>void}){
  const model=items.map(x=>x.en).join(' ');
  const [state,setState]=useState<'ask'|'rec'|'ready'>('ask');
  const [url,setUrl]=useState('');
  const [ans,setAns]=useState('');
  const [probs,setProbs]=useState<string[]|null>(null);
  const rec=useRef<any>(null);const chunks=useRef<Blob[]>([]);
  useEffect(()=>{let on=true;recLoad('rec:open:'+lessonId).then(b=>{if(on&&b){setUrl(URL.createObjectURL(b));setState('ready')}});return()=>{on=false}},[lessonId]);
  const startRec=async()=>{try{const st=await navigator.mediaDevices.getUserMedia({audio:true});const mr=new MediaRecorder(st);chunks.current=[];mr.ondataavailable=(e:any)=>{if(e.data&&e.data.size)chunks.current.push(e.data)};mr.onstop=async()=>{st.getTracks().forEach((t:any)=>t.stop());const b=new Blob(chunks.current,{type:chunks.current[0]?.type||'audio/webm'});await recSave('rec:open:'+lessonId,b);setUrl(URL.createObjectURL(b));setState('ready');recordMissionProgress('speaking-practice')};mr.start();rec.current=mr;setState('rec')}catch{setState('ask')}};
  return <div className="sayit">
    <div className="lesson-modal-top"><span className="tag">جاوب من عندك</span><span>سؤال مفتوح</span></div>
    <h2 className="sayit-title">جاوب في جملتين ولا ثلاث</h2>
    <p className="sayit-q">شن تقدر تقول عن «{title}»؟ استعمل القوالب اللي تعلمتها وقول شي من حياتك.</p>
    <textarea className="openq-input" dir="ltr" lang="en" rows={3} value={ans} placeholder="Write your answer in 2-3 sentences…" onChange={e=>{setAns(e.target.value);setProbs(null)}}/>
    <div className="lesson-actions"><button className="primary-btn full" disabled={ans.trim().length<6} onClick={()=>{const r=checkOpenAnswer(ans,items.map((x:any)=>x.en));setProbs(r.ok?[]:r.problems)}}>صحّح جوابي</button></div>
    {probs&&<div className={'openq-fb '+(probs.length?'no':'ok')}>{probs.length?<><b>راجع هذي الحوايج:</b><ul>{probs.map((p:any,i2:number)=><li key={i2}>{p}</li>)}</ul></>:<b>جوابك ماشي غالط في القواعد اللي في الدرس 👌</b>}</div>}
    <div className="openq-model"><b>جواب نموذجي:</b><p dir="ltr">{model}</p><button className="sayit-listen" onClick={()=>speak(model)}><Volume2 size={16}/> اسمعوه</button></div>
    <div className="sayit-row">{state!=='rec'?<button className="sayit-rec" onClick={startRec}><Mic size={16}/> {url?'سجّل من جديد':'سجّل جوابك'}</button>:<button className="sayit-rec on" onClick={()=>{try{rec.current&&rec.current.stop()}catch{}}}><Square size={14}/> وقّف</button>}</div>
    {url&&<div className="sayit-play"><span>جوابك:</span><audio src={url} controls preload="metadata"/></div>}
    <div className="lesson-actions"><button className="primary-btn full" onClick={onDone}>{state==='ready'?'كمّل الدرس':'فوته وكمّل'}<ArrowLeft size={16}/></button></div>
  </div>;
}

function MascotHero({state,className}:{state?:string;className?:string}){
  // خمس حالات: تنفّس (الافتراضي)، تحية أول زيارة، فرح، زعل، تفكير.
  // كلها مقاطع webm بشفافية، وواحد بس يلعب في نفس الوقت ويرجع للتنفّس.
  const [clip,setClip]=useState<ClipName>('blink');
  const [nonce,setNonce]=useState(0);
  useEffect(()=>{
    try{
      if(!sessionStorage.getItem('kalimni:greeted')){sessionStorage.setItem('kalimni:greeted','1');setClip('wave');setNonce(1)}
    }catch{}
  },[]);
  useEffect(()=>{
    if(!state)return;
    const c:ClipName=state==='happy'||state==='cheer'||state==='celebrate'||state==='achievement'?'happy':state==='sad'||state==='oops'?'sad':state==='think'?'think':state==='wave'||state==='greet'?'wave':'blink';
    setClip(c);setNonce(n=>n+1);
  },[state]);
  useEffect(()=>{
    const on=(e:any)=>{
      const s=e&&e.detail&&e.detail.state;if(!s)return;
      const m:any={cheer:'happy',celebrate:'happy',achievement:'happy',oops:'sad',think:'think',greet:'wave'};
      const c=m[s];if(!c)return;
      setClip(c);setNonce(n=>n+1);
    };
    window.addEventListener('kalimni:mascot',on);
    return ()=>window.removeEventListener('kalimni:mascot',on);
  },[]);
  return <MascotClip state={clip} restart={nonce} className={className||''}/>;
}
// Nothing external is requested until the learner presses play: the app must open offline.
let kalimniActiveVideo:any=null; // one player at a time: starting a video pauses the rest
function VideoPlayer({src,poster,onTime,onFail,capMode,onCap,children}:{src:string;poster?:string;onTime?:(t:number)=>void;onFail?:()=>void;capMode?:'off'|'ar'|'en';onCap?:()=>void;children?:any}){
  const ref=useRef<any>(null);
  const claim=()=>{const v=ref.current;if(!v)return;const prev=kalimniActiveVideo;if(prev&&prev!==v){try{prev.pause()}catch{}}kalimniActiveVideo=v;};
  useEffect(()=>{const v=ref.current;if(!v)return;const io=new IntersectionObserver((es)=>{es.forEach(en=>{if(!en.isIntersecting&&!v.paused){try{v.pause()}catch{}}})},{threshold:0.25});io.observe(v);return()=>{try{io.disconnect()}catch{}}},[]);
  const [playing,setPlaying]=useState(false);
  const [cur,setCur]=useState(0);
  const [dur,setDur]=useState(0);
  const toggle=()=>{const v=ref.current;if(!v)return;if(v.paused){claim();v.play().catch(()=>{});}else{v.pause();}};
  const seek=(t:number)=>{const v=ref.current;if(!v)return;try{v.currentTime=t}catch{}};
  const fmt=(t:number)=>{if(!isFinite(t)||t<0)t=0;const m=Math.floor(t/60),sec=Math.floor(t%60);return m+':'+String(sec).padStart(2,'0')};
  return <div className="vp-wrap">
    <video ref={ref} className="video-player" playsInline preload="none" src={src} poster={poster||undefined}
      onPlay={()=>{setPlaying(true);claim()}} onPause={()=>setPlaying(false)}
      onTimeUpdate={(e:any)=>{const v=e.target;setCur(v.currentTime);onTime&&onTime(v.currentTime)}}
      onLoadedMetadata={(e:any)=>setDur(e.target.duration||0)}
      onError={()=>{onFail&&onFail()}}/>
    {children}
    <div className="vctl">
      <button className="vctl-btn" onClick={toggle} aria-label={playing?'وقف':'شغّل'}>{playing?<Pause size={17}/>:<Play size={17} fill="currentColor"/>}</button>
      {onCap&&<button className={'vctl-cap '+(capMode&&capMode!=='off'?'on':'')} onClick={onCap} aria-label={'لغة الترجمة: '+(capMode==='ar'?'عربي':capMode==='en'?'إنجليزي':'بدون')} aria-pressed={capMode&&capMode!=='off'}><Languages size={15}/><span>{capMode==='ar'?'عربي':capMode==='en'?'EN':'CC'}</span></button>}
      <input className="vctl-seek" type="range" min={0} max={Math.max(1,Math.floor(dur))} step={1} value={Math.min(Math.floor(cur),Math.max(1,Math.floor(dur)))} onChange={(e)=>seek(Number(e.target.value))} aria-label="تقدّم الفيديو"/>
      <span className="vctl-time" dir="ltr">{fmt(cur)} / {fmt(dur)}</span>
    </div>
  </div>;
}
// مشغّل يوتيوب: نفس زر الترجمة اللي في المشغّل المرفوع، لكنه يوصّل ترجمة يوتيوب
// نفسها عن طريق IFrame API (loadModule / setOption) — بلا تحميل وبلا إعادة رفع.
const YT_API='https://www.youtube.com/iframe_api';
let ytApiPromise:Promise<any>|null=null;
function loadYT():Promise<any>{
  if(typeof window==='undefined')return Promise.resolve(null);
  const w:any=window;
  if(w.YT&&w.YT.Player)return Promise.resolve(w.YT);
  if(ytApiPromise)return ytApiPromise;
  ytApiPromise=new Promise((res)=>{const prev=w.onYouTubeIframeAPIReady;w.onYouTubeIframeAPIReady=()=>{try{prev&&prev()}catch{};res(w.YT)};if(!document.getElementById('yt-iframe-api')){const sc=document.createElement('script');sc.id='yt-iframe-api';sc.src=YT_API;sc.async=true;document.head.appendChild(sc)}});
  return ytApiPromise;
}
// مشغّل يوتيوب: نقرا الوقت من IFrame API كل 250ms ونعرض الترجمة تاعنا فوق الفيديو،
// ماشي ترجمة يوتيوب (C1/C2 ما عندهاش ترجمة عربية عند يوتيوب، وعندنا هي موجودة).
function YouTubePlayer({id,capMode,onCap,onTime,children}:{id:string;capMode?:'off'|'ar'|'en';onCap?:()=>void;onTime?:(t:number)=>void;cues?:any[];children?:any}){
  const host=useRef<HTMLDivElement|null>(null);
  const player=useRef<any>(null);
  const tick=useRef<any>(null);
  const onTimeRef=useRef(onTime);onTimeRef.current=onTime;
  useEffect(()=>{
    // وقت المشغّل من رسائل infoDelivery متاع IFrame API (أدق من الاستقصاء)
    const onMsg=(e:MessageEvent)=>{
      const f=host.current&&host.current.querySelector('iframe');
      if(!f||e.source!==f.contentWindow)return;
      try{const d=typeof e.data==='string'?JSON.parse(e.data):e.data;
        if(d&&d.event==='infoDelivery'&&d.info&&typeof d.info.currentTime==='number'&&d.info.playerState===1)onTimeRef.current&&onTimeRef.current(d.info.currentTime);
      }catch{}
    };
    window.addEventListener('message',onMsg);
    let dead=false;
    loadYT().then((Y:any)=>{
      if(dead||!Y||!Y.Player||!host.current)return;
      try{
        const inner=document.createElement('div');
        if(host.current){host.current.innerHTML='';host.current.appendChild(inner)}
        player.current=new Y.Player(inner,{videoId:id,playerVars:{playsinline:1,rel:0,modestbranding:1,origin:typeof location!=='undefined'?location.origin:''},events:{onReady:()=>{try{player.current.unloadModule('captions')}catch{};try{player.current.setOption&&player.current.setOption('captions','track',{})}catch{}}}});
      }catch{}
      if(tick.current)clearInterval(tick.current);
      tick.current=setInterval(()=>{const pl=player.current;if(!pl||typeof pl.getCurrentTime!=='function')return;try{const st=typeof pl.getPlayerState==='function'?pl.getPlayerState():1;if(st!==1)return;const t=pl.getCurrentTime();if(typeof t==='number')onTimeRef.current&&onTimeRef.current(t)}catch{}},250);
    }).catch(()=>{});
    return ()=>{dead=true;window.removeEventListener('message',onMsg);if(tick.current){clearInterval(tick.current);tick.current=null}try{player.current&&player.current.destroy&&player.current.destroy()}catch{};player.current=null};
  },[id]);
  return <div className="vp-wrap yt-wrap">
    <div className="yt-player" ref={host}/>
    {children}
    {onCap&&<button className={'stage-cap '+(capMode&&capMode!=='off'?'on':'')} onClick={onCap} aria-label={'لغة الترجمة: '+(capMode==='ar'?'عربي':capMode==='en'?'إنجليزي':'بدون')} aria-pressed={capMode&&capMode!=='off'}><Languages size={16}/><span>{capMode==='ar'?'عربي':capMode==='en'?'EN':'CC'}</span></button>}
  </div>;
}
function LazyMedia({kind,remote,local,onTime}:{kind:'video'|'audio';remote:string;local?:string;onTime?:(t:number)=>void}){
  const [on,setOn]=useState(false);
  const [failed,setFailed]=useState(false);
  const src=local?fileSrc(local):remote;
  if(!on)return <button className="media-start" onClick={()=>setOn(true)}><Play fill="currentColor"/> {kind==='video'?'شغّل الفيديو':'شغّل الصوت'}</button>;
  if(failed)return <p className="video-note media-fail">الفيديو هدا يحتاج اتصال بالنت. جرّب لما يرجع النت، أو حمّله وخليه عندك باش تشوفه من غير نت.</p>;
  return kind==='video'
    ? <video className="video-player" controls controlsList="nodownload nofullscreen" autoPlay playsInline preload="none" src={src} onError={()=>{setFailed(true);if(isOffline())announceOffline('video')}} onTimeUpdate={(e)=>onTime&&onTime((e.target as HTMLVideoElement).currentTime)}/>
    : <audio className="video-player" controls autoPlay preload="none" src={src} onError={()=>{setFailed(true);if(isOffline())announceOffline('audio')}}/>;
}
