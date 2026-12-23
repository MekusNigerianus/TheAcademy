// Standalone design review. Never reads/writes live Academy data.
import {esc,field,textInput,selectInput,check,groups,timeLabel,formatTime} from '../ui.mjs';
import {STATS,rating} from '../engine.mjs';
import {renderHero,HAIR} from './hero.mjs';
import {DEFAULT_HERO,normalizeHero,renderOptions} from './hero-options.mjs';
import {environmentURL} from '../art/environments.mjs';
import {METHODS,sample,record,score,act,outsideWindow,weeklySignal} from './integrity-model.mjs';
const root=document.querySelector('#screen'),modal=document.querySelector('#modal');
const isCoach=new URLSearchParams(location.search).get('view')==='coach';
let s=sample(isCoach),configs=structuredClone(s.routines),open=new Set(['After school','Evening']),selected='piano',coachTab='routines',reminder=false,active=null,timerEnd=0,timerTotal=0,settingsMessage='';
const art=normalizeHero({...DEFAULT_HERO,style:'soft',hair:'Twists',skin:'Bronze',kit:'Ocean'},HAIR,0);
const hero=(id,background=true)=>renderHero({...renderOptions(art),id,background});
const rule=id=>s.routines.find(r=>r.id===id);
const config=id=>configs.find(r=>r.id===id);
const methodName=r=>METHODS.find(([m])=>m===r.method)?.[1]??'Self check';
const modeName=r=>r.method==='coach'?(r.mode==='required'?'Confirmation required':'Review only'):methodName(r);
const btn=(label,attrs='',primary=false)=>'<button type="button" '+attrs+(primary?' class="primary"':'')+'>'+esc(label)+'</button>';
const meter=(n,t)=>'<div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="'+t+'" aria-valuenow="'+n+'"><div class="progress-fill" style="width:'+(t?n/t*100:0)+'%"></div></div>';
function row(r){
 const a=record(s,r.id);
 if(r.method==='self')return '<div class="integrity-row"><label class="drill"><input type="checkbox" data-self="'+r.id+'" '+(a.done?'checked':'')+'><span class="label">'+esc(r.label)+'</span></label><small>'+ (r.mastered?'Mastered':r.stat)+'</small></div>';
 const detail=a.pending?'Waiting for a coach check':r.method==='time'?(a.minutes??0)+' / '+r.target+' min':r.method==='steps'?(a.steps??[]).filter(Boolean).length+' / '+r.steps.length+' steps':a.done?'Done':r.mode==='required'?'Coach confirmation':'Self check';
 const action=a.pending?'Edit':a.done?'Edit':r.method==='time'?'Log time':r.method==='steps'?'Steps':r.mode==='required'?'Ready':'Done';
 return '<div class="integrity-row '+(a.done?'done':'')+'"><div><h3>'+esc(r.label)+'</h3><small>'+esc(detail)+'</small></div>'+btn(action,'data-drill="'+r.id+'" aria-label="'+esc(action+' '+r.label)+'"',!a.done&&!a.pending)+'</div>';
}
function child(){
 const p=score(s);
 return '<section class="hero-banner"><div class="scene"><img src="'+environmentURL('Academy')+'" alt=""></div><div class="banner-copy"><p class="kicker">Training camp</p><h1>Ready to train?</h1><p>Small steps. Stronger habits.</p></div><div class="banner-hero">'+hero('int-banner',false)+'</div></section><div class="two-column integrity-layout"><div class="cards"><section class="panel"><div class="section-title"><h2>Today’s drills</h2><strong id="score">'+p.done+' / '+p.total+'</strong></div>'+meter(p.done,p.total)+'<p class="'+(p.won?'complete':'muted')+'">'+(p.won?'Training complete! Enjoy your day.':'A win takes 70% of your drills.')+'</p>'+(p.pending?'<p class="pending-note">'+p.pending+' waiting for a coach check. Carry on with your day.</p>':'')+'</section>'+groups.map(g=>{const rs=s.routines.filter(r=>r.group===g);return '<details data-group="'+g+'" '+(open.has(g)?'open':'')+'><summary><strong>'+g+'</strong><span>'+rs.filter(r=>record(s,r.id).done).length+'/'+rs.length+'</span></summary>'+rs.map(row).join('')+'</details>'}).join('')+'</div><div class="cards"><section class="panel hero-card"><div class="portrait">'+hero('int-card')+'</div><div><p class="kicker">Midfielder</p><div class="rating">'+p.ovr+' OVR</div><div class="ratings">'+STATS.map(k=>'<div class="stat-number">'+Math.round(rating(p.xp[k]))+' <small>'+k+'</small></div>').join('')+'</div></div></section><section class="panel"><h2>My tasks</h2><p class="hint">Personal reminders · No XP</p><label class="drill"><input type="checkbox" id="reminder" '+(reminder?'checked':'')+'><span class="label">Return library book</span></label></section><section class="panel"><h2>Schedule</h2><span class="pill">4:30 PM · Soccer practice</span></section><section class="panel"><h2>Today’s weather</h2><p>56°F · Light cloud.</p></section></div></div>';
}
function coachSettings(){
 const r=config(selected);
 return '<div class="coach-grid"><section class="panel"><h2>Choose a drill</h2><div class="coach-list">'+configs.map(x=>'<button type="button" data-select="'+x.id+'" aria-pressed="'+(x.id===selected)+'">'+esc(x.label)+'<small>'+esc(modeName(x))+'</small></button>').join('')+'</div></section><section class="panel"><h2>'+esc(r.label)+'</h2><p class="hint">Agree the approach together. Changes apply to future drills in the live design.</p><form id="settings" class="coach-fields">'+field('Completion method',selectInput('method',METHODS,r.method))+'<p class="explain" id="method-help"></p><div id="method-fields"></div>'+check('window','Use a usual time window',!!r.window)+'<div class="window-fields" id="window-fields">'+field('From',textInput('start',r.window?.[0]??'19:30','type="time"'))+field('To',textInput('end',r.window?.[1]??'21:00','type="time"'))+'</div><p class="hint">Outside this window, ask once whether it happened earlier or the routine changed. No penalty.</p><button class="primary" type="submit">Save review settings</button><p role="status" class="success">'+esc(settingsMessage)+'</p></form></section></div>';
}
function methodFields(){
 const f=document.querySelector('#settings');if(!f)return;
 const m=f.elements.method.value,r=config(selected);
 const help={self:'The child checks the drill when it is done. Best for everyday habits.',time:'Log the total time actually spent. The timer is optional; it does not prove activity or award XP.',steps:'Check meaningful steps, then confirm the complete outcome. No XP per step.',coach:'Use a shared check-in, not surveillance. Review-only is the default.'};
 document.querySelector('#method-help').textContent=help[m];
 document.querySelector('#method-fields').innerHTML=m==='time'?field('Target minutes',textInput('target',r.target??15,'type="number" min="1" max="120" required')):m==='steps'?field('Two to five steps (one per line)','<textarea name="steps" rows="4" required>'+esc((r.steps??['Get ready','Finish task']).join('\n'))+'</textarea>'):m==='coach'?field('Coach role',selectInput('mode',[['review','Review only (recommended)'],['required','Confirmation required']],r.mode??'review'))+'<p class="hint">Review-only counts immediately. Confirmation-required counts after a same-day check. If the coach is unavailable, an unanswered request is neutral at day close, with no XP.</p>':'';
 document.querySelector('#window-fields').hidden=!f.elements.window.checked;
}
function checkins(){
 const list=s.routines.filter(r=>r.method==='coach'&&(record(s,r.id).pending||record(s,r.id).review==='open'));
 return '<div class="coach-grid"><section class="panel"><h2>Today’s check-ins</h2><p class="hint">Fictional sample. Review together when convenient.</p>'+ (list.length?list.map(r=>'<div class="coach-item"><h3>'+esc(r.label)+'</h3><p>'+ (record(s,r.id).pending?'Ready for confirmation · Not yet counted':'Completed · Already counted')+'</p><div class="dialog-actions">'+(record(s,r.id).pending?btn('Confirm','data-confirm="'+r.id+'"',true)+btn('Not yet','data-notyet="'+r.id+'"'):btn('Mark reviewed','data-reviewed="'+r.id+'"',true))+'</div></div>').join(''):'<p class="complete">No check-ins remaining.</p>')+'</section><section class="panel quick-info"><h2>Today’s progress</h2><strong id="score">'+score(s).done+' / '+score(s).total+' drills</strong>'+meter(score(s).done,score(s).total)+'<p>Review-only never blocks the child’s progress. If a required check cannot happen today, the unanswered request closes neutral.</p><p class="hint">A timer, checkbox or fast log is not independent proof.</p></section></div>';
}
function weekly(){
 const signal=weeklySignal([{quickBatch:true},{quickBatch:true},{quickBatch:true},{quickBatch:false}]);
 return '<div class="coach-grid"><section class="panel"><h2>Weekly review</h2><p class="hint">Illustrative local summary · No additional data is sent.</p><div class="signal"><h3>Logging pattern</h3><p>'+(signal==='conversation'?'Several drills were logged close together on 3 days.':'No pattern to discuss.')+'</p><p class="hint">This may simply mean the child logged finished activities all at once.</p></div><div class="signal"><h3>Ask, do not assume</h3><p>“What made the routine easier this week? Is there anything we can change?”</p></div></section><section class="panel quick-info"><h2>What stays private</h2><p>Only a repeated pattern appears here, not an exact-timestamp feed.</p><p>No photographs, location checks, camera, mic or device usage monitoring. No automatic score adjustment.</p><p>Explain the check-in and its purpose to the child. The coach is a teammate.</p></section></div>';
}
function coach(){
 return '<div class="coach-shell"><div class="coach-title"><p class="kicker">Coach area · Design preview</p><h1>Training integrity</h1><p>Choose a level of support that fits each drill.</p></div><div class="coach-tabs">'+[['routines','Routine settings'],['checkins','Coach check-ins'],['weekly','Weekly review']].map(([k,t])=>btn(t,'data-tab="'+k+'" aria-pressed="'+(coachTab===k)+'"')).join('')+'</div>'+ (coachTab==='routines'?coachSettings():coachTab==='checkins'?checkins():weekly())+'</div>';
}
function render(){root.innerHTML=isCoach?coach():child();if(isCoach&&coachTab==='routines')methodFields()}
function show(title,body){modal.innerHTML='<h2 id="dialog-title">'+esc(title)+'</h2>'+body;if(!modal.open)modal.showModal();}
const close=()=>{if(modal.open)modal.close();active=null;render()};
const apply=(id,kind,value)=>{s=act(s,id,kind,value)};
function openDrill(id,skipWindow=false){
 const r=rule(id),a=record(s,id);active=id;
 if(!skipWindow&&!a.done&&!a.pending&&outsideWindow(r,'18:00')){
  show(r.label,'<p>It’s earlier than your usual '+timeLabel(r.window[0])+'–'+timeLabel(r.window[1])+' time. Did your plans change?</p><div class="dialog-actions">'+btn('Done earlier','data-window="earlier"',true)+btn('Routine changed','data-window="changed"')+btn('Not yet','data-close')+'</div>');return;
 }
 if(r.method==='coach'){
  if(a.done||a.pending){show(r.label,'<p>'+ (a.pending?'You’ve asked for a check. You can change your mind.':'You marked this done.')+'</p><div class="dialog-actions">'+btn('Keep it','data-close',true)+btn('Undo','data-undo')+'</div>');return}
  if(r.mode==='review'){apply(id,'claim');close();return}
  show(r.label,'<p>Finished? Ask your coach to check it when they have a moment.</p><p class="hint">You can move on while you wait.</p><div class="dialog-actions">'+btn('Ready for coach','data-claim',true)+btn('Not yet','data-close')+'</div>');return;
 }
 if(r.method==='time'){
  show(r.label,'<p>How much time did you actually practise? Aim for '+r.target+' minutes.</p><div class="timer-display" id="timer">'+(timerEnd?'…':r.target+':00')+'</div><div class="timer-line">'+btn('Start timer','data-timer-start')+btn('Stop timer','data-timer-stop')+'</div><p class="hint">Timer is optional. It never logs minutes by itself.</p><form id="minutes-form">'+field('Total minutes today',textInput('minutes',a.minutes??0,'type="number" min="0" max="1440" step="1" required'))+'<div class="dialog-actions"><button type="submit" class="primary">Save total</button>'+btn('Cancel','data-close')+'</div></form>');tick();return;
 }
 if(r.method==='steps'){
  show(r.label,meter((a.steps??[]).filter(Boolean).length,r.steps.length)+'<p>Check each step when you’ve finished it.</p><div class="step-list">'+r.steps.map((st,i)=>'<label class="drill"><input type="checkbox" data-step="'+i+'" '+(a.steps?.[i]?'checked':'')+'><span class="label">'+esc(st)+'</span></label>').join('')+'</div><div class="dialog-actions"><button type="button" class="primary" data-finish '+(r.steps.every((_,i)=>a.steps?.[i])?'':'disabled')+'>'+ (a.done?'Done':'All finished')+'</button>'+btn('Close','data-close')+'</div>');
 }
}
function tick(){const el=document.querySelector('#timer');if(!el||!timerEnd)return;const left=Math.max(0,Math.ceil((timerEnd-Date.now())/1000));el.textContent=left?formatTime(left):'TIME!'}
setInterval(tick,250);
root.addEventListener('toggle',e=>{if(e.target.dataset.group){const g=e.target.dataset.group;if(e.target.open)open.add(g);else open.delete(g)}},true);
root.addEventListener('change',e=>{
 const t=e.target;
 if(t.dataset.self){apply(t.dataset.self,t.checked?'claim':'undo');render()}
 else if(t.id==='reminder')reminder=t.checked;
 else if(t.name==='method')methodFields();
 else if(t.name==='window')document.querySelector('#window-fields').hidden=!t.checked;
});
root.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.drill)openDrill(d.drill);
 if(d.tab){coachTab=d.tab;render()}
 if(d.select){selected=d.select;settingsMessage='';render()}
 if(d.confirm||d.notyet||d.reviewed){apply(d.confirm??d.notyet??d.reviewed,d.confirm?'confirm':d.notyet?'not-yet':'review');render()}
});
root.addEventListener('submit',e=>{
 if(e.target.id!=='settings')return;e.preventDefault();
 const f=new FormData(e.target),r=config(selected),m=f.get('method');const next={...r,method:m};
 if(m==='time')next.target=Number(f.get('target'));
 if(m==='steps'){next.steps=String(f.get('steps')).split('\n').map(t=>t.trim()).filter(Boolean);if(next.steps.length<2||next.steps.length>5){settingsMessage='Enter 2 to 5 steps.';e.target.querySelector('[role=status]').textContent=settingsMessage;return}}
 if(m==='coach')next.mode=f.get('mode');
 next.window=f.has('window')?[f.get('start'),f.get('end')]:undefined;
 // Preview settings change future configuration only, without recalculating the sample day.
 configs=configs.map(x=>x.id===r.id?next:x);settingsMessage='Saved in this preview.';render();
});
modal.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||!active)return;const d=b.dataset;
 if('close'in d){close();return}
 if('window'in d){openDrill(active,true);return}
 if('claim'in d){apply(active,'claim');close();return}
 if('undo'in d){apply(active,'undo');close();return}
 if('finish'in d){apply(active,'finish');close();return}
 if('timerStart'in d){timerTotal=rule(active).target;timerEnd=Date.now()+timerTotal*60000;tick()}
 if('timerStop'in d){timerEnd=0;document.querySelector('#timer').textContent=rule(active).target+':00'}
});
modal.addEventListener('change',e=>{
 if(e.target.dataset.step!==undefined&&active){apply(active,'step',Number(e.target.dataset.step));const r=rule(active),a=record(s,active);modal.querySelector('[data-finish]').disabled=!r.steps.every((_,i)=>a.steps?.[i]);modal.querySelector('[data-finish]').textContent=a.done?'Done':'All finished';modal.querySelector('.progress-track').setAttribute('aria-valuenow',(a.steps??[]).filter(Boolean).length);modal.querySelector('.progress-fill').style.width=(a.steps??[]).filter(Boolean).length/r.steps.length*100+'%'}
});
modal.addEventListener('submit',e=>{if(e.target.id==='minutes-form'&&active){e.preventDefault();apply(active,'minutes',Number(new FormData(e.target).get('minutes')));close()}});
modal.addEventListener('cancel',e=>{e.preventDefault();close()});
render();
