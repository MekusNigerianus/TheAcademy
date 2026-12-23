import test from 'node:test';
import assert from 'node:assert/strict';
import {sample,score,act,record,closeDay,outsideWindow,dateStatus,weeklySignal} from '../review/integrity-model.mjs';
test('self-certification provisional XP is idempotent and reversible',()=>{
 let s=sample();const a=score(s);s=act(s,'reading','claim');assert.equal(score(s).xp.IQ,a.xp.IQ+5);assert.equal(score(act(s,'reading','claim')).xp.IQ,a.xp.IQ+5);
 s=act(s,'reading','undo');assert.deepEqual(score(s),a);assert.equal(score(act(s,'reading','claim')).xp.IQ,a.xp.IQ+5);
});
test('time is a corrected total, never an additive award or timer proof',()=>{
 let s=sample();const initial=score(s);assert.equal(act(s,'piano','timer-ended'),s);s=act(s,'piano','minutes',10);assert.equal(score(s).done,initial.done);
 s=act(s,'piano','minutes',15);assert.equal(score(s).xp.TEC,initial.xp.TEC+5);s=act(s,'piano','minutes',30);assert.equal(score(s).xp.TEC,initial.xp.TEC+5);
 s=act(s,'piano','minutes',5);assert.deepEqual(score(s),initial);assert.equal(act(s,'piano','minutes',-1),s);
});
test('steps must all be checked and confirmed; correcting an unfinished step removes provisional award',()=>{
 let s=sample();const a=score(s);assert.equal(act(s,'homework','finish'),s);s=act(s,'homework','step',2);s=act(s,'homework','step',3);assert.deepEqual(score(s),a);
 s=act(s,'homework','finish');assert.equal(score(s).xp.VIS,a.xp.VIS+5);s=act(s,'homework','step',3);assert.deepEqual(score(s),a);
});
test('review-only counts, reviewing does not change score',()=>{
 let s=sample();const a=score(s);assert.equal(record(s,'bag').review,'open');s=act(s,'bag','review');assert.equal(record(s,'bag').review,'reviewed');assert.deepEqual(score(s),a);
 s=act(s,'bag','undo');s=act(s,'bag','claim');assert.deepEqual(score(s),a);
});
test('required coach check does not count until confirmation; not-yet permits retry',()=>{
 let s=sample();const a=score(s);s=act(s,'screens','claim');assert.equal(score(s).done,a.done);assert.equal(score(s).pending,1);
 s=act(s,'screens','not-yet');assert.equal(score(s).pending,0);s=act(s,'screens','claim');s=act(s,'screens','confirm');assert.equal(score(s).done,a.done+1);assert.equal(score(s).xp.DEF,a.xp.DEF+5);assert.equal(act(s,'screens','confirm'),s);
});
test('unanswered required check closes neutral, no XP and closed score stays unchanged',()=>{
 let s=act(sample(),'screens','claim');const a=score(s);s=closeDay(s);assert.equal(score(s).total,a.total-1);assert.equal(score(s).done,a.done);assert.deepEqual(score(s).xp,a.xp);assert.equal(act(s,'screens','confirm'),s);
 const empty=closeDay({...sample(),routines:[sample().routines.at(-1)],records:{screens:{pending:true}}});assert.equal(score(empty).total,0);assert.equal(score(empty).won,false);
});
test('time windows prompt but do not gate scoring; mastered no XP; focus retains existing XP',()=>{
 let s=sample();const r=s.routines.at(-1);assert.equal(outsideWindow(r,'18:00'),true);assert.equal(outsideWindow(r,'20:00'),false);const a=score(s);s=act(s,'play','claim');assert.equal(score(s).done,a.done+1);assert.equal(score(s).xp.STA,a.xp.STA);
 s={...s,routines:s.routines.map(r=>r.id==='reading'?{...r,focus:true}:r)};s=act(s,'reading','claim');assert.equal(score(s).xp.IQ,a.xp.IQ+10);
});
test('date rollback pauses changes without scoring penalty; no signal makes an accusation or changes score',()=>{
 const s=sample();assert.equal(dateStatus('2026-12-21','2026-12-22'),'paused');assert.equal(dateStatus('2026-12-22','2026-12-22'),'normal');const paused={...s,datePaused:true};assert.equal(act(paused,'reading','claim'),paused);
 assert.deepEqual(score(paused),score(s));assert.equal(weeklySignal([{quickBatch:true},{quickBatch:true}]),'none');assert.equal(weeklySignal(Array.from({length:3},()=>({quickBatch:true}))),'conversation');
});
