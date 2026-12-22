import test from 'node:test';
import assert from 'node:assert/strict';
import {HAIR,renderHero} from '../review/hero.mjs';
import {SCARVES,ROBES,SKIN_TONES,HAIR_COLORS,DEFAULT_HERO,renderOptions} from '../review/hero-options.mjs';
import {createHash} from 'node:crypto';
import {renderManga} from '../manga.mjs';
import {readFileSync} from 'node:fs';
const skins=Object.values(SKIN_TONES),hairColors=Object.values(HAIR_COLORS),robes=Object.values(ROBES);
const compact=s=>s.replace(/>\s+</g,'><').trim();
let count=0;
function checkSVG(svg){
 assert.doesNotMatch(svg,/NaN|Infinity|undefined|<script/i);
 const ids=[...svg.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
 for(const m of svg.matchAll(/url\(#([^)]*)\)/g))assert.ok(ids.includes(m[1]),m[1]);
}
for(const [style,hairs] of Object.entries(HAIR))test(style+' accessory combinations: five scarves, both frames/hat/figure sizes',()=>{
 for(const [j,hair] of hairs.entries())for(const [n,scarfColors] of Object.values(SCARVES).entries())for(const hat of [false,true])for(const glasses of ['Round','Square'])for(const fullBody of [false,true]){
  const id='fit-'+count++;
  const svg=renderHero({style,hair,skin:skins[(j+n)%6],hairColor:hairColors[(j+n)%10],outfit:'wizard',scarfColors,robeColor:robes[(j+n)%4],hat,glasses,headband:true,fullBody,id,magpie:j%2===0,sparkles:j%3===0});
  checkSVG(svg);
  assert.match(svg,/data-accessory="scarf"/);
  for(const part of ['short','tail','wrap','knot'])assert.ok(svg.includes('id="'+id+'-scarf-'+part+'"'));
  assert.equal(svg.includes('data-accessory="hat"'),hat);
  assert.equal(svg.includes('clip-path="url(#'+id+'-hatclip)"'),hat);
  assert.equal(svg.includes('M48 77Q94 61 143 77'),!hat);
  assert.ok(svg.indexOf('data-accessory="scarf"')<svg.indexOf('data-accessory="glasses"'));
  assert.ok(svg.indexOf('data-accessory="glasses-arms"')<svg.indexOf('data-accessory="glasses"'));
  assert.doesNotMatch(svg,/paint-order="stroke"/); // independent wizard uniform
  assert.ok(svg.includes(scarfColors[0])&&svg.includes(scarfColors[1]));
 }
});
test('all unadorned heroes retain exactly the approved artwork and proportions',()=>{
 // Baseline digest of the 124 unadorned SVGs at the approved 5ae8c34 commit.
 const hash=createHash('sha256');
 for(const [style,hairs] of Object.entries(HAIR))for(const hair of hairs)for(const fullBody of [false,true])for(const outfit of ['soccer','wizard']){
  hash.update(compact(renderHero({style,hair,fullBody,outfit,id:'same',background:false}))+'\n');
 }
 assert.equal(hash.digest('hex'),'e7a4110eb9b26abb7d972db55b102894b520b38239b37ce67c8bbb623bdb2003');
});
test('accessories are independent, and soccer retains its kit and excludes wizard accessories',()=>{
 const base={outfit:'wizard',style:'soft',hair:'Locs',id:'gear'};
 for(const [key,opts] of [['scarf',{scarfColors:SCARVES.Tide}],['hat',{hat:true}],['glasses',{glasses:'Square'}],['robe',{robeColor:ROBES.Forest}],['magpie',{magpie:true}]]){
  const svg=renderHero({...base,...opts});checkSVG(svg);
  assert.ok(svg.includes('data-accessory="'+key+'"'));
  for(const other of ['scarf','hat','glasses','robe','magpie'])if(other!==key)assert.ok(!svg.includes('data-accessory="'+other+'"'));
 }
 const svg=renderHero({...base,outfit:'soccer',hat:true,scarfColors:SCARVES.Ember,robeColor:ROBES.Dusk,magpie:true,number:23,pattern:'stripes'});
 assert.doesNotMatch(svg,/data-accessory="(?:hat|scarf|robe|magpie)"/);assert.match(svg,/>23<\/text>/);
});
test('new accessories render in wizard manga panels, not the soccer match; offline module is cached',()=>{
 const hero={...DEFAULT_HERO,style:'soft',hair:'Twists',skin:'Deep',outfit:'wizard',scarf:'Tide',robe:'Dusk',hat:true,glasses:'Round',magpie:true};
 const c={date:'2026-12-14',title:'Small steps, strong finish',mission:'Complete homework',best:{label:'Complete homework',stat:'VIS',done:4,total:5},returned:true,rest:2,wins:4,previous:3,won:true,comparison:'More won days than last week',next:'Prepare for tomorrow',hero,theme:'Dojo Village'};
 const svg=renderManga(c,{wins:4});checkSVG(svg);
 assert.equal((svg.match(/data-accessory="scarf"/g)||[]).length,3);assert.equal((svg.match(/data-accessory="hat"/g)||[]).length,3);
 assert.equal((svg.match(/data-accessory="magpie"/g)||[]).length,3);assert.match(svg,/soccer outfit/);
 assert.match(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),/review\/accessory-art\.mjs/);
});
