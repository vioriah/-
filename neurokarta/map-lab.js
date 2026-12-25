(()=>{
'use strict';
const $=id=>document.getElementById(id),sheet=$('board').closest('.sheet-viewport');
const terms=new Map(ATLAS.nodes.map(n=>[n.id,n.t]));
const relations=new Map(ATLAS.edges.map(e=>[e.a+'>'+e.b,e.txt.join(' ')]));
const formula=tex=>katex.renderToString(tex,{throwOnError:true,strict:'ignore'});
const fmt=s=>s.replace(/\$([^$]+)\$/g,(_,tex)=>formula(tex));
const icon=id=>'<svg class="ico" aria-hidden="true"><use href="#'+id+'"/></svg>';
const tabs=document.createElement('div'),lab=document.createElement('section');
tabs.id='map-navigation';
tabs.innerHTML='<div class="map-switch" role="group" aria-label="Режим карты"><button id="guided-map">Маршруты</button><button id="atlas-all">Вся карта</button></div><nav id="map-topics" aria-label="Задачи на карте">'+MapCases.map((q,i)=>'<button data-case="'+i+'">'+q.name+'</button>').join('')+'</nav>';
lab.id='map-lab';lab.setAttribute('aria-label','Решение по карте');
sheet.insertBefore(tabs,$('shortcuts'));tabs.append($('shortcuts'));sheet.append(lab);
const threads=MapCases.map(()=>({round:0,attempts:[{},{},{}]}));
const states=['Задача','Новый случай','Самопроверка'];
let index=0,guided=false;
const current=()=>MapCases[index],round=()=>threads[index].round,state=()=>threads[index].attempts[round()];
const path=(q,lane)=>[...q.top,...q.lanes[lane],...q.end];
const side=id=>current().lanes.findIndex(lane=>lane.includes(id));
const short={
 'rt>dl':'длина шага','rt>dr':'направление шага','I1>len':'единичная плотность',
 'len>thread':'учитываем плотность','dr>I2':'проекция силы','I2>work':'складываем вклады',
 'work>orient':'развернём путь','ysec>iter':'сначала по y','xsec>iter':'сначала по x',
 'iter>double':'сумма по области','slicev>ballv':'сложим сечения','cylbounds>slicev':'площадь круга',
 'sphbounds>ballv':'сложим слои','ball>sph':'измеряем радиус','sph>sphvol':'мера ячейки','revolve>ball':'от центра',
 'one>sym':'сравним половины','one>trig':'возведём в квадрат','odd>cancel':'сократим пары',
 'sym>odd':'сравним знаки','reduce>period':'сложим за период','F>div':'отток','F>rot':'вращение',
 'rot>rot2':'проекция на ось z','bdD>planeCirc':'обход по краю','rot2>rint':'по всей области',
 'planeCirc>green':'вдоль контура','rint>green':'по площади','bdS>circF':'обход по краю',
 'IS2>frot':'подставим ротор','circF>stokes':'вдоль рамки','frot>stokes':'сквозь плёнку',
 'IS2>phi':'нормальная часть','phi>closedS':'вся оболочка','div>dvol':'по объёму','dvol>out':'сложим вклады',
 'closedS>gauss':'через границу','out>gauss':'изнутри','gauss>sphereflow':'применим к сфере'
};
function node(key){
 const law=['green','stokes','gauss'].includes(key);
 return '<button class="path-node'+(law?' map-law':'')+'" data-term="'+key+'" aria-pressed="false">'+
  '<span>'+terms.get(key)+'</span><span class="path-math">'+formula(MapMath[key])+'</span></button>'
}
function link(a,b){
 const key=a+'>'+b;
 return '<span class="path-link" title="'+relations.get(key)+'"><i></i><span>'+(short[key]||relations.get(key))+'</span></span>'
}
function chain(keys){
 return keys.map((id,i)=>(i?link(keys[i-1],id):'')+node(id)).join('')
}
function graph(q){
 // The two paths keep the arrow directions of the atlas. A shared node is
 // drawn just once. Branch order stays fixed between the two experiments.
 const columns=['plate','signal','stokes','ball'].includes(q.id)?[1,0]:[0,1];
 return '<div id="case-net" data-size="'+(q.top.length+q.lanes[0].length+q.end.length)+'">'+
  (q.top.length?'<div class="shared-path">'+chain(q.top)+'</div>':'')+
  '<div class="path-pair">'+columns.map(i=>{
   const keys=q.lanes[i];
   return '<div class="lane" data-lane="'+i+'">'+
    (q.top.length?'<div class="fork">'+link(q.top.at(-1),keys[0])+'</div>':'')+chain(keys)+
    (q.end.length?'<div class="merge">'+link(keys.at(-1),q.end[0])+'</div>':'')+'</div>'
  }).join('')+'</div>'+(q.end.length?'<div class="shared-path">'+chain(q.end)+'</div>':'')+'</div>'
}
function focusTab(container,item){
 if(item)container.scrollLeft=item.offsetLeft-container.offsetLeft-(container.clientWidth-item.offsetWidth)/2
}
function resizeMath(){
 if(!lab.clientWidth)return;
 for(const box of lab.querySelectorAll('.path-math')){
  const k=box.querySelector('.katex');
  k.style.fontSize='';
  const scale=(box.clientWidth-3)/k.scrollWidth;
  if(scale<1)k.style.fontSize=(scale*1.12)+'em'
 }
}
new ResizeObserver(resizeMath).observe(lab);
document.fonts.ready.then(resizeMath);
function setMode(flag){
 guided=flag;
 sheet.classList.toggle('learning-map',flag);
 $('guided-map').setAttribute('aria-pressed',flag);
 $('atlas-all').setAttribute('aria-pressed',!flag);
 $('shortcuts').hidden=flag;$('map-topics').hidden=!flag;
 $('board').hidden=flag;lab.hidden=!flag;
 if(flag){
  focusTab($('map-topics'),tabs.querySelector('[data-case][aria-pressed=true]'));
  resizeMath()
 }else{
  CourseAtlas.open();
  focusTab($('shortcuts'),$('shortcuts').querySelector('.active'))
 }
}
function reveal(){if(guided)setMode(false)}
window.MapLab={reveal};
$('guided-map').onclick=()=>{if(!guided){CourseAtlas.clear();setMode(true)}};
$('atlas-all').onclick=()=>{if(guided)setMode(false)};
$('map-topics').onclick=e=>{
 const b=e.target.closest('[data-case]');if(!b)return;
 index=Number(b.dataset.case);render()
};
function openRoute(){
 const q=current(),s=state();
 if(s.lane==null)return;
 const keys=path(q,s.lane);
 reveal();
 CourseAtlas.route(keys)
}
// Recreate either route from its tools. Arrows in ATLAS, not the side of
// the screen a node was on, determine whether the next move is possible.
function restoreView(){
 const q=current(),s=state(),ids=s.built||[],box=$('map-restore');
 const total=path(q,0).length,done=ids.length===total;
 const names=Object.keys(q.steps).sort((a,b)=>terms.get(a).localeCompare(terms.get(b),'ru'));
 const links=ids.map((id,i)=>(i?link(ids[i-1],id):'')+'<div class="built-node">'+terms.get(id)+'</div>').join('');
 box.innerHTML='<p>Соберите любую из двух цепочек по памяти. Выбирайте понятия в порядке действий, от начала ветви до результата.</p>'+
  '<div class="built-path">'+links+(!done?'<div class="built-empty">'+(ids.length?'Следующий шаг':'С чего начнёте?')+'</div>':'')+'</div>'+
  '<div class="restore-terms">'+(done?'':names.filter(id=>!ids.includes(id)).map(id=>'<button data-place="'+id+'">'+terms.get(id)+'</button>').join(''))+'</div>'+
  '<p class="restore-message" role="status">'+(done?'Цепочка совпадает с картой. Объясните, что изменится, если выбрать другую ветвь.':fmt(s.tip||''))+'</p>'+
  '<div class="restore-tools">'+(ids.length?'<button data-undo>На шаг назад</button><button data-restart>Начать заново</button>':'')+'</div>';
}
function rebuild(el){
 const s=state(),q=current(),built=s.built||(s.built=[]);
 const routes=[path(q,0),path(q,1)],id=el.dataset.place;
 s.tip='';
 if(el.hasAttribute('data-undo'))built.pop();
 else if(el.hasAttribute('data-restart'))built.length=0;
 else{
  const options=routes.filter(keys=>built.every((k,i)=>k===keys[i]));
  const previous=built.at(-1);
  if(options.some(keys=>keys[built.length]===id)&&(!previous||relations.has(previous+'>'+id)))built.push(id);
  else if(!previous)s.tip='У понятия «'+terms.get(id)+'» есть предыдущий шаг. Найдите, с чего начинается одна из ветвей.';
  else s.tip='В этой схеме нет прямой стрелки от «'+terms.get(previous)+'» к «'+terms.get(id)+'». '+q.steps[previous]
 }
 s.lane=routes.findIndex(keys=>keys.length===built.length&&keys.every((k,i)=>k===built[i]));
 if(s.lane<0)delete s.lane;
 s.node=built.at(-1);
 restoreView();paint();
 const target=$('map-restore').querySelector('[data-place="'+id+'"],[data-place]')||$('case-route');
 target?.focus({preventScroll:true})
}
function render(){
 const q=current(),r=round(),s=state(),a=q.rounds[r],last=r===2;
 const next=last?(index===MapCases.length-1?'К первой задаче':'Далее · '+MapCases[index+1].name):states[r+1];
 for(const el of tabs.querySelectorAll('[data-case]'))el.setAttribute('aria-pressed',+el.dataset.case===index);
 focusTab($('map-topics'),tabs.querySelector('[data-case][aria-pressed=true]'));
 const actions=last?
  '<label for="map-notes">Ваше объяснение</label><textarea id="map-notes" rows="3" maxlength="2200" placeholder="Какие шаги вы сохранили и что изменили?"></textarea><small>Запись хранится во вкладке до перезагрузки.</small>':
  '<form id="map-trial" autocomplete="off"><label for="map-answer">Ответ</label><input id="map-answer" aria-describedby="map-unit map-response" inputmode="'+(a.answer>=0&&Number.isInteger(a.answer)?'decimal':'text')+'" maxlength="32" placeholder="'+(a.answer===32/3?'a/b':'')+'"><span id="map-unit">'+fmt(a.unit)+'</span><button class="map-action">Проверить</button></form>'+
  '<p id="map-response" role="status"></p><details id="map-aid"><summary>Подсказка</summary><p>'+fmt(a.hint)+'</p></details>';
 lab.innerHTML='<div class="map-page" data-case-id="'+q.id+'"><section class="map-intro">'+
  '<div class="case-rounds" role="group" aria-label="Условия задачи">'+states.map((t,i)=>'<button data-round="'+i+'" aria-pressed="'+(i===r)+'">'+t+'</button>').join('')+'</div>'+
  '<h2>'+q.title.slice(0,-1)+'<span class="punctuation">?</span></h2>'+
  '<p>'+fmt(q.scene)+'</p>'+(!last?MapDrawing(q.id,r===1):'')+
  '<p class="map-question">'+fmt(last?q.transfer:a.prompt)+'</p></section>'+
  '<section class="case-board" aria-label="Карта решений"><div class="map-guide"><span>'+(last?'Восстановите ход решения':'Выберите ветвь на схеме')+'</span>'+
  '<button id="case-route">'+icon('map')+'<span>На общей карте</span></button></div>'+
  (last?'<div id="map-restore"></div><button id="recall">Открыть схему с формулами</button>':'')+
  '<div class="map-network"'+(last?' hidden':'')+'>'+graph(q)+'<div id="node-meaning" aria-live="polite"></div></div></section>'+
  '<section class="case-actions">'+actions+
  '<details id="map-example"><summary>'+(last?'Сверить рассуждение':'Показать разбор')+'</summary><p>'+fmt(last?q.check:a.why)+'</p></details>'+
  '<button id="case-next">'+next+'</button></section></div>';
 const read=document.createElement('div');
 read.className='case-read';
 const page=lab.querySelector('.map-page');
 page.prepend(read);
 read.append(page.querySelector('.map-intro'),page.querySelector('.case-actions'));
 if(last){
  restoreView();
  $('map-notes').value=s.notes||'';
  $('map-notes').oninput=e=>{s.notes=e.target.value};
  $('recall').onclick=()=>{
   const graph=lab.querySelector('.map-network'),show=graph.hidden;
   graph.hidden=!show;$('map-restore').hidden=show;
   $('recall').textContent=show?'Вернуться к своей цепочке':'Открыть схему с формулами';
   if(!show){
    const ids=s.built||[];
    s.node=ids.at(-1);
    s.lane=ids.length===path(q,0).length?side(ids[q.top.length]):undefined;
    paint()
   }
   resizeMath()
  }
 }else{
  $('map-answer').value=s.input||'';
  $('map-answer').oninput=e=>{s.input=e.target.value;clearFeedback()};
  $('map-trial').onsubmit=e=>{e.preventDefault();verify()};
  $('map-aid').open=!!s.hint;
  $('map-aid').ontoggle=e=>{s.hint=e.target.open}
 }
 $('map-example').open=!!s.example;
 $('map-example').ontoggle=e=>{
  s.example=e.target.open;
  if(!last&&s.example&&!s.ok){s.lane=a.lane;s.node=q.lanes[s.lane][0];s.message='';paint()}
 };
 $('case-route').onclick=openRoute;
 paint();lab.scrollTop=0;resizeMath()
}
function clearFeedback(){
 const s=state();s.message='';s.ok=false;feedback()
}
function feedback(){
 const s=state(),el=$('map-response');
 if(el){
  el.classList.toggle('map-correct',!!s.ok);
  el.innerHTML=fmt(s.message||'')
 }
 $('case-next').classList.toggle('map-action',!!s.ok||round()===2)
}
function paint(){
 const q=current(),s=state();
 for(const el of lab.querySelectorAll('[data-lane]')){
  const choice=s.lane===+el.dataset.lane;
  el.classList.toggle('taken',choice);
  el.classList.toggle('alternative',s.lane!=null&&!choice)
 }
 for(const el of lab.querySelectorAll('[data-term]')){
  el.setAttribute('aria-pressed',el.dataset.term===s.node)
 }
 $('case-route').disabled=s.lane==null;
 $('case-route').title=s.lane==null?'Сначала выберите одну из двух ветвей':'Подсветить выбранный путь на общей карте';
 $('node-meaning').innerHTML=s.node?'<strong>'+terms.get(s.node)+'</strong> · '+fmt(q.steps[s.node]):
  'Нажмите на понятие в одной из ветвей. Проследите по стрелкам, какие действия понадобятся для решения.';
 feedback()
}
function verify(){
 const s=state(),a=current().rounds[round()];
 const raw=(s.input||'').trim().replace(/−/g,'-').replace(/,/g,'.').replace(/\s*\/\s*/g,'/');
 const numbers=raw.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))(?:\/(\d+(?:\.\d*)?|\.\d+))?$/);
 s.ok=false;
 if(s.lane==null)s.message='Сначала нажмите на понятие в той ветви, которую хотите использовать.';
 else if(s.lane!==a.lane)s.message=a.other;
 else if(!numbers||Number(numbers[2])===0)s.message='Ветвь подходит. Введите число или дробь через знак /.';
 else if(Math.abs(Number(numbers[1])/Number(numbers[2]||1)-a.answer)>1e-7)s.message='Ветвь подходит. '+a.wrong;
 else{s.ok=true;s.message='Верно. '+a.why}
 feedback();
 if($('map-response').getBoundingClientRect().bottom>lab.getBoundingClientRect().bottom)$('map-response').scrollIntoView({block:'nearest'})
}
lab.addEventListener('click',e=>{
 const el=e.target.closest('button');if(!el)return;
 if(el.closest('#map-restore')){rebuild(el);return}
 if(el.dataset.term){
  const s=state(),id=el.dataset.term,j=side(id);
  if(j>=0&&s.lane!==j){
   s.lane=j;clearFeedback();
   if(round()!==2)$('map-example').open=false
  }
  s.node=id;paint();
  const meaning=$('node-meaning');
  if(meaning.getBoundingClientRect().bottom>lab.getBoundingClientRect().bottom)
   meaning.scrollIntoView({block:'nearest'});
  return
 }
 if(el.dataset.round!=null||el.id==='case-next'){
  if(el.id==='case-next'&&round()===2){index=(index+1)%MapCases.length;threads[index].round=0}
  else threads[index].round=el.id==='case-next'?round()+1:Number(el.dataset.round);
  render();
  lab.querySelector('[data-round][aria-pressed=true]').focus({preventScroll:true})
 }
});
render();setMode(true)
})();
