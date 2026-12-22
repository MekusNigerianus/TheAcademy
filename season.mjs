import {shiftDate} from './progression.mjs';
import {validDate} from './calendar.mjs';
export function reconcileSeason(s,date){
 const current=s.season??{},start=validDate(current.startDate)?current.startDate:s.started;
 const end=validDate(current.endDate)?current.endDate:shiftDate(start,89);
 // Retain XP, mastery, cosmetics, stage and lifetime match records.
 if(date>end){
  const next=structuredClone(s);next.seasonHistory??=[];
  next.seasonHistory.push({name:current.name??'Training camp',startDate:start,endDate:end});
  next.season={...current,name:'New season',startDate:date,endDate:shiftDate(date,89)};
  return next;
 }
 if(current.startDate===start&&current.endDate===end&&current.name)return s;
 return {...s,season:{...current,name:current.name??'Training camp',startDate:start,endDate:end}};
}
