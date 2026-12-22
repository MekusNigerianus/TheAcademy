import {activeStage} from './stages.mjs';
import {shiftDate} from './progression.mjs';
import {mondayOf} from './matches.mjs';
import {toggle,applicable} from './state.mjs';

export const TEMPLATES=Object.freeze({
 homework:Object.freeze(['Read the instructions','Do the first part','Do the rest','Check your work','Pack or submit it']),
 test:Object.freeze(['List the topics','Review your notes','Practice a few questions','Review tricky questions']),
 project:Object.freeze(['Read the project instructions','Choose a plan','Gather materials','Create the project','Review and submit'])
});
function validDate(date){return typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date+'T12:00:00Z'))&&new Date(date+'T12:00:00Z').toISOString().slice(0,10)===date}
export function planDates(start,due,count){
 if(!validDate(start)||!validDate(due)||due<start||!Number.isInteger(count)||count<1)throw Error('Choose a valid due date and at least one step.');
 const span=Math.round((Date.parse(due+'T12:00:00Z')-Date.parse(start+'T12:00:00Z'))/86400000);
 return Array.from({length:count},(_,i)=>shiftDate(start,count===1?span:Math.floor(span*i/(count-1))));
}
export function addTask(s,date,{id,title,template='homework',due=null,plan=false}){
 if(activeStage(s,date)<2)throw Error('Homework Helper unlocks at day 7.');
 if(typeof id!=='string'||!id||s.tasks?.some(t=>t.id===id))throw Error('That task already exists or has no ID.');
 if(typeof title!=='string'||!title.trim()||title.length>160)throw Error('Enter a task name (up to 160 characters).');
 if(!Object.hasOwn(TEMPLATES,template))throw Error('Choose a homework template.');
 if(due!==null&&(!validDate(due)||due<date))throw Error('Choose a valid due date.');
 if(plan&&activeStage(s,date)<4)throw Error('Plan Ahead unlocks at day 28.');
 const labels=TEMPLATES[template],dates=plan?planDates(date,due,labels.length):labels.map(()=>null);
 const next=structuredClone(s);next.tasks??=[];
 next.tasks.push({id,title:title.trim(),template,due,steps:labels.map((label,i)=>({id:String(i+1),label,date:dates[i],done:false}))});
 return next;
}
export function setTaskStep(s,date,taskId,stepId,done){
 if(activeStage(s,date)<2)return s;
 const task=s.tasks?.find(t=>t.id===taskId),step=task?.steps.find(x=>x.id===stepId);
 if(!step||step.done===!!done)return s;
 let next=structuredClone(s);
 const updated=next.tasks.find(t=>t.id===taskId);
 updated.steps.find(x=>x.id===stepId).done=!!done;
 if(updated.steps.every(x=>x.done)){
  updated.completedDate=date;
  // A family may designate its homework drill, falling back to the generic one.
  const drillId=next.homeworkDrillId??'homework';
  if(applicable(next,date).some(r=>r.id===drillId)&&!next.days[date]?.done[drillId])next=toggle(next,date,drillId);
 }else delete updated.completedDate;
 return next;
}
export function chooseNextFocus(s,date,drillId){
 if(activeStage(s,date)<3)throw Error('Team Talk unlocks at day 14.');
 if(!s.routines.some(r=>r.id===drillId)||s.mastered[drillId])throw Error('Choose a drill you are still practicing.');
 const next=structuredClone(s);next.focusByWeek??={};next.focusByWeek[shiftDate(mondayOf(date),7)]=drillId;return next;
}
