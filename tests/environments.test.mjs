import test from 'node:test';
import assert from 'node:assert/strict';
import {THEMES,renderEnvironment} from '../review/environments.mjs';
test('all five original environments render with unique clip and gradient references',()=>{
 assert.deepEqual(THEMES,['Academy','Dojo Village','Cyber City','Sky Isles','Star Forge']);
 const result=THEMES.map((theme,i)=>renderEnvironment(theme,{id:'theme'+i}));
 assert.equal(new Set(result).size,5);
 for(const [i,svg] of result.entries()){
  assert.ok(svg.includes('aria-label="'+THEMES[i]+' environment"'));
  assert.ok(svg.includes('clip-path="url(#theme'+i+'-frame)"'));
  assert.ok(svg.includes('id="theme'+i+'-frame"'));
  assert.ok(!svg.includes('<image'));
 }
 assert.ok(renderEnvironment('invalid').includes('Academy environment'));
});

test('refined landscapes are deterministic, self-contained and uniquely scoped',()=>{
 const all=new Set();
 for(let i=0;i<THEMES.length;i++){
  const theme=THEMES[i],id='refined-'+i;
  const svg=renderEnvironment(theme,{id});
  assert.equal(svg,renderEnvironment(theme,{id}));
  assert.doesNotMatch(svg,/<(?:image|script|foreignObject|animate)\b/i);
  assert.doesNotMatch(svg,/(?:NaN|Infinity|undefined)/);
  const local=new Set();
  for(const m of svg.matchAll(/\bid="([^"]+)"/g)){
   assert.ok(m[1].startsWith(id+'-'),m[1]);
   assert.ok(!local.has(m[1]),m[1]);assert.ok(!all.has(m[1]),m[1]);
   local.add(m[1]);all.add(m[1]);
  }
  for(const ref of svg.matchAll(/url\(#([^)]*)\)/g))assert.ok(local.has(ref[1]),ref[1]);
  assert.ok(local.has(id+'-lawn'));
  assert.ok(svg.length>20000,'scene must contain actual illustration geometry');
 }
 assert.doesNotMatch(renderEnvironment('Academy',{id:'<bad>'}),/id="<bad>/);
});
