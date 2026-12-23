import {calendarExport} from './calendar-export.mjs';
import {STATS} from './engine.mjs';
import {applySetup} from './setup.mjs';
import {changePin,exportBackup,restoreBackup} from './parent.mjs';
import {fresh,integrityAction} from './state.mjs';
import {integritySettings,integrityMethodFields,settingsFromForm,coachCheckins,coachWeekly} from './integrity-coach.mjs';
import {verification,methodLabel,datePaused} from './integrity.mjs';
import {searchTowns} from './weather.mjs';
import {validSummaryEndpoint,sendWeeklySummary} from './summary.mjs';
import {esc,arrow,groups,timeLabel,field,textInput,selectInput,check,saveFile} from './ui.mjs';
import {readCalendarFeed} from './school-feed.mjs';
import {normalizeDays} from './calendar.mjs';
const tabs=['Routines','Training integrity','Schedule','School calendar','Rewards','Season','Sounds','Weather location','Link','Data'];
const id=()=>crypto.randomUUID();
const submit=(label='Save')=>'<button type="submit" class="primary">'+label+'</button>';
const form=(name,body)=>'<form data-parent-form="'+name+'">'+body+'</form>';
const heading=t=>'<h3>'+esc(t)+'</h3>';
const dataInput=(name,value='',attrs='')=>textInput(name,value,attrs);
const row=(text,buttons)=>'<div class="admin-row"><div>'+text+'</div><div class="control-row">'+buttons+'</div></div>';
const boundAction=(action,index,label)=>arrow(label,'data-action="'+action+'" data-index="'+index+'"');
const weekdays=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const dayPicker=(selected=[])=>'<div class="days-grid" role="group" aria-label="Choose days">'+[1,2,3,4,5,6,0].map(i=>'<label><input type="checkbox" name="days" value="'+i+'" '+(selected.includes(i)?'checked':'')+'>'+weekdays[i]+'</label>').join('')+'</div>';
const lines=v=>String(v??'').split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
export function openParent({modal,getState,commit,render,close,refreshExternal,showStatus,date}){
 let tab='Routines',editIndex=null,resetArmed=false,townResults=[],feedResult=null,session=true,integrityIndex=0,integrityTab='settings',shownDate=date();
 const s=()=>getState();const config=obj=>commit(applySetup(s(),{academySetup:1,...obj},date()));
 function report(message){const node=modal.querySelector('.admin-message');if(node)node.textContent=message}
 function refresh(message){if(!session||!modal.open)return;renderParent();report(message??'Saved on this device.');render()}
 function exit(){session=false;modal.classList.remove('integrity-coach-dialog');close();render();refreshExternal()}
 function routineForm(index){const r=s().routines[index]??{id:'',label:'',group:'Morning',stat:'PAC'};
  const repeat=r.days?'custom':r.schoolOnly?'school':'daily';
  return '<div class="coach-form">'+form('routine',heading(index===null?'Add drill':'Edit drill')+field('Drill name',dataInput('label',r.label,'required maxlength="160"'))+'<div class="coach-fields">'+field('Time of day',selectInput('group',groups,r.group))+field('Stat',selectInput('stat',STATS,r.stat))+field('Time (optional)',dataInput('time',r.time,'type="time"'))+field('Repeats',selectInput('repeat',[['daily','Every day'],['school','School days'],['custom','Specific days']],repeat))+'</div><div data-custom-days '+(repeat==='custom'?'':'hidden')+'><p class="field">Choose days</p>'+dayPicker(r.days??[])+check('skip','Skip school holidays',r.schoolOnly)+'</div>'+submit(index===null?'Add drill':'Save drill')+(index!==null?arrow('Add another drill','data-action="add-routine"'):'') )+'</div>';
 }
 function eventForm(index){const r=s().events?.[index]??{label:'',time:'16:00',days:[],schoolOnly:false};
  return '<div class="coach-form">'+form('event',heading(index===null?'Add recurring activity':'Edit activity')+field('Activity',dataInput('label',r.label,'required maxlength="160"'))+field('Time',dataInput('time',r.time,'type="time" required'))+'<p class="field">Choose days</p>'+dayPicker(r.days)+check('schoolOnly','Skip school holidays',r.schoolOnly)+submit(index===null?'Add activity':'Save activity'))+'</div>';
 }
 function content(){const state=s(),school=state.school??{},season=state.season??{},summary=state.summary??{};
 switch(tab){
  case 'Routines': return '<p>Scored drills apply on selected days. Changes apply today if training has not started, otherwise tomorrow. Previous scores stay intact.</p>'+state.routines.map((r,i)=>row('<strong>'+esc(r.label)+'</strong><small>'+esc(r.group)+' · '+esc(r.stat)+(r.days?' · '+r.days.map(d=>weekdays[d]).join(', '):'')+(r.schoolOnly?' · School days only':'')+(state.mastered[r.id]?' · Mastered':'')+'</small>',boundAction('edit',i,'Edit')+boundAction('up',i,'↑')+boundAction('down',i,'↓')+boundAction('remove',i,'Remove'))).join('')+routineForm(editIndex);
  case 'Training integrity':return '<div class="integrity-coach-tabs">'+[['settings','Routine settings'],['checkins','Coach check-ins'],['weekly','Weekly review']].map(([k,t])=>arrow(t,'data-action="integrity-tab" data-view="'+k+'" aria-pressed="'+(integrityTab===k)+'"')).join('')+'</div>'+(integrityTab==='settings'?integritySettings(state,Math.min(integrityIndex,state.routines.length-1)):integrityTab==='checkins'?coachCheckins(state,date()):coachWeekly(state,date()));
  case 'Schedule':return '<p>Calendar activities are reminders only. They do not affect XP or the daily score.</p>'+(state.events??[]).map((r,i)=>row('<strong>'+esc(r.label)+'</strong><small>'+timeLabel(r.time)+' · '+r.days.map(d=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d]).join(', ')+'</small>',boundAction('edit',i,'Edit')+boundAction('remove',i,'Remove'))).join('')+eventForm(editIndex)+arrow('Export next 90 days to calendar','data-action="calendar-export"')+'<p class="muted">Private .ics file for importing into Google Calendar. Uses the current activity schedule and school dates, with a 10-minute reminder. Import once to avoid duplicates.</p>';
  case 'School calendar':return form('school',field('First day',dataInput('firstDay',school.firstDay,'type="date"'))+field('Last day',dataInput('lastDay',school.lastDay,'type="date"'))+field('Days off (one YYYY-MM-DD per line)','<textarea name="daysOff" rows="4">'+esc((school.daysOff??[]).join('\n'))+'</textarea>')+field('Early dismissals (one date and time per line)','<textarea name="earlyDismissals" rows="3" placeholder="YYYY-MM-DD HH:MM">'+esc(Object.entries(school.earlyDismissals??{}).map(([d,t])=>d+' '+t).join('\n'))+'</textarea>')+field('Optional public HTTPS iCalendar feed',dataInput('feedUrl',school.feedUrl,'type="url" placeholder="https://…"'))+submit())+'<p class="muted">Calendar feeds must allow browser access (CORS). Review suggested days off before importing; dates not identified as holidays are ignored.</p>'+arrow('Review feed','data-action="feed"')+(feedResult?'<section class="panel"><h3>Suggested days off</h3>'+feedResult.dates.map(d=>'<label class="gear-toggle"><input type="checkbox" data-feed-date="'+d+'" checked>'+d+'</label>').join('')+(feedResult.dates.length?arrow('Apply selected dates','data-action="apply-feed" class="primary"'):'<p>No matching all-day school closures found.</p>')+'<p>'+esc(feedResult.note)+'</p></section>':'');
  case 'Rewards':return '<p>Drills earn 5 XP, or 10 for next week’s chosen focus. Mastered drills stop earning XP after a one-time 25 XP bonus. Cosmetics unlock at fixed match wins. No random rewards.</p><p>Lifetime match wins: '+Object.values(state.matches??{}).filter(m=>m.won).length+'</p><h3>Mastered drills</h3>'+(state.routines.filter(r=>state.mastered[r.id]).map(r=>'<p>'+esc(r.label)+' · Mastered</p>').join('')||'<p>None yet. Give habits time.</p>')+form('homework',field('Homework drill to auto-complete',selectInput('homeworkDrillId',[['','Default homework drill'],...state.routines.map(r=>[r.id,r.label])],state.homeworkDrillId??''))+submit());
  case 'Season':return form('season',field('Season name',dataInput('name',season.name??'Training camp','required maxlength="80"'))+field('End date',dataInput('endDate',season.endDate??'','type="date"'))+field('Stage override',selectInput('stageOverride',[[0,'Normal progression'],[1,'Stage 1 minimum'],[2,'Stage 2 minimum'],[3,'Stage 3 minimum'],[4,'Stage 4 minimum']],state.stageOverride??0))+'<p class="muted">An override unlocks tools early. It never removes already available tools.</p>'+submit())+'<p>Progress and unlocked cosmetics carry over between seasons.</p>';
  case 'Sounds':return form('sounds',check('sounds','Play one quiet sound when the focus timer ends',state.sounds===true)+submit())+'<p>No background music, repeat alerts or notification spam.</p>';
  case 'Weather location':return '<p>Current location: '+esc(state.weather?.town??'Not set')+'</p>'+form('town',field('Town or city',dataInput('query','','required minlength="2" maxlength="120"'))+submit('Search'))+townResults.map((r,i)=>row(esc(r.town),boundAction('town',i,'Choose'))).join('')+arrow('Use device location','data-action="location"')+' '+arrow('Turn off weather','data-action="weather-off"')+'<p class="muted">Only location coordinates go to Open-Meteo when enabled. No location tracking or history.</p>';
  case 'Link':return form('summary',check('enabled','Enable optional weekly highlights',summary.enabled)+field('Apps Script web app URL',dataInput('endpoint',summary.endpoint,'type="url" placeholder="https://script.google.com/macros/s/…/exec"'))+field('Private summary token',dataInput('token',summary.token,'type="password" autocomplete="off"'))+submit())+arrow('Send now','data-action="send"')+'<p class="muted">Sends aggregate counts only, at most once a day. The browser cannot confirm Sheet delivery; check the Sheet.</p>';
  case 'Data':return '<p>Private data is stored on this device. Keep backups somewhere private.</p>'+arrow('Export backup','data-action="export"')+form('import',field('Restore backup or import family setup file','<input type="file" name="file" accept=".json,application/json" required>')+field('Current parent PIN',dataInput('pin','','type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required'))+submit('Import file'))+form('pin',field('Current PIN',dataInput('oldPin','','type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required'))+field('New PIN',dataInput('newPin','','type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required'))+submit('Change PIN'))+'<h3>Reset</h3><p>Deletes local progress and setup. Export a backup first.</p>'+arrow(resetArmed?'Confirm reset (second tap)':'Reset Academy','data-action="reset" class="danger"');
 }
 }
 function renderParent(){shownDate=date();modal.classList.toggle('integrity-coach-dialog',tab==='Training integrity');modal.innerHTML='<div class="section-title"><h2>Coach settings</h2>'+arrow('Done','data-action="exit"')+'</div><div class="parent-tabs">'+tabs.map(t=>arrow(esc(t),'data-parent-tab="'+esc(t)+'" aria-pressed="'+(t===tab)+'"')).join('')+'</div><p role="status" class="admin-message"></p><div class="parent-content">'+content()+'</div>';if(!modal.open)modal.showModal()}
 modal.addEventListener('close',()=>{session=false;modal.classList.remove('integrity-coach-dialog')},{once:true});
 // One delegated listener replaces previous parent session handlers.
 modal.onclick=async e=>{
  if(!session)return;const b=e.target.closest('button');if(!b||b.disabled)return;const t=b.dataset.parentTab,a=b.dataset.action,i=Number(b.dataset.index);
  if(t){tab=t;editIndex=null;resetArmed=false;townResults=[];feedResult=null;renderParent();return}if(!a)return;
  try{
   if(a==='exit'){exit();return}
   if(a==='integrity-tab'){integrityTab=b.dataset.view;renderParent();return}
   if(a==='integrity-select'){integrityIndex=i;renderParent();return}
   if(['integrity-confirm','integrity-not-yet','integrity-review'].includes(a)){if(shownDate!==date()||datePaused(s(),date())){refresh('Check the device date.');return}commit(integrityAction(s(),date(),b.dataset.id,a.slice(10)));refresh();return}
   if(a==='add-routine'){editIndex=null;renderParent();return}
   if(['edit','up','down','remove'].includes(a)){
    const key=tab==='Routines'?'routines':'events',items=[...(s()[key]??[])];if(!items[i])return;
    if(a==='edit'){editIndex=i;renderParent();modal.querySelector('.coach-form')?.scrollIntoView({block:'start'});return}
    if(a==='remove')items.splice(i,1);
    if(a==='up'&&i>0)[items[i],items[i-1]]=[items[i-1],items[i]];
    if(a==='down'&&i<items.length-1)[items[i],items[i+1]]=[items[i+1],items[i]];
    config({[key]:items});editIndex=null;refresh();return;
   }
   if(a==='calendar-export'){saveFile('academy-schedule.ics',calendarExport(s(),date()),'text/calendar');report('Calendar export prepared. Import it into your chosen private calendar.');return}
   if(a==='export'){saveFile('academy-backup.json',exportBackup(s()));report('Backup prepared. Keep it private.');return}
   if(a==='reset'){if(!resetArmed){resetArmed=true;renderParent();return}commit(fresh());session=false;close();render();return}
   if(a==='weather-off'){commit({...s(),weather:{}});refresh('Weather disabled.');return}
   if(a==='town'){const r=townResults[i];if(!r)return;commit({...s(),weather:r});townResults=[];refresh('Weather location saved.');refreshExternal();return}
   if(a==='location'){if(!navigator.geolocation)throw Error('Device location unavailable. Search for a town instead.');b.disabled=true;navigator.geolocation.getCurrentPosition(p=>{if(!session)return;try{commit({...s(),weather:{town:'Device location',latitude:p.coords.latitude,longitude:p.coords.longitude}});refresh();refreshExternal()}catch(err){report(err.message)}},()=>{if(session){b.disabled=false;report('Location was not available. Search for a town instead.')}},{timeout:10000});return}
   if(a==='send'){if(shownDate!==date()){refresh('The training day changed. Review and send again.');return}const result=await sendWeeklySummary(s(),date(),{persist:commit});report({'not-configured':'Enable and configure the summary first.','already-attempted':'Already attempted today.','submitted-unconfirmed':'Submitted. Check the Sheet to confirm.','network-unavailable':'Network unavailable; next attempt tomorrow.','date-paused':'Correct the device date before sending.'}[result.status]);return}
   if(a==='feed'){const url=s().school?.feedUrl;if(!url)throw Error('Save a calendar feed URL first.');b.disabled=true;feedResult=await readCalendarFeed(url,date());if(session)renderParent();return}
   if(a==='apply-feed'){const dates=[...modal.querySelectorAll('[data-feed-date]:checked')].map(n=>n.dataset.feedDate);config({school:{daysOff:[...new Set([...(s().school?.daysOff??[]),...dates])]}});feedResult=null;refresh('Selected dates imported.');return}
  }catch(err){report(err.message);b.disabled=false}
 };
 modal.onchange=e=>{if(session&&e.target.name==='method'&&tab==='Training integrity'){modal.querySelector('[data-integrity-method]').innerHTML=integrityMethodFields(e.target.value,verification(s().routines[Math.min(integrityIndex,s().routines.length-1)]));return}if(session&&e.target.name==='window'&&tab==='Training integrity'){modal.querySelector('[data-integrity-window]').hidden=!e.target.checked;return}if(session&&e.target.name==='repeat'){const section=modal.querySelector('[data-custom-days]');if(section)section.hidden=e.target.value!=='custom'}};
 modal.onsubmit=async e=>{
  if(!session||!e.target.dataset.parentForm)return;e.preventDefault();const f=e.target,fd=new FormData(f),action=f.dataset.parentForm,btn=f.querySelector('[type=submit]'),v=k=>String(fd.get(k)??'');btn.disabled=true;
  try{
   if(action==='integrity'){if(shownDate!==date())throw Error('The training day changed. Reopen coach settings.');const items=[...s().routines],i=Math.min(integrityIndex,items.length-1);if(i<0)throw Error('Choose a drill first.');items[i]={...items[i],verification:settingsFromForm(fd)};config({routines:items})}
   if(action==='routine'){const items=[...s().routines],r={...(editIndex!==null&&items[editIndex].verification?{verification:items[editIndex].verification}:{}),id:editIndex===null?id():items[editIndex].id,label:v('label'),group:v('group'),stat:v('stat'),time:v('time'),schoolOnly:v('repeat')==='school'||v('repeat')==='custom'&&fd.has('skip'),...(v('repeat')==='custom'?{days:normalizeDays(fd.getAll('days').map(Number))}:{})};if(editIndex===null)items.push(r);else items[editIndex]=r;config({routines:items});editIndex=null}
   if(action==='event'){const items=[...(s().events??[])],r={id:editIndex===null?id():items[editIndex].id,label:v('label'),time:v('time'),days:fd.getAll('days').map(Number),schoolOnly:fd.has('schoolOnly')};if(editIndex===null)items.push(r);else items[editIndex]=r;config({events:items});editIndex=null}
   if(action==='school'){const earlyDismissals={};for(const line of lines(v('earlyDismissals'))){const [d,t,...rest]=line.split(/\s+/);if(!d||!t||rest.length)throw Error('Early dismissal format: YYYY-MM-DD HH:MM');earlyDismissals[d]=t}config({school:{firstDay:v('firstDay')||null,lastDay:v('lastDay')||null,daysOff:lines(v('daysOff')),earlyDismissals,feedUrl:v('feedUrl')}})}
   if(action==='season'){config({season:{name:v('name'),...(v('endDate')?{endDate:v('endDate')}:{}) ,stageOverride:Number(v('stageOverride'))}})}
   if(action==='sounds')commit({...s(),sounds:fd.has('sounds')});
   if(action==='homework')commit({...s(),homeworkDrillId:v('homeworkDrillId')||'homework'});
   if(action==='town'){townResults=await searchTowns(v('query'));if(session){renderParent();report(townResults.length?'Choose your town.':'No towns found. Try a nearby town.')}return}
   if(action==='summary'){const enabled=fd.has('enabled'),endpoint=v('endpoint').trim(),token=v('token');if(enabled&&(!validSummaryEndpoint(endpoint)||token.length<20))throw Error('Use a valid Apps Script /exec URL and a private token of 20 characters or more.');commit({...s(),summary:{enabled,endpoint,token}})}
   if(action==='pin'){const next=await changePin(s(),v('oldPin'),v('newPin'));if(!session)return;commit({...s(),parentPin:next.parentPin})}
   if(action==='import'){const file=fd.get('file');if(!file?.size||file.size>6000000)throw Error('Choose a valid file under 6 MB.');const raw=await file.text(),parsed=JSON.parse(raw);if(parsed.academyBackup===1){const next=await restoreBackup(s(),raw,v('pin'));if(!session)return;commit(next)}else{if(parsed?.academySetup!==1)throw Error('Choose a valid Academy family setup or backup file.');const {verifyPin}=await import('./parent.mjs');if(!await verifyPin(s(),v('pin')))throw Error('Incorrect PIN.');if(!session)return;config(parsed)}}
   refresh();
  }catch(err){report(err.message);btn.disabled=false}
 };
 renderParent();
}
