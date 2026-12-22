import {THEMES,renderEnvironment} from './environments.mjs';
import {writeFileSync} from 'node:fs';
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1300" height="1320" viewBox="0 0 1300 1320"><rect width="1300" height="1320" fill="#f4eddf"/><rect width="1300" height="80" fill="#24384a"/><text x="24" y="35" font-size="29" font-weight="bold" font-family="sans-serif" fill="#fff8e9">ACADEMY / ENVIRONMENT STUDIES</text><text x="24" y="60" font-family="sans-serif" font-size="16" fill="#e7d5b9">Five selectable original SVG landscapes · review only</text>';
for(const [i,theme] of THEMES.entries()){
 const x=20+(i%2)*640,y=96+Math.floor(i/2)*403;
 const scene=renderEnvironment(theme,{id:'theme'+i}).replace('<svg ','<svg width="620" height="349" ');
 svg+=`<g transform="translate(${x} ${y})"><rect x="3" y="4" width="620" height="382" rx="8" fill="#24384a"/><rect width="620" height="382" fill="#fffaf0" stroke="#24384a" rx="8" stroke-width="2"/>${scene}<text x="310" y="372" text-anchor="middle" font-family="sans-serif" font-size="19" font-weight="bold" fill="#24384a">${theme}</text></g>`;
}
writeFileSync(process.argv[2]??'environments.svg',svg+'</svg>');
