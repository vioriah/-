// A single, searchable lesson per exercise, shared by the atlas and the bank.
window.TaskSolutions=(()=>{
'use strict';
const T=String.raw;
const records={...window.SolutionsControl,...window.SolutionsDouble,...window.SolutionsVector,...window.SolutionsField,...window.SolutionsParam,...window.SolutionsFunctions,...window.SolutionsGraphs,...window.SolutionsInverse,...window.SolutionsRelations,...window.SolutionsEarly,...window.SolutionsLimits,...window.SolutionsLimitExtra,...window.SolutionsContinuous,...window.SolutionsStart};
const area=['Площадь области',T`S=\iint_D dx\,dy`],
 polar=['Полярные координаты',T`x=r\cos\varphi,\quad y=r\sin\varphi,\quad dA=r\,dr\,d\varphi`],
 v=['Высота столбика',T`V=\iint_D(z_{\max}-z_{\min})\,dx\,dy`],
 sphere=['Сферические координаты',T`dV=\rho^2\sin\theta\,d\rho\,d\theta\,d\varphi`],
 s=['Площадь графика',T`S=\iint_D\sqrt{1+z_x^2+z_y^2}\,dx\,dy`],
 work=['Работа поля',T`A=\int_L \mathbf F\cdot d\mathbf r=\int_\alpha^\beta\mathbf F(\mathbf r(t))\cdot\mathbf r'(t)\,dt`],
 pot=['Потенциал',T`\mathbf F=\nabla U\quad\Rightarrow\quad\int_A^B\mathbf F\cdot d\mathbf r=U(B)-U(A)`],
 green=['Формула Грина для положительного обхода',T`\oint_{\partial D}(P\,dx+Q\,dy)=\iint_D(Q_x-P_y)\,dx\,dy`],
 stokes=['Формула Стокса при согласованной ориентации',T`\oint_{\partial S}\mathbf F\cdot d\mathbf r=\iint_S(\nabla\times\mathbf F)\cdot\mathbf n\,dS`],
 flux=['Поток',T`\Phi=\iint_S\mathbf F\cdot\mathbf n\,dS`],
 gauss=['Формула Остроградского — Гаусса для внешней нормали',T`\oiint_{\partial V}\mathbf F\cdot\mathbf n\,dS=\iiint_V(P_x+Q_y+R_z)\,dV`],
 lap=['Оператор Лапласа',T`\operatorname{div}(\nabla u)=\Delta u=u_{xx}+u_{yy}+u_{zz}`],
 power=['Степенная функция',T`\int x^n\,dx=\frac{x^{n+1}}{n+1}+C,\quad n\ne -1`],
 sim=['Площадь треугольника',T`S=\tfrac12|\mathbf{AB}\times\mathbf{AC}|`],
 ball=['Шар и сфера',T`V=\tfrac43\pi a^3,\qquad S=4\pi a^2`],
 order=['Повторный интеграл',T`\iint_D f\,dA=\int_{y_{\min}}^{y_{\max}}\int_{x_-(y)}^{x_+(y)}f(x,y)\,dx\,dy`];
const minor=(ids,formulas,extras=[])=>ids.split(' ').forEach(n=>{
 const id='M'+n,t=Problems.find(p=>p.id===id),steps=MinorSteps[id].map(o=>[o.title,o.body,o.tex]);
 records[id]={question:t.question,formulas,steps,answerText:t.answer,extras}
});
minor('2292',[area],[['Логарифм',T`\int\frac{dx}x=\ln|x|+C`],power]);
minor('2297.1 2298.1',[order]);
minor('2300',[area,polar],[['Тангенс',T`\int\frac{dt}{\cos^2t}=\tan t+C`]]);
minor('2331',[v],[power]);
minor('2340 2369',[v,polar],[power]);
minor('2345',[v,['Растяжение круга',T`x=ar\cos\varphi,\quad y=br\sin\varphi,\quad dA=abr\,dr\,d\varphi`]],[power]);
minor('2363 2367',[s,polar],[power]);
minor('2370',[['Объём',T`V=\iiint_G dV`],sphere],[['Синус',T`\int\sin t\,dt=-\cos t+C`],power]);
minor('2372',[['Интеграл по слоям',T`\iiint_V z\,dV=\int_{z_1}^{z_2} zS(z)\,dz`]],[sim,power]);
minor('2390',[work],[power]);
minor('2391 2395',[work,green],[sim]);
minor('2394 2396.1',[work,pot],[power]);
minor('2398',[green,['Площадь по контуру',T`S=\tfrac12\oint(x\,dy-y\,dx)`]],[['Основное тождество',T`\sin^2t+\cos^2t=1`]]);
minor('2412',[flux,gauss],[ball]);
minor('2414',[flux,gauss],[ball,['Замена переменных',T`(x,y,z)=(au,bv,cw)\quad\Rightarrow\quad dV=abc\,du\,dv\,dw`]]);
minor('2415',[gauss,lap],[['Производная по нормали',T`\partial_n u=\nabla u\cdot\mathbf n`]]);
minor('2416',[gauss,lap],[ball]);
minor('2417',[work,stokes,pot],[power]);
minor('2418',[work,stokes],[sim]);
minor('2419',[gauss,flux,sphere],[power]);
records.D2348.expressions=['z=c*sqrt(x^2/a^2+y^2/b^2);0<=z<=b','z=b*sqrt(x^2+y^2)/a;0<=z<=b'];
const support={
 D2122:['Длина вертикального сечения',T`h(x)=y_{\rm верх}(x)-y_{\rm низ}(x)=x+9-x^2`],
 D2123:['Ширина сечения',T`w(y)=x_{\rm прав}(y)-x_{\rm лев}(y)=10-2y`],
 D2124:['Угол наклона прямой',T`y=kx\ \Longrightarrow\ k=\tan\alpha`],
 D2127:['Прямоугольник',T`D=[a,b]\times[c,d],\quad S=(b-a)(d-c)`],
 D2335:['Дифференциал разности',T`d(x-y)=dx-dy`],
 D2344:['Интеграл от дифференциала',T`\int_A^B dz=z_B-z_A`],
 D2361:['Координатная форма потока',T`\mathbf F\cdot\mathbf n\,dS=P\,dy\,dz+Q\,dz\,dx+R\,dx\,dy`],
 D2370:['Направляющие косинусы',T`\mathbf n=(\cos\alpha,\cos\beta,\cos\gamma),\quad \|\mathbf n\|=1`],
 D2371:['Теорема Пифагора',T`r^2=\rho^2+z^2,\quad \rho^2=x^2+y^2`],
 D2373:['Первообразная постоянной',T`\int c_i\,dt=c_it+C_i`],
 D2374:['Производная суммы квадратов',T`(x^2+y^2)'=2xx'+2yy'`],
 'M2297.1':['Перестановка границ',T`0\le x\le a,\ 0\le y\le x\iff 0\le y\le a,\ y\le x\le a`],
 'M2298.1':['Обращение параболы',T`y=2-x^2,\quad x\ge0\Rightarrow x=\sqrt{2-y}`]
};
for(const [key,pair] of Object.entries(support))records[key].extras=[...(records[key].extras||[]),pair];
// Identities used in the first elementary constructions.
function supplement(numbers,name,tex){
 for(const n of numbers.split(' '))records['D'+n].extras.push([name,tex])
}
supplement('7 9 33 44 45 46','Изменение линейной функции',T`f(x_2)-f(x_1)=k(x_2-x_1)`);
supplement('8','Исключение коэффициента',T`a+b=u,\ 9a+3b=v\ \Longrightarrow\ 6a=v-3u`);
supplement('10','Положительная часть',T`\max(x,0)=(x+|x|)/2`);
supplement('11 15 71 77','Корень в формуле и в знаменателе',T`\sqrt u\in\mathbb R\iff u\ge0,\qquad \frac1{\sqrt u}\in\mathbb R\iff u>0`);
supplement('22 25 65 66','Чётная и нечётная степень',T`(-x)^{2k}=x^{2k},\quad(-x)^{2k+1}=-x^{2k+1},\quad k\in\mathbb Z,\ x\ne0`);
supplement('24','Восстановление из полусуммы и полуразности',T`\frac{u+v}2+\frac{u-v}2=u`);
supplement('28','Сумма масс',T`m=\sum_i q_i\Delta l_i`);
supplement('31 47 48 49 50','Квадрат суммы',T`(u+v)^2=u^2+2uv+v^2`);
supplement('37','Значения на окружности',T`\sin(-\pi/2)=-1,\quad\sin0=0,\quad\tan(\pi/4)=1`);
supplement('54','Куб разности',T`(x-1)^3=x^3-3x^2+3x-1`);
supplement('72 73 74','Вещественный кубический корень',T`\sqrt[3]{x^3}=x,\qquad \sqrt[3]{x^2}=|x|^{2/3}`);
supplement('76','Разность квадратов',T`x^2-y^2=(x-y)(x+y)`);
supplement('78','Равносильное условие на знак',T`u/v\ge0\iff uv\ge0,\ v\ne0`);
supplement('86 87 89 96 100','Ординаты на четвертях периода',T`\sin0=0,\ \sin(\pi/2)=1,\ \sin\pi=0,\ \sin(3\pi/2)=-1`);
supplement('95','Квадрат тангенса',T`1+\tan^2 x=1/\cos^2x`);
supplement('99','Значения косинуса',T`\cos(k\pi)=(-1)^k,\quad\cos((k+1/2)\pi)=0,\quad k\in\mathbb Z`);
for(const n of [11,13,23,26,38,42,43,51,127,128,130]){
 const r=records['D'+n], stride=n===130?2:1;
 r.variants=Array.from({length:r.expressions.length/stride},(_,i)=>({expressions:r.expressions.slice(i*stride,(i+1)*stride),range:r.range}))
}
// The original plain-text question is also an alias for photo/text matching.
const byId=new Map(Problems.map(t=>[t.id,t]));
const nodeIds=new Set(window.ATLAS?.nodes.map(n=>n.id));
for(const [id,r] of Object.entries(records)){
 if(id[0]==='P')continue;
 r.printed=id[0]==='D'&&!!r.check&&!/(нет|отсутствует|не дан|не привед|пропущен)/i.test(r.check)&&/(ответ|печат|издан|сборник|книг|с\. \d)/i.test(r.check);
 let t=byId.get(id);
 if(!t){
  const number=id.slice(1),tags=(r.tags||[]).filter(k=>!nodeIds.size||nodeIds.has(k));
  t={id,number,source:id[0],page:0,question:r.question,title:r.title,expressions:[],range:3,hint:'',tags:tags.length?tags:(+number>=2113?['double']:[])};
  Problems.push(t);byId.set(id,t)
 }
 if(id==='D2294')t.question=r.question;
 if(r.variants)t.variants=r.variants;
 if(r.expressions)t.expressions=r.expressions;
 if(r.range)t.range=r.range;
 if(r.title)t.title=r.title;
}
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function math(tex,displayMode=true){
 const raw=String(tex).trim();
 try{return katex.renderToString(raw,{displayMode,throwOnError:true,trust:false,strict:'ignore',maxExpand:1000,maxSize:12})}
 catch{return '<code>'+esc(raw)+'</code>'}
}
function text(str){
 return String(str||'').split('$').map((part,i)=>i%2?math(part,false):esc(part).replaceAll('\n','<br>')).join('')
}
function equation(tex){
 return tex?'<div class="sl-eq" tabindex="0">'+math(tex)+'</div>':''
}
function formulas(pairs,label='Основные формулы'){
 if(!pairs?.length)return '';
 return '<section class="sl-formulas"><h3>'+label+'</h3>'+pairs.map(([label,tex])=>'<div class="sl-rule"><span>'+text(label)+'</span>'+equation(tex)+'</div>').join('')+'</section>'
}
function steps(list){
 return '<ol class="sl-steps">'+list.map(([label,body,tex])=>'<li><h4>'+text(label)+'</h4>'+(body?'<p>'+text(body)+'</p>':'')+(Array.isArray(tex)?tex.map(equation).join(''):equation(tex))+'</li>').join('')+'</ol>'
}
function solution(r){
 return '<div class="sl-solution"><h3>Решение</h3>'+steps(r.steps)+
 '<section class="sl-answer"><h3>Ответ</h3>'+(r.answer?equation(r.answer):'<p>'+text(r.answerText)+'</p>')+'</section>'+
 (r.check?'<div class="sl-check"><h4>'+ (r.printed?'Сверка с ответом Демидовича':'Проверка')+'</h4><p>'+text(r.check)+'</p></div>':'')+
 (r.alternatives||[]).map((alt,i)=>'<details class="sl-alt"><summary><span>Способ '+(i+2)+'</span> '+text(alt.title)+'</summary>'+steps(alt.steps)+'</details>').join('')+
 formulas(r.extras,'Вспомогательные формулы')+'</div>'
}
function prompt(r){
 return '<div class="sl-question">'+text(r.question)+'</div>'
}
function toggleButton(){
 return '<button type="button" class="sl-toggle" aria-expanded="false">Разобрать задачу</button>'
}
function toggle(button,render,initial=false){
 const trigger=open=>{
  button.textContent=open?'Скрыть разбор':'Разобрать задачу';
  button.setAttribute('aria-expanded',String(open));
  render(open)
 };
 button.onclick=()=>trigger(button.getAttribute('aria-expanded')!=='true');
 if(initial)trigger(true)
}
function resource(kind){
 if(kind==='practice'){
  return ['P1','P2','P3','P4'].map((id,i)=>{
   const r=records[id];return '<article class="sl-practice"><h3>Задача '+(i+1)+'</h3>'+prompt(r)+'<button class="sl-toggle" data-practice="'+id+'" aria-expanded="false">Разобрать задачу</button><div></div></article>'
  }).join('')
 }
 return formulas([
 ['Скалярное поле',T`U\colon (x,y,z)\mapsto u\in\mathbb R`],
 ['Векторное поле',T`\mathbf F(x,y,z)=(P,Q,R)`],
 ['Градиент, направление наибольшего роста',T`\nabla U=(U_x,U_y,U_z)`],
 ['Дивергенция, плотность потока',T`\operatorname{div}\mathbf F=P_x+Q_y+R_z`],
 ['Ротор, локальное вращение',T`\operatorname{rot}\mathbf F=(R_y-Q_z,P_z-R_x,Q_x-P_y)`],
 flux,['Циркуляция',T`\Gamma=\oint_L\mathbf F\cdot d\mathbf r`],
 ['Потенциальное поле',T`\mathbf F=\nabla U`],
 ['Безвихревое поле',T`\operatorname{rot}\mathbf F=0`],
 ['Соленоидальное поле',T`\operatorname{div}\mathbf F=0`],
 ['Гармоническая функция',T`\Delta U=0`],
 ['Поверхность и линия уровня',T`U(x,y,z)=C,\qquad U(x,y)=C`],
 ['Источник',T`\operatorname{div}\mathbf F>0`],['Сток',T`\operatorname{div}\mathbf F<0`]
 ],'Определения и обозначения')
}
return {records,math,text,prompt,formulas,solution,toggleButton,toggle,resource}
})();
