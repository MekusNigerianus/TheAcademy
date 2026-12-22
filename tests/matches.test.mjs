import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,advanceDay,toggle,applicable} from '../state.mjs';
import {shiftDate} from '../progression.mjs';
import {reconcileMatches,matchWins,mondayOf} from '../matches.mjs';
function player(start){return {...fresh(),started:start}}
function win(s,date){s=advanceDay(s,date);for(const r of applicable(s,date))s=toggle(s,date,r.id);return s}
test('weekly matches wait until Monday and persist exactly once',()=>{
 let s=player('2026-12-07');
 for(let i=0;i<4;i++)s=win(s,shiftDate(s.started,i));
 s=advanceDay(s,'2026-12-13');assert.equal(matchWins(s),0);
 s=advanceDay(s,'2026-12-14');assert.equal(matchWins(s),1);
 const match=s.matches['2026-12-07'];assert.deepEqual(match,{monday:'2026-12-07',wins:4,won:true,rest:['2026-12-11','2026-12-12'],previousWins:null});
 assert.equal(reconcileMatches(s,'2026-12-14'),s);
 assert.deepEqual(advanceDay(s,'2026-12-15').matches['2026-12-07'],match);
});
test('partial enrollment week assigns rest only after enrollment',()=>{
 let s=player('2026-12-10');s=win(s,'2026-12-10');
 s=advanceDay(s,'2026-12-14');
 assert.deepEqual(s.matches['2026-12-07'].rest,['2026-12-11','2026-12-12']);
 assert.equal(s.matches['2026-12-07'].wins,1);
});
test('closed match history compares only with prior week and survives season start',()=>{
 let s=player('2026-12-07');
 for(let i=0;i<4;i++)s=win(s,shiftDate(s.started,i));
 s=advanceDay(s,'2026-12-14');s.seasonStarted='2026-12-16';
 for(let i=0;i<5;i++)s=win(s,shiftDate('2026-12-14',i));
 s=advanceDay(s,'2026-12-21');
 assert.equal(matchWins(s),2);assert.equal(s.matches['2026-12-14'].previousWins,4);
 assert.equal(s.matches['2026-12-14'].wins,5);
 assert.equal(mondayOf('2027-01-01'),'2026-12-28');
});
