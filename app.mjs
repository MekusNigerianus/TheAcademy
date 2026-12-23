import {load,save,dateKey,applicable,progress,toggle,advanceDay,KEY,integrityAction} from './state.mjs';
import {rating,STATS} from './engine.mjs';
import {addTask,setTaskStep,chooseNextFocus,TEMPLATES} from './learning.mjs';
import {startTimer,updateTimer,remainingSeconds,finishTimer,extendTimer} from './focus-timer.mjs';
import {activeStage,nextCelebration,dismissCelebration} from './stages.mjs';
import {eventsOn,isSchoolDay,earlyDismissal} from './calendar.mjs';
import {fetchForecast,applyForecast,weatherAdvice} from './weather.mjs';
import {mondayOf,matchWins} from './matches.mjs';
import {chapterWeeks,chapterDrawing} from './chronicles.mjs';
import {renderManga} from './manga.mjs';
import {shiftDate} from './progression.mjs';
import {applySetup} from './setup.mjs';
import {initializeProfile,verifyPin} from './parent.mjs';
import {sendWeeklySummary} from './summary.mjs';
import {HAIR,renderHero} from './review/hero.mjs';
import {DEFAULT_HERO,HAIR_COLORS,SKIN_TONES,EYE_COLORS,KIT_COLORS,SCARVES,ROBES,EYE_STYLES,MOUTHS,GLASSES,FACE_MARKS,POSITIONS,PATTERNS,normalizeHero,renderOptions,cosmeticLocked,lockMessage} from './review/hero-options.mjs';
import {THEMES,environmentURL} from './art/environments.mjs';
import {esc,arrow,groups,timeLabel,formatTime,field,textInput,selectInput,check,validAvatarDrawing} from './ui.mjs';
import {openParent} from './parent-ui.mjs';
import {openDrawing} from './drawing.mjs';
import {visiblePersonalTasks,setPersonalDone,setProjectStep} from './task-planning.mjs';
import {personalTaskPanel,personalProjectCard,personalGoalPanel,openPersonal} from './personal-ui.mjs';
import {drillRow,openIntegrity,currentTime,tickIntegrityTimer} from './integrity-ui.mjs';
import {datePaused,entry,needsWindow,eligibleDrills,verification} from './integrity.mjs';
const root=document.querySelector('#screen'),nav=document.querySelector('#tabs'),modal=document.querySelector('#modal'),status=document.querySelector('#status');
let s;
try{s=load()}catch(error){root.textContent='Saved progress could not be read. Your data has not been overwritten.';throw error}
let date=dateKey(),tab='Today',timerMinutes=15,open=new Set(),groupsOpen=new Set(),lastPeriod='',weatherRequest='',weatherMessage='',statusTimeout;
let avatar,theme,selectedChapter='',archiveOpen=false;
function syncHero(){avatar=normalizeHero(s.hero??DEFAULT_HERO,HAIR,matchWins(s));theme=THEMES.includes(s.theme)?s.theme:THEMES[0]}
function commit(next){if(next!==s){save(next);s=next;syncHero()}return s}
function showStatus(message){clearTimeout(statusTimeout);status.textContent=message;status.hidden=false;statusTimeout=setTimeout(()=>{status.hidden=true},5000)}
function errorMessage(error){showStatus(error?.message||'This change could not be saved.')}
function showDialog(html){modal.innerHTML=html;if(!modal.open)modal.showModal()}
function closeDialog(){if(modal.open)modal.close();modal.replaceChildren()}
function setupScreen(){
 nav.hidden=true;
 root.innerHTML='<section class="panel setup"><h1>Welcome to Academy</h1><p>Build your own training routine. A parent can help set things up once.</p><form id="setup-form">'+field('Your name',textInput('name',s.name==='Player'?'':s.name,'required maxlength="80" autocomplete="given-name"'))+field('Parent PIN (four digits)',textInput('pin','','type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required autocomplete="new-password"'))+field('Private family setup file (optional)','<input name="setup" type="file" accept=".json,application/json">')+'<p class="muted">Your progress stays on this device. A PIN is a local parent gate, not encryption.</p><p role="alert" class="form-error"></p><button class="primary" type="submit">Start training</button></form></section>';
 root.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=e.target,fd=new FormData(f),btn=f.querySelector('button');btn.disabled=true;try{const file=fd.get('setup');if(file?.size>500000)throw Error('Family setup file is too large.');const setup=file?.size?await file.text():undefined;let profile=await initializeProfile({name:fd.get('name'),pin:fd.get('pin'),setup,date:dateKey()});if(localStorage.getItem(KEY)&&Object.keys(s.days).length){const prior=setup?applySetup(s,setup,dateKey()):s;profile={...prior,name:profile.name,parentPin:profile.parentPin};}commit(profile);lastPeriod='';render();refreshExternal()}catch(err){f.querySelector('.form-error').textContent=err.message;btn.disabled=false}};
}
const imageHero=(id,options={})=>renderHero({...renderOptions(avatar),id,...options});
const hero=(id,options={})=>s.useDrawing&&validAvatarDrawing(s.drawing)?'<img class="drawing-avatar" alt="My drawn hero" src="'+s.drawing+'">':imageHero(id,options);
const scene=name=>'<div class="scene"><img src="'+environmentURL(name)+'" alt="" width="1440" height="810" decoding="auto"></div>';
const statCard=()=>'<section class="panel hero-card"><div class="portrait">'+hero('stat-hero')+'</div><div><p class="kicker">'+avatar.position+'</p><div class="rating">'+progress(s,date).ovr+' OVR</div><div class="ratings">'+STATS.map(stat=>'<div class="stat-number">'+Math.round(rating(s.xp[stat]))+' <small>'+stat+'</small></div>').join('')+'</div></div></section>';
function banner(){return '<section class="hero-banner">'+scene(theme)+'<div class="banner-copy"><p class="kicker">'+esc(s.season?.name||'Training camp')+'</p><h1>Ready to train?</h1><p>Small steps. Stronger habits.</p></div><div class="banner-hero">'+hero('banner-hero',{background:false})+'</div></section>'}
function today(){
 const p=progress(s,date),day=s.days[date],pending=applicable(s,date).filter(r=>entry(day,r.id).pending).length,paused=datePaused(s,date),forecast=s.weather?.today?.date===date?s.weather.today:null,advice=weatherAdvice(forecast),icons={cloud:'☁',sun:'☀',cold:'❄',rain:'☂',snow:'❄'},events=eventsOn(s,date),early=earlyDismissal(s,date);
 return banner()+(paused?'<div class="notice">Check the device date. Training progress is saved; scoring is paused until the date is corrected.</div>':'')+(!isSchoolDay(s,date)?'<div class="notice">No school today</div>':early?'<div class="notice">Early dismissal · '+timeLabel(early)+'</div>':'')+'<div class="two-column task-layout"><div class="cards"><section class="panel"><div class="section-title"><h2>Today’s drills</h2><strong>'+p.done+' / '+p.total+'</strong></div><div class="progress-track" role="progressbar" aria-label="Daily training progress" aria-valuemin="0" aria-valuemax="'+Math.max(1,p.total)+'" aria-valuenow="'+p.done+'"><div class="progress-fill" style="width:'+(p.total?p.done/p.total*100:0)+'%"></div></div>'+(p.won?'<p class="complete">Training complete! Enjoy your day.</p>':p.total?'<p class="muted">A win takes 70% of your drills.</p>':'<p>Nothing scheduled. Enjoy your day.</p>')+(pending?'<p class="integrity-pending">'+pending+' waiting for a coach check. Carry on with your day.</p>':'')+'</section>'+groups.map(group=>{const ds=applicable(s,date).filter(d=>d.group===group&&!entry(day,d.id).neutral);return '<details data-group="'+group+'" '+(open.has(group)?'open':'')+'><summary><strong>'+group+'</strong><span>'+ds.filter(d=>s.days[date]?.done[d.id]).length+'/'+ds.length+'</span></summary>'+ds.map(d=>drillRow(s,date,d)).join('')+(ds.length?'':'<p class="muted empty">No drills in this group.</p>')+'</details>'}).join('')+'<section class="panel"><div class="section-title"><h2>Today’s weather</h2><strong>'+(forecast?icons[advice.icon]+' '+Math.round(forecast.lowF)+'°F':'—')+'</strong></div><p>'+esc(forecast?advice.advice:weatherMessage||advice.advice)+'</p></section><section class="panel"><h2>Schedule</h2><div class="schedule">'+(events.length?events.map(e=>'<span class="pill">'+timeLabel(e.time)+' · '+esc(e.label)+'</span>').join(''):'<p class="muted">No activities scheduled.</p>')+'</div></section>'+statCard()+'</div><div class="cards">'+personalTaskPanel(s,date,archiveOpen)+visiblePersonalTasks(s,date,'project').map(t=>personalProjectCard(t,date)).join('')+personalGoalPanel(s,date)+'</div></div>';
}
function timerPanel(){
 const timer=s.timer;
 return '<section class="panel timer"><h2>Focus timer</h2><div class="display" id="timer-label" aria-live="off">'+(timer?.status==='time'?'TIME!':timer?.status==='running'?formatTime(remainingSeconds(timer,Date.now())):timerMinutes+':00')+'</div><div class="control-row">'+[10,15,20].map(n=>arrow(n+' min','data-minutes="'+n+'" aria-pressed="'+(timerMinutes===n)+'" '+(timer?.status==='running'?'disabled':''))).join('')+'</div><div class="control-row">'+(timer?.status==='running'?arrow('Finish','data-timer="finish"'):timer?.status==='time'?arrow('Finish','data-timer="finish"')+(!timer.extended?arrow('5 more minutes','data-timer="extend" class="primary"'):''):arrow('Start focus','data-timer="start" class="primary"'))+'</div><p class="muted">When time is up, choose a break.</p></section>';
}
function homework(){
 const stage=activeStage(s,date);if(stage<2)return '<section class="panel"><h1>Homework helper</h1><p>Unlocks on day 7. For now, focus on your routines.</p></section>';
 const tasks=(s.tasks??[]).filter(t=>!t.completedDate||t.completedDate===date);
 const linked=applicable(s,date).find(r=>r.id===(s.homeworkDrillId??'homework')),homeworkDone=linked&&s.days[date]?.done[linked.id],homeworkPending=linked&&entry(s.days[date],linked.id).pending;
 const taskCards=tasks.map(t=>{const done=t.steps.filter(st=>st.done).length;return '<section class="panel"><div class="section-title"><h2>'+esc(t.title)+'</h2><strong>'+done+'/'+t.steps.length+'</strong></div><div class="progress-track"><div class="progress-fill" style="width:'+done/t.steps.length*100+'%"></div></div>'+t.steps.map(st=>'<label class="drill"><input type="checkbox" data-task="'+esc(t.id)+'" data-step="'+esc(st.id)+'" '+(st.done?'checked':'')+'><span class="label">'+esc(st.label)+(st.date?' <small>'+esc(st.date)+'</small>':'')+'</span></label>').join('')+(done===t.steps.length?'<p class="complete">'+(homeworkDone?'Homework drill complete.':homeworkPending?'Assignment complete. Ready for a coach check.':linked?'Assignment complete. Check your drill in Today.':'Assignment complete.')+'</p>':'')+'</section>'}).join('');
 return '<div class="section-title"><div><h1>Homework helper</h1><p>One step at a time.</p></div>'+arrow('+ Project','data-personal-add="project" class="primary"')+'</div><div class="two-column task-layout"><div class="cards">'+taskCards+'<section class="panel"><h2>New assignment</h2><form id="task-form">'+field('Task name',textInput('title','','required maxlength="160"'))+field('Template',selectInput('template',[['homework','Homework'],['test','Test prep'],['project','Project']],'homework'))+(stage>=4?field('Due date (optional)',textInput('due','','type="date" min="'+date+'"'))+check('plan','Spread steps across days',false):'')+'<button class="primary" type="submit">Add task</button></form></section></div><div class="cards">'+visiblePersonalTasks(s,date,'project').map(t=>personalProjectCard(t,date,true)).join('')+(stage>=3?timerPanel():'<section class="panel"><h2>Focus timer</h2><p>Unlocks on day 14.</p></section>')+'<section class="panel"><h2>Plan ahead</h2><p>'+(stage>=4?'Set a due date when adding a task to spread its steps across the days.':'Unlocks on day 28.')+'</p></section></div></div>';
}
const glyphs={Today:'<path d="M4 10l8-7 8 7v11H4zM9 21v-8h6v8"/>',Homework:'<path d="M4 5h7c1 0 2 1 2 2v14c-1-2-3-2-5-2H4zM13 7c0-1 1-2 2-2h5v14h-3c-2 0-3 1-4 2"/>',Hero:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2c0-4 3-6 8-6s8 2 8 6v2"/>',Match:'<path d="M7 3h10v7c0 4-2 6-5 6s-5-2-5-6zM7 5H3v3c0 3 2 4 4 4M17 5h4v3c0 3-2 4-4 4M12 16v4M8 21h8"/>'};
const titleCase=s=>s[0].toUpperCase()+s.slice(1);
function choice(label,key,values,lockKind=null){
 return '<label class="field">'+label+'<select id="'+key+'" data-avatar="'+key+'">'+values.map(v=>{
  const locked=lockKind&&cosmeticLocked(lockKind,v,matchWins(s));
  return '<option value="'+(v==='Surge'&&locked?'Surge · '+lockMessage(lockKind,v):v)+'" '+(avatar[key]===v?'selected':'')+' '+(locked?'disabled':'')+'>'+v+(locked?' · '+lockMessage(lockKind,v):'')+'</option>'
 }).join('')+'</select></label>'
}
function toggleGear(key,label,lockKind=null){
 const locked=lockKind&&cosmeticLocked(lockKind,true,matchWins(s));
 return '<label class="gear-toggle"><input type="checkbox" data-avatar="'+key+'" '+(avatar[key]?'checked':'')+' '+(locked?'disabled':'')+'><span>'+label+(locked?' · '+lockMessage(lockKind,true):'')+'</span></label>'
}
function builderGroup(name,body){return '<details class="builder-group" data-builder-group="'+name+'" '+(groupsOpen.has(name)?'open':'')+'><summary><strong>'+name+'</strong></summary><div class="builder-fields">'+body+'</div></details>'}
function builder(){return '<div><h1>My hero</h1><p>Your look, your choice.</p></div><div class="two-column"><div class="cards">'+statCard()+'<section class="panel"><h2>Environment</h2><div class="theme-select">'+THEMES.map((t,i)=>arrow(scene(t,'theme-'+i)+t,'data-theme="'+t+'" aria-pressed="'+(t===theme)+'"')).join('')+'</div></section></div><div class="cards"><section class="panel"><h2>Hero builder</h2><p class="kicker">Art style</p><div class="control-row">'+Object.keys(HAIR).map(st=>arrow(titleCase(st),'data-style="'+st+'" aria-pressed="'+(st===avatar.style)+'"')).join('')+'</div>'+choice('Hair','hair',HAIR[avatar.style],'hair')+'<p class="kicker">Outfit</p><div class="control-row">'+['soccer','wizard'].map(o=>arrow(o==='soccer'?'Soccer kit':'Wizard uniform','data-outfit="'+o+'" aria-pressed="'+(o===avatar.outfit)+'"')).join('')+'</div>'+choice('Position','position',POSITIONS)+
 builderGroup('Face and hair',choice('Hair color','hairColor',Object.keys(HAIR_COLORS))+choice('Skin tone','skin',Object.keys(SKIN_TONES))+choice('Eye style','eyeStyle',EYE_STYLES)+choice('Eye color','eyeColor',Object.keys(EYE_COLORS))+choice('Mouth','mouth',MOUTHS)+choice('Glasses','glasses',GLASSES)+choice('Face mark','faceMark',FACE_MARKS)+toggleGear('headband','Headband'))+
 (avatar.outfit==='soccer'?builderGroup('Soccer kit',choice('Kit color','kit',Object.keys(KIT_COLORS))+choice('Jersey pattern','pattern',PATTERNS,'pattern')+'<label class="field">Jersey number<input type="number" min="0" max="99" step="1" data-avatar="number" value="'+avatar.number+'"></label>')+(avatar.hair==='Surge'?builderGroup('Surge',toggleGear('aura','Lime aura','aura')):''):builderGroup('Wizard accessories',choice('Scarf','scarf',['none',...Object.keys(SCARVES)])+choice('Robe','robe',['none',...Object.keys(ROBES)])+toggleGear('hat','Pointed hat')+toggleGear('sparkles','Sparkles','sparkles')+toggleGear('magpie','Magpie friend','magpie')))+
 '</section><section class="panel"><h2>Draw your own hero</h2><p>Draw on the pad or use your saved drawing.</p><div class="control-row">'+arrow('Open drawing pad','data-draw="open"')+(validAvatarDrawing(s.drawing)?arrow(s.useDrawing?'Use built hero':'Use my drawing','data-draw="switch"'):'')+'</div></section></div></div>'}
function match(){
 const monday=mondayOf(date),last=s.matches?.[shiftDate(monday,-7)];
 const wins=Array.from({length:7},(_,i)=>shiftDate(monday,i)).filter(d=>d<=date&&s.days[d]?.drills&&progress(s,d).won).length;
 const weeks=chapterWeeks(s,date);
 if(!weeks.includes(selectedChapter))selectedChapter=weeks[0]??'';
 const chapter=s.chapters?.[selectedChapter];
 const manga=chapter?'<label class="field chronicle-select">Chapter'+selectInput('chapter',weeks.map(d=>[d,'Week of '+d]),selectedChapter).replace('<select ','<select id="chapter-week" ')+'</label><div class="chronicle-art">'+renderManga(chapter,{wins:matchWins(s),drawing:chapterDrawing(s,chapter)})+'</div>':'<div class="chronicle-empty"><h3>Your story starts here</h3><p>Your first illustrated chapter arrives after this week. Keep building your routine, at your own pace.</p></div>';
 return '<div><h1>Weekly match</h1><p>You’re only competing with last week’s you.</p></div><div class="two-column match-layout"><div class="cards"><section class="panel"><h2>Your week</h2><div class="match-score"><div><div class="score">'+wins+'</div><span>THIS WEEK</span></div><span>VS</span><div><div class="score">'+(last?.wins??'—')+'</div><span>LAST WEEK</span></div></div><p class="'+(wins>=4?'complete':'muted')+'">'+(wins>=4?'Week won. You stuck with your plan on four days!':'Four won days wins the week.')+'</p><p class="muted">Up to two automatic rest days. No lost streak.</p></section>'+(activeStage(s,date)>=3?'<section class="panel"><h2>Team talk</h2><p>Choose next week’s focus drill. It earns double XP while you practise.</p><form id="focus-form">'+field('Next week’s focus',selectInput('drill',[['','Choose a drill'],...s.routines.filter(r=>!s.mastered[r.id]).map(r=>[r.id,r.label])],s.focusByWeek?.[shiftDate(monday,7)]??''))+'<button type="submit">Save focus</button></form></section>':'')+'</div><section class="panel chronicle-panel"><h2>Your manga page</h2>'+manga+'</section></div>';
}
function captureDisclosures(){const archive=root.querySelector('.personal-archive');if(archive)archiveOpen=archive.open;for(const d of root.querySelectorAll('details[data-group],details[data-builder-group]')){const set=d.dataset.builderGroup?groupsOpen:open,key=d.dataset.builderGroup??d.dataset.group;d.open?set.add(key):set.delete(key)}}
function render(){
 if(!s.parentPin){setupScreen();return}
 captureDisclosures();date=dateKey();const h=new Date().getHours(),period=groups[h<12?0:h<17?1:2],key=date+period;
 if(lastPeriod!==key){open=new Set([period]);lastPeriod=key}
 commit(advanceDay(s,date));const updated=updateTimer(s.timer,Date.now());if(updated!==s.timer)commit({...s,timer:updated});
 syncHero();nav.hidden=false;document.querySelector('#date').textContent=new Date().toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}).toUpperCase();
 root.innerHTML={Today:today,Homework:homework,Hero:builder,Match:match}[tab]();
 nav.innerHTML=Object.keys(glyphs).map(t=>'<button data-tab="'+t+'" '+(t===tab?'aria-current="page"':'')+'><svg aria-hidden="true" viewBox="0 0 24 24">'+glyphs[t]+'</svg>'+t+(t==='Homework'&&activeStage(s,date)<2?' <small>Day 7</small>':'')+'</button>').join('');
 celebrate();
}
function celebrate(){
 const c=nextCelebration(s);if(!c||modal.open)return;
 showDialog('<h2>'+esc(c.title)+'</h2><p>New training tool unlocked. Try it when you are ready.</p>'+arrow('Continue','data-continue="'+esc(c.id)+'" class="primary"'));
 modal.querySelector('button').onclick=()=>{commit(dismissCelebration(s,c.id));closeDialog();render()};
}
modal.addEventListener('cancel',e=>{if(modal.querySelector('[data-continue]'))e.preventDefault()});
modal.addEventListener('close',()=>{if(s.parentPin)celebrate()});
async function refreshExternal(){
 if(!s.parentPin||datePaused(s,dateKey()))return;
 const d=dateKey(),loc=s.weather,key=d+':'+loc?.latitude+':'+loc?.longitude;
 if(Number.isFinite(loc?.latitude)&&Number.isFinite(loc?.longitude)&&loc.today?.date!==d&&weatherRequest!==key){
  weatherRequest=key;try{const forecast=await fetchForecast(loc,d);if(dateKey()===d&&!datePaused(s,d)&&s.weather?.latitude===loc.latitude&&s.weather?.longitude===loc.longitude){commit(applyForecast(s,d,forecast));weatherMessage='';if(tab==='Today'&&!modal.open)render()}}
  catch{weatherMessage='Weather temporarily unavailable. Check outside before heading out.';if(tab==='Today'&&!modal.open)render()}
 }
 // Persist the daily attempt before the asynchronous POST; never overwrite later edits.
 try{await sendWeeklySummary(s,d,{persist:next=>commit(next)})}catch{}
}
function updateAvatar(patch){commit({...s,hero:normalizeHero({...avatar,...patch},HAIR,matchWins(s)),useDrawing:false})}
function openGate(){
 if(!s.parentPin||modal.open)return;
 showDialog('<h2>Coach access</h2><form id="pin-form">'+field('Parent PIN',textInput('pin','','type="password" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" required'))+'<p role="alert" class="form-error"></p><div class="control-row"><button type="submit" class="primary">Open</button>'+arrow('Cancel','data-close')+'</div></form>');
 modal.querySelector('[data-close]').onclick=closeDialog;
 modal.querySelector('form').onsubmit=async e=>{e.preventDefault();const form=e.target,btn=form.querySelector('[type=submit]');btn.disabled=true;try{const pin=new FormData(form).get('pin');if(!await verifyPin(s,pin))throw Error('Incorrect PIN.');if(!modal.open||!form.isConnected)return;openParent({modal,getState:()=>s,commit,render,close:closeDialog,refreshExternal,showStatus,date:()=>dateKey()})}catch(err){if(form.isConnected){form.querySelector('.form-error').textContent=err.message;btn.disabled=false}}};
}
const logo=document.querySelector('#logo');let press;
const cancelPress=()=>clearTimeout(press);
logo.addEventListener('pointerdown',()=>{cancelPress();press=setTimeout(openGate,1800)});
for(const event of ['pointerup','pointercancel','pointerleave'])logo.addEventListener(event,cancelPress);
logo.addEventListener('contextmenu',e=>e.preventDefault());
logo.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)&&!e.repeat){e.preventDefault();press=setTimeout(openGate,1800)}});logo.addEventListener('keyup',cancelPress);logo.addEventListener('blur',cancelPress);
document.body.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled||modal.contains(b)||!s.parentPin)return;const d=b.dataset;
 try{
  if(d.integrityDrill){if(dateKey()!==date){render();showStatus('The training day changed. Please try again.');return}openIntegrity({modal,getState:()=>s,commit,render,close:closeDialog,date:dateKey,stage:()=>activeStage(s,date),showStatus},d.integrityDrill);return}
  if(d.personalAdd||d.personalEdit||d.personalProgress){
   openPersonal({modal,getState:()=>s,commit,date:dateKey,render,close:closeDialog},d.personalAdd?'add':d.personalProgress?'progress':'edit',d.personalAdd||d.personalProgress||d.personalEdit);return
  }
  if(d.tab){tab=d.tab;window.scrollTo(0,0)}
  if(d.style)updateAvatar({style:d.style});
  if(d.outfit)updateAvatar({outfit:d.outfit});
  if(d.theme&&THEMES.includes(d.theme))commit({...s,theme:d.theme});
  if(d.minutes)timerMinutes=Number(d.minutes);
  if(d.timer&&activeStage(s,date)>=3){const timer=d.timer==='start'?startTimer(timerMinutes,Date.now()):d.timer==='extend'?extendTimer(s.timer,Date.now()):finishTimer(s.timer);commit({...s,timer})}
  if(d.draw==='open'){openDrawing({modal,getState:()=>s,commit,render,close:closeDialog});return}
  if(d.draw==='switch')commit({...s,useDrawing:!s.useDrawing});
  if(d.tab||d.style||d.outfit||d.theme||d.minutes||d.timer||d.draw)render();
 }catch(err){errorMessage(err)}
});
root.addEventListener('change',e=>{
 const el=e.target;
 try{
  if(el.dataset.drill){
   if(dateKey()!==date){render();showStatus('The training day changed. Please try again.');return}
   const r=applicable(s,date).find(r=>r.id===el.dataset.drill);
   if(el.checked&&r&&needsWindow(s.days[date],r,currentTime())){render();openIntegrity({modal,getState:()=>s,commit,render,close:closeDialog,date:dateKey,stage:()=>activeStage(s,date),showStatus},r.id);return}
   commit(toggle(s,date,el.dataset.drill,{at:Date.now()}));
  }
  else if(el.dataset.personalOnce)commit(setPersonalDone(s,date,el.dataset.personalOnce,el.checked));
  else if(el.dataset.personalProject)commit(setProjectStep(s,date,el.dataset.personalProject,el.dataset.personalStep,el.checked));
  else if(el.dataset.step){if(dateKey()!==date){render();showStatus('The training day changed. Please try again.');return}commit(setTaskStep(s,date,el.dataset.task,el.dataset.step,el.checked,{at:Date.now()}));}
  else if(el.id==='chapter-week'){if(chapterWeeks(s,date).includes(el.value))selectedChapter=el.value;}
  else if(el.dataset.avatar){const key=el.dataset.avatar;updateAvatar({[key]:el.type==='checkbox'?el.checked:el.type==='number'?Number(el.value):el.value})}
  else return;
  render();if(el.id)document.getElementById(el.id)?.focus({preventScroll:true});
 }catch(err){errorMessage(err);render()}
});
root.addEventListener('submit',e=>{
 if(!['task-form','focus-form'].includes(e.target.id))return;e.preventDefault();const fd=new FormData(e.target);
 try{if(e.target.id==='task-form'){commit(addTask(s,date,{id:crypto.randomUUID(),title:fd.get('title'),template:fd.get('template'),due:fd.get('due')||null,plan:fd.has('plan')}))}else{commit(chooseNextFocus(s,date,fd.get('drill')));showStatus('Next week’s focus saved.')}render()}catch(err){errorMessage(err)}
});
function tick(){
 if(!s.parentPin)return;
 tickIntegrityTimer();
 const h=new Date().getHours(),period=groups[h<12?0:h<17?1:2],d=dateKey();if(lastPeriod!==d+period&&!modal.open){render();refreshExternal()}
 const next=updateTimer(s.timer,Date.now());
 if(next!==s.timer){try{commit({...s,timer:next});if(tab==='Homework'&&!modal.open)render();if(s.sounds===true&&next.status==='time')playTimeSound()}catch(err){errorMessage(err)}}
 else if(s.timer?.status==='running'){const label=document.querySelector('#timer-label');if(label)label.textContent=formatTime(remainingSeconds(s.timer,Date.now()))}
}
function playTimeSound(){try{const audio=new AudioContext(),osc=audio.createOscillator(),gain=audio.createGain();osc.frequency.value=660;gain.gain.setValueAtTime(.08,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.25);osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+.25);osc.onended=()=>audio.close()}catch{}}
try{render();refreshExternal()}catch(err){errorMessage(err)}
setInterval(tick,250);document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
if(location.protocol==='https:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>console.warn('Offline support is temporarily unavailable.'));
