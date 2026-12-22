import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,advanceDay,toggle} from '../state.mjs';
import {summaryPayload,sendWeeklySummary,validSummaryEndpoint} from '../summary.mjs';
const date='2026-12-21';
const endpoint='https://script.google.com/macros/s/fictional-test-only/exec';
const token='fixture-token-not-a-real-secret';
test('summary contains previous and current week aggregates only',()=>{
 let s=advanceDay({...fresh(),started:'2026-12-14'},'2026-12-14');s=toggle(s,'2026-12-14','wake');s=advanceDay(s,date);
 const payload=summaryPayload(s,date);
 assert.deepEqual(Object.keys(payload),['academySummary','sentOn','weeks']);
 assert.deepEqual(payload.weeks.map(w=>w.week),['2026-12-14','2026-12-21']);
 assert.deepEqual(Object.keys(payload.weeks[0]),['week','wins','daysRecorded','drillsCompleted','drillsApplicable','restDays','matchWon']);
 assert.equal(payload.weeks[0].drillsCompleted,1);assert.equal(payload.weeks[1].matchWon,null);
 assert.ok(!JSON.stringify(payload).includes('Get up'));
});
test('summary is opt-in, no-cors and persists attempt before posting',async()=>{
 let s=fresh(),calls=0,persisted;
 const fetcher=async(url,opts)=>{calls++;assert.equal(url,endpoint);assert.equal(opts.mode,'no-cors');assert.equal(opts.credentials,'omit');assert.equal(opts.method,'POST');assert.equal(persisted.lastSummaryAttemptOn,date);const body=JSON.parse(opts.body);assert.equal(body.token,token);assert.equal(body.weeks.length,2);return {type:'opaque'}};
 assert.equal((await sendWeeklySummary(s,date,{fetcher,persist:()=>{}})).status,'not-configured');
 s.summary={enabled:true,endpoint,token};
 const result=await sendWeeklySummary(s,date,{fetcher,persist:n=>{persisted=n}});
 assert.equal(result.status,'submitted-unconfirmed');assert.equal(calls,1);
 assert.equal((await sendWeeklySummary(result.state,date,{fetcher,persist:()=>{}})).status,'already-attempted');assert.equal(calls,1);
});
test('network failure is not retried repeatedly; arbitrary endpoints are rejected',async()=>{
 const s={...fresh(),summary:{enabled:true,endpoint,token}};
 const result=await sendWeeklySummary(s,date,{fetcher:async()=>{throw Error('offline')},persist:()=>{}});
 assert.equal(result.status,'network-unavailable');assert.equal(result.state.lastSummaryAttemptOn,date);
 assert.equal(validSummaryEndpoint('https://not-google.example/macros/s/test/exec'),false);
 assert.equal(validSummaryEndpoint(endpoint+'?token=secret'),false);
});
