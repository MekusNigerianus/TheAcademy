import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,applicable,advanceDay,beginDay,toggle,progress,save,load} from '../state.mjs';
import {applySetup,parseSetup} from '../setup.mjs';
import {summaryPayload} from '../summary.mjs';
import {exportBackup,validateBackup,initializeProfile,restoreBackup,verifyPin} from '../parent.mjs';
import {createPersonalTask,revisePersonalTask,setProjectStep,setGoalProgress,setPersonalDone} from '../task-planning.mjs';
const date='2026-12-21',tuesday='2026-12-22',wednesday='2026-12-23',thursday='2026-12-24';
const base=()=>({...fresh(),started:'2026-11-20'});
const routine={id:'repeat',label:'Example practice',group:'After school',stat:'STA',days:[1,2,4],schoolOnly:true};
const setup={academySetup:1,routines:[routine,{id:'daily',label:'Read',group:'Evening',stat:'IQ'}],school:{daysOff:[tuesday]}};
test('setup retains normalized routine repeat days, rejects invalid lists and preserves legacy routine behavior',()=>{
 const cfg=parseSetup({...setup,routines:[{...routine,days:[4,1,4,2]},setup.routines[1]]});
 assert.deepEqual(cfg.routines[0].days,[1,2,4]);assert.ok(!Object.hasOwn(cfg.routines[1],'days'));
 for(const days of [[],[7],['1'],[1.5],{}])assert.throws(()=>parseSetup({...setup,routines:[{...routine,days}]}));
 const s=applySetup(base(),setup,date);
 assert.deepEqual(applicable(s,date).map(r=>r.id),['repeat','daily']);
 assert.deepEqual(applicable(s,tuesday).map(r=>r.id),['daily']);
 assert.deepEqual(applicable(s,wednesday).map(r=>r.id),['daily']);
 assert.deepEqual(applicable(s,thursday).map(r=>r.id),['repeat','daily']);
});
test('repeat changes do not rewrite scored snapshots; gaps use prior schedule with weekdays and holidays',()=>{
 let s=applySetup(base(),setup,date);s=toggle(beginDay(s,date),date,'repeat');
 const snapshot=structuredClone(s.days[date]);
 s=applySetup(s,{academySetup:1,routines:[{...routine,days:[3]},setup.routines[1]]},date);
 assert.deepEqual(s.days[date],snapshot);assert.equal(progress(s,date).total,2);assert.equal(s.xp.STA,5);
 s=advanceDay(s,thursday);
 assert.deepEqual(s.days[tuesday].drills.map(r=>r.id),['daily']);
 assert.deepEqual(s.days[wednesday].drills.map(r=>r.id),['daily']);
 assert.deepEqual(s.days[thursday].drills.map(r=>r.id),['daily']);
 assert.deepEqual(s.days[date],snapshot);
});
test('untouched day updates immediately; repeat days constrain scoring and block off-day XP',()=>{
 let s=beginDay(applySetup(base(),setup,date),date);
 s=applySetup(s,{academySetup:1,routines:[{...routine,days:[4]},setup.routines[1]]},date);
 assert.equal(progress(s,date).total,1);assert.equal(toggle(s,date,'repeat'),s);
 assert.equal(progress(s,thursday).total,2);
 s=toggle(s,thursday,'repeat');assert.equal(s.xp.STA,5);
});
test('personal planning persists in academy.v1 and is excluded from progress, matches and summary',()=>{
 const s=beginDay(base(),date);let n=createPersonalTask(s,date,{id:'one',type:'once',title:'Example reminder'});
 n=setPersonalDone(n,date,'one',true);
 n=createPersonalTask(n,date,{id:'project',type:'project',title:'Example project',steps:['Plan','Finish'],due:thursday,plan:true});
 n=setProjectStep(n,date,'project','1',true);n=setProjectStep(n,date,'project','2',true);
 n=createPersonalTask(n,date,{id:'goal',type:'goal',title:'Example goal',target:10,unit:'pages'});
 n=setGoalProgress(n,date,'goal',10);
 assert.deepEqual(n.days,s.days);assert.deepEqual(n.xp,s.xp);assert.deepEqual(progress(n,date),progress(s,date));
 assert.deepEqual(summaryPayload(n,date),summaryPayload(s,date));assert.deepEqual(n.matches,s.matches);
 const m=new Map(),storage={setItem:(k,v)=>m.set(k,v),getItem:k=>m.get(k)};
 save(n,storage);assert.deepEqual(load(storage),n);
 assert.equal(validateBackup(exportBackup(n)).personalTasks.length,3);
 const legacy=validateBackup(exportBackup(s));assert.equal(legacy.personalTasks,undefined);
});
test('valid backup restore keeps repeat days, personal tasks and existing PIN; invalid task records are rejected',async()=>{
 let s=await initializeProfile({name:'Example',pin:'1234',date,setup});
 s=createPersonalTask(s,date,{id:'one',type:'once',title:'Example reminder'});
 const restored=await restoreBackup(s,exportBackup(s),'1234');assert.deepEqual(restored.personalTasks,s.personalTasks);assert.deepEqual(restored.routines,s.routines);
 assert.equal(await verifyPin(restored,'1234'),true);
 for(const bad of [{...s,personalTasks:{}},{...s,personalTasks:[{...s.personalTasks[0],type:'unknown'}]},{...s,personalTasks:[s.personalTasks[0],s.personalTasks[0]]},{...s,routines:[{...routine,days:[9]}]}])assert.throws(()=>validateBackup(exportBackup(bad)));
});
test('rescheduling an active planned project updates remaining dates without rewriting completed step',()=>{
 let s=createPersonalTask(base(),date,{id:'project',type:'project',title:'Example project',due:thursday,steps:['One','Two','Three'],plan:true});
 s=setProjectStep(s,date,'project','1',true);
 s=revisePersonalTask(s,tuesday,'project',{title:'Example project',due:'2026-12-28'});
 assert.deepEqual(s.personalTasks[0].steps.map(st=>st.date),[date,tuesday,'2026-12-28']);
});
test('family setup cannot override personal tasks',()=>{
 let s=createPersonalTask(base(),date,{id:'one',type:'once',title:'Example reminder'});
 const n=applySetup(s,{...setup,personalTasks:[]},date);
 assert.deepEqual(n.personalTasks,s.personalTasks);
});

import {activeStage} from '../stages.mjs';
test('already unlocked tools survive lowering an early stage override',()=>{
 let s=advanceDay({...fresh(),started:date,stageOverride:4},date);
 assert.equal(activeStage({...s,stageOverride:0},date),4);
});
