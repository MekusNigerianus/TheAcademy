import test from 'node:test';
import assert from 'node:assert/strict';
import {HAIR,renderHero} from '../review/hero.mjs';
import {DEFAULT_HERO,HAIR_COLORS,SKIN_TONES,EYE_COLORS,EYE_STYLES,MOUTHS,SCARVES,ROBES,normalizeHero,renderOptions,lockMessage} from '../review/hero-options.mjs';
test('complete cosmetic option inventories with valid safe colors',()=>{
 assert.equal(Object.keys(HAIR_COLORS).length,10);assert.equal(Object.keys(SKIN_TONES).length,6);
 assert.equal(Object.keys(EYE_COLORS).length,6);assert.equal(EYE_STYLES.length,3);assert.equal(MOUTHS.length,4);
 assert.equal(Object.keys(SCARVES).length,5);assert.equal(Object.keys(ROBES).length,4);
 for(const obj of [HAIR_COLORS,SKIN_TONES,EYE_COLORS,ROBES])for(const v of Object.values(obj))assert.match(v,/^#[0-9a-f]{6}$/i);
});
test('switching styles maintains valid selections and preserves compatible choices',()=>{
 const same=normalizeHero({...DEFAULT_HERO,style:'sharp',hair:'Locs',eyeStyle:'Gentle',mouth:'Grin'},HAIR,0);
 const switched=normalizeHero({...same,style:'soft'},HAIR,0);
 assert.equal(switched.hair,'Locs');assert.equal(switched.eyeStyle,'Gentle');assert.equal(switched.mouth,'Grin');
 assert.equal(normalizeHero({...same,style:'classic'},HAIR,0).hair,'Mop');
 assert.equal(normalizeHero({...same,style:'invalid',eyeStyle:'invalid'},HAIR,0).style,'soft');
});
test('fixed deterministic match-win locks validate on state normalization',()=>{
 for(let wins=0;wins<=7;wins++){
  const h=normalizeHero({...DEFAULT_HERO,style:'sharp',hair:'Surge',pattern:'gold',sparkles:true,magpie:true,aura:true},HAIR,wins);
  assert.equal(h.hair==='Surge',wins>=3);assert.equal(h.pattern==='gold',wins>=6);
  assert.equal(h.sparkles,wins>=2);assert.equal(h.magpie,wins>=4);assert.equal(h.aura,wins>=3);
 }
 assert.equal(lockMessage('hair','Surge'),'Win 3 matches');
 assert.equal(lockMessage('pattern','gold'),'Win 6 matches');
 assert.equal(lockMessage('magpie',true),'Win 4 matches');
});
test('each skin tone resolves to actual renderer options, not raw settings markup',()=>{
 for(const tone of Object.keys(SKIN_TONES)){
  const h=normalizeHero({...DEFAULT_HERO,skin:tone,eyeColor:'Green',kit:'Teal',number:99,pattern:'stripes'},HAIR,2);
  const svg=renderHero(renderOptions(h));
  assert.ok(svg.includes(SKIN_TONES[tone]));assert.ok(svg.includes('>99</text>'));assert.ok(svg.includes('hero-pattern-stripes'));
 }
});
