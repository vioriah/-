// B identifiers are keyed by the original photograph. The table follows
// course order, so the first two sets differ from the photo order.
window.Coursework=(()=>{
 'use strict';
 const blocks=[
  {no:1,photo:2,title:'Двойные и тройные интегралы',topics:[
   ['Практикум по неопределённым интегралам',[],['Четыре примера с решениями','index.html#bank/practice']],
   ['Построение области интегрирования',['1.1','1.2']],
   ['Смена порядка интегрирования',['1.1','1.2']],
   ['Переход в полярные координаты',['1.1','1.2']],
   ['Площадь поверхности',['2.1','2.2']],
   ['Масса тройным интегралом в цилиндрических координатах',['4.1','4.2']],
   ['Объём тройным интегралом',['3.1','3.2']]
  ]},
  {no:2,photo:1,title:'Криволинейные интегралы',topics:[
   ['Криволинейный интеграл I рода',['1.1','1.2']],
   ['Полный дифференциал',['2.1','2.2']],
   ['Криволинейный интеграл II рода',['3.1','3.2']],
   ['Формула Грина',['3.1','3.2']]
  ]},
  {no:3,photo:3,title:'Поверхностные интегралы и теория поля',topics:[
   ['Поверхностный интеграл I рода',['1.1','1.2']],
   ['Поверхностный интеграл II рода',['2.1','2.2']],
   ['Формула Стокса',['3.1','3.2']],
   ['Формула Остроградского — Гаусса',['4.1','4.2']],
   ['Термины теории поля',[],['Словарь и определения','index.html#bank/terms']]
  ]}
 ];
 const tasks=Problems.filter(t=>t.source==='B');
 const byId=new Map(tasks.map(t=>[t.id,t])),meta=new Map();
 const topics=[];
 for(const block of blocks){
  block.tasks=tasks.filter(t=>t.number.startsWith(block.photo+'·')).sort((a,b)=>a.number.localeCompare(b.number,'ru',{numeric:true}));
  for(const t of block.tasks){
   const number=t.number.split('·')[1];
   meta.set(t.id,{block,number,variant:+number.split('.')[1],topics:[]})
  }
  block.topics=block.topics.map(([title,numbers,resource],index)=>{
   const topic={key:block.no+'-'+(index+1),block,title,resource,tasks:numbers.map(n=>byId.get('B'+block.photo+'·'+n))};
   topics.push(topic);
   for(const t of topic.tasks)meta.get(t.id).topics.push(topic);
   return topic
  })
 }
 const label=t=>{
  const m=meta.get(t.id);
  return m?'КР '+m.block.no+' · № '+m.number:({D:'Демидович',M:'Минорский'})[t.source]+' № '+t.number
 };
 function searchText(t){
  const m=meta.get(t.id);
  return m?['контрольная работа '+m.block.no,'кр'+m.block.no,'вариант '+m.variant,'с доски',m.block.title,...m.topics.map(p=>p.title)].join(' '):''
 }
 const solutions={
  'B2·3.1':[
   {title:'Переходим к радиусу',body:'Область симметрична относительно оси Oz. В плоскости через эту ось видны прямая и парабола.',tex:'r^2=x^2+y^2,\\quad z_1=r,\\quad z_2=20-r^2'},
   {title:'Находим круг проекции',body:'На границе высоты совпадают. Радиус неотрицателен, поэтому корень −5 отбрасываем.',tex:'r^2+r-20=(r-4)(r+5)=0,\\quad 0\\le r\\le 4'},
   {title:'Составляем тройной интеграл',body:'Отрезок по z идёт от конуса до параболоида. Множитель r входит в элемент объёма.',tex:'V=\\int_0^{2\\pi}\\!d\\varphi\\int_0^4\\!dr\\int_r^{20-r^2}r\\,dz'},
   {title:'Вычисляем объём',body:'Интегрируем высоту столбика с учётом радиуса и полного оборота.',tex:'V=2\\pi\\left[10r^2-\\frac{r^3}{3}-\\frac{r^4}{4}\\right]_0^4=\\frac{448\\pi}{3}'}
  ],
  'B2·3.2':[
   {title:'Находим линию пересечения',body:'На параболоиде r² = z − 1 и z ≥ 1. Из двух корней подходит только 3.',tex:'z^2+z-12=0,\\quad z=3,\\quad r=\\sqrt{2}'},
   {title:'Определяем высоту столбика',body:'Снизу расположен параболоид, сверху — верхняя полусфера. Проекция тела на плоскость xy представляет собой круг.',tex:'0\\le r\\le\\sqrt{2},\\qquad 1+r^2\\le z\\le\\sqrt{11-r^2}'},
   {title:'Переходим в цилиндрические координаты',body:'Весь круг проходит один полный оборот. Заменяем элемент объёма на r dz dr dφ.',tex:'V=\\int_0^{2\\pi}\\!d\\varphi\\int_0^{\\sqrt{2}}\\!dr\\int_{1+r^2}^{\\sqrt{11-r^2}}r\\,dz'},
   {title:'Вычисляем объём',body:'Для слагаемого с корнем делаем замену u = 11 − r².',tex:'V=2\\pi\\left[-\\frac{(11-r^2)^{3/2}}{3}-\\frac{r^2}{2}-\\frac{r^4}{4}\\right]_0^{\\sqrt{2}}=\\frac{22\\pi}{3}(\\sqrt{11}-3)'}
  ]
 };
 // The original two mass solutions use Cartesian bounds. Add the change
 // of variables from the table while keeping the original worked pages.
 const cylindrical={
  'B2·4.1':[
   'Проекция — треугольник в первой четверти. Граница x/4 + y/3 = 1 задаёт максимальный радиус луча.',
   'a=\\frac{\\cos\\varphi}{4}+\\frac{\\sin\\varphi}{3},\\quad 0\\le r\\le 1/a',
   'M=\\int_0^{\\pi/2}\\!d\\varphi\\int_0^{1/a}\\!dr\\int_{1-ar}^{2(1-ar)}2r^2\\cos\\varphi\\,dz',
   'M=\\frac16\\int_0^{\\pi/2}\\frac{\\cos\\varphi}{a^3}\\,d\\varphi=\\frac16\\int_0^\\infty\\frac{dt}{(1/4+t/3)^3}=4'
  ],
  'B2·4.2':[
   'Лучи между y = 0 и y = 2x заканчиваются на прямой x = 2. Для вертикального отрезка заменяем x на r cos φ.',
   '0\\le\\varphi\\le\\arctan 2,\\quad 0\\le r\\le 2/\\cos\\varphi',
   'M=\\int_0^{\\arctan 2}\\!d\\varphi\\int_0^{2/\\cos\\varphi}\\!dr\\int_{2-r\\cos\\varphi}^{4}2zr\\,dz',
   'M=\\frac{92}{3}\\int_0^{\\arctan 2}\\frac{d\\varphi}{\\cos^2\\varphi}=\\frac{92}{3}\\int_0^2 dt=\\frac{184}{3}'
  ]
 };
 const polar={
  'B2·1.1':[
   'Пусть α = arctg 2. Радиус ограничен дугой окружности. Справа от оси Oy луч входит в область на параболе, слева начинается в точке O.',
   '\\alpha\\le\\varphi\\le\\frac{\\pi}{2},\\qquad \\frac{4\\cos\\varphi}{\\sin^2\\varphi}\\le r\\le\\sqrt{5}',
   '\\frac{\\pi}{2}\\le\\varphi\\le\\pi-\\alpha,\\qquad 0\\le r\\le\\sqrt{5}'
  ],
  'B2·1.2':[
   'Пусть α = arctg 2, β = arctg (1/2). Луч выходит из области на окружности, затем на прямой x = 2, затем на гиперболе xy = 2.',
   '-\\frac{\\pi}{2}\\le\\varphi\\le0,\\qquad 0\\le r\\le2\\cos\\varphi',
   '0\\le\\varphi\\le\\beta,\\qquad 0\\le r\\le\\frac{2}{\\cos\\varphi}',
   '\\beta\\le\\varphi\\le\\alpha,\\qquad 0\\le r\\le\\sqrt{\\frac{2}{\\sin\\varphi\\cos\\varphi}}'
  ]
 };
 function drawingMode(id,topic){
  if(!polar[id])return {};
  if(topic==='1-4')return {mode:'polar'};
  const original=id==='B2·1.1'?'yx':'xy';
  return {mode:topic==='1-2'?original:original.split('').reverse().join('')}
 }
 return {tasks,topics,blocks,meta,label,searchText,solutions,cylindrical,polar,drawingMode}
})();
