import test from 'node:test';
import assert from 'node:assert/strict';
import {rating,overall,dayWon,weekResult,mastery,stage,jacketRequired,drillXP} from '../engine.mjs';
import {fresh,toggle,progress,applicable,save,load,dateKey} from '../state.mjs';
const monday='2026-12-21';
test('rating curve and overall',()=>{assert.equal(rating(0),50);assert.ok(rating(150)>80);assert.ok(rating(1000)<99);assert.equal(overall({}),50)});
test('daily threshold',()=>{assert.equal(dayWon(7,10),true);assert.equal(dayWon(6,10),false);assert.equal(dayWon(0,0),false)});
test('weekly threshold and rest cap',()=>{const days=Array.from({length:7},(_,i)=>({date:String(i),won:i<4,closed:true}));assert.deepEqual(weekResult(days),{wins:4,rest:['4','5'],won:true})});
test('mastery requires time, applicability and consistency',()=>{const h=Array.from({length:21},(_,i)=>({applicable:i<12,done:i<11}));assert.equal(mastery(h),true);assert.equal(mastery(h.slice(0,20)),false);h[10].done=false;assert.equal(mastery(h),false)});
test('stage boundaries',()=>{assert.deepEqual([0,6,7,13,14,27,28].map(d=>stage(d)),[1,1,2,2,3,3,4])});
test('weather boundaries',()=>{assert.equal(jacketRequired({lowF:50,rainChance:49}),false);assert.equal(jacketRequired({lowF:49,rainChance:0}),true);assert.equal(jacketRequired({lowF:60,rainChance:50}),true);assert.equal(jacketRequired({snow:true}),true)});
test('XP is not farmable by toggling',()=>{let s=fresh();for(let i=0;i<9;i++)s=toggle(s,monday,'wake');assert.equal(s.xp.PAC,5);assert.equal(progress(s,monday).done,1);assert.equal(progress(s,'2026-12-22').done,0)});
test('school holiday and weekend exclusions',()=>{const s=fresh();s.schoolDays[monday]=false;assert.equal(applicable(s,monday).length,6);assert.equal(applicable(s,'2026-12-20').length,6);assert.equal(toggle(s,monday,'bag'),s)});
test('persistence round trip',()=>{const m=new Map();const storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};const s=toggle(fresh(),monday,'wake');save(s,storage);assert.deepEqual(load(storage),s)});
test('mastered drill earns no XP',()=>{const s=fresh();s.mastered.wake=true;assert.equal(toggle(s,monday,'wake').xp.PAC,0);assert.equal(drillXP({focus:true}),10)});
test('local date formatting',()=>assert.equal(dateKey(new Date(2026,0,2,12)),'2026-01-02'));

