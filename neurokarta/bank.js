(()=>{
'use strict';
const $=id=>document.getElementById(id),I=ProblemIndex,body=document.body;
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const math=(s,display=true)=>katex.renderToString(s,{displayMode:display,trust:false,strict:'ignore',throwOnError:false,maxExpand:500,maxSize:20});
const icon=k=>'<svg class="ico" aria-hidden="true"><use href="#'+k+'"/></svg>';
const field=$('bk-input'),region=$('bk-region'),density=$('bk-density'),order=$('bk-order'),result=$('bk-result');
const note=t=>$('bk-note').textContent=t;
const cleanRow=r=>({id:String(r.id||'').slice(0,90),text:String(r.text||'').slice(0,3500),region:String(r.region||'').slice(0,550),density:String(r.density||'1').slice(0,200),mode:String(r.mode||'').slice(0,9),explicit:!!r.explicit,date:Number(r.date)||Date.now(),solved:!!r.solved});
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
 const row=cleanRow({...data,id:prior?.id||uid(),solved});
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
function sources(){
 $('bk-sources').innerHTML=[['ready','С разборами',Problems.length],['mine','Мои задачи',loaded.length],...['D','M'].map(k=>[k,I.names[k],I.books[k].count])].map(([id,label,n])=>btn('data-filter="'+id+'" aria-pressed="'+(id===source)+'"',label+' <small>'+n+'</small>')).join('')
}
function row(t){
 const custom=t.text!=null,ref=t.ref;
 const kind=custom?(t.solved?'С разбором':'Уточнить'):ref?'Сборник':'С разбором';
 const sub=custom?new Date(t.date).toLocaleDateString('ru-RU'):t.first?I.names[t.source]+' № '+t.first+(t.last!==t.first?'–'+t.last:''):I.label(t);
 const txt=custom?t.text:t.title;
 const query=ref&&t.first?'data-group="'+t.id+'"':'data-item="'+esc(t.id)+'"';
 return '<div class="bk-entry">'+btn(query,'<span class="bk-meta">'+esc(sub)+'</span><strong>'+esc(txt)+'</strong><span class="bk-kind'+(kind==='С разбором'?' solved':'')+'">'+kind+'</span>','bk-row-link')+(custom?btn('data-delete="'+esc(t.id)+'" aria-label="Удалить из банка"',icon('close'),'small'):'')+'</div>'
}
let group=null;
function catalog(filter=source,term='',scope=null){
 enter();resetAsync();
 $('bk-catalog').hidden=false;$('bk-detail').hidden=true;$('bk-crumb').textContent='';
 source=filter;limit=35;group=scope;$('bk-find').value=term;sources();renderList();$('bank-content').scrollTop=0;
}
function renderList(){
 const q=I.norm($('bk-find').value).replace(/^(демидович|минорский)\s*/,'').replace(/^№\s*/,'');
 const book=I.books[source];let rows=[],sub='';
 if(book){
  const numeric=/^\d{1,4}$/.test(q);
  if(group&&!q){
   rows=Array.from({length:group.last-group.first+1},(_,i)=>I.get(source+(group.first+i)));
   sub=btn('data-filter="'+source+'"','Все разделы')+' · '+esc(group.title)
  }else if(numeric){
   const item=I.get(source+q);if(item)rows=[item];
   sub='Поиск по номеру'
  }else{
   const test=t=>I.norm(t).includes(q);
   rows=I.allSections.filter(t=>t.source===source&&test(t.title));
   if(q.length>=3){
    const certain=Problems.filter(p=>p.source===source&&test(p.title+' '+p.question));
    const more=Object.entries(book.keywords||{}).filter(([,kw])=>test(kw)).map(([n])=>I.get(source+n)).filter(t=>t?.ref);
    rows=[...certain,...more,...rows]
   }
   sub='Разделы сборника · '+book.count+' задач'+(book.approx?' · страницы указаны ориентировочно':'')
  }
  if(!location.hostname.endsWith('github.io'))sub+=' '+('<a class="bk-book" href="'+bookURL(source)+'" target="_blank" rel="noopener">Открыть PDF</a>');
  else sub+=' '+btn('data-local="'+source+'"','Открыть свой PDF')
 }else{
  rows=(source==='mine'?loaded:Problems).filter(t=>q.split(/\s+/).every(w=>I.norm(t.text||I.label(t)+' '+t.title+' '+t.question).includes(w)));
  sub=source==='mine'?'Личный банк в этом браузере. Сохраняются условия и параметры, без фотографий.':'Задачи с решениями и интерактивными чертежами'
 }
 $('bk-files').hidden=source!=='mine';$('bk-summary').innerHTML=sub;
 $('bk-list').innerHTML=rows.length?rows.slice(0,limit).map(row).join('')+(rows.length>limit?btn('data-next','Ещё задачи','bk-secondary'):''):'<div class="bk-empty">'+(source==='mine'&&!q?'Здесь появятся ваши разборы новых задач.':'Ничего не найдено. Попробуйте другой номер или тему.')+btn('data-new','Ввести условие','bk-secondary')+'</div>';
}
function suggestions(input,matches){
 const q=input.trim(),list=matches.slice(),extra=[];
 if(q){
  for(const t of I.search(q)){
   if(list.some(r=>r[0]==='task:'+t.id))continue;
   extra.push(['bank:'+(t.first?'group:':'')+t.id,(t.first?I.names[t.source]+' № '+t.first+'–'+t.last:I.label(t))+' · '+t.title,'#007b6c',q])
  }
  for(const t of loaded.filter(t=>I.norm(t.text).includes(I.norm(q))).slice(0,4))extra.push(['bank:'+t.id,'Мои задачи · '+t.text.slice(0,84),'#8a55a2',q]);
  if(!/^\d+$/.test(q))extra.push(['bank:new','Разобрать задачу · '+q.slice(0,70),'#206e9a',q])
 }
 const mathFirst=/[=≠≤≥<>∫∬∭^²³]|поток|решить|найти|производн|вычисл/i.test(q);
 if(mathFirst&&extra.length)list.unshift(extra.pop());
 list.splice(Math.min(3,list.length),0,...extra);
 list.unshift(...(!q?[['bank:photo','Распознать по фото','#00766a','']]:[]));
 return list
}
function resetAsync(){
 revision++;ocr?.abort();ocr=null;worker?.terminate();worker=null;clearTimeout(workerTimer);
 $('bk-whole').disabled=false;$('bk-solve').disabled=false;$('ocr-progress').hidden=true;$('read-crop').disabled=false;
}
function clearOutput(){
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
 if(custom){detail(custom.text,custom);if(custom.solved)analyze(false);else note('Уточните запись перед разбором.');return}
 if(id.startsWith('group:')){const t=I.allSections.find(v=>v.id===id.slice(6));if(t)catalog(t.source,'',t);return}
 const t=I.get(id);if(!t)return;
 if(t.ref){loadPage(t);return}
 detail(t.question);showKnown(t)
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
function showKnown(t){
 panelTask=t;current=field.value;
 $('bk-crumb').textContent=I.label(t);header(I.label(t),t.title);
 const scan=t.page>0&&t.source!=='M';
 const data={...t,options:Sections.taskOptions(t.id)};
 showGraph(data);
 $('bk-source').hidden=false;
 $('bk-source').innerHTML='<strong>'+esc(I.label(t))+'</strong>'+(t.source!=='B'?btn('data-original="'+t.source+parseInt(t.number)+'"','Страница сборника'):'');
 const steps=window.MinorSteps?.[t.id]||window.AreaSteps?.[t.id];
 $('bk-steps').innerHTML=(steps?steps.map(stepHtml).join(''):(t.hint?stepHtml({title:'С чего начать',body:t.hint},0):'')+
  (scan?'<h3>Ход решения и ответ</h3><img class="bk-plate" src="plates/p'+t.page+'.webp" alt="Подробный разбор">'+
    '<details><summary>Чертёж из решения</summary><img class="bk-plate" src="plates/m'+t.page+'.webp" alt="Чертёж"></details>':
    stepHtml({title:'Разбор и ответ',body:t.answer},1)))+
  btn('data-lab="'+t.id+'"','Материалы под картой','bk-secondary');
 showSimilar(t.question,t,t);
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
 header(label,t.title);showSimilar(t.title,t,t);
 $('bk-source').hidden=false;
 $('bk-source').innerHTML='<strong>'+esc(label)+'</strong>'+btn('data-filter="'+code+'"','К разделам');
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
$('bank-mode').onclick=()=>catalog();$('bank-home').onclick=()=>catalog();
$('bk-find').oninput=()=>{limit=35;group=null;renderList()};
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
 if('demo'in d){
  b.disabled=true;
  fetch('./ocr/sector-example.png').then(r=>r.blob()).then(startPhoto).catch(()=>note('Не удалось открыть пример.')).finally(()=>b.disabled=false)
 }
 else if('photo'in d){if($('bk-detail').hidden||$('bk-upload').hidden)open('photo');else $('scan-file').click()}
 else if('new'in d)open('new');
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
  const undo=document.createElement('button');undo.textContent='Вернуть удалённую задачу';undo.onclick=()=>{loaded.unshift(removed);store();catalog('mine')};
  $('bk-summary').replaceChildren(undo)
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
  loaded.unshift(...pending);const ok=store();catalog('mine');
  $('bk-summary').textContent=ok?'Добавлено задач · '+pending.length:'Недостаточно места в браузере. Выгрузите банк в файл.'
 }catch{$('bk-summary').textContent='Выберите файл JSON, выгруженный из банка задач.'}
};
window.Bank={open,leave,suggestions};
window.addEventListener('hashchange',()=>{if(location.hash==='#bank')catalog();else leave()});
if(location.hash==='#bank')catalog();
})();
