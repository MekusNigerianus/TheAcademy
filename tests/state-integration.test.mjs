import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,advanceDay,beginDay,toggle,awardMastery} from '../state.mjs';
import {shiftDate} from '../progression.mjs';
test('missed days retain historical schedule and XP',()=>{
 let s=beginDay(fresh(),'2026-12-18');
 s=toggle(s,'2026-12-18','wake');
 s.routines.push({id:'new',stat:'IQ'});
 s=advanceDay(s,'2026-12-21');
 assert.equal(s.xp.PAC,5);
 assert.equal(s.days['2026-12-19'].drills.some(r=>r.id==='new'||r.schoolOnly),false);
 assert.equal(s.days['2026-12-21'].drills.some(r=>r.id==='new'),true);
});
test('mastery bonus is idempotent',()=>{
 let s=fresh();
 for(let i=0;i<21;i++){const d=shiftDate('2026-11-30',i);s=toggle(beginDay(s,d),d,'wake')}
 s=awardMastery(s,'2026-12-21');
 assert.equal(s.xp.PAC,130);
 assert.equal(awardMastery(s,'2026-12-21'),s);
});
test('historical drill survives removal',()=>{
 let s=beginDay(fresh(),'2026-12-18');
 s.routines=s.routines.filter(r=>r.id!=='wake');
 assert.ok(s.days['2026-12-18'].drills.some(r=>r.id==='wake'));
});
