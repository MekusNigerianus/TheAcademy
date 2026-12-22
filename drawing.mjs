import {arrow,validAvatarDrawing} from './ui.mjs';
export function openDrawing({modal,getState,commit,render,close}){
 const state=getState();
 modal.innerHTML='<h2>Draw your hero</h2><p>Draw with your finger, Apple Pencil or mouse.</p><canvas id="drawing-pad" width="384" height="384" aria-label="Hero drawing canvas"></canvas><div class="control-row"><label>Ink <input id="ink" type="color" value="#233247"></label>'+arrow('Eraser','data-erase aria-pressed="false"')+arrow('Undo','data-undo')+arrow('Clear','data-clear')+'</div><p role="alert" class="form-error"></p><div class="control-row">'+arrow('Use as avatar','data-use class="primary"')+arrow('Cancel','data-cancel')+'</div>';
 if(!modal.open)modal.showModal();
 const c=modal.querySelector('canvas'),ctx=c.getContext('2d');let active=false,last,history=[],erase=false;
 const saveFrame=()=>{history.push(ctx.getImageData(0,0,c.width,c.height));if(history.length>12)history.shift()};
 const clear=()=>{ctx.fillStyle='#fffaf0';ctx.fillRect(0,0,c.width,c.height)};
 clear();if(validAvatarDrawing(state.drawing)){const img=new Image();img.onload=()=>{if(c.isConnected&&!active&&!history.length)ctx.drawImage(img,0,0,c.width,c.height)};img.src=state.drawing}
 const point=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
 const paint=(a,b)=>{ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=erase?22:6;ctx.strokeStyle=erase?'#fffaf0':modal.querySelector('#ink').value;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(b[0]+.01,b[1]);ctx.stroke()};
 c.addEventListener('pointerdown',e=>{if(active)return;saveFrame();c.setPointerCapture(e.pointerId);active=true;last=point(e);paint(last,last)});
 c.addEventListener('pointermove',e=>{if(!active)return;const p=point(e);paint(last,p);last=p});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(event,()=>{active=false});
 modal.querySelector('[data-erase]').onclick=e=>{erase=!erase;e.target.setAttribute('aria-pressed',erase)};
 modal.querySelector('[data-undo]').onclick=()=>{if(history.length)ctx.putImageData(history.pop(),0,0)};
 modal.querySelector('[data-clear]').onclick=()=>{saveFrame();clear()};
 modal.querySelector('[data-cancel]').onclick=close;
 modal.querySelector('[data-use]').onclick=()=>{try{const drawing=c.toDataURL('image/png');if(!validAvatarDrawing(drawing))throw Error('Drawing is too large. Try a simpler drawing.');commit({...getState(),drawing,useDrawing:true});close();render()}catch(err){modal.querySelector('.form-error').textContent=err.message}};
}
