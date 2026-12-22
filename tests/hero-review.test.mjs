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

test('color options retain separate gradients and safely reject markup',()=>{
 for(const [i,skin] of ['#f3d9c1','#e4b693','#c98c57','#a96d46','#855032','#593527'].entries()){
  const svg=renderHero({skin,hairColor:'#a85e3b',eyeColor:'#517d9a',id:'color'+i});
  assert.ok(svg.includes('stop-color="'+skin+'"'));
  assert.ok(svg.includes('stop-color="#a85e3b"'));assert.ok(svg.includes('stop-color="#517d9a"'));
  for(const ref of svg.matchAll(/url\(#([^)]*)\)/g))assert.ok(svg.includes('id="'+ref[1]+'"'),ref[1]);
 }
 const bad=renderHero({skin:'"><script>unsafe</script>',kit:'url(x)',eyeColor:'red'});
 assert.doesNotMatch(bad,/<script>|url\(x\)/);
});
test('soccer patterns render before the white outlined number; wizard uniform does not inherit kit or patterns',()=>{
 for(const pattern of ['plain','hoops','stripes','sash','half','gold']){
  const svg=renderHero({pattern,number:12,id:'kit'});
  if(pattern!=='plain'){
   assert.match(svg,new RegExp('id="kit-pattern-'+pattern+'"'));
   assert.ok(svg.indexOf('id="kit-pattern-'+pattern+'"')<svg.indexOf('paint-order="stroke"'));
  }
  assert.ok(svg.includes('>12</text>'));
  const wizard=renderHero({outfit:'wizard',pattern,number:12,id:'wizard'});
  assert.doesNotMatch(wizard,/id="wizard-pattern-|paint-order="stroke"/);
 }
});
test('wizard accessories work independently and headband hides when hat worn',()=>{
 const wizard=renderHero({outfit:'wizard',hat:true,headband:true,glasses:'Square',scarfColors:['#3f8b8b','#b77853'],robeColor:'#405e50',id:'gear'});
 assert.match(wizard,/hat, glasses, scarf/);
 assert.ok(wizard.includes('clip-path="url(#gear-hatclip)"'));
 assert.ok(wizard.includes('#3f8b8b'));assert.ok(wizard.includes('#b77853'));assert.ok(wizard.includes('#405e50'));
 assert.doesNotMatch(wizard,/M48 77Q94 61 143 77/);
 const soccer=renderHero({outfit:'soccer',hat:true,headband:true,glasses:'Round',id:'kit'});
 assert.doesNotMatch(soccer,/clip-path="url\(#kit-hatclip\)"/);
 assert.match(soccer,/M48 77Q94 61 143 77/);
});
