import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../integrations/Weekly.gs',import.meta.url),'utf8');
function mockScript(){
 const rows=[];let locked=false;
 const sheet={getLastRow:()=>rows.length,appendRow:r=>rows.push([...r]),getRange:(row,col,n,k)=>({
  getDisplayValues:()=>rows.slice(row-1,row-1+n).map(r=>r.slice(col-1,col-1+k).map(x=>String(x).replace(/^'/,''))),
  setValues:v=>{rows[row-1]=[...v[0]]}
 })};
 const context=vm.createContext({
  LockService:{getScriptLock:()=>({waitLock:()=>{locked=true},hasLock:()=>locked,releaseLock:()=>{locked=false}})},
  PropertiesService:{getScriptProperties:()=>({getProperty:key=>key==='SUMMARY_TOKEN'?'test-token-not-a-live-secret':'test-sheet-id'})},
  SpreadsheetApp:{openById:()=>({getSheetByName:name=>name==='Weekly'?sheet:null,insertSheet:()=>sheet})},
  ContentService:{MimeType:{JSON:'JSON'},createTextOutput:body=>({body,setMimeType(){return this}})}
 });
 vm.runInContext(source,context);
 return {rows,send:payload=>JSON.parse(context.doPost({postData:{contents:JSON.stringify(payload)}}).body).status,isLocked:()=>locked};
}
const week=(week,wins)=>({week,wins,daysRecorded:5,drillsCompleted:10,drillsApplicable:20,restDays:1,matchWon:wins>=4});
const payload={academySummary:1,sentOn:'2026-12-21',token:'test-token-not-a-live-secret',weeks:[week('2026-12-14',4),week('2026-12-21',0)]};
test('Apps Script upserts weekly rows and prefixes week keys as text',()=>{
 const script=mockScript();assert.equal(script.send(payload),'ok');
 assert.equal(script.rows.length,3);assert.equal(script.rows[1][0],"'2026-12-14");assert.equal(script.rows[1][1],4);
 assert.equal(script.send({...payload,weeks:[week('2026-12-14',5),week('2026-12-21',1)]}),'ok');
 assert.equal(script.rows.length,3);assert.equal(script.rows[1][1],5);assert.equal(script.rows[2][1],1);assert.equal(script.isLocked(),false);
});
test('Apps Script rejects unauthenticated or malformed submissions without sheet writes',()=>{
 const script=mockScript();assert.equal(script.send({...payload,token:'incorrect'}),'unauthorized');
 assert.equal(script.send({...payload,weeks:[week('=BAD',4),week('2026-12-21',0)]}),'invalid');
 assert.equal(script.rows.length,0);
});
