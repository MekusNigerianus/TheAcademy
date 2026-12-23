import {stage} from './engine.mjs';
export function elapsedDays(start,date){
 return Math.max(0,Math.round((Date.parse(date+'T12:00:00Z')-Date.parse(start+'T12:00:00Z'))/86400000));
}
export function activeStage(s,date){return stage(elapsedDays(s.started,date),Math.max(s.stageOverride??0,s.announcedStage??1))}
const unlocks={2:'Homework Helper',3:'Focus Timer and Team Talk',4:'Plan Ahead'};
// Keep unseen celebrations ordered and persistent. Opening a new day never
// displays a pile of overlays or repeats a previously acknowledged unlock.
export function reconcileStages(s,date){
 const current=activeStage(s,date),seen=s.announcedStage??1;
 if(current<=seen)return s;
 const next=structuredClone(s);next.celebrations??=[];
 for(let i=seen+1;i<=current;i++)next.celebrations.push({id:'stage-'+i,kind:'stage',stage:i,title:unlocks[i]});
 next.announcedStage=current;
 return next;
}
export function nextCelebration(s){return s.celebrations?.[0]??null}
export function dismissCelebration(s,id){
 if(nextCelebration(s)?.id!==id)return s;
 const next=structuredClone(s);next.celebrations.shift();return next;
}
