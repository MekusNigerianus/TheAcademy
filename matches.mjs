import {shiftDate,closedWeek} from './progression.mjs';

export function mondayOf(date){
 const weekday=new Date(date+'T12:00:00Z').getUTCDay();
 return shiftDate(date,-((weekday+6)%7));
}
// The child's cosmetics and lifetime match history survive season changes.
// Finalize only closed weeks, and never rewrite previously finalized results.
export function reconcileMatches(s,today){
 const start=s.started;
 if(start>today)return s;
 let next=s;
 for(let monday=mondayOf(start);shiftDate(monday,7)<=today;monday=shiftDate(monday,7)){
  if(next.matches?.[monday])continue;
  const result=closedWeek(s.days,monday,today,start);
  const previous=next.matches?.[shiftDate(monday,-7)];
  if(next===s)next=structuredClone(s);
  next.matches??={};
  next.matches[monday]={...result,monday,previousWins:previous?.wins??null};
 }
 return next;
}
export function matchWins(s){return Object.values(s.matches??{}).filter(m=>m.won).length}
