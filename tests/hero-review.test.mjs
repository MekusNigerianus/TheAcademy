import test from 'node:test';
import assert from 'node:assert/strict';
import {HAIR,renderHero} from '../review/hero.mjs';
test('review includes all 31 hairstyles in the three requested styles',()=>{
 assert.deepEqual(Object.values(HAIR).map(h=>h.length),[12,13,6]);
 assert.equal(new Set(HAIR.sharp).size,13);
 assert.ok(HAIR.sharp.includes('Surge'));
});
test('all 62 review variants render with unique IDs, compatible clip references and separate outfit modes',()=>{
 const ids=new Set();
 for(const [style,hairs] of Object.entries(HAIR))for(const [i,hair] of hairs.entries())for(const gear of [false,true]){
  const id=style+'-'+i+'-'+Number(gear);
  const svg=renderHero({style,hair,gear,id});
  assert.match(svg,/^<svg .*role="img"/);
  assert.equal(svg.includes('paint-order="stroke"'),!gear);
  assert.ok(svg.includes(gear?'wizard outfit':'soccer outfit'));
  assert.equal(svg.includes('clip-path="url(#'+id+'-hatclip)"'),gear);
  for(const m of svg.matchAll(/ id="([^"]+)"/g)){assert.ok(!ids.has(m[1]));ids.add(m[1]);}
  for(const ref of svg.matchAll(/url\(#([^)]*)\)/g))assert.ok(svg.includes('id="'+ref[1]+'"'));
 }
});
test('invalid style/hair and jersey numbers fall back safely',()=>{
 const svg=renderHero({style:'invalid',hair:'invalid',number:999,id:'<bad>'});
 assert.ok(svg.includes('soft hero, Mop'));
 assert.ok(svg.includes('>7</text>'));
 assert.ok(!svg.includes('id="<bad>'));
});

test('wizard uniform is independent of soccer jersey, including without full gear',()=>{
 const wizard=renderHero({style:'soft',outfit:'wizard',gear:false});
 assert.ok(wizard.includes('wizard outfit'));assert.ok(!wizard.includes('paint-order="stroke"'));
 const soccer=renderHero({style:'sharp',outfit:'soccer',gear:false,number:23});
 assert.ok(soccer.includes('>23</text>'));
});
