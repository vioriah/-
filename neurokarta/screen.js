// The map and its header form the first page. The workbench fills the second. The map stays mounted so
// returning to it does not lose zoom, position, the selection or editor state.
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const main=document.body,atlas=$('atlas-main'),bench=$('workbench'),sheet=document.createElement('div');
sheet.className='sheet-viewport';
atlas.insertBefore(sheet,$('shortcuts'));
sheet.append($('shortcuts'),$('board'));
bench.tabIndex=-1;
bench.setAttribute('aria-labelledby','node-title');

const back=$('maximize');
back.querySelector('use').setAttribute('href','#map');
back.setAttribute('aria-label',back.title='К карте');
const caption=document.createElement('span');
caption.textContent='К карте';back.append(caption);

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const visible=()=>!bench.hidden&&!document.body.classList.contains('studying')&&main.clientHeight>0;
let frame;
function update(){
 const below=visible()&&main.scrollTop>=main.clientHeight/2;
 const lab=below&&bench.dataset.pane==='editor';
 main.classList.toggle('at-bench',below);
 main.classList.toggle('sheet-moving',visible()&&main.scrollTop>0);
 if($('lab-mode').getAttribute('aria-pressed')!==String(lab)){
  $('lab-mode').setAttribute('aria-pressed',lab);
  if(!document.body.classList.contains('studying'))$('sheet-mode').setAttribute('aria-pressed',!lab)
 }
}
function move(top){
 main.scrollTo({top,behavior:reduced.matches?'instant':'smooth'});
 update()
}
function show(){
 cancelAnimationFrame(frame);
 frame=requestAnimationFrame(()=>{
  if(!visible())return;
  if(!bench.contains(document.activeElement)&&!document.querySelector('dialog[open],.hb-panel:not([hidden])')){
   bench.focus({preventScroll:true})
  }
  move(main.clientHeight)
 })
}
function top(){
 cancelAnimationFrame(frame);
 if(!visible())return;
 $('scene').focus({preventScroll:true});move(0)
}
back.onclick=top;
window.SheetScreen={show,top};
main.addEventListener('scroll',update,{passive:true});
window.addEventListener('clear-node',()=>{
 cancelAnimationFrame(frame);
 main.scrollTop=0;
 update()
});

// A wheel over a drawing should move the page just like a wheel over the
// statement. Keep the plot's own Ctrl+wheel and trackpad pinch listeners.
main.addEventListener('wheel',event=>{
 if(bench.hidden||event.ctrlKey||event.metaKey||event.shiftKey||Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
 if(event.target.closest('#scene,#workbench canvas'))event.stopPropagation()
},{capture:true,passive:true});

// Preserve a full-page landing across rotation, changing browser bars and
// the map's fullscreen toggle without pulling a user back during a scroll.
let previous=main.clientHeight;
new ResizeObserver(()=>{
 const height=main.clientHeight;
 if(!height||previous===height)return;
 if(visible()&&Math.abs(main.scrollTop-previous)<2)main.scrollTop=height;
 previous=height;update()
}).observe(main);
if(visible())show()
})();
