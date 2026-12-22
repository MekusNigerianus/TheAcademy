// All private/user-provided text is escaped before entering HTML.
export const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const arrow=(label,attrs='')=>'<button type="button" '+attrs+'>'+label+'</button>';
export const groups=['Morning','After school','Evening'];
export const timeLabel=time=>{if(!/^\d{2}:\d{2}$/.test(time??''))return '';const [h,m]=time.split(':').map(Number);return (h%12||12)+':'+String(m).padStart(2,'0')+(h<12?' AM':' PM')};
export const formatTime=seconds=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
export const field=(label,markup)=>'<label class="field">'+esc(label)+markup+'</label>';
export const opts=(items,value)=>items.map(i=>{const [v,t]=Array.isArray(i)?i:[i,i];return '<option value="'+esc(v)+'" '+(String(v)===String(value)?'selected':'')+'>'+esc(t)+'</option>'}).join('');
export const textInput=(name,value='',attrs='')=>'<input name="'+esc(name)+'" value="'+esc(value)+'" '+attrs+'>';
export const selectInput=(name,items,value)=>'<select name="'+esc(name)+'">'+opts(items,value)+'</select>';
export const check=(name,label,checked)=>'<label class="gear-toggle"><input name="'+esc(name)+'" type="checkbox" '+(checked?'checked':'')+'>'+esc(label)+'</label>';
export const validAvatarDrawing=value=>typeof value==='string'&&value.length<=700000&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(value);
export function saveFile(filename,data,type='application/json'){
 const href=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=href;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
}
