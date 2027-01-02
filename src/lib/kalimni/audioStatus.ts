// حالة كل ملف صوت: بتحمّل / شغّال / فشل / مش موجود — عشان الزر يعرض اللي بيصير بدل ما يسكت.
export type AStatus='idle'|'loading'|'ready'|'playing'|'error'|'missing';
type Entry={s:AStatus;p:number};
const map=new Map<string,Entry>();
const subs=new Set<()=>void>();
let version=0;
let player:((t:string)=>void)|null=null;
export const setPlayer=(f:(t:string)=>void)=>{player=f};
export const playText=(t:string)=>{if(player)player(t)};
export const getEntry=(t:string):Entry=>map.get(t)||{s:'idle',p:0};
export function setStatus(t:string,s:AStatus,p?:number){
  const cur=map.get(t)||{s:'idle',p:0};
  const next={s,p:p===undefined?cur.p:p};
  if(cur.s===next.s&&cur.p===next.p)return;
  map.set(t,next);version++;for(const f of subs)f();
}
export function subscribe(f:()=>void){subs.add(f);return()=>{subs.delete(f)}};
export const getVersion=()=>version;
