import {validDate} from './calendar.mjs';
import {shiftDate} from './progression.mjs';
const closure=/\b(no school|school closed|schools closed|holiday|winter break|spring break|summer break|school closure|day off|staff development|professional development)\b/i;
const dateValue=raw=>/^\d{8}$/.test(raw)?raw.slice(0,4)+'-'+raw.slice(4,6)+'-'+raw.slice(6):null;
export function parseCalendarFeed(text,today){
 if(typeof text!=='string'||text.length>1000000||!text.includes('BEGIN:VCALENDAR'))throw Error('Invalid or oversized iCalendar feed.');
 const events=text.replace(/\r?\n[ \t]/g,'').split(/BEGIN:VEVENT\r?\n/).slice(1),dates=new Set(),end=shiftDate(today,370);let skipped=0;
 for(const event of events){
  const body=event.split('END:VEVENT')[0],summary=body.match(/^SUMMARY(?:;[^:]*)?:(.*)$/m)?.[1]??'';
  if(!closure.test(summary))continue;
  const start=dateValue(body.match(/^DTSTART(?:;[^:]*)?:(\d{8})\s*$/m)?.[1]??''),stop=dateValue(body.match(/^DTEND(?:;[^:]*)?:(\d{8})\s*$/m)?.[1]??'')??(start&&shiftDate(start,1));
  if(!validDate(start)||!validDate(stop)||stop<=start||/^RRULE:/m.test(body)){skipped++;continue}
  for(let d=start<today?today:start;d<stop&&d<=end;d=shiftDate(d,1))dates.add(d);
 }
 return {dates:[...dates].sort(),note:skipped?'Recurring or timed closures were skipped. Add them manually if needed.':'Only recognizable all-day school closures within the next year are suggested.'};
}
export async function readCalendarFeed(value,today,fetcher=fetch){
 const url=new URL(value.replace(/^webcal:/i,'https:'));if(url.protocol!=='https:'||url.username||url.password)throw Error('Use a public HTTPS calendar feed.');
 const res=await fetcher(url.href,{credentials:'omit',referrerPolicy:'no-referrer'});if(!res.ok)throw Error('Calendar feed could not be loaded.');
 return parseCalendarFeed(await res.text(),today);
}
