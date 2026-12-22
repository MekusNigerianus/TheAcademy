// Original hand-authored vector details. Deterministic organic texture only;
// no external images, procedural rewards, animation or personal information.
const p=(d,fill,stroke='none',sw=1,opacity=1)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`;
const l=(d,color,sw=1,opacity=1)=>p(d,'none',color,sw,opacity);
const r=(x,y,w,h,fill,stroke='none',sw=1,rx=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const e=(x,y,rx,ry,fill,opacity=1)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" opacity="${opacity}"/>`;
const c=(x,y,rad,fill,opacity=1)=>e(x,y,rad,rad,fill,opacity);
const grad=(id,stops,dir='vertical')=>`<linearGradient id="${id}" x1="0%" y1="0%" x2="${dir==='vertical'?'0%':'100%'}" y2="100%">${stops.map(([at,color])=>`<stop offset="${at}%" stop-color="${color}"/>`).join('')}</linearGradient>`;
export function landscapeDefs(id){
 return `<radialGradient id="${id}-sunlight"><stop offset="0%" stop-color="#fff3c9" stop-opacity=".52"/><stop offset="100%" stop-color="#fff3c9" stop-opacity="0"/></radialGradient><radialGradient id="${id}-neon"><stop offset="0%" stop-color="#bad5da" stop-opacity=".28"/><stop offset="100%" stop-color="#b2c6da" stop-opacity="0"/></radialGradient>`+grad(id+'-cloud',[[0,'#fff9e7'],[57,'#f5ebd9'],[100,'#d4d7d1']])+grad(id+'-lawn',[[0,'#b5c68d'],[100,'#718e6a']])+grad(id+'-stone',[[0,'#f4e5bf'],[68,'#b9a68b'],[100,'#95816d']],'slant')+grad(id+'-roof',[[0,'#698890'],[45,'#405e75'],[100,'#283d53']],'slant')+grad(id+'-glass',[[0,'#b4d4d0'],[48,'#7da3a6'],[100,'#547485']],'slant')+grad(id+'-warmglass',[[0,'#ffecbc'],[100,'#a77b58']],'slant')+grad(id+'-metal',[[0,'#e3c59a'],[50,'#a28170'],[100,'#5e5560']],'slant')+grad(id+'-water',[[0,'#e4f5eb'],[35,'#a0d9d5'],[100,'#427d97']])+grad(id+'-city',[[0,'#47637a'],[100,'#182b45']],'slant')+grad(id+'-rock',[[0,'#a49882'],[40,'#877c73'],[100,'#465461']],'slant')+grad(id+'-planet',[[0,'#edc4a2'],[60,'#a58079'],[100,'#63556e']],'slant');
}
export const fill=(id,paint)=>`url(#${id}-${paint})`;
export function cloudBank(id,x,y,s=1){
 return `<g transform="translate(${x} ${y}) scale(${s})">`+
 p('M-80 17Q-89 8-72 2Q-77-10-58-13Q-54-34-34-30Q-21-43-5-31Q13-35 24-17Q45-31 56-13Q76-12 73 2Q90 8 84 16Q50 26 11 21Q-38 26-80 17Z',fill(id,'cloud'))+
 p('M-72 4Q-39 7-31-9Q-16 5 4 0Q24 11 42-3Q59 9 74 5Q64 16 39 16L-55 17Z','#c7cecb','none',1,.57)+
 l('M-60-10Q-48-24-35-19M-18-25Q-5-31 7-23M28-11Q41-19 52-10','#fffdf3',2,.87)+'</g>';
}
// Foliage clumps are individually shaped rather than a circle mosaic. Separate
// highlights, shadow edges, and leaf accents reproduce a soft cel-painted edge.
const canopy=[[-27,-42,22],[-12,-59,25],[9,-65,22],[29,-49,23],[22,-29,20],[-9,-28,24]];
function leafCluster(x,y,s,shade,lit,dark,variant){
 const d=variant%2?'M-20 5Q-25-5-16-13Q-15-22-5-18Q2-27 10-17Q20-18 22-6Q29 1 20 9Q14 19 2 14Q-10 20-14 11Z':'M-22 4Q-29-6-17-12Q-17-22-6-19Q1-26 12-18Q23-19 23-6Q31 3 20 10Q11 20 2 15Q-13 21-19 11Z';
 return `<g transform="translate(${x} ${y}) scale(${s/22})">`+p(d,shade,dark,.7)+p('M-18-5Q-11-17 1-14Q11-23 17-11Q12-7 7-7Q1-3-4-9Q-13 0-18-5Z',lit,'none',1,.8)+l('M-12 3l5-3M3 8l6-4M10-2l5-2',dark,1,.32)+'</g>';
}
export function paintedTree(x,y,s,flower=false){
 const shadow=flower?'#995f76':'#3e6a58',mid=flower?'#c18a9a':'#6b9674',light=flower?'#edb8ba':'#b0c58b',deep=flower?'#895c70':'#426c5f';
 let a=`<g transform="translate(${x} ${y}) scale(${s})">`+e(1,-1,31,7,'#506858',.26)+
 p('M-6 0Q-3-20-7-35L-20-56-16-58-3-43 1-73 6-75 7-48 18-66 21-61 11-34Q11-17 10 0Z','#846651','#514c46',1.3)+p('M0 0Q5-28 3-49L6-52 8-29 7 0Z','#ba8f6e')+l('M-5-2Q0-20-3-36M8-38l9-19','#574e45',1);
 for(const [i,[dx,dy,sz]] of canopy.entries())a+=leafCluster(dx,dy,sz,i<3?mid:shadow,light,deep,i);
 for(let i=0;i<10;i++){const dx=-29+(i*14)%57,dy=-68+(i*17)%34;a+=p(`M${dx} ${dy}q3-5 7-3q-2 5-7 3Z`,i%2?light:mid,'none',1,.7)}
 if(flower)for(let i=0;i<9;i++){const dx=-34+i*8,dy=-30+(i*7)%19;a+=e(dx,dy,2.6,1.3,'#f6d0ca',.85)}
 return a+'</g>';
}
export function glassWindow(id,x,y,w,h,warm=false){
 const ink='#405465',sill='#a7957d';
 return r(x-1,y-1,w+2,h+2,'#c9b79c',ink,.9,1)+r(x+1,y+1,w-2,h-2,fill(id,warm?'warmglass':'glass'),ink,1,0)+p(`M${x+2} ${y+2}h${w-4}l-${Math.max(2,w*.47)} ${Math.max(5,h*.6)}h-${Math.max(2,w*.47)}Z`,'#f7ecce','none',1,.21)+l(`M${x+w/2} ${y+1}v${h-2}M${x+1} ${y+h*.48}h${w-2}`,ink,1.15)+r(x-2,y+h,w+4,2.5,sill,ink,.65);
}
export function roofTiles(x,y,w,drop=20){
 let a='';
 for(let row=0;row<4;row++){
  const yy=y+row*drop/4,xx=x-(row*2.6),ww=w+row*5.2;
  a+=l(`M${xx} ${yy}q${ww*.5} ${row%2?2:3} ${ww} 0`,'#a6b5b0',.75,.48);
  for(let i=0;i<Math.floor(ww/13);i++)a+=l(`M${xx+5+i*13+(row%2)*3} ${yy}l-1 ${drop/4}`,'#253e50',.65,.43);
 }
 return a;
}
export function stonePath(left,top,right,endLeft,endRight,bottom){
 let a='';
 for(let i=1;i<9;i++){
  const t=(i/9)**1.45,y=top+(bottom-top)*t,x1=left+(endLeft-left)*t,x2=right+(endRight-right)*t;
  a+=l(`M${x1.toFixed(1)} ${y.toFixed(1)}Q${(x1+x2)/2} ${y-1} ${x2.toFixed(1)} ${y.toFixed(1)}`,'#a38c76',.9,.57);
  const middle=(x1+x2)/2+(i%2?3:-6);
  const t2=((i+1)/9)**1.45,y2=top+(bottom-top)*t2;
  a+=l(`M${middle} ${y}l${i%2?-2:3} ${y2-y}`,'#a38c76',.7,.48);
 }
 return a;
}
export function grasses(avoidLeft,avoidRight,yStart=280,theme='green'){
 let a='';
 const grass=theme==='dark'?'#8e9993':'#527965',glint=theme==='dark'?'#d9bd8d':'#d4dba1';
 for(let i=0;i<74;i++){
  const x=(i*71+13)%640,y=yStart+(i*37)%(360-yStart);
  if(x>avoidLeft&&x<avoidRight)continue;
  const s=.55+(y-yStart)/(360-yStart);
  a+=l(`M${x} ${y}q${-2*s} ${-4*s} ${-5*s} ${-5*s}M${x} ${y}q${.5*s} ${-7*s} ${3*s} ${-8*s}M${x} ${y}l${5*s} ${-4*s}`,grass,.8,.56);
  if(i%9===0)a+=e(x+3,y-4,1.8*s,1.1*s,glint,.8);
 }
 return a;
}
export function distantHills(id,kind){
 if(kind==='Academy')return cloudBank(id,98,54,.92)+cloudBank(id,490,42,.83)+cloudBank(id,312,20,.55)+p('M0 180Q81 117 151 170T319 168T473 157T640 171V241H0Z','#a7bbb2','none',1,.82)+p('M0 191Q65 146 154 182Q260 139 360 184Q488 137 640 193V250H0Z','#91aea4','none',1,.9);
 if(kind==='Dojo Village')return cloudBank(id,112,41,.85)+cloudBank(id,493,50,.95)+p('M0 182L78 113 121 155 210 83 285 161 375 109 462 166 546 95 640 151V243H0Z','#acbfc0')+p('M0 201L78 128 121 170 210 98 285 175 375 126 462 181 546 109 640 166V260H0Z','#93abac','none',1,.7);
 if(kind==='Cyber City'){
  let a=p('M0 235L640 235V360H0Z','#354d60');for(let i=0;i<17;i++){const x=i*40-8,h=35+(i*49)%130,y=236-h;a+=r(x,y,24+(i%4)*5,h,'#405773');for(let k=0;k<3;k++)a+=r(x+4,y+10+k*12,13,2,k%2?'#b794aa':'#7d9ca9')}
  return a+e(320,231,307,16,'#a7849e',.16);
 }
 if(kind==='Sky Isles')return cloudBank(id,94,74,.76)+cloudBank(id,539,47,.7)+cloudBank(id,285,32,.45)+cloudBank(id,40,241,1.1)+cloudBank(id,605,221,1.2)+cloudBank(id,322,325,1.9);
 if(kind==='Star Forge')return e(338,112,260,65,'#9d8198',.16)+e(170,62,195,20,'#8095ac',.11);
 return '';
}
// Roof tile lines are clipped to their real roof silhouette, never drawn over
// the walls, windows or scenery. Fine ink seams make the roof material legible.
export function pitchedRoof(id,shape,uid){
 let a=`<defs><clipPath id="${id}-tile-${uid}"><path d="${shape}"/></clipPath></defs><g clip-path="url(#${id}-tile-${uid})">`;
 const [minX,maxX,minY,maxY]={west:[116,275,84,146],east:[363,532,84,146],center:[247,392,43,109]}[uid]??[105,545,45,155];
 for(let y=minY;y<=maxY;y+=7){
  a+=l(`M${minX} ${y}H${maxX}`,'#c0cfca',.85,.35);
  for(let x=minX+(y%14?0:6);x<maxX;x+=13)a+=l(`M${x} ${y}l-3 7`,'#20394e',.9,.46);
 }
 return a+'</g>';
}
function shrub(x,y,s,flowers=false){
 let a=`<g transform="translate(${x} ${y}) scale(${s})">`+e(0,1,33,8,'#3d6455',.25);
 for(const [i,[dx,dy,sz]] of [[-20,-8,17],[0,-13,24],[22,-7,15],[10,-4,19],[-9,-3,18]].entries())a+=leafCluster(dx,dy,sz,flowers?'#a47a8c':'#638d68',flowers?'#efb7b3':'#b3c18a',flowers?'#875a73':'#486e60',i);
 if(flowers)for(let i=0;i<7;i++){const dx=-26+i*8,dy=-4-(i*11)%12;a+=c(dx,dy,1.8,'#f2d3b6',.9)}
 return a+'</g>';
}
function fringe(x,y,s=1){
 return `<g transform="translate(${x} ${y}) scale(${s})">`+p('M-13 2Q-11-15-7-16Q-5-10-2-6Q0-21 5-24Q8-15 7-7Q12-20 16-18Q16-8 12 2Z','#4e775f','#456754',.75)+l('M1 0l4-16M9 0l3-13','#b8c18a',1,.72)+'</g>';
}
function rock(x,y,s=1){
 return `<g transform="translate(${x} ${y}) scale(${s})">`+e(0,2,14,4,'#3b4a59',.24)+p('M-13 1L-8-7 2-12 11-6 14 2 4 6-8 5Z','#8d827b','#615f66',1)+p('M-8-7L2-12 11-6 1-5-7 1Z','#b9a895')+p('M1-5L11-6 14 2 4 6Z','#756e71')+'</g>';
}
export function sceneAccents(theme,id){
 let a='';
 if(theme==='Academy'){
  // Warm masonry highlights, clock trim, wings and central entryway.
  for(const [x1,x2] of [[142,152],[225,246],[393,404],[477,502]])for(let y=149;y<232;y+=12){
   a+=l(`M${x1} ${y}H${x2}`,'#b8a184',.65,.38);
   for(let x=x1+8+(y%24?5:0);x<x2;x+=22)a+=l(`M${x} ${y}v8`,'#c2ad91',.58,.33);
  }
  a+=p('M264 109L276 118V240H263Z','#b08a71')+p('M365 110L375 108V240H365Z','#a78b78')+
   l('M270 114H370M269 239H371','#f5e3bc',2.6)+l('M287 151H353M286 181H354','#bda98a',1.4)+
   l('M298 199Q320 178 342 199M305 242V203Q320 190 335 203V242','#ead5ab',1.6)+l('M320 203V241','#364e5d',1.5)+
   c(319,140,13,'#f7e9ca',.78)+l('M320 140V129M320 140l9 3','#3c5362',2)+c(320,140,1.6,'#3c5362')+
   l('M320 124v3M320 153v3M304 140h3M333 140h3','#695c4d',1);
  for(const x of [143,242,393,492])a+=r(x,141,4,93,'#cfbfa4','#9b947f',.8);
  for(const [x,y] of [[163,272],[477,271],[141,284],[500,286]])a+=e(x,y,26,9,'#5d8068',.83)+e(x-7,y-4,18,6,'#9aac80',.86);
  a+=pitchedRoof(id,'M117 133L219 88L274 136L259 140L219 104L125 145Z','west')+pitchedRoof(id,'M366 133L421 88L531 133L519 144L421 103L375 145Z','east')+pitchedRoof(id,'M249 107L320 45L391 107Z','center')+
  l('M249 107L320 45 391 107M117 133L219 88 274 136M366 133L421 88 531 133','#364e62',1.6)+l('M320 47L315 102H252','#7d9da2',1.2,.9);
  a+=p('M117 235H274L282 242H117Z M366 235H524V242H358Z','#6d7868','none',1,.52);
  a+=stonePath(284,244,356,208,432,360)+grasses(205,434,276)+shrub(93,286,.65,true)+shrub(547,286,.64,true)+shrub(132,254,.65)+shrub(509,254,.64)+shrub(40,344,.98)+shrub(604,345,1.02);
  for(const [x,y,s] of [[19,357,1],[75,351,.73],[172,343,.46],[475,341,.52],[560,350,.69],[626,357,1]])a+=fringe(x,y,s);
 }else if(theme==='Dojo Village'){
  a+=roofTiles(246,113,145,10)+roofTiles(213,151,212,12)+roofTiles(278,82,85,7);
  for(const [cx,cy,w] of [[320,101,74],[320,139,112]])for(let i=0;i<5;i++)a+=r(cx-w/2+i*w/5,cy,10,13,'#d5b387','#8f7056',.8,1);
  for(let x=216;x<=422;x+=13)a+=l(`M${x} 174v8`,'#694e40',2,.76);
  for(let x=225;x<425;x+=37)for(let y=193;y<238;y+=10)a+=l(`M${x} ${y}h14`,'#9f7e60',.8,.66);
  a+=l('M206 241H434M218 244H421','#cc9d68',2)+l('M206 240L204 264M434 240L439 264','#4e4f4c',2);
  for(const x of [180,460])a+=r(x,220,9,41,'#846b52','#594f44',.7)+r(x-4,208,17,14,'#efd09c','#87664f',1,2)+p(`M${x-7} 208l15-10 15 10Z`,'#5f6a66','#4d554e',1)+l(`M${x+4} 209v12`,'#a57853',1);
  a+=stonePath(277,285,363,217,423,360)+grasses(214,426,284)+shrub(44,339,.77,true)+shrub(597,343,.81,true)+shrub(114,282,.64)+shrub(526,285,.61);
  for(const [x,y,s] of [[21,355,.8],[79,345,.48],[157,334,.36],[480,332,.48],[583,349,.72]])a+=fringe(x,y,s);
  for(const [x,y,s] of [[155,296,.7],[488,299,.72],[112,326,.9],[558,329,1]])a+=rock(x,y,s);
  for(let i=0;i<27;i++){const x=(i*47+13)%640,y=114+(i*31)%235;if(x>201&&x<439&&y<252)continue;a+=e(x,y,2.5,1.25,i%3?'#e4b4b7':'#f5d5c9',.8)}
 }else if(theme==='Cyber City'){
  a+=p('M0 301L640 301V360H0Z','#7891a0','none',1,.08);
  // Distinct towers and roof equipment in the restrained cyan/rose palette.
  for(const [x,y,h] of [[269,52,22],[451,67,31],[125,78,18],[611,92,16]]){
   a+=l(`M${x} ${y}v-${h}M${x-6} ${y-5}h12`,'#85a5b1',1.5)+c(x,y-h,2.2,'#e7bed2',.89);
  }
  a+=p('M240 58H320V81L310 75H247Z','#32536d','#829cac',1)+l('M246 62H314','#b7d7d4',2.2,.93)+
   p('M420 74H505V95L490 87H432Z','#2f4563','#839eb3',1)+l('M427 79H498','#c6a4c8',2.25,.9);
  for(const x of [16,95,239,338,420,522])a+=e(x+26,303,31,17,fill(id,'neon'),.75);
  for(let i=0;i<14;i++){const x=14+i*46; a+=p(`M${x} 307l14 3 4 28-20-5Z`,i%2?'#a78baf':'#80c7c6','none',1,.13);}
  a+=l('M3 281H637','#a9c8cd',1.2,.42)+l('M68 265h16M155 265h16M462 265h16M571 265h16','#e8d0b0',2.1);
  for(let i=0;i<27;i++){const x=(i*47+9)%640,y=315+(i*29)%40;a+=l(`M${x} ${y}h${8+i%5*5}`,i%2?'#a4d1ce':'#dca0b8',1.6,.19)}
  a+=p('M286 264H354L437 360H203Z','#172d43','none',1,.16)+l('M247 313H393M229 337H411','#80a7ac',1.1,.7)+l('M290 267L263 360M350 267L377 360','#cda5af',1,.72);
  for(const x of [64,172,468,576])a+=l(`M${x} 288v-33l9-7h15`,'#34465f',2)+r(x+16,246,11,4,'#d6b6d4','#7a91a7',.5,2);
  for(const [x,y] of [[252,87],[432,97],[104,102],[351,124]])a+=r(x,y,32,8,'#1d354e','#b9a4bd',.9,1)+l(`M${x+3} ${y+4}h26`,'#d1a4b8',1.4,.8);
  a+=l('M0 287H640','#8bd0cd',1.1,.8)+l('M0 308H640','#b383a2',1,.7);
 }else if(theme==='Sky Isles'){
  a+=l('M171 129Q211 154 242 194M400 191Q449 154 475 118','#887d70',.8,.8);
  for(let i=0;i<9;i++){const x=172+i*7.4,y=130+(i/8)**1.3*59;a+=l(`M${x} ${y-1}l6-2`,'#f0dcb2',1.7)}
  for(let i=0;i<10;i++){const x=405+i*7.1,y=187-(i/9)*64;a+=l(`M${x} ${y}l6 2`,'#f0dcb2',1.65)}
  for(let y=132;y<191;y+=10)a+=l(`M${300-(y-130)*.055} ${y}h${34+(y-130)*.11}`,'#b99e7f',.65,.68);
  a+=l('M301 112L317 96 333 111M313 153V175M321 154V174','#f5e1b7',1.5)+
   l('M318 125L298 72M318 125L377 102M318 125L341 185M318 125L262 152','#f5d797',1.9,.9)+
   c(318,126,5,'#d2a266')+l('M312 253Q300 299 294 328M322 251Q310 299 310 323','#f0fbef',1.6,.82)+e(299,334,17,4,'#d0e5db',.35);
  for(const [x,y,s] of [[83,289,.25],[557,297,.25],[94,119,.24],[502,104,.21],[286,209,.32],[351,211,.32]])a+=fringe(x,y,s);
  a+=l('M8 187Q43 181 80 190M562 167Q604 174 637 164M18 260Q53 250 95 255','#f5ede0',1.3,.62)+l('M210 79Q228 72 249 77 M418 65Q434 60 450 63','#f8efe1',1.2,.58);
  for(const [x,y] of [[75,287],[552,296],[108,117],[515,103]])a+=p(`M${x-12} ${y}q5-5 11-3q7-3 16 2l-12 3Z`,'#c9d39a','none',1,.75);
 }else if(theme==='Star Forge'){
  a+=p('M196 169Q225 111 319 108Q405 110 444 169L429 164Q388 123 319 121Q254 120 212 164Z','#f5d3a2','none',1,.45)+l('M203 183H437M201 190H439','#f0ca94',1.9,.8)+l('M214 245H288M352 245H426','#ad9277',1.3);
  for(let i=0;i<13;i++){const x=209+i*18;a+=r(x,186,9,2.8,'#6b6370')}
  for(const x of [230,274,356,400])a+=r(x,194,5,55,'#b48f71','#9b7e6d',.7);
  a+=l('M294 208Q320 187 346 208M302 249V213Q320 199 338 213V249','#f3d7ae',1.4)+l('M320 213V249','#344e61',1.2)+
  l('M320 89V178M276 133H364','#dcc294',.85)+c(320,133,7,'#f5d4a0')+c(292,140,3.1,'#abc3c7')+c(346,119,3.1,'#c9a4a3');
  for(const x of [80,128,530,574])a+=l(`M${x+15} 190v62M${x+5} 254h20`,'#c4ad8d',1.25)+c(x+15,179,4.5,'#ffdfad');
  a+=stonePath(282,249,358,236,404,360);
  for(const [x,y,s] of [[32,310,.85],[61,328,1.1],[148,303,.65],[184,346,.9],[218,321,.55],[452,316,.73],[516,344,1.05],[605,310,.72]])a+=rock(x,y,s);
  for(const x of [208,229,411,432])a+=l(`M${x} 177Q${(x+320)/2} 110 320 103`,'#d2b18d',1.2,.68);
  a+=l('M194 170Q233 99 320 99Q405 99 446 170 M188 175H452','#e7c49d',1.65,.8)+l('M254 135L266 142 M385 135L374 142','#e7c49d',1.15,.68)+l('M270 190V245M370 190V245','#826e62',1);
  for(let i=0;i<12;i++){const x=(i*51+15)%640,y=283+(i*27)%75;if(x<230||x>410)a+=l(`M${x} ${y}l6-2 4 3`,'#a5988c',.9,.67);}

  for(let i=0;i<16;i++){const x=(i*93+31)%640,y=18+(i*41)%142;a+=l(`M${x-3} ${y}h6M${x} ${y-3}v6`,'#f1d4a6',.85,.7)}
 }
 return a;
}
