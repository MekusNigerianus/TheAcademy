import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,advanceDay,toggle,applicable} from '../state.mjs';
import {shiftDate,closedWeek} from '../progression.mjs';
import {STATS,rating,overall} from '../engine.mjs';
test('120-day season: mastery, missed days, weekly wins and bounded ratings',()=>{
 const start='2026-01-05';
 let s=fresh();s.started=start;
 let wins=0;
 for(let i=0;i<120;i++){
  const date=shiftDate(start,i);
  const before={...s.xp};
  if(i%7===6)continue;
  s=advanceDay(s,date);
  for(const r of applicable(s,date))s=toggle(s,date,r.id);
  for(const stat of STATS){
   assert.ok(s.xp[stat]>=before[stat]);
   assert.ok(rating(s.xp[stat])>=50 && rating(s.xp[stat])<=99);
  }
  assert.ok(overall(s.xp)<=99);
 }
 s=advanceDay(s,shiftDate(start,120));
 for(let i=0;i<17;i++){
  const w=closedWeek(s.days,shiftDate(start,i*7),shiftDate(start,120));
  assert.ok(w.won);assert.equal(w.wins,6);assert.ok(w.rest.length<=2);wins++;
 }
 assert.equal(wins,17);
 assert.equal(Object.keys(s.mastered).length,8);
 const xp={...s.xp};
 const date=shiftDate(start,120);
 for(const r of applicable(s,date))s=toggle(s,date,r.id);
 assert.deepEqual(s.xp,xp);
});

