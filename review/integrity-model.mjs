// Design-only rules. No storage, clock trust or external verification implied.
import {dayWon,drillXP,overall} from '../engine.mjs';
export const METHODS=[['self','Self check'],['time','Time assisted'],['steps','Milestones'],['coach','Coach check']];
export const SAMPLE=[
 {id:'bed',label:'Make my bed',group:'Morning',stat:'PAC',method:'self'},
 {id:'teeth',label:'Brush teeth',group:'Morning',stat:'DEF',method:'self'},
 {id:'bag',label:'Pack school bag',group:'Morning',stat:'DEF',method:'coach',mode:'review'},
 {id:'homework',label:'Complete homework',group:'After school',stat:'VIS',method:'steps',steps:['Check assignments','Gather materials','Finish assignments','Review and pack']},
 {id:'piano',label:'Piano practice',group:'After school',stat:'TEC',method:'time',target:15},
 {id:'play',label:'Active play',group:'After school',stat:'STA',method:'self',mastered:true},
 {id:'reading',label:'Read a book',group:'Evening',stat:'IQ',method:'self'},
 {id:'screens',label:'Put screens away',group:'Evening',stat:'DEF',method:'coach',mode:'required',window:['19:30','21:00']}
];
export function sample(coach=false){
 const records={bed:{done:true},teeth:{done:true},bag:{done:true,review:'open'},homework:{steps:[true,true,false,false]},screens:coach?{pending:true}:{}};
 return {routines:structuredClone(SAMPLE),records,baseXP:{PAC:55,VIS:50,DEF:65,STA:60,TEC:35,IQ:40},closed:false,datePaused:false};
}
export function record(s,id){return s.records[id]??{}}
export function score(s){
 const xp={...s.baseXP};let done=0,total=0,pending=0;
 for(const r of s.routines){
  const a=record(s,r.id); if(a.neutral)continue; total++; if(a.pending)pending++;
  if(a.done){done++;xp[r.stat]=(xp[r.stat]??0)+drillXP(r)}
 }
 return {done,total,pending,xp,ovr:Math.round(overall(xp)),won:dayWon(done,total)};
}
export function act(s,id,kind,value){
 const rule=s.routines.find(r=>r.id===id);if(!rule||s.closed||s.datePaused)return s;
 const a={...record(s,id)};const m=rule.method;
 if(kind==='undo'){if(!a.done&&!a.pending)return s;delete a.done;delete a.pending;delete a.review;}
 else if(kind==='claim' && m==='self')a.done=true;
 else if(kind==='claim' && m==='coach'){
  if(rule.mode==='required'){if(!a.done)a.pending=true}
  else {a.done=true;a.review='open'}
 }
 else if(kind==='minutes' && m==='time'){
  if(typeof value!=='number'||!Number.isInteger(value)||value<0||value>1440)return s;
  a.minutes=value;a.done=value>=rule.target;
 }
 else if(kind==='step' && m==='steps'){
  if(!Number.isInteger(value)||value<0||value>=rule.steps.length)return s;
  a.steps=rule.steps.map((_,i)=>!!a.steps?.[i]);a.steps[value]=!a.steps[value];if(!a.steps[value])a.done=false;
 }
 else if(kind==='finish' && m==='steps' && rule.steps.every((_,i)=>a.steps?.[i]))a.done=true;
 else if(kind==='confirm' && m==='coach' && rule.mode==='required' && a.pending){a.done=true;delete a.pending}
 else if(kind==='not-yet' && m==='coach' && a.pending){delete a.pending;a.done=false}
 else if(kind==='review' && m==='coach' && a.done && a.review==='open')a.review='reviewed';
 else return s;
 return {...s,records:{...s.records,[id]:a}}
}
export function closeDay(s){
 if(s.closed||s.datePaused)return s;
 const records=structuredClone(s.records);
 for(const r of s.routines)if(r.method==='coach'&&r.mode==='required'&&records[r.id]?.pending){records[r.id].neutral=true;delete records[r.id].pending}
 return {...s,records,closed:true};
}
export function outsideWindow(rule,now){
 if(!rule.window)return false;const [start,end]=rule.window;
 return start<=end?now<start||now>end:now<start&&now>end;
}
// A local-date rollback warrants clarification, not a fraud verdict.
export function dateStatus(today,lastSeen){return today<lastSeen?'paused':'normal'}
export function weeklySignal(days){return days.filter(d=>d.quickBatch===true).length>=3?'conversation':'none'}
