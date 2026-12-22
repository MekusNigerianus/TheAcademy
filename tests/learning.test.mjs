import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,advanceDay,toggle} from '../state.mjs';
import {nextCelebration,dismissCelebration,activeStage} from '../stages.mjs';
import {addTask,setTaskStep,planDates,chooseNextFocus} from '../learning.mjs';
import {startTimer,updateTimer,remainingSeconds,extendTimer,finishTimer} from '../focus-timer.mjs';
const player=()=>({...fresh(),started:'2026-01-05'});
test('stage celebrations queue in sequence after time away and persist acknowledgements',()=>{
 let s=advanceDay(player(),'2026-02-02');assert.equal(activeStage(s,'2026-02-02'),4);
 assert.deepEqual(s.celebrations.map(c=>c.stage),[2,3,4]);
 assert.equal(dismissCelebration(s,'stage-3'),s);
 s=dismissCelebration(s,'stage-2');assert.equal(nextCelebration(s).stage,3);
 s=advanceDay(s,'2026-02-03');assert.deepEqual(s.celebrations.map(c=>c.stage),[3,4]);
 s=dismissCelebration(dismissCelebration(s,'stage-3'),'stage-4');
 assert.equal(nextCelebration(s),null);
});
test('homework and plan ahead respect unlocks',()=>{
 const s=player();const task={id:'a',title:'Geometry'};
 assert.throws(()=>addTask(s,'2026-01-11',task),/day 7/);
 assert.throws(()=>addTask(s,'2026-01-12',{...task,due:'2026-01-20',plan:true}),/day 28/);
 assert.ok(addTask(s,'2026-01-12',task).tasks.length);
});
test('all homework steps check the applicable drill once without farming XP',()=>{
 const date='2026-01-12';let s=advanceDay(player(),date);
 s=addTask(s,date,{id:'a',title:'Geometry'});
 for(const step of s.tasks[0].steps.slice(0,-1))s=setTaskStep(s,date,'a',step.id,true);
 assert.ok(!s.days[date].done.homework);
 s=setTaskStep(s,date,'a','5',true);assert.equal(s.days[date].done.homework,true);assert.equal(s.xp.VIS,5);
 s=setTaskStep(s,date,'a','5',false);s=setTaskStep(s,date,'a','5',true);assert.equal(s.xp.VIS,5);
});
test('school-only homework never creates an extra drill on a day off',()=>{
 const date='2026-01-18';let s=advanceDay(player(),date);
 s=addTask(s,date,{id:'a',title:'Read chapter'});
 for(const step of s.tasks[0].steps)s=setTaskStep(s,date,'a',step.id,true);
 assert.ok(!s.days[date].done.homework);assert.equal(s.xp.VIS,0);
});
test('Plan Ahead spreads steps deterministically across days within the due date',()=>{
 assert.deepEqual(planDates('2026-02-02','2026-02-10',5),['2026-02-02','2026-02-04','2026-02-06','2026-02-08','2026-02-10']);
 assert.throws(()=>planDates('2026-02-02','2026-02-30',5));
 const s=addTask(player(),'2026-02-02',{id:'p',title:'Science poster',template:'project',due:'2026-02-10',plan:true});
 assert.equal(s.tasks[0].steps.at(-1).date,'2026-02-10');
});
test('next week focus doubles XP only during the selected week',()=>{
 let s=player();
 assert.throws(()=>chooseNextFocus(s,'2026-01-18','wake'));
 s=chooseNextFocus(s,'2026-01-19','wake');
 s=toggle(advanceDay(s,'2026-01-19'),'2026-01-19','wake');assert.equal(s.xp.PAC,5);
 s=toggle(advanceDay(s,'2026-01-26'),'2026-01-26','wake');assert.equal(s.xp.PAC,15);
 s=toggle(advanceDay(s,'2026-02-02'),'2026-02-02','wake');assert.equal(s.xp.PAC,20);
});
test('focus timer respects deadline, stops, and offers one five minute extension',()=>{
 let t=startTimer(10,1000);assert.equal(remainingSeconds(t,1000),600);
 assert.equal(updateTimer(t,600999).status,'running');
 t=updateTimer(t,601000);assert.equal(t.status,'time');assert.equal(remainingSeconds(t,601000),0);
 t=extendTimer(t,601000);assert.equal(remainingSeconds(t,601000),300);
 t=updateTimer(t,901000);assert.equal(t.status,'time');assert.equal(extendTimer(t,901000),t);
 assert.equal(finishTimer(t).status,'finished');assert.throws(()=>startTimer(30,0));
});
