import {shiftDate,closedWeek} from './progression.mjs';
export function mondayOf(date){
 const weekday=new Date(date+'T12:00:00Z').getUTCDay();
 return shiftDate(date,-((weekday+6)%7));
}
export function reconcileMatches(s,today){
 const start=s.seasonStarted??s.started;
 const records=s.matches??{};
 let next=s;
 for(let monday=mondayOf(start);shiftDate(monday,7)<=today;monday=shiftDate(monday,7)){
  if(records[monday])continue;
  const days=Object.fromEntries(Object.entries(s.days).filter(([d])=>d>=start));
  const result=closedWeek(days,monday,today);
  if(next===s)next=structuredClone(s);
  next.matches??={};
  next.matches[monday]={...result,rest:result.rest.filter(d=>d>=start),monday};
 }
 return next;
}
export function matchWins(s){return Object.values(s.matches??{}).filter(m=>m.won).length}
