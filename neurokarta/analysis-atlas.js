// One mathematical network, three ways of reading it: sheet, tasks and topic index.
window.AnalysisAtlas=({names,titles,groups,themes,inline,escapeHTML:esc,icon,openList,last})=>{
 const $=id=>document.getElementById(id),map=document.createElement('section')
 map.id='analysis-atlas'
 map.setAttribute('aria-label','Карта всех лекций')
 $('lesson').append(map)
 const colors=['#204ad6','#644497','#a84a17','#196666']
 const routes=AnalysisRoutes,nodes=new Map()
 const {W,H,B,T,places,edges:links,neighbours,other,pair,reading,find,sketch}=AnalysisNetwork(AnalysisUnits,routes)
 let chains=[],part=-1
 const pad=x=>String(x).padStart(2,'0')
 const attr=(v)=>' aria-pressed="'+Boolean(v)+'"'
 const math=s=>katex.renderToString(s,{strict:'ignore',throwOnError:true})
 const load=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('an-'+key))??fallback}catch{return fallback}}
 const store=(key,value)=>{try{localStorage.setItem('an-'+key,JSON.stringify(value))}catch{}}
 const done=new Set(load('done',[])),saved=new Set(load('schema',[])),notes=load('notes',{})
 const proposals=new Set(load('proposals',[]))
 const addr=(n,j)=>n+'/'+j
 titles.forEach((part,i)=>part.forEach((title,z)=>{
  const group=groups[i].findLastIndex(g=>g[0]<=z+1),id=addr(i+1,z+1)
  nodes.set(id,{id,i,z,title,unit:AnalysisUnits[i+1][z],...places.get(id),group,code:(i+1)+'.'+pad(z+1),color:colors[i]})
 }))
 for(const id of saved)if(!nodes.has(id))saved.delete(id)
 const node=id=>nodes.get(id),title=id=>node(id).title,formula=id=>node(id).unit[6]
 const term=(id,extra='')=>'<button class="am-term '+extra+'" data-node="'+id+'"><b>'+node(id).code+'</b> '+esc(title(id))+'</button>'
 const iconFor=(i,g)=>'<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 42 34"><path d="'+themes[i][g][1]+'"/></svg>'
 let routeNo=0,view='plan',picked=null,path=[],build=false,emphasis=false
 let active=nodes.has(last().slice(5))?last().slice(5):'1/1'
 let camera={x:W/2,y:H/2,k:.25},poster,port,dispose=()=>{},drawing=''
 const api={show,lastPage:'',complete(id){done.add(id);store('done',[...done])}}
 const goto=s=>{if(location.hash==='#full/'+s)show('full/'+s);else location.hash='full/'+s}
 const nav=(dest,label,pressed)=>'<button data-go="'+dest+'"'+attr(pressed)+'>'+label+'</button>'
 const partJump=i=>'<button data-part-zone="'+i+'"'+attr(part===i)+' style="--sector:'+colors[i]+'"><i></i>'+['Предел','Пространства','Ряды','Мера и формы'][i]+'</button>'
 function show(s){
  dispose()
  const [,mode,n,j]=s.split('/')
  selection=[];customLines=[];chains=[];part=mode==='part'&&names[n-1]?n-1:-1;emphasis=false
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
  map.innerHTML='<div class="am-nav"><div class="map-switch">'+nav('routes/'+(routeNo+1),'Маршруты',guided)+nav('sheet','Вся карта',!guided)+'</div><nav aria-label="'+(guided?'Задачи на карте':'Части курса')+'">'+(guided?routes.map((r,i)=>nav('routes/'+(i+1),r.name,i===routeNo)).join(''):names.map((_,i)=>partJump(i)).join(''))+'</nav></div>'+
    (guided?'<div id="am-routes"></div>':'<div class="am-tools"><div class="map-switch">'+nav('sheet','Лист А0',view==='sheet')+nav('plan','Общий план',view==='plan')+'</div>'+(view==='sheet'?'<button data-all-lines title="Показать все 355 связей одновременно"><i></i>Все линии</button>':'')+'<button data-go="between"'+attr(mode==='between')+'>Найти путь</button><button data-go="scheme"'+attr(build)+'>'+icon('map')+'Связи <b id="am-count">'+saved.size+'</b></button><button data-print>'+icon('doc')+'Печать</button></div><div class="am-body"><div id="am-chart"></div><aside id="am-side" hidden></aside></div>')
  if(guided){
   const curr=map.querySelector('.am-nav nav [aria-pressed=true]')
   curr.parentNode.scrollLeft=curr.offsetLeft-curr.parentNode.offsetLeft-(curr.parentNode.clientWidth-curr.clientWidth)/2
   AnalysisRoutePanel($('am-routes'),routeNo,{title,formula,inline,showPath(ids){path=ids;store('path',ids);goto('path')}})
  }else if(view==='plan')overview()
  else sheet(mode,s.split('/').slice(2))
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
 function leg(a,b,task=0){
  const e=pair(a,b)
  if(!e)return ''
  const w=e.ways.find(t=>task&&t.task===task&&t.a===a)||reading(e,a)
  return '<button class="am-step" data-go="link/'+a+'/'+b+'">'+(w.a===a?'→ ':'← ')+esc(notes[w.a+'>'+w.b]||w.label)+'</button>'
 }
 function choices(id,items){
  return items.map(e=>{
   const b=other(e,id)
   return '<div class="am-neighbor" style="--sector:'+node(b).color+'">'+leg(id,b)+term(b)+'</div>'
  }).join('')
 }
 function inspect(id){
  const {unit:u,code,i,z}=node(id),group=neighbours.get(id)
  const course=routes.map((r,k)=>[r,k]).filter(([r])=>[r.top,...r.lanes.flat(),r.end].includes(id))
  side('<small>Лекция '+code+(done.has(id)?' · Проверена ✓':'')+'</small><h3>'+title(id)+'</h3><div class="am-eq">'+math(u[6])+'</div><p>'+inline(u[0])+'</p>'+
   '<div class="am-acts"><a class="am-primary" href="#work/'+id+'">Открыть разбор ↗</a><button data-save="'+id+'">'+(saved.has(id)?'Убрать из схемы':'В схему')+'</button></div>'+
   '<button class="am-text" data-go="between/'+id+'">Найти путь отсюда →</button>'+
   '<h4>Как связаны эти темы?</h4>'+leg(id,u[11])+term(u[11])+'<p>'+inline(u[12])+'</p><button class="am-text" data-pair="'+id+'">Добавить обе лекции в схему</button>'+
   [true,false].map(flag=>{
    const items=group.filter(e=>e.cross===flag&&other(e,id)!==u[11])
    return items.length?'<h4>'+(flag?'В других частях курса':'В этой части')+'</h4>'+choices(id,items):''
   }).join('')+
   (course.length?'<h4>Маршруты с этой лекцией</h4>'+course.map(([r,k])=>'<button class="am-text" data-go="routes/'+(k+1)+'">'+r.name+' →</button>').join(''):'')+
   '<h4>Рядом по программе</h4>'+[z,z+2].filter(j=>titles[i][j-1]).map(j=>term(addr(i+1,j))).join(''))
 }
 function connection(a,b){
  const e=pair(a,b)
  side('<small>'+(e.cross?'Связь между частями':'Связь тем')+'</small><h3>'+node(a).short+' и '+node(b).short+'</h3>'+
   e.ways.map(w=>'<div class="am-way">'+term(w.a)+'<b>↓ '+esc(w.label)+'</b>'+term(w.b)+'<p>'+inline(w.why)+'</p>'+
    (w.task?'<button data-go="routes/'+w.task+'" class="am-text">Открыть задачу →</button>':'')+'</div>').join('')+
   '<button class="am-primary" data-keep>Добавить в схему</button><button class="am-text" data-go="between/'+a+'/'+b+'/'+a+'">Найти обходной путь →</button>')
 }
 const trails=[
  {name:'Почему здесь якобиан?',text:'С одной стороны, замените гладкое отображение вблизи точки его линейной частью. С другой — разбейте область на малые ячейки. Где встретятся эти два действия?',chains:[['1/21','2/12','2/13','4/6'],['2/20','4/1','4/6']],answer:'Линейное отображение превращает единичный куб в параллелепипед объёма |det DF|. Этот множитель и нужен в интеграле при замене координат.'},
  {name:'Куда исчезла единица?',text:'На [0, 1] возьмите функцию высоты n на интервале (0, 1/n) и ноль вне него. В каждой точке предел равен нулю. Можно ли перенести предел под интеграл?',chains:[['1/7','3/10','4/2'],['2/21','3/10','4/2','4/15']],answer:'Площадь каждого прямоугольника равна 1, а интеграл предела равен 0. Сходимость неравномерна. Общей интегрируемой мажоранты тоже нет. Проверьте, где нужна оценка ошибки сразу по всем точкам.'}
 ]
 const examples=()=>trails.map((t,i)=>'<button class="am-text" data-go="case/'+(i+1)+'">'+t.name+' ↗</button>').join('')
 function steps(ids,task=0,avoid=false){
  return ids.map((id,j)=>(j?leg(ids[j-1],id,task):'')+term(id)+
   (avoid&&j&&j<ids.length-1?'<button class="am-omit" data-go="between/'+ids[0]+'/'+ids.at(-1)+'/'+id+'">Обойти '+node(id).code+'</button>':'')).join('')
 }
 function study(t){
  side('<small>Прочитайте карту</small><h3>'+t.name+'</h3><p>'+t.text+'</p>'+t.chains.map((ids,i)=>'<h4>Путь '+(i+1)+'</h4>'+steps(ids)).join('')+
   '<details class="am-reveal"><summary>Проверить рассуждение</summary><p>'+t.answer+'</p></details><button data-keep class="am-primary">Добавить в схему</button>')
 }
 const select=(key,label,id)=>'<label class="am-choice">'+label+'<select id="am-'+key+'">'+names.map((name,i)=>'<optgroup label="'+(i+1)+'. '+esc(name)+'">'+titles[i].map((t,j)=>{
  const k=addr(i+1,j+1)
  return '<option value="'+k+'"'+(id===k?' selected':'')+'>'+node(k).code+' '+esc(t)+'</option>'
 }).join('')+'</optgroup>').join('')+'</select></label>'
 function between(a,b,avoid){
  const alt=avoid===a
  const chain=b&&a!==b?(alt?find(a,b,null,true):find(a,b,avoid)):[]
  chains=chain.length?[chain]:[]
  const msg=avoid?(alt?'Без прямого перехода':'В обход лекции '+node(avoid).code)+' · <button class="am-text" data-go="between/'+a+'/'+b+'">Сбросить</button>':''
  side('<small>Связи по всему курсу</small><h3>Найти путь</h3>'+select('from','Откуда',a)+select('to','Куда',b||((a==='4/23')?'1/1':'4/23'))+
   '<div class="am-acts"><button class="am-primary" data-search>Найти путь</button><button data-swap>Поменять местами</button></div>'+
   (b?'<p>'+msg+'</p>'+(chain.length?'<h4>Кратчайший путь</h4><p>Стрелка показывает, в какую сторону читается пояснение. Нажмите на неё, чтобы увидеть обоснование.</p>'+steps(chain,0,true)+
     (chain.length===2?'<button class="am-text" data-go="between/'+a+'/'+b+'/'+a+'">Найти обходной путь →</button>':'')+
     '<button class="am-primary" data-keep>Добавить в схему</button>':'<p>'+(a===b?'Выберите две разные лекции.':'Без этого перехода путь не найден.')+'</p>'):'<p>Выберите две лекции из любых частей курса. Связи можно проходить в обоих направлениях.</p>')+
   '<details class="am-reveal"><summary>Связать напрямую</summary><p>Сформулируйте переход между выбранными лекциями. Он останется в вашей схеме.</p><label class="am-caption"><span>Подпись стрелки</span><textarea id="am-proposal" maxlength="400" required rows="3"></textarea></label><button class="am-primary" data-connect>Добавить связь</button></details>'+
   '<h4>Прочитайте карту</h4>'+examples())
 }
 function partPanel(i){
  const list=links.filter(e=>e.cross&&[e.a,e.b].some(id=>node(id).i===i))
  side('<small>Часть '+(i+1)+'</small><h3>'+names[i]+'</h3><p>Выделены переходы в другие части курса. Нажмите на линию или выберите пару.</p>'+
   names.map((name,j)=>j===i?'':'<h4>'+name+'</h4>'+list.filter(e=>[e.a,e.b].some(id=>node(id).i===j)).map(e=>{
    const w=e.ways[0]
    return '<button class="am-step" data-go="link/'+e.a+'/'+e.b+'">'+node(w.a).code+' → '+node(w.b).code+' · '+esc(w.label)+'</button>'
   }).join('')).join(''))
 }
 function customPairs(){
  return [...proposals].map(key=>key.split('>')).filter(([a,b])=>a!==b&&saved.has(a)&&saved.has(b)&&!pair(a,b))
 }
 function schema(){
  const pairs=links.filter(l=>saved.has(l.a)&&saved.has(l.b)).flatMap(e=>e.ways.filter((w,i,a)=>a.findIndex(v=>v.a===w.a)===i))
  side('<small>Схема связей</small><h3>Выбрано лекций · '+saved.size+'</h3>'+
  '<button class="am-text" data-go="between">Связать любые две лекции →</button>'+
  (!saved.size?'<p>Нажмите на лекцию на листе и добавьте её с соседней темой. Или начните с готовой пары.</p><button class="am-primary" data-pair="'+active+'">Связать с темой «'+title(active)+'»</button>':
  '<div class="am-acts"><button class="am-primary" data-focus>Показать вместе</button><button class="am-delete" data-clear>удалить все</button></div>'+
  [...saved].map(id=>'<div class="am-row">'+term(id)+'<button data-save="'+id+'" aria-label="Убрать '+esc(title(id))+'">×</button></div>').join('')+
  customPairs().map(([a,b])=>caption(a,b,'Сформулируйте связь')+'<button class="am-omit" data-remove="'+a+'>'+b+'">Убрать стрелку</button>').join('')+
  (pairs.length?'<h4>Подписи на карте</h4>'+pairs.map(l=>caption(l.a,l.b,l.why)).join(''):customPairs().length?'':'<p>Добавьте связанную лекцию, чтобы подписать переход.</p>')+
  '<button class="am-text" data-solo>'+ (emphasis?'Показать все лекции':'Выделить схему')+'</button>'))
 }
 // Use the available pixel width for line breaks. Text is never stretched.
 const pen=document.createElement('canvas').getContext('2d')
 const smallNames=[
  'Множества|Графики|Простые числа|Биекции|Счётность|Прямая|Предел чисел|Арифметика пределов|Частичные пределы|Условие Коши|Топология|Точки множества|Теорема Бэра|Предел в точке|Два предела|Непрерывность|Разрывы|На компакте|Обратная функция|Общий допуск|Производная|Композиция|Таблица производных|Среднее|Малые величины|Тейлор|Экстремумы|Выпуклость',
  'Первообразная|Подстановка|Координаты|Полнота|Нормы|Норма sup|Открытость|Компактность|Предел в ℝⁿ|Отображения|Связность|Линейная часть|Дифференциал|Частные производные|Обратимость|Неявная функция|Зависимость|Высшие производные|Экстремум в ℝⁿ|Разбиение|Риман|Суммы Римана|Критерий Дарбу|Свойства интеграла|Лемма Морса',
  'Сумма ряда|Сравнение|Эйлер|Чередование|Операции с рядами|Интеграл до ∞|Бета и гамма|Пуассон|Локализация|Равномерная сходимость|Семейства|Арцела и Асколи|Арцела|Дини|Радиус ряда|Степенной ряд|Чезаро|Производящие функции|Игра Пенни|Кратные суммы|Хвост интеграла|Параметр|Оценка хвоста|Дробный интеграл|Свёртка|Свёртка на круге|Пифагор|Ряд Фурье|Метод Фурье|Образ Фурье',
  'Ячейки в ℝⁿ|Предел под интегралом|Повторный интеграл|Интеграл по области|Области|Якобиан|Брауэр|Барабан|Область до ∞|Мера|Мера Лебега|Хаусдорф|Размерность|Интеграл Лебега|Мажоранта|Площадь|Формула площади|Мера нуль|Сард|Коплощадь|Работа поля|Грин|Стокс'
 ].map(row=>row.split('|'))
 function splitTitle(name,max){
  const width=s=>pen.measureText(s).width
  if(width(name)<=max)return [name]
  let best=null,diff=Infinity
  const words=name.split(' ')
  for(let i=1;i<words.length;i++){
   const a=words.slice(0,i).join(' '),b=words.slice(i).join(' ')
   const score=Math.max(width(a),width(b))
   if(score<=max&&score<diff){best=[a,b];diff=score}
  }
  return best
 }
 function typeset(box,v,cw,size){
  const el=box.querySelector('em'),max=cw-10
  let rows
  for(;size>=11;size-=.5){
   pen.font='bold '+size+'px Arial'
   rows=splitTitle(v.short,max)||splitTitle(smallNames[v.i][v.z],max)
   if(rows)break
  }
  if(!rows){
   const narrow={
    '1/16':['Непрерыв-','ность'],'2/1':['Перво-','образная'],'2/8':['Компакт-','ность'],
    '2/13':['Дифферен-','циал'],'3/18':['Производя-','щие функции']
   }
   rows=narrow[v.id]||smallNames[v.i][v.z].split(' ')
   size=11
  }
  el.style.fontSize=size+'px'
  el.innerHTML=rows.map(esc).join('<br>')
 }
 const wireColor=e=>node(e.a).color
 const sorted=[...links].sort((a,b)=>b.distance-a.distance)
 let allLines=false,layout=null,selection=[],customLines=[]
 // Project the lanes between the new button edges. Only the spaces between
 // topics follow the aspect ratio of the window, not the labels and formulas.
 function axis(q,start,pitch,half,scale,card){
  const center=start+pitch*Math.round((q-start)/pitch)
  const delta=q-center,d=Math.abs(delta)
  const shift=d<=half?d*card/(2*half):card/2+(d-half)*(pitch*scale-card)/(pitch-2*half)
  return Math.round((center*scale+Math.sign(delta)*shift)*10)/10
 }
 function project(e){
  const {sx,sy,cw,ch}=layout
  const points=e.points.map(([x,y])=>[axis(x,240,400,B/2,sx,cw),axis(y,205,296,T/2,sy,ch)])
  let d='M'+points[0]
  const toward=(p,q)=>p.map((v,i)=>v+Math.sign(q[i]-v)*Math.min(7,Math.abs(v-q[i])/2))
  for(let i=1;i<points.length-1;i++){
   const p=points[i]
   d+='L'+toward(p,points[i-1])+'Q'+p+' '+toward(p,points[i+1])
  }
  const mid=points.length===5?2:points.length===4?1:0
  return {d:d+'L'+points.at(-1),x:(points[mid][0]+points[mid+1][0])/2,y:(points[mid][1]+points[mid+1][1])/2}
 }
 function marker(id,fill,size){
  return '<marker id="'+id+'" orient="auto-start-reverse" markerUnits="userSpaceOnUse" markerWidth="'+size+'" markerHeight="'+size+'" viewBox="0 0 16 16" refX="15" refY="8"><path d="M1 1L16 8L1 15Z" fill="'+fill+'"/></marker>'
 }
 function trace(e,focus=false,print=false){
  const key=(print?'paper':'live')+(focus?'-f':'-'+node(e.a).i)
  const route=focus&&path.length&&e.ways.find(t=>t.task===routeNo+1)
  const reverse=route&&route.a!==e.a,both=e.both&&!route
  const d=print?e.d:project(e).d
  return (focus?'<path class="am-halo" d="'+d+'"/>':'')+
   '<path d="'+d+'"'+(!reverse?' marker-end="url(#'+key+')"':'')+(both||reverse?' marker-start="url(#'+key+')"':'')+'/>'
 }
 function label(e,custom=false,print=false){
  const w=custom&&path.length&&e.ways.find(t=>t.task===routeNo+1)||e.ways[0]
  const text=custom&&build?e.ways.map(r=>notes[r.a+'>'+r.b]).find(Boolean)||w.label:w.label
  const p=print?e:project(e)
  return '<button tabindex="-1" data-edge="'+e.idx+'" class="am-note'+(custom?' am-edit':'')+'" style="left:'+p.x+'px;top:'+p.y+'px;--sector:'+wireColor(e)+'">'+esc(text)+'</button>'
 }
 function draw(root,print=false){
  const key=print?'paper':'live',size=print?15:layout.cw<80?4:layout.cw<110?6:8
  const defs=colors.map((c,i)=>marker(key+'-'+i,c,size)).join('')+marker(key+'-f','#a2410d',size+2)
  let paths='',tags=''
  const chosen=part<0||allLines||print?selection:selection.filter(i=>links[i].overview)
  const pickedEdges=new Set(chosen)
  for(const e of sorted){
   const active=pickedEdges.has(e.idx)
   if(!print&&!e.overview&&!active&&!allLines)continue
   const d=print?e.d:project(e).d
   paths+='<g class="am-track '+(e.overview?'near':e.cross?'across':'far')+(active?' selected':'')+'" data-edge="'+e.idx+'" style="--sector:'+wireColor(e)+'">'+trace(e,false,print)+'<path class="am-hit" d="'+d+'"/></g>'
   if(e.adjacent&&(print||layout.showLabels)&&!selection.length)tags+=label(e,false,print)
  }
  const selected=chosen.map(i=>trace(links[i],true,print)).join('')+customLines.map(e=>trace(e,true,print)).join('')
  root.querySelector('.am-wires').innerHTML='<defs>'+defs+'</defs>'+paths+'<g class="am-lines">'+selected+'</g><g class="am-hover"></g>'
  if(part<0&&(print||layout.showLabels))tags+=selection.map(i=>label(links[i],true,print)).join('')
  for(const e of customLines){
   const p=print?e:project(e)
   tags+='<button class="am-note am-edit" data-caption-jump="'+e.a+'>'+e.b+'" style="left:'+p.x+'px;top:'+p.y+'px">'+esc(notes[e.a+'>'+e.b]||'Подписать')+'</button>'
  }
  root.querySelector('.am-labels').innerHTML=tags
 }
 function template(){
  if(drawing)return drawing
  let boxes=''
  for(const v of nodes.values()){
   const {id,x,y,i,title,color,code,group,hub}=v
   boxes+='<button class="am-node'+(hub?' hub':'')+'" style="left:'+x+'px;top:'+y+'px;--sector:'+color+'" data-node="'+id+'" aria-label="'+code+' '+esc(title)+'"><em></em><b>'+code+'</b>'+iconFor(i,group)+'<strong>'+esc(title)+'</strong><span>'+math(v.unit[6])+'</span></button>'
  }
  drawing='<div class="am-head"><b>Математический анализ</b>'+names.map((name,i)=>'<span style="color:'+colors[i]+'">'+(i+1)+'　'+esc(name)+'</span>').join('')+'</div>'+
   '<svg class="am-wires" aria-hidden="true"></svg><div class="am-labels"></div>'+boxes+
   '<div class="am-cases">'+examples()+'</div><div class="am-key">106 лекций　 /　'+links.length+' связей　　　→ прочитайте действие вдоль стрелки　　　↔ связь читается в обе стороны　　　■ узловая тема　　　✓ самопроверка пройдена</div>'
  return drawing
 }
 function measure(root){
  const spans=[...root.querySelectorAll('.am-node>span')]
  const sizes=spans.map(s=>Math.min(1,236/s.firstElementChild.offsetWidth,48/s.firstElementChild.offsetHeight))
  spans.forEach((s,i)=>s.style.setProperty('--eq',sizes[i]))
 }
 function highlight(){
  const ids=new Set(),chosen=new Set(),n=part
  function mark(e){if(!e)return;ids.add(e.a);ids.add(e.b);chosen.add(e.idx)}
  if(picked){
   ids.add(picked)
   for(const e of neighbours.get(picked))mark(e)
  }else if(chains.length){
   for(const chain of chains)chain.slice(1).forEach((b,j)=>mark(pair(chain[j],b)))
  }else if(n>=0){
   for(const e of links)if(e.cross&&(node(e.a).i===n||node(e.b).i===n))mark(e)
   for(const v of nodes.values())if(v.i===n)ids.add(v.id)
  }else if(build){
   for(const id of saved)ids.add(id)
   for(const e of links)if(saved.has(e.a)&&saved.has(e.b))mark(e)
  }
  customLines=build?customPairs().map(([a,b])=>sketch(a,b)):[]
  selection=[...chosen]
  poster.classList.toggle('am-focused',!!(selection.length||customLines.length))
  if(layout)draw(poster)
  for(const el of poster.querySelectorAll('.am-node')){
   const id=el.dataset.node,on=ids.has(id)
   el.classList.toggle('linked',on&&(n<0||node(id).i===n));el.classList.toggle('completed',done.has(id))
   el.classList.toggle('dim',!on&&!!ids.size&&(!build||emphasis))
   el.setAttribute('aria-pressed',id===picked)
  }
  $('am-count').textContent=saved.size
  return [...ids]
 }
 function hint(target){
  const id=target?.dataset.node,idx=target?.dataset.edge,e=links[idx]
  const near=id?neighbours.get(id):e?[e]:[]
  const ids=new Set(near.flatMap(l=>[l.a,l.b]))
  const t=$('am-hint')
  t.textContent=id?node(id).code+'　'+title(id):e?node(e.a).code+' '+node(e.a).short+' → '+e.ways[0].label.toLowerCase()+' → '+node(e.b).code+' '+node(e.b).short:''
  t.hidden=!near.length
  const peek=!!near.length&&(!poster.classList.contains('am-focused')||part>=0)
  poster.classList.toggle('am-peek',peek)
  for(const el of poster.querySelectorAll('.am-node'))el.classList.toggle('am-lit',peek&&ids.has(el.dataset.node))
  poster.querySelector('.am-hover').innerHTML=peek||e?near.map(l=>trace(l,true)).join(''):''
 }
 function clamp(v,lo,hi){return Math.max(lo,Math.min(hi,v))}
 function dimensions(){
  const w=Math.max(port.clientWidth-8,1),h=Math.max(port.clientHeight-8,1)
  return {sx:Math.min(w,h*2.8)/W,sy:Math.min(h,w/1.78)/H}
 }
 function readingScale(){
  const {sx,sy}=dimensions()
  const width=port.clientWidth<640?1580:1260
  return Math.max(1,Math.min(10,width/(sx*W)),Math.min(10,525/(sy*H)))
 }
 function rebuild(sx,sy){
  const dx=400*sx,dy=296*sy
  const detail=dx>=406&&dy>=206
  const cw=detail?264:Math.round(Math.min(240,dx-clamp(dx*.4-29,Math.min(18,dx*.22),dx*.22)))
  const ch=detail?122:Math.round(Math.min(104,dy*.695))
  const codes=cw<92||ch<31
  const size=clamp(Math.floor(Math.min((ch-5)/2.22,11+(cw-72)/13)),12,18)
  layout={sx,sy,cw,ch,detail,showLabels:dx-cw>=139&&dy-ch>64}
  const style=poster.style
  style.width=W*sx+'px';style.height=H*sy+'px'
  style.setProperty('--cw',cw+'px');style.setProperty('--ch',ch+'px')
  style.setProperty('--code-size',clamp(Math.round(cw/3.5),7,13)+'px')
  style.setProperty('--case-size',clamp(Math.floor(dx*.087),11,19)+'px')
  poster.classList.toggle('am-compact',!detail)
  poster.classList.toggle('am-codes',codes)
  poster.classList.toggle('am-with-code',!detail&&!codes&&ch>=76&&cw>=172)
  poster.querySelector('.am-cases').hidden=dx<96
  for(const box of poster.querySelectorAll('.am-node')){
   const v=node(box.dataset.node)
   box.style.left=Math.round((v.x+B/2)*sx-cw/2)+'px'
   box.style.top=Math.round((v.y+T/2)*sy-ch/2)+'px'
   if(!detail&&!codes)typeset(box,v,cw,size)
  }
  draw(poster)
  if(detail)measure(poster)
 }
 function paint(){
  const c=camera,w=port.clientWidth,h=port.clientHeight
  if(!w||!h)return
  const base=dimensions()
  c.k=clamp(c.k,1,readingScale()*5)
  const sx=c.k*base.sx,sy=c.k*base.sy,full=c.k<=1.0001
  const bound=(v,l,m)=>l>=m?m/2:clamp(v,l/2,m-l/2)
  c.x=bound(c.x,w/sx,W);c.y=bound(c.y,h/sy,H)
  if(!layout||layout.sx!==sx||layout.sy!==sy)rebuild(sx,sy)
  poster.style.transform='translate('+Math.round(w/2-c.x*sx)+'px,'+Math.round(h/2-c.y*sy)+'px)'
  $('am-scale').textContent=Math.round(c.k*100)+'%'
  $('am-mini').hidden=full||h<300
  const help=map.querySelector('.am-help');if(help)help.hidden=!full||h<460
  Object.assign($('am-loc').style,{left:(c.x-w/2/sx)/W*100+'%',top:(c.y-h/2/sy)/H*100+'%',width:(w/sx/W*100)+'%',height:(h/sy/H*100)+'%'})
 }
 function zoom(r,x=0,y=0){
  const k=camera.k,t=clamp(k*r,1,readingScale()*5)
  const base=dimensions()
  camera.x+=x*(1/k-1/t)/base.sx;camera.y+=y*(1/k-1/t)/base.sy;camera.k=t;paint()
 }
 function frame(ids,overview=false){
  const a=ids.map(node).filter(Boolean)
  const {sx,sy}=dimensions()
  if(!a.length){
   camera={x:W/2,y:H/2,k:overview?1:readingScale()};paint();return
  }
  const l=Math.min(...a.map(v=>v.x)),r=Math.max(...a.map(v=>v.x+B)),t=Math.min(...a.map(v=>v.y)),b=Math.max(...a.map(v=>v.y+T))
  const w=port.clientWidth,h=port.clientHeight
  const k=Math.min(1.18/sx,(w-26)/((r-l+130)*sx),(h-26)/((b-t+110)*sy))
  const focus=picked&&k<readingScale()*.87?node(picked):null
  camera={x:focus?focus.x+B/2:(l+r)/2,y:focus?focus.y+T/2:(t+b)/2,k:Math.max(k,readingScale())}
  paint()
 }
 function sheet(mode,args){
  const [n,j,k,l,f,g]=args,a=n+'/'+j,b=k+'/'+l,skip=f+'/'+g
  $('am-chart').innerHTML='<div id="am-port" tabindex="0" aria-label="Лист А0. Перемещайте лист стрелками, меняйте масштаб плюсом и минусом."><div id="am-poster">'+template()+'</div></div>'+
    '<div id="am-hint" hidden></div><div class="am-zoom"><button data-zoom=".8" aria-label="Уменьшить">−</button><button id="am-scale" title="Весь лист" data-fit></button><button data-zoom="1.25" aria-label="Увеличить">+</button><button data-fit aria-label="Весь лист">⤢</button></div>'+
    '<button id="am-mini" aria-label="Навигация по мини-карте">'+[...nodes.values()].map(v=>'<i style="background:'+v.color+';left:'+v.x/W*100+'%;top:'+v.y/H*100+'%"></i>').join('')+'<b id="am-loc"></b></button>'
  layout=null;poster=$('am-poster');port=$('am-port')
  const toggle=map.querySelector('[data-all-lines]')
  toggle.setAttribute('aria-pressed',allLines)
  const controls=map.querySelector('.am-zoom')
  if(picked)inspect(picked)
  else if(build)schema()
  else if(part>=0)partPanel(part)
  else if(mode==='link'&&pair(a,b)){chains=[[a,b]];connection(a,b)}
  else if(mode==='case'&&trails[n-1]){chains=trails[n-1].chains;study(trails[n-1])}
  else if(mode==='between')between(node(a)?a:active,node(b)?b:null,node(skip)?skip:null)
  else if(path.length){
   chains=[path]
   side('<small>Маршрут</small><h3>'+routes[routeNo].name+'</h3>'+steps(path,routeNo+1)+'<button class="am-text" data-go="routes/'+(routeNo+1)+'">← К задаче</button>')
  }
  const ids=highlight()
  if(mode==='sheet')$('am-chart').insertAdjacentHTML('beforeend','<div class="am-help">106 лекций · '+links.length+' связей<span>Выберите тему, чтобы проследить все её связи</span></div>')
  frame(part>=0?[]:ids)
  document.fonts.ready.then(()=>{if(poster?.isConnected&&layout?.detail)measure(poster)})
  let current
  function preview(e){
   if(e.pointerType==='touch'||e.buttons)return
   const el=e.target.closest('[data-node],[data-edge]')
   if(current!==el){current=el;hint(el)}
  }
  port.addEventListener('pointermove',preview)
  port.onpointerleave=()=>{current=null;hint(null)}
  let oldWidth=port.clientWidth,oldHeight=port.clientHeight
  const ro=new ResizeObserver(()=>{
   if(!port.clientWidth||!port.clientHeight)return
   if(innerWidth<=740){
    if(controls.parentNode!==$('am-chart'))$('am-chart').append(controls)
   }else if(!controls.closest('.am-tools'))map.querySelector('.am-tools [data-go="between"]').before(controls)
   if(oldWidth!==port.clientWidth||oldHeight!==port.clientHeight){
    oldWidth=port.clientWidth;oldHeight=port.clientHeight;frame(part>=0?[]:ids)
   }else paint()
  });ro.observe(port)
  dispose=()=>ro.disconnect()
  $('am-mini').onclick=e=>{
   const r=e.currentTarget.getBoundingClientRect()
   camera.x=(e.clientX-r.left)*W/r.width;camera.y=(e.clientY-r.top)*H/r.height;camera.k=Math.max(readingScale(),camera.k);paint()
  }
  const pos=e=>{const r=port.getBoundingClientRect();return [e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2]}
  port.onwheel=e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-120,120)*.0025),...pos(e))}
  port.onkeydown=e=>{
   if(e.key==='+'||e.key==='=')zoom(1.25)
   else if(e.key==='-')zoom(.8)
   else if(e.key==='0')frame([],true)
   else if(e.key.startsWith('Arrow')){
    camera.x+=100*((e.key==='ArrowRight')-(e.key==='ArrowLeft'))/layout.sx
    camera.y+=100*((e.key==='ArrowDown')-(e.key==='ArrowUp'))/layout.sy;paint()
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
   if(current){current=null;hint(null)}
   if(!ptr.size)drag=false
   ptr.set(e.pointerId,pos(e));start=gesture()
  }
  port.onpointermove=e=>{
   if(!ptr.has(e.pointerId))return
   ptr.set(e.pointerId,pos(e));const now=gesture()
   if(!drag&&ptr.size===1&&Math.hypot(start[0]-now[0],start[1]-now[1])<5)return
   drag=true;port.setPointerCapture(e.pointerId)
   camera.x-=(now[0]-start[0])/layout.sx;camera.y-=(now[1]-start[1])/layout.sy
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
  const source=document.createElement('div')
  source.id='am-poster';source.innerHTML=template()
  if(poster?.isConnected){
   source.classList.toggle('am-focused',poster.classList.contains('am-focused'))
   for(const box of source.querySelectorAll('.am-node')){
    const original=poster.querySelector('[data-node="'+box.dataset.node+'"]')
    for(const name of ['completed','dim','linked'])box.classList.toggle(name,original.classList.contains(name))
   }
  }
  draw(source,true)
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
  const edge=e.target.closest('[data-edge]')
  if(edge){
   const {a,b}=links[edge.dataset.edge]
   return goto('link/'+a+'/'+b)
  }
  const b=e.target.closest('button');if(!b)return
  const d=b.dataset
  if(d.go)return goto(d.go)
  if(d.partZone!=null)return goto(part===+d.partZone?'sheet':'part/'+(+d.partZone+1))
  if(d.group){
   active=d.group;overview()
   if(innerWidth<860)$('am-side').scrollIntoView({block:'start'})
   return
  }
  if(d.search!=null||d.swap!=null){
   const a=$('am-from').value,b=$('am-to').value
   return goto('between/'+(d.swap!=null?b+'/'+a:a+'/'+b))
  }
  if(d.captionJump){
   Array.from(map.querySelectorAll('[data-caption]')).find(el=>el.dataset.caption===d.captionJump)?.focus()
   return
  }
  if(d.remove){
   proposals.delete(d.remove);store('proposals',[...proposals]);schema();highlight();return
  }
  if(d.connect!=null){
   const a=$('am-from').value,b=$('am-to').value,box=$('am-proposal')
   box.setCustomValidity(a===b?'Выберите разные лекции':!box.value.trim()?'Опишите связь между темами':'')
   if(!box.reportValidity())return
   const key=a+'>'+b
   notes[key]=box.value.trim();store('notes',notes)
   if(!pair(a,b)){
    proposals.delete(b+'>'+a)
    proposals.add(key);store('proposals',[...proposals])
   }else if(!pair(a,b).ways.some(w=>w.a===a)){
    notes[b+'>'+a]=notes[key];store('notes',notes)
   }
   saved.add(a);saved.add(b);store('schema',[...saved]);return goto('scheme')
  }
  if(d.keep!=null){
   for(const id of chains.flat())saved.add(id)
   store('schema',[...saved]);return goto('scheme')
  }
  if(d.node){
   if(picked===d.node&&view==='sheet')frame([picked]);else goto('node/'+d.node)
   return
  }
  if(d.dismiss!=null){history.replaceState(null,'','#full/sheet');show('full/sheet');return}
  if(d.zoom)return zoom(+d.zoom)
  if(d.fit!=null)return frame([],true)
  if(d.allLines!=null){
   allLines=!allLines;b.setAttribute('aria-pressed',allLines)
   draw(poster);return
  }
  if(d.print!=null)return printMap()
  if(d.focus!=null)return frame([...saved])
  if(d.solo!=null){emphasis=!emphasis;schema();highlight();return}
  if(d.clear!=null){saved.clear();proposals.clear();store('proposals',[]);emphasis=false}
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
