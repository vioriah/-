(()=>{
'use strict';
const {chapters,domains,diff,borders,laws}=Concepts, sets=[domains,diff,borders,laws];
const $=id=>document.getElementById(id),raw=String.raw,root=$('chapter'),scroller=$('lesson-scroll');
const math=(v,display=false)=>katex.renderToString(v,{displayMode:display,strict:'ignore',throwOnError:true});
const txt=t=>t.replace(/\$([^$]+)\$([.,;:!?])?/g,(_,x,punctuation)=>{
 const inline=math(x);
 return punctuation?'<span class="inline-ending">'+inline+punctuation+'</span>':inline
});
const block=s=>'<div class="cm">'+math(s,true)+'</div>';
const icon=s=>'<svg class="ico" aria-hidden="true"><use href="#'+s+'"/></svg>';
const chaptersById=['areas','differential','boundary','theorems','integral'];
const order=[0,1,4,2,3];
const sel=[1,1,3,0],bend=[0,1,0,1,0],cuts={2:false,4:false};
let page=0,split=true,angle=45,sign=1,normal=1,parts=2,radius=1;
const attempts=new Map();
let active;
function progress(id){
 if(!attempts.has(id))attempts.set(id,{input:'',message:'',solved:false,help:false,solution:false,check:false});
 return attempts.get(id)
}
const diagram=(html,controls='')=>'<div class="demonstration"><div id="drawing">'+html+'</div>'+controls+'</div>';
const range=(title,val,min,max,step,unit,left,right)=>'<div class="adjust"><div class="readout"><label for="adjust">'+title+'</label><output id="measure" for="adjust">'+unit+'</output></div><input type="range" id="adjust" min="'+min+'" max="'+max+'" value="'+val+'" step="'+step+'"><div class="limits"><button data-limit="min">'+left+'</button><button data-limit="max">'+right+'</button></div></div>';
const decimal=v=>Number(v.toFixed(2)).toString().replace('.',',').replace('-','−');
const info=(tag,body)=>'<div class="row"><div class="tag">'+tag+'</div>'+block(body)+'</div>';
const note=s=>'<div class="remark"><svg class="idea ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 18h5M10.5 21h3M9 15c0-2-3.2-3-3.2-7a6.2 6.2 0 0 1 12.4 0c0 4-3.2 5-3.2 7M12 15v-5l-2-2m2 2 2-2"/></svg>'+txt(s)+'</div>';
function fit(){
 if(!root.offsetWidth)return;
 const targets=[...root.querySelectorAll('.cm')].filter(m=>m.offsetWidth>0); // hidden derivations are fitted on opening

 for(const m of targets)m.style.fontSize='';
 const sizes=targets.map(m=>[m,m.clientWidth/(m.querySelector('.katex').getBoundingClientRect().width+5)]);
 for(const [m,v] of sizes)if(v<1)m.style.fontSize=Math.max(.6,v-.01)+'em'
}
new ResizeObserver(fit).observe(root);
function areaInfo(i,obj){
 const k=bend[i],flat=k===0;
 let total=obj.total,elem=obj.element,description=obj.text;
 if(i===1){
  elem=flat?'dl=dt':raw`dl=\sqrt{1+4k^2(1-2t)^2}\,dt`;
  if(flat){total=raw`\int_L f\,dl=\int_0^1 f(t,0)\,dt`;description=raw`При $k=0$ кривая совпала с осью $x$ на отрезке $[0,1]$. Теперь шаг по оси равен длине пройденного пути.`}
 }
 if(i===3){
  elem=flat?'dS=dx\\,dy':raw`dS=\sqrt{1+k^2(x^2+y^2)}\,dx\,dy`;
  if(flat){total=raw`\iint_S f\,dS=\iint_D f(x,y,0)\,dx\,dy`;description=raw`При $k=0$ поверхность совпала со своей проекцией. Площадь каждого участка равна площади его проекции.`}
  else total=raw`\iint_S f\,dS=\iint_D f(x,y,g(x,y))\sqrt{1+k^2(x^2+y^2)}\,dA`
 }
 return '<p>'+txt(description)+'</p>'+info('Как задаём область',obj.param)+info('Во что переходит элемент',elem)+info('Интеграл',total)
}
function selector(values,current,key,labels=values){
 return values.map((v,j)=>'<button type="button" data-'+key+'="'+v+'" aria-pressed="'+(current===v)+'">'+labels[j]+'</button>').join('')
}
const wireLength=()=>Geo.wire(bend[1],parts).length;
const metres=l=>l.toFixed(3).replace('.',',')+' м';
function model(i){
 let controls='',drawing;
 if(page===0){
  drawing=cuts[i]?Geo.sliced(i===4):i===1?Geo.wire(bend[i],parts).html:Geo.domains(i,bend[i]);
  if(i===2||i===4)controls='<div class="experiments shape-change">'+selector(['no','yes'],cuts[i]?'yes':'no','cut',i===2?['Квадрат','Под параболой']:['Куб','Тетраэдр'])+'</div>';
  if(i===1||i===3)controls=range((i===1?'Изгиб дуги':'Высота поверхности')+' '+math('k'),bend[i],0,1,.01,decimal(bend[i]),i===1?'Выпрямить':'Сделать плоской',i===1?'Согнуть':'Поднять')
 }else if(page===1){
  drawing=Geo.radial(i,i===1?radius:3);
  if(i===1)controls=range('Внутренний радиус '+math('r'),radius,1,4,1,radius,'Ближе к центру','У края')
 }else if(page===2){
  drawing=Geo.pieces(i,split);
  controls='<div class="together"><button id="join-pieces">'+(split?'Соединить части':'Разделить снова')+'</button></div>'
 }else if(page===3)drawing=Geo.laws(i);
 else{
  drawing=Geo.vector(angle,sign,normal);
  controls=range('Угол поля с осью '+math('x'),angle,0,360,1,angle+'°','0°','360°')+
   '<div class="experiments"><button data-angle="0">Вдоль оси x</button><button data-angle="90">Вверх</button><button id="reverse" aria-pressed="'+(sign<0)+'">Развернуть путь</button><button id="normal" aria-pressed="'+(normal<0)+'">Развернуть нормаль</button></div>'
 }
 return diagram(drawing,controls)
}
function reasoning(i,o){
 if(page===0)return areaInfo(i,o);
 if(page===4)return '<p>'+txt(raw`На единичном отрезке вдоль $x$ и единичном квадрате в плоскости $xy$ сравним две проекции поля $\mathbf F=(\cos\alpha,0,\sin\alpha)$.`)+'</p>'+
  info('Работа вдоль пути',raw`W=\int_L\mathbf F\cdot d\mathbf r=\int_L(\mathbf F\cdot\boldsymbol\tau)\,dl`)+
  '<p>'+txt(raw`Касательная $\boldsymbol\tau$ задаёт направление движения. На замкнутом пути работу называют циркуляцией.`)+'</p>'+
  info('Поток через поверхность',raw`\Phi=\iint_S\mathbf F\cdot\mathbf n\,dS`)+
  '<p>'+txt(raw`Нормаль $\mathbf n$ задаёт положительное направление пересечения поверхности.`)+'</p>';
 let body='<p>'+txt(o.text)+'</p>';
 if(page===1)return body+info('Координаты',o.param)+info('Дифференциал',o.element)+info(['Длина дуги','Площадь круга','Площадь графика','Объём цилиндра','Объём шара'][i],o.total);
 if(page===2)return body+info(i===0?'Разбиение':'Граница',o.param)+info('Внутренние вклады',o.element)+info('Что остаётся',o.total);
 return body+'<div class="identity">'+block(o.param)+'</div><p>'+txt(o.example)+'</p>'+block(o.total)
}
function reading(i,o,q,s){
 const formula=o?.title||'Работа, поток и сумма векторов';
 const extra=page===4?'<p>Если важна суммарная сила, сложите сами векторы по компонентам. Результат тоже будет вектором.</p>'+
  block(raw`\iint_S\mathbf F\,dS=\left(\iint_S P\,dS,\ \iint_S Q\,dS,\ \iint_S R\,dS\right)`):
  note(o.note)+(page===3?'<p class="conditions">В этих примерах границы кусочно-гладкие, поле имеет непрерывные первые производные в окрестности всей области. Для Стокса ориентация поверхности согласована с обходом края.</p>':'');
 return '<details class="derivation" id="solution"'+(s.solution?' open':'')+'><summary>Разбор и формулы<span>'+formula+'</span></summary>'+
  '<div class="deduction"><div><h3>'+chapters[page][1]+'</h3><p>'+txt(q.why)+'</p>'+extra+'</div><div id="applied" class="calculus">'+reasoning(i,o)+'</div></div></details>'+
  '<section class="retry"><h3>Проверьте себя</h3><p>'+txt(q.transfer)+'</p>'+
  '<details class="draft" id="draft"><summary>Записать свой ответ</summary><label>Каким способом вы это проверили?<textarea rows="2" id="reflection" maxlength="2400" placeholder="Объясните своими словами"></textarea></label><small>Запись останется на этой странице до её перезагрузки.</small></details>'+
  '<details id="check"'+(s.check?' open':'')+'><summary>Сверить рассуждение</summary><p>'+txt(q.check)+'</p></details></section>'
}
function exercise(q,s){
 const wire=active==='I1',field=active==='fieldIntegral';
 let instrument='';
 if(wire)instrument='<div class="ruler"><div class="measure-line"><span>Число отрезков</span><output id="wire-length" aria-label="Длина ломаной">'+metres(wireLength())+'</output></div><div class="segments" role="group" aria-label="Число отрезков">'+selector([2,4,8,16,32],parts,'parts')+'</div></div>';
 else if(field)instrument='<div class="field-readings"><output id="live-work"></output><output id="live-flux"></output></div>';
 else instrument='<label class="answer-entry"><span class="answer-text">'+(q.label||'Ответ')+'</span><input id="value" inputmode="'+(q.answer<0?'text':'decimal')+'" autocomplete="off" maxlength="32" aria-describedby="unit feedback"><span id="unit">'+txt(q.unit)+'</span></label>';
 const label=wire?'Проверить замер':field?'Проверить поле':'Проверить';
 return '<div class="calculus activity"><h3>'+q.action+'</h3><p>'+txt(q.task)+'</p>'+
  '<form id="trial">'+instrument+'<div class="trial-actions"><button class="submit" type="submit">'+label+'</button><button type="button" id="hint-button" aria-controls="hint" aria-expanded="'+s.help+'">'+(s.help?'Скрыть подсказку':'Подсказка')+'</button></div></form>'+
  '<p id="hint"'+(s.help?'':' hidden')+'>'+txt(q.hint)+'</p><p id="feedback" role="status" aria-live="polite" class="'+(s.solved?'confirmed':'')+'">'+txt(s.message)+'</p></div>'
}
function response(message,ok=false){
 const s=progress(active);
 s.message=message;s.solved=ok;
 $('feedback').classList.toggle('confirmed',ok);
 $('feedback').innerHTML=txt(message)
}
function verify(){
 const q=CourseInquiries[active],s=progress(active);
 if(active==='I1'){
  if(bend[1]!==1)return response('Сейчас высота дуги '+decimal(50*bend[1])+' см. Нажмите «Согнуть», чтобы вернуть высоту 50 см из условия.');
  if(wireLength()<=1.45)return response('Два отрезка короче 1,45 м. Но между ними и дугой ещё есть зазор. Добавьте точки на дуге и проверьте снова.');
  return response('Провода не хватит. Даже ломаная длиной '+metres(wireLength())+' длиннее запаса, а по дуге путь ещё длиннее. Объясните, почему теперь можно остановиться.',true)
 }
 if(active==='fieldIntegral'){
  const {work,flux}=projections();
  if(!s.first){
   if(Math.abs(work)>1e-9)return response('Пока есть проекция на путь. Сделайте поле перпендикулярным отрезку.');
   if(flux<0)return response('Работа обнулилась. Теперь направьте поле по нормали, чтобы поток стал положительным.');
   s.first=true;
   return response('Первое условие выполнено. Теперь поверните поле так, чтобы оно мешало движению и всё ещё давало положительный поток.')
  }
  if(work>=-1e-9||flux<=1e-9)return response(work>=-1e-9?'Нужна проекция против хода по пути. Сравните стрелку поля с синей стрелкой.':'Работа отрицательна. Сохраните её знак и направьте поле в полупространство, куда указывает нормаль.');
  return response('Оба условия выполнены. Поле направлено против хода по пути и имеет положительную проекцию на нормаль. Что изменится при развороте пути?',true)
 }
 const entry=$('value').value.trim().replace('−','-').replace(',','.');
 const fraction=entry.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))(?:\/(\d+(?:\.\d*)?|\.\d+))?$/);
 if(!fraction||Number(fraction[2])===0)return response('Введите число. Десятичную дробь можно записать через запятую или точку, обыкновенную через знак дроби.');
 const value=Number(fraction[1])/Number(fraction[2]||1);
 if(Math.abs(value-q.answer)>1e-8)return response(q.wrong);
 return response('Верно. '+q.why,true)
}
function projections(){
 const a=angle*Math.PI/180;
 return {work:sign*Math.cos(a),flux:normal*Math.sin(a)}
}
function updateVector(){
 const {work,flux}=projections();
 const value=(letter,x)=>letter+(Math.abs(Math.round(100*x)-100*x)<1e-8?' = ':' ≈ ')+decimal(x);
 $('live-work').textContent=value('Работа W',work);$('live-flux').textContent=value('Поток Φ',flux);
 $('measure').textContent=angle+'°';
 $('drawing').innerHTML=Geo.vector(angle,sign,normal);
 $('reverse').setAttribute('aria-pressed',sign<0);
 $('normal').setAttribute('aria-pressed',normal<0)
}
function updateModel(){
 const idx=sel[page],s=progress(active);
 if(page===4){
  updateVector();
  response(s.first?'Второй опыт. Получите $W<0$ и $\\Phi>0$.':'');
  return
 }
 if(page===1){$('drawing').innerHTML=Geo.radial(idx,radius);$('measure').textContent=radius;return}
 if(idx===1){
  const trial=Geo.wire(bend[1],parts);
  $('drawing').innerHTML=trial.html;
  $('wire-length').textContent=metres(trial.length);
  response('')
 }else $('drawing').innerHTML=Geo.domains(idx,bend[idx]);
 $('measure').textContent=decimal(bend[idx]);
 if(s.solution){$('applied').innerHTML=areaInfo(idx,domains[idx]);fit()}
}
function finalProblem(){
 return '<section class="retry synthesis-task"><h3>Один резервуар, три измерения</h3><p>Резервуар в форме нижней полусферы закрыт круглой горизонтальной крышкой. Как по полю скоростей найти циркуляцию по ободу, поток ротора через полусферическое дно и суммарный поток жидкости наружу через всю оболочку? Для каждой задачи укажите область и направление.</p>'+
 '<details><summary>Сравнить три способа</summary><p><strong>Грин.</strong> Для обхода обода против часовой стрелки, если смотреть сверху, интегрируйте вертикальную компоненту ротора по горизонтальной крышке.</p>'+
 '<p><strong>Стокс.</strong> Для потока ротора через дно с внешней нормалью обойдите обод по часовой стрелке, если смотреть сверху. Получится циркуляция из первой задачи с обратным знаком.</p>'+
 '<p><strong>Гаусс.</strong> Для потока самого поля через замкнутую оболочку с внешними нормалями интегрируйте дивергенцию по объёму резервуара. Во всех трёх случаях считаем поле гладким во всём резервуаре и его окрестности.</p></details></section>'
}
function nextProblem(){
 const index=CoursePath.findIndex(([key])=>key===active);
 return CoursePath[(index+1)%CoursePath.length][0]
}
function openProblem(id){
 if(id==='fieldIntegral')return study(4);
 for(const [p,list] of sets.entries()){
  const idx=list.findIndex((obj,i)=>obj.target===id||(p===0&&Concepts.slices[i]?.target===id));
  if(idx===-1)continue;
  sel[p]=idx;
  if(p===0&&idx in cuts)cuts[idx]=Concepts.slices[idx].target===id;
  if(p===2)split=true;
  study(p);return
 }
}
function draw(scrollUp=true){
 if(root.dataset.stage==='work')practiceSteps();
 const idx=sel[page],list=sets[page],o=page===0&&cuts[idx]?Concepts.slices[idx]:list?.[idx];
 active=o?.target||'fieldIntegral';
 const q=CourseInquiries[active],s=progress(active),pos=order.indexOf(page);
 root.dataset.stage=page;
 let html='<div class="question"><h2>'+q.title.replace(/\?$/, '<span class="punctuation">?</span>')+'</h2><p>'+txt(q.scene)+'</p></div>';
 if(list){
  html+='<div class="objects" style="--n:'+list.length+'" role="group" aria-label="Варианты">'+list.map((obj,j)=>'<button data-item="'+j+'" aria-pressed="'+(j===idx)+'">'+(obj.art?'<svg viewBox="-53 -46 106 92" aria-hidden="true">'+AtlasArt.plot(obj.art)+'</svg>':'')+'<span>'+obj.name+'</span><i>'+math(obj.sym)+'</i></button>').join('')+'</div>'
 }
 html+='<div class="plate'+(page===4?' vector-plate':'')+'">'+model(idx)+exercise(q,s)+'</div>'+reading(idx,o,q,s);
 if(page===3&&idx===2)html+=finalProblem();
 const [,topic,bridge]=CoursePath.find(([key])=>key===active);
 const next=bridge?'Далее · '+topic:topic;
 if(bridge)html+='<p class="bridge">'+bridge+'</p>';
 html+='<div class="course-foot"><button id="locate">'+icon('map')+'Показать на карте</button>'+(page<4?'<button id="course-limits">Пределы и сечения</button>':'')+'<button class="continue" id="continue">'+next+'</button></div>';
 root.innerHTML=html;
 if(page===4)updateVector();
 for(const el of $('steps').children){
  const n=+el.dataset.step;el.setAttribute('aria-current',n===page?'step':'false');el.classList.toggle('done',order.indexOf(n)<pos)
 }
 if(scrollUp){
  scroller.scrollTop=0;
  const step=$('steps').children[pos];$('steps').scrollLeft=step.offsetLeft-($('steps').clientWidth-step.clientWidth)/2
 }
 if($('value')){
  $('value').value=s.input;
  $('value').oninput=e=>{s.input=e.target.value;response('')}
 }
 $('trial').onsubmit=e=>{e.preventDefault();verify()};
 $('draft').open=!!s.draft;
 $('reflection').value=s.reflection||'';
 $('reflection').oninput=e=>{s.reflection=e.target.value};
 $('draft').ontoggle=e=>{s.draft=e.currentTarget.open};
 $('solution').ontoggle=e=>{
  s.solution=e.currentTarget.open;
  if(s.solution){
   if(page===0&&(idx===1||idx===3))$('applied').innerHTML=areaInfo(idx,o);
   fit()
  }
 };
 $('check').ontoggle=e=>{s.check=e.currentTarget.open};
 if($('adjust'))$('adjust').oninput=e=>{
  const v=Number(e.target.value);
  if(page===4)angle=v;
  else if(page===1)radius=v;
  else bend[idx]=v;
  updateModel()
 };
 fit();document.fonts.ready.then(fit)
}
function setMode(studying){
 window.Lab?.leaveStudio();
 document.body.classList.toggle('studying',studying);
 $('study-mode').setAttribute('aria-pressed',studying);
 $('sheet-mode').setAttribute('aria-pressed',!studying);
}
function hash(name){if(location.hash!=='#'+name)history.replaceState(null,'','#'+name)}
function study(n=page){
 page=n;setMode(true);draw();hash(chaptersById[n]);
}
function sheet(id){
 setMode(false);hash('atlas');CourseAtlas.open(id);
}
window.courseSheet=()=>sheet();
function practiceSteps(){
 $('steps').setAttribute('aria-label','От области к интегралу поля');
 $('steps').innerHTML=order.map((j,pos)=>'<button data-step="'+j+'"><span aria-hidden="true">'+String(pos+1).padStart(2,"0")+'</span>'+chapters[j][0]+'</button>').join('');
}
practiceSteps();
$('steps').onclick=e=>{const b=e.target.closest('[data-step]');if(b)study(+b.dataset.step)};
root.onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.item!=null){sel[page]=+b.dataset.item;draw(false);root.querySelector('[data-item][aria-pressed=true]').focus({preventScroll:true});return}
 if(b.id==='hint-button'){
  const s=progress(active);s.help=!s.help;
  $('hint').hidden=!s.help;b.setAttribute('aria-expanded',s.help);b.textContent=s.help?'Скрыть подсказку':'Подсказка';return
 }
 if(b.dataset.parts){
  parts=+b.dataset.parts;
  for(const el of root.querySelectorAll('[data-parts]'))el.setAttribute('aria-pressed',el===b);
  updateModel();return
 }
 if(b.id==='locate'){sheet(page===4?'final':page===0&&cuts[sel[0]]?Concepts.slices[sel[0]].target:sets[page][sel[page]].target);return}
 if(b.id==='course-limits'){
  const idx=sel[page];
  Lab.openEditor();
  const show=(source,extent,density='1',mode='xy',params={})=>GraphEditor.load([source],extent,(page===0&&cuts[idx]?Concepts.slices[idx]:sets[page][idx]).title,{density,slicing:true,mode,params:{...LabMath.parameters,...params}});
  if(page===0&&idx===2)return show(cuts[2]?'0<=x<=1; 0<=y<=x^2':'-1<=x<=1; -1<=y<=1',1.35);
  if((page===0&&idx===3)||(page===1&&idx===2))return show('-1<=x<=1; -1<=y<=1',1.35,'sqrt(1+k^2*(x^2+y^2))','xy',{k:page===0?bend[3]:.95});
  if(page===0&&idx===4)return show(cuts[4]?'x>=0; y>=0; z>=0; x+y+z<=1':'0<=x<=1; 0<=y<=1; 0<=z<=1',1.35,'1','xyz');
  if(page===1&&idx===1)return show('x^2+y^2<=R^2',2.5,'1','polar');
  if(page===1&&idx===3)return show('x^2+y^2<=R^2; 0<=z<=h',2.5,'1','cyl');
  if(page===3)return idx===2?show('x^2+y^2+z^2<=1',1.35,'3','sph'):show('x^2+y^2<=1',1.35,'2','polar');
  Sections.example(page===2?['triangle','sector','hemi','tetra'][idx]:page===1&&idx===4?'ball':'sector');return
 }
 if(b.id==='continue'){openProblem(nextProblem());return}
 if(b.dataset.cut){cuts[sel[0]]=b.dataset.cut==='yes';draw(false);return}
 if(b.id==='join-pieces'){split=!split;$('drawing').innerHTML=Geo.pieces(sel[page],split);b.textContent=split?'Соединить части':'Разделить снова';return}
 if(b.id==='reverse'){sign*=-1;updateModel();return}
 if(b.id==='normal'){normal*=-1;updateModel();return}
 if(b.dataset.limit||b.dataset.angle){const r=$('adjust');r.value=b.dataset.angle||r[b.dataset.limit];r.dispatchEvent(new Event('input'))}
};
$('brand').onclick=()=>study(0);
$('sheet-mode').onclick=()=>{
 if(document.body.classList.contains('studio')){
  setMode(false);hash('atlas');return
 }
 sheet(page===4?'final':undefined)
};
$('study-mode').onclick=()=>study();
window.addEventListener('atlas-choice',e=>{
 const id=e.detail;
 if(id==='fieldIntegral')page=4;
 else if(id==='ysec'||id==='tetra'){page=0;sel[0]=id==='ysec'?2:4;cuts[sel[0]]=true}
 else if(['green','stokes','gauss'].includes(id)){page=3;sel[3]=['green','stokes','gauss'].indexOf(id)}
 else if(id==='IS1'||id==='I1'||id==='one'||id==='triple'||id==='double'){page=0;sel[0]=domains.findIndex(n=>n.target===id);if(sel[0] in cuts)cuts[sel[0]]=false}
});
$('shortcuts').querySelector('[data-view="final"]').addEventListener('click',()=>page=4);
function initialize(){
 const hashValue=location.hash.slice(1);
 if(/^work\/\d+\/\d+$/.test(hashValue)||hashValue.startsWith('full/')){setMode(true);return}
 if(/^(editor$|sections$|example=|plot=)/.test(hashValue))return;
 if(hashValue==='atlas'){sheet();return}
 const i=chaptersById.indexOf(hashValue);page=i<0?0:i;
 setMode(true);draw()
}
window.addEventListener('hashchange',initialize);initialize();
})();
