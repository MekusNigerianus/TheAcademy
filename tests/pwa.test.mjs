import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
const manifest=JSON.parse(readFileSync(new URL('../manifest.webmanifest',import.meta.url)));
test('manifest contains standalone relative path and correctly sized icons',()=>{
 assert.equal(manifest.display,'standalone');assert.equal(manifest.start_url,'./');
 for(const icon of manifest.icons){
  const data=readFileSync(new URL('../'+icon.src,import.meta.url));
  const [w,h]=icon.sizes.split('x').map(Number);
  assert.equal(data.readUInt32BE(16),w);assert.equal(data.readUInt32BE(20),h);
 }
});
test('service worker caches only verified static paths and bypasses external requests',async()=>{
 const listeners={},cached=[];
 const cache={addAll:async urls=>cached.push(...urls),match:async()=>null,put:async()=>{}};
 const scope='https://example.test/academy/';
 const ctx=vm.createContext({URL,self:{registration:{scope},addEventListener:(name,fn)=>listeners[name]=fn,clients:{claim:async()=>{}}},caches:{open:async()=>cache,keys:async()=>[],delete:async()=>{}},fetch:async()=>({ok:true,type:'basic',clone(){return this}})});
 vm.runInContext(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),ctx);
 let task;listeners.install({waitUntil:p=>task=p});await task;
 assert.ok(cached.includes(scope+'index.html'));
 for(const url of cached){const path=url.slice(scope.length);assert.ok(!path||existsSync(new URL('../'+path,import.meta.url)),path)}
 for(const request of [{url:'https://api.open-meteo.com/v1/forecast',method:'GET'},{url:scope+'private.json',method:'GET'},{url:scope+'index.html?secret=test',method:'GET'},{url:scope+'index.html',method:'POST'}])listeners.fetch({request,respondWith:()=>assert.fail('Private or external request intercepted')});
});
test('bundled Bangers and Nunito fonts are valid local TrueType files with licenses',()=>{
 const path=new URL('../fonts/',import.meta.url);
 const css=readFileSync(new URL('fonts.css',path),'utf8');
 for(const [file,license] of [['Bangers-Regular.ttf','Bangers-OFL.txt'],['Nunito-Variable.ttf','Nunito-OFL.txt']]){
  const font=readFileSync(new URL(file,path));
  assert.equal(font.readUInt32BE(0),0x00010000);
  assert.ok(css.includes(file));
  assert.match(readFileSync(new URL(license,path),'utf8'),/SIL OPEN FONT LICENSE/i);
 }
 assert.doesNotMatch(css,/https?:\/\//);
});
