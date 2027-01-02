// مسارات الصوت في مكان واحد: نفس الهاش اللي بيسمّي الملفات في audio/.
import {mediaUrl} from '../../app/appkit';
export const audioSlug=(t:string)=>{const b=new TextEncoder().encode(t);let h=2166136261;for(const x of b){h^=x;h=Math.imul(h,16777619)>>>0}return h.toString(16).padStart(8,'0')};
export const audioUrl=(t:string)=>mediaUrl('audio',audioSlug(t)+'.mp3');
export const audioFile=(t:string)=>audioSlug(t)+'.mp3';
