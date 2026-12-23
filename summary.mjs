import {shiftDate,closedWeek} from './progression.mjs';
import {mondayOf} from './matches.mjs';
import {counts,datePaused} from './integrity.mjs';

function weeklyAggregate(s,monday,today){
 const end=shiftDate(monday,6);
 let wins=0,daysRecorded=0,drillsCompleted=0,drillsApplicable=0;
 for(let d=monday;d<=end&&d<=today;d=shiftDate(d,1)){
  if(d<s.started)continue;
  const day=s.days[d];if(!Array.isArray(day?.drills))continue;
  daysRecorded++;const {total,done,won}=counts(day);
  drillsCompleted+=done;drillsApplicable+=total;if(won)wins++;
 }
 const closed=s.matches?.[monday]??closedWeek(s.days,monday,today,s.started);
 return {week:monday,wins,daysRecorded,drillsCompleted,drillsApplicable,restDays:closed?.rest.length??0,matchWon:closed?closed.won:null};
}
export function summaryPayload(s,today){
 const current=mondayOf(today),previous=shiftDate(current,-7);
 return {academySummary:1,sentOn:today,weeks:[weeklyAggregate(s,previous,today),weeklyAggregate(s,current,today)]};
}
export function validSummaryEndpoint(value){
 try{const url=new URL(value);return url.origin==='https://script.google.com'&&/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname)&&!url.username&&!url.password&&!url.search&&!url.hash}catch{return false}
}
// Persist the attempt before POSTing. An opaque no-cors response is not a
// delivery receipt. There is no retry loop or child-facing notification.
export async function sendWeeklySummary(s,today,{fetcher=fetch,persist}={}){
 if(datePaused(s,today))return {state:s,status:'date-paused'};
 const config=s.summary;
 if(!config?.enabled||!validSummaryEndpoint(config.endpoint)||typeof config.token!=='string'||config.token.length<20)return {state:s,status:'not-configured'};
 if(s.lastSummaryAttemptOn===today)return {state:s,status:'already-attempted'};
 if(typeof persist!=='function')throw Error('A persistence function is required.');
 const next={...s,lastSummaryAttemptOn:today};
 await persist(next);
 try{
  await fetcher(config.endpoint,{method:'POST',mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({...summaryPayload(s,today),token:config.token})});
  return {state:next,status:'submitted-unconfirmed'};
 }catch{return {state:next,status:'network-unavailable'}}
}
