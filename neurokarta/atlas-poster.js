// Print an independent vector copy, including the formulas referenced by <use>.
// The optional preview flag prepares an A0 page for a PDF export without a dialog.
window.AtlasPrint = async function AtlasPrint(preview = false) {
  const source = document.querySelector('#scene');
  const world = source.querySelector('#world');
  const ns = 'http://www.w3.org/2000/svg';
  const id = 'atlas-print';
  document.getElementById(id)?.dispose();
  const page = document.createElement('section');
  page.id = id;
  page.setAttribute('aria-label', 'Карта для печати');
  const style = document.createElement('style');
  style.textContent = `
    @page { size: 1189mm 841mm; margin: 0 }
    #atlas-print {
      position: fixed; top: 0; left: 0; width: 1189mm; height: 841mm; margin: 0;
      border: 0; overflow: hidden; padding: 0; visibility: hidden; pointer-events: none;
      print-color-adjust: exact; -webkit-print-color-adjust: exact;
    }
    #atlas-print > svg { width: 100%; height: 100%; display: block }
    #atlas-print text { font-family: "Atlas Mono", "DejaVu Sans Mono", monospace; font-kerning: none; font-variant-ligatures: none }
    #atlas-print .vertex:not(.law) .shell { fill: #fffdf7 }
    #atlas-print .vertex.summary .shell { fill: #f6d781; stroke: #514384 }
    #atlas-print .vertex .shell { rx: 9px }
    #atlas-print .wire { fill: none; stroke-linejoin: round }
    #atlas-print .annotation rect { fill: #fff9df }
    #atlas-print .annotation text { font-weight: 500 }
    @media print {
      html:has(#atlas-print), html body.atlas:has(#atlas-print) {
        display: block !important; width: 1189mm !important; height: 841mm !important;
        margin: 0 !important; padding: 0 !important; border: 0 !important;
        overflow: hidden !important; scrollbar-gutter: auto !important;
      }
      body > :not(#atlas-print) { display: none !important }
      #atlas-print { visibility: visible; position: absolute; break-inside: avoid }
    }
  `;
  page.append(style);
  const paper = document.createElementNS(ns,'svg');
  const width = 7040, height = width * 841 / 1189;
  paper.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
  const ink='#101b30', violet='#514384', blue='#214eeb', rust='#b74213', gold='#f6d781';
  const white='#fffdf7', cream='#fff9df', rule='#d8c8a1';
  function el(parent, tag, attrs={}, txt) {
    const e=document.createElementNS(ns,tag);
    for(const [name,value] of Object.entries(attrs)) e.setAttribute(name,value);
    if(txt!==undefined) e.textContent=txt;
    parent.append(e);
    return e
  }
  const group=(parent,x,y)=>el(parent,'g',{transform:'translate('+x+' '+y+')'});
  const box=(p,x,y,w,h,fill,rx=0)=>el(p,'rect',{x,y,width:w,height:h,fill,rx});
  const path=(p,d,stroke,w=3,fill='none')=>el(p,'path',{d,stroke,'stroke-width':w,fill,'stroke-linejoin':'round','stroke-linecap':'round'});
  const line=(p,x,y,x2,y2,c,w)=>path(p,'M'+x+' '+y+'L'+x2+' '+y2,c,w);
  const ellipse=(p,cx,cy,rx,ry,stroke,fill='none',w=3)=>el(p,'ellipse',{cx,cy,rx,ry,stroke,fill,'stroke-width':w});
  function arrow(p,x,y,u,v,c,w=4) {
    const a=Math.atan2(v-y,u-x),head=t=>[u-16*Math.cos(a+t),v-16*Math.sin(a+t)].join(' ');
    line(p,x,y,u,v,c,w);
    path(p,'M'+head(-.53)+'L'+u+' '+v+'L'+head(.53),c,w)
  }
  function label(p,x,y,str,size=31,color=ink,weight=500,anchor='start') {
    return el(p,'text',{x,y,fill:color,'font-size':size,'font-weight':weight,'text-anchor':anchor},str)
  }
  function lines(p,x,y,list,size=30,color=ink,step=43,weight=500) {
    list.forEach((s,i)=>label(p,x,y+i*step,s,size,color,weight))
  }
  page.append(paper);
  box(paper,0,0,width,height,cream);
  const defs=source.querySelector('#glyphs').cloneNode(true);
  paper.append(defs);
  const map=group(paper,26,28);
  // Retain the source coordinates, not the camera crop or the training layers.
  for(const original of world.children) {
    const type=['wire','annotation','vertex'].find(c=>original.classList.contains(c));
    if(!type && !(original.localName==='g' && original.querySelector('text') && original.textContent.includes('Интегралы и теория поля')))continue;
    const item=original.cloneNode(true);
    for(const node of [item,...item.querySelectorAll('[style], [role], [tabindex], [aria-pressed], [hidden]')]) {
      for(const key of ['tabindex','role','aria-pressed','hidden','style']) node.removeAttribute(key)
    }
    if(type){
      const kind=type==='vertex'?ATLAS.nodes.find(n=>n.id===item.dataset.key)?.kind:null;
      item.setAttribute('class',type+(kind?' '+kind:''))
    }
    item.querySelectorAll('.rim').forEach(n=>n.remove());
    map.append(item)
  }
  // Unique names prevent Chrome resolving a printed formula against hidden UI defs.
  for(const node of paper.querySelectorAll('[id]'))node.id='a0-'+node.id;
  for(const node of paper.querySelectorAll('use, [marker-end], [marker-start], [marker-mid]')){
    for(const attr of [...node.attributes]){
      if(attr.localName==='href' && attr.value.startsWith('#'))attr.value='#a0-'+attr.value.slice(1);
      if(attr.localName.startsWith('marker-'))attr.value=attr.value.replace('url(#','url(#a0-')
    }
  }
  const panel=group(paper,6060,0);
  box(panel,0,0,980,height,white);
  line(panel,0,0,0,height,rule,3);
  box(panel,0,0,980,550,gold);
  label(panel,66,94,'КАК ЧИТАТЬ СВЯЗИ',30,violet,700);
  label(panel,62,197,'Два входа в формулу',64,ink,700);
  lines(panel,66,284,[
    'Найдите на схеме цветной узел теоремы.',
    'Проследите две стрелки в обратную',
    'сторону. Что измеряют на границе?',
    'Что нужно сложить внутри?',
    'Выберите более удобный расчёт.'
  ],34,ink,49);
  const laws=[
    {name:'Грин',c:violet,marks:['∂D','D'],a:'Обход контура',b:'Вращение в области',
     expr:'Циркуляция равна интегралу от Qₓ − Pᵧ.',
     key:['Идите так, чтобы область оставалась',
          'слева. Внешний край обходят против',
          'часовой стрелки, край отверстия',
          'обходят по часовой стрелке.'],
     trap:['Если пропустить внутренний контур,',
           'часть границы выпадет из расчёта.']},
    {name:'Стокс',c:blue,marks:['∂S','S'],a:'Обход края',b:'Поток ротора',
     expr:'Оба пути дают одну циркуляцию.',
     key:['Согласуйте обход края с нормалью.',
          'Большой палец правой руки направьте',
          'по нормали. Согнутые пальцы укажут',
          'положительное направление обхода.'],
     trap:['Проверьте, что через поверхность',
           'вы считаете поток ротора поля.']},
    {name:'Гаусс',c:rust,marks:['∂V','V'],a:'Поток наружу',b:'Источники в теле',
     expr:'Поток равен интегралу от дивергенции.',
     key:['Убедитесь, что оболочка замкнута,',
          'а нормали направлены наружу.',
          'Для открытой поверхности добавьте',
          'недостающую часть границы тела.'],
     trap:['Вычтите поток через добавленную часть',
           'из потока через всю оболочку.']}
  ];
  laws.forEach((law,i)=>{
    const p=group(panel,0,550+i*1245),col=law.c;
    line(p,65,0,915,0,i?rule:gold,3);
    label(p,65,103,law.name,57,col,750);
    const g=group(p,490,320);
    if(i===0) {
      ellipse(g,0,0,258,133,col,'#eae5f9',5);
      ellipse(g,0,0,99,50,col,white,4);
      arrow(g,-32,133,35,133,col,6);
      arrow(g,32,-133,-35,-133,col,6);
      arrow(g,24,50,-24,50,col,5);
      arrow(g,-24,-50,24,-50,col,5);
      label(g,159,13,'D',39,col,700);
      label(g,-352,10,'∂D',38,col,700)
    }else if(i===1){
      path(g,'M-223 68C-189 -233 189 -233 223 68A223 62 0 0 1 -223 68Z',col,5,'#e2e9ff');
      path(g,'M-223 68A223 62 0 0 1 223 68',col,3).setAttribute('stroke-dasharray','10 10');
      for(const sign of [-1,1])path(g,'M0 -157Q'+sign*124+' -95 '+sign*125+' 117',col,2);
      path(g,'M-193 -43Q0 37 193 -43',col,2);
      arrow(g,-32,130,32,130,col,6);
      arrow(g,128,-80,203,-163,rust,5);
      label(g,224,-143,'n',38,rust,700);
      label(g,-95,-40,'S',38,col,700);
      label(g,-331,84,'∂S',38,col,700)
    }else {
      ellipse(g,0,0,136,136,col,'#ffe3bf',4);
      ellipse(g,0,0,56,136,col,'none',2);
      ellipse(g,0,0,136,42,col,'none',2);
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4,dx=Math.cos(a),dy=Math.sin(a);
        arrow(g,136*dx,136*dy,184*dx,184*dy,col,5)
      }
      label(g,0,13,'V',41,col,700,'middle');
      label(g,-273,15,'∂V',39,col,700)
    }
    const branch=group(p,0,540);
    for(const [j,task] of [law.a,law.b].entries()){
      const x=266+j*448;
      label(branch,x,28,task,32,col,650,'middle');
      path(branch,'M'+x+' 51V82H490',col,4)
    }
    arrow(branch,490,82,490,130,col,4);
    box(p,60,693,860,92,col,14);
    label(p,490,751,law.expr,32,'#fff',700,'middle');
    lines(p,66,845,law.key,34,ink,47);
    box(p,66,1051,8,122,gold);
    lines(p,104,1094,law.trap,32,col,46,650)
  });
  // A single field and the same equator link all three readings of the map.
  const bottom=group(paper,0,4310);
  box(bottom,0,0,width,height-4310,white);
  line(bottom,0,0,width,0,rule,3);
  label(bottom,94,104,'Одна окружность, три расчёта',57,ink,750);
  label(bottom,1240,99,'F = (−y, x, 0)     Круг радиуса 1 в плоскости xy с центром в начале координат. Обход против часовой стрелки, если смотреть сверху.',33,ink,500);
  const cases=[
    ['Обойти окружность','2π',[
      'На окружности поле направлено по касательной.',
      'Проекция на единичную касательную всюду равна 1.',
      'По Грину можно сразу удвоить площадь круга.'
    ],'Qₓ − Pᵧ = 1 − (−1) = 2         2 · π = 2π'],
    ['Сравнить диск и купол','2π',[
      'Замените круг верхней полусферой с внешней нормалью.',
      'Край и обход сохранились. Поток ротора можно считать',
      'через плоский круг с нормалью вверх.'
    ],'rot F = (0, 0, 2)              2 · π = 2π'],
    ['Добавить нижнюю полусферу','0',[
      'Найдите поток самого поля через всю сферу.',
      'В каждой точке поле направлено вдоль поверхности,',
      'поэтому его проекция на нормаль равна нулю.'
    ],'div F = 0                      0 · 4π/3 = 0']
  ];
  cases.forEach(([title,result,body,calc],i)=>{
    const p=group(bottom,94+1990*i,159),col=laws[i].c;
    line(p,0,0,1877,0,col,6);
    label(p,0,92,title,46,col,750);
    label(p,1877,92,result,60,col,750,'end');
    lines(p,0,180,body,36,ink,54);
    label(p,0,392,calc,38,col,650)
  });
  const check=group(bottom,6060,0);
  box(check,0,0,980,height-4310,gold);
  label(check,65,104,'Проверьте себя',48,ink,750);
  lines(check,65,197,[
    'Смените направление обхода.',
    'Какие из трёх ответов изменятся?',
    'Что придётся сделать с нормалью',
    'к верхней полусфере?'
  ],34,ink,48);
  line(check,65,410,912,410,violet,2);
  lines(check,65,483,[
    'Первые два станут равны −2π.',
    'Смените нормаль вместе с обходом.',
    'Поток через сферу останется нулевым.'
  ],32,violet,45,650);

  function dispose() {
    window.removeEventListener('afterprint',dispose);
    page.remove()
  }
  page.dispose=dispose;
  document.body.append(page);
  await document.fonts.ready;
  if(!page.isConnected)return;
  // Refit the caption text even when the interactive atlas was hidden at load.
  const fit=[...map.querySelectorAll('text[data-span]')];
  fit.forEach(t=>t.removeAttribute('transform'));
  const factors=fit.map(t=>+t.dataset.span/t.getComputedTextLength());
  fit.forEach((t,i)=>{
    if(factors[i]<1){
      const x=+t.getAttribute('x');
      t.setAttribute('transform','translate('+x*(1-factors[i])+' 0) scale('+factors[i]+' 1)')
    }
  });
  if(preview===true)return page;
  window.addEventListener('afterprint',dispose,{once:true});
  try{window.print()}catch(error){dispose();throw error}
};
