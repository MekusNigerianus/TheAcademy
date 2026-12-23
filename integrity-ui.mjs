// UI for today's drill verification. Uses the existing app dialog and state.
import {esc,arrow,field,textInput,timeLabel,formatTime} from './ui.mjs';
import {verification,entry,required,needsWindow,datePaused} from './integrity.mjs';
import {integrityAction} from './state.mjs';
const timers=new Map();
export const currentTime=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
export function drillRow(s,date,r){
 const day=s.days[date],a=entry(day,r.id),v=verification(r),done=!!day?.done?.[r.id],disabled=datePaused(s,date)||a.neutral;
 const label=esc(r.label),id=esc(r.id);
 if(v.method==='self')return '<label class="drill"><input id="drill-'+id+'" type="checkbox" data-drill="'+id+'" '+(done?'checked':'')+' '+(disabled?'disabled':'')+'><span class="label">'+label+(r.time?' <small>'+timeLabel(r.time)+'</small>':'')+'</span><small>'+(s.mastered[r.id]?'Mastered':esc(r.stat))+'</small></label>';
 const detail=a.neutral?'Not counted':a.pending?'Waiting for a coach check':v.method==='time'?(a.minutes??0)+' / '+v.target+' min':v.method==='steps'?(a.steps??[]).filter(Boolean).length+' / '+v.steps.length+' steps':done?'Done':required(r)?'Coach confirmation':'Self check';
 const action=a.pending||done?'Edit':v.method==='time'?'Log time':v.method==='steps'?'Steps':required(r)?'Ready':'Done';
 return '<div class="integrity-row '+(done?'integrity-done':'')+'"><div><h3>'+label+'</h3><small>'+esc(detail)+(r.time?' · '+timeLabel(r.time):'')+(s.mastered[r.id]?' · Mastered':'')+'</small></div>'+arrow(action,'data-integrity-drill="'+id+'" aria-label="'+esc(action+' '+r.label)+'" '+(disabled?'disabled ':'')+(!done&&!a.pending?'class="primary"':''))+'</div>';
}
export function tickIntegrityTimer(){
 const el=document.querySelector('#integrity-timer');if(!el)return;
 const end=timers.get(el.dataset.key);if(end===undefined)return;
 const left=Math.max(0,Math.ceil((end-Date.now())/1000));el.textContent=left?formatTime(left):'TIME!';
}
const buttons=(...items)=>'<div class="integrity-actions">'+items.join('')+'</div>';
const btn=(t,a,primary=false)=>arrow(esc(t),'data-integrity-action="'+a+'"'+(primary?' class="primary"':''));
const meter=(n,total)=>'<div class="progress-track" role="progressbar" aria-label="Milestone progress" aria-valuemin="0" aria-valuemax="'+total+'" aria-valuenow="'+n+'"><div class="progress-fill" style="width:'+n/total*100+'%"></div></div>';
export function openIntegrity(ctx,id){
 const {modal,getState,commit,render,close,date:dateNow,stage,showStatus}=ctx,date=dateNow();
 const rule=()=>getState().days[date]?.drills?.find(r=>r.id===id);
 const record=()=>entry(getState().days[date],id);
 let session=true;
 const alive=()=>session&&dateNow()===date&&!datePaused(getState(),date)&&!!rule();
 const finish=()=>{session=false;close();render()};
 function act(action,value){if(!alive()){finish();showStatus('The training day changed. Please try again.');return false}commit(integrityAction(getState(),date,id,action,{value,at:Date.now()}));return true}
 function show(body){modal.innerHTML='<section class="integrity-dialog"><h2>'+esc(rule().label)+'</h2>'+body+'</section>';if(!modal.open)modal.showModal()}
 function display(skipWindow=false){
  if(!alive()){finish();return}
  const r=rule(),v=verification(r),a=record(),done=!!getState().days[date]?.done[id];
  if(!skipWindow&&needsWindow(getState().days[date],r,currentTime())){
   show('<p>It’s outside your usual '+timeLabel(v.window[0])+'–'+timeLabel(v.window[1])+' time. Did your plans change?</p>'+buttons(btn('Done earlier','window',true),btn('Routine changed','window'),btn('Not yet','close')));return;
  }
  if(v.method==='self'){act('claim');finish();return}
  if(v.method==='coach'){
   if(done||a.pending){show('<p>'+(a.pending?'You’ve asked for a check. You can change your mind.':'You marked this done.')+'</p>'+buttons(btn('Keep it','close',true),btn('Undo','undo')));return}
   if(!required(r)){act('claim');finish();return}
   show('<p>Finished? Ask your coach to check it when they have a moment.</p><p class="muted">You can move on while you wait.</p>'+buttons(btn('Ready for coach','claim',true),btn('Not yet','close')));return;
  }
  if(v.method==='time'){
   const key=date+':'+id;
   for(const k of timers.keys())if(!k.startsWith(date+':'))timers.delete(k);
   show('<p>How much time did you actually spend? Aim for '+v.target+' minutes.</p>'+(stage()>=3?'<div class="integrity-timer-display" id="integrity-timer" data-key="'+esc(key)+'">'+v.target+':00</div>'+buttons(btn('Start timer','timer-start'),btn('Stop timer','timer-stop'))+'<p class="muted">Timer is optional. It never logs minutes by itself.</p>':'')+'<form data-integrity-minutes>'+field('Total minutes today',textInput('minutes',a.minutes??0,'type="number" min="0" max="1440" step="1" required'))+'<div class="integrity-actions"><button type="submit" class="primary">Save total</button>'+btn('Cancel','close')+'</div></form>');tickIntegrityTimer();return;
  }
  show(meter((a.steps??[]).filter(Boolean).length,v.steps.length)+'<p>Check each step when you’ve finished it.</p><div class="integrity-step-list">'+v.steps.map((st,i)=>'<label class="drill"><input type="checkbox" data-integrity-step="'+i+'" '+(a.steps?.[i]?'checked':'')+'><span class="label">'+esc(st)+'</span></label>').join('')+'</div><div class="integrity-actions"><button type="button" class="primary" data-integrity-action="finish" '+(v.steps.every((_,i)=>a.steps?.[i])?'':'disabled')+'>'+(done?'Done':'All finished')+'</button>'+btn('Close','close')+'</div>');
 }
 modal.addEventListener('close',()=>{session=false},{once:true});
 modal.onclick=e=>{
  if(!session)return;const b=e.target.closest('[data-integrity-action]');if(!b||b.disabled)return;
  const a=b.dataset.integrityAction;
  if(a==='close'){finish();return}
  if(!alive()){finish();showStatus('The training day changed. Please try again.');return}
  try{
   if(a==='window'){if(act('window'))display(true);return}
   if(a==='timer-start'||a==='timer-stop'){
    const v=verification(rule()),key=date+':'+id;if(a==='timer-start'){timers.set(key,Date.now()+v.target*60000);tickIntegrityTimer()}else{timers.delete(key);modal.querySelector('#integrity-timer').textContent=v.target+':00'}return
   }
   if(a==='claim'||a==='undo'||a==='finish'){if(act(a))finish()}
  }catch(err){showStatus(err.message)}
 };
 modal.onchange=e=>{
  if(!session||e.target.dataset.integrityStep===undefined)return;
  try{const i=Number(e.target.dataset.integrityStep);if(act('step',i)){render();display(true);modal.querySelector('[data-integrity-step="'+i+'"]')?.focus({preventScroll:true})}}catch(err){showStatus(err.message)}
 };
 modal.onsubmit=e=>{
  if(!session||!e.target.hasAttribute('data-integrity-minutes'))return;e.preventDefault();
  try{const v=Number(new FormData(e.target).get('minutes'));if(act('minutes',v))finish()}catch(err){showStatus(err.message)}
 };
 display();
}
