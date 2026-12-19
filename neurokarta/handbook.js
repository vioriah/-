(()=>{
'use strict';
// Orthographic wireframes drawn from parametrisations of the quadrics.
function figure(kind) {
 const {sin,cos,sqrt,PI,cosh,sinh}=Math;
 const grids=[];
 const grid=(fn,m=8,n=8)=>grids.push({fn,m,n});
 const lathe=(radius,z,r=1)=>grid((u,v)=>[radius(v)*cos(2*PI*u),r*radius(v)*sin(2*PI*u),z(v)],14,9);
 const centred=u=>u*2-1;
 switch(kind){
  case 'plane':grid((u,v)=>[centred(u),centred(v)*.83,.24*centred(u)]);break;
  case 'sphere':case 'ellipsoid':lathe(v=>sin(PI*v),v=>cos(PI*v)*(kind==='sphere'?1:.55),kind==='sphere'?1:.72);break;
  case 'cylinder':case 'ecylinder':lathe(()=>.76,centred,kind==='cylinder'?1:.47);break;
  case 'cone':lathe(v=>.9*Math.abs(centred(v)),centred);break;
  case 'neck':lathe(v=>.46*cosh(1.26*centred(v)),v=>.62*sinh(1.26*centred(v)));break;
  case 'two':for(const side of [-1,1])lathe(v=>.52*sinh(v*1.32),v=>side*.53*cosh(v*1.32));break;
  case 'cup':lathe(v=>1.1*v,v=>1.7*v*v-.85,.82);break;
  case 'saddle':grid((u,v)=>[centred(u),centred(v),.84*(centred(u)**2-centred(v)**2)],11,11);break;
  case 'pcylinder':grid((u,v)=>[1.45*centred(u)**2-.68,centred(u),centred(v)*.77],13,7);break;
  case 'hcylinder':for(const side of [-1,1])grid((u,v)=>[side*.52*cosh(centred(u)*1.35),.57*sinh(centred(u)*1.35),centred(v)*.82],9,6);break;
  default:return '';
 }
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,d='';
 const project=([a,b,c])=>{
  const x=(.84*a-.5426*b)*40,y=(.34*(.5426*a+.84*b)-.94*c)*40;
  x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
  return x.toFixed(2)+' '+y.toFixed(2)
 };
 for(const {fn,m,n} of grids){
  for(const dir of [0,1]){
   const limit=dir?m:n;
   for(let i=0;i<=limit;i++){
    for(let j=0;j<=50;j++)d+=(j?'L':'M')+project(dir?fn(i/limit,j/50):fn(j/50,i/limit));
   }
  }
 }
 return '<svg aria-hidden="true" class="hb-shape" viewBox="'+[x0-3,y0-3,x1-x0+6,y1-y0+6].join(' ')+'"><path fill="none" stroke="currentColor" stroke-width="1" stroke-linejoin="round" d="'+d+'"/></svg>';
}
const book='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6c-2.5-2-6-2.5-10-1v14c4-1.6 7.5-1 10 1 2.5-2 6-2.6 10-1V5c-4-1.5-7.5-1-10 1v14"/></svg>';
const el=document.body;
let opener=document.querySelector('[data-handbook]');
if(!opener){
 opener=document.createElement('button');opener.className='quiet hb-trigger';opener.dataset.handbook='';
 opener.innerHTML=book+'<span>Справочник</span>';
 opener.title='Справочник';opener.setAttribute('aria-label','Справочник');
 (document.querySelector('.top-actions')||document.querySelector('.control-topbar')).append(opener)
}
opener.setAttribute('aria-controls','hb-panel');opener.setAttribute('aria-expanded','false');
const names=['Производные','Дифференциалы','Интегралы','Поверхности'];
const symbols=['f′','d','∫','S'];
const aside=document.createElement('aside');aside.className='hb-panel';aside.id='hb-panel';
aside.hidden=true;aside.setAttribute('aria-label','Справочник');
aside.innerHTML='<div class="hb-top">'+book+'<h2>Справочник</h2>'+
 '<button aria-label="Закрыть справочник" class="hb-close"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 6l12 12M6 18 18 6"/></svg></button></div>'+
 '<div class="hb-nav" role="group" aria-label="Таблицы">'+names.map((s,i)=>'<button aria-pressed="false"><i aria-hidden="true">'+symbols[i]+'</i>'+s+'</button>').join('')+'</div>'+
 '<div class="hb-scroll" tabindex="0" aria-label="Справочные таблицы"></div>';
el.append(aside);
const dismiss=aside.querySelector('.hb-close'),scroll=aside.querySelector('.hb-scroll'),tabs=[...aside.querySelectorAll('.hb-nav button')];
const tex=value=>value.startsWith('@')?'<span class="hb-label">'+value.slice(1)+'</span>':katex.renderToString(value,{displayMode:true,throwOnError:true,strict:'ignore'});
const sections=window.HandbookTables,scrollY=[0,0,0,0];let tab=-1;
function show(i){
 if(i===tab)return;
 if(tab>=0)scrollY[tab]=scroll.scrollTop;
 tab=i;
 tabs.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
 scroll.innerHTML='<div class="hb-tip">Значок графика добавляет объект в редактор</div>'+sections[i].map(({heading,columns,rows,foot},j)=>'<section class="hb-section"><h3>'+heading+'</h3><table aria-label="'+heading+'"><thead><tr>'+columns.map(c=>'<th scope="col">'+c+'</th>').join('')+
 '</tr></thead><tbody>'+rows.map(([a,b,pic],k)=>'<tr><td>'+(pic?figure(pic):'')+tex(a)+'</td><td>'+tex(b)+'<button type="button" draggable="true" data-plot="'+[i,j,k].join(':')+'" class="hb-add" aria-label="Добавить в редактор · '+(a[0]==='@'?a.slice(1):heading+' '+(k+1))+'" title="Добавить в редактор или перетащить на график"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4v17h17M6 16c3 0 2-6 5-6s3 5 9 5M17 2v8m-4-4h8"/></svg></button></td></tr>').join('')+
 '</tbody></table>'+(foot?'<p>'+foot+'</p>':'')+'</section>').join('');
 fitMath();scroll.scrollTop=scrollY[i];document.fonts.ready.then(fitMath);
}
scroll.addEventListener('click',e=>{
 const key=e.target.closest('[data-plot]')?.dataset.plot;
 if(!key)return;
 open(false);
 if(window.Lab)Lab.insert(key);
 else location.href='./#plot='+key;
});
scroll.addEventListener('dragstart',e=>{
 const key=e.target.closest('[data-plot]')?.dataset.plot;if(!key)return;
 e.dataTransfer.setData('application/x-atlas-row',key);
 e.dataTransfer.effectAllowed='copy';
});
function fitMath(){
 if(aside.hidden)return;
 const items=[...aside.querySelectorAll('.katex-display')];
 for(const item of items)item.style.fontSize='';
 const measures=items.map(item=>[item,item.clientWidth/item.querySelector('.katex').getBoundingClientRect().width]);
 for(const [item,r] of measures)if(r<1)item.style.fontSize=Math.max(.53,r-.025)+'em';
}
new ResizeObserver(fitMath).observe(scroll);
document.fonts.ready.then(fitMath);
tabs.forEach((b,j)=>b.onclick=()=>{if(tab===j){scroll.scrollTop=0;return} show(j)});
const narrow=matchMedia('(max-width: 920px)');
const hideBehind=()=>{
 const block=!aside.hidden&&narrow.matches;
 for(const item of document.querySelectorAll('body > header, body > main,body > .layout')){
  if(block&&!item.inert){item.inert=true;item.dataset.hbInert='1'}
  if(!block&&item.dataset.hbInert){item.inert=false;delete item.dataset.hbInert}
 }
};
narrow.addEventListener('change',hideBehind);
function open(flag){
 aside.hidden=!flag;el.classList.toggle('hb-open',flag);
 opener.setAttribute('aria-expanded',flag);hideBehind();
 if(flag){
  if(tab<0)show(0);else fitMath();
  document.fonts.ready.then(fitMath);
  dismiss.focus({preventScroll:true});
 }else opener.focus({preventScroll:true});
}
opener.onclick=()=>open(aside.hidden);dismiss.onclick=()=>open(false);
document.addEventListener('keydown',e=>{
 if(aside.hidden||document.querySelector('dialog[open]'))return;
 if(e.key==='Escape'&&!document.querySelector('#results:not([hidden]),#extras-list:not([hidden])')){
  e.preventDefault();e.stopImmediatePropagation();open(false)
 }
 if(aside.contains(e.target)){
  if(e.key==='Tab'&&narrow.matches){
   if(e.shiftKey&&e.target===dismiss){e.preventDefault();scroll.focus()}
   if(!e.shiftKey&&e.target===scroll){e.preventDefault();dismiss.focus()}
  }
  e.stopPropagation()
 }
},true)
})();
