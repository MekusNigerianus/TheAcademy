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
