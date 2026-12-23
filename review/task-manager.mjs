// Isolated interactive sign-off preview. Fictional data only. Does not read or
// write academy.v1 and never registers a service worker or makes network calls.
import {esc,arrow,field,textInput,selectInput,check,groups,timeLabel} from '../ui.mjs';
import {fresh,progress,toggle} from '../state.mjs';
import {STATS,rating} from '../engine.mjs';
import {activeStage} from '../stages.mjs';
import {renderHero,HAIR} from './hero.mjs';
import {DEFAULT_HERO,normalizeHero,renderOptions} from './hero-options.mjs';
import {environmentURL} from '../art/environments.mjs';
import {taskTypes,createPersonalTask,setPersonalDone,setProjectStep,setGoalProgress,revisePersonalTask,removePersonalTask,visiblePersonalTasks,normalizeDays,routineApplies,GOAL_UNITS} from '../task-planning.mjs';
const date='2026-12-22',params=new URLSearchParams(location.search),stage=Number(params.get('stage')??4);
const root=document.querySelector('#screen'),nav=document.querySelector('#tabs'),modal=document.querySelector('#modal');
const art=normalizeHero({...DEFAULT_HERO,style:'soft',hair:'Twists',skin:'Bronze',kit:'Ocean'},HAIR,0);
const hero=(id,background=true)=>renderHero({...renderOptions(art),id,background});
const demoRoutines=[
 {id:'bed',label:'Get up and make bed',group:'Morning',stat:'PAC'},
 {id:'teeth',label:'Brush teeth',group:'Morning',stat:'DEF'},
 {id:'bag',label:'Pack school bag',group:'Morning',stat:'DEF',schoolOnly:true},
 {id:'homework',label:'Complete homework',group:'After school',stat:'VIS',schoolOnly:true},
 {id:'soccer',label:'Soccer practice',group:'After school',stat:'STA',days:[2,4],time:'16:30'},
 {id:'tomorrow',label:'Prepare for tomorrow',group:'Evening',stat:'PAC'},
 {id:'screens',label:'Put screens away',group:'Evening',stat:'DEF'}
];
let s={...fresh(),name:'Sample Player',started:stage===1?date:stage===2?'2026-12-15':stage===3?'2026-12-08':'2026-11-20',routines:demoRoutines,xp:{PAC:55,VIS:50,DEF:65,STA:60,TEC:35,IQ:40}};
for(const id of ['bed','teeth','bag','homework'])s=toggle(s,date,id);
const add=(input)=>s=createPersonalTask(s,date,input);
add({id:'kit',type:'once',title:'Pack soccer uniform',due:date});
add({id:'library',type:'once',title:'Return library book',due:'2026-12-23'});
if(stage>=2){add({id:'science',type:'project',title:'Science project',due:'2026-12-25',steps:['Choose a topic','Gather materials','Conduct experiment','Create presentation','Review and submit']});s=setProjectStep(s,date,'science','1',true);s=setProjectStep(s,date,'science','2',true)}
if(stage>=3){add({id:'reading',type:'goal',title:'Finish my book',unit:'pages',target:240});s=setGoalProgress(s,date,'reading',84)}
let tab=params.get('view')==='coach'?'Coach':'Today',open=new Set(['After school']),kind='once',editing=null,removeArmed=false,coachIndex=4,coachMode='routines';
const days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const glyphs={Today:'<path d="M4 10l8-7 8 7v11H4zM9 21v-8h6v8"/>',Homework:'<path d="M4 5h7c1 0 2 1 2 2v14c-1-2-3-2-5-2H4zM13 7c0-1 1-2 2-2h5v14h-3c-2 0-3 1-4 2"/>',Hero:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2c0-4 3-6 8-6s8 2 8 6v2"/>',Match:'<path d="M7 3h10v7a5 5 0 0 1-10 0zM7 5H3v3c0 3 2 4 4 4M17 5h4v3c0 3-2 4-4 4M12 16v4M8 21h8"/>'};
const labels={once:'One-time task',project:'Project',goal:'Personal goal'};
const desc={once:'Remember something',project:'Break it into steps',goal:'Track your progress'};
const dueLabel=d=>!d?'No due date':d===date?'Today':d<date?'Choose a new date':new Date(d+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
const btn=(label,data,primary=false)=>arrow(esc(label),data+(primary?' class="primary"':''));
const meter=(n,total)=>'<div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="'+total+'" aria-valuenow="'+n+'"><div class="progress-fill" style="width:'+n/total*100+'%"></div></div>';
const banner=()=>'<section class="hero-banner"><div class="scene"><img src="'+environmentURL('Academy')+'" alt=""></div><div class="banner-copy"><p class="kicker">Training camp</p><h1>Ready to train?</h1><p>Small steps. Stronger habits.</p></div><div class="banner-hero">'+hero('task-banner',false)+'</div></section>';
const statCard=()=>'<section class="panel hero-card"><div class="portrait">'+hero('task-card')+'</div><div><p class="kicker">Midfielder</p><div class="rating">'+progress(s,date).ovr+' OVR</div><div class="ratings">'+STATS.map(k=>'<div class="stat-number">'+Math.round(rating(s.xp[k]))+' <small>'+k+'</small></div>').join('')+'</div></div></section>';
function training(){
 const p=progress(s,date);
 return '<section class="panel"><div class="section-title"><h2>Today’s drills</h2><strong>'+p.done+' / '+p.total+'</strong></div>'+meter(p.done,p.total)+'<p class="'+(p.won?'complete':'muted')+'">'+(p.won?'Training complete! Enjoy your day.':'A win takes 70% of your drills.')+'</p></section>'+groups.map(g=>{const rows=s.routines.filter(r=>r.group===g&&routineApplies(s,r,date));return '<details data-group="'+g+'" '+(open.has(g)?'open':'')+'><summary><strong>'+g+'</strong><span>'+rows.filter(r=>s.days[date]?.done[r.id]).length+'/'+rows.length+'</span></summary>'+rows.map(r=>'<label class="drill"><input type="checkbox" data-drill="'+r.id+'" '+(s.days[date]?.done[r.id]?'checked':'')+'><span class="label">'+esc(r.label)+(r.days?' <small>'+r.days.map(d=>days[d]).join(' · ')+'</small>':'')+'</span><small>'+r.stat+'</small></label>').join('')+'</details>'}).join('');
}
function todoPanel(){
 const items=visiblePersonalTasks(s,date,'once');
 return '<section class="panel task-section"><div class="section-title"><h2>My tasks</h2><button class="primary task-add" data-add="once">+ Add task</button></div><p class="caption">Your own reminders. No XP or match score.</p>'+items.map(t=>'<div class="task-row"><label class="drill"><input type="checkbox" data-once="'+t.id+'" '+(t.completedDate?'checked':'')+'><span class="task-title"><span class="label">'+esc(t.title)+'</span><small>'+esc(dueLabel(t.due))+'</small></span></label>'+btn('Edit','data-edit="'+t.id+'" aria-label="Edit '+esc(t.title)+'" class="task-edit"')+'</div>').join('')+(items.length?'':'<p class="muted">Add something you want to remember.</p>')+'</section>';
}
function projectCard(t,expanded=false){
 const count=t.steps.filter(st=>st.done).length;
 return '<section class="panel task-section"><div class="section-title"><h2>'+esc(t.title)+'</h2><strong class="task-counter">'+count+'/'+t.steps.length+'</strong></div><p class="caption">'+esc(dueLabel(t.due))+' · Personal project</p>'+meter(count,t.steps.length)+(expanded?t.steps.map(st=>'<label class="drill"><input type="checkbox" data-project="'+t.id+'" data-step="'+st.id+'" '+(st.done?'checked':'')+'><span class="label">'+esc(st.label)+(st.date?' <small>'+esc(dueLabel(st.date))+'</small>':'')+'</span></label>').join(''):'<button data-tab="Homework">View steps</button>')+(count===t.steps.length?'<p class="complete">Project finished. Nice planning!</p>':'')+'</section>';
}
function goalCard(t){
 return '<section class="panel task-section"><div class="section-title"><h2>My goals</h2>'+btn('+ Goal','data-add="goal"')+'</div><p class="project-name">'+esc(t.title)+'</p><div class="goal-meter"><strong>'+t.value+' / '+t.target+'</strong><span>'+esc(t.unit)+'</span></div>'+meter(t.value,t.target)+(t.completedDate?'<p class="complete">Goal achieved!</p>':'<div class="task-goal-buttons">'+btn('Log progress','data-progress="'+t.id+'"',true)+btn('Edit','data-edit="'+t.id+'" aria-label="Edit '+esc(t.title)+'"')+'</div>')+'</section>';
}
function today(){
 const projects=visiblePersonalTasks(s,date,'project'),goals=visiblePersonalTasks(s,date,'goal');
 return banner()+'<div class="two-column review-layout"><div class="cards">'+training()+'<section class="panel"><div class="section-title"><h2>Schedule</h2></div><div class="schedule"><span class="pill">4:30 PM · Soccer practice</span></div></section><section class="panel"><h2>Today’s weather</h2><p>44°F · Bring a jacket.</p></section>'+statCard()+'</div><div class="cards">'+todoPanel()+projects.map(t=>projectCard(t)).join('')+(stage>=3?(goals.length?goals.map(goalCard).join(''):'<section class="panel"><div class="section-title"><h2>My goals</h2>'+btn('+ Goal','data-add="goal"')+'</div></section>'):'')+'</div></div>';
}
function homework(){
 if(activeStage(s,date)<2)return '<section class="panel"><h1>Homework helper</h1><p>Unlocks on day 7.</p></section>';
 const projects=visiblePersonalTasks(s,date,'project');
 return '<div class="section-title"><div><h1>Homework helper</h1><p>One step at a time.</p></div>'+btn('+ Project','data-add="project"',true)+'</div><div class="two-column review-layout"><div class="cards"><section class="panel"><div class="section-title"><h2>Homework</h2><strong>2/5</strong></div>'+meter(2,5)+['Read the instructions','Do the first part','Do the rest','Check your work','Pack or submit it'].map((v,i)=>'<label class="drill"><input type="checkbox" '+(i<2?'checked':'')+'><span class="label">'+v+'</span></label>').join('')+'</section><section class="panel"><h2>New assignment</h2><p>Homework, test prep or a school project.</p><button data-add="project">Create checklist</button></section></div><div class="cards">'+projects.map(t=>projectCard(t,true)).join('')+(stage>=3?'<section class="panel timer"><h2>Focus timer</h2><div class="display">15:00</div><div class="control-row"><button>10 min</button><button aria-pressed="true">15 min</button><button>20 min</button></div><button class="primary">Start focus</button></section>':'')+'</div></div>';
}
function coach(){
 if(coachMode==='schedule')return '<section class="panel coach-review"><div class="section-title"><h1>Coach settings</h1><span class="pill">Parent area</span></div><div class="parent-tabs"><button data-coach-tab="routines">Routines</button><button data-coach-tab="schedule" aria-pressed="true">Schedule</button></div><p class="muted">These activities appear on the calendar. They do not affect XP or the daily score.</p><div class="admin-row"><div><strong>Soccer practice</strong><small>4:30 PM · Tue, Thu</small></div></div><div class="coach-form"><h2>Add calendar activity</h2><form id="schedule-form">'+field('Activity',textInput('label','','required maxlength="160"'))+field('Time',textInput('time','16:30','type="time" required'))+'<label class="field">Choose days</label><div class="days-grid">'+[1,2,3,4,5,6,0].map(i=>'<label><input type="checkbox" name="days" value="'+i+'">'+days[i]+'</label>').join('')+'</div>'+check('skip','Skip school holidays',false)+'<p role="alert" class="form-error"></p><button class="primary" type="submit">Add reminder</button></form></div></section>';
 const r=s.routines[coachIndex]??{label:'',group:'After school',stat:'STA',days:undefined,schoolOnly:false,time:''};
 return '<section class="panel coach-review"><div class="section-title"><h1>Coach settings</h1><span class="pill">Parent area</span></div><div class="parent-tabs"><button data-coach-tab="routines" aria-pressed="true">Routines</button><button data-coach-tab="schedule">Schedule</button></div><p class="muted">Scored drills apply on selected days. Calendar activities can be reminders only.</p><div class="admin-row"><div><strong>Soccer practice</strong><small>After school · STA · Tue, Thu</small></div><button data-coach-edit>Edit</button></div><div class="coach-form"><h2>'+ (coachIndex===null?'Add drill':'Edit drill')+'</h2><form id="coach-form">'+field('Drill name',textInput('label',r.label,'required maxlength="160"'))+'<div class="coach-fields">'+field('Time of day',selectInput('group',groups,r.group))+field('Stat',selectInput('stat',STATS,r.stat))+field('Time (optional)',textInput('time',r.time??'','type="time"'))+field('Repeats',selectInput('repeat',[['daily','Every day'],['school','School days'],['custom','Specific days']],r.days?'custom':r.schoolOnly?'school':'daily'))+'</div><div id="custom-days" '+(r.days?'':'hidden')+'><label class="field">Choose days</label><div class="days-grid">'+[1,2,3,4,5,6,0].map(i=>'<label><input type="checkbox" name="days" value="'+i+'" '+(r.days?.includes(i)?'checked':'')+'>'+days[i]+'</label>').join('')+'</div>'+check('skip','Skip school holidays',r.schoolOnly)+'</div><p class="muted">Changes apply from your next training day if today has started. Previous scores stay intact.</p><p role="alert" class="form-error"></p><div class="control-row"><button type="submit" class="primary">Save drill</button><button type="button" data-coach-add>Add another drill</button></div></form></div></section>';
}
function render(){
 root.querySelectorAll('details[data-group]').forEach(el=>{el.open?open.add(el.dataset.group):open.delete(el.dataset.group)});
 root.innerHTML=tab==='Coach'?coach():tab==='Homework'?homework():tab==='Hero'?statCard():tab==='Match'?'<section class="panel"><h1>Weekly match</h1><p>Personal tasks never change your match score.</p></section>':today();
 nav.hidden=tab==='Coach';
 nav.innerHTML=Object.entries(glyphs).map(([key,svg])=>'<button data-tab="'+key+'" '+(tab===key?'aria-current="page"':'')+'><svg viewBox="0 0 24 24" aria-hidden="true">'+svg+'</svg>'+key+'</button>').join('');
}
function showTaskForm(type,record=null){
 kind=type;editing=record;removeArmed=false;
 const dateField=field('When? (optional)',textInput('due',record?.due??date,'type="date" min="'+date+'"'));
 modal.innerHTML='<div class="section-title"><h2 id="dialog-title">'+(record?'Edit '+labels[kind].toLowerCase():'Add something')+'</h2><button type="button" data-close>Cancel</button></div>'+(!record&&taskTypes(s,date).length>1?'<div class="task-type-grid">'+taskTypes(s,date).map(t=>'<button type="button" data-kind="'+t+'" aria-pressed="'+(kind===t)+'"><strong>'+labels[t]+'</strong><span>'+desc[t]+'</span></button>').join('')+'</div>':'')+'<form class="task-form" id="personal-form">'+field(record?'Name':'What do you want to do?',textInput('title',record?.title??'','required maxlength="160" placeholder="'+(kind==='once'?'e.g. Pack soccer uniform':kind==='project'?'e.g. Design a manga character':'e.g. Finish my book')+'"'))+dateField+(!record&&kind==='project'?field('Steps (one per line)','<textarea name="steps" rows="4" required placeholder="Choose an idea&#10;Make a sketch&#10;Finish the drawing"></textarea>')+(stage>=4?check('plan','Spread steps across days',false):''):'')+(!record&&kind==='goal'?'<div class="coach-fields">'+field('Target',textInput('target','','type="number" min="1" max="100000" step="1" required placeholder="240"'))+field('Measure in',selectInput('unit',GOAL_UNITS,'pages'))+'</div>':'')+'<p class="caption muted">Personal tasks do not change your training score or XP.</p><p role="alert" class="form-error"></p><div class="control-row"><button class="primary" type="submit">'+(record?'Save changes':'Add '+(kind==='once'?'task':kind))+'</button>'+(record?btn('Remove','data-remove="'+record.id+'"'):'')+'</div></form>';
 if(!modal.open)modal.showModal();
}
function showProgress(t){
 modal.innerHTML='<div class="section-title"><h2 id="dialog-title">Log progress</h2><button data-close>Cancel</button></div><p>'+esc(t.title)+' · '+t.value+' / '+t.target+' '+esc(t.unit)+'</p><form id="progress-form" class="task-form">'+field('Total '+t.unit+' completed',textInput('value',t.value,'type="number" min="0" max="'+t.target+'" step="1" required'))+'<p class="muted">You can correct your total at any time.</p><p role="alert" class="form-error"></p><button type="submit" class="primary">Save progress</button></form>';modal.querySelector('form').dataset.id=t.id;modal.showModal();
}
document.body.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.tab){tab=d.tab;render();window.scrollTo(0,0)}
 else if(d.add)showTaskForm(d.add);
 else if(d.kind)showTaskForm(d.kind);
 else if(d.close!==undefined)modal.close();
 else if(d.edit){const t=s.personalTasks.find(t=>t.id===d.edit);showTaskForm(t.type,t)}
 else if(d.progress)showProgress(s.personalTasks.find(t=>t.id===d.progress));
 else if(d.remove){if(!removeArmed){removeArmed=true;b.textContent='Confirm remove';return}s=removePersonalTask(s,d.remove);modal.close();render()}
 else if(d.coachTab){coachMode=d.coachTab;render()}
 else if(d.coachAdd!==undefined){coachIndex=null;render()}
 else if(d.coachEdit!==undefined){coachIndex=4;render()}
});
document.body.addEventListener('change',e=>{
 const el=e.target,d=el.dataset;
 if(d.drill)s=toggle(s,date,d.drill);
 else if(d.once)s=setPersonalDone(s,date,d.once,el.checked);
 else if(d.project)s=setProjectStep(s,date,d.project,d.step,el.checked);
 else if(el.name==='repeat'){document.querySelector('#custom-days').hidden=el.value!=='custom';return}else return;
 render();
});
document.body.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target,fd=new FormData(f),v=k=>String(fd.get(k)??'');try{
 if(f.id==='personal-form'){
  if(editing)s=revisePersonalTask(s,date,editing.id,{title:v('title'),due:v('due')||null});
  else s=createPersonalTask(s,date,{id:crypto.randomUUID(),type:kind,title:v('title'),due:v('due')||null,steps:v('steps').split('\n').map(x=>x.trim()).filter(Boolean),plan:fd.has('plan'),target:Number(v('target')),unit:v('unit')});
  modal.close();render();
 }else if(f.id==='schedule-form'){normalizeDays(fd.getAll('days').map(Number));f.querySelector('.form-error').textContent='Reminder saved in this preview.'}
 else if(f.id==='progress-form'){s=setGoalProgress(s,date,f.dataset.id,Number(v('value')));modal.close();render()}
 else if(f.id==='coach-form'){
  const next={id:coachIndex===null?crypto.randomUUID():s.routines[coachIndex].id,label:v('label'),group:v('group'),stat:v('stat'),time:v('time'),schoolOnly:v('repeat')==='school'||v('repeat')==='custom'&&fd.has('skip'),...(v('repeat')==='custom'?{days:normalizeDays(fd.getAll('days').map(Number))}:{})};
  const rs=[...s.routines];if(coachIndex===null){coachIndex=rs.length;rs.push(next)}else rs[coachIndex]=next;
  s={...s,routines:rs};render();root.querySelector('.form-error').textContent='Saved in this preview.';
 }
 }catch(err){f.querySelector('.form-error').textContent=err.message}
});
render();
