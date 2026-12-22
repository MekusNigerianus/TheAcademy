// Full-body renderer. Coordinates retain the approved portrait's crown and chin.
const p=(d,fill,stroke='none',w=2)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const line=(d,stroke,w=2)=>p(d,'none',stroke,w);
const ell=(x,y,rx,ry,fill)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
function blend(a,b,f){return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-f)+parseInt(b.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('')}
export const BODY_GUIDES=Object.freeze({crown:32,chin:151,shoulder:169,elbow:284,waist:285,hip:320,crotch:355,wrist:366,knee:492,ankle:645,floor:680});
// Same skeletal landmarks across all styles, six skin tones and both outfits.
// Hair and hats are excluded from anatomical crown-to-chin measurement.
export function fullBodyArt({id,style,skin,kit,pattern,number,outfit,robeOn,robeFill}){
 const ink='#232633',classic=style==='classic',sharp=style==='sharp',w=sharp?2.7:2.15,shadow=blend(skin,'#39272f',.23),light=blend(skin,'#ffe4bf',.23);
 const s=classic?skin:`url(#${id}-skin)`,k=classic?kit:`url(#${id}-kit)`,dark=blend(kit,'#263349',.64),trim=blend(kit,'#e1d9c3',.68),shirt=outfit==='wizard'?'#55506a':k;
 const wizard=outfit==='wizard',longSleeves=wizard,legShade=wizard?'#393b50':dark,legLight=wizard?'#777387':blend(kit,'#abc1cb',.38);
 // Each layer overlaps its neighbor. Rounded contour and finger marks stay inside.
 const leftArm='M18 190Q8 208 4 238Q0 258 -4 282Q-7 300 5 330L17 365L14 378Q11 386 15 392Q18 396 22 393Q25 398 29 394Q34 397 37 391L39 382Q44 385 44 379Q43 371 36 362Q35 338 34 322Q30 308 29 297Q27 288 31 279Q39 249 46 221Z';
 const rightArm='M172 193Q186 211 189 244Q193 263 194 284Q196 302 189 330L177 365L180 378Q183 386 179 392Q176 396 172 393Q169 398 165 394Q160 397 157 391L155 382Q150 385 150 379Q151 371 156 362Q154 340 155 322Q157 303 161 296Q164 286 160 277Q151 249 144 221Z';
 const leftSleeve='M20 166Q3 179 2 208L-2 244L29 253Q34 236 43 217Z';
 const rightSleeve='M169 167Q187 180 188 210L193 244L160 253Q156 236 146 217Z';
 const leftLong='M20 166Q3 181 5 211L-4 282Q-7 300 5 330L16 365L36 362Q35 335 34 323Q30 304 29 296Q27 287 31 279L45 224Z';
 const rightLong='M170 166Q189 182 188 212L194 284Q196 302 189 330L177 365L156 362Q154 338 155 322Q157 303 161 296Q164 286 160 277L144 222Z';
 const torso='M77 155Q55 155 20 166L29 211Q36 251 47 285Q48 306 44 328Q71 336 96 333Q122 336 147 328Q142 306 145 285Q155 249 163 212L170 166Q136 155 116 155L96 172Z';
 const shorts='M44 322Q96 330 147 322L157 419Q131 427 105 422L96 362L85 422Q59 428 32 417Z';
 const pants='M44 322Q96 330 147 322Q153 393 151 460L151 493Q157 519 153 551L148 641L117 641L109 550Q105 523 106 495L96 368L84 495Q85 522 79 550L72 641L40 641L35 550Q32 519 40 492L36 461Z';
 const leftLeg='M38 412L82 414Q83 455 75 492Q79 518 76 544Q72 586 66 645L43 645L38 552Q29 520 40 493Z';
 const rightLeg='M108 414L153 412Q155 454 151 492Q163 520 154 550L147 645L122 645L118 553Q109 522 116 491Z';
 const leftSock='M40 490Q56 494 75 490Q81 518 76 544Q72 588 68 645L42 645L38 552Q29 520 40 490Z';
 const rightSock='M116 490Q132 493 151 490Q163 520 154 550L148 645L120 645L117 553Q109 522 116 490Z';
 const leftShoe='M42 639L68 639Q73 650 74 658Q75 667 71 673Q60 680 29 678L16 674Q12 667 18 659L36 649Z';
 const rightShoe='M120 639L148 639L154 650L169 659Q176 667 171 674Q157 680 122 676Q115 674 114 666L114 657Z';
 let art='<ellipse cx="95" cy="681" rx="86" ry="7" fill="#253143" opacity=".18"/>';
 // Back of coat behind trousers and boots. It never replaces the child's legs.
 if(wizard&&robeOn)art+=p('M24 171Q70 155 96 169Q126 155 166 171L178 586Q142 603 94 595Q54 603 13 586Z',blend(robeFill,'#232633',.34),ink,w);
 if(wizard){
  art+=p(pants,legShade,ink,w);
  if(!classic)art+=line('M51 351Q50 436 56 459L53 493L52 600M137 353Q141 433 134 462L136 495L139 601',legLight,2)+line('M50 487Q64 479 80 486M112 484Q132 478 145 485',blend(legShade,'#171e2b',.36),1.8);
 }else{
  art+=p(leftLeg,s,ink,w)+p(rightLeg,s,ink,w);
  if(!classic)art+=line('M43 459Q50 449 51 431M146 459Q139 449 139 432',light,1.5)+line('M47 484Q58 479 67 482M121 482Q133 477 143 484',shadow,1.6);
  art+=p(leftSock,'#f4ead8',ink,w)+p(rightSock,'#f4ead8',ink,w);
  // Cuff stripes end well inside the outlines.
  art+=line('M44 500Q56 503 71 500M120 500Q134 503 147 500',kit,4)+line('M45 507Q57 510 70 507M120 507Q134 509 147 507',kit,2.2);
  if(!classic)art+=line('M43 520Q38 541 45 564L48 620M148 520Q155 541 147 565L141 620','#bcb2a0',1.4);
  art+=p(shorts,dark,ink,w)+line('M96 337V361M42 344L37 410M150 344L153 410',legLight,1.8)+line('M37 413Q61 419 82 416M109 416Q130 421 153 415',trim,2);
 }
 const shoe=wizard?'#3b3849':'#35485d';
 art+=p(leftShoe,shoe,ink,w)+p(rightShoe,shoe,ink,w)+line('M20 670Q44 675 69 669M119 669Q144 675 169 670','#dccdb5',2.5)+line('M36 654L49 659M42 649L55 654M139 649L127 655M145 654L133 660',wizard?'#aa9a82':trim,2);
 let armArt=p(leftArm,s,ink,w)+p(rightArm,s,ink,w);
 armArt+=line('M22 386L22 391M29 386L29 392M172 386L172 391M165 386L165 392',shadow,1.1);
 if(!classic&&!longSleeves)armArt+=line('M12 257Q7 269 9 280M180 258Q185 270 183 282M12 308Q14 326 22 344M182 308Q178 328 172 345',light,1.6)+line('M25 260Q20 273 22 282M166 260Q172 273 170 282',shadow,1.3);
 const sleeveFill=wizard?(robeOn?robeFill:'#ded4bf'):k;
 armArt+=p(longSleeves?leftLong:leftSleeve,sleeveFill,ink,w)+p(longSleeves?rightLong:rightSleeve,sleeveFill,ink,w);
 if(wizard)armArt+=line('M17 357L33 354M159 354L176 357',robeOn?blend(robeFill,'#d4c8df',.46):'#979092',2.5);
 else armArt+=line('M2 240L29 248M163 248L189 240',trim,4);
 if(!wizard)art+=armArt;
 art+=p(torso,shirt,ink,w);
 if(!wizard){
  const clip=id+'-full-jersey';
  let patt='';
  if(pattern==='hoops')for(let y=193;y<330;y+=28)patt+=p(`M15 ${y}H180V${y+12}H15Z`,trim);
  if(pattern==='stripes')for(let x=43;x<155;x+=27)patt+=p(`M${x} 160h12v174h-12Z`,trim);
  if(pattern==='sash')patt=p('M40 167L59 155L159 315L146 335Z',trim);
  if(pattern==='half')patt=p('M96 155H180V335H96Z',trim);
  if(pattern==='gold')patt=p('M43 298L96 259L148 298L147 313L96 278L45 313Z','#d4ad66');
  art+=`<defs><clipPath id="${clip}">${p(torso,'white')}</clipPath></defs><g clip-path="url(#${clip})">${patt}</g>`;
  art+=p('M77 155L96 172L116 155L121 160L96 183L72 160Z','#f9e6c7',ink,1.6);
  if(!classic)art+=line('M34 178Q49 190 55 207M157 178Q142 190 136 207M55 267Q58 293 61 310M137 267Q134 293 131 310',blend(kit,'#e9e2d5',.35),1.5)+line('M48 323Q95 330 143 323',blend(kit,'#263349',.5),1.6);
  art+=`<text x="96" y="253" font-family="sans-serif" font-weight="900" font-size="39" fill="#fffaf0" stroke="${ink}" stroke-width="3.2" paint-order="stroke" text-anchor="middle">${Number.isInteger(number)&&number>=0&&number<=99?number:7}</text>`;
 }else{
  art+=p('M77 155L96 178L84 191L66 161Z M116 155L96 178L108 191L126 161Z','#f5e9d6',ink,1.5)+p('M91 179L101 179L105 268L96 280L87 268Z','#39364b',ink,1.5);
  for(const y of [201,224,247,270,293,316])art+=ell(96,y,2.5,2.5,'#d6b37b');
  if(!classic)art+=line('M57 208Q60 255 61 309M134 208Q131 255 130 309','#9588a4',1.8);
  if(robeOn){
   // Open coat panels extend continuously from shoulders to the hem.
   const left='M70 157L39 160L20 169L30 214Q39 273 31 343L17 585Q41 596 67 587L71 376L67 310L74 225L80 175Z';
   const right='M122 157L152 160L170 169L161 214Q151 273 159 343L175 585Q151 596 125 587L121 376L125 310L118 225L112 175Z';
   art+=p(left,robeFill,ink,w)+p(right,robeFill,ink,w);
   const lapelLight=blend(robeFill,'#d4c8df',classic?.22:.28),lapelShadow=blend(robeFill,'#252633',.25);
   const coatDetail=(side,shape,detail)=>`<defs><clipPath id="${id}-coat-${side}">${p(shape,'white')}</clipPath></defs><g clip-path="url(#${id}-coat-${side})">${detail}</g>`;
   art+=coatDetail('left',left,p('M67 157L48 169L54 183L48 193L59 219L57 252L69 232L80 175Z',lapelShadow)+p('M69 157L56 175L60 189L52 179L48 171L64 157Z',lapelLight));
   art+=coatDetail('right',right,p('M125 157L144 169L138 183L144 193L133 219L135 252L123 232L112 175Z',lapelShadow)+p('M123 157L136 175L132 189L140 179L144 171L128 157Z',lapelLight));
   art+=line('M67 202L61 229L54 342L42 575M125 202L131 229L138 342L150 575',blend(robeFill,'#d4c8df',.38),2.1);
   if(!classic)art+=line('M37 357Q31 474 29 572M155 357Q162 474 163 572',blend(robeFill,'#252633',.46),1.9);
  }
 }
 if(wizard)art+=armArt;
 return art;
}
