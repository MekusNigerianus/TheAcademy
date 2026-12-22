// Original Academy wizard accessories. Coordinates shared by portrait and full-body art.
const ink='#232633';
const p=(d,fill,stroke='none',w=1.8)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const line=(d,stroke,w=1.35)=>p(d,'none',stroke,w);
const ellipse=(x,y,rx,ry,fill,stroke='none',w=1.8)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const blend=(a,b,f)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-f)+parseInt(b.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('');
const shade=(c,f=.3)=>blend(c,'#242333',f), light=(c,f=.24)=>blend(c,'#f4e6cd',f);
function textile(id,shape,base,details,w){
 return `<g data-fabric="${id}"><defs><clipPath id="${id}"><path d="${shape}"/></clipPath></defs>`+
 p(shape,base)+`<g clip-path="url(#${id})">${details}</g>`+p(shape,'none',ink,w)+'</g>';
}
export function scarfArt({id,style,main,trim,fullBody=false}){
 const soft=style==='soft',sharp=style==='sharp',classic=style==='classic',w=sharp?2.25:classic?1.9:1.75;
 const shadow=shade(main,.30),deep=shade(main,.51),highlight=light(main,.25),trimDark=shade(trim,.25),trimLight=light(trim,.24);
 const wrap='M76 143 Q67 145 64 153 Q62 162 69 168 Q79 176 96 175 Q113 175 123 167 Q130 161 128 153 Q126 145 117 143 Q117 152 109 155 Q96 160 83 155 Q74 151 76 143Z';
 const short='M76 165 Q86 163 90 172 Q94 180 91 188 L94 196 Q88 201 80 200 Q79 190 74 182 Q70 170 76 165Z';
 // Cloth weight and a slight leftward drape. Tail and fringe stay on the jacket,
 // not across its center or outside the portrait viewBox.
 const long='M75 164 Q66 170 65 181 C64 191 59 202 51 208 Q60 214 72 215 Q77 207 80 199 Q86 183 85 173 Q85 167 81 164Z';
 const knot='M72 157 Q76 155 81 158 Q86 160 88 165 Q87 171 82 174 Q76 173 72 171 Q68 168 69 163Z';
 const fabric=(name,d,base,details)=>textile(id+'-scarf-'+name,d,base,details,w);
 const gradients=soft?`<defs><linearGradient id="${id}-scarf-drape" x1="0" y1="0" x2="1" y2=".3"><stop stop-color="${shadow}"/><stop offset=".45" stop-color="${main}"/><stop offset="1" stop-color="${highlight}"/></linearGradient><linearGradient id="${id}-scarf-wrapshade" x2=".2" y2="1"><stop stop-color="${highlight}"/><stop offset=".45" stop-color="${main}"/><stop offset="1" stop-color="${shadow}"/></linearGradient></defs>`:'';
 const drape=soft?`url(#${id}-scarf-drape)`:main,wr=soft?`url(#${id}-scarf-wrapshade)`:main;
 let details=gradients;
 // Short underlying end, then long folded end. Color bands track curved hems.
 details+=fabric('short',short,shade(main,.18),
   p('M74 166 Q82 182 84 201 H75Z',shadow)+p('M76 188 Q85 193 94 190 L95 197 Q86 201 78 196Z',trimDark)+
   (!classic?line('M84 176 Q84 183 89 190',highlight,1):''));
 details+=fabric('tail',long,drape,
   p('M79 164 Q73 183 71 191 Q68 203 60 214 L72 216 Q78 207 82 194 L87 174Z',shadow)+
   p('M57 196 Q67 201 79 202 L77 208 Q65 208 54 202Z',trim)+
   p('M51 207 Q61 213 73 213 L73 216 Q58 217 50 210Z',trimDark)+
   (!classic?line('M72 177 Q71 185 67 193',highlight,1.5)+line('M59 203 Q65 206 69 206',trimLight,.85):''));
 // Subtle loose fringe, anchored directly into the lower edge rather than floating.
 for(let j=0;j<6;j++){
  const x=54+j*3.15,y=210+(j>2?2.3:1.1)*j/3;
  details+=line(`M${x} ${y}q-.7 3 -1.7 5`,j%2?trim:trimDark,1.25);
 }
 // Wrapped collar sits over the tail attachment and overlaps the neck.
 details+=fabric('wrap',wrap,wr,
   p('M65 152 Q78 163 97 164 Q116 164 129 151 L129 157 Q116 170 99 170 Q77 169 64 159Z',trim)+
   p('M64 161 Q85 177 102 173 Q121 169 128 160 L128 170 Q94 185 66 171Z',shadow)+
   p('M75 144 Q82 154 98 158 Q87 160 76 156 Q70 151 72 148Z',highlight)+
   (!classic?(sharp?line('M86 171 L101 170 L116 165',deep,1.2):line('M84 171 Q99 177 116 166',deep,1.2))+line('M80 162 Q98 167 114 161',trimLight,.9):''));
 // The knot is a woven overlap with a compressed fold, not a round button.
 details+=fabric('knot',knot,main,
   p('M69 162 Q75 160 82 165 L86 171 L81 175 Q74 171 69 168Z',shadow)+
   p('M73 157 Q79 156 84 161 Q78 161 76 165 L70 162Z',highlight)+
   line('M75 161 Q76 165 82 168',deep,1.15));
 return `<g data-accessory="scarf">${details}</g>`;
}
export function hatArt({id,style}){
 const classic=style==='classic',sharp=style==='sharp',w=sharp?2.6:2.15;
 const brim='M20 60 Q43 49 67 45 Q97 40 125 45 Q153 48 175 61 Q175 69 155 74 Q99 81 43 74 Q20 70 20 60Z';
 const crown='M59 51 Q66 40 75 21 Q83 6 99 7 Q108 6 118 11 L106 20 Q109 30 121 39 L132 51 Q98 63 59 51Z';
 let art='';
 art+=textile(id+'-hat-brim',brim,classic?'#514764':'#4b4565',
   p('M18 64 Q97 76 176 61 L179 77H14Z','#302d45')+
   (!classic?line('M25 60 Q50 49 68 49 M128 49Q154 52 169 60','#a89ab5',1.6):''),w);
 art+=textile(id+'-hat-crown',crown,classic?'#615879':`url(#${id}-hat)`,
   p(style==='soft'?'M102 9 Q94 19 93 29 Q105 32 119 45 Q126 50 132 52 L118 57 Q107 42 94 36 Q87 33 88 29 Q92 19 102 9Z':style==='classic'?'M102 8 L92 28 L123 49 L132 53 L116 57 L85 31Z':'M100 8 Q93 19 91 29 Q113 36 121 45 L133 53 L117 58 Q100 39 88 31 L101 18Z','#38354e')+
   (!classic?line('M76 24 Q83 12 99 10 M71 36 Q82 28 89 27','#a89ab5',1.55):''),w);
 // Band follows the cone's curvature; seam and highlight stay within its contour.
 const band='M63 43 Q95 53 127 43 L132 51 Q96 63 59 51Z';
 art+=textile(id+'-hat-band',band,'#9f6447',p('M60 48 Q96 58 131 47 L133 52 Q96 64 58 52Z','#704632')+(!classic?line('M67 45 Q97 54 124 45','#d3a078',1.25):''),1.4);
 return '<g data-accessory="hat">'+art+'</g>';
}
export function glassesArt(choice,style){
 const square=choice==='Square',classic=style==='classic',w=style==='sharp'?2.35:2.1,frame='#2b2a35',shine='#a8a2a0';
 const left=square?'M58 90Q71 88 85 91L87 94L85 106Q83 110 78 110H65Q59 110 57 105L55 96Q54 92 58 90Z':'M57 98Q57 85 73 85Q88 85 89 98Q88 113 73 113Q57 112 57 98Z';
 const right=square?'M105 91Q118 88 132 90Q137 92 136 97L134 105Q133 110 127 110H113Q107 110 104 107L102 95Z':'M102 98Q102 85 118 85Q134 85 135 98Q135 113 118 113Q103 112 102 98Z';
 const bridge=square?'M87 96 Q95 90 103 96':'M88 96 Q95 90 103 96';
 let front=p(left,'none',frame,w)+p(right,'none',frame,w)+line(bridge,frame,w);
 // Rim highlights, not glare across the eyes.
 if(!classic)front+=line(square?'M58 92Q68 90 78 91 M106 92Q117 90 126 91':'M60 93 Q64 87 72 87 M105 93 Q110 87 118 87',shine,.82);
 front+=line('M55 96L58 96 M134 96L137 96',frame,w);
 return {front:'<g data-accessory="glasses">'+front+'</g>',arms:'<g data-accessory="glasses-arms">'+line('M57 96 L49 92 M135 96 L143 92',frame,1.9)+'</g>'};
}
export function robeArt({id,style,robeFill}){
 const w=style==='sharp'?2.5:1.9,classic=style==='classic',dark=shade(robeFill,.25),lit=light(robeFill,.25);
 const left='M70 154 Q55 156 42 164 L26 176 Q19 190 16 221 H56 Q61 201 65 189 L74 170Z';
 const right='M121 154 Q136 156 149 164 L163 176 Q171 190 175 221 H135 Q131 201 127 189 L117 170Z';
 let l=p('M64 158 L50 170 L55 183 L45 190 L55 211 L57 221 L64 200 L74 171Z',dark)+p('M70 158 L60 177 L59 188 L52 181 L47 172 L65 156Z',lit);
 let r=p('M127 158 L142 170 L136 183 L146 190 L136 211 L134 221 L128 200 L117 171Z',dark)+p('M121 158 L131 177 L132 188 L139 181 L144 172 L126 156Z',lit);
 if(!classic){l+=line('M38 180Q32 194 29 216',lit,1.2);r+=line('M153 180Q159 194 162 216',lit,1.2);}
 return '<g data-accessory="robe">'+textile(id+'-robe-left',left,robeFill,l,w)+textile(id+'-robe-right',right,robeFill,r,w)+'</g>';
}
