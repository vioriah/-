window.Sections=(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const escape=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const math=(s,display=false)=>katex.renderToString(s,{displayMode:display,strict:'ignore',throwOnError:false,trust:false,maxExpand:700});
 const block=s=>'<div class="math-scroll">'+math(s,true)+'</div>';
 const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
 const num=(x,k=4)=>Number.isFinite(x)?String(Math.abs(x)<1e-10?0:+x.toFixed(k)).replace('.',',').replace('-','−'):'—';
 const pretty=(x,k=4)=>Number.isFinite(x)?String(Math.abs(x)<1e-10?0:+x.toFixed(k)).replace('.','{,}'):'';
 const approx=(v,k=4)=>Math.abs(v-(+v.toFixed(k)))<1e-9?'=':'\\approx ';
 const symbol={φ:'\\varphi',ρ:'\\rho',θ:'\\theta'};
 const sym=v=>symbol[v]||v;
 const vars=mode=>({polar:'φr',radial:'rφ',cyl:'φrz',sph:'φθρ'})[mode]||mode;
 const isSpace=mode=>vars(mode).length===3;
 const jac=mode=>mode==='sph'?'\\rho^2\\sin\\theta':['polar','radial','cyl'].includes(mode)?'r':'';
 const order=mode=>[...vars(mode)].reverse().map(v=>'d'+sym(v)).join('\\,');
 const typeName=mode=>({polar:'По лучам',radial:'По дугам',cyl:'Цилиндрические',sph:'Сферические',xy:'Вертикальные сечения',yx:'Горизонтальные сечения'})[mode]||'Сначала по '+mode[2]+', затем по '+mode[1];
 const modeList=solid=>solid?['xyz','xzy','yxz','yzx','zxy','zyx','cyl','sph']:['xy','yx','polar','radial'];
 const angle=(v,x)=>'φθ'.includes(v)?' · '+num(x*180/Math.PI,1)+'°':'';
 const info=($el,msg)=>{$el.textContent=msg||'';$el.hidden=!msg};
 const examples=[
  ['sector','Сектор круга','0<=y<=x; x^2+y^2<=4',2.5],
  ['triangle','Треугольник','x>=0; y>=0; x+y<=2',2.5],
  ['parabola','Между прямой и параболой','x^2<=y<=x',1.3],
  ['ring','Кольцо','1<=x^2+y^2<=4',2.6],
  ['disc','Круг с параметром R','x^2+y^2<=R^2',2.5],
  ['shift','Смещённый круг','x^2+y^2<=2*x',2.5],
  ['lens','Пересечение кругов','x^2+y^2<=4; (x-2)^2+y^2<=4',3],
  ['density','Пластинка переменной плотности','x>=0; y>=0; x+y<=1',1.5,'xy','x+y'],
  ['tetra','Тетраэдр','x>=0; y>=0; z>=0; x+y+z<=2',2.45],
  ['hemi','Верхний полушар','x^2+y^2+z^2<=4; z>=0',2.4],
  ['ball','Шар','x^2+y^2+z^2<=R^2',2.4,'sph'],
  ['cylinder','Цилиндр','x^2+y^2<=1; 0<=z<=2',2.4,'cyl'],
  ['cup','Между параболоидом и плоскостью','x^2+y^2<=z<=2',2.4,'cyl'],
  ['cone','Конус в шаре','x^2+y^2<=z^2; z>=0; x^2+y^2+z^2<=4',2.4,'sph']
 ];
 const exampleList=$('example-list');
 exampleList.innerHTML='<option value="">Примеры областей и тел</option>'+['Плоские области','Тела'].map((title,i)=>'<optgroup label="'+title+'">'+examples.filter(a=>a[2].includes('z')===!!i).map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join('')+'</optgroup>').join('');
 function example(key){
  const e=examples.find(a=>a[0]===key);if(!e)return;
  const [,label,source,extent,mode,density]=e;
  GraphEditor.load([source],extent,label,{mode,density:density||'1',slicing:true})
 }
 exampleList.onchange=()=>example(exampleList.value);
 function taskOptions(id){
  const density={D2153:'x*y^2',D2250:'z^2',D2265:'x+y+z',D2266:'z',M2372:'z',M2395:'-3',M2391:'2','B2·4.1':'2*x','B2·4.2':'2*z','B3·4.1':'4*z','B1·3.1':'1/x','B1·3.2':'1-1/x',D2328:'2*(x-y)',D2366:'3',D2349:'0'}[id]||'1';
  return {density,slicing:true,...({D2182:{mode:'polar'},D2180:{mode:'yx'}}[id]||{})}
 }
 const settings=$('limits-box'),sweep=$('sweep'),editor=$('editor'),density=$('density'),live=$('live-limits'),panel=$('compare-methods');
 const outer=$('outer'),middle=$('middle');
 let active=null,scene,solidView,run=0,anim=0,worker,kill=0,delayed,token=0,modelKey='',pending=false;
 const planeView=PlaneDrawing($('sweep-2d'),value=>{if(!active)return;pause();setOuter(value)});
 const volume=PlotView($('sweep-3d'),()=>solidView||GraphEditor.make([]),()=>{});
 const answerCache=new Map();
 function stopWork(){
  token++;clearTimeout(kill);clearTimeout(delayed);
  if(worker){worker.terminate();worker=null}
 }
 function pause(){
  cancelAnimationFrame(anim);anim=0;run=0;
  $('animate-cut').setAttribute('aria-label',$('animate-cut').title='Запустить движение сечения');
  $('animate-cut').querySelector('path').setAttribute('d','M6 3v18l15-9Z')
 }
 function clean(source){return LabMath.normalize(source).replace(/\s+/g,'').replace(/\{(.+?)\}/g,';$1')}
 function regionTex(source,mode='xy'){
  return clean(source).split(';').map(clause=>clause.split(/(>=|<=|=|>|<)/).map((s,i)=>i%2?({'<=':'\\le ', '>=':'\\ge '})[s]||s:Quadrature.tex(s,mode)).join('')).join(',\\quad ')
 }
 function companion(scene,items){
  const el=$('companion');el.innerHTML='';el.hidden=true;
  if(!window.MathCompanion)return;
  for(const {obj,row}of items){
   if(!obj||!row.visible||obj.type==='region')continue;
   try{
    const data=MathCompanion.describe({source:clean(row.value),params:scene.params});
    if(!data)continue;
    const box=document.createElement('details');box.open=el.childElementCount===0;
    box.innerHTML='<summary>'+escape(data.title)+'</summary>'+data.rows.map(r=>'<div class="rule-name">'+escape(r.name)+'</div>'+block(r.tex)+(r.detail?'<p>'+escape(r.detail)+'</p>':'')).join('')+
      (data.region?'<button class="region-button">'+escape(data.regionLabel||'Перейти к области')+'</button>':'')+topicLinks(data.topics||[]);
    if(data.region)box.querySelector('.region-button').onclick=()=>GraphEditor.load([data.region],scene.extent,data.regionLabel||'Область',{params:{...scene.params},slicing:true});
    if(data.projection&&data.areaFactor){
     const btn=document.createElement('button');btn.className='region-button';btn.textContent='Найти площадь по проекции';
     btn.onclick=()=>GraphEditor.load([data.projection],scene.extent,'Площадь поверхности',{params:{...scene.params},density:data.areaFactor,slicing:true});
     box.querySelector('.topic-links')?.before(btn)
    }
    el.append(box);el.hidden=false
   }catch{}
  }
 }
 function extraActions(items,is3){
  const root=$('methods-action');root.replaceChildren();
  function add(name,expression,detail){
   if(!expression||expression.length>175)return;
   const b=document.createElement('button');
   b.textContent=name;b.onclick=()=>{
    GraphEditor.record();scene.density=expression;density.value=expression;GraphEditor.build()
   };
   const note=document.createElement('small');note.textContent=detail;
   root.append(b,note)
  }
  for(const {obj,row}of items){
   if(!obj||!row.visible||obj.type==='region')continue;
   const card=window.MathCompanion?.describe({source:clean(row.value),params:scene.params});
   if(!card)continue;
   if(is3&&card.fieldDimension===3)add('Подставить div F по Гауссу',card.divergence,'Для гладкого поля во всём теле и внешней нормали на его границе.');
   if(!is3&&card.fieldDimension===2)add('Подставить ротор по Грину',card.curl,'Для гладкого поля на всей области. При обходе область остаётся слева.');
   if(!is3&&card.areaFactor)add('Подставить множитель площади',card.areaFactor,'Для графика над всей выбранной областью, где производные непрерывны.')
  }
  root.hidden=!root.childElementCount;
 }
 function topicLinks(ids){
  const names=ids.map(id=>ATLAS.nodes.find(n=>n.id===id)).filter(Boolean);
  if(!names.length)return '';
  return '<div class="topic-links"><span>На карте</span>'+names.map(n=>'<button data-topic="'+n.id+'">'+escape(n.t)+'</button>').join('')+'</div>'
 }
 editor.addEventListener('click',e=>{
  const b=e.target.closest('[data-topic],[data-problem]');
  if(!b)return;
  if(b.dataset.problem){Lab.openProblem(b.dataset.problem);return}
  window.courseSheet();CourseAtlas.open(b.dataset.topic)
 });
 $('view-switch').onclick=()=>{
  if(!$('view-switch').disabled){scene.slicing=scene.slicing===false;GraphEditor.save();GraphEditor.build()}
 };
 function setupMode(is3,mode){
  const switched=mode==='polar'||mode==='radial',cart=!jac(mode);
  const btn=(label,option,yes,access)=>'<button data-system="'+option+'" aria-pressed="'+yes+'" aria-label="'+escape(access||label)+'">'+label+'</button>';
  $('systems').innerHTML=btn('Декартовы',is3?'xyz':'xy',cart)+(is3?btn('Цилиндрические','cyl',mode==='cyl')+btn('Сферические','sph',mode==='sph'):btn('Полярные','polar',switched));
  $('compact-system').hidden=!is3;
  if(is3){
   $('compact-system').value=cart?'xyz':mode;
   $('compact-system').onchange=e=>change(e.target.value)
  }
  $('orders').hidden=is3&&!cart;
  if(!is3)$('orders').innerHTML=(switched?['polar','radial']:['xy','yx']).map(m=>btn(math(order(m)),m,mode===m,typeName(m))).join('');
  else $('orders').innerHTML=cart?'<select id="xyz-order" aria-label="Порядок тройного интеграла">'+modeList(true).slice(0,6).map(m=>'<option value="'+m+'" '+(mode===m?'selected':'')+'>'+[...m].reverse().map(v=>'d'+v).join(' ')+'</option>').join('')+'</select>':'';
  if($('xyz-order'))$('xyz-order').onchange=e=>change(e.target.value)
 }
 function change(mode){
  if(scene.mode===mode)return;
  scene.mode=mode;GraphEditor.save();GraphEditor.build()
 }
 sweep.querySelector('.controls-head').onclick=e=>{const b=e.target.closest('[data-system]');if(b)change(b.dataset.system)};
 function solve(config,is3){
  const engine=is3?SolidSections:PlaneSections;
  let result=engine.solve(config);
  // Increase the analysis window for bounded inputs larger than the current graph.
  if(result.clipped||!result.parts.length){
   for(const multiplier of [3,10,35]){
    if(is3&&result.approximate&&multiplier>3)break;
    const expanded={...config,extent:config.extent*multiplier};
    const next=engine.solve(expanded);
    if(next.parts.length&&!next.clipped){config.extent=expanded.extent;result=next;break}
   }
  }
  if(!result.parts.length||result.clipped)throw new Error(result.warning||'Задайте ограниченную область. Проверьте её границы.');
  if(result.parts.reduce((n,p)=>n+p.bands.length,0)>80)throw new Error('Слишком много участков. Ограничьте диапазон одной из переменных.');
  if(JSON.stringify(result.parts).match(/NaN|Infinity|undefined/))throw new Error('Проверьте значения параметров и границ.');
  return result
 }
 function sync(s,items,light=false){
  scene=s;const domains=items.filter(i=>i.obj?.type==='region'&&i.row.visible);
  const invalid=items.some((item,i)=>s.rows[i].visible&&s.rows[i].value.trim()&&!item.obj);
  const source=domains.map(({row})=>clean(row.value)).join(';');
  const chosen=examples.find(a=>a[2]===s.rows[0]?.value&&s.rows.length===1);
  exampleList.value=chosen?.[0]||'';
  const toggle=$('view-switch'),enabled=domains.length>0&&s.slicing!==false&&!invalid;
  toggle.disabled=!domains.length||invalid;toggle.setAttribute('aria-pressed',enabled);
  toggle.textContent=enabled?'Сечения ✓':'Сечения';
  toggle.title=!domains.length?'Введите область неравенствами':enabled?'Вернуться к обычному графику':'Расставить пределы и показать сечения';
  settings.hidden=!enabled;
  if(light&&enabled&&active){
   pause();stopWork();pending=true;
   $('result').textContent='Обновляем пределы…';
   return
  }
  if(!enabled||light){
   pause();stopWork();active=null;
   editor.classList.remove('slicing');sweep.hidden=true;
   $('companion').hidden=true;
   if(!light&&!invalid)companion(s,items);
   if(light){settings.hidden=true;pending=true}
   return
  }
  const is3=domains.some(({obj})=>obj.usesZ);
  extraActions(items,is3);
  const mode=modeList(is3).includes(s.mode)?s.mode:is3?'xyz':'xy';
  s.mode=mode;
  const config={source,extent:s.extent,mode,params:{...s.params}};
  const id=JSON.stringify(config);
  $('companion').hidden=true;
  $('f-math').innerHTML=math(is3?'f(x,y,z)=':'f(x,y)=');
  if(document.activeElement!==density)density.value=s.density??'1';
  if(active&&id===active.id&&!pending){
   if(active.density!==density.value)calculate();
   return
  }
  pause();stopWork();pending=false;
  const prev=active;active=null;
  $('ready-bounds').hidden=true;$('live-rule').innerHTML='';info($('solve-status'),'');
  try{
   $('conditions').innerHTML=block((is3?'V':'D')+'\\colon\\quad '+regionTex(source))
  }catch{$('conditions').textContent=source}
  try{
   const solution=solve(config,is3);
   const parts=solution.parts,min=parts[0].lo,max=parts.at(-1).hi;
   if(!Number.isFinite(min+max)||!(max>min))throw new Error('Нет непустого диапазона сечений.');
   const v=vars(mode),same=prev?.config.source===source;
   active={id,solution,config,mode,is3,v,min,max,part:null,t:0,s:0,trial:null};
   setupMode(is3,mode);
   $('middle-track').hidden=!is3;
   editor.classList.toggle('volume',is3);
   editor.classList.add('slicing');sweep.hidden=false;
   $('sweep-2d').hidden=is3;$('sweep-3d').hidden=!is3;
   $('ready-bounds').hidden=false;
   $('outer-label').textContent=(is3?'Положение сечения':typeName(mode))+' · '+v[0];
   $('middle-label').textContent='В сечении · '+v[1];
   $('outer-min').textContent=num(min,3);$('outer-max').textContent=num(max,3);
   $('cut-ticks').innerHTML=parts.slice(1).map(part=>'<i style="left:'+100*(part.lo-min)/(max-min)+'%"></i>').join('');
   if(is3)buildSolid(s,config,solution,mode);
   info($('solve-status'),solution.warning);
   let ratio=same&&prev.mode===mode?(prev.t-prev.min)/(prev.max-prev.min):is3?.39:.52;
   if(!same||prev.mode!==mode)middle.value=550;
   let t=min+(max-min)*ratio;
   if(!parts.some(part=>part.lo<=t&&t<=part.hi))t=(parts[0].lo+parts[0].hi)/2;
   setOuter(t);calculate();links();
   $('practice-limits').open=false;training()
  }catch(e){
   active=null;editor.classList.remove('slicing');sweep.hidden=true;$('ready-bounds').hidden=true;
   info($('solve-status'),/^[a-z]/i.test(e.message)?'Для этой записи не удалось найти пределы. Проверьте границы или задайте область по частям.':e.message);
   const resetMode=is3?'xyz':'xy';
   if(mode!==resetMode){
    const reset=document.createElement('button');reset.className='region-button';
    reset.innerHTML='Попробовать '+math(order(resetMode));
    reset.onclick=()=>change(resetMode);$('solve-status').append(document.createElement('br'),reset)
   }
  }
 }
 function buildSolid(s,config,solution,mode){
  const key=JSON.stringify([config.source,config.params,solution.extent]);
  if(modelKey!==key||!solidView){
   const extent=solution.extent||config.extent;
   const geo=SolidSections.planarFaces(config)||LabMath.geometry(LabMath.compile(config.source),{dim:3,extent,params:s.params,resolution:43});
   const fitPoints=geo.vertices||geo.faces.map(face=>face[0]);
   solidView={...GraphEditor.make([],extent),dim:3,drawings:[{color:'#168778',geo}],mesh:false,grid:$('cut-grid').getAttribute('aria-pressed')==='true',opacity:.27,fitPoints};
   modelKey=key
  }
  Object.assign(solidView,{zoom:1,panX:0,panY:0,pitch:.47,yaw:mode==='cyl'||mode==='sph'?.38-(active.min+.39*(active.max-active.min)):mode[0]==='y'?.88:.56});
  solidView.homeYaw=solidView.yaw
 }
 function links(){
  const {mode,is3,solution}=active;
  const ids=({xy:['D','ysec','iter','double'],yx:['D','xsec','iter','double'],polar:['polar','polarea','jac'],radial:['polar','polarea','jac'],sph:['sph','sphvol','triple'],cyl:['cyl','cylvol','triple']})[mode]||['V','slicev','triple'];
  const extra=solution.parts.length>1?['bounds']:[];
  const tasks=Problems.filter(t=>t.expressions.some(x=>/[<>≤≥]/.test(x))&&t.tags.some(k=>ids.includes(k))&&t.expressions.some(x=>x.includes('z'))===is3)
   .sort((a,b)=>ids.filter(k=>b.tags.includes(k)).length-ids.filter(k=>a.tags.includes(k)).length).slice(0,3);
  const routes={xy:['D','proj','ysec','iter','double'],yx:['D','proj','xsec','iter','double'],polar:['D','circle','polar','polarea','circlebounds'],sph:['ball','sph','sphvol','sphbounds','ballv'],cyl:['revolve','cyl','cylvol','cylbounds','slicev']};
  const route=routes[mode==='radial'?'polar':mode]||['V','height','dV','triple','volume'];
  $('connections').innerHTML='<button class="region-button" id="on-map">Показать путь на карте</button>'+topicLinks([...ids,...extra])+(tasks.length?'<div class="topic-links"><span>Задачи по теме</span>'+tasks.map(t=>'<button data-problem="'+t.id+'">'+escape(({D:'Демидович № ',M:'Минорский № ',B:'С доски · '})[t.source]+t.number)+'</button>').join('')+'</div>':'')
  $('on-map').onclick=()=>{window.courseSheet();CourseAtlas.route(route)}
 }
 const finiteIntervals=xs=>xs.filter(([a,b])=>Number.isFinite(a+b)&&a<=b+1e-9);
 function setOuter(value){
  if(!active)return;
  const a=active,{solution,min,max,is3}=a;
  let t=clamp(value,min,max);
  const parts=solution.parts;
  const find=v=>parts.find(p=>v>=p.lo-1e-10&&v<=p.hi+1e-10);
  let part=find(t);
  if(a.t!==t){a.trial=null;if($('feedback'))$('feedback').textContent=''}
  const changed=part!==a.part;
  outer.value=1000*(t-min)/(max-min);
  a.t=t;a.part=part;a.slices=part?finiteIntervals(solution.slice(t)):[];
  if(part&&!a.slices.length&&Math.min(Math.abs(t-part.lo),Math.abs(t-part.hi))<1e-8){
   // An endpoint may be a tangent instead of an interval of positive length.
   a.slices=finiteIntervals(part.bands.map(b=>[b.lo(t),b.hi(t)]));
  }
  if(is3){
   a.m0=a.slices[0]?.[0]??0;a.m1=a.slices.at(-1)?.[1]??0;
   middle.disabled=a.m1-a.m0<=1e-11;
   $('middle-min').textContent=num(a.m0,3);$('middle-max').textContent=num(a.m1,3)
  }
  if(changed){
   for(const row of $('integrals').children)row.classList.toggle('current',+row.dataset.part===parts.indexOf(part));
   a.trial=null;
   if($('practice-limits').open)training();
   explain()
  }
  setInner()
 }
 function setInner(){
  if(!active)return;
  const a=active,{v,is3,solution,t,part,mode,slices}=a;
  a.s=is3?a.m0+(a.m1-a.m0)*middle.value/1000:0;
  const s=a.s;
  const lines=a.lines=is3?(slices.length?finiteIntervals(solution.line(t,s)):[]):slices;
  $('outer-val').textContent=v[0]+' = '+num(t)+angle(v[0],t);
  $('middle-val').textContent=v[1]+' = '+num(s)+angle(v[1],s);
  if($('practice-limits').open&&a.trial==null&&$('feedback')?.textContent.startsWith('Фиолетовым'))$('feedback').textContent='';
  const gap=!part||!lines.length;
  a.practice=$('practice-limits').open;
  if(is3){solidView.cut=a;volume.draw()}else planeView.update(a);
  const unit=sym(v.at(-1)),last=v.at(-1);
  const sections=lines.slice(0,5).map(([l,h])=>pretty(l)+'\\le '+unit+'\\le '+pretty(h));
  const length=lines.reduce((sum,[l,h])=>sum+(h-l),0);
  
  live.innerHTML=gap?'<span>Сечение пусто</span>':sections.map(s=>math(s)).join('<span class="and">и</span>')+(lines.length>5?' …':'');
  $('live-note').textContent=gap?'В этой точке нет вклада в интеграл.':
    lines.length===1&&Math.abs(length)<1e-7?'Границы совпали. Длина равна нулю.':
    (lines.length>1?'Частей сечения — '+lines.length+'. Сумма длин':(mode==='radial'?'Длина дуги':'Длина отрезка'))+' ≈ '+num(length*(mode==='radial'?t:1))+
    (part&&solution.parts.length>1?'  ·  Участок '+(solution.parts.indexOf(part)+1)+' из '+solution.parts.length:'');
  const bands=part?.bands||[];
  const band=is3?bands.find(b=>b.lo(t)<=s+1e-8&&s<=b.hi(t)+1e-8):bands[0];
  if(a.readBand!==band){
   a.readBand=band;
   const intervals=is3?band?.inner:bands;
   $('live-rule').innerHTML=intervals?.length===1?math(range(intervals[0],last)):''
  }
  if($('now-band')&&is3&&a.lastBand!==band){
   $('now-band').innerHTML=(band?.inner||[]).map(b=>block(b.loTex+'\\le '+unit+'\\le '+b.hiTex)).join('');
   a.lastBand=band
  }
 }
 outer.oninput=()=>{pause();if(active)setOuter(active.min+(active.max-active.min)*outer.value/1000)};
 middle.oninput=()=>{pause();if(active)active.trial=null;if($('feedback'))$('feedback').textContent='';setInner()};
 for(const el of [outer,middle])for(const side of ['min','max'])$(el.id+'-'+side).onclick=()=>{el.value=el[side];el.oninput()};
 $('animate-cut').onclick=()=>{
  if(run||!active){pause();return}
  const start=performance.now(),initial=+outer.value/1000;
  run=1;$('animate-cut').querySelector('path').setAttribute('d','M6 4h4v16H6ZM14 4h4v16h-4Z');
  $('animate-cut').setAttribute('aria-label',$('animate-cut').title='Остановить движение сечения');
  let last=-1;
  function tick(time){
   if(!active||!run||document.hidden||!sweep.clientWidth){pause();return}
   if(time-last>(active.is3?46:30)){
    const ratio=1-Math.abs(1-(initial+(time-start)/10500)%2);
    setOuter(active.min+(active.max-active.min)*ratio);last=time
   }
   anim=requestAnimationFrame(tick)
  }
  anim=requestAnimationFrame(tick)
 };
 $('cut-grid').onclick=()=>{
  const b=$('cut-grid'),grid=b.getAttribute('aria-pressed')!=='true';
  b.setAttribute('aria-pressed',grid);planeView.grid(grid);
  if(solidView){solidView.grid=grid;volume.draw()}
 };
 $('cut-home').onclick=()=>{
  if(!active?.is3)planeView.home();
  else{Object.assign(solidView,{zoom:1,panX:0,panY:0,pitch:.47,yaw:solidView.homeYaw});volume.draw()}
 };
 for(const [name,f]of [['plus',1.23],['minus',1/1.23]])$('cut-'+name).onclick=()=>active?.is3?volume.zoomAt(f):planeView.scaleBy(f);
 $('cut-png').onclick=()=>{
  if(!active)return;
  pause();const canvas=$(active.is3?'sweep-3d':'sweep-2d');(active.is3?volume:planeView).paint();
  const link=document.createElement('a');link.download='Сечение.png';link.href=canvas.toDataURL('image/png');link.click()
 };
 function transformed(mode){
  if(!jac(mode))return '';
  return block(mode==='sph'?'x=\\rho\\sin\\theta\\cos\\varphi,\\quad y=\\rho\\sin\\theta\\sin\\varphi,\\quad z=\\rho\\cos\\theta':'x=r\\cos\\varphi,\\quad y=r\\sin\\varphi')+
    block((isSpace(mode)?'dV':'dA')+'='+jac(mode)+'\\,'+order(mode))
 }

 const range=(band,v)=>band.loTex+'\\le '+sym(v)+'\\le '+band.hiTex;
 function explain(){
  if(!active)return;
  const {part,mode,v,solution,is3}=active;
  if(!part){$('guide').textContent='Сечение проходит между частями области.';return}
  const parts=solution.parts,ix=parts.indexOf(part);
  let note=({xy:'Проведём вертикаль. Её пересечения с контуром дают нижнюю и верхнюю границы по y.',yx:'Проведём горизонталь. Читаем границы по x слева направо.',polar:'Из начала координат проведём луч под углом φ. Границы по r — расстояния до входа в область и выхода из неё.',radial:'Проведём окружность радиуса r. Оставим только дуги внутри области. Их концы задают пределы по углу φ.',cyl:'Повернём вертикальную полуплоскость на угол φ. На расстоянии r от оси z возьмём вертикальный отрезок внутри тела.',sph:'Повернём полуплоскость на угол φ. В ней отложим угол θ от положительной оси z и пройдём по лучу внутри тела.'})[mode]||
     'Зафиксируем '+v[0]+'. В плоскости сечения выберем '+v[1]+' и проведём прямую вдоль оси '+v[2]+'.';
  const outerText=mode==='polar'||mode==='cyl'||mode==='sph'?'Углы, при которых луч или полуплоскость встречает область':mode==='radial'?'Радиусы окружностей, пересекающих область':'Проекция на ось '+v[0];
  const whole=parts.reduce((list,p)=>{
   if(list.length&&Math.abs(p.lo-list.at(-1).hi)<1e-8)Object.assign(list.at(-1),{hi:p.hi,hiTex:p.hiTex});
   else list.push({...p});
   return list
  },[]);
  let html='<p>'+outerText+'</p>'+block(whole.map(p=>range(p,v[0])).join('\\quad\\text{или}\\quad '))+'<p>'+note+'</p>';
  if(jac(mode)){
   try{
    const conditions=clean(active.config.source).split(';');
    html+='<p>Подставляем новые координаты в условия области.</p>'+conditions.map(c=>block(regionTex(c,mode))).join('');
   }catch{}
  }
  if(parts.length>1){
   const at=parts.slice(1).filter((p,i)=>Math.abs(p.lo-parts[i].hi)<1e-7);
   if(at.length)html+='<p>Граница или число отрезков меняется при '+at.slice(0,6).map(p=>math(sym(v[0])+'='+p.loTex)).join(', ')+'. Каждый участок даёт отдельное слагаемое.</p>';
   else html+='<p>В проекции есть разрывы. Складываем вклады отдельных участков.</p>';
   if(!is3&&!solution.approximate){
    for(const right of at.slice(0,5)){
     const left=parts[parts.indexOf(right)-1],t=right.lo;
     if(left.bands.length!==1||right.bands.length!==1)continue;
     const a=left.bands[0],b=right.bands[0];
     for(const side of ['lo','hi']){
      const lhs=a[side+'Tex'],rhs=b[side+'Tex'];
      if(lhs===rhs||!(Math.abs(a[side](t)-b[side](t))<1e-6))continue;
      const name=side==='hi'?'верхняя':'нижняя';
      html+='<p>Здесь меняется '+name+' граница по '+v[1]+'. Приравняем две формулы и выберем точку пересечения на этом участке.</p>'+
        block(lhs+'='+rhs+',\\qquad '+sym(v[0])+'='+right.loTex)+
        '<button class="jump-to-cut" data-cut="'+t+'">Показать точку пересечения</button>';
     }
    }
   }
   html+='<div class="part-name">Текущий участок '+(ix+1)+' из '+parts.length+'</div>'+block(range(part,v[0]))
  }
  if(!is3&&part.bands.length>1)html+='<p>Сечение разорвано. Вклад каждого отрезка считаем отдельно.</p>';
  for(const b of part.bands){
   if(!is3&&b.loSource&&b.hiSource){
    try{
     const from=[...new Set([b.loSource,b.hiSource])].filter(s=>/[<>=]/.test(s));
     if(from.length)html+='<p class="from-source">Из условий '+from.map(s=>math(regionTex(s))).join(' и ')+' получаем</p>'
    }catch{}
   }
   html+=block(range(b,v[1]))
  }
  if(is3){
   html+='<div id="now-band"></div>';active.lastBand=null
  }
  if(jac(mode))html+='<p>'+(mode==='sph'?'Две стороны малой ячейки равны ρ dθ и ρ sin θ dφ. Вместе с dρ они дают множитель ρ² sin θ.':'Дуга при повороте на dφ имеет длину r dφ. Умножение на толщину dr даёт множитель r'+(mode==='cyl'?' в объёме слоя высоты dz.':' в элементе площади.'))+'</p>';
  $('guide').innerHTML=html
 }
 $('guide').onclick=e=>{
  const b=e.target.closest('[data-cut]');
  if(b){pause();setOuter(Number(b.dataset.cut))}
 };
 function formulaList(solution,mode,density,button=true){
  const v=vars(mode),is3=isSpace(mode);
  let f=Quadrature.tex(density,mode);
  const J=jac(mode);
  if(J)f=(density.trim()==='1'?'':'\\left('+f+'\\right)\\,')+J;
  let n=0,html='';
  const integral=b=>'\\int_{'+b.loTex+'}^{'+b.hiTex+'}';
  for(const [i,p]of solution.parts.entries()){
   for(const b of p.bands)for(const u of is3?b.inner:[null]){
    const mid=(solution.split?'\\sum_i ':'')+integral(b);
    const int=integral(p)+mid+(u?(solution.split?'\\sum_j ':'')+integral(u):'')+' '+f+'\\,'+order(mode);
    const row=block((n===0?'':'{}+\\,')+int);n++;
    html+=button?'<button data-part="'+i+'" class="int-line'+(active?.part===p?' current':'')+'" aria-label="Показать участок '+(i+1)+'">'+row+'</button>':row
   }
  }
  return html
 }
 $('integrals').onclick=e=>{
  const row=e.target.closest('[data-part]');if(!row||!active)return;
  pause();const p=active.solution.parts[+row.dataset.part];setOuter((p.lo+p.hi)*.5)
 };
 function summary(result,sol){
  if(!Number.isFinite(result.value))return '';
  const exact=result.exactTex&&!sol.approximate;
  const digits=sol.approximate?5:8;
  const n=+result.value.toPrecision(digits);
  let value=String(n).replace('.','{,}').replace(/e([+-]?\d+)$/,'\\cdot10^{$1}');
  if(exact&&result.exactTex.length<98)return '='+result.exactTex+((/\d/.test(value)&&!/^[-\d]+$/.test(result.exactTex))?'\\approx '+value:'');
  return '\\approx '+value
 }
 function present(result,a){
  if(!active||a!==active)return;
  const title=a.density.trim()==='1'?a.is3?'Объём':'Площадь':'Интеграл';
  let html='';
  if(Number.isFinite(result.value)){
   html='<div class="numeric-result"><span>'+title+'</span>'+math((title==='Площадь'?'S':title==='Объём'?'V':'I')+summary(result,a.solution))+'</div>';
   if(result.viaPolar)html+='<button class="via-polar">Точный расчёт в полярных координатах →</button>';
   const steps=(result.steps||[]).filter(Boolean);
   if(steps.length||Number.isFinite(result.error))html+='<details><summary>Ход вычислений</summary>'+steps.map(x=>a.is3?'<p>'+escape(x)+'</p>':block(x)).join('')+
    ((!result.exactTex||result.viaPolar)&&Number.isFinite(result.error)?'<p>Численное интегрирование. Оценка ошибки вычисления '+math('\\approx '+result.error.toExponential(1).replace(/e([+-]?\d+)$/,'\\cdot10^{$1}'))+'. Точность самих границ оценивается отдельно.</p>':'')+'</details>'
  }
  if(result.warning)html+='<p class="caution">'+escape(result.warning)+'</p>';
  $('result').innerHTML=html;
  const alternate=$('result').querySelector('.via-polar');if(alternate)alternate.onclick=()=>{change('polar');$('result').scrollIntoView({block:'nearest'})}
 }
 function calculate(){
  if(!active)return;
  stopWork();
  const a=active,{is3,mode,solution,config}=a;
  a.density=density.value.trim();
  const empty=!a.density;
  $('int-title').textContent=is3?'Тройной интеграл':'Двойной интеграл';
  $('transform-equations').innerHTML=transformed(mode);
  $('result').innerHTML='';$('integrals').innerHTML='';
  try{
   if(empty)throw Error('Введите функцию. Для площади или объёма введите 1.');
   const input=LabMath.compile('('+a.density+')=0');
   if(!is3&&input.usesZ)throw Error('Для плоской области используйте x и y.');
   $('integrals').innerHTML=formulaList(solution,mode,a.density);
   $('formula-help').textContent='';$('compare').disabled=false;
  }catch(e){$('formula-help').textContent=e.message;$('compare').disabled=true;return}
  const key=a.id+'|'+a.density;
  if(answerCache.has(key)){present(answerCache.get(key),a);return}
  $('result').textContent='Вычисляем интеграл…';
  const ticket=token;
  const finish=result=>{
   if(ticket!==token)return;
   stopWork();
   if(answerCache.size>35)answerCache.delete(answerCache.keys().next().value);
   answerCache.set(key,result);present(result,a)
  };
  function fallback(){
   if(ticket!==token)return;
   try{finish((is3?SolidSections:Quadrature).integrate(solution,{...config,source:a.density}))}
   catch(e){finish({warning:e.message})}
  }
  delayed=setTimeout(()=>{
   if(ticket!==token)return;
   try{
    worker=new Worker('integral-worker.js');
    worker.onmessage=e=>finish(e.data);
    worker.onerror=e=>{e.preventDefault();fallback()};
    worker.postMessage({config,density:a.density,is3});
    kill=setTimeout(()=>finish({warning:'Вычисление заняло слишком много времени. Попробуйте другой порядок или более простую функцию.'}),12000)
   }catch{fallback()}
  },115)
 }
 density.onfocus=()=>GraphEditor.record();
 density.oninput=()=>{scene.density=density.value;GraphEditor.save();calculate()};
 density.onblur=()=>GraphEditor.build();
 density.onkeydown=e=>{if(e.key==='Enter')density.blur()};
 function training(){
  const form=$('training');if(!active)return;
  form.innerHTML='<p>Укажите границы '+(active.mode==='radial'?'первой оранжевой дуги':'первого оранжевого отрезка')+' при текущем положении сечения. Можно ввести выражение или число с точностью до 0,001.</p>'+
   '<form id="practice-form"><input placeholder="От" aria-label="Мой нижний предел" maxlength="100" required><span>≤ '+active.v.at(-1)+' ≤</span><input placeholder="До" aria-label="Мой верхний предел" maxlength="100" required><button>Проверить</button></form><p id="feedback" role="status"></p>';
  $('practice-form').onsubmit=e=>{
   e.preventDefault();pause();const a=active;
   try{
    if(!a.lines.length)throw Error('Переместите сечение внутрь области.');
    const state={...a.config.params,x:NaN,y:NaN,z:NaN};
    state[a.v[0]]=a.t;if(a.is3)state[a.v[1]]=a.s;
    const read=el=>{
     let src=el.value.replace(/(\d),(\d)/g,'$1.$2');
     const angle=v=>'('+String(v)+')';
     src=src.replace(/phi|φ|ϕ/g,angle(state.φ)).replace(/theta|θ/g,angle(state.θ)).replace(/r(?![a-z])/g,angle(state.r));
     if(/[xyz]/.test(src.replace(/exp/g,'').replace(/max/g,'').replace(/[xyz]/g,x=>a.v.slice(0,-1).includes(x)?'':x)))throw Error('В границе можно использовать только параметры и уже зафиксированные координаты.');
     const v=LabMath.compile('('+src+')=0').distance(state);
     if(!Number.isFinite(v))throw Error('Проверьте значение границы.');
     return v
    };
    const answer=[...form.querySelectorAll('input')].map(read);
    const [lo,hi]=a.lines[0],within=(x,y)=>Math.abs(x-y)<.00101;
    if(answer[0]>answer[1])throw Error('Нижняя граница не может превышать верхнюю.');
    const correct=within(lo,answer[0])&&within(hi,answer[1]);
    a.trial=correct?null:answer;
    $('feedback').textContent=correct?'Верно для этого сечения. Переместите его и проверьте себя ещё раз.':
     'Фиолетовым показан ваш ответ. Проверьте '+(within(lo,answer[0])?'верхнюю границу.':within(hi,answer[1])?'нижнюю границу.':'обе границы.');
    setInner()
   }catch(err){$('feedback').textContent=err.message}
  }
 }
 $('practice-limits').ontoggle=()=>{
  const yes=$('practice-limits').open;editor.classList.toggle('practicing',yes);
  if(!active)return;
  active.trial=null;
  if(yes){pause();training();$('practice-limits').scrollIntoView({block:'nearest'})}
  setInner()
 };
 function showCompare(){
  if(!active)return;
  pause();const a=active,body=panel.querySelector('.dialog-body');
  panel.showModal();
  const options=a.is3?[a.mode,...modeList(true).filter(m=>m!==a.mode)]:modeList(false);
  body.innerHTML='<p>Во всех записях область и функция одинаковы. Сравните число участков, границы и множитель при замене координат.</p><div id="methods-grid"></div>';
  for(const [index,mode]of options.entries()){
   const box=document.createElement('section');
   box.innerHTML='<h3>'+typeName(mode)+'</h3><div class="compare-lines">Находим пределы…</div>';
   $('methods-grid').append(box);
   setTimeout(()=>{
    if(!panel.open||!box.isConnected)return;
    const content=box.querySelector('.compare-lines');
    try{
     const cfg={...a.config,mode},sol=mode===a.mode?a.solution:solve(cfg,a.is3);
     const count=sol.parts.reduce((n,p)=>n+p.bands.reduce((s,b)=>s+(b.inner?.length||1),0),0);
     content.innerHTML='<div class="compare-caption">'+math(order(mode))+'<span>Слагаемых · '+count+'</span></div>'+transformed(mode)+formulaList(sol,mode,a.density,false)+(sol.warning?'<small>'+escape(sol.warning)+'</small>':'');
     const go=document.createElement('button');go.textContent=mode===a.mode?'Текущий порядок':'Открыть сечение';
     go.onclick=()=>{panel.close();change(mode)};box.append(go)
    }catch(err){content.textContent=err.message}
   },10+index*35)
  }
 }
 $('compare').onclick=showCompare;$('compare-close').onclick=()=>panel.close();
 panel.onclick=e=>{if(e.target===panel){const b=panel.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)panel.close()}};
 // Keep the cut and camera with the drawing. Cancel asynchronous work before
 // another workspace takes ownership of the result panel.
 function suspend(){
  pause();stopWork();
  const state={grid:$('cut-grid').getAttribute('aria-pressed')==='true'};
  if(active){
   state.outer=active.t;state.middle=middle.value;
   if(active.is3){
    const {yaw,pitch,panX,panY,zoom}=solidView;
    state.volume={yaw,pitch,panX,panY,zoom}
   }else state.plane=planeView.camera()
  }
  active=null;pending=false;
  return state
 }
 function resume(state={}){
  const grid=state.grid??true;
  $('cut-grid').setAttribute('aria-pressed',grid);
  planeView.grid(grid);
  if(!active)return;
  if(active.is3){
   Object.assign(solidView,{grid},state.volume);
   volume.draw()
  }else if(state.plane)planeView.restore(state.plane);
  if(Number.isFinite(state.outer)){
   middle.value=state.middle;setOuter(state.outer)
  }
 }
 return {sync,pause,example,taskOptions,suspend,resume}
})();
