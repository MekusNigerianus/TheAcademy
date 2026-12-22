// Five original vector environment studies. Review only; no existing game assets.
export const THEMES=['Academy','Dojo Village','Cyber City','Sky Isles','Star Forge'];
const P=(d,fill,stroke='none',width=1)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
const R=(x,y,w,h,fill,stroke='none',sw=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const C=(x,y,r,fill,stroke='none',sw=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const L=(d,color,w=1)=>P(d,'none',color,w);
const palettes={
 'Academy':['#8cb7cd','#f4dbc0','#799b91','#a1ae82'],
 'Dojo Village':['#9fbac5','#f4cfb5','#718e86','#98a77b'],
 'Cyber City':['#233d5a','#8a627e','#3d6170','#5b7584'],
 'Sky Isles':['#85b7cf','#f9dfb5','#74a297','#bfd2b5'],
 'Star Forge':['#142c49','#756575','#586e84','#ac8c80']
};
function clouds(fill){
 return P('M10 58 Q35 35 66 46 Q88 22 116 40 Q153 35 170 61 Q107 71 10 67Z M459 42Q479 22 509 38Q540 15 565 41Q600 35 629 55Q557 63 459 58Z',fill);
}
function tree(x,y,scale,autumn=false){
 const f=autumn?'#bd8490':'#548674',g=autumn?'#dfaca9':'#91aa86';
 return `<g transform="translate(${x} ${y}) scale(${scale})">`+P('M-4 0L-3-42-13-57-8-59 2-44 11-68 15-66 7-38 8 0Z','#675548')+C(0,-54,28,f)+C(-23,-40,19,f)+C(23,-40,22,f)+C(-14,-67,14,g)+C(10,-66,18,g)+C(28,-48,13,g)+C(-26,-46,10,g)+C(-9,-43,10,f)+C(7,-39,13,f)+C(-17,-56,8,g)+C(13,-57,9,g)+C(22,-35,8,f)+C(-28,-32,6,g)+L('M0 -3V-28L-8-41','#8f7457',1.8)+'</g>';
}
const window=(x,y,w=12,h=20,fill='#f1d49d')=>R(x,y,w,h,fill,'#34475a',1.5)+L(`M${x+w/2} ${y}V${y+h} M${x} ${y+h/2}H${x+w}`,'#60757a',1);
function academy(){
 let a=P('M0 221Q126 171 225 200Q374 143 640 216V360H0Z','#8ba78e')+P('M0 261Q189 216 333 246Q495 221 640 256V360H0Z','#b5bd8c');
 a+=tree(54,248,1.35)+tree(582,247,1.2)+tree(105,240,.7)+tree(525,240,.8);
 a+=P('M117 133L219 88L274 136V235H117Z','#ded0b7','#344657',2)+P('M117 133L219 88L274 136L259 140L219 104L125 145Z','#435b6e','#344657',2)+R(138,139,110,94,'#e8dbc0','#344657',2)+R(143,207,101,26,'#b99b7b');
 a+=P('M366 133L421 88L524 133V235H366Z','#e6d3b4','#344657',2)+P('M366 133L421 88L531 133L519 144L421 103L375 145Z','#435b6e','#344657',2)+R(391,139,112,94,'#e6d6b8','#344657',2);
 for(let x of [155,181,207,407,433,459])for(let y of [151,182])a+=window(x,y,15,22);
 a+=R(265,107,111,136,'#c09776','#344657',2)+P('M249 107L320 45L391 107Z','#465b70','#344657',2)+P('M320 45V29L336 35L320 42Z','#c7764d','#344657',1.5)+R(281,112,79,131,'#edddbb','#344657',2)+C(320,141,18,'#f6e9ce','#344657',2.5)+L('M320 141V130M320 141L331 145','#344657',2.4)+P('M298 243V194Q320 177 342 194V243Z','#456775','#344657',2);
 a+=P('M284 243H356L432 360H208Z','#e9d8b5')+L('M208 360L284 243M432 360L356 243','#acaa85',2)+P('M0 317Q133 278 252 291M640 317Q517 277 388 291','none','#e9e6c3',2);
 a+=tree(26,331,1.45,true)+tree(618,327,1.32,true);
 for(let i=0;i<28;i++){const x=(i*71+35)%640,y=285+(i*17)%73;if(x>=208&&x<=432)continue;a+=L(`M${x} ${y}l-3 -4 M${x} ${y}l4 -5`,'#879b73',1.4)}
 return a;
}
function dojo(){
 let a=P('M0 205L98 102L162 178L230 88L323 207L417 106L510 178L580 93L640 167V360H0Z','#829ba0')+P('M0 221L122 155L219 223L315 147L431 217L523 159L640 215V360H0Z','#73938b')+P('M0 258Q164 208 319 231T640 253V360H0Z','#a6b38b');
 a+=tree(75,257,1.2,true)+tree(564,251,1.1,true)+tree(129,240,.75);
 const building=(x,y,w,h)=>R(x,y,w,h,'#dfbd92','#574f45',2)+P(`M${x-24} ${y+8}Q${x-7} ${y-4} ${x+10} ${y-18}L${x+w-10} ${y-18}Q${x+w+9} ${y-4} ${x+w+24} ${y+8}Q${x+w/2} ${y-2} ${x-24} ${y+8}Z`,'#4e6269','#3f4e54',2)+L(`M${x+8} ${y+10}H${x+w-8} M${x+5} ${y+h}H${x+w-5}`,'#805e4c',4);
 a+=building(206,165,228,76)+building(234,123,172,45)+building(266,88,108,37);
 for(let x of [223,260,297,334,371,408])a+=R(x,184,18,57,'#eee1bd','#665746',2)+L(`M${x+9} 184V241M${x} 210H${x+18}`,'#99785c',1);
 a+=P('M202 242H438L481 285H159Z','#777e75','#585c58',2)+P('M277 285H363L423 360H217Z','#e0cda8')+L('M172 276H468 M165 282H475','#d0bda0',2)+tree(24,328,1.45,true)+tree(620,330,1.35,true);return a;
}
function cyber(){
 let a=P('M0 245L72 217L176 231L255 182L334 225L430 184L640 218V360H0Z','#41536a');
 const towers=[[15,118,66,149],[94,78,64,189],[175,139,49,128],[239,52,83,215],[338,101,65,166],[420,67,85,200],[522,123,57,144],[592,92,48,175]];
 for(let i=0;i<towers.length;i++){
  const [x,y,w,h]=towers[i],neon=i%2?'#c68da7':'#81c5c1';
  a+=R(x,y,w,h,'#304a60','#14283e',2)+P(`M${x+w} ${y}l9 8v${h-8}h-9Z`,'#202f49')+R(x+3,y+2,w-6,3,neon)+L(`M${x+4} ${y+8}V${y+h-5}`,neon,1.2);
  for(let row=0;row<Math.floor((h-16)/17);row++)for(let col=0;col<Math.floor((w-12)/14);col++)if((row+col+i)%3!==0)a+=R(x+9+14*col,y+14+17*row,6,9,(row+col)%2?neon:'#d2b596');
 }
 a+=P('M0 264L640 264V360H0Z','#374c60')+P('M0 289L640 289V304H0Z','#263b50')+L('M0 286H640 M0 306H640','#7fc2bf',2.7)+P('M286 264H354L437 360H203Z','#4a6977')+L('M203 360L286 264 M437 360L354 264','#c995ae',2.5)+L('M320 272V360','#e9d3b1',2)+P('M95 229Q108 215 130 229L141 239H84Z','#b092ac','#1d3346',2)+L('M89 239H138','#a9d7c9',2);return a;
}
function isle(x,y,s){
 return `<g transform="translate(${x} ${y}) scale(${s})">`+P('M-90 0L-68 47-27 91 16 80 62 47 91 0Z','#8e8173','#536c72',2)+P('M-90 0Q-44-25 0-17Q48-26 91 0L54 21-34 22Z','#9fb78a','#536c72',2)+P('M-68 47L-31 23-27 91 M16 80L35 20L62 47','#b4a28c','#756e6a',1)+P('M-36 8L-24 18-11 14L0 23 12 15 24 17 18 4Z','#d1cba1')+'</g>';
}
function sky(){
 let a=clouds('#fff3d8')+isle(115,120,.65)+isle(511,106,.75)+isle(317,211,1.3)+isle(94,291,.8)+isle(556,300,.72);
 a+=tree(245,209,.66)+tree(392,210,.8)+tree(107,116,.45)+tree(514,102,.52);
 a+=P('M296 196L301 111H333L339 196Z','#ecdbb5','#53616b',2)+P('M290 115L318 89L343 115Z','#a47f62','#53616b',2)+C(318,126,8,'#82694c','#394f62',2)+P('M314 125L294 71L302 67L322 119L376 98L380 106L324 129L345 186L337 189L316 134L262 156L258 148Z','#dfb56f','#786b5e',1.5)+R(313,153,12,22,'#657f83','#53616b',1.5);
 a+=P('M307 244L284 318L294 331L317 257L332 235Z','#bce4e0')+P('M317 249L305 323L310 326L325 251Z','#e4f2e9')+L('M171 129Q211 154 242 194 M400 191Q449 154 475 118','#e4caa2',3.2);return a;
}
function forge(){
 let a='';for(let i=0;i<55;i++){const x=(i*97+17)%640,y=(i*31+9)%212;a+=C(x,y,i%7===0?2:1,i%3?'#f3d9a8':'#88b5c5')}
 a+=C(496,66,32,'#b98f78','#e4bc92',1)+`<ellipse cx="496" cy="66" rx="57" ry="11" transform="rotate(-18 496 66)" fill="none" stroke="#e4bc92" stroke-width="3"/>`;
 a+=P('M0 241L75 187L153 216L229 160L322 235L411 167L510 218L640 173V360H0Z','#4d5d72')+P('M0 275Q184 225 318 248T640 269V360H0Z','#847b79');
 a+=P('M190 238V179Q190 102 320 102Q450 102 450 179V238Z','#b59a85','#363c50',2.5)+P('M181 179Q181 91 320 88Q459 91 459 179Z','#8a756c','#343b4c',2.5)+P('M195 169Q220 103 320 103Q420 103 445 169Z','#4a6178','#dec29d',2)+C(320,133,44,'#273c54','#d0af7e',3)+`<ellipse cx="320" cy="133" rx="43" ry="17" transform="rotate(-25 320 133)" fill="none" stroke="#dec29b" stroke-width="1.6"/>`+C(320,133,11,'#d6a861')+L('M320 89V178M276 133H364','#b5a184',1);
 a+=R(201,183,238,66,'#d3b799','#4c4f52',2);
 for(let x of [211,253,371,413])a+=P(`M${x} 249V204Q${x+10} 189 ${x+20} 204V249Z`,'#384e63','#6d6764',1.5);
 a+=P('M294 249V203Q320 182 346 203V249Z','#556b75','#4c4f52',2)+P('M282 249H358L404 360H236Z','#dfc7a2');
 for(let x of [80,128,530,574])a+=P(`M${x} 265L${x+15} 177L${x+30} 265Z`,'#88776f','#384858',2)+C(x+15,179,11,'#d9b37d','#34495b',2);
 return a;
}
export function renderEnvironment(theme,{id='scene'}={}){
 if(!THEMES.includes(theme))theme=THEMES[0];id=String(id).replace(/[^a-zA-Z0-9_-]/g,'')||'scene';
 const [a,b]=palettes[theme];const render={'Academy':academy,'Dojo Village':dojo,'Cyber City':cyber,'Sky Isles':sky,'Star Forge':forge}[theme];
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" role="img" aria-label="${theme} environment"><defs><linearGradient id="${id}-sky" x2="0%" y2="100%"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><clipPath id="${id}-frame"><rect width="640" height="360"/></clipPath></defs><g clip-path="url(#${id}-frame)"><rect width="640" height="360" fill="url(#${id}-sky)"/>${['Academy','Dojo Village'].includes(theme)?clouds('#fff0d6'):''}${render()}</g></svg>`;
}
