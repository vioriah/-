(()=>{
'use strict';
const $=id=>document.getElementById(id),bench=$('workbench'),body=document.body;
const title=t=>({D:'Демидович № ',M:'Минорский № ',B:'С доски · '})[t.source]+t.number;
const sorted=Problems.slice().sort((a,b)=>'DMB'.indexOf(a.source)-'DMB'.indexOf(b.source)||a.number.localeCompare(b.number,'ru',{numeric:true}));
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
let currentTask,chosen,topic='',from='',pane='tasks',preview=GraphEditor.make([]);
const viewer=PlotView($('preview'),()=>preview,()=>{});
function topicItems(){
 // A link shows shared problems first and examples of either endpoint next.
 const rank=t=>t.tags.includes(topic)?t.tags.indexOf(topic)+(from&&!t.tags.includes(from)?100:0):200+t.tags.indexOf(from);
 return sorted.filter(t=>t.tags.includes(topic)||(from&&t.tags.includes(from))).sort((a,b)=>rank(a)-rank(b))
}
function close(){
 if(bench.hidden)return;
 window.Sections?.pause();bench.hidden=true;topic=from='';chosen=null
}
function dismiss(){CourseAtlas.clear();close()}
function switchPane(name,loadTask=false){
 pane=name;bench.dataset.pane=name;
 for(const button of $('bench-nav').children)button.setAttribute('aria-pressed',button.dataset.pane===name);
 $('task-guide').hidden=name==='editor';$('editor').hidden=name!=='editor';
 if(name==='editor'){
  GraphEditor.show();
  if(loadTask&&chosen&&currentTask!==chosen.id)loadChosen()
 }
 else if(chosen){window.Sections?.pause();problem()}
 window.SheetScreen?.show()
}
// The top-level 3D tab borrows the editor controls, never the task itself.
// Keep the task DOM mounted so its selection, open hints and scroll survive.
let parked=null;
function openStudio(){
 window.Bank?.leave();
 if(parked)return;
 parked={hidden:bench.hidden};
 GraphEditor.workspace(true);
 body.classList.remove('studying','at-bench','sheet-moving');
 body.classList.add('studio');
 body.scrollTo({top:0,behavior:'instant'});
 bench.hidden=false;bench.dataset.pane='editor';
 bench.setAttribute('aria-labelledby','lab-mode');
 $('task-guide').hidden=true;$('editor').hidden=false;
 for(const button of document.querySelectorAll('.modes button'))button.setAttribute('aria-pressed',button.id==='lab-mode');
 if(location.hash!=='#editor')history.replaceState(null,'','#editor');
 GraphEditor.show()
}
function leaveStudio(){
 if(!parked)return;
 GraphEditor.workspace(false);
 body.classList.remove('studio');
 $('lab-mode').setAttribute('aria-pressed',false);
 $('sheet-mode').setAttribute('aria-pressed',true);
 bench.hidden=parked.hidden;bench.dataset.pane=pane;parked=null;
 bench.setAttribute('aria-labelledby','node-title');
 $('task-guide').hidden=pane==='editor';$('editor').hidden=pane!=='editor';
 if(!bench.hidden&&pane==='editor')GraphEditor.show()
}
function openEditor(){
 if(body.matches('.studying,.studio'))window.courseSheet();
 if(bench.hidden){
  if(!topic)CourseAtlas.clear();
  bench.hidden=false;$('node-title').innerHTML='<h2>Редактор функций</h2>';
  $('bench-nav').hidden=true
 }
 switchPane('editor')
}
function insert(key){
 let obj;try{obj=TablePlots(key);if(!obj.expressions)return}catch{return}
 // A table opened in the task editor should add to that task only.
 if(!parked&&!bench.hidden&&pane==='editor'&&body.scrollTop>0)openEditor();
 else openStudio();
 GraphEditor.insert(obj)
}
function openProblem(id){
 const t=Problems.find(t=>t.id===id);if(!t)return;
 window.courseSheet();CourseAtlas.open(t.tags[0]);
 chosen=t;list();problem();
 const listBox=$('choices'),selected=listBox.querySelector('[aria-pressed=true]');
 if(selected){
  const a=selected.getBoundingClientRect(),b=listBox.getBoundingClientRect();
  listBox.scrollTop+=a.top-b.top-6;listBox.scrollLeft+=a.left-b.left-6
 }
}
window.Lab={insert,openProblem,openEditor,openStudio,leaveStudio};
window.addEventListener('show-node',e=>{
 currentTask=null;topic=e.detail.id;from=e.detail.from||'';
 $('node-title').innerHTML=e.detail.html;bench.hidden=false;$('bench-nav').hidden=false;
 $('number').value='';$('collection').value='topic';
 $('collection').options[0].textContent='По теме · '+topicItems().length;
 chosen=topicItems()[0];list();switchPane('tasks')
});
window.addEventListener('clear-node',close);
$('lab-mode').onclick=openStudio;
for(const name of ['study-mode','brand','sheet-mode'])$(name).addEventListener('click',()=>{
 if(!parked&&!bench.hidden)dismiss()
},true);
$('close-bench').onclick=dismiss;
$('bench-nav').onclick=e=>{if(e.target.dataset.pane)switchPane(e.target.dataset.pane,true)};
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.defaultPrevented||e.key!=='Escape'||bench.hidden||body.classList.contains('hb-open')||!$('results').hidden||!$('extras-list').hidden)return;
 if(e.target.matches('input,textarea,select')){if(e.target.type!=='search')e.target.blur();return}
 e.preventDefault();if(parked){$('sheet-mode').click();$('sheet-mode').focus();return}
 if(document.body.scrollTop>0)window.SheetScreen.top();else dismiss()
},true);
const dropType='application/x-atlas-row';
bench.ondragover=e=>{if(e.dataTransfer.types.includes(dropType)){e.preventDefault();e.dataTransfer.dropEffect='copy';bench.classList.add('drop')}};
bench.ondragleave=e=>{if(!bench.contains(e.relatedTarget))bench.classList.remove('drop')};
bench.ondrop=e=>{
 bench.classList.remove('drop');
 const key=e.dataTransfer.getData(dropType);if(!key)return;
 e.preventDefault();if(body.classList.contains('hb-open'))document.querySelector('.hb-close').click();insert(key)
};
function list(){
 const val=$('collection').value,q=$('number').value.trim().toLowerCase().replace(/^№\s*/,'');
 const tasks=(val==='topic'?topicItems():sorted.filter(t=>val==='all'||t.source===val)).filter(t=>(title(t)+' '+t.title+' '+t.question).toLowerCase().includes(q));
 if(!tasks.includes(chosen))chosen=tasks[0];
 $('choices').innerHTML=tasks.map(t=>'<button data-task="'+t.id+'" aria-pressed="'+(t===chosen)+'"><strong>'+title(t)+'</strong><span>'+escape(t.title)+'</span></button>').join('')||'<div class="no-task">Заданий не найдено. Измените запрос или источник.</div>';
 $('choices').scrollTop=0;$('choices').scrollLeft=0;
 $('problem-body').hidden=!chosen
}
$('collection').onchange=()=>{$('number').value='';list();problem()};
$('number').oninput=()=>{if($('collection').value==='topic')$('collection').value='all';list();problem()};
$('choices').onclick=e=>{
 const btn=e.target.closest('button');if(!btn)return;
 chosen=Problems.find(t=>t.id===btn.dataset.task);
 for(const b of $('choices').children)b.setAttribute('aria-pressed',b===btn);
 problem()
};
const TwoMethods={
 M2412:[
 ['По поверхности','Единичная внешняя нормаль равна (x,y,z)/a. На сфере x²+y²+z² = a², поэтому F · n = a. Умножаем на площадь сферы и получаем a · 4πa² = 4πa³.'],
 ['По объёму','В шаре div F = 1+1+1 = 3. По Гауссу поток равен 3 · (4πa³/3) = 4πa³. При внутренней нормали оба результата меняют знак.']
 ],
 M2395:[
 ['По сторонам','Идём из O в (a,0), затем в (0,a) и обратно. На первой стороне интегрируем x dx и получаем a²/2. На второй y = a−x, dy = −dx. Интеграл (a+2x) dx от a до 0 равен −2a². На последней стороне x = dx = 0. Сумма равна −3a²/2.'],
 ['По площади','По Грину берём ∂Q/∂x − ∂P/∂y = −2−1 = −3. Площадь треугольника a²/2. Циркуляция равна −3a²/2.']
 ],
 M2418:[
 ['По трём рёбрам','На AB берём x = a(1−t), y = at, z = 0. Тогда F · dr = a² dt. При изменении t от 0 до 1 получаем a². На BC и CA циклически меняем координаты. Сумма трёх одинаковых вкладов равна 3a².'],
 ['По треугольнику','По Стоксу берём поток ротора (2,2,2). Вектор площади равен (AB × AC)/2 = (a²/2,a²/2,a²/2). На проекции треугольника в плоскости xy имеем dS⃗ = (1,1,1) dx dy. Ротор даёт множитель 6, поэтому поток равен 6 · a²/2 = 3a².']
 ]
};
const paths={
 M2395:[['bdD','planeCirc','green','fieldIntegral'],['rot2','rint','green','fieldIntegral']],
 M2412:[['vds','IS2','phi'],['div','dvol','out','gauss','fieldIntegral']],
 M2418:[['bdS','circF','stokes','fieldIntegral'],['IS2','frot','stokes','fieldIntegral']]
};
for(const id in TwoMethods)TwoMethods[id]=TwoMethods[id].map(([heading,body],i)=>'<details class="approach"><summary>'+heading+'</summary><p>'+body+'</p><button class="region-button" data-approach="'+i+'">Показать путь на карте</button>'+(i===1?'<button class="region-button" id="open-reduction">Открыть интеграл в редакторе</button>':'')+'</details>').join('');
function loadChosen(){
 const t=chosen;
 GraphEditor.load(t.expressions,t.range,title(t)+' · '+t.title,Sections.taskOptions(t.id));
 currentTask=t.id
}
function problem(){
 const t=chosen;if(!t)return;
 const hasImage=t.source!=='M'&&t.page>0;
 $('problem-body').scrollTop=0;
 $('plate').hidden=!hasImage||pane==='pictures';$('preview').hidden=hasImage&&pane!=='pictures';
 const source=title(t)+(t.source==='M'?' · с. '+t.page:'');
 const expanded=pane==='pictures';
 const answer=TwoMethods[t.id]|| (hasImage?'<img loading="lazy" class="solution" src="plates/p'+t.page+'.webp" alt="Ход решения и ответ. '+source+'">':'<p>'+escape(t.answer)+'</p>');
 const extra=t.id==='D2348'?'<button id="other-cone">Версия из условия</button>':'';
 $('prompt').innerHTML='<div class="source">'+source+'</div><h3>'+escape(t.title)+'</h3><p>'+escape(t.question)+'</p>'+
 '<div class="problem-actions"><button id="build-task">Построить в редакторе</button>'+extra+'</div>'+
 (expanded?'<div class="math-lines">'+t.expressions.map(x=>'<code>'+escape(x)+'</code>').join('')+'</div>'+(hasImage?'<details><summary>Чертёж из конспекта</summary><img src="plates/m'+t.page+'.webp" alt="Исходный рисунок"></details>':''):
 '<details><summary>Подсказка</summary><p>'+escape(t.hint)+'</p></details><details><summary>Разбор и ответ</summary>'+answer+'</details>');
 if(hasImage){
  const img=$('plate').querySelector('img');img.src='plates/m'+t.page+'.webp';img.alt='Чертёж · '+t.title
 }
 if(!$('preview').hidden){
  preview=GraphEditor.make(t.expressions,t.range);preview.dim=GraphEditor.get3d(preview)?3:2;
  preview.drawings=preview.rows.map(row=>({color:row.color,geo:LabMath.geometry(LabMath.compile(row.value),preview)}));viewer.draw()
 }
 const solve=document.createElement('button');
 solve.className='task-bank-button';solve.textContent='Разобрать задачу';
 solve.onclick=()=>window.Bank.open(t.id);
 $('build-task').after(solve);
 $('build-task').onclick=()=>{openEditor();loadChosen()};
 if(extra)$('other-cone').onclick=()=>{openEditor();GraphEditor.load(['x^2/a^2+y^2/b^2=z^2/c^2;0<=z<=b'],2,title(t)+' · эллиптический конус')};
 for(const btn of $('prompt').querySelectorAll('[data-approach]'))btn.onclick=()=>{window.courseSheet();CourseAtlas.route(paths[t.id][Number(btn.dataset.approach)])};
 if($('open-reduction'))$('open-reduction').onclick=()=>{
  const [region,density,mode]=({M2412:['x^2+y^2+z^2<=a^2','3','sph'],M2395:['x>=0; y>=0; x+y<=a','-3','xy'],M2418:['x>=0; y>=0; x+y<=a','6','xy']})[t.id];
  openEditor();GraphEditor.load([region],t.range,title(t),{density,mode,slicing:true})
 };
 const more=$('prompt').querySelectorAll('details');
 for(const d of more)d.ontoggle=()=>{
  if(!d.open)return;
  d.scrollIntoView({block:'nearest'})
 }
}
$('plate').onclick=()=>{switchPane('pictures');$('prompt').querySelector('details').open=true};
function openFromHash(){
const anchor=location.hash.slice(1);
if(/^plot=\d+:\d+:\d+$/.test(anchor))insert(anchor.slice(5));
if(anchor==='editor'||anchor==='sections'||anchor.startsWith('example=')){
 openStudio();
 if(anchor==='sections')Sections.example('sector');
 if(anchor.startsWith('example='))Sections.example(anchor.slice(8));
}
if(anchor.startsWith('problem='))try{openProblem(decodeURIComponent(anchor.slice(8)))}catch{}
}
window.addEventListener('hashchange',openFromHash);
openFromHash()
})();
