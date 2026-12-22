import {HAIR,renderHero} from './hero.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
const out=process.argv[2]??'review/sheets';
mkdirSync(out,{recursive:true});
for(const [style,hairs] of Object.entries(HAIR)){
 const cols=6,rows=Math.ceil(hairs.length/cols),width=1320,height=100+2*(30+rows*270)+28;
 let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#f4eddf"/><rect width="100%" height="78" fill="#24384a"/><text x="22" y="36" font-family="sans-serif" font-size="29" font-weight="bold" fill="#fff8e9">ACADEMY / ${style.toUpperCase()}</text><text x="22" y="62" font-family="sans-serif" font-size="16" fill="#e7d5b9">Original SVG art study · ${hairs.length} hairstyles · for review</text>`;
 for(const gear of [false,true]){
  const top=90+(gear?30+rows*270:0);
  svg+=`<text x="22" y="${top+18}" font-family="sans-serif" font-size="18" font-weight="bold" fill="#24384a">${gear?'FIT CHECK: WIZARD UNIFORM / HAT / GLASSES / SCARF / ROBE':'HAIR SILHOUETTES'}</text>`;
  for(const [i,hair] of hairs.entries()){
   const x=22+(i%cols)*215,y=top+30+Math.floor(i/cols)*270;
   const hero=renderHero({style,hair,gear,id:style+'-'+i+'-'+Number(gear)}).replace('<svg ','<svg width="198" height="231" ');
   svg+=`<g transform="translate(${x} ${y})"><rect x="3" y="4" width="200" height="256" rx="10" fill="#252735"/><rect width="200" height="256" rx="10" fill="#fffaf0" stroke="#252735" stroke-width="2"/><g transform="translate(1 1)">${hero}</g><text x="100" y="248" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="15" fill="#252735">${hair}</text></g>`;
  }
 }
 writeFileSync(out+'/'+style+'.svg',svg+'</svg>');
}
