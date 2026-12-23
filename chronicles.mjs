// Deterministic, private weekly stories derived only from completed training.
// No network requests, extra XP, random reward or penalty for reading.
import {shiftDate} from './progression.mjs';
import {dayWon,STATS} from './engine.mjs';
import {eligibleDrills} from './integrity.mjs';
import {validDate} from './calendar.mjs';
import {HAIR} from './review/hero.mjs';
import {normalizeHero} from './review/hero-options.mjs';
import {THEMES} from './art/environments.mjs';
import {validAvatarDrawing} from './ui.mjs';
const clean=(value,max=38)=>{
 const s=String(value??'').replace(/\s+/g,' ').trim();
 return s.length>max?s.slice(0,max-1).trimEnd()+'…':s;
};
const count=(v,max=7)=>Number.isInteger(v)&&v>=0&&v<=max;
export function chapterFor(s,monday){
 const result=s.matches?.[monday];
 if(!validDate(monday)||!result||!count(result.wins)||typeof result.won!=='boolean')return null;
 const dates=Array.from({length:7},(_,i)=>shiftDate(monday,i)).filter(d=>d>=s.started);
 const stats=new Map();let done=0,total=0,returned=false,earlierLow=false;
 // These are the actual applicable drill snapshots, not today's routine list.
 for(const date of dates){
  const day=s.days?.[date],drills=eligibleDrills(day);if(!drills.length)continue;
  let n=0;
  for(const r of drills){
   const row=stats.get(r.id)??{id:r.id,label:r.label,stat:r.stat,done:0,total:0};
   row.total++;total++;
   if(day.done?.[r.id]===true){row.done++;done++;n++}
   stats.set(r.id,row);
  }
  if(dayWon(n,drills.length)){if(earlierLow)returned=true}else earlierLow=true;
 }
 const focus=stats.get(s.focusByWeek?.[monday]);
 const best=focus?.done?focus:[...stats.values()].filter(x=>x.done).sort((a,b)=>b.done-a.done||b.done/b.total-a.done/a.total||a.id.localeCompare(b.id))[0];
 const nextId=s.focusByWeek?.[shiftDate(monday,7)],next=s.routines?.find(r=>r.id===nextId);
 const previous=count(result.previousWins)?result.previousWins:null;
 const comparison=previous===null?'First match':result.wins>previous?'More won days than last week':result.wins===previous?'Matched last week':'A new chance to build my rhythm';
 return {version:1,date:monday,title:result.won?'Small steps, strong finish':returned?'Back on the pitch':'A fresh start',
  mission:focus?clean(focus.label):'Build my daily routine',
  best:best?{label:clean(best.label),stat:best.stat,done:best.done,total:best.total}:null,
  returned,done,total,rest:Math.min(2,Array.isArray(result.rest)?result.rest.length:0),
  wins:result.wins,previous,won:result.won,comparison,next:next?clean(next.label):null};
}
export function validChapter(c,date){
 const short=x=>typeof x==='string'&&x.length<=80;
 return c?.version===1&&c.date===date&&validDate(date)&&short(c.title)&&short(c.mission)&&short(c.comparison)&&
  count(c.wins)&& (c.previous===null||count(c.previous))&&count(c.rest,2)&&typeof c.won==='boolean'&&typeof c.returned==='boolean'&&
  count(c.total,707)&&count(c.done,c.total)&& (c.next===null||short(c.next))&&
  (c.best===null||short(c.best?.label)&&STATS.includes(c.best.stat)&&count(c.best.total)&&count(c.best.done,c.best.total)&&c.best.done>0);
}
// Keep a small deduplicated archive of original drawings, without multiplying
// one large PNG for every weekly chapter or changing the user's avatar choice.
const ART_LIMIT=450000;
function saveDrawing(next,s){
 if(!s.useDrawing||!validAvatarDrawing(s.drawing))return null;
 const art=Object.fromEntries(Object.entries(next.chapterArt??{}).filter(([k,v])=>/^art-\d+$/.test(k)&&validAvatarDrawing(v)));
 const match=Object.entries(art).find(([,v])=>v===s.drawing);
 if(match)return match[0];
 if(Object.values(art).reduce((n,v)=>n+v.length,0)+s.drawing.length>ART_LIMIT)return null;
 let i=0;while(Object.hasOwn(art,'art-'+i))i++;
 const key='art-'+i;next.chapterArt={...art,[key]:s.drawing};return key;
}
export function reconcileChapters(s,today){
 let next=s;
 // Old installs have only match facts; backfill once from their existing
 // history and present-day hero. Future closures preserve the exact snapshot.
 const weeks=Object.keys(s.matches??{}).filter(d=>validDate(d)&&d<today&&shiftDate(d,7)<=today).sort();
 for(const date of weeks){
  if(validChapter(s.chapters?.[date],date))continue;
  const chapter=chapterFor(s,date);if(!chapter)continue;
  if(next===s)next=structuredClone(s);
  const won=Object.values(s.matches??{}).filter(m=>m?.won===true).length;
  if(!next.chapters||typeof next.chapters!=='object'||Array.isArray(next.chapters))next.chapters={};
  next.chapters[date]={...chapter,hero:normalizeHero(s.hero,HAIR,won),theme:THEMES.includes(s.theme)?s.theme:THEMES[0],drawingKey:saveDrawing(next,s)};
 }
 return next;
}
export function chapterWeeks(s,today){return Object.keys(s.chapters??{}).filter(d=>validDate(d)&&d<today&&shiftDate(d,7)<=today&&validChapter(s.chapters[d],d)).sort().reverse()}
export function chapterDrawing(s,chapter){const key=chapter?.drawingKey;return typeof key==='string'&&/^art-\d+$/.test(key)&&validAvatarDrawing(s.chapterArt?.[key])?s.chapterArt[key]:null}
