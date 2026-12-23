// Local, deterministic training support. No external proof or surveillance.
// Verification settings are copied into daily drill snapshots.
import {drillXP,dayWon} from './engine.mjs';
const mondayOf=date=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10)};
export const METHODS=[['self','Self check'],['time','Time assisted'],['steps','Milestones'],['coach','Coach check']];
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const time=v=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
export function normalizeVerification(v){
 if(v===undefined)return undefined;
 if(!record(v)||!METHODS.some(([m])=>m===v.method))throw Error('Choose a valid completion method.');
 const out={method:v.method};
 if(v.method==='time'){
  if(!Number.isInteger(v.target)||v.target<1||v.target>120)throw Error('Choose a target of 1 to 120 minutes.');
  out.target=v.target;
 }
 if(v.method==='steps'){
  if(!Array.isArray(v.steps)||v.steps.length<2||v.steps.length>5||!v.steps.every(t=>typeof t==='string'&&t.trim()&&t.length<=120))throw Error('Enter 2 to 5 steps, each up to 120 characters.');
  out.steps=v.steps.map(t=>t.trim());
 }
 if(v.method==='coach'){
  if(v.mode!==undefined&&!['review','required'].includes(v.mode))throw Error('Choose a valid coach role.');
  out.mode=v.mode??'review';
 }
 if(v.window!==undefined){
  if(!Array.isArray(v.window)||v.window.length!==2||!v.window.every(time)||v.window[0]===v.window[1])throw Error('Choose two different valid times.');
  out.window=[...v.window];
 }
 return out;
}
export const verification=r=>r?.verification??{method:'self'};
export const required=r=>verification(r).method==='coach'&&verification(r).mode==='required';
export const entry=(day,id)=>day?.integrity?.[id]??{};
export const eligibleDrills=day=>(day?.drills??[]).filter(r=>!entry(day,r.id).neutral);
export function counts(day,drills=eligibleDrills(day)){
 const done=drills.filter(r=>day?.done?.[r.id]===true).length,total=drills.length;
 return {done,total,won:dayWon(done,total)};
}
export function latestDate(s){
 return [s.integrityDate??'',...Object.keys(s.days??{})].sort().at(-1)??'';
}
export const datePaused=(s,date)=>date<latestDate(s);
export function startedDay(day){
 return !!day&&(Object.values(day.done??{}).some(Boolean)||Object.values(day.awarded??{}).some(Boolean)||Object.keys(day.integrity??{}).length>0);
}
export function outsideWindow(v,now){
 if(!v.window||!time(now))return false;
 const [start,end]=v.window;return start<=end?now<start||now>end:now<start&&now>end;
}
export const needsWindow=(day,r,now)=>!day?.done?.[r.id]&&!entry(day,r.id).pending&&!entry(day,r.id).windowAcknowledged&&outsideWindow(verification(r),now);
export function methodLabel(r){
 const v=verification(r);
 return v.method==='coach'?(v.mode==='required'?'Confirmation required':'Review only'):METHODS.find(([m])=>m===v.method)?.[1]??'Self check';
}
// Only the current mutable day can earn provisional credit. Legacy awards on
// upgrade are retained; the original amount cannot be inferred reliably.
function setDone(next,day,r,date,a,done){
 const was=!!day.done[r.id];if(was===done)return;
 day.done[r.id]=done;
 if(done){
  if(a.credit!==undefined)next.xp[r.stat]+=a.credit;
  else if(!day.awarded[r.id]){a.credit=drillXP({mastered:!!next.mastered[r.id],focus:next.focusByWeek?.[mondayOf(date)]===r.id});next.xp[r.stat]+=a.credit}
  day.awarded[r.id]=true;
 }else if(a.credit!==undefined)next.xp[r.stat]=Math.max(0,next.xp[r.stat]-a.credit);
}
// Track only distinct initial child completion/request logs within 30 seconds.
// Retain the day-level flag, not a long-term timestamp history.
function batchLog(day,id,at,a){
 if(a.logged||!Number.isFinite(at)||at<0)return;
 a.logged=true;
 const prev=day.integrityBatch;
 const batch=prev&&at>=prev.at&&at-prev.at<=30000?{at:prev.at,ids:[...new Set([...prev.ids,id])]}:{at,ids:[id]};
 if(batch.ids.length>=3){day.integrityQuick=true;delete day.integrityBatch}
 else if(!day.integrityQuick)day.integrityBatch=batch;
}
export function changeIntegrity(s,date,id,action,{value,at,source='manual'}={}){
 if(datePaused(s,date)||s.matches?.[mondayOf(date)])return s;
 const old=s.days[date],r=old?.drills?.find(r=>r.id===id);if(!r||entry(old,id).neutral)return s;
 const v=verification(r),a0=entry(old,id),was=!!old.done?.[id];
 const next=structuredClone(s),day=next.days[date],a={...entry(day,id)};
 day.integrity??={};
 let done=was,log=false;
 if(action==='window'){
  if(a.windowAcknowledged||!v.window)return s;a.windowAcknowledged=true;
 }else if(action==='undo'){
  if(!was&&!a.pending)return s;
  if(v.method==='time')a.minutes=0;
  if(v.method==='steps')a.steps=v.steps.map(()=>false);
  done=false;delete a.pending;delete a.review;delete a.source;
 }else if(action==='claim'&&(v.method==='self'||v.method==='coach')){
  if(was||a.pending)return s;log=true;a.source=source;
  if(required(r))a.pending=true;
  else{done=true;if(v.method==='coach')a.review='open'}
 }else if(action==='minutes'&&v.method==='time'){
  if(!Number.isInteger(value)||value<0||value>1440)return s;
  if(a.minutes===value)return s;a.minutes=value;done=value>=v.target;log=done&&!was;
 }else if(action==='step'&&v.method==='steps'){
  if(!Number.isInteger(value)||value<0||value>=v.steps.length)return s;
  a.steps=v.steps.map((_,i)=>!!a0.steps?.[i]);a.steps[value]=!a.steps[value];if(!a.steps[value])done=false;
 }else if(action==='finish'&&v.method==='steps'&&v.steps.every((_,i)=>a.steps?.[i])){
  if(was)return s;done=true;log=true;
 }else if(action==='confirm'&&required(r)&&a.pending){
  done=true;delete a.pending;
 }else if(action==='not-yet'&&required(r)&&a.pending){
  delete a.pending;delete a.source;done=false;
 }else if(action==='review'&&v.method==='coach'&&!required(r)&&was&&a.review==='open')a.review='reviewed';
 else return s;
 if(log)batchLog(day,id,at,a);
 setDone(next,day,r,date,a,done);
 day.integrity[id]=a;next.integrityDate=date;
 return next;
}
// Finalize pending checks before mastery, weekly scoring, manga and summary.
// Only genuinely requested checks become neutral; untouched drills still count.
export function closeIntegrityDays(s,today){
 let next=s;
 for(const [date,d] of Object.entries(s.days)){
  if(date>=today||s.matches?.[mondayOf(date)])continue;
  const pending=(d.drills??[]).filter(r=>required(r)&&entry(d,r.id).pending&&!d.done?.[r.id]);
  if(!pending.length&&!d.integrityBatch)continue;
  if(next===s)next=structuredClone(s);
  const day=next.days[date];delete day.integrityBatch;
  for(const r of pending){const a=day.integrity[r.id];delete a.pending;a.neutral=true;}
 }
 return next;
}
export function weeklySignal(s,monday,today){
 const next=new Date(monday+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+7);const end=next.toISOString().slice(0,10);
 return Object.entries(s.days).filter(([date,d])=>date>=monday&&date<end&&date<=today&&d.integrityQuick===true).length;
}
export function validateVerification(r){
 try{normalizeVerification(r.verification);return true}catch{return false}
}
export function validateIntegrityDay(day){
 if(day.integrityQuick!==undefined&&typeof day.integrityQuick!=='boolean')throw Error('Invalid integrity history.');
 if(day.integrityBatch!==undefined){
  const b=day.integrityBatch;if(!record(b)||!Number.isFinite(b.at)||b.at<0||!Array.isArray(b.ids)||b.ids.length<1||b.ids.length>2||new Set(b.ids).size!==b.ids.length||!b.ids.every(id=>day.drills?.some(r=>r.id===id)))throw Error('Invalid integrity history.');
 }
 if(day.integrity===undefined)return;
 if(!record(day.integrity))throw Error('Invalid integrity history.');
 for(const [id,a] of Object.entries(day.integrity)){
  const r=day.drills?.find(r=>r.id===id),v=verification(r);
  if(!r||!record(a)||!Object.keys(a).every(k=>['credit','minutes','steps','review','pending','neutral','windowAcknowledged','source','logged'].includes(k)))throw Error('Invalid integrity history.');
  if(a.credit!==undefined&&(![0,5,10].includes(a.credit)||day.awarded[id]!==true))throw Error('Invalid integrity credit.');
  if(a.minutes!==undefined&&(v.method!=='time'||!Number.isInteger(a.minutes)||a.minutes<0||a.minutes>1440))throw Error('Invalid practice log.');
  if(a.steps!==undefined&&(v.method!=='steps'||!Array.isArray(a.steps)||a.steps.length!==v.steps.length||!a.steps.every(x=>typeof x==='boolean')))throw Error('Invalid milestone log.');
  for(const k of ['pending','neutral','windowAcknowledged','logged'])if(a[k]!==undefined&&typeof a[k]!=='boolean')throw Error('Invalid integrity history.');
  if((a.pending||a.neutral)&&(!required(r)||day.done[id]||a.pending&&a.neutral))throw Error('Invalid coach check.');
  if(a.review!==undefined&&(v.method!=='coach'||required(r)||!['open','reviewed'].includes(a.review)||!day.done[id]))throw Error('Invalid coach review.');
  if(a.source!==undefined&&!['manual','homework'].includes(a.source))throw Error('Invalid completion source.');
 }
}
