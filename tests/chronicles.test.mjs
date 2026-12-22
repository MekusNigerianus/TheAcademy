import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,advanceDay} from '../state.mjs';
import {shiftDate} from '../progression.mjs';
import {chapterFor,reconcileChapters,chapterWeeks,chapterDrawing,validChapter} from '../chronicles.mjs';
import {renderManga} from '../manga.mjs';
import {HAIR,renderHero} from '../review/hero.mjs';
import {BODY_GUIDES} from '../review/body-art.mjs';
import {DEFAULT_HERO,renderOptions} from '../review/hero-options.mjs';
import {THEMES,environmentURL} from '../art/environments.mjs';
import {summaryPayload} from '../summary.mjs';
const monday='2026-12-14',next='2026-12-21';
const homework={id:'homework',label:'Complete homework',stat:'VIS',group:'After school',schoolOnly:true};
const ready={id:'ready',label:'Prepare for tomorrow',stat:'DEF',group:'Evening'};
const day=(drills,done)=>({drills,done:Object.fromEntries(done.map(id=>[id,true])),awarded:{}});
function fixture(){return {...fresh(),started:monday,routines:[homework,ready],focusByWeek:{[monday]:'homework',[next]:'ready'},hero:{...DEFAULT_HERO,style:'soft',hair:'Twists',skin:'Deep',outfit:'wizard',scarf:'Tide',robe:'Dusk',hat:true,glasses:'Round'},theme:'Dojo Village',
 days:{[monday]:day([homework,ready],['homework','ready']),'2026-12-15':day([homework,ready],[]),'2026-12-16':day([homework,ready],['homework','ready']),'2026-12-17':day([homework,ready],['homework','ready']),'2026-12-18':day([homework,ready],['homework','ready']),'2026-12-19':day([ready],[]),'2026-12-20':day([ready],[])},
 matches:{[monday]:{monday,wins:4,won:true,rest:['2026-12-15','2026-12-19'],previousWins:3}}};}
