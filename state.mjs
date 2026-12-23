import {STATS,dayWon,drillXP,overall,MASTERY_BONUS,jacketRequired} from './engine.mjs';
import {masteryWindow,shiftDate} from './progression.mjs';
import {reconcileMatches,mondayOf} from './matches.mjs';
import {reconcileStages} from './stages.mjs';
import {routineApplies} from './calendar.mjs';
import {reconcileSeason} from './season.mjs';
import {reconcileChapters} from './chronicles.mjs';
import {JACKET} from './weather.mjs';
import {changeIntegrity,counts,eligibleDrills,closeIntegrityDays,datePaused,verification} from './integrity.mjs';
export const KEY='academy.v1';
export const defaults=[
{id:'wake',label:'Get up and make bed',group:'Morning',stat:'PAC'},
{id:'teeth',label:'Brush teeth',group:'Morning',stat:'DEF'},
{id:'bag',label:'Pack school bag',group:'Morning',stat:'DEF',schoolOnly:true},
{id:'homework',label:'Complete homework',group:'After school',stat:'VIS',schoolOnly:true},
{id:'play',label:'Move and play',group:'After school',stat:'STA'},
{id:'read',label:'Read a book',group:'Evening',stat:'IQ'},
{id:'ready',label:'Prepare for tomorrow',group:'Evening',stat:'PAC'},
{id:'screens-off',label:'Put screens away',group:'Evening',stat:'DEF'}];
export function dateKey(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function fresh(){return {version:1,name:'Player',started:dateKey(),routines:structuredClone(defaults),xp:Object.fromEntries(STATS.map(s=>[s,0])),days:{},mastered:{},schoolDays:{}}}
export function load(storage=localStorage){const raw=storage.getItem(KEY);if(!raw)return fresh();const s=JSON.parse(raw);if(s.version!==1||!Array.isArray(s.routines)||!s.days||!s.xp)throw Error('Invalid saved data');return s}
export function save(s,storage=localStorage){storage.setItem(KEY,JSON.stringify(s))}
export function applicable(s,date){
 if(s.days[date]?.drills)return s.days[date].drills;
 const drills=s.routines.filter(r=>routineApplies(s,r,date));
 if(s.weather?.today?.date===date&&jacketRequired(s.weather.today)&&!drills.some(r=>r.id===JACKET.id))drills.push({...JACKET});
 return drills;
}
export function progress(s,date){const day=s.days[date];const drills=day?.drills?eligibleDrills(day):applicable(s,date);const {done,total,won}=counts(day,drills);return {done,total,won,ovr:Math.round(overall(s.xp))}}
export function integrityAction(s,date,id,action,options={}){
 if(datePaused(s,date)||!applicable(s,date).some(r=>r.id===id))return s;
 const next=beginDay(s,date);return changeIntegrity(next,date,id,action,options);
}
export function toggle(s,date,id,options={}){
 const r=applicable(s,date).find(r=>r.id===id);if(!r||verification(r).method!=='self')return s;
 return integrityAction(s,date,id,s.days[date]?.done[id]?'undo':'claim',options);
}

export function beginDay(s,date){
  if(datePaused(s,date)||s.days[date]?.drills)return s;
  const next=structuredClone(closeIntegrityDays(s,date));
  next.integrityDate=date;
  const day=next.days[date]??={done:{},awarded:{}};
  day.drills=structuredClone(applicable(s,date));
  day.schedule=structuredClone(s.routines);
  return next;
}
export function awardMastery(s,today){
  const end=shiftDate(today,-1);
  const eligible=[...s.routines.filter(r=>r.id!==JACKET.id),JACKET].filter(r=>!s.mastered[r.id]&&masteryWindow(s.days,end,r.id));
  if(!eligible.length)return s;
  const next=structuredClone(s);
  for(const r of eligible){next.mastered[r.id]=true;next.xp[r.stat]+=MASTERY_BONUS;}
  return next;
}

 // Fill gaps only when a prior snapshot establishes the routine schedule.
export function advanceDay(s,today){
  if(datePaused(s,today))return s;
  const last=Object.keys(s.days).filter(d=>d<today&&Array.isArray(s.days[d].drills)).sort().at(-1);
  let next=closeIntegrityDays(s,today);
  if(last && Array.isArray(s.days[last].schedule)){
    for(let d=shiftDate(last,1);d<today;d=shiftDate(d,1)){
      if(!next.days[d]){
        if(next===s)next=structuredClone(s);
        const schedule=s.routinesEffectiveFrom&&d>=s.routinesEffectiveFrom?s.routines:s.days[last].schedule;
        next.days[d]={done:{},awarded:{},schedule:structuredClone(schedule),drills:structuredClone(schedule.filter(r=>routineApplies(s,r,d)))};
      }
    }
  }
  return reconcileChapters(reconcileSeason(reconcileStages(reconcileMatches(beginDay(awardMastery(next,today),today),today),today),today),today);
}

