import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,progress} from '../state.mjs';
import {createPersonalTask,taskTypes,normalizeDays,routineApplies,setPersonalDone,setProjectStep,setGoalProgress,revisePersonalTask,removePersonalTask,visiblePersonalTasks} from '../task-planning.mjs';
const today='2026-12-22',base=()=>({...fresh(),started:'2026-11-20'}),input={id:'sample',type:'once',title:'Pack kit',due:today};
test('personal types follow staged unlocks without changing the existing stages',()=>{
 const s={...base(),started:today};
 assert.deepEqual(taskTypes(s,today),['once']);
 assert.deepEqual(taskTypes(s,'2026-12-29'),['once','project']);
 assert.deepEqual(taskTypes(s,'2027-01-05'),['once','project','goal']);
 assert.throws(()=>createPersonalTask(s,today,{...input,type:'project',steps:['One']}));
});
test('one-off tasks can be completed, undone, renamed and rescheduled with no XP or score change',()=>{
 const s=base();let n=createPersonalTask(s,today,input);
 n=revisePersonalTask(n,today,'sample',{title:'Pack bag',due:'2026-12-23'});
 n=setPersonalDone(n,today,'sample',true);
 assert.equal(n.personalTasks[0].completedDate,today);
 assert.deepEqual(progress(n,today),progress(s,today));assert.deepEqual(n.xp,s.xp);
 assert.equal(visiblePersonalTasks(n,'2026-12-23','once').length,0);
 n=setPersonalDone(n,today,'sample',false);
 assert.equal(visiblePersonalTasks(n,'2026-12-23','once').length,1);
 assert.equal(removePersonalTask(n,'sample').personalTasks.length,0);assert.equal(s.personalTasks,undefined);
});
test('projects use custom steps and optional stage-four date planning without auto-awarding homework',()=>{
 const s=base();let n=createPersonalTask(s,today,{...input,type:'project',steps:['Plan','Draw','Review'],due:'2026-12-24',plan:true});
 assert.deepEqual(n.personalTasks[0].steps.map(st=>st.date),[today,'2026-12-23','2026-12-24']);
 for(const id of ['1','2','3'])n=setProjectStep(n,today,'sample',id,true);
 assert.equal(n.personalTasks[0].completedDate,today);assert.deepEqual(n.xp,s.xp);assert.deepEqual(n.days,s.days);
 n=setProjectStep(n,today,'sample','2',false);assert.equal(n.personalTasks[0].completedDate,null);
 assert.throws(()=>createPersonalTask({...s,started:'2026-12-01'},today,{...input,type:'project',steps:['One'],plan:true}));
});
test('goals cap at target, allow correction, and never modify score',()=>{
 const s=base();let n=createPersonalTask(s,today,{...input,type:'goal',target:240,unit:'pages'});
 n=setGoalProgress(n,today,'sample',1000);assert.equal(n.personalTasks[0].value,240);assert.equal(n.personalTasks[0].completedDate,today);
 n=setGoalProgress(n,today,'sample',84);assert.equal(n.personalTasks[0].completedDate,null);assert.deepEqual(n.xp,s.xp);
 assert.throws(()=>setGoalProgress(n,today,'sample',-1));assert.throws(()=>setGoalProgress(n,today,'sample',NaN));
});
test('repeat weekdays and school holidays combine; legacy daily routine stays applicable',()=>{
 const s={...base(),school:{daysOff:[today]}};
 assert.equal(routineApplies(s,{days:[2]},today),true);
 assert.equal(routineApplies(s,{days:[1,3,5]},today),false);
 assert.equal(routineApplies(s,{days:[2],schoolOnly:true},today),false);
 assert.equal(routineApplies(s,{},today),true);
 assert.deepEqual(normalizeDays([5,1,3,1]),[1,3,5]);assert.equal(normalizeDays(undefined),undefined);
 assert.throws(()=>normalizeDays([]));assert.throws(()=>normalizeDays([7]));
});
test('invalid or duplicate task data is rejected; limits and date validation',()=>{
 const s=createPersonalTask(base(),today,input);
 for(const patch of [{id:'__proto__'},{title:' '},{due:'2026-02-31'},{type:'bad'},{id:'another',type:'project',steps:[]},{id:'another',type:'goal',unit:'pages',target:0}]){
  assert.throws(()=>createPersonalTask(s,today,{...input,...patch}));
 }
 assert.throws(()=>createPersonalTask(s,today,input));
 const full={...s,personalTasks:Array.from({length:100},(_,i)=>({...s.personalTasks[0],id:'p'+i}))};
 assert.throws(()=>createPersonalTask(full,today,{...input,id:'extra'}));
});
