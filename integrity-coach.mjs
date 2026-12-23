import {esc,arrow,field,textInput,selectInput,check} from './ui.mjs';
import {METHODS,verification,methodLabel,entry,required,weeklySignal,datePaused} from './integrity.mjs';
import {mondayOf} from './matches.mjs';
import {shiftDate} from './progression.mjs';
import {progress} from './state.mjs';
const explain={self:'The child checks the drill when done. Best for everyday habits.',time:'Log the total time actually spent. The timer is optional; it does not prove activity or award XP.',steps:'Check meaningful steps, then confirm the complete outcome. No XP per step.',coach:'Use a shared check-in, not surveillance. Review-only is the default.'};
export function integrityMethodFields(method,v={}){
 return '<p class="integrity-explain">'+esc(explain[method])+'</p>'+(method==='time'?field('Target minutes',textInput('target',v.target??15,'type="number" min="1" max="120" required')):method==='steps'?field('Two to five steps (one per line)','<textarea name="steps" rows="4" required>'+esc((v.steps??['Get ready','Finish task']).join('\n'))+'</textarea>'):method==='coach'?field('Coach role',selectInput('mode',[['review','Review only (recommended)'],['required','Confirmation required']],v.mode??'review'))+'<p class="muted">Review-only counts immediately. Confirmation-required counts after a same-day check. An unanswered request is neutral at day close, with no XP. Choose at most two required drills.</p>':'');
}
export function integritySettings(state,index){
 const r=state.routines[index],v=verification(r);
 return '<div class="integrity-coach-grid"><section class="panel"><h2>Choose a drill</h2><div class="integrity-coach-list">'+state.routines.map((x,i)=>arrow(esc(x.label)+'<small>'+esc(methodLabel(x))+'</small>','data-action="integrity-select" data-index="'+i+'" aria-pressed="'+(i===index)+'"')).join('')+'</div></section><section class="panel">'+(r?'<h2>'+esc(r.label)+'</h2><p class="muted">Agree the approach together. Changes apply tomorrow if today’s training has begun.</p><form data-parent-form="integrity" class="integrity-coach-fields">'+field('Completion method',selectInput('method',METHODS,v.method))+'<div data-integrity-method>'+integrityMethodFields(v.method,v)+'</div>'+check('window','Use a usual time window',!!v.window)+'<div class="integrity-window-fields" data-integrity-window '+(v.window?'':'hidden')+'>'+field('From',textInput('windowStart',v.window?.[0]??'19:30','type="time"'))+field('To',textInput('windowEnd',v.window?.[1]??'21:00','type="time"'))+'</div><p class="muted">Outside this window, ask whether it happened earlier or the routine changed. No penalty.</p><button class="primary" type="submit">Save review settings</button></form>':'<p>Add a drill in Routines first.</p>')+'</section></div>';
}
export function settingsFromForm(form){
 const method=String(form.get('method')),v={method};
 if(method==='time')v.target=Number(form.get('target'));
 if(method==='steps')v.steps=String(form.get('steps')??'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(method==='coach')v.mode=String(form.get('mode'));
 if(form.has('window'))v.window=[String(form.get('windowStart')),String(form.get('windowEnd'))];
 return v;
}
export function coachCheckins(s,date){
 const d=s.days[date],paused=datePaused(s,date),items=(d?.drills??[]).filter(r=>entry(d,r.id).pending||entry(d,r.id).review==='open'),p=progress(s,date);
 return '<div class="integrity-coach-grid"><section class="panel"><h2>Today’s check-ins</h2><p class="muted">Review together when convenient.</p>'+(items.length?items.map(r=>{const pending=entry(d,r.id).pending;return '<div class="integrity-coach-item"><h3>'+esc(r.label)+'</h3><p>'+(pending?'Ready for confirmation · Not yet counted':'Completed · Already counted')+'</p><div class="integrity-actions">'+(pending?arrow('Confirm','data-action="integrity-confirm" data-id="'+esc(r.id)+'" class="primary" '+(paused?'disabled':''))+arrow('Not yet','data-action="integrity-not-yet" data-id="'+esc(r.id)+'" '+(paused?'disabled':'')):arrow('Mark reviewed','data-action="integrity-review" data-id="'+esc(r.id)+'" class="primary" '+(paused?'disabled':'')))+'</div></div>'}).join(''):'<p>No check-ins remaining.</p>')+'</section><section class="panel"><h2>Today’s progress</h2><strong>'+p.done+' / '+p.total+' drills</strong><p>Review-only never blocks progress. If a required check cannot happen today, the unanswered request closes neutral.</p><p class="muted">A timer, checkbox or fast log is not independent proof.</p></section></div>';
}
export function coachWeekly(s,date){
 const monday=mondayOf(date),current=weeklySignal(s,monday,date),previous=weeklySignal(s,shiftDate(monday,-7),date);
 const signal=(label,n)=>'<div class="integrity-signal"><h3>'+label+'</h3><p>'+(n>=3?'Several drills were logged close together on '+n+' days. This may simply mean activities were logged together after completion.':'No repeated logging pattern to discuss.')+'</p></div>';
 return '<div class="integrity-coach-grid"><section class="panel"><h2>Weekly review</h2><p class="muted">Local only. No additional data is sent.</p>'+signal('This week',current)+signal('Last week',previous)+'<div class="integrity-signal"><h3>Ask, do not assume</h3><p>“What made the routine easier this week? Is there anything we can change?”</p></div></section><section class="panel"><h2>What stays private</h2><p>Only repeated patterns appear here (three or more days with at least three distinct logged drills within 30 seconds). No exact-timestamp feed.</p><p>No photos, camera, microphone, location checks or device usage monitoring. No automatic score adjustment.</p><p>Explain the check-in and its purpose to the child. The coach is a teammate.</p>'+(datePaused(s,date)?'<p class="notice">The device date is earlier than the last training day. Check the date; scoring stays paused until corrected.</p>':'')+'</section></div>';
}
