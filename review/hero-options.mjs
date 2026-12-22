// Original cosmetic options. Unlock logic is fixed, never random.
import {PATTERN_WINS,GEAR_WINS} from '../engine.mjs';
export const HAIR_COLORS=Object.freeze({
 'Midnight':'#292936','Espresso':'#3d2925','Chestnut':'#744630','Copper':'#a85e3b','Golden':'#c79c59',
 'Sand':'#d4b78c','Ash':'#756c69','Silver':'#b0adaf','Plum':'#53415e','Ocean':'#385b75'
});
export const SKIN_TONES=Object.freeze({
 'Porcelain':'#f3d9c1','Peach':'#e4b693','Honey':'#c98c57','Bronze':'#a96d46','Umber':'#855032','Deep':'#593527'
});
export const EYE_COLORS=Object.freeze({
 'Brown':'#85542f','Hazel':'#9c7c41','Amber':'#b87a37','Green':'#527669','Blue':'#517d9a','Slate':'#686d7a'
});
export const KIT_COLORS=Object.freeze({
 'Ocean':'#365e82','Forest':'#4c765c','Ember':'#bd6843','Plum':'#655274','Crimson':'#a4484a','Slate':'#576071',
 'Golden':'#bf9250','Teal':'#3e777c','Cream':'#d3c5a7','Midnight':'#293849'
});
export const SCARVES=Object.freeze({
 Ember:['#c46c3e','#243850'],Tide:['#3f8b8b','#b77853'],Dusk:['#6b587e','#c4c6cd'],Spring:['#97b654','#68435f'],Rose:['#cc8d9e','#39393f']
});
export const ROBES=Object.freeze({Dusk:'#46415e',Night:'#29394f',Forest:'#405e50',Garnet:'#714c55'});
export const EYE_STYLES=Object.freeze(['Bright','Focused','Gentle']);
export const MOUTHS=Object.freeze(['Smile','Grin','Calm','Determined']);
export const GLASSES=Object.freeze(['none','Round','Square']);
export const FACE_MARKS=Object.freeze(['none','Freckles','Star']);
export const POSITIONS=Object.freeze(['Goalkeeper','Defender','Midfielder','Forward']);
export const PATTERNS=Object.freeze(Object.keys(PATTERN_WINS));
export const DEFAULT_HERO=Object.freeze({style:'soft',hair:'Mop',hairColor:'Midnight',skin:'Honey',eyeColor:'Brown',eyeStyle:'Bright',mouth:'Smile',kit:'Ocean',number:7,pattern:'plain',outfit:'soccer',position:'Midfielder',glasses:'none',faceMark:'none',scarf:'none',robe:'none',hat:false,headband:false,sparkles:false,magpie:false,aura:false});
const one=(value,choices,fallback)=>choices.includes(value)?value:fallback;
const key=(value,obj,fallback)=>Object.hasOwn(obj,value)?value:fallback;
export function cosmeticLocked(kind,value,wins){
 if(kind==='pattern')return Number(PATTERN_WINS[value]??Infinity)>wins;
 if(kind==='hair'&&value==='Surge')return GEAR_WINS.surge>wins;
 if(kind==='sparkles'||kind==='magpie')return !!value&&GEAR_WINS[kind]>wins;
 if(kind==='aura')return !!value&&GEAR_WINS.surge>wins;
 return false;
}
export function lockMessage(kind,value){
 const need=kind==='pattern'?PATTERN_WINS[value]:kind==='hair'||kind==='aura'?GEAR_WINS.surge:GEAR_WINS[kind];
 return need!=null&&need>0?'Win '+need+' matches':'';
}
export function normalizeHero(value,hairs,wins=0){
 const src=value&&typeof value==='object'?value:{},n={...DEFAULT_HERO};
 n.style=key(src.style,hairs,'soft');n.hair=one(src.hair,hairs[n.style],hairs[n.style][0]);
 if(cosmeticLocked('hair',n.hair,wins))n.hair=hairs[n.style][0];
 n.hairColor=key(src.hairColor,HAIR_COLORS,n.hairColor);
 n.skin=key(src.skin,SKIN_TONES,n.skin);n.eyeColor=key(src.eyeColor,EYE_COLORS,n.eyeColor);
 n.eyeStyle=one(src.eyeStyle,EYE_STYLES,n.eyeStyle);n.mouth=one(src.mouth,MOUTHS,n.mouth);
 n.kit=key(src.kit,KIT_COLORS,n.kit);
 n.number=Number.isInteger(src.number)&&src.number>=0&&src.number<=99?src.number:n.number;
 n.pattern=one(src.pattern,PATTERNS,n.pattern);if(cosmeticLocked('pattern',n.pattern,wins))n.pattern='plain';
 n.outfit=one(src.outfit,['soccer','wizard'],n.outfit);n.position=one(src.position,POSITIONS,n.position);
 n.glasses=one(src.glasses,GLASSES,n.glasses);n.faceMark=one(src.faceMark,FACE_MARKS,n.faceMark);
 n.scarf=key(src.scarf,SCARVES,'none');n.robe=key(src.robe,ROBES,'none');
 n.hat=src.hat===true;n.headband=src.headband===true;n.sparkles=src.sparkles===true&&!cosmeticLocked('sparkles',true,wins);
 n.magpie=src.magpie===true&&!cosmeticLocked('magpie',true,wins);n.aura=src.aura===true&&n.hair==='Surge'&&!cosmeticLocked('aura',true,wins);
 return n;
}
export function renderOptions(hero){
 return {...hero,skin:SKIN_TONES[hero.skin],hairColor:HAIR_COLORS[hero.hairColor],eyeColor:EYE_COLORS[hero.eyeColor],kit:KIT_COLORS[hero.kit],scarfColors:SCARVES[hero.scarf],robeColor:ROBES[hero.robe]};
}
