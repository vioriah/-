(()=>{
const pages=[[7,13,20,25,32,37,43,48,54,59,66,71,75,80,87,92,96,100,104,109,112,117,121,125,130,134,137,141],[6,10,16,22,28,35,39,45,51,56,61,65,70,76,80,85,90,93,97,103,110,115,122,128,133],[7,12,18,24,30,35,40,46,52,57,62,66,73,79,84,91,95,101,108,115,121,127,133,140,146,155,161,168,174,180],[5,9,14,19,24,28,32,33,35,37,41,45,47,48,50,52,54,58,64,66,68,72,76]]
const titles=[
'Множества и операции|Функции и графики|Разложение на простые|Биекции и мощность|Счетность и диагональ Кантора|Вещественная прямая|Архимед и предел|Арифметика пределов|Частичные пределы|Фундаментальные последовательности|Топология прямой|Точки множества|Теорема Бэра и компактность|Предел в точке|Два замечательных предела|Непрерывность|Типы разрывов|Функция на компакте|Промежутки и обратная функция|Равномерная непрерывность|Производная в точке|Дифференцирование композиций|Производные элементарных функций|Теоремы о среднем|Сравнение малых величин|Формула Тейлора|Поиск экстремумов|Выпуклость и Йенсен',
'Первообразная|Подстановка и части|Координаты в ℝⁿ|Полнота и сходимость|Сравнение норм|Ограниченные функции|Открытость и замкнутость|Компактность|Предел отображения|Непрерывные отображения|Связность|Линейное приближение|Дифференциал отображения|Дифференцирование по нескольким переменным|Локальная обратимость|Неявное задание функции|Функциональная зависимость|Высшие производные|Экстремумы в ℝⁿ|Разбиение отрезка|Интегрируемость по Риману|Интегральные суммы|Критерии интегрируемости|Свойства интеграла|Лемма Морса',
'Частичные суммы|Сравнение рядов|Эйлерово разложение|Чередование знаков|Операции с рядами|Несобственные интегралы|Бета и гамма|Интеграл Пуассона|Локализация|Равномерная сходимость|Компактность семейств функций|Арцела и Асколи|Теорема Арцела|Критерий Дини|Радиус сходимости|Действия со степенными рядами|Суммирование по Чезаро|Производящие функции|Игра Пенни|Кратные суммы|Несобственное интегрирование|Параметр под интегралом|Равномерность по параметру|Дробный интеграл|Свертка на прямой|Периодическая свертка|Ортогональность и Пифагор|Сходимость разложения Фурье|Метод Фурье|Преобразование Фурье',
'Разбиения в ℝⁿ|Предел под интегралом|Повторное интегрирование|Интеграл по области|Допустимые области|Якобиан замены|Неподвижная точка Брауэра|Лемма о барабане|Неограниченные области|Переход к мере|Лебегова мера|Мера Хаусдорфа|Дробная размерность|Интегрирование по Лебегу|Мажорируемая сходимость|Площадь параметризации|Приложения формулы площади|Множества меры нуль|Критические значения и Сард|Сечения и коплощадь|Работа поля и формы|Перенос форм и Грин|Стокс и внешний дифференциал'
].map(s=>s.split('|'))
const names=['Предел и производная','Пространства и интеграл','Ряды и преобразования','Мера, интегралы и формы']
const river=[['areas','Области'],['differential','Дифференциал'],['boundary','Границы'],['theorems','Три формулы'],['integral','Работа и поток']]
const groups=[
[[1,'Как сравнить бесконечности?','Сопоставь каждому n число 2n. Четные числа занимают лишь часть натурального ряда, но эта биекция показывает, что мощности совпадают.',String.raw`n \mapsto 2n`,2,3],
[7,'Как узнать, есть ли предел?','На вещественной прямой достаточно сравнить далекие члены друг с другом. Условие Коши пригодится и для частичных сумм ряда.',String.raw`\lvert a_n-a_m\rvert<\varepsilon`,3,1],
[11,'Зачем нужна компактность?','Из любой последовательности в компакте можно выделить подпоследовательность с пределом в нем. На открытом интервале (0, 1) последовательность 1/n при n ≥ 2 уходит к отсутствующей границе.',String.raw`\frac1n \longrightarrow 0`,2,8],
[14,'Когда предел проходит сквозь функцию?','При непрерывности в a можно сначала перейти к пределу аргументов. Равномерная непрерывность дает один выбор δ для всех точек области.',String.raw`x_n \to a\quad\Rightarrow\quad f(x_n)\to f(a)`,3,10],
[21,'Что остается после вычитания касательной?','У квадрата приращение равно 2xh + h². Первое слагаемое линейно по h, второе исчезает быстрее h. В нескольких измерениях роль наклона играет линейное отображение.',String.raw`\Delta f=2xh+h^2`,2,12,1]],
[[1,'Как восстановить функцию?','Ищи функцию с заданной производной. На интервале любые две первообразные отличаются на константу. Подстановка обращает правило цепочки.',String.raw`\int 2x\,dx=x^2+C`,2,20],
[3,'Что значит близко в пространстве?','Круг и квадрат задают разные единичные шары. В конечномерном пространстве эквивалентные нормы дают одни и те же сходящиеся последовательности.',String.raw`\lVert x\rVert_\infty\le\lVert x\rVert_2\le\sqrt n\,\lVert x\rVert_\infty`,1,11,0],
[12,'Как измерить растяжение?','Дифференциал заменяет отображение линейным вблизи точки. У квадратной матрицы производной модуль определителя показывает местное изменение объема.',String.raw`F(a+h)=F(a)+DF(a)h+o(\lVert h\rVert)`,4,6,1],
[20,'Как из суммы получается площадь?','Разбей отрезок на части. Умножь значение функции в каждой части на ее длину. Если при измельчении разбиения результат стремится к одному числу при любом выборе точек, это интеграл Римана.',String.raw`\sum_i f(\xi_i)\,\Delta x_i\ \longrightarrow\ \int f\,dx`,4,1,0],
[25,'Как устроена окрестность критической точки?','В подходящих координатах у гладкой функции вблизи невырожденной критической точки остаются константа и квадраты со знаками. Разные знаки дают седло.',String.raw`z=x^2-y^2`,2,19,1]],
[[1,'Что складывает бесконечный ряд?','Ряд сходится, когда сходятся его частичные суммы. Для геометрического ряда остаток после n членов убывает при |q| < 1.',String.raw`1+q+\dots+q^{n-1}=\frac{1-q^n}{1-q}`,1,10],
[6,'Что делать с бесконечной областью?','Сначала ограничь область, затем отправь границу в бесконечность. Для x⁻ᵖ на [1, ∞) хвост конечен ровно при p > 1.',String.raw`\int_1^\infty x^{-2}\,dx=1`,4,9,0],
[10,'Где возникает наибольшая ошибка?','На [0, 1] функции xⁿ стремятся к нулю всюду, кроме единицы. Вблизи единицы ошибка остается сколь угодно близкой к единице. Сходимость лишь поточечная.',String.raw`\sup_x\lvert f_n(x)-f(x)\rvert\to0\iff f_n\rightrightarrows f`,4,2],
[15,'Что кодируют коэффициенты?','Внутри радиуса сходимости степенной ряд можно дифференцировать почленно. Так из геометрической прогрессии получается сумма с весами n.',String.raw`\sum_{n\ge1}n x^{n-1}=\frac{1}{(1-x)^2},\quad |x|<1`,1,26],
[20,'Можно ли менять порядок операций?','При работе с интегралом с параметром проверь, как контролируется хвост сразу для всех параметров. В кратном интеграле похожий вопрос возникает при перестановке переменных.',String.raw`F(t)=\int f(x,t)\,dx`,4,3,0],
[25,'Как выделить одну частоту?','Умножьте функцию на гармонику и проинтегрируйте по периоду. Ортогональность убирает прочие частоты. Для свёртки на прямой при нормировке преобразования из лекции 30 появляется множитель √(2π).',String.raw`\mathcal F(f*g)=\sqrt{2\pi}\,\mathcal F(f)\cdot\mathcal F(g)`,2,20]],
[[1,'Как собрать область из сечений?','Треугольник x ≥ 0, y ≥ 0, x+y ≤ 1 пересекает вертикаль по отрезку длины 1−x. Сложи длины по x и получишь площадь.',String.raw`\int_0^1(1-x)\,dx=\frac12`,2,20,0],
[6,'Почему в полярных координатах появляется r?','У маленького сектора стороны примерно равны dr и r dφ. Масштаб площади задает модуль якобиана, поэтому при удвоении радиуса ячейка становится вдвое больше.',String.raw`dx\,dy=r\,dr\,d\varphi`,2,12,1],
[10,'Как измерить множество?','Мера приписывает размер измеримым множествам. Интеграл индикатора возвращает меру той области, где функция равна единице.',String.raw`\int \mathbf1_A\,d\mu=\mu(A)`,3,10,0],
[16,'Как перейти от параметров к поверхности?','Две производные параметризации задают касательные стороны ячейки. Длина векторного произведения дает площадь параллелограмма, а его направление выбирает нормаль.',String.raw`dS=\lvert\mathbf r_u\times\mathbf r_v\rvert\,du\,dv`,2,13,1],
[21,'Почему работа зависит от направления?','Разверни путь. Касательный вектор поменяет знак, вместе с ним изменится знак интеграла работы. Интеграл длины останется прежним.',String.raw`\int_{-\gamma}\mathbf F\cdot d\mathbf r=-\int_\gamma\mathbf F\cdot d\mathbf r`,4,16,4],
[22,'Куда исчезают внутренние границы?','Обойди два соседних квадрата против часовой стрелки. Общую сторону пройдешь дважды в противоположных направлениях. После сложения останется внешний контур.',String.raw`\oint(P\,dx+Q\,dy)=\iint(Q_x-P_y)\,dx\,dy`,4,21,2],
[23,'Что связывает Грина, Стокса и Гаусса?','На ориентированной области интеграл внешнего дифференциала формы равен интегралу формы по согласованно ориентированной границе. Векторная запись зависит от размерности и степени формы.',String.raw`\int_{\partial M}\omega=\int_M d\omega`,4,22,3]]
]
const root=document.createElement('dialog')
root.id='front';root.setAttribute('aria-label','Нейрокарта матанализа')
document.body.append(root)
const brand=document.getElementById('brand')
brand.title='На главную · сменить режим'
let workMode=false
brand.onclick=()=>location.hash=workMode?'home':'river'
const logo='<img width="42" height="42" alt="" src="atlas-logo.svg">Нейрокарта'
const pad=n=>String(n).padStart(2,'0')
const last=()=>localStorage.getItem('ma-last')||'work/1/1'
const link=(route,title,icon='↗')=>'<a class="port" href="#'+route+'"><span>'+title+'</span><b>'+icon+'</b></a>'
const glyphs={а:[14,17,17,31,17,17,17],м:[17,27,21,21,17,17,17],т:[31,4,4,4,4,4,4],е:[31,16,16,30,16,16,31],и:[17,17,19,21,25,17,17],ч:[17,17,17,15,1,1,1],с:[15,16,16,16,16,16,15],к:[17,18,20,24,20,18,17],й:[10,4,17,19,21,25,17],н:[17,17,17,31,17,17,17],л:[7,9,9,9,9,9,17],з:[30,1,1,14,1,1,30]}
function pixel(word){
let d=''
;[...word].forEach((letter,i)=>glyphs[letter].forEach((v,j)=>{for(let k=0;k<5;k++)if(v&(16>>k))d+='M'+(6*i+k)+' '+j+'h1v1h-1Z'}))
return '<svg aria-hidden="true" viewBox="0 0 '+(6*word.length-1)+' 7"><path fill="currentColor" d="'+d+'"/></svg>'
}
function surface(){
 const c=root.querySelector('canvas'),ctx=c.getContext('2d')
 c.width=1580;c.height=1440;ctx.scale(2,2)
 let t=14*Math.PI/180
 function paint(){
 ctx.clearRect(0,0,790,720)
 const project=(x,y)=>{const a=x*Math.cos(t)-y*Math.sin(t),b=y*Math.cos(t)+x*Math.sin(t)
 return [395+47*a,337+25*b-13*(a*a-b*b)*Math.exp(-(x*x+y*y)/32)]}
 const line=(pts,col,w)=>{ctx.beginPath();pts.forEach(p=>ctx.lineTo(...p));ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke()}
 for(let j=0;j<=56;j++){
 const y=j/5-5.6,pts=Array.from({length:113},(_,k)=>project(k/10-5.6,y))
 if(j){let back=pts.map((_,k)=>project(k/10-5.6,y-.2));ctx.beginPath();[...pts,...back.reverse()].forEach(p=>ctx.lineTo(...p));ctx.fillStyle='#fffdf7';ctx.fill()}
 line(pts,j===28?'#e98c18':'#214eeb',j===28?2.8:1)
 if(j)for(let k=0;k<113;k+=2)line([project(k/10-5.6,y-.2),pts[k]],k===56?'#e98c18':'#214eeb',k===56?2.8:1)
 }
 }
 paint()
 const input=root.querySelector('input')
 input.oninput=()=>{t=+input.value*Math.PI/180;paint();root.querySelector('output').value=input.value+'°'}
}
function home(small){
 root.innerHTML=top(small)+'<div class="hero"><section><h1 aria-label="Математический анализ">'+pixel('математический')+pixel('анализ')+'</h1><p>'+(small?'Как связаны работа вдоль контура<br>и поток через поверхность?':'Вдоль одной оси — минимум, вдоль другой — максимум.<br>Что происходит в начале координат?')+'</p><nav>'+(small?[['areas','Суть курса'],['atlas','Карта'],['editor','Редактор 3D'],['bank','Банк задач']].map(([r,n])=>link(r,n)).join(''):names.map((n,i)=>link('work/'+(i+1)+'/1',n)).join('')+link('full/routes/1','Карта курса'))+'</nav></section><figure><canvas aria-label="Седловая поверхность с двумя выделенными сечениями"></canvas><figcaption><a href="#work/2/25">Седловая точка ↗</a><label>φ <input aria-label="Угол поворота сетки" type="range" min="-30" max="30" value="14"><output>14°</output></label></figcaption></figure></div><footer>'+(small?'Интегралы и теория поля': 'С. В. Шапошников　/　Мехмат МГУ')+(small?'<a href="#work/4/1">К четвертой части ↗</a>':'<a href="#'+last()+'">'+(localStorage.getItem('ma-last')?'Продолжить':'Начать с первой лекции')+' →</a>')+'</footer>'
 surface()
}
function top(small){
return '<div class="mast"><a class="sign" href="#'+(small?'river':'home')+'">'+logo+'</a><nav aria-label="Режим курса"><a '+(!small?'aria-current="true"':'')+' href="#'+(small&&localStorage.getItem('ma-last')?last():'home')+'">давайте поработаем</a><a '+(small?'aria-current="true"':'')+' href="#river">топить в речке</a></nav></div>'
}
const themes=[
 [
  ['Множества','M4 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0M18 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0M32 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0M7 13v14m-3-3 3 3 3-3M21 13v14m-3-3 3 3 3-3M35 13v14m-3-3 3 3 3-3'],
  ['Предел','M3 26h36M6 5v5m6 2v4m6 0v4m6-2v4m6-2v3m6-2v3'],
  ['Компактность','M8 7H4v20h4M34 7h4v20h-4M4 17h34M12 13v8m4-7v6m5-6v6m7-6v6'],
  ['Непрерывность','M2 27C16 27 11 7 23 14S35 20 40 4M21 29V14H6'],
  ['Производная','M3 3Q18 51 38 2M16 31 40 4']
 ],
 [
  ['Первообразная','M2 11Q20 44 40 11M2 4Q20 37 40 4M2 18Q20 51 40 18'],
  ['Нормы','M8 4h26v26H8zM8 17a13 13 0 1 0 26 0a13 13 0 1 0-26 0M21 17 32 10'],
  ['Дифференциал','M3 27 13 7h26L29 27zM8 17h26M16 27 26 7'],
  ['Суммы Римана','M3 29H40M4 27V22H12V17H20V13H28V6H36V29M12 22v7m8-12v12m8-16v16M3 24Q20 18 39 2'],
  ['Седло','M2 17 14 5Q24 21 40 16L27 29Q14 26 2 17M2 17Q20 6 27 29M14 5Q25 28 40 16M8 11Q20 16 34 23']
 ],
 [
  ['Ряды','M2 29h38M5 28V5h7v23m3 0V14h7v14m3 0v-9h6v9m3 0v-5h5v5'],
  ['Интеграл','M5 4v25h35M9 5Q10 25 37 25M12 16v13m5-8v8m5-6v6m5-5v5'],
  ['Сходимость','M5 5v24h32V4M5 29 37 4M5 29Q36 29 37 4M5 29Q25 29 37 4'],
  ['Степенные ряды','M3 28h36M3 24 35 7M3 24Q27 15 32 2M3 24Q21 16 22 3'],
  ['Параметр','M4 5v24h35M7 4Q8 28 38 28M7 4Q16 21 38 24M7 4Q20 14 38 17'],
  ['Фурье','M2 17h38M2 17Q7-7 12 17T22 17T32 17T42 17']
 ],
 [
  ['Сечения','M6 4v26h32zM14 11v18m8-11v11m8-5v5'],
  ['Координаты','M4 29 28 4Q38 12 38 29ZM4 29 36 15M17 16Q23 21 23 29M23 10Q31 16 31 29'],
  ['Мера','M3 25h36M9 25V9h22v16M15 9v16m5-16v16m5-16v16'],
  ['Площадь','M3 21 14 5 40 13 29 29zM3 21 29 29M8 13l27 8M16 25 27 9'],
  ['Работа','M3 26C11 22 10 4 22 11S31 22 39 6M30 9l9-3-1 9'],
  ['Контур','M3 8h36v18H3zM21 8v18M9 5l5 3-5 3M27 5l5 3-5 3M33 23l-5 3 5 3M15 23l-5 3 5 3'],
  ['Формы','M7 17a14 14 0 1 0 28 0a14 14 0 1 0-28 0M7 17a14 5 0 1 0 28 0a14 5 0 1 0-28 0M21 3a6 14 0 1 0 0 28a6 14 0 1 0 0-28']
 ]
]
const $=id=>document.getElementById(id),steps=$('steps'),chapter=$('chapter')
const practice=$('study-mode').onclick
$('study-mode').onclick=()=>{
 if(!workMode)return practice()
 if(location.hash.startsWith('#work/'))openList()
 else location.hash=last()
}
const toLecture=(n,j)=>'#work/'+n+'/'+j
const icon=id=>'<svg class="ico" aria-hidden="true"><use href="#'+id+'"/></svg>'
const contents=document.createElement('dialog')
contents.id='lecture-list'
contents.setAttribute('aria-labelledby','lecture-title')
contents.innerHTML='<div class="lecture-search"><div><h2 id="lecture-title">Все лекции</h2><button aria-label="Закрыть оглавление">'+icon('close')+'</button></div><input type="search" placeholder="Поиск по 106 лекциям" aria-label="Поиск по всем лекциям" autocomplete="off"></div><nav aria-label="Оглавление курса"></nav>'
document.body.append(contents)
const search=contents.querySelector('input'),list=contents.querySelector('nav')
const norm=s=>s.toLowerCase().replaceAll('ё','е')
function filter(){
 const q=norm(search.value.trim())
 list.innerHTML=titles.map((part,z)=>{
  const items=part.map((name,m)=>{
   const address=(selectOnMap?'#full/node/':'#work/')+(z+1)+'/'+(m+1)
   if(!norm([name,AnalysisUnits[z+1][m][0],AnalysisUnits[z+1][m][6],(z+1)+'.'+(m+1),names[z],pad(m+1)].join(' ')).includes(q))return ''
   return '<a href="'+address+'"'+(address===location.hash?' aria-current="page"':'')+'><b>'+pad(m+1)+'</b>'+name+'</a>'
  }).join('')
  return items?'<h3>'+pad(z+1)+' · '+names[z]+'</h3>'+items:''
 }).join('')||'<p>Нет совпадений</p>'
 list.scrollTop=0
}
let selectOnMap=false
function openList(onMap=false){
 selectOnMap=onMap
 $('lecture-title').textContent=onMap?'Найти на карте':'Все лекции'
 search.value='';filter();contents.showModal()
 search.focus({preventScroll:true})
 const selected=list.querySelector('[aria-current]')
 if(selected)list.scrollTop=selected.offsetTop-list.clientHeight/3
}
search.oninput=filter
contents.onkeydown=e=>e.stopPropagation()
contents.onclick=e=>{if(e.target===contents||e.target.closest('a,button'))contents.close()}
const values=new Map(), drafts=new Map()
const escapeHTML=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const inline=s=>String(s).split('$').map((x,i)=>i%2?katex.renderToString(x,{strict:'ignore'}):escapeHTML(x)).join('')
const formulaHTML=s=>katex.renderToString(s,{displayMode:true,strict:'ignore'})
const titleOf=key=>{const [a,b]=key.split('/');return titles[a-1][b-1]}
const courseMap=AnalysisAtlas({names,titles,groups,themes,inline,escapeHTML,icon,openList,last})
const originalSheet=$('sheet-mode').onclick
$('sheet-mode').onclick=()=>{
 if(!workMode)return originalSheet()
 if(location.hash.startsWith('#full/'))return
 location.hash=courseMap.lastPage||'full/routes/1'
}
function figure(key,host){
 const model=LectureFigures.figures[key]
 const range=host.querySelector('input'),output=host.querySelector('output'),drawing=host.querySelector('.unit-view')
 Object.assign(range,{min:model.min,max:model.max,step:model.step,value:values.get(key)??model.value})
 function update(){
  const v=Number(range.value)
  values.set(key,v);output.value=LectureFigures.fmt(v,5)
  drawing.innerHTML='<svg class="drawing" viewBox="0 0 460 292" role="img" aria-label="'+escapeHTML(model.title)+'" stroke-linecap="round" stroke-linejoin="round">'+model.draw(v)+'</svg>'
 }
 range.oninput=update
 for(const b of host.querySelectorAll('[data-end]'))b.onclick=()=>{range.value=range[b.dataset.end];update()}
 update()
}
function demo(key,id){
 const m=LectureFigures.figures[key]
 return '<div class="demonstration" id="demo-'+id+'"><div class="unit-view" '+(id==='main'?'id="drawing"':'')+'></div><div class="adjust"><div class="readout"><label for="'+id+'-slider">'+m.name+'</label><output for="'+id+'-slider"></output></div>'+
 '<input id="'+id+'-slider" type="range"><div class="limits"><button data-end="min">'+LectureFigures.fmt(m.min,5)+'</button><button data-end="max">'+LectureFigures.fmt(m.max,5)+'</button></div></div></div>'
}
function lesson(n,j){
 const i=n-1,a=titles[i],p=pages[i][j-1],g=groups[i].filter(x=>x[0]<=j).at(-1)
 const [start,head,body,formula,to,k,r]=g
 const end=(groups[i].find(x=>x[0]>j)?.[0]||a.length+1)-1
 const original='https://teach-in.ru/file/synopsis/pdf/calculus-shaposhnikov-part1-M28.pdf'
 const url='https://teach-in.ru/file/synopsis/pdf/calculus-shaposhnikov-part'+n+'-M'+(n===4?'':'-2')+'.pdf#page='+p
 const prev=j>1?[n,j-1]:i?[i,titles[i-1].length]:null,next=j<a.length?[n,j+1]:n<4?[n+1,1]:null
 localStorage.setItem('ma-last','work/'+n+'/'+j)
 const id=n+'/'+j,model='u'+id,topic=n+'/'+start
 const [question,problem,hint,first,second,third,formulaUnit,transfer,options,correct,explain,related,reason]=AnalysisUnits[n][j-1]
 if(!drafts.has(id))drafts.set(id,{})
 const s=drafts.get(id)
 const external=(url,name)=>'<a target="_blank" rel="noopener" href="'+url+'">'+name+' ↗</a>'
 const active=groups[i].indexOf(g)
 steps.setAttribute('aria-label','Части курса математического анализа')
 steps.innerHTML=names.map((name,z)=>'<button data-part="'+(z+1)+'" aria-label="'+name+'" title="'+name+'" aria-current="'+(z===i?'step':'false')+'"'+(z<i?' class="done"':'')+'><span aria-hidden="true">'+pad(z+1)+'</span><bdi>'+name+'</bdi></button>').join('')
 const tabs=groups[i].map(([first],z)=>{
  const [name,path]=themes[i][z]
  return '<button data-lecture="'+first+'" aria-pressed="'+(z===active)+'"><svg aria-hidden="true" viewBox="0 0 42 34" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg><span>'+name+'</span></button>'
 }).join('')
 const span=start===end?'Лекция '+pad(start):'Лекции '+pad(start)+'–'+pad(end)
 const extra=n===4?'<details class="derivation"><summary>Весь курс «топить в речке»</summary><nav>'+river.map(([h,l])=>link(h,l)).join('')+link('atlas','Карта')+link('editor','3D')+link('bank','Банк задач')+'</nav></details>':''
 const unitRow=a.slice(start-1,end).map((name,m)=>'<a href="'+toLecture(n,start+m)+'" title="'+name+'" aria-label="'+pad(start+m)+' · '+name+'" '+(start+m===j?'aria-current="page"':'')+'>'+pad(start+m)+'</a>').join('')
 const mapHref='#full/node/'+id
 chapter.dataset.stage='work'
 chapter.innerHTML='<div class="question"><div class="lecture-heading"><h2>'+inline(question).replace(/\?$/,'<span class="punctuation">?</span>')+'</h2><button id="all-lectures" aria-haspopup="dialog">'+icon('book')+'Все лекции</button></div><p>'+inline(problem)+'</p></div>'+
 '<div class="objects" role="group" aria-label="Темы части" style="--n:'+groups[i].length+'">'+tabs+'</div>'+
 '<div class="plate">'+demo(model,'main')+'<div class="calculus activity"><div class="lecture-number">Часть '+n+' · Лекция '+pad(j)+' из '+a.length+'</div><h3>'+a[j-1]+'</h3>'+
 '<p>'+inline(LectureFigures.figures[model].prompt)+'</p>'+
 '<div id="trial"><div class="trial-actions"><button class="submit" id="unit-show">Разобрать по шагам</button><button type="button" id="unit-hint" aria-controls="hint" aria-expanded="false">Подсказка</button></div></div>'+
 '<p id="hint" hidden>'+inline(hint)+'</p>'+
 '<nav class="unit-pages" aria-label="Лекции по этой теме">'+unitRow+'</nav></div></div>'+
 '<details class="derivation" id="unit-solution"><summary>Разбор и формулы<span>'+a[j-1]+'</span></summary>'+
 '<div class="deduction"><div><h3>С чего начать</h3><p>'+inline(first)+'</p><p>'+inline(second)+'</p></div><div class="calculus"><div class="cm lecture-eq">'+formulaHTML(formulaUnit)+'</div><p>'+inline(third)+'</p></div></div></details>'+
 '<section class="retry"><h3>Проверьте себя</h3><p>'+inline(transfer)+'</p>'+
 '<div class="unit-options" role="group" aria-label="Ответы">'+options.map((o,k)=>'<button data-answer="'+k+'">'+inline(o)+'</button>').join('')+'</div>'+
 '<p class="unit-response" role="status"></p><details class="draft"><summary>Записать свой ответ</summary><label>Как вы рассуждали?<textarea maxlength="2400" rows="2" placeholder="Запишите ход решения"></textarea></label><small>Запись останется до перезагрузки страницы.</small></details>'+
 '<details id="unit-check"><summary>Сверить рассуждение</summary><p>'+inline(explain)+'</p></details></section>'+
 '<div class="unit-bridge"><div><p>'+inline(reason)+'</p>'+link('work/'+related,titleOf(related))+'</div><a class="unit-locate" href="'+mapHref+'">'+icon('map')+'Показать на карте</a></div>'+
 '<details class="derivation" id="topic-demo"><summary>Опыт по теме<span>'+span+'</span></summary><div class="plate">'+demo(topic,'group')+'<div class="calculus"><h3>'+head+'</h3><p>'+body+'</p><div class="cm lecture-eq">'+formulaHTML(formula)+'</div></div></div><nav>'+link('work/'+to+'/'+k,titles[to-1][k-1])+(r!=null?link(river[r][0],'Интегралы и теория поля · '+river[r][1]):'')+'</nav></details>'+extra+
 '<div class="lecture-links">'+external(url,(n===1?'Конспект M-2':'Конспект')+' · с. '+p)+external('https://teach-in.ru/course/calculus-shaposhnikov-part'+n,'Видеокурс')+(n===1?external(original,'Первоисточник · M28'):'')+'</div>'+
 '<nav class="lecture-turn" aria-label="Переход между лекциями"><a href="'+(prev?toLecture(...prev):'#home')+'">'+(prev?'← Назад':'← Главная')+'</a><a href="'+(next?toLecture(...next):'#river')+'">'+(next?'Дальше →':'К практике →')+'</a></nav>'+
 '<div class="lecture-credit"><span>С. В. Шапошников · Мехмат МГУ<br>Студенческие конспекты Teach-in · Названия тем сокращены</span><a href="#river">топить в речке ↗</a></div>'
 $('all-lectures').onclick=()=>openList()
 const solution=$('unit-solution'),check=$('unit-check'),draft=chapter.querySelector('textarea')
 draft.value=s.draft||''
 draft.oninput=()=>s.draft=draft.value
 solution.open=!!s.solution
 solution.ontoggle=()=>s.solution=solution.open
 $('unit-show').onclick=()=>{solution.open=true;solution.scrollIntoView({block:'start'});solution.querySelector('summary').focus({preventScroll:true})}
 $('unit-hint').onclick=()=>{$('hint').hidden=!$('hint').hidden;$('unit-hint').setAttribute('aria-expanded',!$('hint').hidden)}
 const answers=chapter.querySelectorAll('[data-answer]')
 function choose(v){
  s.answer=v
  answers.forEach((b,k)=>b.setAttribute('aria-pressed',v===k))
  const el=chapter.querySelector('.unit-response')
  el.classList.toggle('correct',v===correct)
  el.innerHTML=v===correct?'Верно. '+inline(explain):'Попробуйте ещё раз. Сравните условия двух задач или откройте «Сверить рассуждение».'
  if(v===correct)courseMap.complete(id)
 }
 answers.forEach((b,k)=>b.onclick=()=>{check.open=false;choose(k)})
 if(s.answer!==undefined)choose(s.answer)
 figure(model,$('demo-main'))
 figure(topic,$('demo-group'))
 $('lesson-scroll').scrollTop=0
 const current=steps.children[i]
 steps.scrollLeft=current.offsetLeft-(steps.clientWidth-current.clientWidth)/2
 const tab=chapter.querySelector('[aria-pressed=true]')
 tab.parentNode.scrollLeft=tab.offsetLeft-tab.parentNode.offsetLeft-(tab.parentNode.clientWidth-tab.clientWidth)/2
}
steps.addEventListener('click',e=>{
 const button=e.target.closest('[data-part]')
 if(button)location.hash=toLecture(button.dataset.part,1)
})
chapter.addEventListener('click',e=>{
 const button=e.target.closest('[data-lecture]')
 if(button)location.hash=toLecture(location.hash.split('/')[1],button.dataset.lecture)
})
function show(){
 const route=location.hash.slice(1),[,n,j]=route.split('/')
 if(contents.open)contents.close()
 const onMap=route.startsWith('full/')
 document.body.classList.toggle('analysis-map',onMap)
 const full=onMap||route.startsWith('work/')
 document.body.classList.toggle('analysis-mode',full)
 if(onMap){
  workMode=true
  root.close()
  $('sheet-mode').setAttribute('aria-pressed',true)
  $('study-mode').setAttribute('aria-pressed',false)
  document.title='Карта курса · Математический анализ'
  courseMap.show(route)
  return
 }
 if(route&&!/^(home|river|work\/\d+\/\d+)$/.test(route)){
  if(river.some(([h])=>h===route))workMode=false
  root.close();document.title='Интегралы и теория поля · Нейрокарта';return
 }
 workMode=route!=='river'
 document.title='Математический анализ · Нейрокарта'
 if(titles[n-1]?.[j-1]&&+n>0&&+j>0){
  root.close()
  lesson(+n,+j)
  return
 }
 if(!root.open)root.showModal()
 home(route==='river')
 root.scrollTop=0
}
root.addEventListener('keydown',e=>e.stopPropagation())
root.oncancel=e=>{e.preventDefault();location.hash='areas'}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!e.defaultPrevented&&location.hash.startsWith('#work/')&&!document.querySelector('dialog[open],.hb-open')&&$('results').hidden&&$('extras-list').hidden&&!e.target.matches('input,textarea'))location.hash='home'
})
const fullLink=document.createElement('a')
fullLink.href='#full/sheet'
fullLink.id='full-sheet-link'
fullLink.innerHTML=icon('map')+'Карта всего курса <small>А0</small>'
$('extras-list').prepend(fullLink)
const unitFind=document.createElement('button')
unitFind.id='analysis-find'
unitFind.setAttribute('aria-label','Поиск по лекциям')
unitFind.innerHTML=icon('magnify')+'<span>Поиск по лекциям</span>'
$('finder').before(unitFind)
const scan=document.createElement('button')
scan.id='analysis-photo'
scan.setAttribute('aria-label','Распознать задачу по фото')
scan.innerHTML=icon('camera')
scan.onclick=()=>$('camera-search').click()
unitFind.after(scan)
unitFind.onclick=()=>openList(location.hash.startsWith('#full/'))
document.addEventListener('keydown',e=>{
 if(!document.body.classList.contains('analysis-mode')||document.querySelector('dialog[open]')||e.target.matches('input,textarea,[contenteditable]')||document.body.matches('.studio,.bank-on'))return
 if(e.key==='/'||((e.ctrlKey||e.metaKey)&&e.code==='KeyK')){e.preventDefault();e.stopImmediatePropagation();unitFind.click()}
},true)
addEventListener('hashchange',show);show()
})()
