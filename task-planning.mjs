// Personal task records are independent of scored drills, XP, weekly matches
// and the parent summary. No external requests or account data are involved.
import {validDate,weekday,isSchoolDay} from './calendar.mjs';
import {activeStage} from './stages.mjs';
import {planDates} from './learning.mjs';
export const TASK_TYPES=Object.freeze({once:1,project:2,goal:3});
export const GOAL_UNITS=Object.freeze(['pages','chapters','sessions','drawings','steps','items']);
export const MAX_PERSONAL_TASKS=100;
const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(id)&&!['constructor','prototype','__proto__'].includes(id);
const text=(v,max=160)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
function check(test,message){if(!test)throw Error(message)}
export function taskTypes(s,date){return Object.keys(TASK_TYPES).filter(k=>TASK_TYPES[k]<=activeStage(s,date))}
export function normalizeDays(days){
 if(days===undefined||days===null)return undefined;
 check(Array.isArray(days)&&days.length>0&&days.length<=7&&days.every(d=>Number.isInteger(d)&&d>=0&&d<=6),'Choose at least one valid day.');
 return [...new Set(days)].sort((a,b)=>a-b);
}
export function routineApplies(s,r,date){
 return validDate(date)&&(!r.days||r.days.includes(weekday(date)))&&(!r.schoolOnly||isSchoolDay(s,date));
}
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
 return update(s,id,t=>t.type!=='once'?t:{...t,completedDate:done?date:null});
}
export function setProjectStep(s,date,id,stepId,done){
 check(validDate(date),'Invalid date.');
 return update(s,id,t=>{
  if(t.type!=='project'||!t.steps.some(st=>st.id===stepId))return t;
  const steps=t.steps.map(st=>st.id===stepId?{...st,done:!!done}:st);
  return {...t,steps,completedDate:steps.every(st=>st.done)?date:null};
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
 return update(s,id,t=>({...t,title:title.trim(),due}));
}
export function removePersonalTask(s,id){return {...s,personalTasks:(s.personalTasks??[]).filter(t=>t.id!==id)}}
export function visiblePersonalTasks(s,date,type){
 return (s.personalTasks??[]).filter(t=>t.type===type&&(!t.completedDate||t.completedDate===date));
}
