'use client';
import {useEffect,useRef,useState} from 'react';
import {BASE,IS_APP} from './base';
import {isNative,fileSrc,offlineLeft,offlineUsed,offlineFind,readOffline,savePdfOffline,saveVideoOffline,removeOffline,OFFLINE,installLinkHandler,mediaUrl,mediaReady,mediaPrep,notifyUiReady,ensureAudio,refreshOffline,subscribeOffline,nativeLoadProfile,nativeSaveProfile} from './appkit';
import { Home, BookOpen, Headphones, MessageCircle, Library, User, Flame, Zap, ArrowLeft, Play, Check, Volume2, Sun, Moon, Target, Clock, ChevronLeft, Lock, Star, Menu, X, RotateCcw, Mic, Languages, Trophy, FileText } from 'lucide-react';
import {levels,placementQuestions,dialogueScenarios,dialogueAr,listeningItems,LevelId} from './curriculum';
import type {VideoItem} from './videos';
import type {LessonContent} from './lessons';
import {getDailyMissions,claimMission,getDueSrsItems,getWordOfDay,recordMissionProgress,addToReviewQueue,rateSrsItem,addMistake as addMistakeRaw,useKalimniStoreVersion,getMissionBonusXp} from '../lib/kalimni/store';
import {lessonIdByTitle} from '../lib/kalimni/content';
import type {ProductionItem} from './production';
import {patterns,lessonProduction,lessonContent,words,vocabWords,dataLoaded,loadData} from './data';
import {PdfView} from './pdf-view';
import {ReviewToday} from '../components/kalimni/ReviewToday';
import {WordOfDay} from '../components/kalimni/WordOfDay';
import {MistakesNotebook} from '../components/kalimni/MistakesNotebook';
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
  if(typeof v==='string')return v.replace(/\{\{SPELL_AR\}\}/g,spellToArabic(spell)).replace(/\{\{SPELL\}\}/g,spell).replace(/\{\{NAME_EN\}\}/g,nameEn).replace(/\{\{NAME_AR\}\}/g,nameAr);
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
const playOne=(text:string,attempt=0):HTMLAudioElement|undefined=>{const a=new Audio(mediaUrl('audio',audioSlug(text)+'.mp3'));mascotTalk(true);const retry=()=>{if(!audioPrepDone&&attempt<8){try{ensureAudio()}catch{};setTimeout(()=>{try{playOne(text,attempt+1)}catch{}},600);return true}return false};a.onended=()=>mascotTalk(false);a.onerror=()=>{if(retry())return;mascotTalk(false);sayFallback(text)};a.play().catch(()=>{if(retry())return;mascotTalk(false);sayFallback(text)});return a};
const speak=(text:string)=>{try{playOne(text)}catch{sayFallback(text)}};
const speakSeq=(lines:string[])=>{let i=0;const next=()=>{if(i>=lines.length){mascotTalk(false);return}const a=new Audio(mediaUrl('audio',audioSlug(lines[i])+'.mp3'));i++;mascotTalk(true);a.onended=next;a.onerror=next;a.play().catch(next)};next()};

