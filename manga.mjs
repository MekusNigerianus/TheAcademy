// Four-panel Academy Chronicles, using the approved full-body art and local paintings.
// Uses the actual existing hero SVG renderer, with local environment paintings.
import {HAIR,renderHero} from './review/hero.mjs';
import {normalizeHero, renderOptions} from './review/hero-options.mjs';
import {environmentURL,THEMES} from './art/environments.mjs';
import {validAvatarDrawing} from './ui.mjs';
const ink='#26334a',cream='#fff4dc',paper='#f7ebd2',orange='#e8904c',muted='#59665b';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const display=(x,y,t,size=32,fill=ink,anchor='start')=>'<text x="'+x+'" y="'+y+'" font-family="Bangers" font-size="'+size+'" fill="'+fill+'" text-anchor="'+anchor+'" letter-spacing=".8">'+esc(t)+'</text>';
const body=(x,y,t,size=20,fill=ink,anchor='start',weight=800)=>'<text x="'+x+'" y="'+y+'" font-family="Nunito" font-size="'+size+'" font-weight="'+weight+'" fill="'+fill+'" text-anchor="'+anchor+'">'+esc(t)+'</text>';
const wrap=(s,max=25)=>{const out=[];let current='';for(const word of String(s).split(/\s+/)){if(current&&current.length+word.length+1>max){out.push(current);current=word}else current+=(current?' ':'')+word}if(current)out.push(current);return out};
const lines=(x,y,t,max=27,size=22,fill=ink,anchor='start')=>wrap(t,max).map((line,i)=>body(x,y+i*size*1.22,line,size,fill,anchor)).join('');
// Nunito 800 printable ASCII advances, rounded up to hundredths of an em.
const labelWidths=[28,26,49,60,60,96,75,26,39,39,46,60,26,44,26,34,60,60,60,60,60,60,60,60,60,60,26,26,60,60,60,47,96,76,70,69,78,61,57,75,78,30,38,69,58,88,76,80,67,80,70,65,64,75,73,112,69,64,62,38,34,38,60,50,39,56,61,48,61,55,39,62,60,27,28,56,34,89,60,59,61,61,42,50,41,59,54,87,56,54,48,42,31,42,60];
const fitText=(x,y,t,maxWidth,size=19)=>{
 const str=String(t??'');
 const em=[...str].reduce((sum,char)=>{
  const code=char.normalize('NFD').codePointAt(0);
  return sum+(code>=32&&code<=126?labelWidths[code-32]/100:1.3)+.035;
 },0);
 const f=Math.max(1,Math.min(size,Math.floor((maxWidth-4)/Math.max(1,em))));
 // Shrink the font only when necessary. Never stretch glyphs.
 return body(x,y,str,f).replace('<text ','<text data-fit-width="'+maxWidth+'" ');
};
const rect=(x,y,w,h,fill,stroke=ink,sw=3,rx=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
const path=(d,fill='none',stroke=ink,sw=3)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-linecap="round" stroke-linejoin="round"/>';
const circle=(x,y,r,fill,stroke=ink,sw=3)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
const oval=(x,y,rx,ry,fill)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'"/>';
const panel=(id,x,y,w,h,content)=>'<defs><clipPath id="'+id+'"><rect x="0" y="0" width="'+w+'" height="'+h+'"/></clipPath></defs><g transform="translate('+x+' '+y+')">'+rect(5,5,w,h,ink,ink,0)+'<g clip-path="url(#'+id+')">'+content+'</g>'+rect(0,0,w,h,'none',ink,4)+'</g>';
const bg=(name,w,h,opacity=1,pos='xMidYMid')=>'<image href="'+esc(environmentURL(name))+'" x="0" y="0" width="'+w+'" height="'+h+'" preserveAspectRatio="'+pos+' slice" opacity="'+opacity+'"/>';
const dialogue=(x,y,w,text,max=24,tail='right',size=22)=>{
 const rows=wrap(text,max),h=rows.length*size*1.22+26;
 const d=tail==='right'?'M'+(x+w-56)+' '+(y+h-3)+'L'+(x+w+12)+' '+(y+h+27)+'L'+(x+w-30)+' '+(y+h-5)+'Z':'M'+(x+42)+' '+(y+h-3)+'L'+(x-12)+' '+(y+h+28)+'L'+(x+66)+' '+(y+h-5)+'Z';
 return path(d,'#fffaf0',ink,2.5)+rect(x,y,w,h,'#fffaf0',ink,2.5,13)+rows.map((l,i)=>body(x+w/2,y+size+11+i*size*1.22,l,size,ink,'middle')).join('');
};
const narration=(x,y,w,t,size=18)=>rect(x+3,y+3,w,36,ink,ink,0)+rect(x,y,w,36,orange,ink,2)+body(x+12,y+25,t,size);
function ball(x,y,r=31){
 return '<g transform="translate('+x+' '+y+') scale('+r/30+')">'+circle(0,0,30,'#f8ecd2',ink,2.3)+path('M0 -12L12 -3L7 12H-7L-12 -3Z',ink,ink,1)+path('M0 -12V-28M12 -3L28 -9M7 12L18 25M-7 12L-18 25M-12 -3L-28 -9','none',ink,1.5)+path('M-12 -27L0 -28L-2 -22L-11 -18Z M28 -9L20 -12L20 -4L29 1Z M7 26L18 25L12 20Z',ink,ink,1)+'</g>';
}
function notebook(x,y,stat,n,d){
 // A close-up of hands-free objects, rather than another repeated portrait.
 const isSport=stat==='STA';
 if(isSport)return '<g transform="translate('+x+' '+y+')">'+path('M0 70L232 70L255 155H-23Z','#72936d',ink,3)+path('M16 95H230M44 150L70 70M205 150L182 70','none','#e9e2c7',2)+ball(115,84,42)+path('M23 102L40 70L54 102Z',orange,ink,2)+path('M192 124L209 89L226 124Z',orange,ink,2)+'</g>';
 const isStart=['PAC','DEF'].includes(stat);
 // Planner pages with tactile details, stacked books, pencil; clock for morning.
 return '<g transform="translate('+x+' '+y+') rotate(-6 120 100)">'+
 rect(9,18,242,156,'#4c6478',ink,3,6)+path('M17 8Q66 -4 124 14Q182 -4 244 8L244 155Q187 145 124 167Q65 145 17 155Z','#fff3d5',ink,3)+
 path('M124 14V166','none',ink,2)+
 [0,1,2].map(i=>rect(34,37+i*35,14,14,'#f8e8c5',ink,1.7,2)+(i<(n??0)?path('M36 '+(44+i*35)+'l4 5 10 -12','none','#588063',2.8):'')+path('M57 '+(44+i*35)+'H108','none','#9a8c73',2)).join('')+
 [0,1,2,3].map(i=>path('M142 '+(43+i*26)+'H221','none','#c0ae8e',2)).join('')+
 path('M189 163L243 48L252 44L255 53L201 169L190 176Z','#e2a75e',ink,2)+path('M190 176L189 163L201 169Z','#3f4650',ink,1)+
 (isStart?circle(232,15,35,'#eac48c',ink,3)+circle(232,15,26,cream,ink,2)+path('M232 -1V15L245 22','none',ink,3):'')+'</g>';
}
function bottle(x,y){return '<g transform="translate('+x+' '+y+')">'+rect(10,9,36,12,'#30485a',ink,2,3)+path('M12 20H44L50 43V103Q28 111 6 103V43Z','#6a9a9d',ink,2.5)+rect(8,58,40,27,'#ede2c1',ink,1,4)+path('M14 32Q18 26 23 27V48','none','#c5e2dd',2.8)+'</g>';}
function pitch(theme){
 const warm=theme==='Dojo Village'||theme==='Star Forge';
 const sky=warm?'#e4ae7b':'#86adbd',distant=warm?'#8f8779':'#647f90',field=warm?'#72926e':'#638a74';
 return rect(0,0,852,314,sky,'none',0)+rect(0,0,852,314,'url(#stadium-sky)','none',0)+
 path('M0 109Q142 64 292 94Q430 58 606 93Q743 61 852 105V202H0Z',distant,ink,2)+
 path('M0 126Q255 104 426 111Q640 99 852 126V189H0Z','#d9d8b6',ink,3)+
 [139,152,165].map(y=>path('M0 '+y+'Q426 '+(y-16)+' 852 '+y,'none','#647c83',2)).join('')+
 path('M0 190L852 190V314H0Z',field,ink,3)+
 path('M0 230L852 230V254H0Z M0 278H852V300H0Z','#83a186','none',0)+
 path('M70 314L295 190M782 314L557 190M0 258H852M426 190V314','none','#f3e9ce',2.8)+
 '<ellipse cx="426" cy="247" rx="85" ry="29" fill="none" stroke="#f3e9ce" stroke-width="3"/>'+
 path('M70 158V43M782 158V43','none',ink,4)+rect(43,24,54,19,'#fff6db',ink,2,3)+rect(755,24,54,19,'#fff6db',ink,2,3)+
 [0,1,2,3].map(i=>circle(52+i*12,33,3,'#e7b777','none',0)+circle(764+i*12,33,3,'#e7b777','none',0)).join('')+
 '<rect x="0" y="112" width="852" height="65" fill="url(#dots)" opacity=".74"/>';
}
export function renderManga(c,{look=c.hero,theme=c.theme,wins=0,drawing=null}={}){
 theme=THEMES.includes(theme)?theme:THEMES[0];
 const heroOptions=renderOptions(normalizeHero(look,HAIR,wins));
 const preferred=heroOptions.outfit;
 // Match scenes always use the soccer kit; wizard wardrobe remains independent.
 const options=(id,outfit,extra)=>({...heroOptions,id,outfit,background:false,...(outfit==='soccer'?{hat:false,sparkles:false,magpie:false,robeColor:undefined,scarfColors:undefined}:{}),...extra});
 const hero=(id,x,y,scale,{mouth='Smile',eyeStyle='Bright',angle=0,outfit=preferred}={})=>{
  const svg=renderHero(options(id,outfit,{mouth,eyeStyle})).replace('<svg ','<svg width="190" height="222" ');
  return '<g transform="translate('+x+' '+y+') scale('+scale+') rotate('+angle+' 95 111)">'+svg+'</g>';
 };
 const standing=(id,x,y,s)=>{
  const svg=renderHero(options(id,preferred,{mouth:'Smile',fullBody:true})).replace('<svg ','<svg width="238" height="692" ');
  return '<g transform="translate('+x+' '+y+') scale('+s+')">'+svg+'</g>';
 };
 const ownDrawing=validAvatarDrawing(drawing)?rect(458,135,132,122,'#fffaf0',ink,2,4)+'<image href="'+esc(drawing)+'" x="468" y="142" width="112" height="90" preserveAspectRatio="xMidYMid meet"/>'+body(524,249,'My drawing',14,ink,'middle'):'';

 const todayTitle=c.won?'WEEK WON!':'WEEK COMPLETE';
 const focusText=c.next?'Next focus: '+c.next:'Choose one small focus next week.';
 const opening=panel('a',24,116,852,273,
  bg(theme,852,273)+rect(0,0,852,273,'url(#warm)','none',0)+narration(15,15,270,'THIS WEEK · THE MISSION')+
  standing('mission-hero',624,9,.374)+(preferred==='soccer'?ball(735,246,20):'')+ownDrawing+
  dialogue(24,80,300,'Time to make a plan!',23,'right',23)+
  rect(24,208,356,52,cream,ink,2,4)+body(39,230,'THIS WEEK’S FOCUS',15,muted)+fitText(39,252,c.mission,325,19)
 );
 const training=panel('b',24,403,410,357,
   rect(0,0,410,357,'url(#train)','none',0)+rect(0,0,410,357,'url(#dots)','none',0)+
   '<path d="M0 257L94 206L0 218Z M410 18L265 108L410 53Z M410 201L274 222L410 249Z" fill="#fff1c8" opacity=".48"/>'+
   narration(13,13,242,'THE TRAINING MONTAGE')+
   hero('training-hero',230,73,1.0,{mouth:'Determined',eyeStyle:'Focused',angle:-6})+
   notebook(10,156,c.best?.stat??'VIS',c.best?.done,c.best?.total)+
   dialogue(14,60,225,c.best?(c.best.stat==='STA'?'One rep at a time!':'One step at a time!'):'Start with one small step.',20,'right',21)+
   rect(12,300,386,45,cream,ink,2.5,4)+
   (c.best?fitText(25,320,c.best.label,355,18)+body(25,339,c.best.done+' of '+c.best.total+' times completed',16,muted):body(25,328,'A new chance to practise',21))
 );
 const recovery=panel('c',450,403,426,357,
   '<g transform="translate(-780 -110)">'+bg(theme,1206,678,.97,'xMidYMid')+'</g>'+rect(0,0,426,357,'url(#dusk)','none',0)+
   narration(13,13,244,'THE TURNING POINT')+
   path('M0 274H426V357H0Z','#b79365',ink,3)+path('M0 302H426M27 310V357M395 310V357','none','#685840',4)+
   hero('recovery-hero',175,100,1.18,{mouth:'Calm',eyeStyle:'Gentle',angle:3})+
   bottle(29,195)+
   dialogue(14,65,240,c.returned?'I can begin again.':c.rest?'Rest is part of training.':'Keep a pace that works.',23,'right',22)+
   rect(12,300,402,45,cream,ink,2.5,4)+
   body(25,321,c.returned?'Back to a training win':c.rest?c.rest+(c.rest===1?' rest day included':' rest days included'):'A week to reflect on',19)+
   body(25,340,c.returned?(c.rest?c.rest+(c.rest===1?' rest day included.':' rest days included.'):'After a lower-progress day'):c.rest?'No lost streak.':'Every week is a new start.',15,muted)
 );
 const closing=panel('d',24,774,852,314,
   pitch(theme)+rect(0,0,852,314,'url(#finale)','none',0)+
   '<path d="M0 130L100 140L0 158Z M852 5L737 105L852 74Z M852 233L765 208L852 265Z" fill="#fbe7b0" opacity=".5"/>'+
   narration(14,14,231,'THE FINAL WHISTLE')+
   hero('final-hero',565,50,1.22,{mouth:c.won?'Grin':'Smile',eyeStyle:c.won?'Bright':'Gentle',angle:0,outfit:'soccer'})+
   rect(18,62,340,122,ink,'#f5e0b4',2.5,6)+display(31,94,todayTitle,29,'#efbd82')+
   display(102,146,String(c.wins),49,cream,'middle')+display(270,146,c.previous==null?'—':String(c.previous),49,cream,'middle')+
   body(102,169,'THIS WEEK',14,cream,'middle')+body(270,169,'LAST WEEK',14,cream,'middle')+body(186,141,'VS',16,'#efbd82','middle')+
   dialogue(382,20,194,c.won?'My plan is working!':'I can try a new plan.',18,'right',20)+
   rect(18,198,490,100,cream,ink,2.5,5)+body(34,225,c.comparison,18,muted)+display(34,256,'NEXT CHAPTER',26)+fitText(34,282,focusText,450,19)
 );
 const header=rect(0,0,900,120,paper,'none',0)+display(24,46,'ACADEMY CHRONICLES',47)+body(875,42,'WEEKLY MANGA',15,muted,'end')+
 display(25,88,c.title,31)+body(875,86,'WEEK OF '+c.date,15,muted,'end')+
 path('M24 103H876','none',ink,2);
 return '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1132" viewBox="0 0 900 1132" role="img" aria-labelledby="manga-title manga-desc"><title id="manga-title">'+esc('Academy Chronicles: '+c.title)+'</title><desc id="manga-desc">'+esc('Week of '+c.date+'. Focus: '+c.mission+'. '+(c.best?c.best.label+': '+c.best.done+' of '+c.best.total+' completed. ':'A new chance to practise. ')+(c.returned?'Returned to a won training day. ':'')+c.rest+(c.rest===1?' rest day. ':' rest days. ')+c.wins+(c.wins===1?' day won':' days won')+(c.previous===null?'.':', versus '+c.previous+' last week.')+' '+(c.next?'Next focus: '+c.next:'Choose a small focus for next week.'))+'</desc><defs>'+
 '<pattern id="dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="#24364b" opacity=".13"/></pattern>'+
 '<linearGradient id="shorts" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#52637a"/><stop offset="1" stop-color="#293748"/></linearGradient>'+
 '<linearGradient id="stadium-sky" x2="0" y2="1"><stop stop-color="#e2c9a2" stop-opacity=".05"/><stop offset="1" stop-color="#f7dfac" stop-opacity=".8"/></linearGradient>'+
 '<linearGradient id="warm" x1="0" x2="1"><stop stop-color="#fff9de" stop-opacity=".33"/><stop offset=".6" stop-color="#f0ce8a" stop-opacity="0"/></linearGradient>'+
 '<linearGradient id="train" x1="0" x2="1" y2="1"><stop stop-color="#f6d8a4"/><stop offset="1" stop-color="#819d9b"/></linearGradient>'+
 '<linearGradient id="dusk" x1="0" x2="0" y2="1"><stop stop-color="#cda58a" stop-opacity=".25"/><stop offset="1" stop-color="#403850" stop-opacity=".27"/></linearGradient>'+
 '<linearGradient id="finale" x1="0" x2="1" y2="0"><stop stop-color="#20354a" stop-opacity=".55"/><stop offset="1" stop-color="#eac28b" stop-opacity=".05"/></linearGradient>'+
 '</defs>'+rect(0,0,900,1132,paper,'none',0)+header+opening+training+recovery+closing+body(24,1117,'Your week, your story.',15,muted)+'</svg>';
}
