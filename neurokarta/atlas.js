(()=>{
'use strict';
const $=id=>document.getElementById(id),S=$('scene'),world=$('world'),board=$('board'),mini=$('mini'),card=$('choice');
const {width:W,height:H,nodes,edges,glyphs}=ATLAS,byId=new Map(nodes.map(n=>[n.id,n]));
const enc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const colors={'#007462':'#514384','#155887':'#214EEB','#AD4C1C':'#BC4C19','#614293':'#896319','#1B4359':'#273550'};
const c=n=>colors[n.c]||n.c;
const art=id=>id==='fieldIntegral'?fieldSymbol():'<g transform="translate(0,0)">'+AtlasArt.plot(id)+'</g>';
const text=(x,y,t,z,opts='')=>'<text x="'+x+'" y="'+(y+z*.35)+'" text-anchor="middle" font-size="'+z+'" '+opts+'>'+enc(t)+'</text>';
const rect=(w,h,r,opts='')=>'<rect x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" rx="'+r+'" '+opts+'/>';
function formula(obj,y,z,maxW,maxH){
 if(!obj)return '';
 if(typeof obj==='string')return text(0,y,obj,Math.min(z*.75,maxW/(obj.length*.61)));
 const [l,t,w,h]=obj.box,k=Math.min(z/384,maxW/w,maxH/h);
 return '<g transform="translate(0 '+y+') scale('+k+') translate('+(-l-w/2)+' '+(-t-h/2)+')">'+obj.art+'</g>'
}
function fieldSymbol(){
 let d='';
 for(let y=-30;y<=30;y+=20)for(let x=-39;x<=24;x+=21){
  const a=(x+y)*.65;
  d+='<path transform="translate('+x+' '+y+') rotate('+a+')" d="M0 0h15m-5 -4 5 4-5 4"/>';
 }
 return '<g fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.15">'+d+'</g>'
}
function summaryNode(n){
 const pos=(id,y,maxW)=>formula(byId.get(id).sub,y,36,maxW,52);
 return '<g class="vertex summary" color="#514384" transform="translate('+n.x+' '+n.y+')" role="button" tabindex="-1" data-key="'+n.id+'" aria-label="'+n.t+'">'+
  rect(n.w+14,n.h+14,26,'class="rim"')+rect(n.w,n.h,23,'class="shell" stroke="currentColor" fill="white" stroke-width="4"')+
  '<g fill="#17233D">'+text(0,-151,n.t,30,'data-span="510" font-weight="700"')+
  '<g transform="translate(-173 -87) scale(.82)" color="#514384">'+fieldSymbol()+'</g><g transform="translate(43 0)">'+pos('F',-88,313)+'</g></g>'+
  '<path d="M-234 -32H234" stroke="#FFF9DF" stroke-width="2"/><g fill="#1539B6">'+text(0,0,'Вдоль пути · работа',23,'font-weight="700"')+pos('work',44,445)+'</g>'+
  '<g fill="#8B3210">'+text(0,98,'Через поверхность · поток',23,'font-weight="700"')+pos('phi',143,445)+'</g></g>'
}
function vertex(n){
 if(n.kind==='summary')return summaryNode(n);

 const {x,y,w,h,id,kind,sub,extra}=n,law=kind==='law',hub=kind==='hub',primary=hub||kind==='root';
 const ico=n.pic||['bdD','flip','sphnorm','tetra','slicev','ballv','rot','dir','simple','circle','ellipse','cyl','cylbounds','cl','cone','para','discA','sector','polar','circ','source','sink','grad','join'].includes(id);
 const col=c(n),pale=primary?'11':'06',ink=law?'#fff':primary?col:'#101B30';
 let label='<g data-key="'+id+'" class="vertex '+kind+'" role="button" tabindex="-1" aria-label="'+enc(n.t)+'" transform="translate('+x+' '+y+')" color="'+col+'" fill="currentColor">';
 label+=rect(w+10,h+10,19,'class="rim"');
 label+=rect(w,h,law?21:14,'fill="white"')+rect(w,h,law?21:14,'class="shell" fill="'+col+(law?'':pale)+'" stroke="'+col+'" stroke-opacity="'+(law||primary?1:0.53)+'" stroke-width="'+(law?1:primary?2.5:1.8)+'"');
 if(law){
  label+='<g color="#fff" transform="translate(-188 -65) scale(.88)">'+art(id)+'</g><g fill="white">';
  label+=text(48,-65,n.t,n.id==='gauss'?20.4:29,'data-span="363" font-weight="700"');
  label+=formula(sub,9,36,w-53,55)+'<path d="M-215 53H215" stroke="#ffffff55" stroke-width="1.6"/>'+text(0,81,n.more||extra,18.7,'data-span="460"')+'</g>';
 }else{
  let pad=ico?72:0;
  if(ico)label+='<g transform="translate('+(-w/2+40)+' 0) scale(.68)">'+art(id)+'</g>';
  if(hub&&!ico)label+='<path d="M'+(-w/2+9)+' '+(-h/2+17)+'v'+(h-34)+'" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>';
  const mw=w-pad-(hub?34:23);
  label+='<g transform="translate('+(pad/2+(hub&&!ico?2:0))+' 0)">';
  const font=Math.min(22.5,n.sz*1.135);
  label+=text(0,extra?-33:-17,n.t,font,'data-span="'+mw+'" fill="'+ink+'" font-weight="700" letter-spacing="-.35"');
  label+=formula(sub,extra?0:17,26.5,mw,extra?31:37);
  if(extra)label+=formula(extra,33,22.3,mw,29);
  label+='</g>';
 }
 return label+'</g>'
}
const path=(e,i,opts)=>'<path d="'+e.path+'" data-e="'+i+'" '+opts+'/>';
function annotation(e,i){
 const size=e.z;
 return '<g data-e="'+i+'" role="button" aria-label="'+enc(byId.get(e.a).t+' · '+e.txt.join(' ')+' · '+byId.get(e.b).t)+'" class="annotation" transform="translate('+e.x+' '+e.y+')" color="'+c(e)+'">'+rect(e.w,e.h,4)+e.txt.map((t,j)=>text(0,(j-(e.txt.length-1)/2)*size*1.14,t,size,'fill="currentColor" data-span="'+(e.w-6)+'"')).join('')+'</g>'
}
function setup(){
 $('glyphs').innerHTML=Object.entries(glyphs).map(([id,d])=>'<path id="'+id+'" d="'+d+'"/>').join('')+
 Object.values(colors).map(cl=>'<marker markerUnits="strokeWidth" id="tip'+cl.slice(1)+'" refX="4" refY="4" markerWidth="5" markerHeight="8" viewBox="0 0 5 8" orient="auto"><path fill="none" stroke="'+cl+'" stroke-width="1" stroke-linejoin="round" stroke-linecap="round" d="M.8 .8L4 4L.8 7.2"/></marker>').join('');
 const wires=edges.map((e,i)=>'<path d="'+e.path+'" stroke-width="'+(Math.max(3.25,e.weight)+6)+'" stroke="#FFF9DF" class="wire"/>'+path(e,i,'class="wire" id="wire'+i+'" stroke="'+c(e)+'" stroke-width="'+Math.max(3.25,e.weight)+'" opacity=".94" marker-end="url(#tip'+c(e).slice(1)+')"')).join('');
 const badge='<g fill="#101B30"><text x="69" y="61" font-size="20" font-weight="700" fill="#514384">МАТЕМАТИЧЕСКИЙ АНАЛИЗ</text><text x="68" y="132" font-size="54" font-weight="700">Интегралы и теория поля</text><text x="1200" y="100" font-size="24">Подпись на стрелке объясняет, как связаны понятия. Символ ∂ обозначает границу.</text><text x="5940" y="103" text-anchor="end" font-size="26" font-weight="700">165 узлов · 191 связь</text><path d="M65 177H5950M65 4204H5950" stroke="#DED5C3" stroke-width="2"/><text x="70" y="4240" font-size="18">Для формул Грина, Стокса и Гаусса предполагаются кусочно-гладкие границы и гладкость поля на всей области вместе с границей. Для повторных производных достаточно непрерывности вторых производных.</text><text x="5940" y="4240" font-size="18" text-anchor="end">U, f — скалярные поля · F = (P, Q, R) — векторное поле · ρ — плотность · n — единичная нормаль</text></g>';
 world.innerHTML=badge+wires+edges.map((e,i)=>path(e,i,'class="edge-hit"')).join('')+edges.map(annotation).join('')+nodes.map(vertex).join('');
 mini.innerHTML=edges.map(e=>'<path d="'+e.path+'" stroke="'+c(e)+'" fill="none" stroke-width="10" opacity=".22"/>').join('')+nodes.map(n=>'<rect x="'+(n.x-n.w/2)+'" y="'+(n.y-n.h/2)+'" width="'+n.w+'" height="'+n.h+'" rx="18" fill="'+c(n)+'" opacity="'+(['law','summary'].includes(n.kind)?1:.35)+'"/>').join('')+'<rect id="window" fill="#51438410" stroke="#514384" rx="65" stroke-width="1.4" vector-effect="non-scaling-stroke"/>';
 const adjust=()=>{const changes=Array.from(world.querySelectorAll('text[data-span]')).map(el=>[el,Number(el.dataset.span)/el.getComputedTextLength()]);for(const [el,k] of changes)if(k<1)el.setAttribute('transform','scale('+k+' 1)');else el.removeAttribute('transform')};
 window.addEventListener('atlas-measure',adjust);
 document.fonts.ready.then(adjust);
 const observeDisplay=new ResizeObserver(()=>{
  if(board.clientWidth){adjust();observeDisplay.disconnect()}
 });
 observeDisplay.observe(board);
}
setup();
let routeBox=null;
const camera={x:0,y:0,k:1};let width=0,height=0,mode='final',active=null,highlight=null,anim=0,moveFrame=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const fit=()=>Math.min((width-24)/W,Math.max(48,height-90)/H);
function limit(o){
 o.k=clamp(o.k,fit(),3.3);
 for(const [key,space,sz]of [['x',W,width],['y',H,height]]){
  const m=Math.min(space/2,Math.max(0,(sz/2-112)/o.k));
  o[key]=clamp(o[key],m,space-m);
 }
 return o
}
function draw(){
 moveFrame=0;
 const {x,y,k}=camera;
 world.setAttribute('transform','translate('+(width/2-x*k)+' '+(height/2-y*k)+') scale('+k+')');
 window.AtlasReading?.layout(x,y,k,width,height);
 const w=$('window'),px=width/(2*k),py=height/(2*k),x1=Math.max(x-px,-2),y1=Math.max(y-py,-2);
 for(const [attr,val]of Object.entries({x:x1,y:y1,width:Math.min(x+px,W+2)-x1,height:Math.min(y+py,H+2)-y1}))w.setAttribute(attr,val);
 $('scale').textContent=Math.round(k*100)+'%';
 $('less').disabled=k<=fit()+.0001;$('more-zoom').disabled=k>=3.299;
}
function press(name){
 mode=name;board.classList.toggle('overview',name==='all');
 for(const bt of document.querySelectorAll('[data-view]')){
  const yes=bt.dataset.view===name;bt.classList.toggle('active',yes);bt.setAttribute('aria-pressed',yes)
 }
}
function to(o,smooth=true){
 cancelAnimationFrame(anim);o=limit(o);
 if(!smooth||matchMedia('(prefers-reduced-motion:reduce)').matches){Object.assign(camera,o);draw();return}
 const a={...camera},start=performance.now();
 function step(now){
  const t=1-(1-Math.min(1,(now-start)/340))**3;
  for(const key in camera)camera[key]=a[key]+(o[key]-a[key])*t;
  draw();if(t<1)anim=requestAnimationFrame(step)
 }anim=requestAnimationFrame(step)
}
// Fit each shortcut to the actual extents of its branch on the fixed sheet.
const scenes={
 field:'U part grad F nabla lap div rot',
 area:'D proj ysec xsec iter double dA L rt dl I1 len',
 circulation:'I2 work orient closedL circF bdS',
 volume:'triple volume layer bodymass flatV dvol out phi closedS',
 calc:'sub bounds jac integrand one anti NL fxy multiply sym odd cancel trig reduce period',
 theorems:'planeCirc rint circF bdS frot closedS green stokes gauss stex sphereflow',
 final:'green stokes gauss fieldIntegral'
};
function focus(mode,animate=true,refit=false){
 if(!refit)window.AtlasReading?.detail(board.classList.contains('building'));
 if(!refit)clearSelect();
 press(mode);
 if(mode==='all'){to({x:W/2,y:H/2+33/fit(),k:fit()},animate);return}
 const narrow=width<750;
 let keys=scenes[mode];
 if(width<1120)keys={
  area:'proj ysec xsec iter double dA dl I1 len',
  circulation:'work orient closedL circF bdS',
  volume:'triple volume layer bodymass flatV dvol phi',
  calc:'jac integrand one anti sym odd trig reduce'
 }[mode]||keys;
 if(narrow)keys={field:'grad',area:'double',circulation:'circF',volume:'triple',
  calc:'one',theorems:'green stokes gauss',final:'fieldIntegral'}[mode];
 const items=keys.split(' ').map(key=>byId.get(key));
 const left=Math.min(...items.map(n=>n.x-n.w/2)),right=Math.max(...items.map(n=>n.x+n.w/2));
 const top=Math.min(...items.map(n=>n.y-n.h/2)),bottom=Math.max(...items.map(n=>n.y+n.h/2));
 const xPad=narrow?21:34,topPad=height<400?12:26,bottomPad=height<400?57:83;
 const k=Math.max(fit(),Math.min(1.1,(width-2*xPad)/(right-left),Math.max(40,height-topPad-bottomPad)/(bottom-top)));
 let x=(left+right)/2;
 if(!narrow){
  // Leave the preceding branch in view when the screen is wider than the laws.
  if(mode==='final'||mode==='calc')x=Math.min(x,W-width/(2*k));
  else if(mode==='theorems')x=right+18-width/(2*k);
  else if(mode!=='circulation')x=Math.max(x,width/(2*k));
 }
 to({x,y:(top+bottom)/2+(bottomPad-topPad)/(2*k),k},animate);
}
function zoom(mult,ax=width/2,ay=height/2,smooth=true){
 press('');const cur=camera,k=clamp(cur.k*mult,fit(),3.3);
 to({x:cur.x+(ax-width/2)*(1/cur.k-1/k),y:cur.y+(ay-height/2)*(1/cur.k-1/k),k},smooth)
}
function resize(){
 if(board.clientWidth<1||board.clientHeight<1)return;
 width=board.clientWidth;height=board.clientHeight;
 if(routeBox)fitRoute();
 else if(mode&&!active)focus(mode,false,true);
 else if(active){
  const item=active[0]===':'?edges[+active.slice(1)]:byId.get(active);
  const edge=active[0]===':';
  const k=Math.min(Math.max(camera.k,.81),(width-30)/item.w,Math.max(.32,(height-88)/item.h));to({x:item.x,y:item.y+(edge?57:29)/k,k},false)
 }else to({...camera},false);
}
new ResizeObserver(resize).observe(board);resize();
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>focus(b.dataset.view));
$('brand').onclick=()=>{focus('theorems');$('shortcuts').scrollLeft=0};
$('less').onclick=()=>zoom(1/1.27);$('more-zoom').onclick=()=>zoom(1.27);$('scale').onclick=()=>zoom(1/camera.k);
function setMini(collapsed){
 $('miniholder').classList.toggle('mini-closed',collapsed);
 const b=$('mini-toggle');b.setAttribute('aria-expanded',!collapsed);b.setAttribute('aria-label',b.title=(collapsed?'Открыть':'Свернуть')+' мини-карту');
 b.querySelector('use').setAttribute('href',collapsed?'#expand':'#shrink')
}
setMini(innerWidth<730);$('mini-toggle').onclick=()=>setMini(!$('miniholder').classList.contains('mini-closed'));
function navigateMini(e){
 const r=mini.getBoundingClientRect();press('');
 to({x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height,k:Math.max(camera.k,.60)},false);
}
mini.onpointerdown=e=>{mini.setPointerCapture(e.pointerId);navigateMini(e)};
mini.onpointermove=e=>{if(mini.hasPointerCapture(e.pointerId))navigateMini(e)};
const fullButton=$('fullscreen');
function screenMode(flag){
 document.body.classList.toggle('immersive',flag);
 fullButton.querySelector('use').setAttribute('href',flag?'#shrink':'#full');
 fullButton.setAttribute('aria-label',fullButton.title=flag?'Выйти из полноэкранного режима':'На весь экран')
}
document.addEventListener('fullscreenchange',()=>screenMode(!!document.fullscreenElement));
fullButton.onclick=async()=>{
 if(document.fullscreenElement){await document.exitFullscreen();return}
 if(document.body.classList.contains('immersive')){screenMode(false);return}
 try{await document.documentElement.requestFullscreen()}catch{screenMode(true)}
};
function mark(key){
 if(key===highlight)return;highlight=key;
 document.querySelectorAll('.lit').forEach(el=>el.classList.remove('lit'));
 if(!key)return;
 for(const [i,e]of edges.entries())if(key===':'+i||e.a===key||e.b===key){
  $('wire'+i).classList.add('lit');world.querySelector('.annotation[data-e="'+i+'"]').classList.add('lit');
 }
}
function identify(el){
 const t=el?.closest('[data-key],[data-e]');return !t?null:t.dataset.key||':'+t.dataset.e;
}
// Highlight the existing graph without changing its geometry or the arrows.
// Prefer an oriented route. If two requested nodes are on sibling branches,
// show their common path while retaining the direction of each original arrow.
function routeSteps(a,b){
 for(const reverse of [false,true]){
  const queue=[a],back=new Map([[a,null]]);
  for(let k=0;k<queue.length&&!back.has(b);k++){
   const id=queue[k];
   edges.forEach((e,i)=>{
    const next=e.a===id?e.b:reverse&&e.b===id?e.a:null;
    if(next&&!back.has(next)){back.set(next,[id,i]);queue.push(next)}
   });
  }
  if(back.has(b)){
   const path=[];
   for(let id=b;id!==a;){const [prev,i]=back.get(id);path.unshift(i);id=prev}
   return path
  }
 }
 return []
}
function fitRoute(){
 if(!routeBox||!board.clientWidth||!board.clientHeight)return;
 width=board.clientWidth;height=board.clientHeight;
 const {x0,x1,y0,y1}=routeBox,top=height<400?54:76,bottom=height<400?56:88;
 const k=Math.min(1.33,(width-38)/(x1-x0),Math.max(60,height-top-bottom)/(y1-y0));
 to({x:(x0+x1)/2,y:(y0+y1)/2+(bottom-top)/(2*k),k},false)
}
function clearRoute(){
 if(!routeBox)return;
 routeBox=null;board.classList.remove('on-route');
 world.querySelectorAll('.route-part').forEach(el=>el.classList.remove('route-part'));
 $('route-bar')?.remove()
}
function route(ids){
 window.MapLab?.reveal();
 window.AtlasReading?.detail();
 clearSelect();press('');
 const steps=Array.from(new Set(ids.filter(id=>byId.has(id))));
 if(!steps.length)return;
 const links=new Set(),path=new Set(steps);
 for(let i=1;i<steps.length;i++)for(const j of routeSteps(steps[i-1],steps[i])){
  links.add(j);path.add(edges[j].a);path.add(edges[j].b)
 }
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
 const include=(x,y,w,h)=>{x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+w);y1=Math.max(y1,y+h)};
 for(const id of path){
  const n=byId.get(id);include(n.x-n.w/2,n.y-n.h/2,n.w,n.h);
  world.querySelector('.vertex[data-key="'+id+'"]').classList.add('route-part')
 }
 for(const i of links){
  const wire=$('wire'+i),e=edges[i];wire.classList.add('route-part');
  world.querySelector('.annotation[data-e="'+i+'"]').classList.add('route-part');
  include(e.x-e.w/2,e.y-e.h/2,e.w,e.h);
  const {x,y,width:w,height:h}=wire.getBBox();include(x,y,w,h)
 }
 const panel=document.createElement('div');
 panel.id='route-bar';panel.className='float';
 panel.innerHTML='<strong>Путь решения</strong><nav aria-label="Путь решения">'+steps.map(id=>'<button data-step-key="'+id+'">'+enc(byId.get(id).t)+'</button>').join('')+'</nav><button class="small" aria-label="Снять подсветку маршрута" title="Снять подсветку"><svg class="ico"><use href="#close"/></svg></button>';
 panel.onclick=e=>{
  const button=e.target.closest('button');if(!button)return;
  if(button.dataset.stepKey)choose(button.dataset.stepKey,true);
  else clearSelect()
 };
 board.append(panel);board.classList.add('on-route');
 routeBox={x0,x1,y0,y1};fitRoute()
}
function clearSelect(){
 clearRoute();
 window.dispatchEvent(new Event('clear-node'));
 active=null;card.hidden=true;board.classList.remove('picked');mark(null);
 world.querySelectorAll('.selected').forEach(n=>{n.classList.remove('selected');n.setAttribute('aria-pressed','false')});
}
function artImage(n){
 const obj=n.id==='fieldIntegral'?byId.get('F').sub:n.sub;
 if(!obj||typeof obj==='string')return '';
 const [l,t,w,h]=obj.box,k=Math.min(32/384,330/w,46/h);
 return '<svg role="img" aria-label="Обозначение" class="equation" width="'+(k*w)+'" height="'+(k*h)+'" fill="'+c(n)+'" viewBox="'+obj.box.join(' ')+'">'+obj.art+'</svg>'
}
function choose(key,fly=false){
 if(!fly&&window.AtlasReading?.inspect(key))return;
 if(!key){clearSelect();return}
 window.MapLab?.reveal();
 window.AtlasReading?.detail();
 const isEdge=key[0]===':',n=isEdge?edges[+key.slice(1)]:byId.get(key);
 if(!n)return;
 clearSelect();active=key;mark(key);
 const col=c(n), title=isEdge?[byId.get(n.a).t,n.txt.join(' '),byId.get(n.b).t].join(' · '):n.t;
 window.dispatchEvent(new CustomEvent('atlas-choice',{detail:key}));
 if(!isEdge){const v=world.querySelector('[data-key="'+key+'"]');v.classList.add('selected');v.setAttribute('aria-pressed','true')}
 const img=isEdge?'<svg class="relation-art" viewBox="0 0 270 83" role="img" aria-label="'+enc(byId.get(n.a).t+' — '+byId.get(n.b).t)+'"><g color="'+c(byId.get(n.a))+'" transform="translate(55 42) scale(.89)">'+art(n.a)+'</g><path d="M111 42H159m-7-7 7 7-7 7" stroke-linecap="round" stroke-linejoin="round" stroke="'+col+'" stroke-width="2.2" fill="none"/><g color="'+c(byId.get(n.b))+'" transform="translate(215 42) scale(.89)">'+art(n.b)+'</g></svg>':artImage(n);
 $('choice-contents').innerHTML=(isEdge?'':'<svg class="draw" role="img" aria-label="'+enc(n.t)+'" viewBox="-54 -46 108 92" color="'+col+'">'+art(n.id)+'</svg>')+'<div class="info"><h2><span class="chosen-dot" style="--dot:'+col+'"></span>'+enc(title)+'</h2>'+img+'</div>';
 window.dispatchEvent(new CustomEvent('show-node',{detail:{
  id:isEdge?n.b:key,from:isEdge?n.a:null,html:$('choice-contents').innerHTML
 }}));
 const {k}=camera;
 const minScale=width<650?Math.min(1,(width-44)/Math.max(n.w,305)):1.05;
 if(fly||k<.4){press('');to({x:n.x,y:n.y+(height>450?50:0)/minScale,k:minScale})}
}
$('dismiss').onclick=clearSelect;
const pts=new Map();let gesture=null;
const pair=()=>{const [a,b]=pts.values();return {px:(a.x+b.x)/2,py:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}};
function initGesture(key,moved=false){
 const p=pts.size>1?pair():{px:pts.values().next().value.x,py:pts.values().next().value.y,d:0};
 gesture={...p,...camera,key,moved}
}
S.onpointerdown=e=>{
 if(e.button>0)return;
 cancelAnimationFrame(anim);const r=board.getBoundingClientRect();
 pts.set(e.pointerId,{x:e.clientX-r.left,y:e.clientY-r.top});
 S.setPointerCapture(e.pointerId);initGesture(identify(e.target),pts.size>1)
};
S.onpointermove=e=>{
 if(!pts.has(e.pointerId)){
  if(e.pointerType==='mouse')mark(identify(e.target)||active);
  return
 }
 const r=board.getBoundingClientRect(),p={x:e.clientX-r.left,y:e.clientY-r.top};pts.set(e.pointerId,p);
 const a=gesture,{px,py,d}=pts.size>1?pair():{px:p.x,py:p.y,d:0};
 if(!a.moved&&Math.hypot(px-a.px,py-a.py)<5)return;
 if(!S.classList.contains('drag')){press('');S.classList.add('drag');mark(active)}
 a.moved=true;
 const k=d?clamp(a.k*d/a.d,fit(),3.3):a.k;
 Object.assign(camera,limit({x:a.x+(a.px-width/2)/a.k-(px-width/2)/k,y:a.y+(a.py-height/2)/a.k-(py-height/2)/k,k}));
 if(!moveFrame)moveFrame=requestAnimationFrame(draw)
};
S.onpointerleave=()=>mark(active);
function release(e){
 if(!pts.delete(e.pointerId))return;
 if(pts.size){initGesture(null,true);return}
 S.classList.remove('drag');
 if(e.type==='pointerup'&&!gesture.moved)choose(gesture.key);
 gesture=null
}
S.addEventListener('click',e=>{if(e.detail===0&&identify(e.target))choose(identify(e.target))});
S.onpointerup=S.onpointercancel=S.onlostpointercapture=release;
S.addEventListener('wheel',e=>{
 e.preventDefault();const b=S.getBoundingClientRect();
 if(e.deltaX&&!e.ctrlKey&&Math.abs(e.deltaX)>Math.abs(e.deltaY)*.7){press('');to({...camera,x:camera.x+e.deltaX/camera.k,y:camera.y+e.deltaY/camera.k},false);return}
 zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-240,240)*(e.ctrlKey?.009:.0018)),e.clientX-b.left,e.clientY-b.top,false)
},{passive:false});
S.ondblclick=e=>{if(!identify(e.target)){const b=S.getBoundingClientRect();zoom(1.55,e.clientX-b.left,e.clientY-b.top)}};
const q=$('query'),res=$('results'),find=$('finder');
const norm=v=>v.toLowerCase().replace(/ё/g,'е').replace(/[—–]/g,'-').trim();
const alias={fieldIntegral:'интеграл векторного поля по полю работа поток проекция итог',rot:'curl вращение rot',grad:'вектор роста gradient grad',lap:'дельта laplace',div:'плотность оттока div',gauss:'остроградского гаусса',stokes:'стокс',green:'грин',I1:'криволинейный интеграл первого рода',I2:'криволинейный интеграл второго рода',IS1:'поверхностный интеграл первого рода',IS2:'поверхностный интеграл второго рода',der:'градиент по направлению',sph:'сферические координаты',dl:'дифференциал длины'};
let matches=[],idx=0;
function refresh(){
 const term=norm(q.value).replace(/^№\s*/,'');idx=0;
 const list=nodes.map(n=>[n.id,n.t,c(n),norm(n.t+' '+(alias[n.id]||''))]);
 if(term.length>2)edges.forEach((e,i)=>list.push([':'+i,e.txt.join(' '),c(e),norm(e.txt.join(' '))]));
 if(term.length>1&&window.Problems)for(const t of Problems){
  const label=Coursework.label(t)+' · '+t.title;
  list.push(['task:'+t.id,label,'#514384',norm(label+' '+t.number.replace('·',' ')+' '+Coursework.searchText(t))])
 }
 matches=(term?list.filter(e=>term.split(/\s+/).every(w=>e[3].includes(w))).sort((a,b)=>(a[3].includes(term)?a[3].indexOf(term):1000)-(b[3].includes(term)?b[3].indexOf(term):1000)):['fieldIntegral','grad','rot','div','circF','phi','green','stokes','gauss'].map(k=>list.find(n=>n[0]===k))).slice(0,60);
 const input=q.value.trim();
 if(input&&/[<>=≤≥²^+*/()]/.test(input)&&window.Sections){
  try{
   const type=LabMath.compile(input).type;
   matches.unshift(['expression', (type==='region'?'Показать пределы для ':'Построить ')+input,'#BC4C19',term])
  }catch{}
 }
 if(window.Bank)matches=Bank.suggestions(input,matches);
 res.innerHTML=matches.length?matches.map(([id,t,color],j)=>'<div id="opt'+j+'" class="result" role="option" data-pos="'+j+'" aria-selected="'+(j===0)+'"><i style="--dot:'+color+'"></i>'+enc(t)+'</div>').join(''):'<p>Ничего не найдено</p>';
 res.hidden=false;res.scrollTop=0;find.classList.add('search-open');q.setAttribute('aria-expanded','true');q.setAttribute('aria-activedescendant',matches.length?'opt0':'')
}
function hideFind(){
 res.hidden=true;q.value='';q.blur();find.classList.remove('search-open');q.setAttribute('aria-expanded','false');q.removeAttribute('aria-activedescendant')
}
function startFind(){find.classList.add('search-open');q.focus();refresh()}
function accept(j){
 const row=matches[j];if(!row)return;const expr=q.value.trim();hideFind();
 if(row[0].startsWith('bank:')){Bank.open(row[0].slice(5),expr);return}
 window.Bank?.leave();
 if(row[0]==='expression'){window.Lab.openStudio();GraphEditor.load([expr],3.2,'');return}
 if(row[0].startsWith('task:')){window.Lab.openProblem(row[0].slice(5));return}
 window.courseSheet?.();choose(row[0],true);S.focus({preventScroll:true})
}
q.onfocus=q.oninput=refresh;
$('hide-search').onclick=hideFind;$('mobile-search').onclick=startFind;
res.onclick=e=>{const rr=e.target.closest('[data-pos]');if(rr)accept(+rr.dataset.pos)};
res.onpointermove=e=>{const rr=e.target.closest('[data-pos]');if(rr&&e.pointerType==='mouse')setIndex(+rr.dataset.pos,false)};
function setIndex(next,scroll=true){
 if(!matches.length)return;
 $('opt'+idx).setAttribute('aria-selected','false');idx=(next+matches.length)%matches.length;const el=$('opt'+idx);el.setAttribute('aria-selected','true');q.setAttribute('aria-activedescendant',el.id);if(scroll)el.scrollIntoView({block:'nearest'})
}
q.onkeydown=e=>{if(e.key==='Enter')accept(idx);else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setIndex(idx+(e.key==='ArrowDown'?1:-1))}}
const menu=$('extras-list'),mb=$('extras-btn');
function more(v){menu.hidden=!v;mb.setAttribute('aria-expanded',v)}
mb.onclick=()=>more(menu.hidden);
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('#finder,#mobile-search')&&!res.hidden)hideFind();
 if(!e.target.closest('#extras'))more(false);
},true);
menu.onclick=()=>more(false);
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.target.closest('.hb-panel,dialog[open],#workbench'))return;
 if($('atlas-main').classList.contains('at-bench')&&e.key!=='Escape'&&e.key!=='/')return;
 if(e.key==='Escape'){
  if(!menu.hidden){more(false);mb.focus();return}
  if(!res.hidden){hideFind();return}
  if(active||routeBox){clearSelect();return}
  if(document.body.classList.contains('immersive')&&!document.fullscreenElement)screenMode(false);
  return
 }
 if(e.target.matches('input,textarea'))return;
 if(e.key==='/'||((e.ctrlKey||e.metaKey)&&e.code==='KeyK')){e.preventDefault();startFind();return}
 if(e.ctrlKey||e.metaKey||e.altKey||document.body.matches('.studying,.bank-on,.studio')||!board.clientWidth)return;
 if(e.key==='0')focus('all');
 if(e.key==='+'||e.key==='=')zoom(1.25);if(e.key==='-')zoom(.8);
 if(e.key.startsWith('Arrow')&&menu.hidden){
  e.preventDefault();press('');let {x,y,k}=camera;
  x+=((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*87/k;y+=((e.key==='ArrowDown')-(e.key==='ArrowUp'))*87/k;
  to({x,y,k},false)
 }
});
window.CourseAtlas={
 route,
 resize,
 focus,
 frame(ids){
  const a=ids.map(id=>byId.get(id)).filter(Boolean);
  if(!a.length||!board.clientWidth)return;
  press('');width=board.clientWidth;height=board.clientHeight;
  const left=Math.min(...a.map(n=>n.x-n.w/2)),right=Math.max(...a.map(n=>n.x+n.w/2));
  const top=Math.min(...a.map(n=>n.y-n.h/2)),bottom=Math.max(...a.map(n=>n.y+n.h/2));
  const k=Math.min(1.16,(width-42)/(right-left),Math.max(70,height-122)/(bottom-top));
  to({x:(left+right)/2,y:(top+bottom)/2+24/k,k},false)
 },
 read(key,center=true){
  clearSelect();press('');
  active=key;mark(key);
  const el=key[0]===':'?world.querySelector('.annotation[data-e="'+key.slice(1)+'"]'):world.querySelector('[data-key="'+key+'"]');
  if(el){el.classList.add('selected');el.setAttribute('aria-pressed','true')}
  if(center)resize()
 },
 materials(key){choose(key,true)},
 open(id){
  if(id)window.MapLab?.reveal();
  if(id)window.AtlasReading?.detail();
  clearRoute();
  resize();
  if(id&&byId.has(id))choose(id,true);
  else if(id&&scenes[id])focus(id,false);
 },
 clear:clearSelect
};
if(/^#(topic|relation|line|task|method|source|concept)=/.test(location.hash))location.replace('notebook.html'+location.hash);
})();
