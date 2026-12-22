import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {THEMES,ENVIRONMENT_FILES,environmentURL} from '../art/environments.mjs';

test('five approved local WebP files have correct format, size and unique fixed paths',()=>{
 assert.deepEqual(THEMES,['Academy','Dojo Village','Cyber City','Sky Isles','Star Forge']);
 assert.equal(new Set(Object.values(ENVIRONMENT_FILES)).size,5);
 let size=0;
 for(const theme of THEMES){
  const url=new URL(environmentURL(theme));
  assert.equal(url.protocol,'file:');
  assert.ok(fileURLToPath(url).endsWith('/art/environments/'+ENVIRONMENT_FILES[theme]));
  const bytes=readFileSync(url);
  assert.equal(bytes.toString('ascii',0,4),'RIFF');
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.ok(bytes.length>20000&&bytes.length<500000);
  size+=bytes.length;
 }
 assert.ok(size<1800000,'all backgrounds must stay below 1.8 MB');
 assert.equal(environmentURL('unknown'),environmentURL('Academy'));
 assert.equal(environmentURL('../secret.json'),environmentURL('Academy'));
 assert.equal(environmentURL('__proto__'),environmentURL('Academy'));
});
