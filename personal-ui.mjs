// Personal planning is intentionally separate from scored drills and summaries.
import {esc,arrow,field,textInput,selectInput,check} from './ui.mjs';
import {activeStage} from './stages.mjs';
import {taskTypes,createPersonalTask,revisePersonalTask,removePersonalTask,setGoalProgress,visiblePersonalTasks,GOAL_UNITS} from './task-planning.mjs';
const labels={once:'One-time task',project:'Project',goal:'Personal goal'};
const desc={once:'Remember something',project:'Break it into steps',goal:'Track your progress'};
const placeholders={once:'Pack soccer uniform',project:'Design a manga character',goal:'Finish my book'};
const dueLabel=(d,date)=>!d?'No due date':d===date?'Today':d<date?'Choose a new date':new Date(d+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
const btn=(label,attrs,primary=false)=>arrow(esc(label),attrs+(primary?' class="primary"':''));
const edit=t=>btn('Edit','data-personal-edit="'+esc(t.id)+'" aria-label="Edit '+esc(t.title)+'" class="task-edit"');
const meter=(n,total,label)=>'<div class="progress-track" role="progressbar" aria-label="'+esc(label)+'" aria-valuemin="0" aria-valuemax="'+total+'" aria-valuenow="'+n+'"><div class="progress-fill" style="width:'+n/total*100+'%"></div></div>';
export function personalTaskPanel(s,date,archiveOpen=false){
 const items=visiblePersonalTasks(s,date,'once');
 const archived=(s.personalTasks??[]).filter(t=>t.completedDate&&t.completedDate<date);
 return '<section class="panel task-section"><div class="section-title"><h2>My tasks</h2>'+btn('+ Add task','data-personal-add="once"',true)+'</div><p class="caption">Your own reminders. No XP or match score.</p>'+items.map(t=>'<div class="task-row"><label class="drill"><input type="checkbox" data-personal-once="'+esc(t.id)+'" '+(t.completedDate?'checked':'')+'><span class="task-title"><span class="label">'+esc(t.title)+'</span><small>'+esc(dueLabel(t.due,date))+'</small></span></label>'+edit(t)+'</div>').join('')+(items.length?'':'<p class="muted">Add something you want to remember.</p>')+(archived.length?'<details class="personal-archive" '+(archiveOpen?'open':'')+'><summary><strong>Finished items</strong><span>'+archived.length+'</span></summary>'+archived.map(t=>'<div class="task-row"><span class="task-title"><span class="label">'+esc(t.title)+'</span><small>'+esc(labels[t.type])+' · '+esc(t.completedDate)+'</small></span><div class="archive-actions">'+(t.type==='goal'?btn('Log progress','data-personal-progress="'+esc(t.id)+'"'): '')+edit(t)+'</div></div>').join('')+'</details>':'')+'</section>';
}
export function personalProjectCard(t,date,expanded=false){
 const count=t.steps.filter(st=>st.done).length;
 return '<section class="panel task-section"><div class="section-title"><h2 class="project-name">'+esc(t.title)+'</h2><strong class="task-counter">'+count+'/'+t.steps.length+'</strong></div><p class="caption">'+esc(dueLabel(t.due,date))+' · Personal project</p>'+meter(count,t.steps.length,t.title+' steps')+(expanded?t.steps.map(st=>'<label class="drill"><input type="checkbox" data-personal-project="'+esc(t.id)+'" data-personal-step="'+esc(st.id)+'" '+(st.done?'checked':'')+'><span class="label">'+esc(st.label)+(st.date?' <small>'+esc(dueLabel(st.date,date))+'</small>':'')+'</span></label>').join(''):'')+'<div class="task-goal-buttons">'+(!expanded?btn('View steps','data-tab="Homework"'):'')+edit(t)+'</div>'+(count===t.steps.length?'<p class="complete">Project finished. Nice planning!</p>':'')+'</section>';
}
export function personalGoalPanel(s,date){
 const goals=visiblePersonalTasks(s,date,'goal');
 if(activeStage(s,date)<3&&!goals.length)return '';
 return '<section class="panel task-section"><div class="section-title"><h2>My goals</h2>'+btn('+ Goal','data-personal-add="goal"')+'</div>'+(goals.length?goals.map(t=>'<div class="goal-entry"><p class="project-name">'+esc(t.title)+'</p>'+(t.due?'<p class="caption">'+esc(dueLabel(t.due,date))+'</p>':'')+'<div class="goal-meter"><strong>'+t.value+' / '+t.target+'</strong><span>'+esc(t.unit)+'</span></div>'+meter(t.value,t.target,t.title+' progress')+(t.completedDate?'<p class="complete">Goal achieved!</p>':'')+'<div class="task-goal-buttons">'+btn('Log progress','data-personal-progress="'+esc(t.id)+'"',true)+edit(t)+'</div></div>').join(''):'<p class="muted">Choose a goal you care about.</p>')+'</section>';
}
export function openPersonal({modal,getState,commit,date,render,close},action,id){
 let kind='once',editing=null,armed=false;
 const current=()=>getState(),today=()=>date();
 function finish(next){commit(next);close();render()}
 function report(err){const node=modal.querySelector('.form-error');if(node)node.textContent=err.message}
 function cleanClose(){close()}
 function showForm(type,record=null,draft={}){
  if(!record&&!taskTypes(current(),today()).includes(type))throw Error('This task type is not available yet.');
  kind=type;editing=record;armed=false;
  const d=today(),stage=activeStage(current(),d),stale=record?.due&&record.due<d;
  modal.innerHTML='<div class="section-title"><h2 id="dialog-title">'+(record?'Edit '+labels[kind].toLowerCase():'Add something')+'</h2><button type="button" data-personal-close>Cancel</button></div>'+(!record&&taskTypes(current(),d).length>1?'<div class="task-type-grid">'+taskTypes(current(),d).map(t=>'<button type="button" data-personal-kind="'+t+'" aria-pressed="'+(kind===t)+'"><strong>'+labels[t]+'</strong><span>'+desc[t]+'</span></button>').join('')+'</div>':'')+'<form class="task-form" id="personal-form">'+field(record?'Name':'What do you want to do?',textInput('title',record?.title??draft.title??'','required maxlength="160" placeholder="e.g. '+placeholders[kind]+'"'))+field('When? (optional)',textInput('due',stale?'':record?.due??draft.due??'','type="date" min="'+d+'"'))+(stale?'<p class="muted">Previous date: '+esc(record.due)+'. Choose a new date or leave blank.</p>':'')+(!record&&kind==='project'?field('Steps (one per line)','<textarea name="steps" rows="4" required maxlength="1452" placeholder="Choose an idea&#10;Make a sketch&#10;Finish the drawing"></textarea>')+(stage>=4?check('plan','Spread steps across days',false):''):'')+(!record&&kind==='goal'?'<div class="coach-fields">'+field('Target',textInput('target','','type="number" min="1" max="100000" step="1" required placeholder="240"'))+field('Measure in',selectInput('unit',GOAL_UNITS,'pages'))+'</div>':'')+'<p class="caption muted">Personal tasks do not change your training score or XP.</p><p role="alert" class="form-error"></p><div class="control-row"><button class="primary" type="submit">'+(record?'Save changes':'Add '+(kind==='once'?'task':kind))+'</button>'+(record?btn('Remove','data-personal-remove="'+esc(record.id)+'"'):'')+'</div></form>';
  if(!modal.open)modal.showModal();
 }
 function showProgress(t){
  modal.innerHTML='<div class="section-title"><h2 id="dialog-title">Log progress</h2><button type="button" data-personal-close>Cancel</button></div><p>'+esc(t.title)+' · '+t.value+' / '+t.target+' '+esc(t.unit)+'</p><form id="progress-form" class="task-form" data-id="'+esc(t.id)+'">'+field('Total '+t.unit+' completed',textInput('value',t.value,'type="number" min="0" max="'+t.target+'" step="1" required'))+'<p class="muted">You can correct your total at any time.</p><p role="alert" class="form-error"></p><button type="submit" class="primary">Save progress</button></form>';
  if(!modal.open)modal.showModal();
 }
 modal.onclick=e=>{
  const button=e.target.closest('button');if(!button)return;const d=button.dataset;
  try{
   if(d.personalClose!==undefined){cleanClose();return}
   if(d.personalKind){const fd=new FormData(modal.querySelector('form'));showForm(d.personalKind,null,{title:fd.get('title'),due:fd.get('due')});return}
   if(d.personalRemove){if(!armed){armed=true;button.textContent='Confirm remove';return}finish(removePersonalTask(current(),d.personalRemove))}
  }catch(err){report(err)}
 };
 modal.onchange=null;
 modal.onsubmit=e=>{
  const f=e.target;
  if(!['personal-form','progress-form'].includes(f.id))return;
  e.preventDefault();const fd=new FormData(f),v=k=>String(fd.get(k)??'');
  try{
   if(f.id==='progress-form')finish(setGoalProgress(current(),today(),f.dataset.id,Number(v('value'))));
   else if(editing)finish(revisePersonalTask(current(),today(),editing.id,{title:v('title'),due:v('due')||null}));
   else finish(createPersonalTask(current(),today(),{id:crypto.randomUUID(),type:kind,title:v('title'),due:v('due')||null,steps:v('steps').split(/\r?\n/).map(x=>x.trim()).filter(Boolean),plan:fd.has('plan'),target:Number(v('target')),unit:v('unit')}));
  }catch(err){report(err)}
 };
 if(action==='add')showForm(id);
 else{
  const t=(current().personalTasks??[]).find(t=>t.id===id);
  if(!t)throw Error('This task is no longer available.');
  if(action==='progress'&&t.type==='goal')showProgress(t);
  else showForm(t.type,t);
 }
}
