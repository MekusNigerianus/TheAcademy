import {renderHero,HAIR} from './hero.mjs';
import {DEFAULT_HERO,normalizeHero,renderOptions,SCARVES,SKIN_TONES,PATTERNS} from './hero-options.mjs';
import {writeFileSync} from 'node:fs';
const tones=Object.keys(SKIN_TONES);
const cells=[
 ...PATTERNS.map((pattern,i)=>({title:pattern[0].toUpperCase()+pattern.slice(1)+' / '+tones[i],data:{style:i%2?'sharp':'soft',hair:['Mop','Wild','Cornrows','Locs','Twists','Surge'][i],skin:tones[i],hairColor:['Copper','Espresso','Midnight','Ash','Plum','Silver'][i],eyeColor:['Hazel','Blue','Brown','Green','Amber','Slate'][i],eyeStyle:['Gentle','Focused','Bright','Gentle','Bright','Focused'][i],mouth:['Smile','Determined','Grin','Calm','Smile','Grin'][i],kit:['Ocean','Forest','Ember','Plum','Teal','Midnight'][i],pattern,number:17+i,aura:i===5,headband:i===0,glasses:i===2?'Square':'none',faceMark:i===1?'Freckles':i===4?'Star':'none'}})),
 ...Object.keys(SCARVES).map((scarf,i)=>({title:'Wizard / '+scarf,data:{style:i%2?'sharp':'soft',hair:['Locs','Twists','Bun','Cornrows','Curly'][i],skin:tones[(i+2)%tones.length],hairColor:['Midnight','Espresso','Golden','Chestnut','Sand'][i],outfit:'wizard',hat:true,robe:['Dusk','Night','Forest','Garnet','Dusk'][i],scarf,glasses:i%2?'Square':'Round',eyeStyle:i%2?'Focused':'Gentle',eyeColor:i%2?'Green':'Brown',mouth:i===2?'Grin':'Smile',faceMark:i===3?'Star':'none',sparkles:i===4,magpie:i===1,headband:true}})),
 {title:'Wizard / No hat',data:{style:'classic',hair:'Curly',skin:'Bronze',outfit:'wizard',robe:'Night',scarf:'Tide',glasses:'Square',headband:true,faceMark:'Freckles'}}
];
const W=1000,H=1450;
let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#f4eddf"/><rect width="${W}" height="76" fill="#24384a"/><text x="25" y="32" font-size="28" font-weight="bold" font-family="sans-serif" fill="#fff8e9">ACADEMY / CUSTOMIZATION STUDIES</text><text x="25" y="56" font-size="16" font-family="sans-serif" fill="#e7d5b9">Six kit patterns, varied skin/hair/eyes, five wizard scarves and independent gear</text>`;
for(const [i,{title,data}] of cells.entries()){
 const x=20+(i%3)*327,y=90+Math.floor(i/3)*338;
 const config=normalizeHero({...DEFAULT_HERO,...data},HAIR,6),sample=renderHero({...renderOptions(config),id:'cosmetic-'+i}).replace('<svg ','<svg width="305" height="297" ');
 svg+=`<g transform="translate(${x} ${y})"><rect x="3" y="3" width="306" height="324" rx="6" fill="#232633"/><rect width="306" height="324" fill="#fffaf0" stroke="#232633" rx="6" stroke-width="1.5"/>${sample}<text x="153" y="315" font-family="sans-serif" text-anchor="middle" font-size="17" font-weight="bold" fill="#24384a">${title}</text></g>`;
}
writeFileSync(process.argv[2]??'cosmetics.svg',svg+'</svg>');
