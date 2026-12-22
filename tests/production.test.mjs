import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCalendarFeed,readCalendarFeed} from '../school-feed.mjs';
import {reconcileSeason} from '../season.mjs';
import {fresh} from '../state.mjs';
import {esc,validAvatarDrawing,timeLabel} from '../ui.mjs';
test('season rolls forward once, retains mastery, XP and cosmetic history',()=>{
 const s={...fresh(),started:'2026-01-01',season:{name:'Training',startDate:'2026-01-01',endDate:'2026-03-31'},matches:{'2026-01-05':{won:true}},mastered:{wake:true},hero:{hair:'Mop'}};
 const n=reconcileSeason(s,'2026-04-01');
 assert.deepEqual(n.seasonHistory,[s.season]);assert.equal(n.season.endDate,'2026-06-29');
 assert.deepEqual(n.matches,s.matches);assert.deepEqual(n.mastered,s.mastered);assert.deepEqual(n.xp,s.xp);assert.equal(n.hero.hair,'Mop');assert.equal(reconcileSeason(n,'2026-04-01'),n);
});
test('calendar feed suggestions include all-day closures, exclude ordinary events and recurring closures',async()=>{
 const feed='BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:Winter break\nDTSTART;VALUE=DATE:20261224\nDTEND;VALUE=DATE:20261227\nEND:VEVENT\nBEGIN:VEVENT\nSUMMARY:Holiday concert\nDTSTART:20261221T180000Z\nEND:VEVENT\nBEGIN:VEVENT\nSUMMARY:Soccer practice\nDTSTART;VALUE=DATE:20261228\nEND:VEVENT\nBEGIN:VEVENT\nSUMMARY:No school\nDTSTART;VALUE=DATE:20261229\nRRULE:FREQ=WEEKLY\nEND:VEVENT\nEND:VCALENDAR';
 assert.deepEqual(parseCalendarFeed(feed,'2026-12-21').dates,['2026-12-24','2026-12-25','2026-12-26']);
 assert.match(parseCalendarFeed(feed,'2026-12-21').note,/skipped/);
 await assert.rejects(readCalendarFeed('http://example.test/feed','2026-12-21'),/HTTPS/);
 const result=await readCalendarFeed('https://example.test/feed','2026-12-21',async(url,opts)=>{assert.equal(opts.credentials,'omit');return {ok:true,text:async()=>feed}});
 assert.equal(result.dates.length,3);
});
test('UI escapes private labels and accepts only bounded PNG avatar data',()=>{
 assert.equal(esc('<script>"&\'x</script>'),'&lt;script&gt;&quot;&amp;&#39;x&lt;/script&gt;');
 assert.equal(validAvatarDrawing('data:image/svg+xml,<svg/onload=alert(1)>'),false);
 assert.equal(validAvatarDrawing('data:image/png;base64,AAAA'),true);
 assert.equal(timeLabel('16:30'),'4:30 PM');
});
import {calendarExport} from '../calendar-export.mjs';
test('private calendar export excludes holidays for school-only activities, escapes labels and adds reminders',()=>{
 const s={...fresh(),events:[{id:'a',label:'Practice, review',days:[1,2],time:'16:30',schoolOnly:true},{id:'b',label:'Read',days:[2],time:'19:00'}],school:{daysOff:['2026-12-22']}};
 const ics=calendarExport(s,'2026-12-21',2);
 assert.match(ics,/DTSTART:20261221T163000/);assert.doesNotMatch(ics,/20261222T163000/);assert.match(ics,/20261222T190000/);
 assert.match(ics,/SUMMARY:Practice\\, review/);assert.match(ics,/TRIGGER:-PT10M/);
 assert.equal((ics.match(/BEGIN:VEVENT/g)||[]).length,2);
});