const HASH_TAB:Record<string,string>={'':'dashboard','learn':'learn','vocab':'vocabulary','patterns':'patterns','listening':'listening','dialogues':'dialogues','videos':'videos','placement':'placement','achievements':'achievements'};
const nav=[['الرئيسية','dashboard',Home],['مسار التعلّم','learn',BookOpen],['المفردات','vocabulary',Library],['الأنماط','patterns',Languages],['الاستماع','listening',Headphones],['المحادثة','dialogues',MessageCircle],['مكتبة الفيديو','videos',Play],['تحديد المستوى','placement',Target],['إنجازاتك','achievements',Trophy]] as const;
const lessons=[{n:'أهلاً وسهلاً',sub:'التحيات والتعارف',level:'A0',time:'5 د',type:'درس تفاعلي',done:true},{n:'من أنا؟',sub:'الضمائر وفعل be',level:'A0',time:'8 د',type:'قواعد',done:false},{n:'في المقهى',sub:'اطلب قهوتك بالإنجليزي',level:'A1',time:'6 د',type:'موقف واقعي',done:false},{n:'يومي العادي',sub:'المضارع البسيط',level:'A1',time:'10 د',type:'قواعد',done:false}];
export default function App(){useKalimniStoreVersion();const [mascotMoment,setMascotMoment]=useState<MascotMoment|null>(null);const [importGate,setImportGate]=useState(false);const [offlineTick,setOfflineTick]=useState(0);const [mounted,setMounted]=useState(false);useEffect(()=>{setMounted(true);installLinkHandler();if(isNative())refreshOffline();const onVis=()=>{if(isNative()&&document.visibilityState==='visible')refreshOffline()};document.addEventListener('visibilitychange',onVis);window.addEventListener('focus',onVis);const un=subscribeOffline(()=>setOfflineTick(t=>t+1));return()=>{document.removeEventListener('visibilitychange',onVis);window.removeEventListener('focus',onVis);un()}},[]);const [prep,setPrep]=useState<{audio:boolean;started:boolean;pct:number}|null>(null);useEffect(()=>{if(!isNative())return;let alive=true;try{const n:any=(window as any).KalimniNative;n&&n.log&&n.log('boot step: app mounted')}catch{}const first=mediaPrep();audioPrepDone=first.audio;setPrep({audio:first.audio,started:first.started,pct:first.pct});requestAnimationFrame(()=>requestAnimationFrame(()=>{try{notifyUiReady()}catch{}try{const n:any=(window as any).KalimniNative;n&&n.log&&n.log('boot ok')}catch{}// the audio unpacks on its own 2s after the first frame: off the boot path, ready before it is needed
setTimeout(()=>{try{ensureAudio();const n:any=(window as any).KalimniNative;n&&n.log&&n.log('audio unpack scheduled')}catch{}},2000);}));const t=setInterval(()=>{const st=mediaPrep();audioPrepDone=st.audio;if(!alive)return;setPrep({audio:st.audio,started:st.started,pct:st.pct});if(st.audio)clearInterval(t)},500);return()=>{alive=false;clearInterval(t)}},[]);const [tab,setTab]=useState('dashboard'),[xp,setXp]=useState(0),[streak,setStreak]=useState(0),[done,setDone]=useState<string[]>([]),[modal,setModal]=useState(''),[dark,setDark]=useState(false),[wordIndex,setWordIndex]=useState(0),[vocabLevel,setVocabLevel]=useState(''),[certName,setCertName]=useState(''),[openLevels,setOpenLevels]=useState<string[]>([]),[hw,setHw]=useState<Record<string,{score:number;passed:boolean;attempts:number;remPassed?:boolean;remAttempts?:number}>>({}),[lastLesson,setLastLesson]=useState(''),[flipped,setFlipped]=useState(false),[quiz,setQuiz]=useState(0),[quizAnswer,setQuizAnswer]=useState(''),[name,setName]=useState('صديقي'),[onboard,setOnboard]=useState(false),[mobileOpen,setMobileOpen]=useState(false),[level,setLevel]=useState<LevelId|null>(null),[placementAt,setPlacementAt]=useState(0),[placementScore,setPlacementScore]=useState(0),[placementFinished,setPlacementFinished]=useState(false),[placementAnswer,setPlacementAnswer]=useState<number|null>(null),[selectedLevel,setSelectedLevel]=useState<LevelId>('A0'),[reviewDue,setReviewDue]=useState<Record<string,number>>({}),[dailyMin,setDailyMin]=useState(0),[lastDay,setLastDay]=useState(''),[today,setToday]=useState(''),[toast,setToast]=useState(''),[awarded,setAwarded]=useState(true),[placementList,setPlacementList]=useState<number[]>(placementQuestions.map((_,i)=>i)),[placementPer,setPlacementPer]=useState<number[]>([0,0,0,0,0,0]),[placementIndex,setPlacementIndex]=useState(0),[goalMin,setGoalMin]=useState(20),[goalAlt,setGoalAlt]=useState(0),[goalAltDay,setGoalAltDay]=useState(''),[weekLog,setWeekLog]=useState<Record<string,{l:number;w:number;m:number}>>({}),[nameGate,setNameGate]=useState(false),[gateName,setGateName]=useState(''),[levelDone,setLevelDone]=useState<string[]>([]),[learned,setLearned]=useState<string[]>([]),[listenDone,setListenDone]=useState<string[]>([]),[dailyDay,setDailyDay]=useState(''),[dataTick,setDataTick]=useState(0),[reminderOn,setReminderOn]=useState(false),[reminderTime,setReminderTime]=useState('20:00');
const [pdfOpen,setPdfOpen]=useState<{url:string;title:string}|null>(null);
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
const hydrated=useRef(false);
useEffect(()=>{try{const n:any=(window as any).KalimniNative;if(n&&n.log){let keys=0,kb=0;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i)||'';keys++;kb+=(k.length+(localStorage.getItem(k)||'').length)/1024}n.log('storage ls keys='+keys+' totalKB='+Math.round(kb))}}catch(e){}
// an update can empty the WebView store: bring the mirror back before anything reads it
try{if(IS_APP&&!localStorage.getItem('kalimni')){const bak=nativeLoadProfile();if(bak&&bak.length>2){let restored=0;try{const j=JSON.parse(bak);if(j&&j.keys&&typeof j.keys==='object'){for(const k of Object.keys(j.keys)){try{localStorage.setItem(k,String(j.keys[k]))}catch{}restored++}}else{localStorage.setItem('kalimni',bak);restored=1}}catch(e){localStorage.setItem('kalimni',bak);restored=1}try{const n:any=(window as any).KalimniNative;n&&n.log&&n.log('profile restored from backup: '+restored+' keys, '+bak.length+' bytes')}catch{}}}}catch(e){}
try{const d=JSON.parse(localStorage.getItem('kalimni')||'{}');if(d.xp)setXp(d.xp);if(d.done)setDone(d.done);if(d.name)setName(d.name);if(d.streak)setStreak(d.streak);if(d.level)setLevel(d.level);if(d.dailyDay!==undefined&&d.dailyDay!==dayKey(0)){setDailyMin(0)}else if(typeof d.dailyMin==='number')setDailyMin(d.dailyMin);if(d.dailyDay)setDailyDay(d.dailyDay);if(typeof d.goalMin==='number')setGoalMin(d.goalMin);if(d.weekLog)setWeekLog(d.weekLog);if(IS_APP&&!localStorage.getItem('kalimni'))setImportGate(true);if(!d.name||d.name==='صديقي')setNameGate(true);if(typeof d.goalAlt==='number')setGoalAlt(d.goalAlt);if(d.goalAltDay)setGoalAltDay(d.goalAltDay);if(d.levelDone)setLevelDone(d.levelDone);if(d.learned)setLearned(d.learned);if(d.listenDone)setListenDone(d.listenDone);if(d.reviewDue)setReviewDue(d.reviewDue);if(d.openLevels)setOpenLevels(d.openLevels);if(d.certName)setCertName(d.certName);if(d.hw)setHw(d.hw);if(typeof d.dark==='boolean')setDark(d.dark);if(d.lastDay)setLastDay(d.lastDay)}catch{}hydrated.current=true;},[]);
useEffect(()=>{let alive=true;loadData().then(()=>{if(alive)setDataTick(t=>t+1)}).catch(()=>{});return()=>{alive=false}},[]);
useEffect(()=>{try{const n:any=(window as any).KalimniNative;if(n&&typeof n.setDark==='function')n.setDark(!!dark)}catch{}},[dark]);
const applyReminder=(on:boolean,time:string)=>{setReminderOn(on);setReminderTime(time);const parts=time.split(':');const h=Number(parts[0])||20,m=Number(parts[1])||0;try{localStorage.setItem('kalimni:reminder',JSON.stringify({on,h,m}))}catch{}try{const n:any=(window as any).KalimniNative;if(n&&typeof n.setReminder==='function')n.setReminder(h,m,on)}catch{}};
useEffect(()=>{try{const r=JSON.parse(localStorage.getItem('kalimni:reminder')||'{}');const h=typeof r.h==='number'?r.h:20,m=typeof r.m==='number'?r.m:0;setReminderTime(String(h).padStart(2,'0')+':'+String(m).padStart(2,'0'));setReminderOn(!!r.on);const n:any=(window as any).KalimniNative;if(r.on&&n&&typeof n.setReminder==='function')n.setReminder(h,m,true)}catch{}},[]);
useEffect(()=>{if(!hydrated.current)return;const json=JSON.stringify({xp,done,name,streak,level,reviewDue,dailyMin,lastDay,goalMin,levelDone,learned,listenDone,dailyDay,hw,dark,openLevels,certName,goalAlt,goalAltDay,weekLog});localStorage.setItem('kalimni',json);if(IS_APP){const dump:Record<string,string>={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.indexOf('kalimni')===0)dump[k]=localStorage.getItem(k)||''}nativeSaveProfile(JSON.stringify({v:2,keys:dump}))}},[xp,done,name,streak,level,reviewDue,dailyMin,lastDay,goalMin,levelDone,learned,listenDone,dailyDay,hw,dark,openLevels,certName,goalAlt,goalAltDay,weekLog]);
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
    setToast(ok?'حفظنا ملف تقدمك في مجلد التنزيلات':'ما قدرناش نحفظو الملف في التنزيلات — جرّب من متصفح عادي');
    return;
  }
  const inWebView=/; wv\)/.test(navigator.userAgent)&&!/Chrome\/\d+\.\d+\.\d+\.\d+ Mobile/.test(navigator.userAgent);
  if(inWebView){setToast('التصدير ما يشتغلش داخل التطبيق — افتح الموقع في المتصفح وصدّر من هناك');return}
  try{
    const blob=new Blob([json],{type:'application/json'});
    const url=URL.createObjectURL(blob);const a=document.createElement('a');
    a.href=url;a.download=fname;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),5000);setToast('نزّلنا ملف تقدمك — احتفظ بيه');
  }catch{setToast('ما قدرناش ننزّلوا الملف — جرّب من متصفح عادي')}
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
  }catch{setToast('الملف ما ينفعش — لازم يكون ملف صدّرناه من كَلِّمْني')}
};
const markActive=()=>{const t=dayKey();if(lastDay===t)return;const cont=lastDay===dayKey(1);setStreak(cont?streak+1:1);setLastDay(t);if(cont)setToast('سلسلتك ولّت '+arNum(streak+1)+' '+daysLabel(streak+1)+' متتالية 🔥')};
const finish=(id:string)=>{const isNew=!done.includes(id);if(isNew)mascotMood('happy');const newDone=isNew?[...done,id]:done;if(isNew){setDone(newDone);setDailyMin(Math.min(goalMin,dailyMin+8));setDailyDay(dayKey(0))}setAwarded(isNew);setLastLesson(id);markActive();const lv=levels.find(l=>l.lessons.some(x=>x.title===id));const lvFinished=!!lv&&isNew&&lv.lessons.every(x=>newDone.includes(x.title))&&!levelDone.includes(lv.id);if(isNew){setXp(xp+25);recordMissionProgress('complete-lesson');bumpWeek('l',1);bumpWeek('m',8)}if(lvFinished){setLevelDone([...levelDone,lv.id]);setXp(xp+25+100);setModal('cert:'+lv.id+':fresh')}else setModal('done')};
const flat=levels.flatMap(lv=>lv.lessons.map(l=>({...l,lv:lv.id})));
const nextUp=flat.find(l=>!done.includes(l.title))||flat[flat.length-1];
const shownStreak=(lastDay===dayKey(0)||lastDay===dayKey(1))?streak:0;
const shuffleIdx=()=>placementQuestions.map((_,i)=>i).sort((a,b)=>placementQuestions[a].level-placementQuestions[b].level);
const startPlacement=()=>{setPlacementList(shuffleIdx());setPlacementAt(0);setPlacementScore(0);setPlacementPer([0,0,0,0,0,0]);setPlacementAnswer(null);setPlacementFinished(false)};
const curQ=placementQuestions[placementList[placementAt]]||placementQuestions[0];const placementTotal=levels.map((_,i)=>placementQuestions.filter(q=>Math.min(q.level,levels.length-1)===i).length);
const answerPlacement=()=>{if(placementAnswer===null)return;const ok=placementAnswer===curQ.correct;if(!ok)addMistake({source:'placement-test',lessonId:'placement-'+placementAt,lessonTitle:'تحديد المستوى',question:curQ.q,userAnswer:curQ.opts[placementAnswer]||'',correctAnswer:curQ.opts[curQ.correct]||'',explanation:curQ.skill||''});const per=[...placementPer];const ql=Math.min(curQ.level,levels.length-1);if(ok)per[ql]=per[ql]+1;setPlacementPer(per);setPlacementScore(placementScore+(ok?1:0));setPlacementAnswer(null);if(placementAt===placementQuestions.length-1){let idx=0;for(let i=0;i<levels.length;i++){if(per[i]>=2)idx=i}idx=Math.min(levels.length-1,idx);setPlacementIndex(idx);setSelectedLevel(levels[idx].id);setLevel(levels[idx].id);setPlacementFinished(true)}else setPlacementAt(placementAt+1)};
const missionBonus=getMissionBonusXp();const shownXp=xp+missionBonus;const offlinePdfIds=readOffline().items.filter(i=>i.kind==='pdf').map(i=>i.id);
const vocabList=vocabLevel?words.filter(w=>w.level===vocabLevel):words;const current=vocabList[wordIndex%vocabList.length]||words[0];const scheduleItem=(kind:'w'|'p',en:string,back:string,quality:number)=>{const rating=quality<2?'hard':quality===2?'good':'easy';const item={kind:(kind==='w'?'word':'pattern') as 'word'|'pattern',id:(kind==='w'?'word:':'pattern:')+en,front:en,back};addToReviewQueue(item);rateSrsItem(item,rating);recordMissionProgress('review-words');if(quality>=2){setXp(xp+2);markActive();if(kind==='w'&&!learned.includes(en)){setLearned([...learned,en]);recordMissionProgress('learn-words');bumpWeek('w',1)}}};
const scheduleReview=(quality:number)=>{scheduleItem('w',current.en,current.ar,quality);setFlipped(false);setWordIndex((wordIndex+1)%vocabList.length)};
const bumpWeek=(field:'l'|'w'|'m',amount:number)=>{const k=dayKey(0);setWeekLog(prev=>{const cur=prev[k]||{l:0,w:0,m:0};return {...prev,[k]:{...cur,[field]:(cur[field]||0)+amount}}})};
const weekTotals=(()=>{let l=0,w=0,m=0;for(let i=0;i<7;i++){const v=weekLog[dayKey(i)];if(v){l+=v.l||0;w+=v.w||0;m+=v.m||0}}return {l,w,m}})();
const srsMastered=(()=>{try{const raw=localStorage.getItem('kalimni:v1:srs-queue');if(!raw)return 0;const q=JSON.parse(raw);const arr=Array.isArray(q)?q:(q&&q.items?q.items:[]);return arr.filter((it:any)=>typeof it.dueAt==='number'&&it.dueAt>Date.now()).length}catch{return 0}})();
const nextProgress=(()=>{const lv=levels.find(l=>l.lessons.some(x=>x.title===nextUp.title));if(!lv)return 0;const idx=lv.lessons.findIndex(x=>x.title===nextUp.title);const doneCount=lv.lessons.slice(0,Math.max(0,idx)).filter(x=>done.includes(x.title)).length;return idx<=0?0:Math.round(doneCount/idx*100)})();
const dueLabel=(n:number)=>n===0?'ماكو عناصر مستحقة':n===1?'عنصر واحد مستحق':n===2?'عنصرين مستحقين':n<=10?arNum(n)+' عناصر مستحقة':arNum(n)+' عنصر مستحق';
const countLabel=(n:number,one:string,two:string,few:string,many:string)=>n===0?many:n===1?one:n===2?two:n<=10?arNum(n)+' '+few:arNum(n)+' '+many;
const missions=mounted?getDailyMissions():[];
const missionsDone=missions.filter(m=>m.completed).length;
const dueSrs=mounted?getDueSrsItems():[];
const dueCount=dueSrs.length;
const wod=mounted?getWordOfDay(vocabWords):null;
const heroLines=['يلا ناخذو 10 دقايق إنجليزي ونبداو بالدرس اللي وقفت فيه.','هلا بيك! نكمّلو من وين وقفنا؟','يوم جديد، خطوة جديدة — نبداو؟'];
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
const content=()=>{if(tab==='placement')return <><Heading title={placementFinished?'نتيجة تحديد المستوى':'اختبار تحديد المستوى'} subtitle={placementFinished?'هذا اقتراح بداية مناسب بناءً على إجاباتك. تقدر تبدأ أقل للمراجعة.':''+arNum(placementQuestions.length)+' سؤالاً من السهل للصعب. جاوب على اللي تعرفه باش نحدد بداية مناسبة.'}/>{placementFinished?<div className="placement-result"><div className="result-level">{levels[placementIndex].id}</div><h2>نقترح تبدأ من مستوى {levels[placementIndex].name}</h2><p>إجابات صحيحة: {arNum(placementScore)} من {arNum(placementQuestions.length)}. تفصيل المستويات: {levels.map((lv,i)=>lv.id+' '+arNum(placementPer[i])+'/'+arNum(placementTotal[i])).join(' · ')}</p><p className="muted">نحدد مستواك من أعلى مستوى جاوبت فيه صح سؤالين من ثلاثة، وبعدها نوقف.</p><button className="primary-btn" onClick={()=>setTab('learn')}>شوف مسارك <ArrowLeft size={16}/></button><button className="text-button" onClick={startPlacement}>أعد الاختبار</button></div>:<><div className="placement-count">السؤال {arNum(placementAt+1)} من {arNum(placementQuestions.length)}<div className="mini-progress"><i style={{width:`${(placementAt+1)/placementQuestions.length*100}%`}}/></div></div><div className="quiz-card placement-card"><span className="tag">{curQ.skill} · {levels[Math.min(curQ.level,levels.length-1)].id}</span><h2 dir="ltr">{curQ.q}</h2>{(()=>{const ord=perm(curQ.opts.length,'pl|'+placementAt+'|'+curQ.q);return ord.map(real=><button key={real} className={'answer-option '+(placementAnswer===real?(real===curQ.correct?'correct':'wrong'):'')} onClick={()=>setPlacementAnswer(real)} dir="auto">{curQ.opts[real]}</button>)})()}<button className="primary-btn full" disabled={placementAnswer===null} onClick={answerPlacement}>التالي <ArrowLeft size={16}/></button></div></>}</>;
if(tab==='learn')return <><Heading title="مسار التعلّم" subtitle="ستة مستويات واضحة. الدروس تنفتح بالتتابع بعد إكمال اللي قبلها."/><div className="path-intro"><b>بدايتك المقترحة: {level??'ما تحدد بعد'}</b><button className="text-button" onClick={()=>setTab('placement')}>غيّر المستوى باختبار <ArrowLeft size={14}/></button><button className="text-button" onClick={()=>setTab('videos')}>شوف فيديوهات المستوى <ArrowLeft size={14}/></button></div>{levels.map((lv,li)=>{const startIndex=level?levels.findIndex(x=>x.id===level):0,eligible=li>=startIndex,hwOK=(t:string)=>!!(hw[t]&&(hw[t].passed||hw[t].remPassed)),priorCompleted=levels.slice(startIndex,li).every(prev=>prev.lessons.every(x=>done.includes(x.title)&&hwOK(x.title))),levelLessons=lv.lessons,freeLevel=openLevels.includes(lv.id),completed=levelLessons.filter(x=>done.includes(x.title)).length,allDone=completed===levelLessons.length,levelComplete=allDone&&levelLessons.every(x=>hwOK(x.title));return <div className='catalog-level' key={lv.id}><div className="catalog-head"><span className="level-dot">{lv.id}</span><div><b>{lv.name}</b><p>{lv.goal}</p></div><span className="progress-label">{Math.round(completed/levelLessons.length*100)}%</span>{levelComplete?<span className="level-done-chip">مكتمل ✓</span>:allDone?<span className="level-done-chip pending">الدروس مكتملة · باقي الواجب</span>:null}{!freeLevel&&<button className="level-open-btn" onClick={()=>setModal('openlevel:'+lv.id)}>افتح كل الدروس</button>}</div><div className="level-lessons">{levelLessons.map((l,idx)=>{const prevL=levelLessons[idx-1],prevHw=prevL?hw[prevL.title]:undefined,prevOK=idx===0||(done.includes(prevL?.title)&&(!!prevHw?.passed||!!prevHw?.remPassed));const unlocked=freeLevel||(priorCompleted&&prevOK);return <div className="lesson-row-wrap" key={l.title}><button className={'lesson-row '+(done.includes(l.title)?'completed':'')+(unlocked?'':' locked-row')} key={l.title} aria-disabled={!unlocked} onClick={()=>{if(!unlocked){setToast(!eligible?'هذا المستوى مراجعة اختيارية — حدّد مستواك من «تحديد المستوى» وينفتح':'المستوى هذا مسكّر توه — كمّل دروس المستوى اللي قبله وحدة وحدة وينفتح');return}setModal('lesson:'+l.title)}}><span className="lesson-index">{done.includes(l.title)?<Check size={16}/>:String(idx+1).padStart(2,'0')}</span><span className="lesson-info"><b>{l.title}</b><small>{l.topic}</small></span><span className="lesson-meta">{l.minutes} د</span>{!unlocked?<Lock size={15} className="lock"/>:<ChevronLeft size={16}/>}</button>{unlocked&&<a className={'hw-btn pdf-btn'+(offlinePdfIds.includes('pdf:'+(lessonIdByTitle[l.title]||''))?' saved':'')} title="درس PDF" href={IS_APP?(IS_APP?BASE+'/pdfviewer/index.html?f=':BASE+'/pdfviewer/?f=')+encodeURIComponent(mediaUrl('pdf',(lessonIdByTitle[l.title]||'')+'.pdf'))+'&t='+encodeURIComponent(l.title):BASE+'/pdf/'+(lessonIdByTitle[l.title]||'')+'.pdf'} {...(IS_APP?{}:{download:true})} onClick={e=>e.stopPropagation()}>{offlinePdfIds.includes('pdf:'+(lessonIdByTitle[l.title]||''))?<Check size={14}/>:<FileText size={14}/>}<span>PDF</span></a>}{unlocked&&<button className={'hw-btn '+((hw[l.title]?.passed||hw[l.title]?.remPassed)?'done':'')} title="واجب الدرس" onClick={e=>{e.stopPropagation();setModal('homework:'+l.title)}}>{hw[l.title]?.passed||hw[l.title]?.remPassed?<Check size={14}/>:<Star size={14}/>}<span>الواجب</span></button>}</div>})}</div>{li<levels.length-1&&<div className="unlock-note"><Lock size={15}/><span>{freeLevel?'كل دروس المستوى مفتوحة للتجربة':!eligible?'مراجعة اختيارية — مهارات هذا المستوى سبق اختبارها':levelComplete?'المستوى مكتمل — تقدر تراجع أي درس':allDone?'باقي واجبات الدروس — النجاح في واجب كل درس يفتح المستوى الجاي':priorCompleted?'كمّل الدروس واختبر مستواك باش ينفتح المستوى الجاي':'كمّل دروس المستوى اللي قبله وحدة وحدة وينفتح'}</span></div>}</div>})}</>;
if(tab==='patterns')return <PatternsSection speak={speak} level={level} onSeen={(en:string,q:number)=>{scheduleItem('p',en,patterns.find(x=>x.en===en)?.ar||'',q);if(q>=2){if(!learned.includes('p:'+en))setLearned([...learned,'p:'+en]);setXp(xp+3);markActive()}}}/>;
if(tab==='vocabulary'){if(!dataLoaded)return <><Heading title="مفرداتك" subtitle="كلمات عملية تستخدمها في حياتك كل يوم."/><Skeleton rows={2} label="جاري تحميل المفردات…"/></>;return <><Heading title="مفرداتك" subtitle="كلمات عملية تستخدمها في حياتك كل يوم."/><div className="vocab-controls"><div className={"chip "+(vocabLevel===""?"active":"")} {...kbAct(()=>{setVocabLevel("");setWordIndex(0);setFlipped(false)})}>الكل <b>{arNum(words.length)}</b></div>{levels.map(l=>l.id).filter(lv=>words.some(w=>w.level===lv)).map(lv=><div key={lv} className={"chip "+(vocabLevel===lv?"active":"")} {...kbAct(()=>{setVocabLevel(lv);setWordIndex(0);setFlipped(false)})}>{lv} <b>{arNum(words.filter(w=>w.level===lv).length)}</b></div>)}</div><div className="flashcard" {...kbAct(()=>setFlipped(!flipped))}><div className="card-top"><span>{current.category}</span><span dir="ltr">{arNum(wordIndex+1)} / {arNum(vocabList.length)}</span></div><div className="word-main" dir="ltr">{flipped?current.ar:current.en}</div>{flipped&&<><p className="meaning-example" dir="ltr">{current.example}</p><p className="arabic-example">{current.exAr}</p></>}<div className="card-hint">{flipped?'اضغط باش تشوف الكلمة':'اضغط للكشف عن المعنى'}</div><button className="audio-btn" onClick={e=>{e.stopPropagation();speak(current.en)}}><Volume2 size={18}/> اسمع النطق</button></div><div className="review-actions"><button onClick={()=>scheduleReview(1)}>صعبة · بكرة</button><button onClick={()=>scheduleReview(2)}>عرفتها · 3 أيام</button><button onClick={()=>scheduleReview(3)}>سهلة · أسبوع</button></div><div className="note-box">💡 <span>راجع الكلمات على فترات متباعدة باش تثبت في ذاكرتك.</span></div></>;}
if(tab==='listening')return <ListeningSection speak={speak} addXP={(id:number)=>{const k=String(id);if(listenDone.includes(k))return;setListenDone([...listenDone,k]);setXp(xp+5);markActive();recordMissionProgress('listening-exercises');bumpWeek('m',2)}}/>;
if(tab==='videos')return <VideosSection/>;
if(tab==='dialogues')return <><Heading title="مواقف من الحياة" subtitle={arNum(dialogueScenarios.length)+" حواراً من مواقف يومية في ليبيا والسفر والدراسة والعمل، من الصفر للمتقدم."}/><div className="scenario-grid">{dialogueScenarios.map(([title,lvl,desc],i)=><button className="scenario" key={title} onClick={()=>setModal('dialogue:'+title)}><span className="scenario-icon">{['🔤','📝','🛎️','☎️','💼','🎓','🏅','🎨','🏨','👨‍👩‍👧','🩺','☕','🛍️','🧳','🏠','💬','🙋','🤝','👕','🔑','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬','💬'][i]}</span><span className="tag">{lvl}</span><b>{title}</b><small>{desc}</small><ArrowLeft size={16}/></button>)}</div></>;
if(tab==='achievements')return <><Heading title="إنجازاتك" subtitle="كل خطوة صغيرة تستاهل الاحتفال."/><button className="text-button" style={{marginBottom:12}} onClick={()=>setModal('mistakes')}>دفتر الأخطاء ←</button><div className="achievement-stats"><Stat label="مجموع النقاط" value={arNum(xp)+' XP'} icon={<Zap/>}/><Stat label="أيام متتالية" value={arNum(shownStreak)+' '+daysLabel(shownStreak)} icon={<Flame/>}/></div><div className="section-head"><h2>الشارات</h2></div><div className="badges">{[['🌱','أول خطوة','أكمل أول درس',done.length>0],['📚','جامع الكلمات','تعلّم 100 كلمة',learned.length>=100],['🔥','أسبوع قوي','تعلّم 7 أيام متتالية',streak>=7],['🎧','أذن ذهبية','أكمل 10 تمارين استماع',listenDone.length>=10]].map(([i,t,d,ok])=><div className={'badge '+(ok?'earned':'')} key={String(t)}><span>{i}</span><b>{t}</b><small>{d}</small></div>)}</div><div className="section-head"><h2>شارات المستويات</h2><span className="muted">{arNum(levelDone.length)} من {arNum(levels.length)}</span></div><div className="level-badges">{levels.map(lv=>{const earned=levelDone.includes(lv.id);return <button key={lv.id} className={'level-badge '+(earned?'earned':'')} onClick={()=>{if(earned)setModal('cert:'+lv.id)}} disabled={!earned}><span>{LEVEL_ICON[lv.id]||'🏅'}</span><b>{lv.id}</b><small>{earned?'شهادة':'مازال'}</small></button>})}</div><p className="muted level-badge-note">كل مستوى تكمّله يفتح شارته وشهادته باسمك.</p></>;
return <>
<div className="hx-hero">
  <p className="hx-eyebrow">{today}</p>
  <div className="hx-greet"><h1>أهلاً بيك، {name}!</h1></div>
  <div className="hx-mascot-row">
    {/* the app ships the still frame as plain html: no chunk, no WebGL, nothing to fail */}
    {IS_APP?<span className="hx-stage" aria-hidden="true"><img src={BASE+'/models/bunny-hero.png'} alt="" className="hx-poster"/></span>:<Mascot3D/>}
    <div className={"hx-bubble"+(mascotMoment?" hx-bubble-live":"")}>{mascotMoment?mascotMoment.line:heroLine}</div>
  </div>
  <div className="hx-goal">
    <div className="hx-goal-top"><span>هدف اليوم</span><b>{arNum(dailyMin)} من {arNum(goalMin)} دقيقة</b></div>
    <div className="hx-bar"><i style={{width:Math.min(100,Math.round((dailyMin/(goalMin||1))*100))+'%'}}/></div>
    <div className="hx-goal-foot">{dailyMin>=goalMin?'كمّلت هدف اليوم. '+(goalAlt?'مبروك!':'صحّيت!'):'باقي '+arNum(goalMin-dailyMin)+' دقايق وتحقق هدفك'}</div>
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
  {missions.length>0&&missionsDone===missions.length&&<p className="hx-cheer">🎉 خلّصت مهام اليوم كاملين — كمّل شوية زيادة باش تكسب مكافأة اليوم.</p>}
  {missions.map(m=><div className={'hx-mission'+(m.completed?' is-done':'')} key={m.id}>
    <button className="hx-mission-go" onClick={()=>goMission(m.type)} aria-label={m.title}>
      <div className="hx-mission-ico">{missionIcon(m.type)}</div>
      <div className="hx-mission-txt"><b>{m.title}</b><small>{arNum(m.progress)} من {arNum(m.target)} · {arNum(m.rewardXp)} XP</small></div>
    </button>
    {m.claimed?<span className="hx-done">✓</span>:m.completed?<button className="hx-claim" onClick={()=>{claimMission(m.id);setToast('خدت '+arNum(m.rewardXp)+' نقطة — كمّل!')}}>خُذ {arNum(m.rewardXp)} XP</button>:<span className="hx-pending">{arNum(m.progress)}/{arNum(m.target)}</span>}
  </div>)}
  {!missions.length&&<p className="muted" style={{fontSize:12}}>تجهيز مهام اليوم…</p>}
</div>
<div className="hx-duo">
  <div className="hx-card hx-word">
    <small>كلمة اليوم</small>
    {wod?<><b dir="ltr">{wod.english}</b><p>{wod.arabic}</p><em dir="ltr">{wod.example}</em>
      <div className="hx-word-actions"><button onClick={()=>speak(wod.english)} aria-label={'اسمع نطق: '+wod.english}>🔊 اسمع</button><button onClick={()=>setModal('wordquiz')}>اختبر نفسك</button></div></>:<p>—</p>}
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

return <div className={dark?'app dark':'app'}>{prep&&prep.started&&!prep.audio&&<div className="media-prep" role="status" aria-live="polite"><span>{'تجهيز الصوت'}{prep.pct>0?' '+arNum(prep.pct)+'%':''}</span><div className="media-prep-bar"><i style={{width:Math.max(6,prep.pct)+'%'}}/></div></div>}<div className={'sidebar-scrim '+(mobileOpen?'show':'')}/><aside className={'sidebar '+(mobileOpen?'mobile-show':'')}><div className="brand"><div className="brand-mark">ك</div><div><b>كَلِّمْني</b><small>ENGLISH, YOUR WAY</small></div><button className="close-menu" aria-label="إغلاق القائمة" onClick={()=>setMobileOpen(false)}><X/></button></div><button className="profile-mini" onClick={()=>setModal('profile')} aria-label="حسابي"><div className="avatar">{name.slice(0,1)}</div><div><b>{name}</b><small>متعلّم جديد{level?' · '+level:''}</small></div><span className="profile-xp"><Zap size={13}/>{arNum(shownXp)}</span></button><span className="nav-label">قائمة التعلّم</span><nav>{nav.map(([label,id,Icon])=><button key={id} className={'nav-link '+(tab===id?'active':'')} onClick={()=>{try{const n:any=(window as any).KalimniNative;n&&n.log&&n.log('nav start '+id);setTimeout(()=>{try{n&&n.log&&n.log('nav done '+id)}catch{}},1200)}catch{}if(id==='placement'&&(placementFinished||placementAt===0))startPlacement();setTab(id);setMobileOpen(false)}}><Icon size={19}/><span>{label}</span>{id==='vocabulary'&&<i className="nav-count">5</i>}</button>)}</nav><div className="sidebar-bottom"><div className="sidebar-promo"><div className="promo-icon">✦</div><b>كل يوم كلمة جديدة</b><p>20 دقيقة يومياً توصّلك لهدفك.</p><button onClick={()=>setTab('learn')}>ابدأ درس اليوم <ArrowLeft size={14}/></button></div><p className="storage-note mini">تقدمك محفوظ في متصفحك</p><div className="sidebar-foot"><button onClick={()=>setDark(!dark)}>{dark?<Sun size={17}/>:<Moon size={17}/>}<span>{dark?'الوضع الفاتح':'الوضع الداكن'}</span></button><button onClick={()=>setModal('profile')}><User size={17}/><span>حسابي</span></button></div></div></aside><main className="main"><header className="topbar"><button className="menu-btn" onClick={()=>setMobileOpen(true)} aria-label="القائمة"><Menu/></button><div className="crumb">كَلِّمْني <ChevronLeft size={14}/><b>{nav.find(x=>x[1]===tab)?.[0]||'الرئيسية'}</b></div><div className="top-actions"><button className="icon-button" onClick={()=>setDark(!dark)} aria-label="تغيير المظهر">{dark?<Sun size={18}/>:<Moon size={18}/>}</button><div className="top-xp"><Zap size={16}/>{arNum(shownXp)} <small>XP</small></div><button className="top-avatar" onClick={()=>setModal('profile')}>{name.slice(0,1)}</button></div></header><section className="page-content">{content()}</section><footer>مصمّم بحب للمتعلّمين في ليبيا <span>✦</span><small className="credit">الشخصية ثلاثية الأبعاد مبنية على نموذج Rabbitman من تصميم <a href="https://opengameart.org/content/animated-character-rabbitman" target="_blank" rel="noopener noreferrer">Carlos Esteban García Sánchez</a>، مرخّص <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> — عدّلناه (ألوان كَلِّمْني، بلا سيف ودرع، حركات مضافة).</small></footer></main>{importGate&&<div className="name-gate"><div className="name-gate-card import-card"><div className="name-gate-brand">كَلِّمْني</div><h1>هذا التطبيق الجديد</h1><p>كل الدروس والصوت والـPDF جوّا التطبيق، ويخدم بلا نت. لو كنت تستعمل الموقع من قبل، صدّر تقدمك من «حسابي» في المتصفح (ملف JSON) واستورده هنا باش ما تخسروش.</p><label className="primary-btn full import-btn">استورد تقدمك من الموقع<input type="file" accept="application/json,.json" onChange={async(e)=>{await importProgress(e);setImportGate(false);setTimeout(()=>location.reload(),600)}}/></label>{(window as any).KalimniNative&&<button className="text-button import-skip import-old" onClick={()=>{(window as any).KalimniNative.openOldApp()}}>افتح النسخة القديمة باش تصدّر تقدمك</button>}<button className="text-button import-skip" onClick={()=>setImportGate(false)}>ابدأ من جديد</button></div></div>}{nameGate&&<div className="name-gate"><div className="name-gate-card"><div className="name-gate-brand">كَلِّمْني</div><h1>شنو تحب نناديك؟</h1><p>الاسم يبان في الترحيب وفي تمارين التهجئة، وتقدر تبدّلو وقت ما تحب من «حسابي».</p><input autoFocus value={gateName} onChange={e=>setGateName(e.target.value)} placeholder="اسمك" maxLength={24} onKeyDown={e=>{if(e.key==='Enter'&&gateName.trim()){setName(gateName.trim());setNameGate(false);setToast('أهلاً بيك، '+gateName.trim()+'!')}}} /><button className="primary-btn full" disabled={!gateName.trim()} onClick={()=>{const v=gateName.trim();if(!v)return;setName(v);setNameGate(false);setToast('أهلاً بيك، '+v+'!')}}>يلا نبداو <ArrowLeft size={16}/></button><small className="name-gate-note">تقدّمك محفوظ في متصفحك بس.</small></div></div>}{toast&&<div className="toast" role="status" aria-live="polite">{toast}</div>}{modal&&<div className="modal-backdrop"><div className={"modal"+(modal.startsWith("cert:")?" cert-modal":"")} role="dialog" aria-modal="true" aria-label={dialogLabel} tabIndex={-1} ref={modalRef}><button className="modal-close" onClick={()=>setModal('')} aria-label="إغلاق"><X/></button>{modal.startsWith('lesson:')?<LessonModal title={modal.slice(7)} content={fillContent(lessonContent[modal.slice(7)])} fill={fillContent} onFinish={()=>finish(modal.slice(7))} speak={speak}/>:modal.startsWith('dialogue:')?<DialogueModal title={modal.slice(9)} arLines={fillContent(dialogueAr[modal.slice(9)])} speak={speak} onClose={()=>setModal('')}/>:modal.startsWith('levelup:')?<LevelUpModal lv={modal.slice(8)} onCert={()=>setModal('cert:'+modal.slice(8))} onClose={()=>setModal('')}/>:modal.startsWith('cert:')?<Certificate lv={modal.slice(5).split(':')[0]} fresh={modal.slice(5).indexOf(':fresh')>=0} name={name} certName={certName} onAchievements={()=>{setModal('');setTab('achievements')}}/>:modal.startsWith('homework:')?<HomeworkModal title={modal.slice(9)} content={fillContent(lessonContent[modal.slice(9)])} state={hw[modal.slice(9)]||{score:0,passed:false,attempts:0}} speak={speak} onClose={()=>setModal('')} onResult={(sc:number,passed:boolean)=>{const t=modal.slice(9);const cur=hw[t]||{score:0,passed:false,attempts:0};setHw({...hw,[t]:{...cur,score:Math.max(cur.score,sc),passed:cur.passed||passed,attempts:cur.attempts+1}});recordMissionProgress('correct-answers',sc)}} onRemediation={(sc:number,passed:boolean)=>{const t=modal.slice(9);const cur=hw[t]||{score:0,passed:false,attempts:0};setHw({...hw,[t]:{...cur,remPassed:cur.remPassed||passed,remAttempts:(cur.remAttempts||0)+1}})}} onMistake={(m)=>{const t=modal.slice(9);addMistake({source:'homework',lessonId:lessonIdByTitle[t]||t,lessonTitle:t,...m})}}/>:modal==='review'?<ReviewToday/>:modal==='wordquiz'?<WordOfDay vocabulary={vocabWords}/>:modal==='stats'?<div className="hx-sheet"><h2>تقدّمك</h2><div className="hx-sheet-row"><span>مجموع النقاط</span><b>{arNum(xp)} XP</b></div><div className="hx-sheet-row"><span>السلسلة</span><b>{arNum(shownStreak)} أيام</b></div><div className="hx-sheet-row"><span>مستواك</span><b>{level||'ما تحدد'}</b></div><div className="hx-sheet-row"><span>دروس مكتملة</span><b>{arNum(done.length)}</b></div><div className="hx-sheet-row"><span>كلمات تعلمتها</span><b>{arNum(learned.length)}</b></div><div className="hx-sheet-row"><span>هذا الأسبوع</span><b>{arNum(weekTotals.l)} درس · {arNum(weekTotals.w)} كلمة · {arNum(weekTotals.m)} دقيقة</b></div><button className="primary-btn full" onClick={()=>setModal('')}>تسكير</button></div>:modal==='mistakes'?<MistakesNotebook/>:modal==='offline'?<OfflineModal tick={offlineTick} onChange={()=>setOfflineTick(offlineTick+1)}/>:modal.startsWith('openlevel:')?<div className="done-modal"><h2>تنفتح كل دروس مستوى {modal.split(':')[1]}؟</h2><p>كل دروس المستوى تنفتح للتجربة، والنقاط ما تتحسبش إلا على الدروس اللي تكمّلها فعلاً.</p><button className="primary-btn full" onClick={()=>{const id=modal.split(':')[1];if(!openLevels.includes(id))setOpenLevels([...openLevels,id]);setModal('')}}>افتح الكل <Check size={16}/></button><button className="text-button" onClick={()=>setModal('')}>إلغاء</button></div>:modal==='done'?<div className="done-modal"><div className="done-icon">🎉</div><h2>{awarded?'ممتاز، كملت الدرس!':'راجعت الدرس من جديد'}</h2><p>{awarded?'خطوة حلوة في رحلتك. كسبت 25 نقطة.':'المراجعة تنفع، بس النقاط تتحسب مرة وحدة لكل درس.'}</p><div className="xp-reward">{awarded?<><Zap/> +25 XP</>:<>مراجعة</>}</div><button className="primary-btn" onClick={()=>setModal('homework:'+lastLesson)}>افتح الواجب <ArrowLeft size={16}/></button><button className="text-button" style={{marginTop:10,justifyContent:'center',width:'100%'}} onClick={()=>setModal('')}>بعدين</button></div>:modal==='profile'?<><h2>أهلاً بيك في كَلِّمْني</h2><p className="muted">شنو تحب نناديك؟</p><input className="name-input" value={name} onChange={e=>setName(e.target.value)} placeholder="اسمك"/><p className="muted" style={{marginTop:12,marginBottom:4,fontSize:13}}>الاسم كما يظهر في الشهادة (بالإنجليزي)</p><input className="name-input" dir="ltr" value={certName} onChange={e=>setCertName(e.target.value)} placeholder="Salem Ali"/>{IS_APP&&<div className="reminder-box"><div className="reminder-head"><b>تذكير يومي</b><small>ننبّهك كل يوم باش ما يطيرش درس اليوم.</small></div><div className="reminder-controls"><input className="name-input reminder-time" type="time" dir="ltr" value={reminderTime} onChange={e=>applyReminder(reminderOn,e.target.value)} aria-label="وقت التذكير"/><button className={'reminder-toggle '+(reminderOn?'on':'')} onClick={()=>applyReminder(!reminderOn,reminderTime)} aria-pressed={reminderOn}>{reminderOn?'مفعّل':'مطفي'}</button></div></div>}<div className="backup-row"><button className="text-button" onClick={()=>setModal('offline')}>المحمّل أوفلاين</button><button className="text-button" onClick={exportProgress}>صدّر تقدمك (ملف JSON)</button><label className="text-button backup-import">استورد تقدمك<input type="file" accept="application/json,.json" onChange={importProgress}/></label></div><p className="storage-note">تقدمك محفوظ في متصفحك بس. لو مسحت بيانات المتصفح أو فتحت الموقع من جهاز ثاني، النقاط والدروس يرجعوا من الأول — ماكو حساب ولا سيرفر.</p><button className="primary-btn full" onClick={()=>setModal('')}>حفظ <Check size={16}/></button></>:modal==='goal'?<><h2>هدفك اليومي</h2><p className="muted">اختار الوقت اللي يناسبك كل يوم.</p><div className="goal-options">{[10,20,30].map(n=><button key={n} className={goalMin===n?'active':''} onClick={()=>{setGoalMin(n);setModal('')}}>{arNum(n)} دقيقة</button>)}</div></>:<div className="done-modal"><h2>أهلاً بيك!</h2><p>يلا نبداو أول درس إنجليزي.</p><button className="primary-btn" onClick={()=>{setModal('');setTab('learn')}}>ابدأ التعلّم <ArrowLeft size={16}/></button></div>}</div></div>}{pdfOpen&&<div className="pdfview-overlay"><PdfView file={pdfOpen.url} title={pdfOpen.title} onClose={()=>setPdfOpen(null)}/></div>}</div>}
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
  return <><Heading title="تمارين الاستماع" subtitle={arNum(listeningItems.length)+' مقطعاً متدرجاً — كل مستوى بجمل خاصة فيه. شغّل الجملة وحاول تلتقط معناها.'}/>
    <div className="vocab-controls">
      <div className={'chip '+(lvl===''?'active':'')} {...kbAct(()=>{setLvl('');setI(0);setAnswer(-1)})}>الكل <b>{arNum(listeningItems.length)}</b></div>
      {levels.map(l=>l.id).filter(x=>levelCount(x)>0).map(x=><div key={x} className={'chip '+(lvl===x?'active':'')} {...kbAct(()=>{setLvl(x);setI(0);setAnswer(-1)})}>{x} <b>{levelCount(x)}</b></div>)}
    </div>
    <div className="listen-card"><div className="listen-icon"><Headphones/></div><span className="tag">{item[0]} · {arNum((i%list.length)+1)} / {arNum(list.length)}</span><h2>اسمع واختار</h2><p>اسمع الجملة أكثر من مرة إذا احتجت.</p><button className="play-large" onClick={()=>speak(item[1])} aria-label="شغّل الجملة"><Play fill="currentColor"/> شغّل الجملة</button><div className="speed">تسجيل صوتي مرفق مع الموقع · يشتغل بدون إنترنت خارجي</div></div>
    <div className="quiz-card"><h3>شن معنى الجملة؟</h3>{shown.map((x,j)=><button key={j} className={'answer-option '+(answer>=0?(j===pos?'correct':(j===answer?'wrong':'')):(picked===j?'picked':''))} onClick={()=>{if(answer<0)setPicked(j)}} dir="auto">{x}{answer>=0&&j===pos&&<Check size={16}/>}</button>)}
    {answer<0?<div className="lesson-actions"><button className="primary-btn full" disabled={picked<0} onClick={()=>{setAnswer(picked);if(picked===pos)addXP(gid)}}>تأكيد</button></div>
      :<><p className={'quiz-why '+(answer===pos?'ok':'no')} dir={textDir(item[2])}>{answer===pos?'صح! ':'مش الصح. '}الجملة: <bdi dir="ltr">{item[1]}</bdi> — معناها: {item[2]}</p>
      <div className="lesson-actions"><button className="primary-btn full" onClick={()=>{setI(i+1);setAnswer(-1);setPicked(-1)}}>الجملة التالية <ArrowLeft size={14}/></button></div></>}</div></>}
