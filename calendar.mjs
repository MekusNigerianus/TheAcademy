// Calendar date keys are local dates, not UTC timestamps.
export function validDate(date){
 return typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date+'T12:00:00Z'))&&new Date(date+'T12:00:00Z').toISOString().slice(0,10)===date;
}
export function weekday(date){return new Date(date+'T12:00:00Z').getUTCDay()}
export function isSchoolDay(s,date){
 if(!validDate(date))return false;
 const school=s.school??{};
 if(school.daysOff?.includes(date)||school.feedDaysOff?.includes(date))return false;
 if(school.firstDay&&date<school.firstDay||school.lastDay&&date>school.lastDay)return false;
 if(Object.hasOwn(s.schoolDays??{},date))return !!s.schoolDays[date];
 return ![0,6].includes(weekday(date));
}
export function earlyDismissal(s,date){return isSchoolDay(s,date)?s.school?.earlyDismissals?.[date]??null:null}
export function eventsOn(s,date){
 if(!validDate(date))return [];
 return (s.events??[]).filter(event=>event.days.includes(weekday(date))&&(!event.schoolOnly||isSchoolDay(s,date))).sort((a,b)=>a.time.localeCompare(b.time)||a.label.localeCompare(b.label));
}

// Legacy routines have no weekday list; snapshots retain the schedule in force.
export function normalizeDays(days){
 if(days===undefined||days===null)return undefined;
 if(!Array.isArray(days)||!days.length||days.length>7||!days.every(d=>Number.isInteger(d)&&d>=0&&d<=6))throw Error('Choose at least one valid day.');
 return [...new Set(days)].sort((a,b)=>a-b);
}
export function routineApplies(s,r,date){
 return validDate(date)&&(!r.days||r.days.includes(weekday(date)))&&(!r.schoolOnly||isSchoolDay(s,date));
}
