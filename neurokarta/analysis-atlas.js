// Four regions on a landscape A0 sheet. Lecture keys are stable across both views.
window.AnalysisAtlas=({names,titles,groups,themes,inline,escapeHTML:esc,icon,openList,last})=>{
 const $=id=>document.getElementById(id),map=document.createElement('section')
 map.id='analysis-atlas'
 map.setAttribute('aria-label','Карта всех лекций')
 $('lesson').append(map)
 const colors=['#204ad6','#644497','#a84a17','#196666']
 const W=4480,H=3168,B=464,T=134,dx=532,dy=168
 const nodes=new Map(),links=[],routes=AnalysisRoutes
 const pad=x=>String(x).padStart(2,'0')
 const attr=(v)=>' aria-pressed="'+Boolean(v)+'"'
 const math=s=>katex.renderToString(s,{strict:'ignore',throwOnError:true})
 const load=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('an-'+key))??fallback}catch{return fallback}}
 const store=(key,value)=>{try{localStorage.setItem('an-'+key,JSON.stringify(value))}catch{}}
 const done=new Set(load('done',[])),saved=new Set(load('schema',[])),notes=load('notes',{})
 const addr=(n,j)=>n+'/'+j
 const corners=i=>[50+i%2*2220,46+Math.floor(i/2)*1556]
 titles.forEach((part,i)=>{
  const [ox,oy]=corners(i),rows=Math.ceil(part.length/4)
  part.forEach((title,z)=>{
   const col=Math.floor(z/rows),row=col%2?rows-1-z%rows:z%rows,group=groups[i].findLastIndex(g=>g[0]<=z+1)
   const id=addr(i+1,z+1),unit=AnalysisUnits[i+1][z]
   const x=ox+42+col*dx,y=oy+131+row*dy
   nodes.set(id,{id,i,z,title,unit,x,y,col,row,group,code:(i+1)+'.'+pad(z+1),color:colors[i]})
   links.push({a:id,b:unit[11],why:unit[12]})
  })
 })
 const node=id=>nodes.get(id),title=id=>node(id).title,formula=id=>node(id).unit[6]
 const term=(id,extra='')=>'<button class="am-term '+extra+'" data-node="'+id+'"><b>'+node(id).code+'</b> '+esc(title(id))+'</button>'
 const iconFor=(i,g)=>'<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 42 34"><path d="'+themes[i][g][1]+'"/></svg>'
 let routeNo=0,view='plan',picked=null,path=[],build=false,emphasis=false
 let active=nodes.has(last().slice(5))?last().slice(5):'1/1'
 let camera={x:W/2,y:H/2,k:.25},poster,port,dispose=()=>{},drawing=''
 const api={show,lastPage:'',complete(id){done.add(id);store('done',[...done])}}
 const goto=s=>{if(location.hash==='#full/'+s)show('full/'+s);else location.hash='full/'+s}
 const nav=(dest,label,pressed)=>'<button data-go="'+dest+'"'+attr(pressed)+'>'+label+'</button>'
 const partJump=i=>'<button data-part-zone="'+i+'" style="--sector:'+colors[i]+'"><i></i>'+['Предел','Пространства','Ряды','Мера и формы'][i]+'</button>'
 function show(s){
  dispose()
  const [,mode,n,j]=s.split('/')
  api.lastPage=s
  view=mode==='routes'?'routes':mode==='plan'?'plan':'sheet'
  if(view==='routes')routeNo=routes[n-1]?n-1:0
  picked=mode==='node'&&nodes.has(n+'/'+j)?n+'/'+j:null
  if(picked)active=picked
  build=mode==='scheme'
  if(mode!=='path')path=[]
  if(mode==='path'&&!path.length){
   path=load('path',[]).filter(v=>nodes.has(v))
   routeNo=Math.max(0,routes.findIndex(r=>r.top===path[0]&&r.end===path.at(-1)))
  }
  const guided=view==='routes'
  map.innerHTML='<div class="am-nav"><div class="map-switch">'+nav('routes/'+(routeNo+1),'Маршруты',guided)+nav('plan','Вся карта',!guided)+'</div><nav aria-label="'+(guided?'Задачи на карте':'Части курса')+'">'+(guided?routes.map((r,i)=>nav('routes/'+(i+1),r.name,i===routeNo)).join(''):names.map((_,i)=>partJump(i)).join(''))+'</nav></div>'+
    (guided?'<div id="am-routes"></div>':'<div class="am-tools"><div class="map-switch">'+nav('plan','Общий план',view==='plan')+nav('sheet','Лист А0',view==='sheet')+'</div><button data-go="scheme"'+attr(build)+'>'+icon('map')+'Связи <b id="am-count">'+saved.size+'</b></button><button data-print>'+icon('doc')+'Печать А0</button></div><div class="am-body"><div id="am-chart"></div><aside id="am-side" hidden></aside></div>')
  if(guided){
   const curr=map.querySelector('.am-nav nav [aria-pressed=true]')
   curr.parentNode.scrollLeft=curr.offsetLeft-curr.parentNode.offsetLeft-(curr.parentNode.clientWidth-curr.clientWidth)/2
   AnalysisRoutePanel($('am-routes'),routeNo,{title,formula,inline,showPath(ids){path=ids;store('path',ids);goto('path')}})
  }else if(view==='plan')overview()
  else sheet(mode,n)
 }
 function overview(){
  const v=node(active)
  $('am-chart').innerHTML='<div class="am-over"><h2>Как связаны четыре части курса<span class="punctuation">?</span></h2>'+
   '<p>Выберите тему, чтобы увидеть её лекции и переход к связанной теме.</p>'+
   names.map((name,i)=>'<div class="am-band" style="--sector:'+colors[i]+'"><button data-part-zone="'+i+'"><b>0'+(i+1)+'</b>'+name+'</button><div>'+
    groups[i].map(([j],g)=>'<button data-group="'+addr(i+1,j)+'"'+attr(i===v.i&&v.group===g)+'>'+iconFor(i,g)+'<span>'+themes[i][g][0]+'</span></button>').join('')+'</div></div>').join('')+'</div>'
  const g=groups[v.i][v.group],end=groups[v.i][v.group+1]?.[0]-1||titles[v.i].length
  side('<small>Часть '+(v.i+1)+' · '+themes[v.i][v.group][0]+'</small><h3>'+g[1]+'</h3><div class="am-eq">'+math(g[3])+'</div><p>'+g[2]+'</p><h4>Лекции на карте</h4>'+titles[v.i].slice(g[0]-1,end).map((_,i)=>term(addr(v.i+1,g[0]+i))).join('')+'<h4>Связанная тема</h4>'+term(addr(g[4],g[5])),false)
 }
 function side(html,close=true){
  let box=$('am-side')
  box.hidden=!html
  box.innerHTML=(close?'<button class="am-close" aria-label="Свернуть пояснение" data-dismiss>×</button>':'')+html;box.scrollTop=0
 }
 function caption(a,b,why){
  const key=a+'>'+b
  return '<label class="am-caption"><span>'+node(a).code+' → '+node(b).code+' · Подпись связи</span><textarea rows="3" maxlength="400" data-caption="'+key+'" placeholder="'+esc(why)+'">'+esc(notes[key]||why)+'</textarea></label>'
 }
 function inspect(id){
  const {unit:u,code,i,z}=node(id),related=u[11]
  const into=links.filter(l=>l.b===id&&l.a!==related)
  const course=routes.map((r,k)=>[r,k]).filter(([r])=>[r.top,...r.lanes.flat(),r.end].includes(id))
  side('<small>Лекция '+code+(done.has(id)?' · Проверена ✓':'')+'</small><h3>'+title(id)+'</h3><div class="am-eq">'+math(u[6])+'</div><p>'+inline(u[0])+'</p>'+
  '<div class="am-acts"><a class="am-primary" href="#work/'+id+'">Открыть разбор ↗</a><button data-save="'+id+'">'+(saved.has(id)?'Убрать из схемы':'В схему')+'</button></div>'+
  '<h4>Связь тем</h4>'+term(related)+'<p>'+inline(u[12])+'</p><button class="am-text" data-pair="'+id+'">Добавить обе лекции в схему</button>'+
  (into.length?'<h4>К этой лекции ведут</h4>'+into.map(({a})=>term(a)).join(''):'')+
  (course.length?'<h4>Маршруты с этой лекцией</h4>'+course.map(([r,k])=>'<button class="am-text" data-go="routes/'+(k+1)+'">'+r.name+' →</button>').join(''):'')+
  '<h4>Рядом по программе</h4>'+[z,z+2].filter(j=>titles[i][j-1]).map(j=>term(addr(i+1,j))).join(''))
 }
 function schema(){
  const pairs=links.filter(l=>saved.has(l.a)&&saved.has(l.b))
  side('<small>Схема связей</small><h3>Выбрано лекций · '+saved.size+'</h3>'+
  (!saved.size?'<p>Нажмите на лекцию на листе и добавьте её с соседней темой. Или начните с готовой пары.</p><button class="am-primary" data-pair="'+active+'">Связать с темой «'+title(active)+'»</button>':
  '<div class="am-acts"><button class="am-primary" data-focus>Показать вместе</button><button class="am-delete" data-clear>удалить все</button></div>'+
  [...saved].map(id=>'<div class="am-row">'+term(id)+'<button data-save="'+id+'" aria-label="Убрать '+esc(title(id))+'">×</button></div>').join('')+
  (pairs.length?'<h4>Подписи на карте</h4>'+pairs.map(l=>caption(l.a,l.b,l.why)).join(''):'<p>Добавьте связанную лекцию, чтобы подписать переход.</p>')+
  '<button class="am-text" data-solo>'+ (emphasis?'Показать все лекции':'Выделить схему')+'</button>'))
 }
 // Bridges take the unoccupied rows at the end of each region.
 function bridges(i){
  const [x,y]=corners(i)
  const routesByPart=[
   [['1/10','От условия Коши к сходимости ряда'],['1/21','От касательной к линейному приближению']],
   [['2/13','От дифференциала к якобиану'],['2/20','От отрезка к разбиению куба']],
   [['3/6','Как оценить массу бесконечной области?']],
   [['4/10','Как не посчитать пересечение дважды?'],['4/2','Когда предел можно внести под интеграл?']]
  ]
  return routesByPart[i].map(([key,caption],z)=>{
   const a=node(key),b=node(a.unit[11]),tall=i===2
   const style='left:'+(x+(tall?1638:42+z*1064))+'px;top:'+(y+(tall?132:i===3?1176:1328))+'px;--sector:'+colors[i]
   return '<button class="am-cross'+(tall?' am-tall':i===3?' am-wide':'')+'" data-node="'+a.id+'" style="'+style+'"><strong>'+caption+'</strong><span>'+iconFor(a.i,a.group)+' '+a.code+'<i></i><b style="color:'+b.color+'">'+b.code+'</b></span></button>'
  }).join('')
 }
 function template(){
  if(drawing)return drawing
  const zone=names.map((name,i)=>{
   const [x,y]=corners(i)
   return '<div class="am-zone" style="--sector:'+colors[i]+';left:'+x+'px;top:'+y+'px"><strong>0'+(i+1)+'　'+name+'</strong><span>'+titles[i].length+' лекций</span></div>'
  }).join('')
  let trace='',boxes=''
  for(const v of nodes.values()){
   const {id,x,y,z,i,title,color,code,group}=v,b=node(addr(i+1,z+2))
   if(b){
    const vert=b.x===x,dir=b.y>y?1:-1
    const ax=vert?x+B/2:x+B,ay=vert?y+(dir>0?T:0):y+T/2
    trace+='<path d="M'+ax+' '+ay+(vert?' v'+dir*(dy-T-4):' h'+(dx-B-4))+'" stroke="'+color+'" stroke-width="4" marker-end="url(#am-arr)"/>'
   }
   boxes+='<button class="am-node" style="left:'+x+'px;top:'+y+'px;--sector:'+color+'" data-node="'+id+'" aria-label="'+code+' '+esc(title)+'"><b>'+code+'</b>'+iconFor(i,group)+'<strong>'+esc(title)+'</strong><span>'+math(v.unit[6])+'</span><small>↗ '+node(v.unit[11]).code+'</small></button>'
  }
  drawing=zone+names.map((_,i)=>bridges(i)).join('')+'<svg class="am-wires" viewBox="0 0 '+W+' '+H+'" aria-hidden="true"><defs><marker id="am-arr" orient="auto" markerWidth="5" markerHeight="5" refX="4" refY="2.5"><path d="M0 0L5 2.5L0 5" fill="#584e77"/></marker></defs>'+trace+'<g class="am-lines"></g></svg>'+boxes+
   '<div class="am-key">Математический анализ　 /　106 лекций　　 → порядок лекций　　 ↗ номер связанной лекции　　 ✓ самопроверка пройдена</div>'
  return drawing
 }
 function fitMath(){
  if(!poster?.isConnected)return
  measure(poster)
 }
 function measure(root){
  const spans=Array.from(root.querySelectorAll('.am-node>span'))
  const sizes=spans.map(s=>Math.min(1,332/s.firstElementChild.offsetWidth,56/s.firstElementChild.offsetHeight))
  spans.forEach((s,i)=>{if(sizes[i]<1)s.style.fontSize=24*sizes[i]+'px'})
 }
 function highlight(){
  const ids=new Set(path.length?path:[...saved])
  let lines='',bubbles=''
  const drawn=new Set()
  function connect(a,b,text,caption=false){
   if(!node(a)||!node(b)||drawn.has(b+'>'+a))return
   drawn.add(a+'>'+b)
   const A=node(a),Z=node(b),d=Z.x>A.x?1:-1
   const x=A.x+(d>0?B:0),y=A.y+T/2,u=Z.x+(A.x===Z.x?0:d>0?0:B),v=Z.y+T/2
   const cx=x+25*d,ex=A.x===Z.x?cx:u-25*d,h=A.y+(v>y?T+16:-16)
   lines+='<path d="M'+x+' '+y+' H'+cx+' V'+h+' H'+ex+' V'+v+' H'+u+'" fill="none" stroke="#c55319" stroke-width="7" stroke-linejoin="round" marker-end="url(#am-arr)"/>'
   if(caption)bubbles+='<button data-go="scheme" class="am-note" title="'+esc(text)+'" style="left:'+A.x+'px;top:'+(A.y+T-4)+'px">'+esc(text)+'</button>'
  }
  if(path.length)path.slice(1).forEach((b,i)=>connect(path[i],b,''))
  else for(const {a,b,why} of links){
   const pair=saved.has(a)&&saved.has(b)
   if(picked===a||picked===b||pair){
    ids.add(a);ids.add(b)
    connect(a,b,notes[a+'>'+b]||why,pair)
   }
  }
  poster.querySelector('.am-lines').innerHTML=lines
  poster.querySelectorAll('.am-note').forEach(b=>b.remove())
  poster.insertAdjacentHTML('beforeend',bubbles)
  for(const el of poster.querySelectorAll('.am-node')){
   const id=el.dataset.node
   el.classList.toggle('linked',ids.has(id));el.classList.toggle('completed',done.has(id))
   el.classList.toggle('dim',!ids.has(id)&&!!ids.size&&(path.length>0||emphasis))
   el.setAttribute('aria-pressed',id===picked)
  }
  $('am-count').textContent=saved.size
 }
 function minScale(){return Math.min((port.clientWidth-12)/W,(port.clientHeight-12)/H)}
 function clamp(v,lo,hi){return Math.max(lo,Math.min(hi,v))}
 function paint(){
  const c=camera,w=port.clientWidth,h=port.clientHeight
  c.k=clamp(c.k,Math.max(.01,minScale()),1.78)
  c.x=clamp(c.x,0,W);c.y=clamp(c.y,0,H)
  poster.style.transform='translate('+(w/2-c.x*c.k)+'px,'+(h/2-c.y*c.k)+'px) scale('+c.k+')'
  $('am-scale').textContent=Math.round(c.k*200)+'%'
  const loc=$('am-loc')
  Object.assign(loc.style,{left:(c.x-w/2/c.k)/W*100+'%',top:(c.y-h/2/c.k)/H*100+'%',width:(w/c.k/W*100)+'%',height:(h/c.k/H*100)+'%'})
 }
 function zoom(r,x=0,y=0){
  const k=camera.k,t=clamp(k*r,minScale(),1.78)
  camera.x+=x*(1/k-1/t);camera.y+=y*(1/k-1/t);camera.k=t;paint()
 }
 function frame(ids){
  const a=ids.map(node).filter(Boolean)
  if(!a.length){camera={x:W/2,y:H/2,k:minScale()};paint();return}
  const l=Math.min(...a.map(v=>v.x)),r=Math.max(...a.map(v=>v.x+B)),t=Math.min(...a.map(v=>v.y)),b=Math.max(...a.map(v=>v.y+T))
  const w=port.clientWidth,h=port.clientHeight,margin=ids.length===1?0:Math.min(90,h*.22)
  const k=Math.min(.82,(w-34)/(r-l+46),(h-24-margin)/(b-t+102))
  camera={x:(l+r)/2,y:(t+b)/2+margin/(2*Math.max(k,.05)),k};paint()
 }
 function sheet(mode,n){
  $('am-chart').innerHTML='<div id="am-port" tabindex="0" aria-label="Лист А0. Перемещайте лист стрелками, меняйте масштаб плюсом и минусом."><div id="am-poster">'+template()+'</div></div>'+
    '<div class="am-zoom"><button data-zoom=".8" aria-label="Уменьшить">−</button><button id="am-scale" title="Весь лист" data-fit></button><button data-zoom="1.25" aria-label="Увеличить">+</button><button data-fit aria-label="Весь лист">⤢</button></div>'+
    '<button id="am-mini" aria-label="Навигация по мини-карте"><i>1</i><i>2</i><i>3</i><i>4</i><b id="am-loc"></b></button>'
  poster=$('am-poster');port=$('am-port')
  if(picked)inspect(picked)
  if(build)schema()
  if(path.length)side('<small>Маршрут</small><h3>'+routes[routeNo].name+'</h3>'+path.map(id=>term(id)).join('')+'<button class="am-text" data-go="routes/'+(routeNo+1)+'">← К задаче</button>')
  highlight()
  if(mode==='part'&&names[n-1]){
   const [x,y]=corners(n-1)
   camera={x:x+1080,y:y+752,k:Math.min((port.clientWidth-16)/2160,(port.clientHeight-16)/1504)}
   paint()
  }else frame(picked?[picked]:path.length?path:build?[...saved]:[])
  fitMath();document.fonts.ready.then(fitMath)
  const ro=new ResizeObserver(()=>{if(port.clientWidth&&port.clientHeight)paint()});ro.observe(port)
  dispose=()=>ro.disconnect()
  $('am-mini').onclick=e=>{
   const r=e.currentTarget.getBoundingClientRect()
   camera.x=(e.clientX-r.left)*W/r.width;camera.y=(e.clientY-r.top)*H/r.height;camera.k=Math.max(.45,camera.k);paint()
  }
  const pos=e=>{const r=port.getBoundingClientRect();return [e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2]}
  port.onwheel=e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-120,120)*.0025),...pos(e))}
  port.onkeydown=e=>{
   if(e.key==='+'||e.key==='=')zoom(1.25)
   else if(e.key==='-')zoom(.8)
   else if(e.key==='0')frame([])
   else if(e.key.startsWith('Arrow')){
    camera.x+=100*((e.key==='ArrowRight')-(e.key==='ArrowLeft'))/camera.k
    camera.y+=100*((e.key==='ArrowDown')-(e.key==='ArrowUp'))/camera.k;paint()
   }else return
   e.preventDefault()
  }
  port.onfocusin=e=>{if(e.target.matches('.am-node:focus-visible'))frame([e.target.dataset.node])}
  const ptr=new Map()
  let start=null,drag=false
  function gesture(){
   const [a,b]=ptr.values()
   return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])]:[...a,0]
  }
  port.onpointerdown=e=>{
   if(e.button)return
   if(!ptr.size)drag=false
   ptr.set(e.pointerId,pos(e));start=gesture()
  }
  port.onpointermove=e=>{
   if(!ptr.has(e.pointerId))return
   ptr.set(e.pointerId,pos(e));const now=gesture()
   if(!drag&&ptr.size===1&&Math.hypot(start[0]-now[0],start[1]-now[1])<5)return
   drag=true;port.setPointerCapture(e.pointerId)
   camera.x-=(now[0]-start[0])/camera.k;camera.y-=(now[1]-start[1])/camera.k
   if(start[2]&&now[2])zoom(now[2]/start[2],now[0],now[1]);else paint()
   start=now
  }
  port.onpointercancel=port.onpointerup=e=>{ptr.delete(e.pointerId);start=ptr.size?gesture():null}
  port.addEventListener('click',e=>{if(drag&&e.detail){e.stopPropagation();e.preventDefault()}drag=false},true)
 }
 function printMap(){
  const root=document.createElement('div')
  root.id='analysis-print'
  const page=document.createElement('style')
  page.textContent='@page{size:1189mm 841mm;margin:0}@media print{html,html body.atlas{margin:0!important;padding:0!important;width:1189mm!important;height:841mm!important;overflow:hidden!important;display:block!important}body>*:not(#analysis-print){display:none!important}#analysis-print{position:absolute!important;inset:0!important;display:block!important;width:1189mm;height:840mm;overflow:hidden;print-color-adjust:exact}#analysis-print #am-poster{position:relative!important;transform:scale(.999)!important;display:block!important}}'
  const source=poster?.isConnected?poster.cloneNode(true):document.createElement('div')
  if(!source.id){source.id='am-poster';source.innerHTML=template()}
  root.append(page,source);document.body.append(root)
  measure(source)
  window.addEventListener('afterprint',()=>root.remove(),{once:true})
  window.print()
 }
 map.addEventListener('input',e=>{
  const key=e.target.dataset.caption;if(!key)return
  notes[key]=e.target.value;store('notes',notes);highlight()
 })
 map.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return
  const d=b.dataset
  if(d.go)return goto(d.go)
  if(d.partZone!=null)return goto('part/'+(+d.partZone+1))
  if(d.group){
   active=d.group;overview()
   if(innerWidth<860)$('am-side').scrollIntoView({block:'start'})
   return
  }
  if(d.node){
   if(picked===d.node&&view==='sheet')frame([picked]);else goto('node/'+d.node)
   return
  }
  if(d.dismiss!=null){picked=null;build=false;path=[];emphasis=false;side('');highlight();paint();api.lastPage='full/sheet';history.replaceState(null,'','#full/sheet');return}
  if(d.zoom)return zoom(+d.zoom)
  if(d.fit!=null)return frame([])
  if(d.print!=null)return printMap()
  if(d.focus!=null)return frame([...saved])
  if(d.solo!=null){emphasis=!emphasis;schema();highlight();return}
  if(d.clear!=null){saved.clear();emphasis=false}
  else if(d.save){if(!saved.delete(d.save))saved.add(d.save)}
  else if(d.pair){saved.add(d.pair);saved.add(node(d.pair).unit[11])}
  else return
  store('schema',[...saved])
  if(d.pair&&!build)return goto('scheme')
  highlight()
  if(build){schema();if(d.pair)frame([...saved])}
  else if(picked)inspect(picked)
 })
 return api
}