test('no unfinished manga and no invented progress',()=>{
 const s=fixture();delete s.matches;assert.equal(chapterFor(s,monday),null);
 assert.equal(reconcileChapters(s,'2026-12-20'),s);assert.deepEqual(chapterWeeks(s,next),[]);
 s.matches={[monday]:{wins:0,won:false,rest:[],previousWins:null}};s.days={};
 const c=chapterFor(s,monday);assert.equal(c.best,null);assert.equal(c.done,0);assert.equal(c.returned,false);assert.equal(c.comparison,'First match');
});
test('closed chapter uses historical applicable drills, focus, real recovery and result',()=>{
 const s=fixture(),before=JSON.stringify(s);const c=chapterFor(s,monday);
 assert.equal(c.best.total,5);assert.equal(c.best.done,4);assert.equal(c.mission,homework.label);assert.equal(c.returned,true);assert.equal(c.done,8);assert.equal(c.total,12);
 assert.equal(c.next,ready.label);assert.equal(c.wins,4);assert.equal(c.previous,3);assert.equal(c.rest,2);
 assert.deepEqual(chapterFor(s,monday),c);assert.equal(JSON.stringify(s),before);
});
test('partial enrollment and no recorded return are handled without false claims',()=>{
 const s=fixture();s.started='2026-12-16';delete s.days['2026-12-19'];delete s.days['2026-12-20'];
 assert.equal(chapterFor(s,monday).returned,false);
 assert.equal(chapterFor(s,monday).best.total,3);
});
test('archive is added exactly once, preserves theme and hero, and never rewards viewing',()=>{
 const s=fixture(),n=reconcileChapters(s,next),c=n.chapters[monday];assert.ok(validChapter(c,monday));assert.deepEqual(n.xp,s.xp);
 assert.deepEqual(chapterWeeks(n,next),[monday]);assert.equal(c.hero.hair,'Twists');assert.equal(c.theme,'Dojo Village');
 const changed={...n,hero:{...DEFAULT_HERO,style:'sharp',hair:'Wild'},theme:'Cyber City',routines:[]};
 assert.equal(reconcileChapters(changed,next),changed);assert.deepEqual(changed.chapters[monday],c);
 assert.deepEqual(summaryPayload(n,next),summaryPayload(s,next),'no manga or avatar sent in parent summary');
});
test('advanceDay creates chapter only after week closes; archived drawing is validated and deduplicated',()=>{
 const s=fixture();delete s.matches;const art='data:image/png;base64,AAAA';s.useDrawing=true;s.drawing=art;
 const open=advanceDay(s,'2026-12-20');assert.deepEqual(chapterWeeks(open,'2026-12-20'),[]);
 const closed=advanceDay(open,next);assert.equal(chapterDrawing(closed,closed.chapters[monday]),art);
 const second=shiftDate(monday,7),third=shiftDate(second,7);
 const n=advanceDay(closed,third);assert.equal(chapterDrawing(n,n.chapters[second]),art);assert.equal(Object.keys(n.chapterArt).length,1);
 assert.deepEqual(chapterWeeks(n,third),[second,monday]);
 assert.equal(chapterDrawing(n,{drawingKey:'__proto__'}),null);
});
test('oversized drawings do not multiply localStorage or prevent a chapter',()=>{
 const s=fixture();s.useDrawing=true;s.drawing='data:image/png;base64,'+'A'.repeat(500000);
 const n=reconcileChapters(s,next);assert.equal(n.chapters[monday].drawingKey,null);assert.ok(validChapter(n.chapters[monday],monday));
});
test('four panels render using local paintings, preserved wizard identity and final soccer kit',()=>{
 const n=reconcileChapters(fixture(),next),c=n.chapters[monday];
 for(const theme of THEMES){
  const svg=renderManga(c,{theme,wins:4});
  assert.match(svg,/role="img" aria-labelledby="manga-title manga-desc"/);
  assert.match(svg,/viewBox="-24 0 238 692"/);assert.ok(svg.includes(environmentURL(theme)));
  assert.equal((svg.match(/<clipPath id="[abcd]">/g)||[]).length,4);
  assert.ok(svg.includes('wizard outfit, hat, glasses, scarf'));
  assert.ok(svg.includes('soccer outfit, glasses'));
  assert.doesNotMatch(svg,/SAMPLE WEEK|DESIGN STUDY|undefined|NaN/);
  const ids=[...svg.matchAll(/\sid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length);
  for(const ref of svg.matchAll(/url\(#([^)]*)\)/g))assert.ok(ids.includes(ref[1]),ref[1]);
 }
});
test('manga text is escaped and only valid PNG drawing sources are embedded',()=>{
 const s=fixture();s.days[monday].drills[0].label='<script>alert(1)</script>';
 const c=chapterFor(s,monday);c.mission='<img src=x onerror=alert(1)>';
 const svg=renderManga(c,{look:{...DEFAULT_HERO,kit:'"><script>bad</script>'},theme:'javascript:alert(1)',drawing:'data:image/svg+xml,<svg/onload=alert(1)>'});
 assert.doesNotMatch(svg,/<script>|<img |javascript:|data:image\/svg/);
 assert.match(svg,/&lt;img src=x onerror=alert\(1\)&gt;/);
 const good=renderManga(c,{drawing:'data:image/png;base64,AAAA'});assert.match(good,/href="data:image\/png;base64,AAAA"/);
});
test('full-body geometry uses approved anatomical landmarks independent of outfit',()=>{
 const g=BODY_GUIDES,ratio=(g.floor-g.crown)/(g.chin-g.crown);
 assert.ok(ratio>5.3&&ratio<5.8);assert.ok(Math.abs(g.elbow-g.waist)<5);
 assert.ok(g.crotch<g.wrist&&g.crotch<g.knee&&g.knee<g.ankle&&g.ankle<g.floor);
 assert.ok(Math.abs((g.knee-g.crotch)-(g.ankle-g.knee))<25);
});
for(const [style,hairs] of Object.entries(HAIR))for(const [i,hair] of hairs.entries())for(const outfit of ['soccer','wizard']){
 test('full-body '+style+' / '+hair+' / '+outfit,()=>{
  const wizard=outfit==='wizard',opts={...renderOptions({...DEFAULT_HERO,style,hair,outfit,skin:['Porcelain','Peach','Honey','Bronze','Umber','Deep'][i%6],pattern:['plain','hoops','stripes','sash','half','gold'][i%6],...(wizard?{hat:true,glasses:'Round',robe:'Dusk',scarf:'Tide',sparkles:true,magpie:true,headband:true}:{}),aura:hair==='Surge'}),background:false,id:'body-test'};
  const svg=renderHero({...opts,fullBody:true}),portrait=renderHero(opts);
  assert.match(svg,/viewBox="-24 0 238 692"/);assert.match(svg,/cy="681"/);
  assert.match(portrait,/viewBox="0 0 190 222"/);assert.doesNotMatch(portrait,/cy="681"/);
  assert.ok(wizard?!svg.includes('font-size="39"'):svg.includes('font-size="39"'));
  const ids=[...svg.matchAll(/\sid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length);
  for(const ref of svg.matchAll(/url\(#([^)]*)\)/g))assert.ok(ids.includes(ref[1]));
  assert.doesNotMatch(svg,/undefined|NaN/);
 });
}

test('chapter captions fit by natural font size, not glyph stretching',()=>{
 const c=chapterFor(fixture(),'2026-12-14');
 const svg=renderManga({...c,mission:'Build my daily routine'});
 assert.match(svg,/data-fit-width="325" x="39" y="252" font-family="Nunito" font-size="19"/);
 assert.doesNotMatch(svg,/textLength=|lengthAdjust=/);
 const long=renderManga({...c,mission:'W'.repeat(38)});
 const fit=Number(long.match(/data-fit-width="325" x="39" y="252" font-family="Nunito" font-size="(\d+)"/)[1]);
 assert.ok(fit<19 && fit>0);
});
