// A geometric prediction, an experiment with a compass, and an analytic check.
window.ParabolaLab=function(el){
 const raw=String.raw;
 const math=s=>window.katex.renderToString(s,{throwOnError:true,strict:'ignore'});
 const fmt=n=>Number(n.toFixed(3)).toString().replace('.',',').replace('-','−');
 const distance=n=>(Math.abs(n-Number(n.toFixed(3)))<1e-10?' = ':' ≈ ')+fmt(n);
 const root=el.ownerDocument.createElement('div');
 root.className='prb-lab';
 root.innerHTML=`
 <style>
 .prb-lab{font-size:1rem;color:var(--graphite);min-width:0;line-height:1.45;letter-spacing:-.025em}
 .prb-lab p{font-size:1rem;line-height:1.45;margin:0 0 10px;color:var(--graphite)}
 .prb-lab [hidden]{display:none!important}
 .prb-lab .katex{font-size:1.13em}
 .prb-lab .prb-plot{display:block;width:100%;height:auto;border:1px solid var(--rule,#ded5c3);border-radius:8px;background:var(--cream);overflow:hidden;user-select:none}
 .prb-plot text{font-family:inherit;font-weight:550;font-size:16px;paint-order:stroke;stroke:var(--cream);stroke-width:4;stroke-linejoin:round}
 .prb-plot .prb-handle{touch-action:none;cursor:ns-resize}
 .prb-lab .prb-height,.prb-lab .prb-replay,.prb-lab .prb-numbers{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:5px 10px}
 .prb-lab .prb-height{margin:10px 0 0;color:var(--violet);font-size:.92rem;font-weight:600}
 .prb-lab output{background:var(--honey);color:var(--graphite);padding:1px 8px;min-width:5.7ch;text-align:center;border-radius:4px}
 .prb-lab .prb-slider{accent-color:var(--cobalt);width:100%;height:30px;display:block;cursor:pointer;margin:0 0 4px}
 .prb-lab .prb-row{display:flex;gap:6px}
 .prb-lab .prb-row button{flex:1;min-height:36px;margin:0;border:1px solid var(--rule,#ded5c3);border-radius:6px;font-size:.9rem;background:white;color:var(--violet);font-weight:600;padding:4px}
 .prb-lab .prb-row button:is(:hover,[aria-pressed=true]){background:var(--cream);color:var(--cobalt);border-color:var(--cobalt)}
 .prb-lab .prb-predict{margin-top:15px}
 .prb-lab .prb-predict button{font-size:1rem;min-height:42px;border-color:var(--cobalt);color:var(--cobalt)}
 .prb-lab .prb-predict button:hover{color:white;background:var(--cobalt)}
 .prb-lab :is(button,summary,input):focus-visible{outline:2px solid var(--cobalt);outline-offset:2px}
 .prb-lab .prb-result{margin-top:14px}
 .prb-lab .prb-replay{font-size:.9rem;color:var(--violet)}
 .prb-lab .prb-replay button,.prb-lab summary{color:var(--cobalt);font-weight:600;font-size:.9rem;cursor:pointer;padding:6px 0;text-align:left}
 .prb-lab .prb-replay button:hover,.prb-lab summary:hover{text-decoration:underline;text-underline-offset:3px}
 .prb-lab .prb-numbers{font-size:.93rem;padding:8px 10px;margin:4px 0 10px;border-left:3px solid var(--honey);background:var(--cream)}
 .prb-lab .prb-numbers strong{color:var(--clay)}
 .prb-lab .prb-normal{display:flex;align-items:center;gap:8px;cursor:pointer;font-size:.92rem;color:var(--violet);font-weight:600;margin:5px 0 8px;min-height:28px}
 .prb-lab .prb-normal input{margin:0;accent-color:var(--cobalt);width:17px;height:17px;flex:none}
 .prb-lab details{border-top:1px solid var(--rule,#ded5c3);margin-top:10px;padding-top:4px}
 .prb-lab .prb-formula{text-align:center;margin:7px 0 10px;color:var(--violet);overflow:auto;padding:3px 0}
 </style>
 <p>Двигайте точку ${math('P=(0,h)')} по вертикали. Сколько точек параболы ${math('y=x^2')} ближе всего к ${math('P')}?</p>
 <svg xmlns="http://www.w3.org/2000/svg" class="prb-plot" role="img" viewBox="0 0 350 254" stroke-linecap="round" stroke-linejoin="round"></svg>
 <label><span class="prb-height"><span>Высота ${math('h')}</span><output></output></span>
 <input class="prb-slider" aria-label="Высота точки P" type="range" min="0.2" max="2" step="0.05" value="1"></label>
 <div class="prb-row prb-presets" role="group" aria-label="Выбрать высоту">${[.25,.5,1,1.5].map(h=>'<button type="button" data-height="'+h+'">'+fmt(h)+'</button>').join('')}</div>
 <div class="prb-row prb-predict" role="group" aria-label="Сколько ближайших точек?"><button type="button" data-guess="1">Одна</button><button type="button" data-guess="2">Две</button></div>
 <div class="prb-result" hidden>
  <div class="prb-replay"><strong></strong><button type="button">Скрыть ответ</button></div>
  <div class="prb-numbers"><strong></strong><span></span></div>
  <p class="prb-finding"></p>
  <label class="prb-normal"><input type="checkbox">Показать касательную</label>
  <p class="prb-explain" hidden></p>
  <details>
   <summary>Проверить по производной</summary>
   <p>Для точки ${math('Q=(x,x^2)')} найдём минимум квадрата расстояния ${math('PQ')}.</p>
   <div class="prb-formula">${math('D(x)=x^2+(x^2-h)^2')}<br>${math(raw`D'(x)=2x(1+2x^2-2h)`)}</div>
   <p>При ${math(raw`h\le\tfrac12`)} производная меняет знак с минуса на плюс только в нуле. На самой границе ${math(raw`D(x)=x^4+\tfrac14`)}, так что минимум по-прежнему один.</p>
   <p>При ${math(raw`h>\tfrac12`)} в нуле уже локальный максимум. Два минимума достигаются в точках с координатами</p>
   <div class="prb-formula">${math(raw`x=\pm\sqrt{h-\tfrac12},\quad y=h-\tfrac12.`)}</div>
   <p>Подставьте их в ${math('D')} и извлеките корень. Получится ${math(raw`d_{\min}=\sqrt{h-\tfrac14}`)}.</p>
  </details>
 </div>
 <span class="prb-live" role="status" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"></span>`;
 el.replaceChildren(root);
 const get=s=>root.querySelector(s);
 const plot=get('.prb-plot'),slider=get('.prb-slider'),normal=get('.prb-normal input');
 const x0=175,y0=222,u=90;
 const blue='var(--cobalt)',violet='var(--violet)',ink='var(--graphite)',clay='var(--clay)';
 const line=(a,b,c,d,color,w=1,more='')=>`<path d="M${a} ${b}L${c} ${d}" stroke="${color}" stroke-width="${w}" ${more}/>`;
 const label=(x,y,t,col=ink)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${col}">${t}</text>`;
 const dot=(x,y,col,r=4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" stroke="var(--cream)" stroke-width="1.6"/>`;
 const grid=[];
 for(let i=-3;i<=3;i++)grid.push(line(x0+i*u/2,0,x0+i*u/2,254,violet));
 for(let i=0;i<5;i++)grid.push(line(0,y0-i*u/2,350,y0-i*u/2,violet));
 const axis='<g opacity=".11">'+grid.join('')+'</g>'+line(13,y0,337,y0,ink,1.4)+line(x0,232,x0,10,ink,1.4)+
   '<path d="M330 218l7 4-7 4 M171 17l4-7 4 7" fill="none" stroke="'+ink+'" stroke-width="1.4"/>'+
   label(338,243,'x')+label(189,18,'y')+label(85,243,'−1')+label(265,243,'1')+label(174,244,'O')+
   label(13,137,'1',violet)+label(13,47,'2',violet);
 // A quadratic Bézier represents y=x² exactly. Both axes use u pixels per unit.
 const arc=`<path d="M${x0-1.6*u} ${y0-2.56*u} Q${x0} ${y0+2.56*u} ${x0+1.6*u} ${y0-2.56*u}" fill="none" stroke="${blue}" stroke-width="3.2"/>`;
 let shown=false,drag=null;
 function render(guess){
  const h=Number(slider.value),two=h>.5,px=x0,py=y0-h*u;
  const q=two?Math.sqrt(h-.5):0,ax=x0+q*u,ay=y0-q*q*u,d=two?Math.sqrt(h-.25):h;
  get('output').textContent=fmt(h);
  slider.setAttribute('aria-valuetext',fmt(h));
  for(const b of root.querySelectorAll('[data-height]'))b.setAttribute('aria-pressed',Number(b.dataset.height)===h);
  get('.prb-predict').hidden=shown;get('.prb-result').hidden=!shown;
  let g=axis;
  if(shown)g+=`<circle cx="${px}" cy="${py}" r="${d*u}" fill="var(--honey)" fill-opacity=".20" stroke="${clay}" stroke-width="1.6" stroke-dasharray="5 5"/>`;
  g+=arc+dot(x0,y0,ink);
  if(shown){
   if(normal.checked){
    const z=Math.hypot(1,2*q),tx=1/z,ty=-2*q/z,nx=ty,ny=-tx,l=60;
    g+=line(ax-l*tx,ay-l*ty,ax+l*tx,ay+l*ty,violet,2.4);
    const point=(t,n)=>[ax+t*tx+n*nx,ay+t*ty+n*ny].join(' ');
    g+=`<path d="M${point(9,0)}L${point(9,9)}L${point(0,9)}" fill="none" stroke="${violet}" stroke-width="1.6"/>`;
   }
   for(const sign of two?[-1,1]:[1]){
    const x=x0+sign*q*u;
    g+=line(px,py,x,ay,clay,2.8)+dot(x,ay,clay,5);
    if(two)g+=label(x+sign*17,ay+13,sign<0?'A':'B',clay)
   }
   const count=two?2:1;
   const heading=(guess?(guess===count?'Верно. ':'Проверьте. '):'')+(two?'Две точки':'Одна точка');
   get('.prb-replay strong').textContent=heading;
   get('.prb-numbers strong').textContent='Минимум'+distance(d);
   get('.prb-numbers span').textContent='PO = '+fmt(h);
   const result=two?'Окружность с центром P впервые касается параболы сразу в A и B. До вершины O дальше.':h===.5?'При h = 0,5 касание ещё одно, в вершине O. Поднимите P на один шаг и сравните.':'Первое касание приходится на вершину O. Поднимайте P и найдите высоту, после которой касание раздвоится.';
   get('.prb-finding').textContent=result;
   get('.prb-explain').hidden=!normal.checked;
   get('.prb-explain').textContent=two?'В точке B отрезок PB перпендикулярен касательной и лежит на нормали. PO тоже идёт по нормали, но он длиннее.':'Касательная в O горизонтальна. Отрезок PO перпендикулярен ей и лежит на нормали к параболе.';
   get('.prb-live').textContent=heading+'. Минимальное расстояние'+distance(d)+'. '+result
  }else get('.prb-live').textContent='';
  g+=dot(px,py,ink,6)+label(px+17,py-7,'P')+`<circle class="prb-handle" cx="${px}" cy="${py}" r="21" fill="transparent"/>`;
  plot.innerHTML=g;
  plot.setAttribute('aria-label','Парабола y равно x в квадрате. Точка P на высоте '+fmt(h)+(shown?(two?'. Два кратчайших отрезка PA и PB.':'. Кратчайший отрезок PO.'):''))
 }
 slider.oninput=()=>render();
 normal.onchange=()=>render();
 get('.prb-presets').onclick=e=>{if(e.target.dataset.height){slider.value=e.target.dataset.height;render()}};
 get('.prb-predict').onclick=e=>{
  if(!e.target.dataset.guess)return;
  shown=true;render(Number(e.target.dataset.guess));
  get('.prb-replay button').focus({preventScroll:true})
 };
 get('.prb-replay button').onclick=()=>{
  shown=false;normal.checked=false;get('details').open=false;render();slider.focus({preventScroll:true})
 };
 plot.onpointerdown=e=>{
  if(drag!==null||e.button!==0||!e.target.classList.contains('prb-handle'))return;
  drag=e.pointerId;plot.setPointerCapture(drag)
 };
 plot.onpointermove=e=>{
  if(e.pointerId!==drag)return;
  const pos=plot.createSVGPoint();pos.x=e.clientX;pos.y=e.clientY;
  slider.value=(y0-pos.matrixTransform(plot.getScreenCTM().inverse()).y)/u;
  render()
 };
 plot.onpointerup=plot.onpointercancel=plot.onlostpointercapture=e=>{if(e.pointerId===drag)drag=null};
 render()
};
