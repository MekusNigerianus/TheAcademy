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
export function renderHero({style='soft',hair='Mop',gear=false,outfit=gear?'wizard':'soccer',skin=palette.warm,hairColor=palette.hair,kit=palette.kit,number=7,id='hero',background=true}={}){
 if(!HAIR[style])style='soft';if(!HAIR[style].includes(hair))hair=HAIR[style][0];
 // Two distinct identities; the full wizard gear fit is never a soccer kit.
 if(outfit!=='wizard'&&outfit!=='soccer')outfit='soccer';if(gear)outfit='wizard';
 // A prefix supplied by callers avoids collisions between inline SVGs.
 id=String(id).replace(/[^a-zA-Z0-9_-]/g,'')||'hero';
 const ink=palette.ink, sharp=style==='sharp',classic=style==='classic',s=classic?skin:`url(#${id}-skin)`,h=classic?hairColor:`url(#${id}-hair)`,k=classic?kit:`url(#${id}-kit)`,w=sharp?2.7:2.1;
 const c=(x,y,rx,ry)=>ellipse(x,y,rx,ry,h,ink,1.8);
 const hp=d=>path(d,h,ink,w);
 const streak=d=>line(d,palette.highlight,1.8);
 const cap=hp('M43 91 Q38 48 60 34 Q91 12 126 34 Q153 51 145 92 L137 111 L133 73 Q110 54 79 65 L55 91 L49 111Z');
 let back='',front=cap;
 if(['Long','Locs','Cornrows','Tied back'].includes(hair)){
   if(hair==='Long') back=hp('M49 61 Q49 25 92 25 Q142 24 151 65 Q157 110 169 157 Q141 150 128 165 L63 165 Q35 170 23 155 Q42 120 40 80Z')+streak('M47 92 Q40 132 32 150 M136 80 Q148 130 157 150');
   else if(hair==='Tied back')back=hp('M133 63 Q166 58 160 81 Q175 97 159 107 L145 97 L152 118 Q124 98 127 72Z');
   else {
     const braid=hair==='Cornrows',count=braid?4:6;
     for(const side of [-1,1])for(let i=0;i<count;i++){
       const x=95+side*(42+i*2.4),mid=x+side*(4+i*1.5),endX=x+side*(9+i*2.3),endY=144+(i%3)*6;
       const strand=`M${x} ${62+i*2} Q${mid} 107 ${endX} ${endY}`;
       back+=line(strand,ink,braid?8:11)+line(strand,hairColor,braid?5.8:8)+line(`M${x-side} ${66+i*2} Q${mid-side*1.4} 108 ${endX-side} ${endY-4}`,palette.highlight,1.4);
       for(let j=0;j<6;j++){const y=83+j*9,xx=x+(endX-x)*(y-62)/(endY-62);back+=line(`M${xx-2} ${y-2}l4 2 -3 3`,braid?palette.highlight:ink,braid?1.2:.8)}
     }
   }
 }
 switch(hair){
 case 'Mop':front+=hp('M43 82 Q29 74 43 62 Q28 50 52 48 Q39 36 65 36 Q63 22 87 29 Q103 15 118 31 Q142 25 146 48 Q160 53 148 70 L143 91 Q133 79 124 62 Q112 84 106 87 L103 62 Q90 81 76 86 L82 62 Q63 78 52 88 L54 72Z')+streak('M48 60 Q66 43 88 42 M82 35 Q108 32 123 47 M114 41 Q136 44 140 62');break;
 case 'Tousled':front+=hp('M39 82 L32 69 Q46 64 37 51 L58 47 L51 29 L80 35 L93 19 L105 32 L131 28 L130 42 L151 44 L143 59 L157 67 L142 90 L134 71 L118 79 L116 55 L87 87 L91 62 L63 79 L62 65 L49 91Z')+streak('M54 52 L83 45 L99 35 M99 43 L123 38 L141 53');break;
 case 'Side part':front+=hp('M42 84 Q29 61 48 38 Q72 18 112 29 Q153 34 149 79 L136 90 Q138 63 116 52 Q83 79 47 71 L49 90Z')+streak('M49 59 Q93 36 116 47 M62 42 Q89 28 112 42 M124 49 Q140 56 141 72');break;
 case 'Bun':front=c(96,24,23,19)+front+hp('M42 84 Q37 40 78 30 Q122 18 146 53 L140 88 Q130 68 111 49 Q82 63 53 80 L49 93Z')+streak('M77 33 Q87 16 101 14 M90 31 Q111 13 114 23 M49 64 Q75 42 100 37 M113 43 Q136 55 139 70');break;
 case 'Long':front+=hp('M43 91 Q36 55 61 36 Q86 18 99 38 Q123 19 145 48 Q153 72 140 103 L135 85 Q141 62 104 48 Q87 56 55 94 L48 120 L43 111Z')+streak('M52 80 Q70 41 96 39 M110 39 Q132 52 138 75');break;
 case 'Curly':{
  for(let i=0;i<17;i++){const angle=Math.PI+i*Math.PI/16,x=95+55*Math.cos(angle),y=76+44*Math.sin(angle);front+=c(x,y,12,11)+line(`M${x-5} ${y+1}q-3 -9 6 -7`,palette.highlight,1.7)}
  for(let i=0;i<8;i++){const x=49+i*12,y=65-(i%3)*4;front+=c(x,y,10,11)+line(`M${x-4} ${y+3}q-5 -8 4 -9`,palette.highlight,1.6)}break;}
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
   for(const [i,[d,width]] of strands.entries()){
    front+=line(d,ink,width+2)+line(d,hairColor,width)+line(d,palette.highlight,1.5);
    // Short cross-strand ridges are intentionally staggered.
    const x=49+i*15;
    for(let j=0;j<3;j++){const y=56+j*6+(i%2)*2;front+=line(`M${x-2} ${y}q2 2 4 0`,ink,.9)}
   }
   break;}
 case 'High-top fade':case 'Short fade':case '360 waves':case 'Flat-top':{
   const tall=hair==='High-top fade'||hair==='Flat-top',top=tall?26:40;
   const silhouette=hair==='High-top fade'?'M43 87 L42 55 Q40 43 46 34 Q48 26 60 27 Q70 19 83 23 Q97 18 112 23 Q130 20 140 29 Q151 31 149 56 L145 89 L136 89 L134 65 Q95 54 56 65 L53 89Z':
    hair==='Flat-top'?'M43 89 L42 43 L48 26 Q92 18 140 25 L149 43 L146 89 L137 89 L134 65 Q95 54 56 65 L53 89Z':
    'M43 89 Q34 53 58 40 Q95 24 132 40 Q156 53 146 89 L137 89 L134 65 Q95 54 56 65 L53 89Z';
   front=hp(silhouette);
   front+=path('M43 64 L56 65 L53 89 L43 89Z M134 65 L148 64 L145 89 L137 89Z',`url(#${id}-fade)`);
   if(hair==='360 waves'){
    for(let i=0;i<5;i++){
     const y=60-i*5.3;
     front+=line(`M${46+i*1.7} ${y+3} Q68 ${y-8} 83 ${y-7} Q103 ${y-13} 120 ${y-6} Q132 ${y-4} ${145-i*1.7} ${y+4}`,palette.highlight,1.8)+line(`M${48+i*1.7} ${y+5} Q95 ${y-12} ${143-i*1.7} ${y+5}`,ink,1.05)
    }
   }else if(hair!=='Flat-top'){
    for(let row=0;row<(tall?6:3);row++)for(let j=0;j<15;j++){
     const x=50+j*6.35+(row%2)*2,y=top+7+row*5.1+(j%3)*1.6;
     if((x<59||x>134)&&row===0)continue;
     front+=line(`M${x-1.6} ${y+1}q-2.5 -3.5 1 -3.4q3 .3 1.2 3`,(j+row)%3?palette.highlight:'#918079',.95)
    }
   }
   // Clean squared lineup; softly faded temple edges.
   front+=line('M55 67 L58 64 Q96 54 133 64 L135 67',ink,2.1);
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
   for(const d of braids){front+=line(d,palette.deep,7.2)+line(d,ink,6.1)+line(d,hairColor,4.7)+line(d,palette.highlight,1.5)}
   for(let i=0;i<7;i++)for(let j=0;j<3;j++){
    const x=48+i*14+j*1.3,y=57-j*6+(i%3)*2;
    front+=line(`M${x} ${y}l2.4 2.3 -2.8 2.2`,palette.highlight,1.1)
   }
   break;}
 case 'Twists':{
   front=hp('M43 85 Q32 48 65 31 Q95 18 126 31 Q156 47 147 87 L137 86 L134 64 Q95 50 57 66 L52 88Z');
   for(let i=0;i<12;i++){
    const x=41+i*9.6,y=54-Math.sin(i/11*Math.PI)*26,tilt=-35+i*6;
    front+=`<g transform="rotate(${tilt} ${x} ${y})">`+ellipse(x,y,9,14,h,ink,1.7)+line(`M${x-5} ${y-8}q12 2 9 7q-12 1 -8 9`,palette.highlight,1.8)+line(`M${x-4} ${y-2}q10 0 9 5`,ink,1.1)+'</g>';
   }
   for(let i=0;i<8;i++){
    const x=49+i*13,y=65-(i%3)*4,tilt=(i%2?-29:24);
    front+=`<g transform="rotate(${tilt} ${x} ${y})">`+ellipse(x,y,8.8,12.5,h,ink,1.6)+line(`M${x-5} ${y-7}q12 1 9 7q-11 1 -8 8`,palette.highlight,1.8)+'</g>';
   }
   break;}
 case 'Wild':front+=hp('M44 96 L22 70 L45 67 L25 42 L61 49 L48 16 L86 33 L95 9 L111 32 L143 19 L133 41 L162 43 L147 58 L165 77 L143 91 L128 61 L112 83 L106 58 L77 87 L84 60 L52 84Z')+streak('M39 54 L79 48 L55 27 M86 44 L95 24 L112 48 M116 48 L144 33');break;
 case 'Swept':front+=hp('M43 93 L28 69 L43 57 L26 48 L65 34 L53 21 L96 30 L135 12 L131 31 L158 25 L143 48 L165 51 L141 78 L134 90 L121 60 L99 81 L103 56 L53 86Z')+streak('M47 60 L103 39 L139 33 M85 51 L124 29');break;
 case 'Shaggy':front+=hp('M41 96 L31 77 L39 52 L26 39 L59 42 L57 23 L91 30 L107 18 L130 31 L149 32 L144 51 L161 60 L147 96 L135 87 L128 65 L107 90 L110 58 L84 82 L86 58 L58 91 L57 74Z')+streak('M45 53 L83 43 L109 33 M96 51 L129 44 L143 61');break;
 case 'Tied back':front+=hp('M44 92 Q34 53 62 36 Q91 19 126 30 L150 47 L142 87 L136 78 Q122 55 111 48 L53 83Z')+streak('M49 64 Q78 39 111 37 M69 62 Q104 43 130 41');break;
 case 'Surge':front+=hp('M43 93 L29 75 L48 60 L24 56 L67 40 L56 23 L96 32 L137 6 L130 27 L170 13 L152 38 L176 34 L154 57 L165 64 L142 87 L131 67 L103 84 L109 58 L55 85Z')+path('M96 32 L137 6 L130 27 L170 13 L152 38 L176 34 L154 57 L125 48Z','#d6c8ae')+streak('M43 61 L105 41 L145 23');break;
 }
 const face=path(sharp?'M49 77 Q54 51 91 51 Q137 50 143 78 L139 115 L125 136 L101 151 L78 144 L58 120Z':'M48 78 Q52 48 95 49 Q136 49 143 78 L139 111 Q133 139 100 151 Q72 147 56 123 Q48 105 48 78Z',s,ink,w);
 let eyes='';
 for(const [x,flip] of [[73,1],[118,-1]]){
   if(classic){eyes+=ellipse(x,98,8,10,'#fff7e7',ink,1.5)+ellipse(x+1,99,4.7,7.4,ink)+ellipse(x-1,95,2,2,'white')+line(`M${x-10} 84 Q${x} 80 ${x+9} 84`,ink,2.4);continue}
   const eyeD=sharp?`M${x-14} 94 L${x+13} 90 Q${x+11} 105 ${x-3} 107 Q${x-11} 104 ${x-14} 94Z`:`M${x-13} 96 Q${x-8} 87 ${x+1} 88 Q${x+9} 88 ${x+13} 95 Q${x+9} 107 ${x+1} 109 Q${x-9} 109 ${x-13} 96Z`;
   eyes+=path(eyeD,'#fff8e9',ink,1.35)+ellipse(x+1,98,sharp?6:6.9,sharp?7.2:9.25,`url(#${id}-iris)`,ink,.9)+ellipse(x+1,98.5,3.1,5.9,'#28242b')+ellipse(x-1.5,94,2.3,2.45,'#fffef3')+ellipse(x+4,102,1.2,1.2,'#f8d7a7')+
    line(sharp?`M${x-14} 94 L${x+13} 90`:`M${x-14} 96 Q${x-7} 85 ${x+2} 88 Q${x+9} 88 ${x+14} 95`,ink,sharp?2.7:2.5)+
    path(sharp?`M${x-14} 84 L${x+11} 79 L${x+14} 82 L${x-12} 87Z`:`M${x-14} 85 Q${x-1} 78 ${x+13} 83 L${x+12} 86 Q${x-1} 82 ${x-13} 88Z`,ink);
 }
 const jersey=path('M78 142 L75 155 Q50 160 29 174 L15 221 L175 221 L162 174 Q143 160 119 155 L116 142Z',k,ink,w)+path('M75 155 L96 171 L119 155 L124 160 L96 180 L69 160Z','#f9e6c7',ink,1.6)+path('M24 189 L41 196 L36 221 L15 221Z','#25445d')+path('M151 196 L168 188 L175 221 L156 221Z','#25445d')+line('M39 175 L50 210 M152 176 L140 220','#90a8b4',1.5)+(!classic?path('M32 177 L54 165 L68 170 L47 182Z M126 170 L144 165 L163 177 L148 183Z','#92a7b9')+path('M42 203 L52 220 L47 220 L38 211Z M137 194 L146 218 L155 221 L146 203Z','#28465e')+line('M58 188 L61 214 M130 188 L128 212','#7d96a9',1.1):'')+`<text x="96" y="210" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="27" fill="white" stroke="${ink}" stroke-width="2.8" paint-order="stroke">${Number.isInteger(number)&&number>=0&&number<=99?number:7}</text>`;
 const uniform=path('M78 142 L75 155 Q50 160 29 174 L15 221 L175 221 L162 174 Q143 160 119 155 L116 142Z','#ded4bf',ink,w)+
  path('M72 155 L96 179 L122 155 L140 164 L151 221H42L51 164Z','#55506a',ink,2)+
  path('M75 155 L96 171 L83 181 L66 161Z M119 155 L96 171 L110 181 L128 161Z','#f5e9d6',ink,1.6)+
  path('M92 176L100 176L103 221H89Z','#39364b')+
  ellipse(96,189,2.3,2.6,'#d6b37b',ink,.7)+ellipse(96,201,2.3,2.6,'#d6b37b',ink,.7)+ellipse(96,213,2.3,2.6,'#d6b37b',ink,.7)+
  line('M58 178L54 216 M134 178L139 216','#9588a4',1.5);
 const hat=path('M20 60 Q55 44 65 39 L82 13 Q94 1 115 9 L105 20 L131 42 Q161 46 175 61 Q164 75 97 73 Q31 74 20 60Z',`url(#${id}-hat)`,ink,2.5)+path('M65 39 Q96 53 131 42 L136 48 Q97 61 59 46Z','#b87552',ink,1.4)+line('M26 59 Q98 51 168 60','#a999ba',2)+line('M81 21 Q92 12 103 13 M70 40 Q91 44 106 42','#8c809f',1.9);
 const glasses=path('M57 94 Q72 86 87 94 L88 101 Q85 113 73 113 Q58 111 57 94Z M101 94 Q119 86 135 94 L135 101 Q132 113 118 113 Q104 112 101 94Z','none',ink,3.3)+line('M88 96 Q94 90 101 96',ink,3);
 const glassesArms=line('M59 96 L50 92 M135 95 L143 91',ink,2);
 const scarf=path('M73 150 Q95 162 121 150 L125 165 Q96 177 69 164Z','#bd6843',ink,2)+path('M79 163 L65 175 L53 211 L66 213 L85 173Z','#bd6843',ink,2)+path('M57 193 L72 196 L69 203 L54 201Z','#eab36c')+ellipse(76,167,9,8,'#d18c50',ink,1.5);
 const robe=path('M68 157 L49 164 L25 180 L16 221 L53 221 L63 191 L72 172Z','#46415e',ink,2)+path('M124 157 L145 165 L166 180 L175 221 L138 221 L129 190 L120 172Z','#46415e',ink,2)+line('M65 170 L51 215 M127 169 L140 215','#aaa0c3',2.4);
 const bg=background?(classic?'<rect width="190" height="222" fill="#eee0c6"/>':sharp?`<rect width="190" height="222" fill="url(#${id}-stadium)"/><path d="M0 145 Q95 114 190 145V222H0Z" fill="#536e78"/><path d="M0 136Q95 100 190 136M0 147Q95 116 190 147" stroke="#91a9b6" stroke-width="4" fill="none"/><path d="M0 155Q95 127 190 155" stroke="#bdc3b5" stroke-width="2" fill="none" stroke-dasharray="3 5"/><path d="M0 0L73 72L0 21Z M190 0L122 67L190 26Z M0 122L48 110L0 150Z M190 115L148 109L190 146Z M0 222L60 161L20 222Z M190 222L133 165L170 222Z" fill="#f6e6c8" opacity=".6"/><rect width="190" height="222" fill="url(#${id}-dots)" opacity=".16"/>`:`<rect width="190" height="222" fill="url(#${id}-sky)"/><path d="M0 67 Q22 48 48 63 T95 62 Q70 70 0 75 M111 33 Q130 16 149 35 Q173 23 190 38 L190 48 L111 48Z" fill="#fff7df" opacity=".78"/><path d="M0 160Q28 115 60 144T122 136Q160 109 190 140V222H0Z" fill="#8eaa91"/><g opacity=".85" fill="#678d78"><path d="M0 156V126Q3 113 15 115Q12 99 28 98Q47 100 46 118Q61 117 60 136L61 156Z"/><path d="M131 160Q131 135 144 130Q140 112 155 108Q162 92 175 107Q189 101 190 128V160Z"/></g><g fill="#a7b58a" opacity=".75"><circle cx="10" cy="124" r="9"/><circle cx="25" cy="111" r="9"/><circle cx="40" cy="123" r="10"/><circle cx="158" cy="120" r="8"/><circle cx="178" cy="115" r="10"/></g><path d="M0 175Q59 147 111 169T190 163V222H0Z" fill="#b7bb87"/><path d="M0 187Q95 174 190 187" stroke="#ead9ac" stroke-width="1.6" opacity=".7" fill="none"/>`):'';
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 190 222" role="img" aria-label="${style} hero, ${hair}, ${outfit} outfit${gear?', hat glasses and scarf':''}"><defs>
 <linearGradient id="${id}-skin" x2="90%" y2="100%"><stop stop-color="${palette.light}"/><stop offset=".58" stop-color="${skin}"/><stop offset="1" stop-color="${palette.deep}"/></linearGradient>
 <linearGradient id="${id}-hair" x1="10%" y1="0%" x2="80%" y2="100%"><stop stop-color="${palette.highlight}"/><stop offset=".42" stop-color="${hairColor}"/><stop offset="1" stop-color="#262531"/></linearGradient>
 <linearGradient id="${id}-kit" x2="90%" y2="100%"><stop stop-color="#7899ad"/><stop offset=".5" stop-color="${kit}"/><stop offset="1" stop-color="#27394d"/></linearGradient>
 <linearGradient id="${id}-sky" x2="0%" y2="100%"><stop stop-color="#86afc5"/><stop offset="1" stop-color="#f7e8be"/></linearGradient>
 <radialGradient id="${id}-iris" cx="45%" cy="70%"><stop stop-color="#c78f4c"/><stop offset=".45" stop-color="#85542f"/><stop offset="1" stop-color="#3b2b31"/></radialGradient>
 <radialGradient id="${id}-cheek"><stop stop-color="#e7a37b" stop-opacity=".66"/><stop offset="1" stop-color="#e7a37b" stop-opacity="0"/></radialGradient>
 <linearGradient id="${id}-skinshadow"><stop stop-color="#8e573a" stop-opacity="0"/><stop offset="1" stop-color="#75412e" stop-opacity=".55"/></linearGradient>
 <linearGradient id="${id}-stadium" x2="0%" y2="100%"><stop stop-color="#31465e"/><stop offset=".54" stop-color="#829da5"/><stop offset="1" stop-color="#d3b580"/></linearGradient>
 <linearGradient id="${id}-hat" x2="85%" y2="100%"><stop stop-color="#8c809f"/><stop offset=".45" stop-color="#4b4565"/><stop offset="1" stop-color="#2b2d46"/></linearGradient>
 <linearGradient id="${id}-fade" x2="0%" y2="100%"><stop stop-color="${hairColor}"/><stop offset="1" stop-color="${skin}"/></linearGradient>
 <pattern id="${id}-dots" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#253348"/></pattern>
 <clipPath id="${id}-hatclip"><path d="M40 72H150L158 105L190 152V222H0V152L32 105Z"/></clipPath></defs>${bg}
 <g ${gear?`clip-path="url(#${id}-hatclip)"`:''}>${back}</g>${path('M80 137 L78 155 L96 171 L117 155 L113 137Z',s,ink,w)}${outfit==='wizard'?uniform:jersey}
 ${ellipse(48,100,9,13,s,ink,2)}${ellipse(143,100,9,13,s,ink,2)}${face}
 ${!classic?path('M55 109 Q66 105 80 115 Q76 127 62 123Z',`url(#${id}-cheek)`):''}
 ${sharp?path('M134 84 L140 103 L133 126 L111 144 L122 129Z','#99613e')+path('M134 84 L140 103 L133 126 L111 144 L122 129Z',`url(#${id}-dots)`):!classic?path('M130 97 Q140 113 126 135 Q117 142 103 147 Q122 131 126 112Z',`url(#${id}-skinshadow)`):''}
 ${eyes}${gear?glassesArms:''}${line('M97 105 Q94 112 94 116 L99 118','#754a3a',1.45)}${!classic?line('M98 108 L101 115','#f5c28c',1.8):''}${line('M84 128 Q96 134 111 126',ink,1.85)}${!classic?line('M93 135 Q99 137 105 133','#9b603f',1):''}
 <g ${gear?`clip-path="url(#${id}-hatclip)"`:''}>${front}</g>${gear?robe+scarf+glasses+hat:''}</svg>`;
}
