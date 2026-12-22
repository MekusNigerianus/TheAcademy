import test from 'node:test';
import assert from 'node:assert/strict';
import {initializeProfile,verifyPin,changePin,exportBackup,restoreBackup,validateBackup} from '../parent.mjs';
import {advanceDay,toggle} from '../state.mjs';
const date='2026-12-21';
test('first run accepts private setup and rejects wrong four-digit PIN',async()=>{
 const s=await initializeProfile({name:'Player',pin:'1234',date,setup:{academySetup:1,routines:[{id:'sample',label:'Read',group:'Evening',stat:'IQ'}]}});
 assert.equal(s.routines.length,1);assert.equal(s.parentPin.hash.length,64);
 assert.ok(!JSON.stringify(s).includes('"1234"'));
 assert.equal(await verifyPin(s,'4321'),false);assert.equal(await verifyPin(s,'1234'),true);
 await assert.rejects(initializeProfile({name:'Player',pin:'123',date}),/four-digit/);
 const changed=await changePin(s,'1234','5678');
 assert.equal(await verifyPin(changed,'1234'),false);assert.equal(await verifyPin(changed,'5678'),true);
});
test('backup round trip retains progress but preserves current verified PIN',async()=>{
 let s=await initializeProfile({name:'Player',pin:'1234',date});s=toggle(advanceDay(s,date),date,'wake');
 const backup=exportBackup(s);let current=await initializeProfile({name:'Player',pin:'5678',date});
 await assert.rejects(restoreBackup(current,backup,'1234'),/Incorrect PIN/);
 const restored=await restoreBackup(current,backup,'5678');assert.equal(restored.xp.PAC,5);assert.equal(await verifyPin(restored,'5678'),true);
 assert.throws(()=>validateBackup(JSON.stringify({academyBackup:1,state:{...s,xp:{PAC:-5}}})));
});
