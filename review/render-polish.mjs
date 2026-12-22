import {renderHero} from './hero.mjs';
import {writeFileSync} from 'node:fs';
const cells=[
 ['soft','Mop',false],['sharp','Wild',false],
 ['soft','Twists',false],['sharp','Twists',false],
 ['soft','Locs',true],['sharp','Locs',true]
];
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="960" height="1640" viewBox="0 0 960 1640"><rect width="960" height="1640" fill="#f4eddf"/><rect width="960" height="92" fill="#24384a"/><text x="26" y="42" font-family="sans-serif" font-size="30" font-weight="bold" fill="#fff8e9">ACADEMY / PORTRAIT REFINEMENT</text><text x="26" y="72" font-family="sans-serif" font-size="18" fill="#e7d5b9">Same hair and hat construction · richer anime details</text>';
for(const [i,[style,hair,gear]] of cells.entries()){
 const x=26+(i%2)*465,y=108+Math.floor(i/2)*505;
 const hero=renderHero({style,hair,gear,id:'polish'+i}).replace('<svg ','<svg width="400" height="467" ');
 svg+=`<g transform="translate(${x} ${y})"><rect x="4" y="4" width="400" height="491" rx="9" fill="#232633"/><rect width="400" height="491" rx="9" fill="#fffaf0" stroke="#232633" stroke-width="2"/>${hero}<text x="200" y="485" font-family="sans-serif" text-anchor="middle" font-size="16" font-weight="bold" fill="#24384a">${style.toUpperCase()} / ${hair}${gear?' / Gear':''}</text></g>`;
}
writeFileSync(process.argv[2]??'review-polish.svg',svg+'</svg>');
