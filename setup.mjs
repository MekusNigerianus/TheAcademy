import {STATS} from './engine.mjs';
import {validDate,normalizeDays} from './calendar.mjs';
import {shiftDate} from './progression.mjs';
import {normalizeVerification,startedDay,datePaused,required} from './integrity.mjs';
const GROUPS=['Morning','After school','Evening'];
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const has=(x,k)=>Object.hasOwn(x,k);
const assert=(test,msg)=>{if(!test)throw Error(msg)};
const nonempty=(x,max=160)=>typeof x==='string'&&x.trim().length>0&&x.length<=max;
const safeId=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(x)&&!['__proto__','constructor','prototype','weather-jacket'].includes(x);
const time=x=>typeof x==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x);
function unique(items,field){assert(new Set(items.map(i=>i[field])).size===items.length,'Duplicate IDs in setup.');return items}
function safeUrl(value){
 assert(typeof value==='string'&&value.length<=2048,'Invalid calendar feed URL.');
 let url;try{url=new URL(value.replace(/^webcal:/i,'https:'))}catch{throw Error('Invalid calendar feed URL.')}
 assert(url.protocol==='https:'&&!url.username&&!url.password,'Calendar feeds must use HTTPS.');return url.href;
}
function routines(items){
 assert(Array.isArray(items)&&items.length<=100,'Routines must be a list of up to 100 drills.');
 const parsed=unique(items.map(item=>{
  assert(record(item)&&safeId(item.id)&&nonempty(item.label)&&GROUPS.includes(item.group)&&STATS.includes(item.stat),'Invalid drill in family setup.');
  const days=normalizeDays(item.days);
  return {id:item.id,label:item.label.trim(),group:item.group,stat:item.stat,schoolOnly:item.schoolOnly===true,...(time(item.time)?{time:item.time}:{}),...(days?{days}:{}),...(item.verification!==undefined?{verification:normalizeVerification(item.verification)}:{})};
 }),'id');
 assert(parsed.filter(required).length<=2,'Choose confirmation required for at most two drills.');return parsed;
}
function events(items){
 assert(Array.isArray(items)&&items.length<=100,'Events must be a list of up to 100 activities.');
 return unique(items.map(item=>{
  assert(record(item)&&safeId(item.id)&&nonempty(item.label)&&time(item.time)&&Array.isArray(item.days)&&item.days.length>0&&item.days.every(d=>Number.isInteger(d)&&d>=0&&d<=6),'Invalid recurring event.');
  return {id:item.id,label:item.label.trim(),time:item.time,days:[...new Set(item.days)].sort(),schoolOnly:item.schoolOnly===true};
 }),'id');
}
function school(item){
 assert(record(item),'Invalid school calendar.');
 const out={};
 for(const key of ['firstDay','lastDay'])if(has(item,key)){assert(item[key]===null||validDate(item[key]),'School dates must be YYYY-MM-DD.');out[key]=item[key]}
 if(out.firstDay&&out.lastDay)assert(out.firstDay<=out.lastDay,'First school day must precede last day.');
 if(has(item,'daysOff')){assert(Array.isArray(item.daysOff)&&item.daysOff.length<=1000&&item.daysOff.every(validDate),'Invalid days off.');out.daysOff=[...new Set(item.daysOff)].sort()}
 if(has(item,'earlyDismissals')){
  assert(record(item.earlyDismissals)&&Object.keys(item.earlyDismissals).length<=365,'Invalid early dismissals.');
  out.earlyDismissals={};for(const [date,t] of Object.entries(item.earlyDismissals)){assert(validDate(date)&&time(t),'Early dismissals need a date and time.');out.earlyDismissals[date]=t}
 }
 if(has(item,'feedUrl'))out.feedUrl=item.feedUrl===null||item.feedUrl===''?'':safeUrl(item.feedUrl);
 return out;
}
function weather(item){
 assert(record(item),'Invalid weather location.');const out={};
 if(has(item,'town')){assert(nonempty(item.town,120),'Invalid town.');out.town=item.town.trim()}
 if(has(item,'latitude')||has(item,'longitude')){
  assert(Number.isFinite(item.latitude)&&Math.abs(item.latitude)<=90&&Number.isFinite(item.longitude)&&Math.abs(item.longitude)<=180,'Invalid weather coordinates.');
  out.latitude=item.latitude;out.longitude=item.longitude;
 }
 return out;
}
function season(item){
 assert(record(item),'Invalid season.');const out={};
 if(has(item,'name')){assert(nonempty(item.name,80),'Invalid season name.');out.name=item.name.trim()}
 if(has(item,'endDate')){assert(validDate(item.endDate),'Invalid season end date.');out.endDate=item.endDate}
 if(has(item,'stageOverride')){assert(Number.isInteger(item.stageOverride)&&item.stageOverride>=0&&item.stageOverride<=4,'Invalid stage override.');out.stageOverride=item.stageOverride}
 return out;
}
// Explicit allowlist: imported setup cannot replace progress, PIN, identity,
// XP, awarded history, summary endpoint, or arbitrary application state.
export function parseSetup(input){
 assert(typeof input!=='string'||input.length<=500000,'Family setup file is too large.');
 const data=typeof input==='string'?JSON.parse(input):input;
 assert(record(data)&&data.academySetup===1,'Choose an Academy family setup file (academySetup: 1).');
 const out={academySetup:1};
 for(const [key,parse] of Object.entries({routines,events,school,weather,season}))if(has(data,key))out[key]=parse(data[key]);
 return out;
}
export function applySetup(s,input,today){
 if(datePaused(s,today))throw Error('Correct the device date before changing training settings.');
 const config=parseSetup(input),next=structuredClone(s);
 if(config.routines){
  next.routines=config.routines;
  const day=next.days[today];
  const started=startedDay(day);
  // Record the effective date of the edited schedule separately from frozen
  // drill snapshots, including when the app stays closed the next few days.
  next.routinesEffectiveFrom=started?shiftDate(today,1):today;
 }
 if(config.events)next.events=config.events;
 if(config.school){
  next.school={...next.school,...config.school};
  assert(!next.school.firstDay||!next.school.lastDay||next.school.firstDay<=next.school.lastDay,'First school day must precede last day.');
  if(has(config.school,'feedUrl'))delete next.school.feedDaysOff;
 }
 if(config.weather){
 const old=next.weather;next.weather={...old,...config.weather};
 if(old?.latitude!==next.weather.latitude||old?.longitude!==next.weather.longitude)delete next.weather.today;
 }
 if(config.season){next.season={...next.season,...config.season};if(has(config.season,'stageOverride'))next.stageOverride=config.season.stageOverride}
 // A setup imported before today's training begins can refresh today's
 // snapshot. Never alter a snapshot with recorded completions/awards.
 const day=next.days[today];
 if(day&&!startedDay(day)){next.integrityDate=today;delete next.days[today];}
 return next;
}
