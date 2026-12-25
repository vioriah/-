(()=>{
'use strict';
const $=id=>document.getElementById(id),I=ProblemIndex,body=document.body;
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const math=(s,display=true)=>katex.renderToString(s,{displayMode:display,trust:false,strict:'ignore',throwOnError:false,maxExpand:500,maxSize:20});
const icon=k=>'<svg class="ico" aria-hidden="true"><use href="#'+k+'"/></svg>';
const field=$('bk-input'),region=$('bk-region'),density=$('bk-density'),order=$('bk-order'),result=$('bk-result');
const note=t=>$('bk-note').textContent=t;
const cleanRow=r=>({id:String(r.id||'').slice(0,90),text:String(r.text||'').slice(0,3500),region:String(r.region||'').slice(0,550),density:String(r.density||'1').slice(0,200),mode:String(r.mode||'').slice(0,9),explicit:!!r.explicit,date:Number(r.date)||Date.now(),topic:Coursework.topics.some(t=>t.key===r.topic)?r.topic:'',solved:!!r.solved});
const key='atlas.bank.v1';
let source='ready',limit=35,loaded=[],current=null,answer=null,scene,manual=false,revision=0,ocr=null,worker=null,workerTimer=null,pdfPage=0,book='',lastId='',panelTask=null,rememberMode;
try{loaded=JSON.parse(localStorage.getItem(key)||'[]').map(cleanRow).filter(t=>t.text&&/^u[\w-]+$/.test(t.id))}catch{}
const viewer=PlotView($('bk-plot'),()=>scene||GraphEditor.make([]),()=>{});
const panels=BankDrawing(viewer,state=>{scene=state;viewer.draw()});
function store(){
 try{localStorage.setItem(key,JSON.stringify(loaded));return true}catch{note('Браузер не сохранил запись. Выгрузите свои задачи из банка.');return false}
}
function uid(){return 'u'+Date.now().toString(36)+Math.random().toString(36).slice(2,10)}
const asKey=t=>[I.key(t.text),I.key(t.region),I.key(t.density),t.mode].join('|');
function remember(data,solved){
 const prior=loaded.find(t=>asKey(t)===asKey(data))||loaded.find(t=>!t.solved&&t.id===lastId);
 const row=cleanRow({...data,id:prior?.id||uid(),topic:prior?.topic,solved});
 loaded=loaded.filter(t=>t.id!==row.id&&asKey(t)!==asKey(row));
 loaded.unshift(row);lastId=row.id;
 if(store())note(solved?'Разбор сохранён в «Моих задачах».':'Условие сохранено в «Моих задачах» для уточнения.');
 sources()
}
function enter(){
 if(!body.classList.contains('bank-on')){
  Lab.leaveStudio();
  rememberMode=document.querySelector('.modes [aria-pressed="true"]')?.id;
  CourseAtlas.clear();Sections.pause();
  $('hide-search').click();
  body.classList.add('bank-on');$('bank').hidden=false;
 }
 document.querySelectorAll('.modes button').forEach(b=>b.setAttribute('aria-pressed',b.id==='bank-mode'));
 if(!location.hash.startsWith('#bank'))history.replaceState(null,'','#bank')
}
function leave(){
 if(!body.classList.contains('bank-on'))return;
 resetAsync();body.classList.remove('bank-on');$('bank').hidden=true;$('bank-mode').setAttribute('aria-pressed','false');
 $(rememberMode==='study-mode'?'study-mode':'sheet-mode').setAttribute('aria-pressed','true');
 if(location.hash.startsWith('#bank'))history.replaceState(null,'','#atlas')
}
for(const id of ['sheet-mode','study-mode','brand','lab-mode'])$(id).addEventListener('click',leave,true);
const btn=(attr,name,cls='')=>'<button '+attr+' class="'+cls+'">'+name+'</button>';
const dir=BankDirectory,C=Coursework;
let lessonTab='all';
let group=null,expanded='',shelf='all',variant=0,returnY=0;
const pane=$('bank-content'),search=$('bk-find');
const sourceTabs=()=>[['ready','С разборами',dir.ready.length],['mine','Мои задачи',C.tasks.length+loaded.length],...['D','M'].map(k=>[k,I.names[k],dir.books[k].count])];
function sources(){
 $('bk-sources').innerHTML=sourceTabs().map(([id,label,n])=>btn('data-filter="'+id+'" aria-pressed="'+(id===source)+'"',label+' <small>'+n+'</small>')).join('')
}
function assignment(t){
 return '<select class="dir-assign" data-assign="'+esc(t.id)+'" aria-label="Тема контрольной для задачи '+esc(t.text.slice(0,55))+'"><option value="">Без темы КР</option>'+
 C.blocks.map(b=>'<optgroup label="КР '+b.no+'">'+b.topics.map(p=>'<option value="'+p.key+'"'+(p.key===t.topic?' selected':'')+'>КР '+b.no+' · '+p.title+'</option>').join('')+'</optgroup>').join('')+'</select>'
}
function row(t){
 const custom=t.text!=null,ref=t.ref,m=C.meta.get(t.id);
 const kind=custom?(t.solved?'С разбором':'Уточнить'):ref?(t.first?'К номерам':'Сборник'):'С разбором';
 const sub=custom?new Date(t.date).toLocaleDateString('ru-RU'):t.first?I.names[t.source]+' № '+t.first+(t.last!==t.first?'–'+t.last:''):I.label(t);
 const txt=custom?t.text:t.title;
 const query=ref&&t.first?'data-group="'+t.id+'"':'data-item="'+esc(t.id)+'"';
 const meta=esc(sub)+(m?'<small>Вариант '+m.variant+'</small>':'');
 return '<div class="bk-entry'+(custom?' dir-custom':'')+'">'+btn(query,'<span class="bk-meta">'+meta+'</span><strong>'+esc(txt)+'</strong><span class="bk-kind'+(kind==='С разбором'?' solved':'')+'">'+kind+'</span>','bk-row-link')+(custom?assignment(t)+btn('data-delete="'+esc(t.id)+'" aria-label="Удалить из банка"',icon('close'),'small'):'')+'</div>'
}
function catalog(filter=source,term='',scope=null,section='all',chapter='',scroll=0){
 enter();resetAsync();
 $('bk-catalog').hidden=false;$('bk-detail').hidden=true;$('bk-crumb').textContent='';
 source=filter;limit=35;lessonTab='all';group=scope;shelf=section;expanded=chapter;variant=0;
 search.value=term;sources();renderList();pane.scrollTop=scroll;
}
function backToList(){
 if($('bk-detail').hidden){catalog();return}
 resetAsync();$('bk-catalog').hidden=false;$('bk-detail').hidden=true;$('bk-crumb').textContent='';
 sources();renderList();pane.scrollTop=returnY
}
function renderList(){
 const q=I.norm(search.value).replace(/^(демидович|минорский)\s*/,'').replace(/^№\s*/,'');
 const book=dir.books[source];let summary,html;
 if(book){
  ({summary,html}=dir.textbook(source,q,group,expanded,row));
  const pdf=!location.hostname.endsWith('github.io')?'<a class="bk-book" href="'+bookURL(source)+'" target="_blank" rel="noopener">Открыть PDF</a>':btn('data-local="'+source+'"','Открыть свой PDF');
  summary='<div class="dir-toolbar"><div>'+summary+'</div>'+pdf+'</div>'
 }else if(source==='mine'){
  ({summary,html}=dir.mine(q,shelf,variant,loaded,row))
 }else{
  const groupOf=t=>t.source==='M'?'M':+t.number>=2113&&+t.number<=2400?'VII':'I';
  const rows=dir.ready.filter(t=>(q||lessonTab==='all'||groupOf(t)===lessonTab)&&dir.matches(I.label(t)+' '+t.title+' '+t.question,q));
  const solved=dir.ready.filter(t=>t.source==='D');
  summary='Демидович · '+solved.length+' из '+dir.books.D.count+' задач с разбором　 Минорский · '+(dir.ready.length-solved.length);
  if(!q)summary+='<div class="sl-variants sl-index">'+[['all','Все'],['VII','VII · Интегралы и поля'],['I','I · Введение в анализ'],['M','Минорский']].filter(([id])=>id==='all'||dir.ready.some(t=>groupOf(t)===id)).map(([id,title])=>btn('data-lessons="'+id+'" aria-pressed="'+(lessonTab===id)+'"',title)).join('')+'</div>';
  html=rows.slice(0,limit).map(row).join('')+(rows.length>limit?btn('data-next','Ещё задачи','bk-secondary'):'')
 }
 $('bk-files').hidden=source!=='mine'||shelf!=='saved'||!!q;
 $('bk-summary').innerHTML=summary;
 $('bk-list').innerHTML=html||'<div class="bk-empty">Ничего не найдено. Попробуйте другой номер или тему.'+btn('data-new','Ввести условие','bk-secondary')+'</div>';
 const hash='#bank'+(source==='ready'?'':'/'+source);
 if(location.hash!==hash)history.replaceState(null,'',hash)
}
function expandChapter(code,no){
 catalog(code,'',null,'all',no);
 const active=$('bk-list').querySelector('details[open]');
 if(active)active.scrollIntoView({block:'start'})
}
$('bk-list').addEventListener('toggle',e=>{
 const line=e.target;
 if(!line.dataset.chapter||search.value)return;
 if(!line.open){if(expanded===line.dataset.chapter)expanded='';return}
 expanded=line.dataset.chapter;
 for(const item of $('bk-list').querySelectorAll('details[open]'))if(item!==line)item.open=false;
 if(line.getBoundingClientRect().top<pane.getBoundingClientRect().top||line.querySelector('summary').getBoundingClientRect().bottom>pane.getBoundingClientRect().bottom-125)line.scrollIntoView({block:'start'})
},true);
$('bk-list').onchange=e=>{
 const id=e.target.dataset.assign,t=loaded.find(t=>t.id===id);
 if(!t)return;
 const old=t.topic;t.topic=e.target.value;
 if(!store()){t.topic=old;e.target.value=old||'';$('bk-summary').textContent='Не удалось сохранить тему в браузере.';return}
 if(shelf==='saved')$('bk-summary').innerHTML=dir.mine('',shelf,variant,loaded,row).summary;
 else renderList()
};
function contextLink(t){
 if(t.source==='B'){
  const m=C.meta.get(t.id);
  return btn('data-shelf="'+m.block.no+'"','Мои задачи · КР '+m.block.no,'dir-context')
 }
 const p=dir.path(t);
 return p?btn('data-part="'+p.key+'"','Глава '+p.chapter.no+' · § '+p.no+' · '+esc(p.title),'dir-context'):''
}
function suggestions(input,matches){
 const q=input.trim(),list=matches.slice(),extra=[];
 if(q){
  for(const t of I.search(q)){
   if(list.some(r=>r[0]==='task:'+t.id))continue;
   extra.push(['bank:'+(t.first?'group:':'')+t.id,(t.first?I.names[t.source]+' № '+t.first+'–'+t.last:I.label(t))+' · '+t.title,'var(--violet)',q])
  }
  for(const t of loaded.filter(t=>I.norm(t.text).includes(I.norm(q))).slice(0,4))extra.push(['bank:'+t.id,'Мои задачи · '+t.text.slice(0,84),'var(--clay)',q]);
  if(!/^\d+$/.test(q))extra.push(['bank:new','Разобрать задачу · '+q.slice(0,70),'var(--cobalt)',q])
 }
 const mathFirst=/[=≠≤≥<>∫∬∭^²³]|поток|решить|найти|производн|вычисл/i.test(q);
 if(mathFirst&&extra.length)list.unshift(extra.pop());
 list.splice(Math.min(3,list.length),0,...extra);
 list.unshift(...(!q?[['bank:photo','Распознать по фото','var(--ochre)','']]:[]));
 return list
}
function resetAsync(){
 revision++;ocr?.abort();ocr=null;worker?.terminate();worker=null;clearTimeout(workerTimer);
 $('bk-whole').disabled=false;$('bk-solve').disabled=false;$('ocr-progress').hidden=true;$('read-crop').disabled=false;
}
function clearOutput(){
 $('bk-plane').replaceChildren();$('bk-space').textContent='';
 answer=null;scene=null;$('bk-drawing').hidden=true;$('bk-keep').hidden=true;
 for(const k of ['bk-steps','bk-head','bk-similar'])$(k).replaceChildren();
 note('')
}
const examples=[
 ['Интеграл','∫_0^1 x² dx'],
 ['Производная','Производная x^2*sin(x)'],
 ['Сектор круга','Площадь области 0 <= y <= x; x^2+y^2 <= 4'],
 ['Двойной интеграл','∬_D (x+y) dx dy; D: x>=0; y>=0; x+y<=1'],
 ['Тело','Объём: x>=0; y>=0; z>=0; x+y+z<=2'],
 ['Поток','Поток F=(x,y,z) через сферу x^2+y^2+z^2=4'],
 ['Открытая поверхность','Поток F=(x,y,z) через поверхность z=x^2+y^2, 0<=x<=2, 0<=y<=1, нормаль вверх'],
 ['Ротор','rot F=(y-z,z-x,x-y)'],
 ['Уравнение','x² − 5x + 6 = 0']
];
$('bk-symbols').innerHTML=['∫','∬','∭','²','³','√','π','≤','≥','∞'].map((s,i)=>btn('data-symbol="'+i+'"',s)).join('');
$('bk-examples').innerHTML='<h3>Примеры ввода</h3>'+btn('data-demo',icon('camera')+'Пример с фото','bk-demo')+examples.map(([title],i)=>btn('data-sample="'+i+'"',title)).join('');
function intro(){
 $('bk-head').innerHTML='<div class="bk-welcome">'+icon('doc')+'<h2>Условие и решение</h2><p>Вставьте снимок или запишите задачу слева. Проверьте показатели степеней и пределы интегрирования, затем нажмите «Разобрать задачу».</p><p>Для области укажите неравенства через точку с запятой. Для потока задайте поле, поверхность и ориентацию.</p></div>';
}
function setText(text,opts){
 field.value=text;const p=opts||BankCalc.read(text);
 region.value=p.region||'';density.value=p.density||'1';order.value=p.mode||'';
 manual=!!p.explicit;$('bk-config').open=!!region.value&&!/поток|циркуляц/i.test(text);
}
function preview(){
 const out=$('bk-preview');
 out.replaceChildren();out.hidden=true;
 const source=field.value.trim();
 if(source.length>700||!source)return;
 const raw=source.replace(/(?:^|\s)№\s*\d{1,5}\.?/,'').replace(/^[А-ЯЁа-яё :]+/,'').trim();
 if(!/[xyz∫∬∭²³=≤≥^]/.test(raw)||/[а-яё]/i.test(raw))return;
 const tex=raw.replace(/∭/g,'\\iiint ').replace(/∬/g,'\\iint ').replace(/∫/g,'\\int ').replace(/\^(-?\d+(?:\.\d+)?)/g,'^{$1}').replace(/_(-?\d+)/g,'_{$1}')
 .replace(/²/g,'^{2}').replace(/³/g,'^{3}').replace(/<=|≤/g,'\\le ').replace(/>=|≥/g,'\\ge ').replace(/\*/g,'\\cdot ').replace(/−/g,'-').replace(/\b(pi|sin|cos|tan|ln|log)\b/g,'\\$1 ').replace(/√\(([^()]*)\)|sqrt\(([^()]*)\)/g,(_,a,b)=>'\\sqrt{'+(a||b)+'}').replace(/[;\n]+/g,',\\quad ');
 try{out.innerHTML=katex.renderToString(tex,{trust:false,strict:'ignore',maxExpand:200,maxSize:12});out.hidden=false}catch{}
}
function detail(text='',opts=null){
 if(!body.classList.contains('bank-on'))returnY=0;
 else if(!$('bk-catalog').hidden)returnY=pane.scrollTop;
 $('bk-detail').classList.remove('sl-reading');
 resetAsync();enter();lastId=opts?.id||'';panelTask=null;current=null;
 $('bk-detail').hidden=false;$('bk-catalog').hidden=true;$('bk-crumb').textContent='Редактор';
 $('bk-photo').hidden=$('bk-source').hidden=true;
 $('bk-source').replaceChildren();$('bk-pages').hidden=true;$('ocr-note').textContent='';
 $('bank-content').scrollTop=0;result.scrollTop=0;document.querySelector('.bk-panel').scrollTop=0;
 $('bk-upload').hidden=$('bk-whole').hidden=true;$('bk-tip').textContent='Выделите одну задачу';
 setText(text,opts);preview();clearOutput();intro()
}
function open(id,text=''){
 if(id==='new'){detail(text);field.focus();return}
 if(id==='photo'){
  detail();$('bk-upload').hidden=false;
  $('bk-upload').focus({preventScroll:true});return
 }
 if(id==='mine'){catalog('mine');return}
 const custom=loaded.find(t=>t.id===id);
 if(custom){if(!body.matches('.bank-on')){source='mine';shelf='saved';search.value=''}detail(custom.text,custom);if(custom.solved)analyze(false);else note('Уточните запись перед разбором.');return}
 if(id.startsWith('group:')){const t=I.allSections.find(v=>v.id===id.slice(6));if(t)catalog(t.source,'',t);return}
 const t=I.get(id);if(!t)return;
 if(!body.matches('.bank-on')){
  source=t.source==='B'?'mine':t.source;shelf=t.source==='B'?String(C.meta.get(t.id).block.no):'all';
  group=dir.path(t);expanded=group?.chapter.no||'';variant=0;search.value=''
 }
 if(t.ref){loadPage(t);return}
 detail(t.question);showKnown(t,false)
}
function showSimilar(text,data,t){
 const {similar:related,reason}=I.match(text,data,t?.id);
 $('bk-similar').innerHTML='<h3>Похожие задачи</h3>'+(related.length?(t?'':'<p>'+esc(reason)+'</p>')+related.map(row).join(''):'<p>Близких задач в указателях двух сборников не найдено.</p>')
}
function showGraph(data){
 answer=data;$('bk-drawing').hidden=true;
 try{
  if(!data?.expressions?.length)return;
  scene=Object.assign(GraphEditor.make(data.expressions,data.range||3.2),data.options||{});
  scene.dim=GraphEditor.get3d(scene)?3:2;
  scene.drawings=scene.rows.map(row=>({color:row.color,geo:LabMath.geometry(LabMath.compile(row.value),scene)}));
  $('bk-drawing').hidden=false;panels.bind(data,scene)
 }catch{note('Откройте формулы в редакторе и проверьте параметры чертежа.')}
}
function header(name,title){
 $('bk-head').innerHTML='<div class="bk-meta">'+esc(name)+'</div><h2>'+esc(title)+'</h2>';
 result.scrollTop=0
}
function stepHtml(step,i){
 return '<section class="bk-step"><b>'+(i+1)+'</b><div><h3>'+esc(step.title)+'</h3>'+(step.body?'<p>'+esc(step.body)+'</p>':'')+(step.tex?'<div class="bk-math">'+math(step.tex)+'</div>':'')+'</div></section>'
}
function showKnown(t,initial=true){
 panelTask=t;current=field.value;
 $('bk-crumb').textContent=I.label(t);header(I.label(t),t.title);
 $('bk-head').insertAdjacentHTML('beforeend',contextLink(t));
 const S=TaskSolutions,r=S.records[t.id];
 const data={...t,options:{...Sections.taskOptions(t.id),...C.drawingMode(t.id,source==='mine'?shelf:'')}};
 const head=$('bk-head'),steps=$('bk-steps');
 $('bk-detail').classList.add('sl-reading');
 const url='#bank/task/'+encodeURIComponent(t.id);
 if(location.hash!==url)history.replaceState(null,'',url);
 head.insertAdjacentHTML('beforeend',S.prompt(r)+'<div class="sl-actions">'+S.toggleButton()+
  btn('data-edit-question="'+t.id+'"','Редактировать условие','bk-secondary')+'</div><div class="sl-principles"></div>');
 S.toggle(head.querySelector('.sl-toggle'),on=>{
  head.querySelector('.sl-principles').innerHTML=on?S.formulas(r.formulas):'';
  steps.innerHTML=on?S.solution(r)+(t.tags?.length?btn('data-lab="'+t.id+'"','Материалы под картой','bk-secondary'):''):'';
  $('bk-plane').replaceChildren();$('bk-space').textContent='';$('bk-drawing').hidden=true;
  if(!on)return;
  LessonFigure.variants(head.querySelector('.sl-principles'),data,task=>{
   $('bk-plane').replaceChildren();$('bk-space').textContent='';
   showGraph(task);
   if(!scene||$('bk-drawing').hidden)return;
   const plane=LessonFigure.projected(task,scene);
   if(plane){
    LessonFigure.mount($('bk-plane'),plane,'Проекция на Oxy');
    $('bk-space').textContent='В пространстве'
   }
  })
 },initial);
 showSimilar(t.question,t,t)
}
function presented(data){
 header('Решение',data.title);showGraph(data);
 const steps=data.steps.at(-1)?.title==='Ответ'?data.steps.slice(0,-1):data.steps;
 $('bk-steps').innerHTML=steps.map(stepHtml).join('')+
  '<div class="bk-answer"><h3>Ответ</h3>'+(data.answerTex?'<div class="bk-math">'+math(data.answerTex)+'</div>':'')+(!data.answerTex&&data.answer?'<p>'+esc(data.answer)+'</p>':'')+'</div>';
 showSimilar(field.value,data)
}
function analyze(save=true){
 const text=field.value.trim();
 if(!text&&!region.value.trim()){note('Введите выражение или выберите снимок.');field.focus();return}
 resetAsync();clearOutput();
 const existing=!manual&&(panelTask&&current===text?panelTask:I.match(text).exact);
 if(existing){
  if(existing.ref){loadPage(existing);return}
  if(!region.value&&field.value.trim()!==existing.question&&/^[а-яёdm.\d№ :]+$/i.test(text)&&photo.hidden)setText(existing.question);
  preview();showKnown(existing);land();return
 }
 const refs=I.refs(text);
 if(!manual&&refs.length&&/^(?:(?:задача|№)\s*)?\d+\.?$/i.test(text)){
  header('Выберите сборник','Номер есть в двух книгах');
  $('bk-steps').innerHTML=refs.map(row).join('');land();return
 }
 const input={text:text||region.value,region:region.value.trim(),density:density.value.trim(),mode:order.value,explicit:manual};
 const token=revision;
 const finish=(data,error)=>{
  if(token!==revision)return;
  resetAsync();
  const match=I.match(text,data);
  if(save&&(!match.exact||manual)){
   const keep=$('bk-keep');
   if(!match.similar.length||lastId||loaded.some(t=>asKey(t)===asKey(input)))remember(input,!!data);
   else{
    keep.hidden=false;keep.onclick=()=>{remember(input,!!data);keep.hidden=true};
    note('В сборниках есть похожие задачи. Своё условие можно сохранить отдельно.')
   }
  }
  if(data)presented(data);
  else{
   header('Проверьте условие','Требуется уточнение');
   $('bk-steps').innerHTML='<p>'+esc(error||'Этот тип задачи пока не поддерживается.')+'</p><p>Проверьте знаки и скобки или выберите один из примеров ввода. Неполный расчёт не считается решением.</p>';
   if(refs.length)$('bk-steps').innerHTML+='<h3>Номера из условия</h3>'+refs.map(row).join('');
   showSimilar(text,null)
  }
  land()
 };
 $('bk-solve').disabled=true;header('Разбор задачи','Вычисляем…');
 try{
  worker=new Worker('bank-worker.js?v=9');
  worker.onmessage=e=>finish(e.data.data,e.data.error);
  worker.onerror=()=>finish(null,'Модуль вычислений не загрузился. Повторите попытку после обновления страницы.');
  workerTimer=setTimeout(()=>finish(null,'Не удалось завершить вычисление за 25 секунд. Попробуйте уточнить область.'),25000);
  worker.postMessage(input)
 }catch{finish(null,'Для вычислений нужен браузер с поддержкой Web Workers.')}
}
function land(){
 result.scrollTop=0;
 if(innerWidth<801)result.scrollIntoView({block:'start',behavior:'smooth'})
}

// A photo, or a page from the private book, is cropped locally before OCR.
const photo=$('bk-photo'),frame=$('crop-frame'),canvas=$('bk-scan'),progress=$('ocr-progress'),status=$('ocr-note');
const bookURL=code=>'books/'+(code==='M'?'minorsky':'demidovich')+'.pdf';
const manuals={},pdfs={};
let selected,origin,pageTask,bookFile,bookSelection;
function frameBounds(bounds){
 selected=bounds;
 frame.hidden=false;
 ['left','top','width','height'].forEach((k,i)=>frame.style[k]=bounds[i]*100+'%');
}
function focusPage(sheet,box){
 const whole=$('bk-whole');
 let zoom=!!box;
 whole.hidden=!box;
 const draw=()=>{
  displayImage(sheet);
  if(!box)return;
  whole.textContent=zoom?'Вся страница':'К номеру';
  $('bk-tip').textContent='';
  if(zoom){
   const [,left,top,w,h]=box;
   const dx=Math.max(0,Math.floor(sheet.width*left)),dy=Math.max(0,Math.floor(sheet.height*top));
   canvas.width=Math.min(sheet.width-dx,Math.ceil(sheet.width*w));
   canvas.height=Math.min(sheet.height-dy,Math.ceil(sheet.height*h));
   canvas.getContext('2d').drawImage(sheet,-dx,-dy);
   bookSelection=pageTask;
   $('read-crop').textContent='Распознать задачу';
   status.textContent='Проверьте, что в кадре всё условие. Выделение можно изменить на полной странице.';
  }else{
   frameBounds(box.slice(1));$('read-crop').textContent='Распознать фрагмент';
   status.textContent='Выделите нужную часть страницы мышью или пальцем.';
  }
 };
 whole.onclick=()=>{zoom=!zoom;draw()};draw()
}
function point(e){
 const r=canvas.getBoundingClientRect();
 return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))]
}
function clearCrop(){frame.hidden=true;origin=selected=null;$('read-crop').textContent='Распознать'}
canvas.onpointerdown=e=>{
 if(e.button!==0)return;
 canvas.setPointerCapture(e.pointerId);clearCrop();origin=point(e)
};
canvas.onpointermove=e=>{
 if(!origin)return;
 const [x,y]=point(e),[a,b]=origin;
 selected=[Math.min(x,a),Math.min(y,b),Math.abs(a-x),Math.abs(b-y)];
 frame.hidden=false;
 ['left','top','width','height'].forEach((k,i)=>frame.style[k]=selected[i]*100+'%')
};
canvas.onpointerup=canvas.onpointercancel=()=>{
 origin=null;
 if(!selected||selected[2]<.025||selected[3]<.01)clearCrop();
 else $('read-crop').textContent='Распознать фрагмент'
};
function displayImage(src){
 canvas.width=src.width;canvas.height=src.height;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(src,0,0);
 clearCrop();bookSelection=null;$('bk-crop').hidden=false
}
async function recognize(){
 resetAsync();
 const token=revision;ocr=new AbortController();
 const [left,top,w,h]=selected||[0,0,1,1];
 progress.hidden=false;progress.value=0;$('read-crop').disabled=true;$('bk-whole').disabled=true;$('bk-solve').disabled=true;
 status.textContent='Читаем условие…';
 try{
  const copy=document.createElement('canvas');copy.width=Math.round(canvas.width*w);copy.height=Math.round(canvas.height*h);
  copy.getContext('2d').drawImage(canvas,-Math.round(left*canvas.width),-Math.round(top*canvas.height));
  const blob=await new Promise(r=>copy.toBlob(r));
  if(token!==revision)return;
  const str=await PhotoOCR.read(blob,(p,s)=>{if(token===revision){progress.value=p;status.textContent=s}},ocr.signal);
  if(token!==revision)return;
  clearOutput();panelTask=null;current=null;setText(str.slice(0,3500));preview();
  status.textContent='Проверьте знаки, степени и пределы перед разбором.';
  const source=!selected&&bookSelection;
  const refs=source?[I.get(source.id)]:I.refs(str);
  const found=I.match(str);
  if(!source&&found.exact&&!refs.some(t=>t.id===found.exact.id))refs.unshift(found.exact);
  if(source&&!refs[0].ref&&String(I.number(str))===String(source.number)){
   panelTask=refs[0];current=field.value.trim();
   status.textContent='Для этого номера есть готовый разбор. Измените запись, чтобы решить свой вариант.';
  }
  header('Снимок прочитан','Проверьте условие');
  $('bk-steps').innerHTML='<p class="bk-transcript">'+esc(str)+'</p>'+
   (refs.length?'<h3>Возможные совпадения по номеру</h3>'+refs.map(row).join(''):'')+
   '<p>Исправьте неточности в редакторе выражения и нажмите «Разобрать задачу».</p>';
  field.focus({preventScroll:true});field.scrollIntoView({block:'center',behavior:'smooth'})
 }catch(e){if(token===revision)status.textContent=e.message}
 finally{if(token===revision){progress.hidden=true;$('bk-whole').disabled=false;$('read-crop').disabled=false;$('bk-solve').disabled=false;ocr=null}}
}
async function startPhoto(file){
 if(!file)return;
 detail();const token=revision;
 photo.hidden=false;$('photo-title').textContent='Снимок';$('bk-crop').hidden=true;
 status.textContent='Подготовка снимка…';$('read-crop').disabled=true;
 try{
  if(file.size>35*1024*1024)throw Error('Выберите снимок до 35 МБ.');
  const pic=await createImageBitmap(file);
  if(token!==revision){pic.close();return}
  const ratio=Math.min(1,3200/Math.max(pic.width,pic.height));
  const tmp=document.createElement('canvas');tmp.width=pic.width*ratio;tmp.height=pic.height*ratio;
  tmp.getContext('2d').drawImage(pic,0,0,tmp.width,tmp.height);pic.close();displayImage(tmp);await recognize()
 }catch(e){status.textContent='Не получилось открыть изображение. Подойдёт снимок JPG, PNG или WebP до 35 МБ.'}
}
function pickPDF(code){bookFile=code;$('load-textbook').click()}
async function loadPage(t,page){
 const box=window.ExerciseLocations?.[t.source]?.[parseInt(t.number)];
 page=page??box?.[0]??t.page;
 detail();pageTask=t;book=t.source;pdfPage=page;
 const token=revision,code=book;
 const label=I.label(t);$('bk-crumb').textContent=label;
 header(label,t.title);$('bk-head').insertAdjacentHTML('beforeend',contextLink(t));showSimilar(t.title,t,t);
 $('bk-source').hidden=false;
 $('bk-source').innerHTML='<strong>'+esc(label)+'</strong>'+btn('data-part="'+dir.path(t).key+'"','К параграфу');
 const known=I.get(t.id);
 $('bk-steps').innerHTML=(known&&!known.ref?btn('data-item="'+known.id+'"','Открыть готовый разбор','bk-primary'):'')+
  (box?.[0]===page?'<p>Проверьте фрагмент слева и нажмите «Распознать задачу». Если условие начинается выше, откройте всю страницу и выделите его целиком.</p>':
  '<p>Выделите условие на странице и нажмите «Распознать фрагмент». При необходимости захватите и общую формулировку перед группой задач.</p>');
 if(location.hostname.endsWith('github.io')&&!manuals[code]){
  $('bk-steps').querySelector('p')?.remove();
  $('bk-steps').innerHTML+='<p>В публичной версии есть указатель по номерам и темам. Для просмотра страницы выберите свой PDF этого издания. Файл останется в браузере.</p>'+btn('data-local="'+code+'"','Выбрать PDF','bk-secondary');
  return
 }
 photo.hidden=false;$('bk-crop').hidden=true;$('bk-pages').hidden=false;
 $('bk-pages').replaceChildren();$('photo-title').textContent='Страница '+page;
 status.textContent='Открываем страницу…';$('read-crop').disabled=true;
 try{
  const reader=await import('./reader/pdf.js');
  reader.GlobalWorkerOptions.workerSrc=new URL('./reader/pdf.worker.js',document.baseURI).href;
  if(!pdfs[code]){
   const cfg=manuals[code]?{data:new Uint8Array(await manuals[code].arrayBuffer())}:{url:bookURL(code)};
   pdfs[code]=reader.getDocument({...cfg,isEvalSupported:false,disableAutoFetch:true,disableStream:true}).promise;
  }
  const doc=await pdfs[code];
  if(token!==revision)return;
  const p=Math.max(1,Math.min(doc.numPages,page));pdfPage=p;
  const sheet=await doc.getPage(p);
  const vp=sheet.getViewport({scale:1760/sheet.getViewport({scale:1}).width});
  const target=document.createElement('canvas');target.width=Math.ceil(vp.width);target.height=Math.ceil(vp.height);
  await sheet.render({canvasContext:target.getContext('2d'),viewport:vp}).promise;
  if(token!==revision)return;
  $('photo-title').textContent=I.names[code]+' · PDF';
  $('bk-pages').innerHTML=btn('data-jump="-1" aria-label="Предыдущая страница" '+(p<=1?'disabled':''),'‹')+'<input aria-label="Страница сборника" id="page-number" type="number" min="1" max="'+doc.numPages+'" value="'+p+'"> / '+doc.numPages+btn('data-jump="1" aria-label="Следующая страница" '+(p>=doc.numPages?'disabled':''),'›')+(manuals[code]?'':'<a href="'+bookURL(code)+'#page='+p+'" target="_blank" rel="noopener">Открыть PDF</a>');
  $('page-number').onchange=e=>loadPage(t,Number(e.target.value)||p);
  $('read-crop').disabled=false;status.textContent=I.books[code].approx?'Номер страницы ориентировочный. Проверьте соседние страницы.':'';
  focusPage(target,box?.[0]===p?box:null);
  if(t.id==='D2388')status.textContent='В этом издании после № 2387 идёт № 2389. Уточните номер или вставьте своё условие.';
  sheet.cleanup()
 }catch(err){
  if(token!==revision)return;
  delete pdfs[code];status.textContent='Не удалось прочитать страницу. Откройте PDF отдельно или загрузите свою копию.';
  $('bk-pages').innerHTML=btn('data-local="'+code+'"','Выбрать PDF')+(manuals[code]?'':'<a href="'+bookURL(code)+'#page='+page+'" target="_blank" rel="noopener">Открыть PDF</a>')
 }
}
$('read-crop').onclick=recognize;
$('photo-close').onclick=()=>{resetAsync();photo.hidden=true;canvas.width=canvas.height=1;field.focus()};
$('scan-file').onchange=e=>{startPhoto(e.target.files[0]);e.target.value=''};
$('load-textbook').onchange=e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 manuals[bookFile]=f;delete pdfs[bookFile];
 loadPage(pageTask?.source===bookFile?pageTask:I.reference(bookFile,1))
};
$('camera-search').onclick=$('bench-scan').onclick=()=>open('photo');
$('bk-upload').onclick=()=>$('scan-file').click();
document.addEventListener('paste',e=>{
 const f=[...e.clipboardData.files].find(f=>f.type.startsWith('image/'));
 if(f&&!document.querySelector('dialog[open]')){e.preventDefault();startPhoto(f)}
});
for(const area of [$('finder'),$('bank')]){
 area.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()});
 area.addEventListener('drop',e=>{
  if(!e.dataTransfer.files.length)return;
  e.preventDefault();startPhoto(e.dataTransfer.files[0])
 })
}
$('bank-mode').onclick=()=>catalog();$('bank-home').onclick=backToList;
$('bk-find').oninput=()=>{limit=35;renderList()};
$('bk-solve').onclick=()=>analyze();
$('bk-to-plot').onclick=()=>{
 if(!answer)return;
 const v=panels.selected()||answer;
 leave();Lab.openEditor();GraphEditor.load(v.expressions,v.range||3.2,v.title,v.options||{});
 $('return-solution').hidden=false
};
const ret=document.createElement('button');ret.id='return-solution';ret.textContent='К разбору';ret.hidden=true;
$('node-title').after(ret);
ret.onclick=()=>{ret.hidden=true;enter();land();viewer.draw()};
document.addEventListener('click',e=>{
 if(e.target.closest('#bk-to-plot,#return-solution,#lab-mode')||body.matches('.studio')&&e.target.closest('#sheet-mode'))return;
 if(e.target.closest('.modes,#close-bench,#brand,#choices,#bank'))ret.hidden=true
},true);
window.addEventListener('clear-node',()=>{ret.hidden=true});
function invalidate(){
 resetAsync();panelTask=null;current=null;
 clearOutput();intro();
 if(!panelTask&&photo.hidden)$('bk-source').hidden=true;
 if(!manual){const r=BankCalc.read(field.value);region.value=r.region;density.value=r.density;order.value=r.mode||''}
}
field.oninput=()=>{manual=false;invalidate();preview();if(region.value&&!/поток|циркуляц/i.test(field.value))$('bk-config').open=true};
for(const el of [region,density,order])el.oninput=()=>{manual=true;invalidate()};
field.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();analyze()}};
$('bank').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.lessons){lessonTab=d.lessons;limit=35;renderList()}
 else if(d.practice){
  const on=b.getAttribute('aria-expanded')!=='true',r=TaskSolutions.records[d.practice];
  b.setAttribute('aria-expanded',String(on));b.textContent=on?'Скрыть разбор':'Разобрать задачу';
  b.nextElementSibling.innerHTML=on?TaskSolutions.formulas(r.formulas)+TaskSolutions.solution(r):''
 }
 else if(d.editQuestion){
  const t=I.get(d.editQuestion);
  detail(t.question);panelTask=t;current=field.value;field.focus();
  history.replaceState(null,'','#bank')
 }
 else if('demo'in d){
  b.disabled=true;
  fetch('./ocr/sector-example.png').then(r=>r.blob()).then(startPhoto).catch(()=>note('Не удалось открыть пример.')).finally(()=>b.disabled=false)
 }
 else if('photo'in d){if($('bk-detail').hidden||$('bk-upload').hidden)open('photo');else $('scan-file').click()}
 else if('new'in d)open('new');
 else if(d.part){const p=dir.parts.get(d.part);if(p)catalog(p.source,'',p,'all',p.chapter.no)}
 else if(d.expand)expandChapter(source,d.expand);
 else if(d.shelf)catalog('mine','',null,d.shelf);
 else if(d.variant!==undefined){variant=Number(d.variant);renderList()}
 else if(d.filter)catalog(d.filter);
 else if(d.item)open(d.item);
 else if(d.original)loadPage(I.reference(d.original[0],+d.original.slice(1)));
 else if(d.group){const g=I.allSections.find(s=>s.id===d.group);if(g)catalog(g.source,'',g)}
 else if('next'in d){limit+=45;renderList()}
 else if(d.lab){leave();Lab.openProblem(d.lab)}
 else if(d.jump)loadPage(pageTask,pdfPage+Number(d.jump));
 else if(d.local)pickPDF(d.local);
 else if(d.sample){detail(examples[+d.sample][1]);field.focus()}
 else if(d.symbol){
  const s=b.textContent;field.setRangeText(s,field.selectionStart,field.selectionEnd,'end');field.focus();field.oninput()
 }else if(d.delete){
  const removed=loaded.find(t=>t.id===d.delete);if(!removed)return;
  loaded=loaded.filter(t=>t!==removed);store();sources();renderList();
  const undo=document.createElement('button');undo.textContent='Вернуть удалённую задачу';undo.onclick=()=>{loaded.unshift(removed);store();catalog('mine','',null,'saved')};
  $('bk-summary').append(undo)
 }
};
$('export-bk').onclick=()=>{
 const a=document.createElement('a');a.download='mat-analyz-bank.json';
 a.href=URL.createObjectURL(new Blob([JSON.stringify({format:key,tasks:loaded},null,2)],{type:'application/json'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
};
$('import-bk').onclick=()=>$('import-notes').click();
$('import-notes').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{
  if(file.size>5e6)throw Error();
  const data=JSON.parse(await file.text());
  if(data.format!==key||!Array.isArray(data.tasks))throw Error();
  const used=new Set(loaded.map(asKey)),pending=[];
  for(const row of data.tasks){
   const rec=cleanRow(row);if(!rec.text||used.has(asKey(rec)))continue;
   used.add(asKey(rec));pending.push({...rec,id:uid()})
  }
  loaded.unshift(...pending);const ok=store();catalog('mine','',null,'saved');
  $('bk-summary').append(document.createTextNode(ok?'Добавлено задач · '+pending.length:'Недостаточно места в браузере. Выгрузите банк в файл.'))
 }catch{$('bk-summary').textContent='Выберите файл JSON, выгруженный из банка задач.'}
};
window.Bank={open,leave,suggestions};
function route(){
 const targetId=location.hash.match(/^#bank\/task\/([A-Za-z0-9%.]+)$/);
 if(targetId){
  const t=Problems.find(x=>encodeURIComponent(x.id)===targetId[1]);
  if(t){open(t.id);return}
 }
 if(location.hash==='#bank/practice'||location.hash==='#bank/terms'){
  const topic=C.topics.find(t=>t.resource?.[1].endsWith(location.hash.slice(6)));
  if(topic){catalog('mine','',null,topic.key);return}
 }
 const target=location.hash.match(/^#bank(?:\/(mine|D|M))?$/);
 if(target)catalog(target[1]||'ready');else leave()
}
window.addEventListener('hashchange',route);route();
})();
