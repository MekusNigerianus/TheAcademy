import {fullBodyArt} from './body-art.mjs';
// Original, parameterized vector study for Academy. Review only until approved.
export const HAIR = {
 soft:['Mop','Tousled','Side part','Bun','Long','Curly','Locs','High-top fade','Short fade','360 waves','Cornrows','Twists'],
 sharp:['Wild','Swept','Shaggy','Flat-top','Long','Tied back','Locs','High-top fade','Short fade','360 waves','Cornrows','Twists','Surge'],
 classic:['Mop','Side part','Curly','Short fade','Long','Cornrows']
};
const palette={ink:'#232633',warm:'#c98c57',deep:'#8a4d32',light:'#f5c792',hair:'#292936',highlight:'#6f615f',kit:'#365e82',trim:'#f6dfb8'};
const path=(d,fill,stroke='none',w=2)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const ellipse=(cx,cy,rx,ry,fill,stroke='none',w=2)=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const line=(d,color,w=2)=>path(d,'none',color,w);
const safeColor=(value,fallback)=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value:fallback;
function mix(a,b,m){
 const h=x=>parseInt(x,16);
 return '#'+[1,3,5].map(i=>Math.round(h(a.slice(i,i+2))*(1-m)+h(b.slice(i,i+2))*m).toString(16).padStart(2,'0')).join('');
}
const KIT_BODY='M78 142 L75 155 Q50 160 29 174 L15 221 L175 221 L162 174 Q143 160 119 155 L116 142Z';
function jerseyPattern(pattern,id,kit){
 const secondary=mix(kit,'#e9d5b4',.8),trim=mix(kit,'#202b39',.28);
 let layer='';
 if(pattern==='hoops')for(let y=177;y<221;y+=20)layer+=path(`M30 ${y}H160V${y+9}H30Z`,secondary);
 if(pattern==='stripes')for(let x=52;x<146;x+=24)layer+=path(`M${x} 158h12v63h-12Z`,secondary);
 if(pattern==='sash')layer=path('M42 160L57 154L151 221H128Z',secondary);
 if(pattern==='half')layer=path('M96 158H176V221H96Z',secondary);
 if(pattern==='gold')layer=path('M40 215L96 179L150 215L150 221H138L96 194L54 221H40Z','#d4ad66')+line('M50 205L96 175L143 205',trim,1);
 return layer?`<g id="${id}-pattern-${pattern}" clip-path="url(#${id}-jerseyclip)">${layer}</g>`:'';
}
function flair(id,skin){
 return ellipse(66,116,10,5,`url(#${id}-cheek)`)+ellipse(125,116,9,5,`url(#${id}-cheek)`);
}
function magpieFriend(){
 return path('M151 170Q143 159 147 152Q151 143 160 149Q168 151 169 163L181 184 166 179 163 188 157 185 156 175Z','#263846','#222633',1.65)+path('M150 160Q148 154 154 153Q161 155 162 165L158 175 153 173Z','#f4eddb','#263846',1)+path('M163 152L171 155L165 158Z','#995c42','#222633',.8)+ellipse(160,153,1.5,1.8,'#f5e7ca')+ellipse(160.3,153,0.7,.9,'#222633')+line('M156 176l-1 6M163 179l1 5','#856b50',1.1)+path('M148 164L159 167L154 173Z','#88a5ab');
}
function sparklesArt(){
 return [[27,30,5],[163,29,7],[174,101,4],[20,116,3]].map(([x,y,r])=>path(`M${x} ${y-r}L${x+1.7} ${y-1.7}L${x+r} ${y}L${x+1.7} ${y+1.7}L${x} ${y+r}L${x-1.7} ${y+1.7}L${x-r} ${y}L${x-1.7} ${y-1.7}Z`,'#f6e3b2','#c1935b',.7)).join('');
}
export function renderHero({style='soft',hair='Mop',gear=false,outfit=gear?'wizard':'soccer',skin=palette.warm,hairColor=palette.hair,kit=palette.kit,number=7,pattern='plain',eyeColor='#85542f',eyeStyle='Bright',mouth='Smile',glasses:glassesChoice=gear?'Round':'none',faceMark='none',scarfColors=gear?['#bd6843','#243850']:null,robeColor=gear?'#46415e':null,hat:hatChoice=gear,headband=false,sparkles=false,magpie=false,aura=false,id='hero',background=true,fullBody=false}={}){
 skin=safeColor(skin,palette.warm);hairColor=safeColor(hairColor,palette.hair);kit=safeColor(kit,palette.kit);eyeColor=safeColor(eyeColor,'#85542f');
 pattern=['plain','hoops','stripes','sash','half','gold'].includes(pattern)?pattern:'plain';
 eyeStyle=['Bright','Focused','Gentle'].includes(eyeStyle)?eyeStyle:'Bright';mouth=['Smile','Grin','Calm','Determined'].includes(mouth)?mouth:'Smile';
 glassesChoice=['Round','Square'].includes(glassesChoice)?glassesChoice:'none';
 const scarfMain=safeColor(scarfColors?.[0],'#bd6843'),scarfTrim=safeColor(scarfColors?.[1],'#243850');
 const robeFill=safeColor(robeColor,'#46415e');
 const skinLight=mix(skin,'#ffe4bf',.23),skinDeep=mix(skin,'#39272f',.23),hairLight=mix(hairColor,'#b5a398',.29),hairDeep=mix(hairColor,'#1d2331',.32);

 if(!Object.hasOwn(HAIR,style))style='soft';if(!HAIR[style].includes(hair))hair=HAIR[style][0];
 // Two distinct identities; the full wizard gear fit is never a soccer kit.
 if(outfit!=='wizard'&&outfit!=='soccer')outfit='soccer';if(gear)outfit='wizard';
 const hatOn=outfit==='wizard'&&hatChoice===true,scarfOn=outfit==='wizard'&&Array.isArray(scarfColors)&&scarfColors.length===2,robeOn=outfit==='wizard'&&typeof robeColor==='string',glassesOn=glassesChoice!=='none';
 // A prefix supplied by callers avoids collisions between inline SVGs.
 id=String(id).replace(/[^a-zA-Z0-9_-]/g,'')||'hero';
 const ink=palette.ink, sharp=style==='sharp',classic=style==='classic',s=classic?skin:`url(#${id}-skin)`,h=classic?hairColor:`url(#${id}-hair)`,k=classic?kit:`url(#${id}-kit)`,w=sharp?2.7:2.1;
 let detailIndex=0;
 // Decorative marks are contained by the same geometry as the fill.
 // Redraw the outline last, so a highlight cannot leak across the ink.
 const detailClip=(shape,art,kind='hair')=>{
  const clip=id+'-'+kind+'-'+detailIndex++;
  return `<defs><clipPath id="${clip}">${shape}</clipPath></defs><g clip-path="url(#${clip})">${art}</g>`;
 };
 const hp=d=>path(d,h,ink,w);
 const streak=d=>line(d,hairLight,1.35);
 const hairPanel=(d,art='')=>path(d,h)+detailClip(path(d,'white'),art)+path(d,'none',ink,w);
 const coil=(x,y,rx,ry,art)=>{
  const shape=ellipse(x,y,rx,ry,'white');
  return ellipse(x,y,rx,ry,h)+detailClip(shape,art,'coil')+ellipse(x,y,rx,ry,'none',ink,1.5);
 };
 // A solid unoutlined root cap prevents accidental skin gaps without leaving
 // a second outline running through the individual locks/spikes.
 const cap=path('M44 91 Q39 48 62 35 Q94 16 126 35 Q151 52 145 91 L137 106 L133 73 Q110 55 79 65 L55 91 L49 106Z',h);
 // The strand texture follows the actual curve, not unrelated x/y positions.
 // Masks use the inner stroke itself, so even rotated or tightly curved
 // braids cannot spill beyond their hair-colored edges.
 const strandArt=(d,width,braid=false)=>{
  const mask=id+'-strand-'+detailIndex++;
  const inside=width-2.1;
  // Sample the same quadratic centerline that forms the strand.
  // A short arc across the local tangent gives a wrapped fiber/braid ridge.
  const values=d.match(/-?\d+(?:\.\d+)?/g).map(Number);
  let [x0,y0]=values, highlightPath='',ridges='';
  const fmt=n=>n.toFixed(2);
  for(let j=2;j<values.length;j+=4){
   const [cx,cy,x1,y1]=values.slice(j,j+4);
   const length=Math.hypot(cx-x0,cy-y0)+Math.hypot(x1-cx,y1-cy);
   const count=Math.max(2,Math.ceil(length/4));
   for(let i=0;i<=count;i++){
    const t=i/count,u=1-t;
    const x=u*u*x0+2*u*t*cx+t*t*x1,y=u*u*y0+2*u*t*cy+t*t*y1;
    const dx=2*u*(cx-x0)+2*t*(x1-cx),dy=2*u*(cy-y0)+2*t*(y1-cy);
    const norm=Math.hypot(dx,dy)||1,tx=dx/norm,ty=dy/norm;
    let nx=-ty,ny=tx;
    if(nx+ny>0){nx=-nx;ny=-ny}
    const light=inside*.18;
    highlightPath+=(j===2&&i===0?'M':'L')+fmt(x+nx*light)+' '+fmt(y+ny*light)+' ';
    if(i>0&&i<count&&(braid||i%2===0)){
     const r=inside*.32, bend=braid?1.15:.65;
     const d2=`M${fmt(x+nx*r-tx*bend)} ${fmt(y+ny*r-ty*bend)} Q${fmt(x+tx*bend)} ${fmt(y+ty*bend)} ${fmt(x-nx*r-tx*bend)} ${fmt(y-ny*r-ty*bend)}`;
     ridges+=line(d2,braid?hairLight:hairDeep,braid?.85:.9);
    }
   }
   x0=x1;y0=y1;
  }
  const highlights=line(highlightPath,hairLight,braid?.75:1.15);
  return line(d,ink,width)+line(d,hairColor,inside)+`<defs><mask id="${mask}" maskUnits="userSpaceOnUse" x="0" y="0" width="190" height="222">${line(d,'white',inside)}</mask></defs><g mask="url(#${mask})">${highlights}${ridges}</g>`;
 };
 let back='',front=cap;
 if(['Long','Locs','Cornrows','Tied back'].includes(hair)){
   if(hair==='Long') back=hairPanel('M49 61 Q49 25 92 25 Q142 24 151 65 Q157 110 169 157 Q141 150 128 165 L63 165 Q35 170 23 155 Q42 120 40 80Z',streak('M47 92 Q40 132 32 150 M136 80 Q148 130 157 150'));
   else if(hair==='Tied back')back=hp('M133 63 Q166 58 160 81 Q175 97 159 107 L145 97 L152 118 Q124 98 127 72Z');
   else {
     const braid=hair==='Cornrows',count=braid?4:6;
     for(const side of [-1,1])for(let i=0;i<count;i++){
       const x=95+side*(42+i*2.4),mid=x+side*(4+i*1.5),endX=x+side*(9+i*2.3),endY=144+(i%3)*6;
       const strand=`M${x} ${62+i*2} Q${mid} 107 ${endX} ${endY}`;
       back+=strandArt(strand,braid?8:11,braid);
     }
   }
 }
 switch(hair){
 case 'Mop':front+=hairPanel('M43 82 Q29 74 43 62 Q28 50 52 48 Q39 36 65 36 Q63 22 87 29 Q103 15 118 31 Q142 25 146 48 Q160 53 148 70 L143 91 Q133 79 124 62 Q112 84 106 87 L103 62 Q90 81 76 86 L82 62 Q63 78 52 88 L54 72Z',streak('M48 60 Q66 43 88 42 M82 35 Q108 32 123 47 M114 41 Q136 44 140 62'));break;
 case 'Tousled':front+=hairPanel('M39 82 L32 69 Q46 64 37 51 L58 47 L51 29 L80 35 L93 19 L105 32 L131 28 L130 42 L151 44 L143 59 L157 67 L142 90 L134 71 L118 79 L116 55 L87 87 L91 62 L63 79 L62 65 L49 91Z',streak('M54 52 L83 45 L99 35 M99 43 L123 38 L141 53'));break;
 case 'Side part':front+=hairPanel('M42 84 Q29 61 48 38 Q72 18 112 29 Q153 34 149 79 L136 90 Q138 63 116 52 Q83 79 47 71 L49 90Z',streak('M49 59 Q93 36 116 47 M62 42 Q89 28 112 42 M124 49 Q140 56 141 72'));break;
 case 'Bun':front=coil(96,24,23,19,streak('M77 33 Q87 16 101 14 M90 31 Q111 13 114 23'))+front+hairPanel('M42 84 Q37 40 78 30 Q122 18 146 53 L140 88 Q130 68 111 49 Q82 63 53 80 L49 93Z',streak('M49 64 Q75 42 100 37 M113 43 Q136 55 139 70'));break;
 case 'Long':front+=hairPanel('M43 91 Q36 55 61 36 Q86 18 99 38 Q123 19 145 48 Q153 72 140 103 L135 85 Q141 62 104 48 Q87 56 55 94 L48 120 L43 111Z',streak('M52 80 Q70 41 96 39 M110 39 Q132 52 138 75'));break;
 case 'Curly':{
  for(let i=0;i<17;i++){const angle=Math.PI+i*Math.PI/16,x=95+55*Math.cos(angle),y=76+44*Math.sin(angle);front+=coil(x,y,12,11,line(`M${x-5} ${y+1}q-3 -8 6 -6`,hairLight,1.5))}
  for(let i=0;i<8;i++){const x=49+i*12,y=65-(i%3)*4;front+=coil(x,y,10,11,line(`M${x-4} ${y+3}q-5 -8 4 -9`,hairLight,1.4))}break;}
 case 'Locs':{
   // Individual locs follow curved roots and taper gently. A continuous cap
   // keeps the forehead free of accidental transparent gaps.
   front=hp('M43 92 Q32 61 54 36 Q89 16 121 32 Q150 43 148 87 L139 93 L134 65 Q93 48 56 68 L50 89Z');
   const strands=[
    ['M79 34Q57 36 50 58Q44 72 43 94',10],
    ['M89 30Q69 32 61 51Q56 64 49 79',11],
    ['M96 31Q82 38 78 54Q75 68 65 85',11],
    ['M101 32Q100 45 91 57Q88 67 85 80',10],
    ['M105 33Q119 40 113 56Q112 67 105 79',10],
    ['M111 34Q135 38 131 57Q128 70 123 82',11],
    ['M119 37Q146 48 144 69Q145 80 148 95',10]
   ];
   for(const [d,width] of strands)front+=strandArt(d,width+2);
   break;}
 case 'High-top fade':case 'Short fade':case '360 waves':case 'Flat-top':{
   const tall=hair==='High-top fade'||hair==='Flat-top',top=tall?26:40;
   const silhouette=hair==='High-top fade'?'M43 87 L42 55 Q40 43 46 34 Q48 26 60 27 Q70 19 83 23 Q97 18 112 23 Q130 20 140 29 Q151 31 149 56 L145 89 L136 89 L134 65 Q95 54 56 65 L53 89Z':
    hair==='Flat-top'?'M43 89 L42 43 L48 26 Q92 18 140 25 L149 43 L146 89 L137 89 L134 65 Q95 54 56 65 L53 89Z':
    'M43 89 Q34 53 58 40 Q95 24 132 40 Q156 53 146 89 L137 89 L134 65 Q95 54 56 65 L53 89Z';
   let details=path('M43 64 L56 65 L53 89 L43 89Z M134 65 L148 64 L145 89 L137 89Z',`url(#${id}-fade)`);
   if(hair==='360 waves'){
    for(let i=0;i<5;i++){
     const y=60-i*5.3;
     details+=line(`M${46+i*1.7} ${y+3} Q68 ${y-8} 83 ${y-7} Q103 ${y-13} 120 ${y-6} Q132 ${y-4} ${145-i*1.7} ${y+4}`,hairLight,1.8)+line(`M${48+i*1.7} ${y+5} Q95 ${y-12} ${143-i*1.7} ${y+5}`,ink,1.05)
    }
   }else if(hair!=='Flat-top'){
    for(let row=0;row<(tall?6:3);row++)for(let j=0;j<15;j++){
     const x=50+j*6.35+(row%2)*2,y=top+7+row*5.1+(j%3)*1.6;
     if((x<59||x>134)&&row===0)continue;
     details+=line(`M${x-1.6} ${y+1}q-2.5 -3.5 1 -3.4q3 .3 1.2 3`,(j+row)%3?hairLight:mix(hairColor,'#b5a398',.18),.95)
    }
   }
   // Clean squared lineup; softly faded temple edges.
   details+=line('M55 67 L58 64 Q96 54 133 64 L135 67',ink,2.1);
   front=hairPanel(silhouette,details);
   break;}
 case 'Cornrows':{
   front=hp('M43 93 Q34 52 62 35 Q95 18 127 35 Q153 50 146 93 L138 87 L135 66 Q98 47 56 67 L51 89Z');
   // Parallel curved rows with narrow visible part lines and repeated stitches.
   const braids=[
    'M49 73Q44 51 69 36Q84 29 97 29',
    'M61 65Q54 43 81 33Q96 29 107 33',
    'M73 61Q64 38 94 31Q109 32 120 38',
    'M86 59Q76 36 107 33Q125 37 132 46',
    'M99 58Q94 37 120 39Q137 48 138 55',
    'M112 60Q111 43 132 46Q145 54 145 66',
    'M125 63Q128 50 141 56Q149 68 141 84'
   ];
   for(const d of braids)front+=line(d,mix(skin,hairColor,.55),7.8)+strandArt(d,6.5,true);
   break;}
 case 'Twists':{
   front=hp('M43 85 Q32 48 65 31 Q95 18 126 31 Q156 47 147 87 L137 86 L134 64 Q95 50 57 66 L52 88Z');
   for(let i=0;i<12;i++){
    const x=41+i*9.6,y=54-Math.sin(i/11*Math.PI)*26,tilt=-35+i*6;
    front+=`<g transform="rotate(${tilt} ${x} ${y})">`+coil(x,y,9,14,line(`M${x-5} ${y-8}q12 2 9 7q-12 1 -8 9`,hairLight,1.5)+line(`M${x-4} ${y-2}q10 0 9 5`,hairDeep,1.1))+'</g>';
   }
   for(let i=0;i<8;i++){
    const x=49+i*13,y=65-(i%3)*4,tilt=(i%2?-29:24);
    front+=`<g transform="rotate(${tilt} ${x} ${y})">`+coil(x,y,8.8,12.5,line(`M${x-5} ${y-7}q12 1 9 7q-11 1 -8 8`,hairLight,1.5))+'</g>';
   }
   break;}
 case 'Wild':front+=hairPanel('M44 96 L22 70 L45 67 L25 42 L61 49 L48 16 L86 33 L95 9 L111 32 L143 19 L133 41 L162 43 L147 58 L165 77 L143 91 L128 61 L112 83 L106 58 L77 87 L84 60 L52 84Z',streak('M39 54 L79 48 L55 27 M86 44 L95 24 L112 48 M116 48 L144 33'));break;
 case 'Swept':front+=hairPanel('M43 93 L28 69 L43 57 L26 48 L65 34 L53 21 L96 30 L135 12 L131 31 L158 25 L143 48 L165 51 L141 78 L134 90 L121 60 L99 81 L103 56 L53 86Z',streak('M47 60 L103 39 L139 33 M85 51 L124 29'));break;
 case 'Shaggy':front+=hairPanel('M41 96 L31 77 L39 52 L26 39 L59 42 L57 23 L91 30 L107 18 L130 31 L149 32 L144 51 L161 60 L147 96 L135 87 L128 65 L107 90 L110 58 L84 82 L86 58 L58 91 L57 74Z',streak('M45 53 L83 43 L109 33 M96 51 L129 44 L143 61'));break;
 case 'Tied back':front+=hairPanel('M44 92 Q34 53 62 36 Q91 19 126 30 L150 47 L142 87 L136 78 Q122 55 111 48 L53 83Z',streak('M49 64 Q78 39 111 37 M69 62 Q104 43 130 41'));break;
 case 'Surge':front+=hairPanel('M43 93 L29 75 L48 60 L24 56 L67 40 L56 23 L96 32 L137 6 L130 27 L170 13 L152 38 L176 34 L154 57 L165 64 L142 87 L131 67 L103 84 L109 58 L55 85Z',path('M96 32 L137 6 L130 27 L170 13 L152 38 L176 34 L154 57 L125 48Z',`url(#${id}-surgetip)`)+streak('M43 61 L105 41 L145 23'));break;
 }
 const faceD=sharp?'M49 77 Q54 51 91 51 Q137 50 143 78 L139 112 Q133 130 121 139 L101 151 L78 143 Q65 134 58 120Z':'M48 78 Q52 48 95 49 Q136 49 143 78 L139 111 Q132 137 100 151 Q72 147 57 123 Q49 106 48 78Z';
 const face=path(faceD,s);
 const jawShade=sharp?'M134 79Q143 88 140 108Q134 135 101 151Q119 136 126 117Q132 101 134 79Z':'M133 84Q144 102 135 121Q124 141 101 151Q119 138 124 119Q130 101 133 84Z';
 const faceShading=classic?'':`<g clip-path="url(#${id}-faceclip)">`+
   path(jawShade,`url(#${id}-skinshadow)`)+
   // The background retains manga screentone. Face shading stays smooth:
   // a universal hairline strip or individual face dots read as artifacts.
   flair(id,skin)+'</g>';
 let eyes='';
 const focused=eyeStyle==='Focused',gentle=eyeStyle==='Gentle';
 for(const [x,flip] of [[73,1],[118,-1]]){
   if(classic){eyes+=ellipse(x,98,8,focused?6.5:gentle?8:10,'#fff7e7',ink,1.5)+ellipse(x+1,99,4.7,focused?4.5:gentle?6:7.4,eyeColor,ink,.8)+ellipse(x-1,95,2,2,'white')+line(`M${x-10} 84 Q${x} ${focused?82:80} ${x+9} 84`,ink,2.4);continue}
   const eyeD=focused?`M${x-14} 94 Q${x-7} 90 ${x+13} 90 Q${x+11} 103 ${x-3} 105 Q${x-11} 103 ${x-14} 94Z`:gentle?`M${x-13} 98 Q${x-6} 88 ${x+2} 90 Q${x+9} 90 ${x+13} 98 Q${x+8} 106 ${x} 107 Q${x-9} 107 ${x-13} 98Z`:sharp?`M${x-14} 95L${x-5} 89L${x+10} 88L${x+14} 94Q${x+8} 107 ${x-2} 108Q${x-10} 106 ${x-14} 95Z`:`M${x-13} 96 Q${x-8} 87 ${x+1} 88 Q${x+9} 88 ${x+13} 95 Q${x+9} 107 ${x+1} 109 Q${x-9} 109 ${x-13} 96Z`;
   const eyeId=id+'-eye-'+(flip===1?'left':'right');
   eyes+=`<defs><clipPath id="${eyeId}"><path d="${eyeD}"/></clipPath></defs>`+path(eyeD,'#fff8ef',ink,1.05)+
    `<g clip-path="url(#${eyeId})">`+ellipse(x+1,98,focused?6.6:7.1,focused?7.2:8.9,`url(#${id}-iris)`,ink,.75)+
    path(`M${x-6} 95Q${x+1} 91 ${x+8} 95L${x+7} 97Q${x+1} 95 ${x-6} 97Z`,mix(eyeColor,'#28242b',.50))+
    ellipse(x+1,98.5,3,5.5,'#28242b')+ellipse(x-1.5,94,2,2.2,'#fffef3')+ellipse(x+4,102,1.15,1.1,'#f8e4bc')+
    line(`M${x-3} 103q3 3 7 1`,mix(eyeColor,'#f6d7aa',.5),1)+ '</g>'+
    line(focused?`M${x-14} 94 Q${x-8} 89 ${x+13} 90`:gentle?`M${x-14} 98 Q${x-7} 87 ${x+2} 90 Q${x+9} 90 ${x+14} 98`:sharp?`M${x-14} 95L${x-5} 89L${x+10} 88L${x+14} 94`:`M${x-14} 96 Q${x-7} 85 ${x+2} 88 Q${x+9} 88 ${x+14} 95`,ink,focused?2.5:2.35)+
    line(`M${x-9} ${focused?105:108}Q${x} ${focused?108:111} ${x+9} ${focused?103:106}`,skinDeep,.85)+
    path(focused?`M${x-14} 84 L${x+11} 79 L${x+14} 82 L${x-12} 87Z`:`M${x-14} 85 Q${x-1} 78 ${x+13} 83 L${x+12} 86 Q${x-1} 82 ${x-13} 88Z`,ink);
 }
 const jersey=path(KIT_BODY,k)+`<g clip-path="url(#${id}-jerseyclip)">`+jerseyPattern(pattern,id,kit)+path('M75 155 L96 171 L119 155 L124 160 L96 180 L69 160Z','#f9e6c7',ink,1.6)+path('M24 189 L41 196 L36 221 L15 221Z',mix(kit,'#202b3c',.45))+path('M151 196 L168 188 L175 221 L156 221Z',mix(kit,'#202b3c',.45))+line('M39 175 L50 210 M152 176 L140 220',mix(kit,'#c6d8dd',.5),1.45)+
  (!classic?path('M32 177 L54 165 L68 170 L47 182Z M126 170 L144 165 L163 177 L148 183Z',mix(kit,'#c3d9e0',.36))+path('M42 203 L52 220 L47 220 L38 211Z M137 194 L146 218 L155 221 L146 203Z',mix(kit,'#202c44',.36))+line('M58 188 L61 214 M130 188 L128 212',mix(kit,'#d3e2df',.37),1.1):'')+
  '</g>'+path(KIT_BODY,'none',ink,w)+`<text x="96" y="210" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="27" fill="white" stroke="${ink}" stroke-width="2.8" paint-order="stroke">${Number.isInteger(number)&&number>=0&&number<=99?number:7}</text>`;
 const mouthArt=mouth==='Grin'?path('M83 125Q96 132 112 124Q107 138 97 138Q86 136 83 125Z','#573132',ink,1.3)+path('M85 126Q96 131 110 125L106 130Q96 134 88 130Z','#fff5e4'):mouth==='Calm'?line('M88 130Q98 131 107 128',ink,1.6):mouth==='Determined'?line('M86 129Q98 127 110 129',ink,1.8):line('M84 128 Q96 134 111 126',ink,1.85);
 const faceArt=faceMark==='Freckles'?[ [60,115],[65,117],[69,114],[74,116],[116,115],[121,117],[126,114],[130,116]].map(([x,y])=>ellipse(x,y,.8,.65,skinDeep)).join(''):faceMark==='Star'?path('M64 111L65.5 115L70 115L66.5 118L68 122L64 119.5L60 122L61.5 118L58 115L62.5 115Z','#e9bc80',skinDeep,.7):'';
 const band=path('M48 77Q94 61 143 77L141 85Q95 72 49 85Z',kit,ink,1.2)+line('M51 78Q95 66 140 78',mix(kit,'#f6e4c4',.45),1);
 const uniform=path('M78 142 L75 155 Q50 160 29 174 L15 221 L175 221 L162 174 Q143 160 119 155 L116 142Z','#ded4bf',ink,w)+
  path('M72 155 L96 179 L122 155 L140 164 L151 221H42L51 164Z','#55506a',ink,2)+
  path('M75 155 L96 171 L83 181 L66 161Z M119 155 L96 171 L110 181 L128 161Z','#f5e9d6',ink,1.6)+
  path('M92 176L100 176L103 221H89Z','#39364b')+
  ellipse(96,189,2.3,2.6,'#d6b37b',ink,.7)+ellipse(96,201,2.3,2.6,'#d6b37b',ink,.7)+ellipse(96,213,2.3,2.6,'#d6b37b',ink,.7)+
  line('M58 178L54 216 M134 178L139 216','#9588a4',1.5);
 const hat=path('M20 60 Q55 44 65 39 L82 13 Q94 1 115 9 L105 20 L131 42 Q161 46 175 61 Q164 75 97 73 Q31 74 20 60Z',`url(#${id}-hat)`,ink,2.5)+path('M65 39 Q96 53 131 42 L136 48 Q97 61 59 46Z','#b87552',ink,1.4)+line('M26 59 Q98 51 168 60','#a999ba',2)+line('M81 21 Q92 12 103 13 M70 40 Q91 44 106 42','#8c809f',1.9);
 const glasses=glassesChoice==='Square'?path('M57 91H87L86 108Q74 112 59 108Z M102 91H135L133 108Q118 112 103 108Z','none',ink,2.7)+line('M87 96Q95 91 102 96',ink,2.6):ellipse(73,99,15,13,'none',ink,2.8)+ellipse(118,99,16,13,'none',ink,2.8)+line('M88 96Q94 90 102 96',ink,2.6);
 const glassesArms=line('M59 96 L50 92 M135 95 L143 91',ink,2);
 const scarf=path('M73 150 Q95 162 121 150 L125 165 Q96 177 69 164Z',scarfMain,ink,2)+path('M79 163 L65 175 L53 211 L66 213 L85 173Z',scarfMain,ink,2)+path('M57 193 L72 196 L69 203 L54 201Z',scarfTrim)+ellipse(76,167,9,8,mix(scarfMain,'#f0c999',.26),ink,1.5);
 const robe=path('M68 157 L49 164 L25 180 L16 221 L53 221 L63 191 L72 172Z',robeFill,ink,2)+path('M124 157 L145 165 L166 180 L175 221 L138 221 L129 190 L120 172Z',robeFill,ink,2)+line('M65 170 L51 215 M127 169 L140 215',mix(robeFill,'#d4c8df',.46),2.4);
 const bg=background&&!fullBody?(classic?'<rect width="190" height="222" fill="#eee0c6"/>':sharp?`<rect width="190" height="222" fill="url(#${id}-stadium)"/><path d="M0 145 Q95 114 190 145V222H0Z" fill="#536e78"/><path d="M0 136Q95 100 190 136M0 147Q95 116 190 147" stroke="#91a9b6" stroke-width="4" fill="none"/><path d="M0 155Q95 127 190 155" stroke="#bdc3b5" stroke-width="2" fill="none" stroke-dasharray="3 5"/><path d="M0 0L73 72L0 21Z M190 0L122 67L190 26Z M0 122L48 110L0 150Z M190 115L148 109L190 146Z M0 222L60 161L20 222Z M190 222L133 165L170 222Z" fill="#f6e6c8" opacity=".6"/><rect width="190" height="222" fill="url(#${id}-dots)" opacity=".16"/>`:`<rect width="190" height="222" fill="url(#${id}-sky)"/><path d="M0 67 Q22 48 48 63 T95 62 Q70 70 0 75 M111 33 Q130 16 149 35 Q173 23 190 38 L190 48 L111 48Z" fill="#fff7df" opacity=".78"/><path d="M0 160Q28 115 60 144T122 136Q160 109 190 140V222H0Z" fill="#8eaa91"/><g opacity=".85" fill="#678d78"><path d="M0 156V126Q3 113 15 115Q12 99 28 98Q47 100 46 118Q61 117 60 136L61 156Z"/><path d="M131 160Q131 135 144 130Q140 112 155 108Q162 92 175 107Q189 101 190 128V160Z"/></g><g fill="#a7b58a" opacity=".75"><circle cx="10" cy="124" r="9"/><circle cx="25" cy="111" r="9"/><circle cx="40" cy="123" r="10"/><circle cx="158" cy="120" r="8"/><circle cx="178" cy="115" r="10"/></g><path d="M0 175Q59 147 111 169T190 163V222H0Z" fill="#b7bb87"/><path d="M0 187Q95 174 190 187" stroke="#ead9ac" stroke-width="1.6" opacity=".7" fill="none"/>`):'';
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${fullBody?'-24 0 238 692':'0 0 190 222'}" role="img" aria-label="${style} hero, ${hair}, ${outfit} outfit${hatOn?', hat':''}${glassesOn?', glasses':''}${scarfOn?', scarf':''}"><defs>
 <linearGradient id="${id}-skin" x2="90%" y2="100%"><stop stop-color="${skinLight}"/><stop offset=".58" stop-color="${skin}"/><stop offset="1" stop-color="${skinDeep}"/></linearGradient>
 <linearGradient id="${id}-hair" x1="10%" y1="0%" x2="80%" y2="100%"><stop stop-color="${hairLight}"/><stop offset=".42" stop-color="${hairColor}"/><stop offset="1" stop-color="${hairDeep}"/></linearGradient>
 <linearGradient id="${id}-kit" x2="90%" y2="100%"><stop stop-color="${mix(kit,'#bacdd5',.36)}"/><stop offset=".5" stop-color="${kit}"/><stop offset="1" stop-color="${mix(kit,'#202c44',.42)}"/></linearGradient>
 <linearGradient id="${id}-sky" x2="0%" y2="100%"><stop stop-color="#86afc5"/><stop offset="1" stop-color="#f7e8be"/></linearGradient>
 <radialGradient id="${id}-iris" cx="45%" cy="70%"><stop stop-color="${mix(eyeColor,'#f2d5a5',.4)}"/><stop offset=".45" stop-color="${eyeColor}"/><stop offset="1" stop-color="${mix(eyeColor,'#242431',.62)}"/></radialGradient>
 <radialGradient id="${id}-cheek"><stop stop-color="${mix(skin,'#db9077',.24)}" stop-opacity=".46"/><stop offset="1" stop-color="${mix(skin,'#db9077',.24)}" stop-opacity="0"/></radialGradient>
 <linearGradient id="${id}-skinshadow" x1="0%" y1="20%" x2="100%" y2="85%"><stop stop-color="${skinDeep}" stop-opacity=".08"/><stop offset="1" stop-color="${skinDeep}" stop-opacity=".78"/></linearGradient>
 <linearGradient id="${id}-surgetip" x1="20%" y1="100%" x2="80%" y2="0%"><stop stop-color="${hairColor}"/><stop offset=".68" stop-color="${mix(hairColor,'#e2dbc5',.65)}"/><stop offset="1" stop-color="#f3e5c7"/></linearGradient>
 <linearGradient id="${id}-stadium" x2="0%" y2="100%"><stop stop-color="#31465e"/><stop offset=".54" stop-color="#829da5"/><stop offset="1" stop-color="#d3b580"/></linearGradient>
 <linearGradient id="${id}-hat" x2="85%" y2="100%"><stop stop-color="#8c809f"/><stop offset=".45" stop-color="#4b4565"/><stop offset="1" stop-color="#2b2d46"/></linearGradient>
 <linearGradient id="${id}-fade" x2="0%" y2="100%"><stop stop-color="${hairColor}"/><stop offset="1" stop-color="${skin}"/></linearGradient>
 <pattern id="${id}-dots" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#253348"/></pattern>
 <clipPath id="${id}-jerseyclip"><path d="${KIT_BODY}"/></clipPath><clipPath id="${id}-faceclip"><path d="${faceD}"/></clipPath><clipPath id="${id}-hatclip"><path d="M40 72H150L158 105L190 152V222H0V152L32 105Z"/></clipPath></defs>${bg}${aura&&hair==='Surge'?path('M17 133L29 93 17 75 42 78 29 41 62 53 70 10 94 30 112 4 123 30 160 13 152 49 178 47 168 81 184 96 164 123','none','#a9d45c',3):''}
 <g ${hatOn?`clip-path="url(#${id}-hatclip)"`:''}>${back}</g>${path('M80 137 L78 155 L96 171 L117 155 L113 137Z',s,ink,w)}${fullBody?fullBodyArt({id,style,skin,kit,pattern,number,outfit,robeOn,robeFill}):outfit==='wizard'?uniform:jersey}
 ${ellipse(48,100,9,13,s,ink,2)}${ellipse(143,100,9,13,s,ink,2)}${line('M47 94Q42 98 48 105 M145 94Q150 99 143 105',skinDeep,1.2)}${face}
 ${faceShading}${path(faceD,'none',ink,w)}
 ${eyes}${glassesOn?glassesArms:''}${line('M97 105 Q94 112 94 116 L99 118',skinDeep,1.4)}${!classic?line('M98 108 L101 115',skinLight,1.6):''}${mouthArt}${faceArt}${!classic&&mouth!=='Grin'?line('M93 135 Q99 137 105 133',skinDeep,.85):''}
 <g ${hatOn?`clip-path="url(#${id}-hatclip)"`:''}>${front}</g>${headband&&!hatOn?band:''}${robeOn&&!fullBody?robe:''}${scarfOn?scarf:''}${glassesOn?glasses:''}${hatOn?hat:''}${outfit==='wizard'&&sparkles?sparklesArt():''}${outfit==='wizard'&&magpie?magpieFriend():''}</svg>`;
}
