// Personal task records are independent of scored drills, XP, weekly matches
// and the parent summary. No external requests or account data are involved.
import {validDate} from './calendar.mjs';
export {normalizeDays,routineApplies} from './calendar.mjs';
import {activeStage} from './stages.mjs';
import {planDates} from './learning.mjs';
export const TASK_TYPES=Object.freeze({once:1,project:2,goal:3});
export const GOAL_UNITS=Object.freeze(['pages','chapters','sessions','drawings','steps','items']);
export const MAX_PERSONAL_TASKS=100;
const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(id)&&!['constructor','prototype','__proto__'].includes(id);
const text=(v,max=160)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
function check(test,message){if(!test)throw Error(message)}
export function taskTypes(s,date){return Object.keys(TASK_TYPES).filter(k=>TASK_TYPES[k]<=activeStage(s,date))}
export function createPersonalTask(s,date,input){
 check(validDate(date),'Choose a valid date.');
 check(input&&Object.hasOwn(TASK_TYPES,input.type)&&taskTypes(s,date).includes(input.type),'This task type is not available yet.');
 const items=s.personalTasks??[];
 check(items.length<MAX_PERSONAL_TASKS,'Your list is full. Remove a finished task before adding another.');
 check(validId(input.id)&&!items.some(t=>t.id===input.id),'Invalid or duplicate task ID.');
 check(text(input.title),'Give the task a short name.');
 const due=input.due||null;
 check(due===null||validDate(due)&&due>=date,'Choose today or a future date.');
 let row={id:input.id,type:input.type,title:input.title.trim(),created:date,due};
 if(input.type==='project'){
  check(Array.isArray(input.steps)&&input.steps.length>=1&&input.steps.length<=12&&input.steps.every(v=>text(v,120)),'Add 1 to 12 short steps.');
  check(!input.plan||activeStage(s,date)>=4&&due,'Plan Ahead needs a due date and unlocks on day 28.');
  const dates=input.plan?planDates(date,due,input.steps.length):input.steps.map(()=>null);
  row.steps=input.steps.map((v,i)=>({id:String(i+1),label:v.trim(),done:false,date:dates[i]}));
 }else if(input.type==='goal'){
  check(GOAL_UNITS.includes(input.unit),'Choose a unit of progress.');
  check(Number.isInteger(input.target)&&input.target>=1&&input.target<=100000,'Enter a target from 1 to 100000.');
  row={...row,unit:input.unit,target:input.target,value:0};
 }
 return {...s,personalTasks:[...items,row]};
}
function update(s,id,fn){
 const items=s.personalTasks??[],i=items.findIndex(t=>t.id===id);
 if(i<0)return s;
 const row=fn(items[i]);if(row===items[i])return s;
 return {...s,personalTasks:items.map((t,j)=>i===j?row:t)};
}
export function setPersonalDone(s,date,id,done){
 check(validDate(date),'Invalid date.');
 return update(s,id,t=>t.type!=='once'?t:{...t,completedDate:done?t.completedDate||date:null});
}
export function setProjectStep(s,date,id,stepId,done){
 check(validDate(date),'Invalid date.');
 return update(s,id,t=>{
  if(t.type!=='project'||!t.steps.some(st=>st.id===stepId&&st.done!==!!done))return t;
  const steps=t.steps.map(st=>st.id===stepId?{...st,done:!!done}:st);
  return {...t,steps,completedDate:steps.every(st=>st.done)?t.completedDate||date:null};
 });
}
export function setGoalProgress(s,date,id,value){
 check(validDate(date)&&Number.isInteger(value)&&value>=0,'Enter a whole number of progress.');
 return update(s,id,t=>{
  if(t.type!=='goal')return t;
  const amount=Math.min(t.target,value);
  return {...t,value:amount,completedDate:amount===t.target?(t.completedDate||date):null};
 });
}
export function revisePersonalTask(s,date,id,{title,due}){
 check(validDate(date)&&text(title),'Give the task a short name.');
 check(due===null||validDate(due)&&due>=date,'Choose today or a future date.');
 return update(s,id,t=>{
  const next={...t,title:title.trim(),due};
  if(t.type==='project'&&t.due!==due&&t.steps.some(st=>st.date)){
   const remaining=t.steps.filter(st=>!st.done).length;
   const dates=due&&remaining?planDates(date,due,remaining):[];
   let i=0;
   next.steps=t.steps.map(st=>st.done?st:{...st,date:dates[i++]??null});
  }
  return next;
 });
}
export function removePersonalTask(s,id){return {...s,personalTasks:(s.personalTasks??[]).filter(t=>t.id!==id)}}
export function visiblePersonalTasks(s,date,type){
 return (s.personalTasks??[]).filter(t=>t.type===type&&(!t.completedDate||t.completedDate===date));
}

// Backups from the original release omit personalTasks. Reject malformed
// records rather than silently discarding a family's progress.
export function validatePersonalTasks(items){
 if(items===undefined)return;
 check(Array.isArray(items)&&items.length<=MAX_PERSONAL_TASKS,'Invalid personal tasks in backup.');
 const ids=new Set();
 for(const t of items){
  check(t&&validId(t.id)&&!ids.has(t.id)&&Object.hasOwn(TASK_TYPES,t.type)&&text(t.title)&&validDate(t.created)&&(t.due===null||validDate(t.due))&&(t.completedDate==null||validDate(t.completedDate)),'Invalid personal task in backup.');
  ids.add(t.id);
  if(t.type==='project'){
   check(Array.isArray(t.steps)&&t.steps.length>=1&&t.steps.length<=12,'Invalid project steps in backup.');
   const steps=new Set();
   for(const st of t.steps){
    check(st&&validId(st.id)&&!steps.has(st.id)&&text(st.label,120)&&typeof st.done==='boolean'&&(st.date===null||validDate(st.date)),'Invalid project step in backup.');
    steps.add(st.id);
   }
   check(Boolean(t.completedDate)===t.steps.every(st=>st.done),'Inconsistent project completion in backup.');
  }
  if(t.type==='goal')check(GOAL_UNITS.includes(t.unit)&&Number.isInteger(t.target)&&t.target>=1&&t.target<=100000&&Number.isInteger(t.value)&&t.value>=0&&t.value<=t.target&&Boolean(t.completedDate)===(t.value===t.target),'Invalid goal in backup.');
 }
}
