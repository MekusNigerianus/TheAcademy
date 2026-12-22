import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,advanceDay,applicable,toggle} from '../state.mjs';
import {parseSetup,applySetup} from '../setup.mjs';
import {eventsOn,isSchoolDay,earlyDismissal} from '../calendar.mjs';
const setup={academySetup:1,routines:[{id:'sample',label:'Check bag',group:'Morning',stat:'DEF',schoolOnly:true},{id:'read',label:'Read',group:'Evening',stat:'IQ'}],events:[{id:'club',label:'Practice',days:[1,3],time:'16:30'},{id:'lesson',label:'School lesson',days:[1],time:'08:30',schoolOnly:true}],school:{firstDay:'2026-09-01',lastDay:'2027-06-20',daysOff:['2026-12-21'],earlyDismissals:{'2026-12-22':'12:30'}},weather:{town:'Example Town',latitude:10,longitude:20},season:{name:'Winter training',endDate:'2027-03-01',stageOverride:2}};
test('family setup imports generic routines, recurring schedule, school calendar and weather',()=>{
 const s=applySetup(fresh(),JSON.stringify(setup),'2026-12-21');
 assert.equal(s.routines.length,2);assert.deepEqual(applicable(s,'2026-12-21').map(x=>x.id),['read']);
 assert.deepEqual(eventsOn(s,'2026-12-21').map(e=>e.id),['club']);
 assert.equal(earlyDismissal(s,'2026-12-22'),'12:30');assert.equal(isSchoolDay(s,'2027-07-01'),false);
 assert.equal(s.weather.town,'Example Town');assert.equal(s.stageOverride,2);
});
test('on normal school days school-only events and drills apply',()=>{
 const s=applySetup(fresh(),setup,'2026-12-14');
 assert.equal(isSchoolDay(s,'2026-12-14'),true);
 assert.deepEqual(eventsOn(s,'2026-12-14').map(e=>e.id),['lesson','club']);
 assert.equal(applicable(s,'2026-12-14').length,2);
});
test('setup cannot inject progress, PIN, names, or extra arbitrary properties',()=>{
 const s=fresh();s.pin='test-only';
 const next=applySetup(s,{academySetup:1,xp:{PAC:99999},pin:'different',name:'Unexpected',days:{},routines:[{...setup.routines[0],unknown:'ignored'}]},'2026-12-22');
 assert.deepEqual(next.xp,s.xp);assert.equal(next.pin,s.pin);assert.equal(next.name,s.name);assert.ok(!('unknown' in next.routines[0]));
});
test('invalid setup is rejected atomically',()=>{
 const s=fresh(),original=structuredClone(s);
 assert.throws(()=>applySetup(s,{...setup,routines:[{...setup.routines[0],id:'__proto__'}]},'2026-12-22'));
 assert.throws(()=>parseSetup({...setup,events:[{id:'bad',label:'Bad',days:[8],time:'25:00'}]}));
 assert.throws(()=>parseSetup({...setup,school:{daysOff:['2026-02-30']}}));
 assert.deepEqual(s,original);
});
test('setup refreshes untouched today but preserves awarded history',()=>{
 const date='2026-12-22';let s=advanceDay(fresh(),date);
 let next=applySetup(s,setup,date);
 assert.equal(applicable(next,date).length,2);
 s=toggle(s,date,'wake');next=applySetup(s,setup,date);
 assert.ok(applicable(next,date).some(r=>r.id==='wake'));assert.equal(next.xp.PAC,5);
});