function Skeleton({rows=3,lines=2,label='جاري التحميل…'}:{rows?:number;lines?:number;label?:string}){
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
  if(!dataLoaded)return <><Heading title="أنماط الكلام" subtitle="عبارات جاهزة تستخدمها في كلامك اليومي."/><Skeleton rows={3} label="جاري تحميل الأنماط…"/></>;
  const list=lvl?patterns.filter(x=>x.level===lvl):patterns;
  const cur=list[i%list.length];
  const next=(q:number)=>{onSeen(cur.en,q);setFlipped(false);setI(i+1)};
  return <><Heading title="أنماط الكلام" subtitle={arNum(patterns.length)+' نمطاً جاهزاً تستخدمه في كلامك اليومي، مش كلمات بس. اضغط البطاقة تشوف معناه ووين تستخدمه.'}/>
    <div className="vocab-controls">
      <div className={'chip '+(lvl===''?'active':'')} {...kbAct(()=>{setLvl('');setI(0);setFlipped(false)})}>الكل <b>{arNum(patterns.length)}</b></div>
      {['A0','A1','A2','B1','B2','C1'].filter(x=>patterns.some(p=>p.level===x)).map(x=><div key={x} className={'chip '+(lvl===x?'active':'')} {...kbAct(()=>{setLvl(x);setI(0);setFlipped(false)})}>{x} <b>{arNum(patterns.filter(p=>p.level===x).length)}</b></div>)}
    </div>
    <div className="flashcard" {...kbAct(()=>setFlipped(!flipped))}>
      <div className="card-top"><span>{cur.lesson} · {cur.level}</span><span dir="ltr">{arNum((i%list.length)+1)} / {arNum(list.length)}</span></div>
      <div className="word-main" dir="ltr" style={{fontSize:24,lineHeight:1.6,marginTop:38}}>{cur.en}</div>
      {flipped&&<><p className="meaning-example">{cur.ar}</p><p className="arabic-example">استخدمه: {cur.use}</p></>}
      <div className="card-hint">{flipped?'اضغط باش ترجع للإنجليزي':'اضغط للكشف عن المعنى ووقت الاستخدام'}</div>
      <button className="audio-btn" onClick={e=>{e.stopPropagation();speak(cur.en)}}><Volume2 size={18}/> اسمع النمط</button>
    </div>
    <div className="review-actions"><button onClick={()=>next(1)}>صعبة · بكرة</button><button onClick={()=>next(2)}>عرفتها · 3 أيام</button><button onClick={()=>next(3)}>سهلة · أسبوع</button></div>
    <div className="note-box">💡 <span>النمط الجاهز يخليك تحكي بسرعة بدون ما تركب الجملة كلمة كلمة. راجعه كل فترة، واستخدمه في نفس الموقف.</span></div></>;
}
function HomeworkModal({title,content,state,onClose,onResult,onRemediation,onMistake,speak}:{title:string;content?:LessonContent;state:{score:number;passed:boolean;attempts:number;remPassed?:boolean;remAttempts?:number},onClose:()=>void,onResult:(score:number,passed:boolean)=>void,onRemediation:(score:number,passed:boolean)=>void,onMistake:(m:{question:string;userAnswer:string;correctAnswer:string;explanation:string})=>void,speak:(s:string)=>void}){
  if(!dataLoaded)return <div className="lesson-modal"><Skeleton rows={3} label="جاري تحميل الدرس…"/></div>;
  const data=(content||lessonContent[title]) as LessonContent;
  const [mode,setMode]=useState<'hw'|'rem'>('hw');
  const [i,setI]=useState(0),[choice,setChoice]=useState(''),[built,setBuilt]=useState<number[]>([]),[checked,setChecked]=useState(false),[score,setScore]=useState(0),[finished,setFinished]=useState(false);
  if(!data) return <div><p className="eyebrow">{title}</p><h2>الواجب قيد الإعداد</h2><button className="primary-btn full" onClick={onClose}>رجوع <ArrowLeft size={16}/></button></div>;
  const hwItems=data.homework||[];
  const remItems=(()=>{
    const ps=(data.patterns||[]).slice(0,2).map((p:any)=>({type:'choice' as const,prompt:'شن معنى هذا النمط؟',sentence:p.en,options:[p.ar,...(data.patterns||[]).filter((x:any)=>x.ar!==p.ar).slice(0,2).map((x:any)=>x.ar)],answer:p.ar,why:p.use}));
    const ws=(data.words||[]).slice(0,3).map((w:any)=>({type:'choice' as const,prompt:'شن معنى هذه الكلمة؟',sentence:w.en,options:[w.ar,...(data.words||[]).filter((x:any)=>x.ar!==w.ar).slice(0,2).map((x:any)=>x.ar)],answer:w.ar,why:'كلمة من درس «'+title+'».'}));
    return [...ps,...ws];
  })();
  const items=mode==='hw'?hwItems:remItems;
  const need=mode==='hw'?Math.max(4,Math.ceil(items.length*0.7)):Math.max(3,Math.ceil(items.length*0.7));
  const restart=()=>{setI(0);setChoice('');setBuilt([]);setChecked(false);setScore(0);setFinished(false)};
  if(finished){
    const passed=score>=need;
    const canRemediate=mode==='hw'&&!passed&&state.attempts>=2;
    return <div><span className="tag">{mode==='hw'?'واجب الدرس':'اختبار المراجعة'} · {title}</span><h2>{passed?(mode==='hw'?'نجحت في الواجب!':'نجحت في اختبار المراجعة!'):'قريب، حاول مرة ثانية'}</h2>
      <p className="muted">نتيجتك {arNum(score)} من {arNum(items.length)}. النجاح يحتاج {arNum(need)} صح.</p>
      {passed?<div className="note-box">✓ <span>{mode==='hw'?'الدرس الجاي مفتوح. النتيجة محفوظة كنجاح.':'اختبار المراجعة نجح، والدرس الجاي مفتوح. النتيجة محفوظة كنجاح.'}</span></div>:
        <><div className="note-box">💡 <span>اقرا أنماط الدرس وكلماته مرة ثانية، وبعدها عاود. الدرس الجاي ما يفتحش إلا بنجاح حقيقي.</span></div>
        <div className="quiz-card"><h3>أنماط الدرس</h3>{(data.patterns||[]).map(p=><div className="ex-row" key={p.en}><div className="ex-en" dir="ltr">{p.en}</div><div className="ex-ar">{p.ar} — {p.use}</div></div>)}</div></>}
      <div className="dialogue-actions">
        {passed?<button onClick={onClose}>كمّل</button>:<button onClick={onClose}>حفظ المحاولة</button>}
        <button onClick={restart}>أعد المحاولة</button>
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
    {checked&&<p className={'quiz-why '+(ok?'ok':'no')} dir={textDir(item.why)}>{ok?'صح! ':'الصح: '+item.answer+'. '}{item.why}</p>}
    <button className="primary-btn full" onClick={advance} disabled={!checked&&(item.type==='order'?built.length===0:!choice)}>{checked?(i===items.length-1?'شوف النتيجة':'التالي'):'تحقّق'}</button>
    {!checked&&<small className="answer-hint">جاوب باش تتحقق</small>}
  </div>;
}
function Heading({title,subtitle}:{title:string,subtitle:string}){return <div className="page-heading"><h1>{title}</h1><p>{subtitle}</p></div>}
function Stat({label,value,icon}:{label:string,value:string,icon:React.ReactNode}){return <div className="stat-card"><div className="stat-icon">{icon}</div><div><small>{label}</small><b>{value}</b></div></div>}
function Task({icon,name,sub,onClick,done}:{icon:React.ReactNode,name:string,sub:string,onClick:()=>void,done:boolean}){return <button className="task-row" onClick={onClick}><span className="task-icon">{icon}</span><span className="task-info"><b>{name}</b><small>{sub}</small></span><span className={'task-check '+(done?'checked':'')}>{done?<Check size={14}/>:<ChevronLeft size={16}/>}</span></button>}
function LessonModal({title,content,fill,onFinish,speak}:{title:string;content?:LessonContent;fill:(v:any)=>any;onFinish:()=>void;speak:(s:string)=>void}){
  if(!dataLoaded)return <div className="lesson-modal"><Skeleton rows={3} label="جاري تحميل الدرس…"/></div>;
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
    {answer>=0&&<p className={'quiz-why '+(answer===st.quiz.correct?'ok':'no')} dir={textDir(st.quiz.why)}>{answer===st.quiz.correct?'صح! ':<><b>مش الصح.</b>{' الجواب الصح: '}<b dir="auto">{st.quiz.opts[st.quiz.correct]}</b>{' — '}</>}{st.quiz.why}</p>}
    {data.id&&(IS_APP?<a className="text-button lesson-pdf-link" href={(IS_APP?BASE+'/pdfviewer/index.html?f=':BASE+'/pdfviewer/?f=')+encodeURIComponent('/pdf/'+data.id+'.pdf')+'&t='+encodeURIComponent(title)}>افتح الدرس PDF <ArrowLeft size={14}/></a>:<a className="text-button lesson-pdf-link" href={BASE+'/pdf/'+data.id+'.pdf'} download>تحميل الدرس PDF <ArrowLeft size={14}/></a>)}
    <div className="lesson-actions"><button className="primary-btn full" disabled={answer<0&&picked<0} onClick={()=>{if(answer<0){if(picked<0)return;setAnswer(picked);return}if(last){if(prod.length){setStep(step+1);setAnswer(-1);setPicked(-1);return}onFinish()}else{setStep(step+1);setAnswer(-1);setPicked(-1)}}}>{answer<0?'تأكيد':(last?(prod.length?'كمّل لتمارين الكتابة':'كمّل الدرس'):'التالي')} <ArrowLeft size={16}/></button></div>

    {answer<0&&<small className="answer-hint">اختار إجابة وبعدها اضغط تأكيد</small>}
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
          {!shown&&<button className="primary" onClick={()=>{setShown(true);speak(cur[1])}}>شوف الجملة واسمعها</button>}
          {shown&&ti<userTurns.length-1&&<button className="primary" onClick={()=>{setTi(ti+1);setShown(false)}}>الدور اللي بعده</button>}
          {shown&&ti>=userTurns.length-1&&<button className="primary" onClick={onClose}>كمّلت، ارجع للدروس</button>}
          <button onClick={()=>setMode('listen')}>رجوع للحوار كامل</button>
        </div>
      </div>
      <div className="note-box">💡 <span>جرّب تقول الجملة بصوت عالي من المعنى، وبعدين اضغط وشوف الصح واسمع النطق.</span></div>
    </div>;
  }
  return <div><span className="tag">موقف واقعي · {scenario[1]}</span><h2 className="dialogue-title">{title}</h2><p className="muted">{scenario[2]}. اسمع الحوار وجرّب تقوله بصوت عالي.</p><div className="dialogue-lines">{lines.map(([who,en,ar],i)=><div className={'dialogue-line '+(who==='You'?'mine':'')} key={i}><div className="line-speaker">{who==='You'?'أنت':'المتحدث'}</div><div className="line-en" dir="ltr">{en}<button onClick={()=>speak(en)} aria-label={'اسمع نطق: '+en}><Volume2 size={15}/></button></div><div className="line-ar">{ar}</div></div>)}</div><div className="dialogue-actions"><button onClick={()=>speakSeq(lines.map(x=>x[1]))}><Play size={15} fill="currentColor"/> استمع للحوار</button><button onClick={startRole}><Mic size={15}/> جرّب الدور</button></div></div>}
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
  if(!series)return <><Heading title="مكتبة الفيديو" subtitle="دروس فيديو حقيقية من Voice of America Learning English."/><Skeleton rows={3} label="جاري تحميل مكتبة الفيديو…"/></>;
  const active=videoSeries.find((x:any)=>x.id===sid)||videoSeries[0];
  return <><Heading title="مكتبة الفيديو" subtitle="دروس فيديو حقيقية من Voice of America Learning English — صوت واضح ومتدرّج، مادة في الملكية العامة."/>
  <div className="video-series">{videoSeries.map(sv=><button key={sv.id} className={'chip '+(sv.id===sid?'active':'')} onClick={()=>{setSid(sv.id);setPlay({i:-1,t:0})}}>{sv.name} <b>{sv.level}</b></button>)}</div>
  <p className="video-series-note">{active.note}</p>
  <div className="video-list">{active.items.map((it:any,i:number)=>{
    const cues=it.cues||[];
    const cue=cues.find((c:any)=>play.i===i&&play.t>=c.s&&play.t<c.e);
    return <div className="video-card" key={it.page+i}>
    <div className="video-head"><span className="tag">{it.level}</span>{!it.mp4&&<span className="tag tag-audio">صوت فقط</span>}<b dir="ltr">{it.short}</b></div>
    {it.mp4?<LazyMedia kind="video" local={off[it.mp4]} remote={it.mp4} onTime={(t)=>setPlay({i,t})}/>
          :<><LazyMedia kind="audio" remote={it.audio}/><p className="video-note">درس صوتي — بدون فيديو، ومافيهوش كابشن. شغّله واسمع.</p></>}
    {it.mp4&&cues.length>0&&<div className="cap-tools">
      <button className={'cap-toggle '+(arOn?'on':'')} onClick={()=>setArOn(!arOn)}>ترجمة عربية</button>
      <button className={'cap-toggle '+(enOn?'on':'')} onClick={()=>setEnOn(!enOn)}>English</button>
      <small>توقيت الترجمة تقديري من الصوت</small>
    </div>}
    {arOn&&play.i===i&&<p className="cap-ar">{cue?cue.ar:'…'}</p>}
    {enOn&&play.i===i&&<p className="cap-en" dir="ltr">{cue?cue.en:'…'}</p>}
    <p className="video-note">{it.note}</p>
    {it.mp4&&<VideoSave url={it.mp4} title={it.short} saved={!!off[it.mp4]} onSaved={()=>setOff(offlineMap())}/>}
    <div className="video-foot"><a href={it.page} target="_blank" rel="noopener noreferrer">صفحة الدرس على VOA</a><small>{credit}</small></div>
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
    <div className="xp-reward"><Zap/> +100 نقطة زيادة</div>
    {next?<div className="levelup-next"><span>فتح لك</span><b>{next.id} · {next.name}</b></div>:<div className="levelup-next"><span>وصلت</span><b>آخر مستوى في المسار</b></div>}
    <button className="primary-btn full" onClick={onCert}>شهادتك <Trophy size={16}/></button>
    <button className="text-button" onClick={onClose}>كمّل رحلتك <ArrowLeft size={16}/></button>
  </div>;
}
const LEVEL_EN:Record<string,string>={A0:'Beginner',A1:'Elementary',A2:'Pre-Intermediate',B1:'Intermediate',B2:'Upper-Intermediate',C1:'Advanced'};
function certNo(lv:string,name:string,d:Date){const base=name+'|'+lv+'|'+d.toDateString();let h=2166136261;for(const ch of base){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)>>>0}return 'KLM-'+lv+'-'+d.getFullYear()+'-'+String(h%10000).padStart(4,'0')}
const SIGNATURE_PHOTO:string|null=BASE+'/signature.png'; // his handwritten signature, cut from the photo he sent
const signatureSvg=(color:string)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 120"><g fill="none" stroke="${color}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 78C30 30 52 26 62 62c8 30 18 34 30 6 9-21 22-20 28 6"/><path d="M136 66c8-28 30-26 36 2 5 24-18 28-26 10"/><path d="M196 70c10-30 34-26 40 2 4 22-20 28-28 10"/><path d="M262 64c14-30 38-24 40 4"/><path d="M24 96c78 14 200 12 292-6"/></g><text x="170" y="46" text-anchor="middle" font-family="'IBM Plex Sans Arabic',sans-serif" font-style="italic" font-weight="700" font-size="34" fill="${color}" transform="rotate(-5 170 46)">محمد منصور</text></svg>`;
const AR2LAT:Record<string,string>={'ا':'a','أ':'a','إ':'i','آ':'aa','ب':'b','ت':'t','ث':'th','ج':'j','ح':'h','خ':'kh','د':'d','ذ':'dh','ر':'r','ز':'z','س':'s','ش':'sh','ص':'s','ض':'d','ط':'t','ظ':'dh','ع':'a','غ':'gh','ف':'f','ق':'q','ك':'k','ل':'l','م':'m','ن':'n','ه':'h','و':'ou','ي':'i','ى':'a','ة':'a','ء':'','ئ':'i','ؤ':'ou','ّ':'','َ':'a','ُ':'ou','ِ':'i','ْ':''};
const NAME_LAT:Record<string,string>={'محمد':'Mohammed','أحمد':'Ahmed','على':'Ali','علي':'Ali','مصطفى':'Mustafa','عمر':'Omar','يوسف':'Yousef','خالد':'Khaled','سالم':'Salem','فاطمة':'Fatima','مريم':'Mariam','نور':'Noor','أمينة':'Amina','حسن':'Hassan','حسين':'Hussein','إبراهيم':'Ibrahim','عبدالله':'Abdullah','عبد الله':'Abdullah','منصور':'Mansour','عائشة':'Aisha','سارة':'Sara','هدى':'Huda','ليلى':'Layla','ريم':'Reem','طارق':'Tarek','ياسين':'Yaseen','أنس':'Anas','زياد':'Ziad','مالك':'Malek','إيمان':'Iman','أسماء':'Asma'};
const translit=(n:string)=>n.trim().split(/\s+/).map(w=>{const known=NAME_LAT[w];if(known)return known;const t=[...w].map(ch=>AR2LAT[ch]!==undefined?AR2LAT[ch]:/[A-Za-z]/.test(ch)?ch:'').join('');return t?t.charAt(0).toUpperCase()+t.slice(1):''}).filter(Boolean).join(' ');
const enName=(n:string)=>{const t=n.trim();if(/[A-Za-z]/.test(t))return t;return translit(t)||t};
const EN_MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
function drawSeal(g:CanvasRenderingContext2D,cx:number,cy:number,r:number){
  g.save();
  g.fillStyle='#a9852a';
  g.beginPath();g.moveTo(cx-16,cy+r*0.7);g.lineTo(cx-50,cy+r*1.6);g.lineTo(cx-14,cy+r*1.42);g.closePath();g.fill();
  g.beginPath();g.moveTo(cx+16,cy+r*0.7);g.lineTo(cx+50,cy+r*1.6);g.lineTo(cx+14,cy+r*1.42);g.closePath();g.fill();
  const gold=g.createRadialGradient(cx-r*0.35,cy-r*0.35,r*0.1,cx,cy,r*1.05);
  gold.addColorStop(0,'#fbf0c4');gold.addColorStop(.5,'#e4c56d');gold.addColorStop(1,'#b08e2e');
  g.fillStyle=gold;g.beginPath();
  for(let k=0;k<=56;k++){const a=k/56*Math.PI*2;const rr=k%2?r*0.93:r;const x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;k?g.lineTo(x,y):g.moveTo(x,y)}
  g.closePath();g.fill();
  g.strokeStyle='#8d6f22';g.lineWidth=2;g.beginPath();g.arc(cx,cy,r*0.76,0,7);g.stroke();
  g.textAlign='center';g.fillStyle='#3d2f0c';
  g.font='700 19px Inter,Helvetica,Arial,sans-serif';g.fillText('KALIMNI',cx,cy-2);
  g.font='600 10px Inter,Helvetica,Arial,sans-serif';g.fillText('CERTIFIED',cx,cy+16);
  g.restore();
}
function goldRule(g:CanvasRenderingContext2D,cx:number,y:number,w:number){
  const grad=g.createLinearGradient(cx-w/2,0,cx+w/2,0);
  grad.addColorStop(0,'rgba(201,162,39,0)');grad.addColorStop(.2,'#c9a227');grad.addColorStop(.8,'#c9a227');grad.addColorStop(1,'rgba(201,162,39,0)');
  g.strokeStyle=grad;g.lineWidth=2;g.beginPath();g.moveTo(cx-w/2,y);g.lineTo(cx+w/2,y);g.stroke();
  g.fillStyle='#c9a227';g.beginPath();g.moveTo(cx,y-6);g.lineTo(cx+7,y);g.lineTo(cx,y+6);g.lineTo(cx-7,y);g.closePath();g.fill();
}
function Certificate({lv,name,certName,fresh,onAchievements}:{lv:string,name:string,certName:string,fresh?:boolean,onAchievements?:()=>void}){
  const [certMsg,setCertMsg]=useState('');
  const l=levels.find(x=>x.id===lv)||levels[0];
  const nextLevel=levels[levels.findIndex(x=>x.id===l.id)+1];
  const d=new Date();
  const enDate=arNum(d.getDate())+' '+EN_MONTHS[d.getMonth()]+' '+arNum(d.getFullYear());
  const no=certNo(l.id,name,d);
  const lvlEn=LEVEL_EN[l.id]||'';
  const who=(certName.trim()||translit(name)||name);
  const save=async()=>{
    try{await (document as any).fonts?.ready}catch{}
    const c=document.createElement('canvas');c.width=1080;c.height=1400;const g=c.getContext('2d');if(!g)return;
    const navy=g.createLinearGradient(0,0,1080,1400);navy.addColorStop(0,'#101a30');navy.addColorStop(1,'#1d2a4a');
    g.fillStyle=navy;g.fillRect(0,0,1080,1400);
    g.strokeStyle='#c9a227';g.lineWidth=3;g.strokeRect(34,34,1012,1332);
    g.strokeStyle='rgba(201,162,39,.45)';g.lineWidth=1.5;g.strokeRect(48,48,984,1304);
    g.fillStyle='#fbf9f4';g.fillRect(84,84,912,1232);
    g.strokeStyle='#c9a227';g.lineWidth=2;g.strokeRect(100,100,880,1200);
    g.strokeStyle='rgba(201,162,39,.4)';g.lineWidth=1;g.strokeRect(110,110,860,1180);
    // corner diamonds
    g.fillStyle='#c9a227';[[100,100],[980,100],[100,1300],[980,1300]].forEach(([x,y])=>{g.beginPath();g.moveTo(x,y-9);g.lineTo(x+9,y);g.lineTo(x,y+9);g.lineTo(x-9,y);g.closePath();g.fill()});
    g.textAlign='center';
    g.fillStyle='#5145d8';g.font='700 44px Inter,Helvetica,Arial,sans-serif';g.fillText('KALIMNI',540,205);
    g.fillStyle='#8d97ad';g.font='500 13px Inter,Helvetica,Arial,sans-serif';g.fillText('E N G L I S H ,   Y O U R   W A Y',540,238);
    goldRule(g,540,282,420);
    g.fillStyle='#16203a';g.font='700 62px Georgia,"Times New Roman",serif';g.fillText('CERTIFICATE',540,382);
    g.fillStyle='#a9852a';g.font='600 20px Inter,Helvetica,Arial,sans-serif';g.fillText('O F   C O M P L E T I O N',540,420);
    goldRule(g,540,458,420);
    g.fillStyle='#5b6478';g.font='italic 24px Georgia,"Times New Roman",serif';g.fillText('This is to certify that',540,522);
    g.fillStyle='#16203a';g.font='italic 66px Georgia,"Times New Roman",serif';g.fillText(who,540,610);
    g.strokeStyle='rgba(201,162,39,.7)';g.lineWidth=1.5;g.beginPath();g.moveTo(320,640);g.lineTo(760,640);g.stroke();
    g.fillStyle='#5b6478';g.font='italic 22px Georgia,"Times New Roman",serif';g.fillText('has successfully completed all lessons of',540,700);
    g.fillStyle='#16203a';g.font='700 44px Inter,Helvetica,Arial,sans-serif';g.fillText('LEVEL '+l.id,540,772);
    g.fillStyle='#a9852a';g.font='600 22px Inter,Helvetica,Arial,sans-serif';g.fillText(lvlEn.toUpperCase(),540,808);
    g.fillStyle='#5b6478';g.font='italic 22px Georgia,"Times New Roman",serif';g.fillText('on '+enDate,540,858);
    // signature
    const sigSrc=SIGNATURE_PHOTO?SIGNATURE_PHOTO:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(signatureSvg('#16203a'));
    await new Promise<void>(res=>{const img=new Image();img.onload=()=>{const hh=98,ww=img.width*(hh/img.height);g.drawImage(img,540-ww/2,1038-hh,ww,hh);res()};img.onerror=()=>res();img.src=sigSrc});
    g.strokeStyle='#c9a227';g.lineWidth=1.5;g.beginPath();g.moveTo(400,1046);g.lineTo(680,1046);g.stroke();
    g.fillStyle='#5b6478';g.font='500 14px Inter,Helvetica,Arial,sans-serif';g.fillText('MOHAMMED MANSOUR · FOUNDER, KALIMNI',540,1074);
    drawSeal(g,846,1010,62);
    g.fillStyle='#16203a';g.font='600 18px Inter,Helvetica,Arial,sans-serif';g.fillText(no,250,1010);
    g.fillStyle='#8d97ad';g.font='500 12px Inter,Helvetica,Arial,sans-serif';g.fillText('CERTIFICATE No.',250,1032);
    g.fillStyle='#8d97ad';g.font='400 15px Inter,Helvetica,Arial,sans-serif';
    g.fillText('Issued by the Kalimni platform · Not an accredited academic body',540,1200);
    g.fillStyle='#a9852a';g.font='500 13px Inter,Helvetica,Arial,sans-serif';g.fillText('kalimni.github.io',540,1228);
    const png=c.toDataURL('image/png');
    const nb=(window as any).KalimniNative;
    if(nb&&typeof nb.saveFile==='function'){
      let ok=false;
      try{ok=nb.saveFile('kalimni-certificate-'+l.id+'.png',(png.split(',')[1]||''),'image/png',true)===true}catch(e){ok=false}
      setCertMsg(ok?'حفظنا الشهادة في مجلد التنزيلات':'ما قدرناش نحفظ الشهادة في التنزيلات');
      return;
    }
    const a=document.createElement('a');a.download='kalimni-certificate-'+l.id+'.png';a.href=png;a.click();
  };
  return <div className="cert-wrap" dir="ltr">
    {fresh&&<div className="cert-fresh" dir="rtl">
      <div className="cert-fresh-top">كمّلت مستوى {l.id} كامل 🎉</div>
      <div className="cert-fresh-sub">مستوى {l.name} · +{arNum(100)} نقطة{nextLevel?' · فتح لك '+nextLevel.id:''}</div>
    </div>}
    <div className="cert-frame">
      <div className="cert-sheet">
        <div className="cert-brand-en">KALIMNI</div>
        <div className="cert-brand-sub">ENGLISH, YOUR WAY</div>
        <div className="cert-gold-rule"><i/></div>
        <div className="cert-head">CERTIFICATE</div>
        <div className="cert-head-sub">OF COMPLETION</div>
        <div className="cert-gold-rule"><i/></div>
        <p className="cert-present">This is to certify that</p>
        <div className="cert-name-en">{who}</div>
        <div className="cert-name-rule"/>
        <p className="cert-present">has successfully completed all lessons of</p>
        <div className="cert-level-en">LEVEL {l.id}</div>
        <div className="cert-level-sub">{lvlEn.toUpperCase()}</div>
        <p className="cert-present">on {enDate}</p>
        <div className="cert-sign-col"><img className="cert-sign-img" alt="signature" src={SIGNATURE_PHOTO?SIGNATURE_PHOTO:"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(signatureSvg("#16203a"))}/><small>MOHAMMED MANSOUR · FOUNDER, KALIMNI</small></div>
        <div className="cert-bottom">
          <div className="cert-col"><b>{no}</b><small>CERTIFICATE No.</small></div>
          <div className="cert-seal-en">KALIMNI<small>CERTIFIED</small></div>
        </div>
        <p className="cert-disc">Issued by the Kalimni platform · Not an accredited academic body</p>
        <p className="cert-site">kalimni.github.io</p>
      </div>
    </div>
    <div className="cert-actions">
      <button className="primary-btn" onClick={save}>Save certificate</button>
      {onAchievements&&<button className="text-button cert-ach" onClick={onAchievements}>إنجازاتك</button>}
    </div>
    {certMsg&&<p className="muted" role="status" aria-live="polite" style={{marginTop:8,textAlign:"center"}}>{certMsg}</p>}
    <p className="muted cert-hint">Downloads a PNG image you can save or share.</p>
  </div>;
}

function ReviewModal({items,onGrade,onClose}:{items:{kind:'w'|'p';en:string;ar:string;use?:string}[];onGrade:(kind:'w'|'p',en:string,q:number)=>void;onClose:()=>void}){
  const [i,setI]=useState(0),[show,setShow]=useState(false);
  if(!items.length) return <div><span className="tag">مراجعة اليوم</span><h2>ماكو شي مستحق</h2><p className="muted">ارجع بكرة — العناصر اللي تعرفها ترجع بعد 3 أيام.</p><button className="primary-btn full" onClick={onClose}>تسكير</button></div>;
  if(i>=items.length) return <div><span className="tag">مراجعة اليوم</span><h2>خلصت مراجعة اليوم</h2><p className="muted">اللي عرفتيه يرجع بعد 3 أيام، والسهل بعد أسبوع، والصعب بكرة.</p><button className="primary-btn full" onClick={onClose}>تسكير</button></div>;
  const it=items[i];
  const grade=(q:number)=>{onGrade(it.kind,it.en,q);setShow(false);setI(i+1)};
  return <div>
    <div className="review-top"><span className="tag">{it.kind==='w'?'كلمة':'نمط'}</span><span dir="ltr">{arNum(i+1)} / {arNum(items.length)}</span></div>
    <div className="review-en" dir="ltr" {...kbAct(()=>setShow(!show))}>{it.en}</div>
    {show?<div className="review-ar">{it.ar}{it.use?<small>استخدمه: {it.use}</small>:null}</div>:<p className="muted">اضغط على النص باش تشوف المعنى</p>}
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
  if(saved)return <p className="offline-saved">✓ محمّل أوفلاين — يشتغل بلا نت <button className="offline-del" onClick={async()=>{setBusy(true);try{await removeOffline('video:'+url);onSaved()}finally{setBusy(false)}}} disabled={busy}>{busy?'…':'احذف التحميل'}</button></p>;
  const go=async()=>{
    await refreshOffline();
    if(offlineLeft()<=0){setMsg('وصلت للحد ('+arNum(OFFLINE.perDay)+' تحميلات أوفلاين).');return}
    setBusy(true);setMsg('');
    try{await saveVideoOffline(url,url,title);onSaved();setMsg('تم التحميل.')}
    catch(e:any){setMsg('ما قدرناش نحمّلوه: '+(e&&e.message?e.message:'خطأ'))}
    finally{setBusy(false)}
  };
  return <div className="offline-row"><button className="offline-btn" disabled={busy} onClick={go}>{busy?'جاري التحميل…':'حمّل للمشاهدة بلا نت'}</button><small className={left<=0?'offline-msg':''}>باقي لك {arNum(left)} من {arNum(OFFLINE.perDay)} اليوم</small>{msg&&<small className="offline-msg">{msg}</small>}</div>
}

function OfflineModal({tick,onChange}:{tick:number;onChange:()=>void}){
  useEffect(()=>{if(isNative())refreshOffline()},[]);
  const st=readOffline();
  const del=async(id:string)=>{await removeOffline(id);onChange()};
  return <div className="offline-sheet"><h2>المحمّل أوفلاين</h2><p className={'muted'+(offlineLeft()<=0?' offline-msg':'')}>باقي لك {arNum(offlineLeft())} من {arNum(OFFLINE.perDay)} اليوم — والحد {arNum(OFFLINE.stored)} ملفات محفوظة في نفس الوقت ({arNum(offlineUsed())} محفوظة توا).</p>
  {st.items.length===0?<p className="muted">ماكو شي محمّل توا. افتح درس وحمّل الـPDF، أو حمّل فيديو من مكتبة الفيديو.</p>:
  <div className="offline-list">{st.items.map(it=><div className="offline-item" key={it.id}><span className="offline-kind">{it.kind==='pdf'?'PDF':'فيديو'}</span><b>{it.title||'درس'}</b><div className="offline-actions"><button className="text-button" onClick={()=>{if(it.kind==='pdf')location.href=(IS_APP?BASE+'/pdfviewer/index.html?f=':BASE+'/pdfviewer/?f=')+encodeURIComponent(it.uri)+'&t='+encodeURIComponent(it.title||'')}}>افتح</button><button className="text-button danger" onClick={()=>del(it.id)}>امسح</button></div></div>)}</div>}
  </div>
}


// ---- production exercises (2.0): the learner writes English, then confirms ----
const normProd=(v:string)=>v.normalize('NFC').replace(/[’‘]/g,"'").replace(/[\u064B-\u0652]/g,'').trim().replace(/\s+/g,' ').replace(/^[.؟!,;:\"«»]+|[.؟!,;:\"«»]+$/g,'').toLowerCase();
const spellOnly=(v:string)=>v.toLowerCase().replace(/[^a-z]/g,'');
const osa=(a:string,b:string)=>{const m=a.length,n2=b.length;const d:number[][]=Array.from({length:m+1},(_,i)=>[i,...Array(n2).fill(0)]);for(let j=0;j<=n2;j++)d[0][j]=j;for(let i=1;i<=m;i++)for(let j=1;j<=n2;j++){const c=a[i-1]===b[j-1]?0:1;d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+c);if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}return d[m][n2]};

function ProductionStep({title,lessonId,items,fill,speak,onDone}:{title:string;lessonId:string;items:ProductionItem[];fill:(v:any)=>any;speak:(s:string)=>void;onDone:()=>void}){
  const [queue,setQueue]=useState<number[]>(()=>items.map((_,i)=>i));
  const [pos,setPos]=useState(0);
  const [val,setVal]=useState('');
  const [state,setState]=useState<'ask'|'ok'|'near'|'wrong'|'done'>('ask');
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
      all[lessonId]={lessonId,items:first,firstTryCorrect,firstTryTotal,accuracy:firstTryTotal?Math.round((firstTryCorrect/firstTryTotal)*100)/100:0,attempts:1,updatedAt:Date.now()};
      localStorage.setItem(key,JSON.stringify(all));
    }catch{}
  };
  if(!item||state==='done')return <div className="prod"><h2>خلّصنا الكتابة ✍️</h2><p className="prod-acc">دقة المحاولة الأولى: {arNum(Object.values(first).filter(v=>v==='correct').length)} من {arNum(Object.keys(first).length)}</p><button className="primary-btn full" onClick={()=>{save();onDone()}}>كمّل الدرس <ArrowLeft size={16}/></button></div>;
  const check=()=>{
    const given=item.type==='spell'?spellOnly(val):normProd(val);
    const answers=[item.answer,...(item.accepted||[])].map(x=>item.type==='spell'?spellOnly(x):normProd(x));
    const key=item.id;
    const record=(r:'correct'|'near'|'wrong')=>{if(!first[key]){setFirst(f=>({...f,[key]:r}))}};
    if(answers.includes(given)){record('correct');setState('ok');return}
    const close=answers.some(a=>a.length>=4&&osa(given,a)===1);
    if(close){record('near');setState('near');return}
    record('wrong');setState('wrong');
  };
  const next=()=>{
    const wrong=state==='wrong';
    const q=[...queue];
    if(wrong)q.push(queue[pos]);
    const np=pos+1;
    setVal('');setTries(0);
    if(np>=q.length){setQueue(q);setPos(np);setState('done');return}
    setQueue(q);setPos(np);setState('ask');
  };
  return <div className="prod">
    <div className="lesson-modal-top"><span className="tag">اكتب بنفسك</span><span dir="ltr">{arNum(pos+1)} / {arNum(queue.length)}</span></div>
    <h2 className="prod-cue">{item.type==='translate'?item.cue:item.cue}</h2>
    <p className="prod-kind">{item.type==='type_word'?'اكتب الكلمة بالإنجليزي':item.type==='spell'?'تهجّى الكلمة حرف حرف (مثال: c-a-t)':'ترجم الجملة للإنجليزي'}</p>
    {item.type==='spell'&&item.word&&<button className="text-button prod-hear" onClick={()=>speak(item.word||'')}>اسمع الكلمة</button>}
    <input className="prod-input" dir="ltr" lang="en" autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} value={val} disabled={state!=='ask'} onChange={e=>setVal(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&val.trim()){state==='ask'?check():next()}}}/>
    {state==='ask'&&<div className="lesson-actions"><button className="primary-btn full" disabled={!val.trim()} onClick={check}>تأكيد</button></div>}
    {state!=='ask'&&<div className={'prod-fb '+(state==='wrong'?'no':state==='near'?'near':'ok')}>
      <b>{state==='ok'?'صح!':state==='near'?'قريب! دقّق الإملاء':'مش الصح'}</b>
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
  if(failed)return <p className="video-note media-fail">الفيديو ده يحتاج اتصال بالنت. جرّب لمّا يرجع النت، أو حمّله أوفلاين.</p>;
  return kind==='video'
    ? <video className="video-player" controls autoPlay playsInline preload="none" src={src} onError={()=>setFailed(true)} onTimeUpdate={(e)=>onTime&&onTime((e.target as HTMLVideoElement).currentTime)}/>
    : <audio className="video-player" controls autoPlay preload="none" src={src} onError={()=>setFailed(true)}/>;
}
