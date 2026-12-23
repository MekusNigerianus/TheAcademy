import {fresh} from './state.mjs';
import {STATS} from './engine.mjs';
import {applySetup} from './setup.mjs';
import {validDate,normalizeDays} from './calendar.mjs';
import {validatePersonalTasks} from './task-planning.mjs';
import {validateVerification,validateIntegrityDay,required} from './integrity.mjs';

const ITERATIONS=150000,hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const unhex=value=>Uint8Array.from(value.match(/../g),x=>parseInt(x,16));
const pinFormat=pin=>typeof pin==='string'&&/^\d{4}$/.test(pin);
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
function validPinRecord(value){return record(value)&&typeof value.salt==='string'&&/^[0-9a-f]{32}$/.test(value.salt)&&typeof value.hash==='string'&&/^[0-9a-f]{64}$/.test(value.hash)&&value.iterations===ITERATIONS}
async function pinDigest(pin,salt,iterations){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
 return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations},key,256));
}
async function pinRecord(pin){
 if(!pinFormat(pin))throw Error('Choose a four-digit PIN.');
 const salt=crypto.getRandomValues(new Uint8Array(16));
 return {salt:hex(salt),hash:hex(await pinDigest(pin,salt,ITERATIONS)),iterations:ITERATIONS};
}
// This is a casual local parent gate, not device-level security or encryption.
export async function verifyPin(s,pin){
 if(!pinFormat(pin)||!validPinRecord(s.parentPin))return false;
 const calculated=await pinDigest(pin,unhex(s.parentPin.salt),s.parentPin.iterations),stored=unhex(s.parentPin.hash);
 let difference=0;for(let i=0;i<stored.length;i++)difference|=stored[i]^calculated[i];
 return difference===0;
}
export async function initializeProfile({name,pin,setup,date}){
 if(typeof name!=='string'||!name.trim()||name.length>80||!validDate(date))throw Error('Enter a name and valid start date.');
 let s={...fresh(),name:name.trim(),started:date,parentPin:await pinRecord(pin)};
 if(setup!==undefined&&setup!==null)s=applySetup(s,setup,date);
 return s;
}
export async function changePin(s,oldPin,newPin){
 if(!await verifyPin(s,oldPin))throw Error('Incorrect PIN.');
 return {...s,parentPin:await pinRecord(newPin)};
}
export function exportBackup(s){return JSON.stringify({academyBackup:1,state:s},null,2)}
function validDrill(r){return record(r)&&typeof r.id==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(r.id)&&!['__proto__','prototype','constructor'].includes(r.id)&&typeof r.label==='string'&&r.label.length<=160&&['Morning','After school','Evening'].includes(r.group)&&STATS.includes(r.stat)&&validRepeatDays(r.days)&&validateVerification(r)}
function validRepeatDays(days){try{normalizeDays(days);return days!==null}catch{return false}}
export function validateBackup(input){
 if(typeof input!=='string'||input.length>6_000_000)throw Error('Backup file is invalid or too large.');
 const data=JSON.parse(input),s=data?.state;
 if(data?.academyBackup!==1||!record(s)||s.version!==1||typeof s.name!=='string'||s.name.length>80||!validDate(s.started)||!Array.isArray(s.routines)||s.routines.length>100||!s.routines.every(validDrill)||!record(s.xp)||!STATS.every(stat=>Number.isFinite(s.xp[stat])&&s.xp[stat]>=0)||!record(s.days)||!record(s.mastered)||!record(s.schoolDays))throw Error('Invalid Academy backup.');
 for(const [date,day] of Object.entries(s.days)){
  if(!validDate(date)||!record(day)||!record(day.done)||!record(day.awarded)||day.drills!==undefined&&(!Array.isArray(day.drills)||!day.drills.every(validDrill))||day.schedule!==undefined&&(!Array.isArray(day.schedule)||!day.schedule.every(validDrill)))throw Error('Invalid day history in backup.');
  validateIntegrityDay(day);
 }
 if(s.integrityDate!==undefined&&!validDate(s.integrityDate))throw Error('Invalid training date in backup.');
 if(s.routines.filter(required).length>2)throw Error('Too many required coach checks.');
 if(s.routinesEffectiveFrom!==undefined&&!validDate(s.routinesEffectiveFrom))throw Error('Invalid effective routine date in backup.');
 validatePersonalTasks(s.personalTasks);
 if(s.parentPin!==undefined&&!validPinRecord(s.parentPin))throw Error('Invalid parent PIN record.');
 return structuredClone(s);
}
export async function restoreBackup(current,input,pin){
 if(!await verifyPin(current,pin))throw Error('Incorrect PIN.');
 const restored=validateBackup(input);
 // Keep the verified current parent PIN so restore cannot silently change it.
 restored.parentPin=structuredClone(current.parentPin);
 return restored;
}
