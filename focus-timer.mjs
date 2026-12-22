// Absolute-time countdown survives backgrounding. No XP, auto-restart or alerts.
export function startTimer(minutes,now){
 if(![10,15,20].includes(minutes)||!Number.isFinite(now))throw Error('Choose 10, 15 or 20 minutes.');
 return {status:'running',endsAt:now+minutes*60000,extended:false};
}
export function updateTimer(timer,now){
 if(timer?.status==='running'&&now>=timer.endsAt)return {...timer,status:'time'};
 return timer;
}
export function remainingSeconds(timer,now){
 return timer?.status==='running'?Math.max(0,Math.ceil((timer.endsAt-now)/1000)):0;
}
export function extendTimer(timer,now){
 const current=updateTimer(timer,now);
 if(current?.status!=='time'||current.extended)return current;
 return {...current,status:'running',endsAt:now+300000,extended:true};
}
export function finishTimer(timer){return timer?{...timer,status:'finished'}:null}
