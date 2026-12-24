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
const sel=[3,1,3,0],bend=[0,1,0,1,0],cuts={2:false,4:false};
let page=0,split=true,angle=45,sign=1;
const diagram=(html,controls='')=>'<div class="demonstration"><div id="drawing">'+html+'</div>'+controls+'</div>';
const range=(title,val,min,max,step,unit,left,right)=>'<div class="adjust"><div class="readout"><label for="adjust">'+title+'</label><output id="measure" for="adjust">'+unit+'</output></div><input type="range" id="adjust" min="'+min+'" max="'+max+'" value="'+val+'" step="'+step+'"><div class="limits"><button data-limit="min">'+left+'</button><button data-limit="max">'+right+'</button></div></div>';
const decimal=v=>Number(v.toFixed(2)).toString().replace('.',',').replace('-','−');
const info=(tag,body)=>'<div class="row"><div class="tag">'+tag+'</div>'+block(body)+'</div>';
const note=s=>'<div class="remark"><svg class="idea ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 18h5M10.5 21h3M9 15c0-2-3.2-3-3.2-7a6.2 6.2 0 0 1 12.4 0c0 4-3.2 5-3.2 7M12 15v-5l-2-2m2 2 2-2"/></svg>'+txt(s)+'</div>';
function fit(){
 if(!root.offsetWidth)return;
 const targets=[...root.querySelectorAll('.cm')];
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
  if(flat){total=raw`\iint_S f\,dS=\iint_D f(x,y,0)\,dx\,dy`;description=raw`При $k=0$ поверхность совпала со своей проекцией. У каждого участка та же площадь, что у прямоугольника в плоскости $xy$.`}
  else total=raw`\iint_S f\,dS=\iint_D f(x,y,g(x,y))\sqrt{1+k^2(x^2+y^2)}\,dA`
 }
 return '<h3>'+obj.title+'</h3><p>'+txt(description)+'</p>'+info('Как задаём область',obj.param)+info('Во что переходит элемент',elem)+info('Интеграл',total)
}
function view(i,o){
 let controls='',drawing,side;
 if(page===0){
  drawing=cuts[i]?Geo.sliced(i===4):Geo.domains(i,bend[i]);
  if(i===2||i===4){
   controls='<div class="experiments shape-change"><button data-cut="no" aria-pressed="'+(!cuts[i])+'">'+(i===2?'Квадрат':'Куб')+'</button><button data-cut="yes" aria-pressed="'+cuts[i]+'">'+(i===2?'Под параболой':'Тетраэдр')+'</button></div>'
  }
  if(i===1||i===3)controls=range((i===1?'Изгиб кривой':'Высота поверхности')+' '+math('k'),bend[i],0,1,.01,decimal(bend[i]),i===1?'Выпрямить':'Сделать плоской',i===1?'Согнуть':'Поднять');
  side=areaInfo(i,o)
 }else{
  side='<h3>'+o.title+'</h3><p>'+txt(o.text)+'</p>';
  if(page===1){
   drawing=Geo.radial(i);
   side+=info('Координаты',o.param)+info('Дифференциал',o.element)+info(['Длина дуги','Площадь круга','Площадь графика','Объём цилиндра','Объём шара'][i],o.total);
  }else if(page===2){
   drawing=Geo.pieces(i,split);
   controls='<div class="together"><button id="join-pieces">'+(split?'Соединить части':'Разделить снова')+'</button></div>';
   side+=info(i===0?'Разбиение':'Граница',o.param)+info('Внутренние вклады',o.element)+info('Что остаётся',o.total)
  }else{
   drawing=Geo.laws(i);
   side+='<div class="identity">'+block(o.param)+'</div><p>'+txt(o.example)+'</p>'+block(o.total);
  }
 }
 return '<div class="plate">'+diagram(drawing,controls)+'<div class="calculus" id="applied">'+side+'</div></div>'+note(o.note)+(page===3?'<p class="conditions">Предполагаем, что границы кусочно-гладкие, поле имеет непрерывные первые производные в окрестности всей области, а на поверхности Стокса выбрана ориентация.</p>':'')
}
function vector(){
 const d=diagram(Geo.vector(angle,sign),'<div class="live-values"><output id="live-work"></output><output id="live-flux"></output></div>'+range('Поворот поля от оси '+math('x'),angle,0,360,1,angle+'°','0°','360°')+
  '<div class="experiments"><button data-angle="0">Вдоль пути</button><button data-angle="90">По нормали</button><button id="reverse" aria-pressed="'+(sign<0)+'">Сменить ориентацию</button></div>');
 const body='<div class="calculus vector-text"><h3>Одно поле, две проекции</h3><p>'+txt(raw`Возьмём постоянное поле $\mathbf F=(\cos\alpha,0,\sin\alpha)$, отрезок длины $1$ вдоль оси $x$ и квадрат площади $1$ в плоскости $xy$.`)+'</p>'+
 '<div class="projection along"><h4>Вдоль пути · работа <output id="work-val"></output></h4>'+block(raw`W=\int_L\mathbf F\cdot d\mathbf r=\int_L(\mathbf F\cdot\boldsymbol\tau)\,dl`)+
 '<p>'+txt(raw`Берём проекцию на единичную касательную $\boldsymbol\tau$. В координатах это $P\,dx+Q\,dy+R\,dz$. По замкнутому пути работа называется циркуляцией.`)+'</p></div>'+
 '<div class="projection across"><h4>Через поверхность · поток <output id="flux-val"></output></h4>'+block(raw`\Phi=\iint_S\mathbf F\cdot\mathbf n\,dS`)+
 '<p>'+txt(raw`Берём проекцию на единичную нормаль $\mathbf n$. Сквозь поверхность проходит только перпендикулярная составляющая. Смена нормали меняет знак потока.`)+'</p></div></div>';
 return '<div class="plate vector-plate">'+d+body+'</div><div class="remark" id="interpret"></div>'+
 '<section class="conclusion"><h3>А если складывать сами векторы?</h3><p>'+txt(raw`Тогда интегрируем каждую компоненту отдельно. Например, для распределённой силы на поверхности получаем суммарную силу — вектор. Работа и поток дают числа, поскольку в каждом слагаемом мы вычисляем скалярное произведение.`)+'</p>'+
 block(raw`\iint_S\mathbf F\,dS=\left(\iint_S P\,dS,\ \iint_S Q\,dS,\ \iint_S R\,dS\right)`)+
 '<p>Грин и Стокс связывают циркуляцию с вращением поля. Гаусс связывает поток с источниками внутри тела. В каждой задаче сначала задаём область и её элемент, затем выбираем, какую величину складывать.</p></section>'
}
function updateVector(){
 const a=angle*Math.PI/180,w=sign*Math.cos(a),p=sign*Math.sin(a);
 const value=(letter,x)=>letter+(Math.abs(Math.round(100*x)-100*x)<1e-8?' = ':' ≈ ')+decimal(x);
 $('work-val').textContent=value('W',w);$('flux-val').textContent=value('Φ',p);
 $('live-work').textContent=value('Работа',w);$('live-flux').textContent=value('Поток',p);
 $('measure').textContent=angle+'°';
 $('drawing').innerHTML=Geo.vector(angle,sign);
 $('reverse').setAttribute('aria-pressed',sign<0);
 $('interpret').textContent=(sign<0?'Путь и нормаль развёрнуты. ':'')+
  (Math.abs(p)<1e-9?'Поле параллельно пути и скользит вдоль квадрата. Поток равен нулю, модуль работы равен единице.':Math.abs(w)<1e-9?'Поле перпендикулярно пути. Работа равна нулю, а через квадрат проходит весь поток с выбранным знаком.':'Для единичного отрезка и квадрата в исходной ориентации W = cos α, Φ = sin α. Если развернуть путь и нормаль, обе величины сменят знак.')
}
function draw(scrollUp=true){
 const c=chapters[page],idx=sel[page],list=sets[page],o=page===0&&cuts[idx]?Concepts.slices[idx]:list?.[idx];
 root.dataset.stage=page;
 const title=page===2?['Как связаны отрезок и его концы?','Как связаны область и её контур?','Как связаны поверхность и её край?',c[1]][idx]:c[1];
 let html='<div class="question"><h2>'+title.replace(/\?$/, '<span class="punctuation">?</span>')+'</h2><p>'+txt(c[2])+'</p></div>';
 if(list){
  html+='<div class="objects" style="--n:'+list.length+'" role="group" aria-label="Варианты">'+list.map((obj,j)=>'<button data-item="'+j+'" aria-pressed="'+(j===idx)+'">'+(obj.art?'<svg viewBox="-53 -46 106 92" aria-hidden="true">'+AtlasArt.plot(obj.art)+'</svg>':'')+'<span>'+obj.name+'</span><i>'+math(obj.sym)+'</i></button>').join('')+'</div>'+view(idx,o)
 }else html+=vector();
 html+='<div class="course-foot"><button id="locate">'+icon('map')+(page===4?'Три формулы и итог на карте':'Показать на карте')+'</button>'+(page<4?'<button id="course-limits">Пределы и сечения</button>':'')+(page<4?'<button class="continue" id="continue">Далее · '+chapters[page+1][0]+'</button>':'')+'</div>';
 root.innerHTML=html;
 if(page===4)updateVector();
 const tabs=root.querySelector('.objects');
 if(tabs){const item=tabs.children[idx];tabs.scrollLeft=item.getBoundingClientRect().left-tabs.getBoundingClientRect().left+(item.offsetWidth-tabs.clientWidth)/2}
 for(const el of $('steps').children){const n=+el.dataset.step;el.setAttribute('aria-current',n===page?'step':'false');el.classList.toggle('done',n<page)}
 if(scrollUp){scroller.scrollTop=0;const step=$('steps').children[page];$('steps').scrollLeft=step.offsetLeft-($('steps').clientWidth-step.clientWidth)/2}
 if($('adjust'))$('adjust').oninput=()=>{
  const v=Number($('adjust').value);
  if(page===4){angle=v;updateVector()}else{
   bend[idx]=v;$('drawing').innerHTML=Geo.domains(idx,v);$('measure').textContent=decimal(v);
   $('applied').innerHTML=areaInfo(idx,o);fit();
  }
 };
 fit();document.fonts.ready.then(fit);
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
$('steps').innerHTML=chapters.map(([name],j)=>'<button data-step="'+j+'"><span aria-hidden="true">'+String(j+1).padStart(2,"0")+'</span>'+name+'</button>').join('');
$('steps').onclick=e=>{const b=e.target.closest('button');if(b)study(+b.dataset.step)};
root.onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.item!=null){sel[page]=+b.dataset.item;draw(false);return}
 if(b.id==='locate'){sheet(page===4?'final':page===0&&cuts[sel[0]]?Concepts.slices[sel[0]].target:sets[page][sel[page]].target);return}
 if(b.id==='course-limits'){
  const idx=sel[page];
  Lab.openEditor();
  const show=(source,extent,density='1',mode='xy',params={})=>GraphEditor.load([source],extent,sets[page][idx].title,{density,slicing:true,mode,params:{...LabMath.parameters,...params}});
  if(page===0&&idx===2)return show(cuts[2]?'0<=x<=1; 0<=y<=x^2':'-1<=x<=1; -1<=y<=1',1.35);
  if((page===0&&idx===3)||(page===1&&idx===2))return show('-1<=x<=1; -1<=y<=1',1.35,'sqrt(1+k^2*(x^2+y^2))','xy',{k:bend[3]});
  if(page===0&&idx===4)return show(cuts[4]?'x>=0; y>=0; z>=0; x+y+z<=1':'0<=x<=1; 0<=y<=1; 0<=z<=1',1.35,'1','xyz');
  if(page===1&&idx===1)return show('x^2+y^2<=R^2',2.5,'1','polar');
  if(page===1&&idx===3)return show('x^2+y^2<=R^2; 0<=z<=h',2.5,'1','cyl');
  if(page===3)return idx===2?show('x^2+y^2+z^2<=1',1.35,'3','sph'):show('x^2+y^2<=1',1.35,'2','polar');
  Sections.example(page===2?['triangle','sector','hemi','tetra'][idx]:page===1&&idx===4?'ball':'sector');return
 }
 if(b.id==='continue'){study(page+1);return}
 if(b.dataset.cut){cuts[sel[0]]=b.dataset.cut==='yes';draw(false);return}
 if(b.id==='join-pieces'){split=!split;$('drawing').innerHTML=Geo.pieces(sel[page],split);b.textContent=split?'Соединить части':'Разделить снова';return}
 if(b.id==='reverse'){sign*=-1;updateVector();return}
 if(b.dataset.limit||b.dataset.angle){const r=$('adjust');r.value=b.dataset.angle||r[b.dataset.limit];r.oninput()}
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
 if(/^(editor$|sections$|example=|plot=)/.test(hashValue))return;
 if(hashValue==='atlas'){sheet();return}
 const i=chaptersById.indexOf(hashValue);page=i<0?0:i;
 setMode(true);draw()
}
window.addEventListener('hashchange',initialize);initialize();
})();
