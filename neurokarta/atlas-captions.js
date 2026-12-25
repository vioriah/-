// Labels belong to the selected subgraph. Keep the course's source arrows intact.
window.AtlasCaptions=(()=>{
'use strict';
const $=id=>document.getElementById(id),board=$('board'),world=$('world');
const {edges,nodes}=ATLAS,boxes=[...nodes,...edges];
const shades={'#614293':'#f6d781','#155887':'#bbd7ff','#007462':'#dad0ff','#AD4C1C':'#ffca9f','#1B4359':'#c5d9e6'};
const tint=i=>shades[edges[i].c]||'#f6d781';
const source=i=>edges[i].txt.join(' ');
let overrides=new Map(),editing=null;
const caption=i=>overrides.get(i)||source(i);
function svg(tag,attrs,parent){
 const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
 parent.append(el);return el
}
// Give short labels breathing room, respecting the nearest nodes on the sheet.
// Each label may use only half the gap to another label.
const room=edges.map(e=>{
 let w=Math.max(e.w,310),h=Math.max(e.h,92);
 const gap=(b,k,size)=>{
  const space=2*Math.abs(e[k]-b[k])-b[size]-(b.id===e.b?54:18);
  return b.txt?(e[size]+space)/2:space
 };
 for(const b of boxes){
  if(b===e)continue;
  if(gap(b,'y','h')<e.h)w=Math.max(e.w,Math.min(w,gap(b,'x','w')))
 }
 for(const b of boxes){
  if(b!==e&&gap(b,'x','w')<w)h=Math.max(e.h,Math.min(h,gap(b,'y','h')))
 }
 return {w,h}
});
function wrap(value,n){
 const lines=[];
 let line='';
 for(let word of value.split(/\s+/)){
  if(line&&Array.from(line+' '+word).length>n){lines.push(line);line=''}
  const chars=Array.from(word);
  while(chars.length>n)lines.push(chars.splice(0,n).join(''));
  line+=(line?' ':'')+chars.join('')
 }
 if(line)lines.push(line);
 return lines
}
function drawLabel(i){
 const e=edges[i],label=$('link-label-'+i),value=caption(i);
 const {w,h}=room[i];
 let size,lines,score=-Infinity;
 for(let s=25;s>=5;s--){
  if(s<score)break;
  const rows=wrap(value,Math.max(1,Math.floor((w-16)/(.61*s))));
  if(rows.length*s*1.12+10>h&&s>5)continue;
  // Keep a final symbol with the preceding words when possible.
  const orphan=rows.length>1&&rows.at(-1).length<=3;
  const rank=s-(orphan?5:0)-Math.max(0,rows.length-2)*2;
  if(rank>score){lines=rows;size=s;score=rank}
 }
 size=Math.min(size,(h-8)/(lines.length*1.12));
 const widths=lines.map(line=>Array.from(line).length*size*.61);
 const width=Math.min(w,Math.max(...widths)+18),height=Math.min(h,lines.length*size*1.12+10);
 label.replaceChildren();
 label.setAttribute('aria-label','Изменить подпись «'+value+'»');
 svg('title',{},label).textContent=value;
 svg('rect',{x:-width/2,y:-height/2,width,height,rx:6,fill:tint(i)},label);
 lines.forEach((line,j)=>{
  const y=(j-(lines.length-1)/2)*size*1.12+size*.34;
  svg('text',{x:0,y,'text-anchor':'middle',fill:'#101b30','font-size':size,'font-weight':650,
   textLength:widths[j],lengthAdjust:'spacingAndGlyphs'},label).textContent=line
 })
}
function render(){
 finish();
 world.querySelectorAll('.link-band,.link-caption').forEach(el=>el.remove());
 if(!board.classList.contains('building'))return;
 const anchor=world.querySelector('.vertex');
 for(const wire of world.querySelectorAll('.wire.mine')){
  const i=Number(wire.dataset.e),e=edges[i];
  const band=svg('path',{class:'link-band','data-e':i,d:e.path,stroke:tint(i),'stroke-width':17,
   'stroke-linejoin':'round','stroke-linecap':'round',fill:'none','pointer-events':'none'},world);
  wire.before(band);
  const label=svg('g',{id:'link-label-'+i,class:'link-caption','data-e':i,role:'button',tabindex:'-1',
   transform:'translate('+e.x+' '+e.y+')'},world);
  anchor.before(label);drawLabel(i)
 }
}
// A screen-sized editor stays readable even when the whole map is zoomed out.
const edit=document.createElement('div');
edit.id='link-editor';edit.hidden=true;
edit.innerHTML='<textarea rows="2" maxlength="96" aria-label="Подпись связи" spellcheck="false"></textarea>'+
 '<button type="button" title="Вернуть исходную подпись" aria-label="Вернуть исходную подпись">↶</button>'+
 '<button type="button" title="Готово" aria-label="Готово">✓</button>';
board.append(edit);
const [input,reset,done]=edit.children;
function position(){
 if(!editing)return;
 const r=$('link-label-'+editing.i).getBoundingClientRect(),b=board.getBoundingClientRect();
 const clamp=(value,max)=>Math.max(8,Math.min(value,max-8));
 edit.style.left=clamp(r.left+r.width/2-b.left-edit.offsetWidth/2,b.width-edit.offsetWidth)+'px';
 edit.style.top=clamp(r.top+r.height/2-b.top-edit.offsetHeight/2,b.height-edit.offsetHeight)+'px'
}
function update(i,value){
 const cleaned=value.trim().replace(/\s+/g,' ');
 if(cleaned&&cleaned!==source(i))overrides.set(i,cleaned);
 else overrides.delete(i);
 drawLabel(i);
 const cell=$('link-text-'+i);
 if(cell)cell.textContent=caption(i)
}
function finish(cancel=false,focus=false){
 if(!editing)return;
 const {i,before,origin}=editing;
 editing=null;
 if(cancel)update(i,before);
 edit.hidden=true;
 if(focus)origin?.focus({preventScroll:true})
}
function open(i,origin){
 finish();
 const label=$('link-label-'+i);
 if(!label)return;
 const e=edges[i];
 if(origin)CourseAtlas.frame([e.a,e.b]);
 editing={i,before:caption(i),origin:origin||label};
 edit.style.setProperty('--link-tint',tint(i));
 edit.hidden=false;input.value=caption(i);input.placeholder=source(i);
 position();input.focus({preventScroll:true});input.select()
}
input.oninput=()=>{if(editing){update(editing.i,input.value);position()}};
edit.onkeydown=event=>{
 if(event.isComposing)return;
 if(event.key==='Escape'||(event.key==='Enter'&&event.target===input)){
  event.stopPropagation();event.preventDefault();finish(event.key==='Escape',true)
 }
};
reset.onclick=()=>{if(editing){update(editing.i,'');finish(false,true)}};
done.onclick=()=>finish(false,true);
edit.onpointerdown=e=>{if(e.target.closest('button'))e.preventDefault()};
edit.onfocusout=e=>{if(!edit.contains(e.relatedTarget))finish()};
document.addEventListener('pointerdown',e=>{if(editing&&!edit.contains(e.target))finish()},true);
return {tint,caption,render,position,open,
 clear(){const previous=overrides;overrides=new Map();return previous},
 restore(previous){overrides=previous},
 get changed(){return overrides.size>0}
};
})();
