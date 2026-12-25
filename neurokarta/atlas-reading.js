(()=>{
'use strict';
const $=id=>document.getElementById(id),board=$('board'),paper=$('world');
const {nodes,edges}=ATLAS,by=new Map(nodes.map(n=>[n.id,n])),{laws,surface}=AtlasPlan;
const math=x=>katex.renderToString(x,{strict:'ignore',throwOnError:true});
const txt=x=>x.replace(/\$([^$]+)\$/g,(_,s)=>math(s));
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icon=id=>'<svg class="ico" aria-hidden="true"><use href="#'+id+'"/></svg>';
const roles={green:'Формула Грина',stokes:'Формула Стокса',gauss:'Формула Гаусса'};
const byKey=id=>esc(by.get(id).t);
const space=document.createElement('div');
space.id='read-map';board.before(space);
space.innerHTML='<div id="read-tools"><div class="read-scale" role="group" aria-label="Подробность карты">'+
 '<button id="read-plan">Общий план</button><button id="read-sheet">Лист А0</button></div>'+
 '<div class="read-actions"><button id="read-build" aria-label="Схема связей" title="Схема связей">'+icon('map')+'<span class="read-scheme-name">Схема связей</span><span class="read-short-name">Связи</span><span id="read-count">0</span></button>'+
 '<button id="read-experiment" title="Опыт с параболой" aria-label="Опыт с параболой"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3 Q12 37 21 3 M12 7L6 12M12 7l6 5"/><circle cx="12" cy="7" r="2"/></svg>Опыт с параболой</button>'+
 '<button id="read-print" aria-label="Печать новой карты А0" title="Печать новой карты А0">'+icon('doc')+'<span>Печать А0</span></button></div></div>'+
 '<div id="read-layout"><div id="read-overview" aria-label="Схема трёх теорем"></div>'+
 '<aside id="read-aside" hidden aria-label="Чтение карты"><button class="read-x" id="read-close" aria-label="Свернуть пояснение">'+icon('close')+'</button><div id="read-info"></div></aside></div>';
const aside=$('read-aside'),info=$('read-info'),plan=$('read-overview');
aside.before(board);
let level='plan',panel='law',law=0,point=null,diagram=false;
const versions=[false,false,false],saved=new Set();
let writing='';
const supported=()=>!document.body.matches('.studying,.bank-on,.studio')&&!board.hidden;
const cases=['Ориентация края','Сохранение границы','Замкнутость оболочки'];
const readButton=(key,label,style='')=>'<button class="read-small '+style+'" data-read="'+key+'">'+label+'</button>';
const sourceButton=key=>'<button class="read-small" data-materials="'+key+'">Задачи и рисунки</button>';
const saveButton=keys=>{
 const all=keys.every(id=>saved.has(id));
 return '<button class="read-small" data-save="'+keys.join(' ')+'" aria-pressed="'+all+'">'+(all?'Убрать из схемы':'Добавить в схему')+'</button>'
};
function bar(){
 $('read-plan').setAttribute('aria-pressed',level==='plan');
 $('read-sheet').setAttribute('aria-pressed',level==='detail');
 $('read-build').setAttribute('aria-pressed',panel==='build');
 $('read-count').textContent=saved.size;
 $('read-experiment').setAttribute('aria-pressed',panel==='experience');
 space.dataset.level=level;
 space.dataset.panel=panel;
 aside.hidden=!panel;
 plan.hidden=level!=='plan';
 if(supported()&&['#atlas','#atlas/plan','#atlas/sheet'].includes(location.hash)){
  const h=level==='plan'?'#atlas/plan':'#atlas/sheet';
  if(location.hash!==h)history.replaceState(null,'',h)
 }
}
function showPanel(name,html){
 panel=name;bar();
 info.innerHTML=html;aside.scrollTop=0;
}
function drawPlan(){
 plan.innerHTML='<header><h2>Где сходятся два способа вычисления<span class="punctuation">?</span></h2>'+
 '<p>В каждой строке сравните расчёт по границе и по всей области. Нажмите на рисунок или формулу, чтобы проверить связь.</p></header>'+
 '<div class="read-bands">'+laws.map((l,i)=>{
  const selected=law===i,step=+versions[i];
  const cells=l.sides.map(([id,title,f],j)=>'<button class="read-side" data-branch="'+id+'" data-index="'+i+'"><span>'+(j?'Внутри':'На границе')+'</span>'+
   '<strong>'+title+'</strong><span class="read-math">'+math(f)+'</span></button>').join('');
  const split=merge=>'<svg class="read-split'+(merge?' merge':'')+'" viewBox="0 0 60 100" preserveAspectRatio="none" aria-hidden="true">'+
   '<path d="M0 50H19Q27 50 27 42V9Q27 1 35 1H59M19 50Q27 50 27 58V91Q27 99 35 99H59"/></svg>';
  return '<div class="read-band" style="--sector:var(--'+l.color+')" data-current="'+selected+'">'+
   '<button class="read-shape" data-law="'+i+'" aria-pressed="'+selected+'">'+surface(i,step)+'<strong>'+l.shape+' '+math(l.mark)+'</strong></button>'+
   split(false)+'<div class="read-pair">'+cells+'</div>'+split(true)+
   '<button class="read-join" data-law="'+i+'" aria-pressed="'+selected+'"><span>Формула</span><strong>'+['Грина','Стокса','Гаусса'][i]+'</strong></button></div>'
 }).join('')+'</div>'+
 '<footer><span>Каждая стрелка обозначает действие. Выберите узел, чтобы увидеть его соседей на листе.</span>'+
 '<button class="read-small" data-read="fieldIntegral">Интеграл от поля</button></footer>'
}
function detail(keep=false){
 const change=level!=='detail'||(!keep&&panel);
 if(!change)return;
 $('read-layout').scrollTop=0;
 level='detail';
 if(!keep){panel='';point=null;diagram=false;highlight()}
 bar();
 if(board.clientWidth)CourseAtlas.resize()
}
function close(){
 const wasBuilding=panel==='build';panel='';
 if(wasBuilding){diagram=false;highlight()}
 bar();if(level==='detail'&&board.clientWidth)CourseAtlas.resize()
}
function overview(i=law){
 if(level==='detail')CourseAtlas.clear();
 level='plan';diagram=false;point=null;law=i;drawPlan();explain();highlight();
 $('read-layout').scrollTop=0
}
function explain(){
 const q=laws[law],v=+versions[law];
 showPanel('law','<div class="read-kicker" style="color:var(--'+q.color+')">'+roles[q.key]+'</div>'+
  '<h3>'+q.ask+'</h3><p>'+txt(q.scene)+'</p>'+
  '<div class="read-switch" role="group" aria-label="Сменить условие">'+q.states.map((s,j)=>'<button data-shape="'+j+'" aria-pressed="'+(j===v)+'">'+s+'</button>').join('')+'</div>'+
  '<div class="read-test" aria-live="polite">'+surface(law,v)+'<p>'+q.change[v]+'</p></div>'+
  '<details><summary>Сверить расчёт</summary><p>'+txt(q.result[v])+'</p></details>'+
  '<h4>Почему ветви сходятся?</h4><p>'+q.meaning+'</p><p class="read-condition">'+q.condition+'</p>'+
  '<div class="read-buttons">'+readButton(q.key,'На листе А0','read-blue')+saveButton(q.nodes)+'</div>')
}
const rules={
 green:'Поле гладкое на области вместе с границей. Внешний контур обходим против часовой стрелки, внутренние по часовой.',
 stokes:'Поверхность ориентируема. Если большой палец правой руки направить по нормали, согнутые пальцы покажут обход края. Поле должно быть гладким в окрестности поверхности.',
 gauss:'Поле гладкое во всём теле и вблизи его границы. Оболочка замкнута. Нормаль везде направлена наружу.',
 potfield:'Одного условия о нулевом роторе в общем случае мало. Для гладкого поля достаточно ещё и односвязности области.',
 norot:'Проверьте область определения поля. Петлю вокруг выколотой точки может быть нельзя стянуть в точку внутри области.',
 join:'Проверьте знак нормали на добавленной части. Из потока через всю оболочку нужно вычесть поток через эту часть.',
 phi:'Выберите сторону поверхности. Если развернуть нормаль, поток изменит знак.',
 work:'При обратном проходе все перемещения меняют знак. Длина пути остаётся прежней.',
 IS1:'Элемент площади не зависит от того, какую сторону поверхности выбрали.',
 I1:'Длина каждого участка остаётся положительной при обратном обходе.',
 IS2:'Выберите согласованную ориентацию поверхности до вычисления проекции.',
 double:'Когда меняете порядок интегрирования, постройте новые сечения и проверьте, что область осталась той же.',
 jac:'При замене переменных для площади и объёма берите модуль якобиана и проверьте, сколько раз покрыта область.',
 grad:'Направление быстрейшего роста определено там, где градиент отличен от нуля.',
 zero:'При ненулевом градиенте ищите перпендикулярное направление. Если градиент нулевой, все производные по направлениям равны нулю для дифференцируемой функции.',
 div:'Суммарный выход из малой ячейки измеряют в расчёте на её объём. Вращение поля само по себе не означает отток.',
 rot:'Мысленно поставьте в поток маленькое колесо. Направление оси и направление вращения связаны правилом правой руки.',
 closedS:'Для потока через замкнутую границу тела сравните измерения снаружи с суммой источников и стоков внутри.',
 dr:'Сравните перемещение и его длину. При смене направления первое меняет знак, вторая сохраняется.',
 ds:'Площадь маленького участка и площадь его горизонтальной проекции совпадают только на горизонтальной касательной площадке.',
 fieldIntegral:'Вдоль пути складывают проекции поля на касательную. Сквозь поверхность измеряют проекции на нормаль.'
};
const edgeRule={
 'stokes>green':'Положите поверхность в плоскость xy и направьте нормаль вверх. От ротора останется вертикальная компонента.',
 'norot>potfield':rules.potfield,'simple>potfield':'Односвязность — условие на область. Ещё нужно проверить, что ротор гладкого поля равен нулю.',
 'phi>join':rules.join,'join>closedS':rules.join,'green>fieldIntegral':rules.green,'stokes>fieldIntegral':rules.stokes,'gauss>fieldIntegral':rules.gauss,
 'work>orient':rules.work,'phi>flip':rules.phi,'dr>dl':rules.dr,
 'I1>len':'Замените плотность единицей. Тогда каждый участок вносит только свою длину.',
 'double>area':'Положите подынтегральную функцию равной единице. Сумма площадей маленьких частей даст площадь фигуры.'
};
const relations=id=>edges.map((e,i)=>({e,i})).filter(({e})=>e.a===id||e.b===id);
function connected(id,from){
 const items=relations(id).filter(({e})=>e[from?'b':'a']===id);
 if(!items.length)return '';
 return '<h4>'+(from?'Откуда приходим':'Куда можно перейти')+'</h4>'+items.map(({e,i})=>{
  const k=from?e.a:e.b;return '<div class="read-neighbor"><button data-read="'+k+'">'+byKey(k)+'</button><button title="Разобрать переход" data-read=":'+i+'">'+esc(e.txt.join(' '))+'</button></div>'
 }).join('')
}
function mathNode(id){
 const n=by.get(id);
 if(!n.sub||typeof n.sub==='string')return n.sub?'<p>'+esc(n.sub)+'</p>':'';
 const [x,y,w,h]=n.sub.box;
 return '<svg class="read-equation" viewBox="'+[x,y,w,h].join(' ')+'" style="width:'+Math.min(350,w*.069)+'px" aria-hidden="true">'+n.sub.art+'</svg>'
}
function inspect(key,center=false){
 if(panel==='build'){
  if(!key)return true;
  if(key[0]===':'&&$('link-label-'+key.slice(1))){
   AtlasCaptions.open(+key.slice(1));return true
  }
  const ids=key[0]===':'?[edges[+key.slice(1)].a,edges[+key.slice(1)].b]:[key];
  toggle(ids);buildPanel();return true
 }
 if(!key){close();return false}
 if(board.classList.contains('on-route')&&!center)return false;
 point=key;
 const isEdge=key[0]===':',e=isEdge?edges[+key.slice(1)]:null;
 const keys=isEdge?[e.a,e.b]:[key],id=keys.at(-1),rule=isEdge?(edgeRule[e.a+'>'+e.b]||rules[id]||rules[e.a]):rules[id];
 let html='<div class="read-kicker">'+(isEdge?'Действие на стрелке':'Узел карты')+'</div>';
 if(isEdge){
  html+='<h3>'+esc(e.txt.join(' '))+'</h3><div class="read-transition">'+readButton(e.a,byKey(e.a))+mathNode(e.a)+'<span>↓</span>'+readButton(e.b,byKey(e.b))+mathNode(e.b)+'</div>'
 }else html+='<h3>'+byKey(id)+'</h3>'+mathNode(id);
 if(rule)html+='<p class="read-condition">'+rule+'</p>';
 if(!rule&&isEdge)html+='<p>Прочитайте переход в направлении стрелки. Какие данные даёт первый узел и что вы получите после этого действия?</p>';
 const idx=laws.findIndex(q=>q.key===id);
 html+='<div class="read-buttons">'+sourceButton(key)+saveButton(keys)+(idx>=0?'<button class="read-small" data-law="'+idx+'">Изменить условие</button>':'')+'</div>';
 if(!isEdge)html+=connected(id,true)+connected(id,false);
 else html+='<p>Выберите название, чтобы проследить остальные связи этого узла.</p>';
 detail(true);showPanel('inspect',html);
 CourseAtlas.read(key,center||!isEdge);return true
}
const selectedEdges=()=>edges.filter(e=>saved.has(e.a)&&saved.has(e.b));
function highlight(){
 board.classList.toggle('building',panel==='build');
 board.classList.toggle('isolated',panel==='build'&&diagram&&saved.size>0);
 for(const v of paper.querySelectorAll('.vertex'))v.classList.toggle('mine',saved.has(v.dataset.key));
 for(const [i,e] of edges.entries()){
  const yes=saved.has(e.a)&&saved.has(e.b);
  $('wire'+i).classList.toggle('mine',yes);
  paper.querySelector('.annotation[data-e="'+i+'"]').classList.toggle('mine',yes)
 }
 AtlasCaptions.render();
 $('read-count').textContent=saved.size
}
function toggle(ids){
 const removing=ids.every(k=>saved.has(k));
 for(const k of ids)removing?saved.delete(k):saved.add(k);
 if(!saved.size)diagram=false;highlight()
}
function relationRow(e){
 const i=edges.indexOf(e);
 return '<div class="read-relation"><div>'+byKey(e.a)+' <span aria-hidden="true">→</span> '+byKey(e.b)+'</div>'+
  '<button class="read-edit" data-caption="'+i+'" style="--link-tint:'+AtlasCaptions.tint(i)+'" title="Изменить подпись">'+
  '<span id="link-text-'+i+'">'+esc(AtlasCaptions.caption(i))+'</span>'+
  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16 16 4l4 4L8 20l-5 1zM13 7l4 4"/></svg></button></div>'
}
function buildPanel(removed=null){
 const joins=selectedEdges();
 const chosen=[...saved].map(id=>'<div class="chosen-node"><button data-center="'+id+'">'+byKey(id)+'</button><button title="Убрать из схемы" aria-label="Убрать '+byKey(id)+'" data-remove="'+id+'">×</button></div>').join('');
 showPanel('build','<div class="read-kicker read-build-heading">Схема связей<button type="button" id="read-clear"></button></div><h3>Как связаны понятия?</h3>'+
 '<p>Выберите узлы или стрелку между ними. Нажмите на цветную подпись, чтобы изменить текст.</p>'+
 (!saved.size?'<p class="read-condition">Для начала найдите два входа в одну теорему. Какие величины совпадут?</p>':'')+
 '<div class="read-starters">'+laws.map((q,i)=>'<button class="read-small" data-starter="'+i+'">'+q.name+'</button>').join('')+'</div>'+
 '<h4>Узлы · '+saved.size+' &nbsp; Связи · '+joins.length+'</h4>'+
 (saved.size?'<div class="read-buttons"><button class="read-small read-blue" data-isolate>'+(diagram?'Вернуть весь лист':'Оставить выбранное')+'</button><button class="read-small" data-export>Скачать схему</button></div>':'')+
 (joins.length?joins.map(relationRow).join(''):saved.size>1?'<p>Между этими узлами пока нет прямых стрелок. Найдите промежуточный шаг.</p>':'')+
 (saved.size?'<h4>Узлы схемы</h4>'+chosen:'')+
 '<label for="read-draft">Какое условие меняет решение?</label><textarea id="read-draft" rows="3" maxlength="3000" placeholder="Сформулируйте своими словами"></textarea><small>Схема, подписи и заметка сохраняются до перезагрузки страницы. Чтобы оставить копию, скачайте схему.</small>');
 const clear=$('read-clear');
 function updateClear(){
  clear.hidden=!removed&&!saved.size&&!writing&&!AtlasCaptions.changed;
  clear.textContent=removed?'отменить':'удалить все';
  clear.title=removed?'Вернуть схему, подписи и заметку':'Очистить схему, подписи и заметку';
 }
 clear.onclick=()=>{
  if(removed){
   removed.keys.forEach(id=>saved.add(id));
   AtlasCaptions.restore(removed.captions);
   writing=removed.writing;diagram=removed.diagram;
   buildPanel()
  }else{
   const previous={keys:[...saved],writing,diagram,captions:AtlasCaptions.clear()};
   saved.clear();writing='';diagram=false;
   buildPanel(previous)
  }
  $('read-clear').focus({preventScroll:true})
 };
 $('read-draft').value=writing;
 $('read-draft').oninput=e=>{writing=e.target.value;removed=null;updateClear()};
 updateClear();
 highlight()
}
function building(){
 if(panel!=='build'){
  detail(true);CourseAtlas.clear();buildPanel();
  if(saved.size)CourseAtlas.frame([...saved]);
  else CourseAtlas.focus('theorems',false,true)
 }else close()
}
function experience(){
 if(panel==='experience'){close();return}
 detail(true);diagram=false;CourseAtlas.clear();
 showPanel('experience','<div class="read-kicker">Опыт на карте</div><h3>Где ближайшая точка?</h3><div id="parabola"></div><div class="read-buttons">'+readButton('graphline','График на листе')+readButton('der','Производная по направлению')+'</div>');
 highlight();ParabolaLab($('parabola'));
 CourseAtlas.frame(['rt','dl','graphline'])
}
function download(){
 // The reduced diagram keeps the geometry, arrowheads and formula paths of the sheet.
 const root=$('scene').cloneNode(true),w=root.querySelector('#world'),joins=selectedEdges();
 const keep=new Set(joins.map(e=>edges.indexOf(e)));
 const pieces=[...saved].map(id=>by.get(id)).concat(joins);
 const boxes=pieces.map(n=>[n.x-n.w/2,n.y-n.h/2,n.x+n.w/2,n.y+n.h/2]);
 for(const i of keep){const r=$('wire'+i).getBBox();boxes.push([r.x,r.y,r.x+r.width,r.y+r.height])}
 const x=Math.min(...boxes.map(a=>a[0]))-42,y=Math.min(...boxes.map(a=>a[1]))-50,width=Math.max(580,Math.max(...boxes.map(a=>a[2]))-x+45),height=Math.max(...boxes.map(a=>a[3]))-y+45;
 for(const v of [...w.children]){
  if(v.dataset.key?saved.has(v.dataset.key):v.dataset.e!=null&&keep.has(+v.dataset.e)&&v.matches('.wire,.link-band,.link-caption'))continue;
  v.remove()
 }
 w.removeAttribute('transform');
 const lines=[];
 for(const part of writing.trim().split(/\n/)){
  let line='';for(const ch of part){
   line+=ch;if(line.length>=Math.floor((width-64)/13)){lines.push(line);line=''}
  }if(line)lines.push(line)
 }
 root.insertAdjacentHTML('afterbegin','<style>text{font-family:monospace}.annotation rect{fill:#fff9df}.wire,.rim{fill:none}.wire{stroke-linecap:butt}.rim{stroke:none}</style><rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+(height+lines.length*30)+'" fill="#fff9df"/>');
 lines.forEach((s,i)=>{const t=document.createElementNS('http://www.w3.org/2000/svg','text');t.setAttribute('x',x+28);t.setAttribute('y',y+height+30*i);t.setAttribute('font-size','19');t.textContent=s;root.append(t)});
 root.setAttribute('viewBox',[x,y,width,height+lines.length*30].join(' '));
 root.setAttribute('aria-label','Схема связей по матанализу');
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(root)],{type:'image/svg+xml;charset=utf-8'}));
 a.href=url;a.download='Схема связей.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
const areas=[
 ['Поля',1430,705,'U part grad nabla F div rot'],['Рост',4550,445,'e angle der max zero min'],
 ['Потенциал',2680,1270,'norot simple potfield pot diff'],
 ['Плоскость',1570,1730,'D proj ysec xsec iter double'],['Кривая',1570,2180,'rt dl dr I1 I2 len work'],
 ['Поверхность',1570,2730,'unit ds vds IS1 IS2'],['Тело',1570,3300,'dV triple layer volume bodymass'],
 ['Координаты',1510,3900,'polar polarea cyl cylvol sph sphvol'],['Вычисления',4570,3870,'sub jac integrand one anti NL'],
 ['Грин',4750,1750,'planeCirc rint green'],['Стокс',4750,2320,'circF bdS frot stokes'],['Гаусс',4750,2890,'closedS out gauss']
];
const labels=document.createElement('div');
labels.id='atlas-regions';board.append(labels);
const names=document.createElement('button');
names.id='read-regions';names.setAttribute('aria-pressed','true');names.textContent='Скрыть названия';
names.onclick=()=>{
 const off=board.classList.toggle('regions-off');
 names.setAttribute('aria-pressed',String(!off));
 names.textContent=off?'Показать названия':'Скрыть названия'
};
board.append(names);
labels.innerHTML=areas.map(([name],i)=>'<button data-region="'+i+'">'+name+'</button>').join('');
function layout(x,y,k,width,height){
 AtlasCaptions.position();
 if(!board.classList.contains('overview'))return;
 [...labels.children].forEach((el,i)=>{
  const [,cx,cy]=areas[i];
  el.style.left=width/2+(cx-x)*k+'px';el.style.top=height/2+(cy-y)*k+'px'
 })
}
function gotoRegion(n){
 CourseAtlas.clear();
 CourseAtlas.frame(areas[n][3].split(' '))
}
function savedButton(b){
 const keys=b.dataset.save.split(' ');
 toggle(keys);
 const all=keys.every(k=>saved.has(k));
 b.textContent=all?'Убрать из схемы':'Добавить в схему';b.setAttribute('aria-pressed',all)
}
function revealInfo(){
 if(innerWidth<=860&&level==='plan')$('read-layout').scrollTop=plan.offsetHeight
}
space.addEventListener('click',event=>{
 const b=event.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(b.id==='read-plan'){overview();return}
 if(b.id==='read-sheet'){
  detail();CourseAtlas.focus('all',false);return
 }
 if(b.id==='read-close'){close();return}
 if(b.id==='read-build'){building();return}
 if(b.id==='read-experiment'){experience();return}
 if(b.id==='read-print'){AtlasPrint();return}
 if(d.region!=null){gotoRegion(+d.region);return}
 if(d.law!=null){overview(+d.law);revealInfo();return}
 if(d.shape!=null){
  const open=info.querySelector('details').open;
  versions[law]=+d.shape===1;drawPlan();explain();
  info.querySelector('details').open=open;
  info.querySelector('[data-shape="'+d.shape+'"]').focus({preventScroll:true});return
 }
 if(d.branch!=null){law=+d.index;point=d.branch;inspect(d.branch,true);return}
 if(d.save){savedButton(b);return}
 if(d.read){if(panel==='build')close();inspect(d.read,true);return}
 if(d.materials){CourseAtlas.materials(d.materials);return}
 if(d.starter!=null){
  const keys=laws[+d.starter].nodes;keys.forEach(k=>saved.add(k));
  buildPanel();CourseAtlas.frame(keys);return
 }
 if(d.caption!=null){AtlasCaptions.open(+d.caption,b);return}
 if(d.remove){toggle([d.remove]);buildPanel();return}
 if(d.center){CourseAtlas.frame([d.center]);return}
 if(d.isolate!=null){diagram=!diagram;buildPanel();CourseAtlas.frame([...saved]);return}
 if(d.export!=null)download()
});
window.AtlasReading={detail,inspect,layout};
overview();
function fromLink(){
 const h=location.hash;
 if(h!=='#atlas/plan'&&h!=='#atlas/sheet')return;
 window.Bank?.leave();window.courseSheet();MapLab.reveal();
 if(h==='#atlas/sheet')$('read-sheet').click();else overview()
}
window.addEventListener('hashchange',fromLink);fromLink();
$('atlas-all').addEventListener('click',()=>{if(supported())bar()});
$('guided-map').addEventListener('click',()=>{if(location.hash.startsWith('#atlas/'))history.replaceState(null,'','#atlas')});
})();
