import {eventsOn,validDate} from './calendar.mjs';
import {shiftDate} from './progression.mjs';
const escapeText=text=>String(text).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
const compact=d=>d.replaceAll('-','');
const localTime=(date,time)=>compact(date)+'T'+time.replace(':','')+'00';
function fold(line){
 // iCalendar uses 75-octet content lines; count UTF-8 bytes rather than UTF-16.
 let result='',length=0;const encoder=new TextEncoder();
 for(const c of line){const n=encoder.encode(c).length;if(length+n>75){result+='\r\n ';length=1}result+=c;length+=n}
 return result;
}
export function calendarExport(s,start,days=90){
 if(!validDate(start)||!Number.isInteger(days)||days<1||days>366)throw Error('Choose a valid calendar export period.');
 const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z'),lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Academy//Private schedule export//EN','CALSCALE:GREGORIAN'];
 for(let i=0;i<days;i++){const date=shiftDate(start,i);
  for(const event of eventsOn(s,date)){
   // Floating local start time. Events are individual dated reminders, so
   // known school holidays are excluded without relying on recurrence support.
   const [hour,minute]=event.time.split(':').map(Number),mins=hour*60+minute+15,endDate=mins>=1440?shiftDate(date,1):date,endTime=String(Math.floor(mins/60)%24).padStart(2,'0')+':'+String(mins%60).padStart(2,'0');
   lines.push('BEGIN:VEVENT','UID:'+compact(date)+'-'+event.id+'@academy.local','DTSTAMP:'+stamp,'DTSTART:'+localTime(date,event.time),'DTEND:'+localTime(endDate,endTime),'SUMMARY:'+escapeText(event.label),'BEGIN:VALARM','TRIGGER:-PT10M','ACTION:DISPLAY','DESCRIPTION:'+escapeText(event.label),'END:VALARM','END:VEVENT');
  }
 }
 return lines.map(fold).join('\r\n')+'\r\nEND:VCALENDAR\r\n';
}
