import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,advanceDay,beginDay,integrityAction,toggle,progress,save,load} from '../state.mjs';
import {entry,eligibleDrills,datePaused,weeklySignal,needsWindow,normalizeVerification} from '../integrity.mjs';
import {applySetup,parseSetup} from '../setup.mjs';
import {exportBackup,validateBackup} from '../parent.mjs';
import {addTask,setTaskStep} from '../learning.mjs';
import {createPersonalTask,setPersonalDone} from '../task-planning.mjs';
import {summaryPayload,sendWeeklySummary} from '../summary.mjs';
import {masteryWindow,shiftDate} from '../progression.mjs';
const date='2026-12-21',tomorrow='2026-12-22',nextMonday='2026-12-28';
const drill=(id,method='self',extra={})=>({id,label:'Example '+id,group:'After school',stat:'VIS',verification:{method,...extra}});
const routines=[drill('self'),drill('practice','time',{target:15}),drill('homework','steps',{steps:['Read','Finish','Review']}),drill('review','coach',{mode:'review'}),drill('check','coach',{mode:'required',window:['19:30','21:00']})];
const base=(rs=routines,d=date)=>advanceDay({...fresh(),started:'2026-12-01',stageOverride:4,routines:structuredClone(rs)},d);
const act=(s,id,action,value,dateKey=date,at=undefined)=>integrityAction(s,dateKey,id,action,{value,at});
test('new self claims award provisional XP, undo removes only its own credit, recheck restores exactly once',()=>{
 let s=base();s=toggle(s,date,'self');assert.equal(s.xp.VIS,5);s=toggle(s,date,'self');assert.equal(s.xp.VIS,0);s=toggle(s,date,'self');assert.equal(s.xp.VIS,5);assert.equal(progress(s,date).done,1);
 s=act(s,'self','claim');assert.equal(s.xp.VIS,5);s=advanceDay(s,tomorrow);assert.equal(toggle(s,date,'self'),s);assert.equal(s.xp.VIS,5);
});
test('legacy v1 data loads without migration rewrite and old award is not retroactively removed',()=>{
 const s=base();delete s.integrityDate;const d=s.days[date];d.done.self=true;d.awarded.self=true;s.xp.VIS=5;
 const m=new Map(),storage={setItem:(k,v)=>m.set(k,v),getItem:k=>m.get(k)};save(s,storage);assert.deepEqual(load(storage),s);
 let n=toggle(s,date,'self');assert.equal(n.xp.VIS,5);n=toggle(n,date,'self');assert.equal(n.xp.VIS,5);assert.deepEqual(validateBackup(exportBackup(n)),n);
});
test('time-assisted is a corrected total, not additive; timer cannot score; checkbox cannot bypass',()=>{
 let s=base();assert.equal(toggle(s,date,'practice'),s);assert.equal(act(s,'practice','timer-ended'),s);
 s=act(s,'practice','minutes',10);assert.equal(s.xp.VIS,0);s=act(s,'practice','minutes',15);assert.equal(s.xp.VIS,5);
 s=act(s,'practice','minutes',60);assert.equal(s.xp.VIS,5);s=act(s,'practice','minutes',4);assert.equal(s.xp.VIS,0);assert.equal(progress(s,date).done,0);assert.equal(act(s,'practice','minutes',-1),s);
});
test('milestone completion requires every step plus confirmation; correcting a step reverses provisional XP',()=>{
 let s=base();assert.equal(act(s,'homework','finish'),s);
 for(let i=0;i<3;i++)s=act(s,'homework','step',i);assert.equal(s.xp.VIS,0);s=act(s,'homework','finish');assert.equal(s.xp.VIS,5);
 s=act(s,'homework','step',1);assert.equal(s.xp.VIS,0);assert.equal(progress(s,date).done,0);
 s=act(s,'homework','step',1);s=act(s,'homework','finish');assert.equal(s.xp.VIS,5);
});
test('review-only immediately scores; mark reviewed never changes score; required waits and can retry',()=>{
 let s=base();s=act(s,'review','claim');assert.equal(s.xp.VIS,5);s=act(s,'review','review');assert.equal(entry(s.days[date],'review').review,'reviewed');assert.equal(s.xp.VIS,5);
 s=act(s,'check','claim');assert.equal(entry(s.days[date],'check').pending,true);assert.equal(progress(s,date).done,1);
 s=act(s,'check','not-yet');assert.equal(entry(s.days[date],'check').pending,undefined);
 s=act(s,'check','claim');s=act(s,'check','confirm');assert.equal(s.xp.VIS,10);assert.equal(act(s,'check','confirm'),s);
});
test('unanswered request closes neutral before scoring/manga/summary/mastery; untouched required stays applicable',()=>{
 const rs=[...Array.from({length:5},(_,i)=>drill('self'+i)),drill('check','coach',{mode:'required'}),drill('untouched','coach',{mode:'required'})];
 let s=base(rs);for(let i=0;i<4;i++)s=toggle(s,date,'self'+i);s=act(s,'check','claim');assert.equal(progress(s,date).won,false);
 s=advanceDay(s,tomorrow);assert.equal(entry(s.days[date],'check').neutral,true);assert.equal(progress(s,date).total,6);assert.equal(progress(s,date).won,false);
 s=advanceDay(s,nextMonday);assert.equal(s.matches[date].wins,0);assert.equal(s.chapters[date].total,48); // 7*7 minus one neutral
 const w=summaryPayload(s,nextMonday).weeks[0];assert.equal(w.drillsApplicable,48);assert.equal(w.drillsCompleted,4);assert.equal(act(s,'check','confirm',undefined,date),s);
});
test('neutral alone cannot win day and is not a failed mastery attempt',()=>{
 let s=base([drill('check','coach',{mode:'required'})]);s=act(s,'check','claim');s=advanceDay(s,tomorrow);assert.equal(progress(s,date).total,0);assert.equal(progress(s,date).won,false);
 const days={};for(let i=0;i<21;i++){const d=shiftDate(date,i);days[d]={drills:[s.routines[0]],done:{check:i<12},integrity:i>=12?{check:{neutral:true}}:{}}}
 assert.equal(masteryWindow(days,shiftDate(date,20),'check'),true);
});
test('required pending becomes neutral before weekly win and manga; finalized facts remain frozen',()=>{
 const rs=[...Array.from({length:4},(_,i)=>drill('d'+i)),drill('check','coach',{mode:'required'})];
 let s=base(rs);for(let i=0;i<4;i++){const d=shiftDate(date,i);s=advanceDay(s,d);for(let j=0;j<3;j++)s=toggle(s,d,'d'+j);s=act(s,'check','claim',undefined,d);}
 s=advanceDay(s,nextMonday);assert.equal(s.matches[date].wins,4);assert.equal(s.chapters[date].wins,4);assert.equal(s.chapters[date].done,12);assert.equal(s.chapters[date].total,31);
 const snapshot=structuredClone(s);assert.equal(advanceDay(s,shiftDate(date,1)),s);assert.deepEqual(s,snapshot);
});
test('configuration is allowlisted, normalized, limited to two required checks, and preserves partial-day snapshots',()=>{
 assert.deepEqual(normalizeVerification({method:'coach',extra:true}),{method:'coach',mode:'review'});
 assert.throws(()=>parseSetup({academySetup:1,routines:['a','b','c'].map(id=>drill(id,'coach',{mode:'required'}))}),/at most two/);
 for(const v of [{method:'time',target:0},{method:'steps',steps:['one']},{method:'coach',mode:'random'},{method:'self',window:['23:00','23:00']}])assert.throws(()=>normalizeVerification(v));
 let s=base();s=act(s,'practice','minutes',7);const snapshot=structuredClone(s.days[date]);s=applySetup(s,{academySetup:1,routines:[drill('practice','self')]},date);
 assert.deepEqual(s.days[date],snapshot);assert.equal(s.routinesEffectiveFrom,tomorrow);s=advanceDay(s,tomorrow);assert.equal(s.days[tomorrow].drills[0].verification.method,'self');
 assert.deepEqual(validateBackup(exportBackup(s)),s);
});
test('rollback pauses scored changes, external summary and setup while personal tasks stay usable',async()=>{
 let s=base();s=toggle(s,date,'self');s=advanceDay(s,tomorrow);
 assert.equal(datePaused(s,date),true);assert.equal(advanceDay(s,date),s);assert.equal(toggle(s,date,'self'),s);
 assert.throws(()=>applySetup(s,{academySetup:1,routines:[]},date),/device date/);
 assert.equal((await sendWeeklySummary(s,date)).status,'date-paused');
 let n=createPersonalTask(s,date,{id:'personal',type:'once',title:'Example'});n=setPersonalDone(n,date,'personal',true);assert.deepEqual(n.xp,s.xp);assert.deepEqual(n.days,s.days);
});
test('soft time windows are inclusive, support overnight, and acknowledgement does not score',()=>{
 let s=base();const r=s.routines.at(-1);assert.equal(needsWindow(s.days[date],r,'18:00'),true);assert.equal(needsWindow(s.days[date],r,'19:30'),false);
 s=act(s,'check','window');assert.equal(needsWindow(s.days[date],r,'18:00'),false);assert.equal(s.xp.VIS,0);
 const overnight=drill('night','self',{window:['22:00','06:00']});assert.equal(needsWindow({},overnight,'03:00'),false);assert.equal(needsWindow({},overnight,'12:00'),true);
});
test('repeated distinct batch log signal is local and timing detail expires on rollover; no XP effect',()=>{
 const rs=['a','b','c'].map(id=>drill(id));let s=base(rs);
 for(let i=0;i<3;i++){const d=shiftDate(date,i);s=advanceDay(s,d);for(const [j,id] of ['a','b','c'].entries())s=act(s,id,'claim',undefined,d,1000+j*4000)}
 assert.equal(weeklySignal(s,date,shiftDate(date,2)),3);assert.equal(s.xp.VIS,45);
 assert.ok(!s.days[date].integrityBatch);const payload=summaryPayload(s,shiftDate(date,2));assert.ok(!JSON.stringify(payload).includes('integrity'));
 let n=base(rs);for(let i=0;i<5;i++){n=act(n,'a','claim',undefined,date,1000+i*4000);n=act(n,'a','undo')}
 assert.equal(n.days[date].integrityQuick,undefined);
});
test('mastered and focus credits are fixed and reversible without changing mastery bonus',()=>{
 let s=base();s.mastered.self=true;s.xp.VIS=25;s.focusByWeek={[date]:'practice'};
 s=toggle(s,date,'self');assert.equal(s.xp.VIS,25);s=toggle(s,date,'self');assert.equal(s.xp.VIS,25);
 s=act(s,'practice','minutes',15);assert.equal(s.xp.VIS,35);s=act(s,'practice','minutes',0);assert.equal(s.xp.VIS,25);
});
test('homework helper obeys configured verification, custom steps cannot be bypassed, undo only its linked completion',()=>{
 const finish=s=>{s=addTask(s,date,{id:'a',title:'Example assignment'});for(const st of s.tasks[0].steps)s=setTaskStep(s,date,'a',st.id,true,{at:1000});return s};
 let s=finish(base());assert.equal(progress(s,date).done,0);assert.equal(s.xp.VIS,0);
 s=finish(base([drill('homework','coach',{mode:'required'})]));assert.equal(entry(s.days[date],'homework').pending,true);assert.equal(s.xp.VIS,0);s=setTaskStep(s,date,'a','5',false);assert.equal(entry(s.days[date],'homework').pending,undefined);
 s=finish(base([drill('homework')]));assert.equal(s.xp.VIS,5);s=setTaskStep(s,date,'a','5',false);assert.equal(s.xp.VIS,0);
 let manual=toggle(base([drill('homework')]),date,'homework');manual=finish(manual);manual=setTaskStep(manual,date,'a','5',false);assert.equal(manual.xp.VIS,5);
});
test('backup validation rejects malformed verification and integrity data, retains old v1 backups',()=>{
 const s=act(base(),'practice','minutes',15);assert.deepEqual(validateBackup(exportBackup(s)),s);
 let bad=structuredClone(s);bad.days[date].integrity.practice.credit=999;assert.throws(()=>validateBackup(exportBackup(bad)));
 bad=structuredClone(s);bad.days[date].integrity.practice.neutral=true;assert.throws(()=>validateBackup(exportBackup(bad)));
 bad=structuredClone(s);bad.routines[0].verification={method:'not-real'};assert.throws(()=>validateBackup(exportBackup(bad)));
});
test('rolling 30-second conversation marker detects overlapping windows and is purged at rollover',()=>{
 let s=base(['a','b','c','d'].map(id=>drill(id)));for(const [id,at] of [['a',1000],['b',21000],['c',36000],['d',41000]])s=act(s,id,'claim',undefined,date,at);
 assert.equal(s.days[date].integrityQuick,true);assert.equal(s.days[date].integrityBatch,undefined);
 let n=act(base(),'self','claim',undefined,date,1000);const old=structuredClone(n.days[date]);delete old.integrityBatch;
 n=advanceDay(n,tomorrow);assert.deepEqual(n.days[date],old);
});
