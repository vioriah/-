// Two measurements meet at each theorem. The anchors are the actual nodes on the A0 sheet.
window.AtlasPlan=(()=>{
const t=String.raw;
const laws=[
 {key:'green',name:'Грин',shape:'Плоская область',source:'D',mark:'D',color:'violet',nodes:['bdD','planeCirc','rot2','rint','green'],
  sides:[['planeCirc','Обход контура',t`\oint_{\partial D} P\,dx+Q\,dy`],['rint','Вращение внутри',t`\iint_D(Q_x-P_y)\,dA`]],
  meaning:'Работу поля при обходе края можно вычислить по всей площади. При сложении маленьких обходов каждый внутренний отрезок проходится в обе стороны.',
  condition:'Оставляйте область слева. Если в ней есть отверстие, его край тоже входит в границу.',
  ask:'Что изменит отверстие?',scene:t`В поле $\mathbf F=(-y,x)$ обойдите круг радиуса 1. Затем удалите круг радиуса $1/2$ с тем же центром.`,
  states:['Круг','Кольцо'],
  change:['Обходите внешнюю окружность против часовой стрелки.','У внутренней окружности область слева, только если идти по часовой стрелке.'],
  result:[t`Один обход даёт $2\pi$. Внутри $Q_x-P_y=2$, поэтому через площадь получаем $2\cdot\pi=2\pi$.`,t`Внутренний обход даёт $-\pi/2$. Вместе получаем $2\pi-\pi/2=3\pi/2$. Изнутри выходит столько же, $2\pi(1-1/4)=3\pi/2$.`],
  question:'Почему в месте встречи этих ветвей стоит формула Грина?'},
 {key:'stokes',name:'Стокс',shape:'Поверхность',source:'S',mark:'S',color:'cobalt',nodes:['bdS','circF','IS2','frot','stokes'],
  sides:[['circF','Циркуляция по краю',t`\oint_{\partial S}\mathbf F\cdot d\mathbf r`],['frot','Поток ротора',t`\iint_S(\nabla\times\mathbf F)\cdot\mathbf n\,dS`]],
  meaning:'Циркуляцию вдоль края можно измерить на любой натянутой на него гладкой поверхности. В общей сумме обходы соседних участков на швах сокращаются.',
  condition:'Согласуйте нормаль и обход по правилу правой руки. При замене поверхности сохраните ориентированный край и проверьте гладкость поля на обеих поверхностях.',
  ask:'Можно ли распрямить купол?',scene:t`Поле $\mathbf F=(-y,x,0)$ имеет ротор $(0,0,2)$. У верхней единичной полусферы и диска общий край. Смотрите сверху.`,
  states:['Купол','Диск'],
  change:['Нормали смотрят наружу. Край обходим против часовой стрелки.','Нормаль всюду направлена вверх. Обход края остался прежним.'],
  result:[t`По единичной окружности получаем $2\pi$. На куполе вертикальная проекция элемента площади даёт $n_z\,dS=dA$, поэтому поток ротора равен $2\pi$.`,t`На диске проекция ротора всюду равна 2. Получаем $2\cdot\pi=2\pi$. Площадь поверхности изменилась, а поток ротора сохранился.`],
  question:'Как одна и та же окружность связывает две разные поверхности?'},
 {key:'gauss',name:'Гаусс',shape:'Тело',source:'V',mark:'V',color:'clay',nodes:['phi','closedS','dvol','out','gauss'],
  sides:[['closedS','Поток через оболочку',t`\iint_{\partial V}\mathbf F\cdot\mathbf n\,dS`],['out','Источники в объёме',t`\iiint_V\operatorname{div}\mathbf F\,dV`]],
  meaning:'Поток через всю оболочку равен сумме источников и стоков внутри. На общей стенке соседних ячеек нормали противоположны, поэтому внутренние потоки сокращаются.',
  condition:'Нужна замкнутая оболочка и внешняя нормаль. Если части оболочки нет, учтите её поток отдельно.',
  ask:'Что произойдёт без дна?',scene:t`Возьмите верхнюю половину единичного шара и поле $\mathbf F=(x,y,z+1)$. Сравните всю оболочку с одним куполом.`,
  states:['С дном','Без дна'],
  change:['У плоского дна внешняя нормаль направлена вниз.','Остался открытый купол. Чтобы применить Гаусса, мысленно верните дно.'],
  result:[t`Дивергенция равна 3. Для замкнутой оболочки получаем $3\cdot 2\pi/3=2\pi$. В этот результат уже вошёл поток сквозь дно.`,t`На дне $z=0$, вертикальная скорость равна 1, а нормаль направлена вниз. Поток через дно равен $-\pi$. Через купол выходит $2\pi-(-\pi)=3\pi$.`],
  question:'Почему формула Гаусса связывает целое тело со всей его оболочкой?'}
];
function surface(i,changed){
 const pi=Math.PI,tau=2*pi,cos=Math.cos,sin=Math.sin;
 const color='var(--'+laws[i].color+')',ink='var(--graphite)',paper='var(--cream)',blue='var(--cobalt)',red='var(--clay)';
 const path=(d,c=color,w=1.6,f='none',attr='')=>'<path d="'+d+'" fill="'+f+'" stroke="'+c+'" stroke-width="'+w+'" '+attr+'/>';
 const line=(a,b,c,w)=>path('M'+a+'L'+b,c,w);
 const arrow=(a,b,c=color,w=2.4)=>{
  const r=Math.atan2(b[1]-a[1],b[0]-a[0]),back=d=>[b[0]-7*cos(r+d),b[1]-7*sin(r+d)];
  return line(a,b,c,w)+path('M'+back(.55)+'L'+b+'L'+back(-.55),c,w)
 };
 const plot=(fn,s,e)=>'M'+Array.from({length:49},(_,k)=>fn(s+(e-s)*k/48).map(v=>v.toFixed(2))).join('L');
 const flat=i===0||(i===1&&changed),base=flat?60:87;
 const pt=(a,r=1,h=0)=>[96+71*r*cos(a),base-(flat?39:22)*r*sin(a)-h];
 const rim=(r,rev=false)=>{
  let shape=path(plot(a=>pt(a,r),0,tau)+'Z',color,2.3);
  for(const a of [.16,2.24,3.73,5.28])shape+=arrow(pt(a+(rev?.24:-.19),r),pt(a,r),color,2.3);
  return shape
 };
 let s=path(plot(a=>pt(a),0,tau)+'Z',color,1.5,'#ffe89b');
 if(flat){
  for(const r of [.25,.5,.75])s+=path(plot(a=>pt(a,r),0,tau),color,.85,'none','opacity=".6"');
  for(let j=0;j<16;j++)s+=line(pt(0,0),pt(j*pi/8),color,.8);
  if(i===0&&changed)s+=path(plot(a=>pt(a,.5),0,tau)+'Z',color,1,paper)+rim(.5,true);
  s+=rim(1);
  if(i===1)for(const x of [61,96,131])s+=arrow([x,68],[x,19],red,2.2)
 }else{
  const dome=(a,t)=>pt(a,cos(t),64*sin(t));
  s+=path('M25 87A71 64 0 0 1 167 87A71 22 0 0 1 25 87Z',color,2,i===1?'#d9e6ff':'#ffdf93');
  for(let j=1;j<7;j++)s+=path(plot(a=>dome(a,pi*j/14),pi,tau),color,.95);
  for(let j=0;j<=12;j++)s+=path(plot(t=>dome(pi+j*pi/12,t),0,pi/2),color,1);
  if(i===1)s+=rim(1);
  else{
   s+=path(plot(a=>pt(a),0,pi),color,1.5,'none','stroke-dasharray="4 3"');
   if(!changed){
    s+=path(plot(a=>pt(a),0,tau)+'Z',color,1.6,'#f6b46bcc');
    for(const x of [63,96,129])s+=arrow([x,89],[x,117],ink,2.1)
   }else s+=path(plot(a=>pt(a),pi,tau),blue,3,'none','stroke-dasharray="5 4"')
  }
  for(const x of [-1,0,1])s+=arrow([96+x*48,38+16*x*x],[96+x*67,6+26*x*x],ink,2.2)
 }
 return '<svg class="atlas-sketch" viewBox="0 0 192 122" role="img" aria-label="'+laws[i].states[+changed]+'" stroke-linecap="round" stroke-linejoin="round">'+s+'</svg>'
}
return {laws,surface}
})();
