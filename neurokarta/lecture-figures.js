// Diagrams for the 23 topic groups in the four lecture series.
window.LectureFigures=(()=>{
'use strict';
const ink='var(--graphite)',violet='var(--violet)',clay='var(--clay)',blue='var(--cobalt)',honey='var(--honey)',paper='var(--cream)',soft='#e3dff4';
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const fmt=(x,places=2)=>String(+x.toFixed(places)).replace('.',',').replace('-','−');
const xy=([x,y])=>x.toFixed(2)+' '+y.toFixed(2);
function path(pts,c=violet,w=2.6,fill='none',dash=false){
 return '<path d="M'+pts.map(xy).join('L')+'" fill="'+fill+'" stroke="'+c+'" stroke-width="'+w+'"'+(dash?' stroke-dasharray="5 5"':'')+'/>'
}
const line=(x,y,u,v,c=violet,w=2,dashed=false)=>path([[x,y],[u,v]],c,w,'none',dashed);
const arrow=(x,y,u,v,c=violet,w=2)=>{
 const a=Math.atan2(v-y,u-x);
 const back=t=>[u-10*Math.cos(t),v-10*Math.sin(t)];
 return line(x,y,u,v,c,w)+path([back(a-.48),[u,v],back(a+.48)],c,w)
};
const circle=(x,y,r,c=violet,w=2,fill='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+c+'" stroke-width="'+w+'"/>';
const dot=(x,y,c=clay,r=5)=>circle(x,y,r,paper,1.2,c);
const rect=(x,y,w,h,fill=honey,c='none')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+c+'"/>';
const label=(x,y,t,c=ink,size=17,anchor='middle')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'" text-anchor="'+anchor+'">'+String(t).replaceAll('&','&amp;').replaceAll('<','&lt;')+'</text>';
const figures={};
function add(part,start,name,min,max,step,value,title,draw){
 figures[part+'/'+start]={name,min,max,step,value,title,draw}
}
add(1,1,'Номер пары',1,7,1,4,'Взаимно однозначное соответствие натуральных и чётных чисел',n=>{
 let s=label(230,35,n+' ↦ '+2*n,clay,21)+label(38,90,'n',violet,19)+label(38,223,'2n',blue,19)
 for(let i=1;i<=7;i++){
  const x=80+(i-1)*50,active=i===n,c=active?clay:violet
  s+=circle(x,84,19,c,2,active?honey:paper)+circle(x,217,19,active?clay:blue,2,active?honey:paper)
  s+=label(x,90,i,ink,17)+label(x,223,2*i,ink,17)+arrow(x,111,x,190,c,active?3.7:1.6)
 }
 return s+label(425,90,'…')+label(425,223,'…')
})
add(1,7,'Допуск ε',0.1,0.5,0.05,0.2,'Члены последовательности 1/n с некоторого номера попадают в одну полосу ширины ε',eps=>{
 const x=n=>46+18*n,y=v=>222-175*v,N=Math.floor(1/eps+1e-8)+1
 let s=rect(x(N)-7,y(eps),417-x(N),175*eps,honey)
 s+=arrow(46,226,46,24,ink,1.6)+arrow(42,222,431,222,ink,1.6)+label(430,244,'n')
 s+=line(46,y(eps),415,y(eps),clay,1.6,true)+label(30,y(eps)+5,'ε',clay)
 s+=label(281,54,'aₙ = 1/n',violet,20)+label(281,87,'n ≥ '+N+'  ⇒  '+fmt(eps)+' > aₙ',clay)
 for(let i=1;i<=20;i++)s+=dot(x(i),y(1/i),i<N?violet:clay,i===N?6:4)
 return s+label(x(1),246,'1')+label(x(N),246,N,clay)+label(x(20),246,'20')
})
add(1,11,'Номер члена n',2,25,1,6,'Точки 1/n на открытом интервале и замкнутом отрезке приближаются к нулю',n=>{
 const x=52+352/n
 let s=label(230,34,'1/'+n+' ≈ '+fmt(1/n,3),clay,19)
 for(const [y,closed] of [[100,false],[218,true]]){
  const c=closed?blue:violet
  s+=label(404,y-21,closed?'[0, 1]':'(0, 1)',c,17,'end')+line(52,y,404,y,c,3)
  for(let i=2;i<n;i++)s+=dot(52+352/i,y,c,3.8)
  for(const [a,v] of [[52,'0'],[404,'1']])s+=circle(a,y,6,c,2.5,closed?c:paper)+label(a,y+27,v)
  s+=line(x,y-22,x,y,clay,2)+dot(x,y,clay,6)
 }
 return s
})
add(1,14,'Номер члена n',2,16,1,3,'Для функции x² приближение xₙ к единице влечёт приближение xₙ² к единице',n=>{
 const X=t=>71+198*t,Y=t=>222-66*t*t,b=1+1/n
 let s=arrow(58,222,427,222,ink,1.6)+arrow(71,227,71,26,ink,1.6)+label(425,244,'x')
 s+=label(91,37,'y')+label(178,46,'f(x) = x²',violet,19)
 s+=rect(71,Y(b),X(b)-71,Y(1)-Y(b),honey)+rect(X(1),Y(1),X(b)-X(1),222-Y(1),honey)
 for(const [t,c] of [[1,blue],[b,clay]])s+=line(X(t),222,X(t),Y(t),c,1.7,true)+line(71,Y(t),X(t),Y(t),c,1.7,true)
 s+=path(range(80,i=>[X(i/47),Y(i/47)]),violet,3)
 s+=dot(X(1),Y(1),blue)+dot(X(b),Y(b))+label(48,Y(1)+6,'1',blue)+label(X(1)-6,243,'1',blue)
 return s+label(X(b)+13,243,'xₙ',clay)+label(230,272,'xₙ = 1 + 1/'+n+'     f(xₙ) ≈ '+fmt(b*b,3),ink,16)
})
add(1,21,'Приращение h',0.2,1.2,0.1,0.9,'Разность ординат параболы и её касательной при смещении на h равна h²',h=>{
 const X=t=>44+144*t,Y=t=>230-40*t*t,T=t=>230-40*(2*t-1),b=1+h
 let s=arrow(37,230,428,230,ink,1.6)+arrow(44,236,44,24,ink,1.6)+label(424,251,'x')
 s+=label(73,45,'y = x²',violet,18,'start')+label(73,77,'h² = '+fmt(h*h),clay,18,'start')
 s+=path(range(67,i=>[X(i/30),Y(i/30)]),violet,3.2)+line(X(.5),T(.5),X(2.3),T(2.3),blue,2.5)
 s+=line(X(1),Y(1),X(1),230,violet,1.5,true)+line(X(b),T(b),X(b),230,clay,1.6,true)
 s+=dot(X(1),Y(1),blue)+line(X(b),T(b),X(b),Y(b),clay,4)+dot(X(b),Y(b),clay,4)
 return s+line(X(1),230,X(b),230,clay,4)+label(X(1)-6,256,'1')+label(X(b)+7,256,'1+h',clay)+label(X(b)+23,T(b)+15,'h²',clay)
})
add(2,1,'Константа C',-2,2,0.25,1,'Графики первообразных x² + C отличаются вертикальным сдвигом',c=>{
 const X=x=>230+96*x,Y=(x,k)=>191-29*(x*x+k)
 const curve=k=>range(81,i=>[X((i-40)/21),Y((i-40)/21,k)])
 let s=arrow(28,191,430,191,ink,1.6)+arrow(230,268,230,23,ink,1.6)+label(424,215,'x')+label(249,34,'y')
 for(const k of [-2,-1,0,1,2])if(k!==c)s+=path(curve(k),violet,1.4,'none',true)
 s+=path(curve(c),blue,3.6)+dot(230,Y(0,c),clay,5.5)
 return s+label(250,Y(0,c)+5,fmt(c),clay,17,'start')+label(230,78,'F′(x) = 2x',violet,19)
})
add(2,3,'Угол в градусах',0,90,1,32,'Вектор на границе единичного квадрата в сравнении с единичным кругом',deg=>{
 const a=deg*Math.PI/180,r=1/Math.max(Math.cos(a),Math.sin(a)),x=147+100*r*Math.cos(a),y=145-100*r*Math.sin(a)
 let s=rect(47,45,200,200,soft,violet)+circle(147,145,100,blue,2.5,paper)
 s+=arrow(30,145,269,145,ink,1.3)+arrow(147,260,147,22,ink,1.3)
 s+=line(147,y,x,y,clay,1.3,true)+line(x,145,x,y,clay,1.3,true)
 s+=arrow(147,145,x,y,clay,3.3)+dot(147,145,ink,4)+dot(x,y,clay)
 return s+label(136,164,'0')+label(352,86,'‖v‖∞ = 1',violet,18)+label(352,142,'‖v‖₂ ≈ '+fmt(r,3),blue,17)+label(352,199,'φ = '+deg+'°',clay,18)
})
add(2,12,'Растяжение k',0.5,2,0.1,1.5,'Образ единичного квадрата при растяжении по горизонтали и сдвиге слоёв',k=>{
 let s=label(230,39,'(x, y) ↦ (kx + 0,4y, y)',ink,18)
 for(const [cx,a,b,c] of [[87,1,0,violet],[328,k,.4,blue]]){
  const F=(u,v)=>[cx+80*(a*(u-.5)+b*(v-.5)),183-80*v]
  s+=path([F(0,0),F(1,0),F(1,1),F(0,1),F(0,0)],c,2.5,b?honey:soft)
  for(const t of [.25,.5,.75])s+=line(...F(t,0),...F(t,1),c,1.1)+line(...F(0,t),...F(1,t),c,1.1)
  s+=label(cx,228,'S = '+fmt(a),c,20)
 }
 return s+arrow(147,143,212,143,clay,2.6)
})
add(2,20,'Число частей',1,32,1,6,'Прямоугольники по средним точкам отрезков для интеграла x² от нуля до единицы',n=>{
 const X=t=>52+342*t,Y=t=>227-182*t*t
 let s=''
 for(let i=0;i<n;i++){
  const t=(i+.5)/n
  s+=rect(X(i/n),Y(t),342/n,227-Y(t),honey,violet)
 }
 s+=arrow(37,227,426,227,ink,1.7)+arrow(52,231,52,25,ink,1.7)+label(424,251,'x')+label(52,252,'0')+label(394,252,'1')
 s+=path(range(81,i=>[X(i/80),Y(i/80)]),blue,3)
 for(let i=0;i<n;i++){const t=(i+.5)/n;s+=dot(X(t),Y(t),clay,n>16?2.6:4)}
 return s+label(85,55,'y = x²',blue,18,'start')+label(85,88,'Sₙ ≈ '+fmt(1/3-1/(12*n*n),5),clay,18,'start')
})
add(2,25,'Угол сечения в градусах',0,90,1,20,'Сечение седловой поверхности вертикальной плоскостью через начало координат',deg=>{
 const a=deg*Math.PI/180,P=(x,y)=>[230+95*(x-y),137+39*(x+y)-67*(x*x-y*y)]
 const trace=f=>range(41,i=>f(i/20-1))
 let s=''
 for(let j=0;j<=20;j++){
  const t=j/10-1,c=j%10?blue:violet,w=j%10?1:2.1
  s+=path(trace(x=>P(x,t)),c,w)+path(trace(y=>P(t,y)),c,w)
 }
 const section=trace(t=>P(t*Math.cos(a),t*Math.sin(a)))
 s+=path(section,paper,7)+path(section,clay,3.8)+dot(...P(0,0),ink,5)
 return s+label(230,269,'φ = '+deg+'°     '+(deg<45?'минимум':deg>45?'максимум':'прямая')+' в сечении',clay,17)
})

add(3,1,'Число слагаемых n',1,10,1,5,'Геометрический ряд с первым членом 1 и знаменателем 1/2. Площадь квадрата равна 2.',n=>{
 let x=34,y=46,w=198,h=198,s='';
 for(let k=0;k<n;k++){
  if(k%2===0){
   w/=2;s+=rect(x,y,w,h,honey,violet);x+=w
  }else{
   h/=2;s+=rect(x,y,w,h,soft,violet);y+=h
  }
 }
 const tail=2**(1-n);
 return s+rect(x,y,w,h,paper,clay)+rect(34,46,198,198,'none',violet)+
  label(83,151,'1',ink,21)+(n>1?label(183,101,'1/2',ink,18):'')+
  (n>2?label(157,199,'1/4',ink,15):'')+(n>3?label(207,176,'1/8',ink,14):'')+
  label(264,66,'q = 1/2',violet,18,'start')+
  label(264,117,'Сумма',ink,16,'start')+label(264,145,fmt(2-tail,4),blue,23,'start')+
  line(264,163,412,163,soft,2)+label(264,195,'Остаток до 2',ink,16,'start')+
  label(264,223,fmt(tail,4),clay,23,'start')
});
add(3,6,'Верхняя граница b',2,8,.5,4,'Площадь под графиком 1/x² от 1 до b и остаток интеграла справа от b',b=>{
 const X=x=>43+42*x,Y=x=>229-177/(x*x);
 const arc=(a,z)=>range(101,i=>{const x=a+(z-a)*i/100;return [X(x),Y(x)]});
 const area=(a,z,c)=>path([[X(a),229],...arc(a,z),[X(z),229]],'none',0,c);
 return area(1,b,honey)+area(b,8.8,soft)+
  arrow(43,229,429,229,ink,1.5)+arrow(43,229,43,29,ink,1.5)+
  line(X(1),229,X(1),Y(1),violet,1.6)+path(arc(1,8.8),violet,3)+
  line(X(b),229,X(b),Y(b),clay,2)+dot(X(b),Y(b))+
  label(X(1),255,'1')+label(X(b),255,'b',clay)+label(428,255,'x')+
  label(111,42,'1/x²',violet,18,'start')+
  label(213,79,'Площадь до b',ink,16,'start')+label(413,79,fmt(1-1/b,3),blue,18,'end')+
  label(213,114,'Хвост  1/b',ink,16,'start')+label(413,114,fmt(1/b,3),violet,18,'end')
});
add(3,10,'Показатель n',1,32,1,6,'Графики xⁿ на отрезке от 0 до 1. Точка на высоте 1/2 приближается к правому краю.',n=>{
 const X=x=>61+337*x,Y=y=>226-184*y,x0=.5**(1/n);
 const curve=p=>range(151,i=>[X(i/150),Y((i/150)**p)]);
 return arrow(61,226,431,226,ink,1.5)+arrow(61,226,61,22,ink,1.5)+
  [1,2,4,8,16,32].filter(p=>p!==n).map(p=>path(curve(p),soft,1.75)).join('')+
  line(61,Y(.5),X(x0),Y(.5),clay,1.5,true)+line(X(x0),Y(.5),X(x0),226,clay,1.5,true)+
  path(curve(n),blue,3)+dot(X(x0),Y(.5),clay,5)+dot(398,42,blue,4)+
  label(45,244,'0')+label(43,48,'1')+label(38,Y(.5)+5,'1/2',clay,15)+
  label(398,250,'1')+label(429,248,'x')+
  label(90,59,'y = xⁿ',blue,21,'start')+label(229,265,'x = '+fmt(x0,4),clay,17)
});
add(3,15,'Число слагаемых N',1,14,1,6,'Веса слагаемых после дифференцирования геометрической прогрессии при x = 0,7',n=>{
 const terms=range(14,i=>(i+1)*.7**i),sum=terms.slice(0,n).reduce((a,b)=>a+b,0);
 const bars=terms.map((v,i)=>{
  const h=v*99,x=51+i*26;
  return rect(x,229-h,18,h,i<n?honey:soft,i===n-1?clay:violet)+
   label(x+9,252,String(i+1),i===n-1?clay:ink,13)
 }).join('');
 return label(45,36,'x = 0,7',violet,17,'start')+
  label(415,36,'Сумма ≈ '+fmt(sum,3),blue,18,'end')+
  bars+arrow(41,229,429,229,ink,1.5)+arrow(41,229,41,61,ink,1.5)+
  label(410,86,'n · xⁿ⁻¹',violet,19,'end')+label(428,252,'n',ink,15)
});
add(3,20,'Параметр t',1,3,.1,1.6,'При t от 1 до 3 функция exp(−tx) ограничена сверху функцией exp(−x) на положительной полуоси',t=>{
 const X=x=>50+89*x,Y=y=>228-177*y;
 const curve=(p,a=0)=>range(101,i=>{const x=a+(4-a)*i/100;return [X(x),Y(Math.exp(-p*x))]});
 const tail=p=>path([[X(1),228],...curve(p,1),[X(4),228]],'none',0,p===1?soft:honey);
 return tail(1)+tail(t)+arrow(50,228,434,228,ink,1.5)+arrow(50,228,50,26,ink,1.5)+
  path(curve(1),violet,2.3,'none',true)+path(curve(t),blue,3)+
  line(X(1),151,X(1),228,clay,1.5,true)+dot(X(1),Y(Math.exp(-t)))+
  label(33,51,'1')+label(39,249,'0')+label(X(1),250,'1',clay)+label(427,250,'x')+
  line(213,50,249,50,violet,2.3,true)+label(262,56,'exp(−x)',violet,17,'start')+
  line(213,84,249,84,blue,3)+label(262,90,'exp(−tx)',blue,17,'start')+
  label(213,137,'Хвост от 1 до ∞',ink,16,'start')+
  label(213,163,'≈ '+fmt(Math.exp(-t)/t,4),clay,18,'start')
});
add(3,25,'Номер гармоники n',1,6,1,3,'Выделение гармоники sin(nx) в сумме sin(x) и половины sin(3x) на периоде от 0 до 2π',n=>{
 const wave=(y,f)=>range(241,i=>[42+i*1.55,y-32*f(2*Math.PI*i/240)]);
 const coeff=n===1?1:n===3?.5:0;
 const axis=y=>arrow(38,y,429,y,ink,1.4)+line(414,y-4,414,y+4,ink,1.4);
 return label(42,27,'sin(x) + 0,5 sin(3x)',violet,17,'start')+
  axis(81)+path(wave(81,x=>Math.sin(x)+.5*Math.sin(3*x)),violet,3)+
  label(42,150,'sin(nx)',blue,17,'start')+
  axis(195)+path(wave(195,x=>Math.sin(n*x)),blue,2.6)+
  label(42,254,'0')+label(414,254,'2π')+
  label(230,260,'Коэффициент  '+fmt(coeff),clay,18)
});

add(4,1,'Положение сечения x',0,1,.05,.35,'Вертикальное сечение единичного треугольника',x=>{
 const X=74+200*x,Y=232-200*(1-x)
 let s=path([[74,232],[74,32],[274,232],[74,232]],violet,2,honey)
 for(let i=1;i<10;i++)s+=line(74+20*i,32+20*i,74+20*i,232,violet,.7)
 s+=arrow(44,232,305,232,ink,1.7)+arrow(74,249,74,17,ink,1.7)
 s+=label(310,253,'x')+label(51,27,'y')+label(61,253,'0')+label(274,255,'1')+label(50,46,'1')
 s+=label(195,90,'x + y = 1',violet)+line(X,Y,326,Y,clay,1.3,true)
 s+=line(X,232,X,Y,clay,5)+dot(X,Y)+dot(X,232)
 s+=line(326,Y,326,232,clay,2)+line(320,Y,332,Y,clay)+line(320,232,332,232,clay)
 return s+label(383,134,'1 − x',clay,19)+label(383,164,fmt(1-x),clay,24)
})
add(4,6,'Радиус r',1.5,5,.1,3.5,'Ячейка в полярной сетке при фиксированном угле и толщине',r=>{
 const at=(d,a)=>[65+45*d*Math.cos(a),242-45*d*Math.sin(a)]
 const arc=(d,a,b)=>range(41,i=>at(d,a+(b-a)*i/40))
 const a=.3,b=.6
 let s=''
 for(let i=1;i<=6;i++)s+=path(arc(i,0,.9),violet,1.05)
 for(let i=0;i<=3;i++)s+=line(65,242,...at(6,.3*i),violet,1.5)
 s+=path([...arc(r,a,b),...arc(r+.6,b,a),at(r,a)],clay,2,honey)
 s+=line(65,242,...at(r,a),blue,3)+dot(65,242,ink,4)+label(54,265,'O')
 s+=label(...at(r*.52,.10),'r',blue,20)
 s+=path(arc(r,a,b),clay,4)+line(...at(r,a),...at(r+.6,a),clay,4)
 s+=line(...at(r,.45),344,63,clay,1.4,true)+dot(...at(r,.45),clay,3.5)
 s+=line(...at(r+.3,a),344,196,clay,1.4,true)+dot(...at(r+.3,a),clay,3.5)
 return s+label(383,68,'r Δφ',clay,20)+label(377,201,'Δr',clay,20)
})
add(4,10,'Правый конец b',.3,1,.05,.8,'Индикатор отрезка от 0,2 до b и его интеграл',b=>{
 const X=t=>65+330*t,A=X(.2),B=X(b)
 let s=rect(A,86,B-A,132,honey)
 s+=arrow(35,218,429,218,ink,1.7)+arrow(65,236,65,31,ink,1.7)
 s+=line(65,86,A,86,violet,1.3,true)+line(A,86,A,218,violet,1.3,true)+line(B,86,B,218,violet,1.3,true)
 s+=line(65,218,A,218,blue,3)+line(B,218,418,218,blue,3)+line(A,86,B,86,blue,4)
 for(const x of [A,B])s+=dot(x,86,blue,5)+circle(x,218,blue,2,5,paper)
 s+=label(47,92,'1')+label(49,238,'0')+label(A,244,'0,2')+label(B,244,'b')+label(427,242,'x')
 return s+label((A+B)/2,160,'A',violet,22)+label(261,49,'μ(A) = b − 0,2 = '+fmt(b-.2),blue,18)
})
add(4,16,'Наклон k',0,.85,.05,.45,'Касательная ячейка и нормаль в начале координат',k=>{
 const project=(u,v,z)=>[230+97*u-73*v,167+34*u+43*v-69*z]
 const surface=(u,v)=>project(u,v,k*u+.32*(u*u+v*v))
 const tangent=(u,v)=>project(u,v,k*u)
 const edge=(f)=>range(33,i=>f(i/16-1))
 const U=tangent(.87,0),V=tangent(0,.87),O=tangent(0,0),D=tangent(.87,.87)
 const len=Math.hypot(1,k),N=project(-1.18*k/len,0,1.18/len)
 let s=path([...edge(u=>surface(u,-1)),...edge(v=>surface(1,v)),...edge(u=>surface(-u,1)),...edge(v=>surface(-1,-v))],violet,1.4,soft)
 for(let j=-5;j<=5;j++){
  s+=path(edge(u=>surface(u,j/5)),violet,.9)+path(edge(v=>surface(j/5,v)),violet,.9)
 }
 s+=path([O,U,D,V,O],blue,1.7,honey)+arrow(...O,...U,blue,3.2)+arrow(...O,...V,blue,3.2)
 s+=arrow(...O,...N,clay,3.5)+dot(...O,ink,4)
 s+=label(N[0],N[1]-12,'n',clay,20)+label(U[0]+21,U[1]+4,'rᵤ',blue,19)+label(V[0]-22,V[1]+4,'rᵥ',blue,19)
 return s+label(230,264,'|rᵤ × rᵥ| ≈ '+fmt(len),ink,18)
})
add(4,21,'Угол поворота φ, °',-180,180,5,120,'Работа вращающегося поля на дуге единичной окружности',deg=>{
 const a=deg*Math.PI/180,P=(t,r=99)=>[150+r*Math.cos(t),151-r*Math.sin(t)]
 let s=circle(150,151,99,violet,1.6)+line(150,151,...P(0),violet,1.4,true)
 for(let j=0;j<8;j++){
  const t=j*Math.PI/4
  s+=arrow(...P(t-.16,74),...P(t+.16,74),blue,2)
 }
 s+=line(150,151,...P(a),clay,1.5,true)
 s+=path(range(81,i=>P(a*i/80)),clay,4.5)+dot(...P(0),ink,5)
 if(Math.abs(a)>.21)s+=arrow(...P(a-.18*Math.sign(a)),...P(a),clay,3.8)
 else s+=dot(...P(a),clay,4)
 s+=label(150,157,'O',ink,17)+label(150,30,'F = (−y, x)',blue,17)
 return s+label(347,93,'Работа',clay)+label(347,126,fmt(a),clay,24)+label(347,182,'Длина',violet)+label(347,215,fmt(Math.abs(a)),violet,24)
})
add(4,22,'Шаг обхода',1,3,1,2,'Сложение двух положительно ориентированных контуров',stage=>{
 const left=90,mid=230,right=370,top=55,bottom=195
 let s=rect(left,top,140,140,honey)+rect(mid,top,140,140,stage===1?paper:soft)
 s+=rect(left,top,280,140,'none',violet)+line(mid,top,mid,bottom,violet,1.3,true)
 const contour=(x1,x2,c)=>{
  const x=(x1+x2)/2
  return line(x1,top,x2,top,c,3)+line(x1,bottom,x2,bottom,c,3)+arrow(x+16,top,x-16,top,c,3)+arrow(x-16,bottom,x+16,bottom,c,3)
 }
 s+=contour(left,stage===3?right:mid,blue)+line(left,top,left,bottom,blue,3)+arrow(left,109,left,141,blue,3)
 if(stage===2)s+=contour(mid,right,violet)
 if(stage>1){
  const c=stage===3?blue:violet
  s+=line(right,bottom,right,top,c,3)+arrow(right,141,right,109,c,3)
 }
 if(stage<3){
  const x=stage===1?mid:mid-6
  s+=line(x,top,x,bottom,clay,2.8)+arrow(x,145,x,105,clay,3)
  if(stage===2)s+=line(mid+6,top,mid+6,bottom,clay,2.8)+arrow(mid+6,105,mid+6,145,clay,3)
 }
 s+=label(160,132,'D₁',blue,24)+label(300,132,'D₂',violet,24)
 return s+label(230,246,['Первый обход','На общей стороне I − I = 0','Остался внешний контур'][stage-1],stage===2?clay:ink,18)
})
add(4,23,'Номер формулы',1,3,1,2,'Область и её граница в трёх интегральных формулах',m=>{
 const pi=Math.PI,C=Math.cos,S=Math.sin
 const trace=(f,a=0,b=2*pi)=>range(81,j=>f(a+(b-a)*j/80))
 let s=''
 if(m===3){
  const p=(a,r)=>[230+r*C(a),131-r*S(a)]
  s+=circle(230,131,79,violet,2.5,honey)
  for(let j=-2;j<=2;j++){
   const t=j*pi/6
   s+=path(trace(a=>[230+79*C(t)*C(a),131-74*S(t)-26*C(t)*S(a)],pi,2*pi),violet,1)
   s+=path(trace(a=>[230+79*S(t)*C(a),131-74*S(a)+26*C(t)*C(a)],-pi/2,pi/2),violet,1)
  }
  for(let i=0;i<12;i++)s+=arrow(...p(i*pi/6,79),...p(i*pi/6,106),clay,2.5)
  s+=label(230,131,'V',ink,22)+label(338,94,'∂V',clay,19)
 }else{
  const y=m===1?132:181,b=m===1?76:37,p=(a,r=1)=>[230+132*r*C(a),y-b*r*S(a)]
  s+=path(trace(a=>p(a)),clay,2.8,honey)
  if(m===1){
   for(const r of [.33,.66])s+=path(trace(a=>p(a,r)),violet,1)
   s+=label(230,139,'D',ink,22)+label(356,71,'∂D',clay,19)
  }else{
   const q=(a,t)=>[230+132*C(a)*C(t),181-37*S(a)*C(t)-99*S(t)]
   s+=path([...trace(t=>q(pi,t),0,pi/2),...trace(t=>q(0,t),pi/2,0),...trace(a=>p(a),0,-pi)],violet,1.8,soft)
   for(let j=1;j<5;j++)s+=path(trace(a=>q(a,j*pi/10),pi,2*pi),violet,1)
   for(let j=0;j<=8;j++)s+=path(trace(t=>q(pi+j*pi/8,t),0,pi/2),violet,1)
   s+=path(trace(a=>p(a),0,pi),clay,1.6,'none',true)+path(trace(a=>p(a),pi,2*pi),clay,3)
   s+=arrow(230,82,230,29,blue,3)+label(248,40,'n',blue)
   s+=label(276,133,'S',ink,22)+label(391,192,'∂S',clay,19)
  }
  for(const a of [pi*1.23,pi*1.75,pi*.26,pi*.74])s+=arrow(...p(a-.09),...p(a+.09),clay,2.5)
 }
 return s+label(230,267,['Грин · контур и область','Стокс · край и поверхность','Гаусс · оболочка и объём'][m-1],ink,17)
})
// Individual experiments
{
 const teach=(id,name,min,max,step,value,title,prompt,draw)=>{
   figures['u1/'+id]={name,min,max,step,value,title,prompt,draw}
 }
 const num=(v,n=2)=>fmt(v,n)
 const header=(str,c=violet)=>label(230,32,str,c,19)
 const footer=(str,c=ink)=>label(230,271,str,c,17)
 const repeat=(n,f)=>range(n,f).join('')
 const ring=(x,y,c=violet)=>circle(x,y,5.7,c,2.5,paper)
 // Coordinates are restricted to the plot area, leaving space for the two captions.
 function graph(a,b,l,h,xvar='x',yvar='y'){
   const X=x=>62+340*(x-a)/(b-a),Y=y=>222-157*(y-l)/(h-l)
   const x0=X(Math.max(a,Math.min(b,0))),y0=Y(Math.max(l,Math.min(h,0)))
   const axes=arrow(48,y0,420,y0,ink,1.4)+arrow(x0,232,x0,49,ink,1.4)+label(433,y0+5,xvar,ink,15)+label(x0-11,61,yvar,ink,14,'end')
   const plot=(f,c=violet,start=a,end=b,w=2.8,dash=false)=>path(range(101,i=>{const x=start+(end-start)*i/100;return [X(x),Y(f(x))]}),c,w,'none',dash)
   const project=(x,y,c=clay)=>line(X(x),y0,X(x),Y(y),c,1.5,true)+line(x0,Y(y),X(x),Y(y),c,1.5,true)+dot(X(x),Y(y),c,5.5)
   const xl=(x,str=num(x),c=ink)=>label(X(x),242,str,c,15)
   const yl=(y,str=num(y),c=ink)=>label(50,Y(y)+5,str,c,15,'end')
   return {X,Y,axes,plot,project,xl,yl}
 }
 teach(1,'На обоих занятиях',1,11,1,5,'Два списка по 14 и 11 человек с общей частью','Меняйте число общих имён. Следите за числом разных участников.',n=>{
   const d=119-2*n,x=230-d/2,y=230+d/2
   return label(121,34,'Пределы · 14',violet,17)+label(320,34,'Производные · 11',blue,17)+
    circle(x,142,89,violet,2.5,soft)+'<g opacity=".68">'+circle(y,142,82,blue,2.5,honey)+'</g>'+
    circle(x,142,89,violet,2.5)+circle(y,142,82,blue,2.5)+
    label(132,149,14-n,violet,22)+label(230,149,n,clay,23)+label(328,149,11-n,blue,22)+
    footer('Разных имён   14 + 11 − '+n+' = '+(25-n))
 })
 teach(2,'Высота, м',0,20,1,15,'Пересечение параболы полёта с горизонталью','Поднимайте горизонталь и считайте моменты встречи с мячом.',v=>{
   const {axes,X,Y,plot,project,xl,yl}=graph(0,4,0,22,'t','h')
   const z=Math.sqrt(4-v/5),t=2-z,u=2+z
   return header('h(t) = 5t(4 − t)')+axes+plot(t=>5*t*(4-t))+line(X(0),Y(v),X(4),Y(v),blue,2)+yl(v)+
    project(t,v)+xl(t)+(z?project(u,v)+xl(u):'')+footer(z?'Два момента · '+num(t)+' и '+num(u)+' с':'Один момент · 2 с',clay)
 })
 teach(3,'Число наборов',1,50,1,42,'Деление двух запасов карандашей с остатком','Попробуйте разложить оба запаса поровну. Найдите последнее деление без остатка.',n=>{
   const bar=(v,y,c)=>{
     const rem=v%n,each=Math.floor(v/n),k=350/v
     return label(55,y-13,v+' = '+each+' × '+n+' + '+rem,ink,18,'start')+
      rect(55,y,350,27,paper,c)+rect(55,y,350-rem*k,27,c)+
      repeat(n-1,i=>line(55+(i+1)*k*each,y,55+(i+1)*k*each,y+27,paper,1.4))+
      rect(405-rem*k,y,rem*k,27,clay)
   }
   return header('По цветам · деление с остатком')+bar(84,93,blue)+bar(126,183,honey)+
    footer(84%n||126%n?'Остатки · '+84%n+' и '+126%n:'Без остатка',clay)
 })
 figures['u1/4']={...figures['1/1'],prompt:'Выберите человека и найдите его билет. Как по билету узнать номер в очереди?'}
 teach(5,'Номер строки',1,5,1,3,'Инверсия диагональных знаков в начале бесконечной таблицы','Сравните выделенную цифру строки с цифрой на той же позиции в новом коде.',n=>{
   const rows=['01011','11001','10011','01101','00101'],x=j=>143+j*43,y=i=>64+i*32
   let s=header('Первые пять строк и знаков')
   for(let i=0;i<5;i++){
     if(i===n-1)s+=rect(86,y(i)-20,292,27,honey)
     s+=label(99,y(i),'№ '+(i+1),violet,14)+label(369,y(i),'…')
     for(let j=0;j<5;j++){
       if(i===j)s+=circle(x(j),y(i)-6,13,clay,1.8)
       s+=label(x(j),y(i),rows[i][j],i===j?clay:ink,18)
     }
   }
   s+=line(90,214,375,214,violet,1.5)+label(94,241,'Код',blue,16)
   return s+repeat(5,i=>(i===n-1?rect(x(i)-14,220,28,27,honey):'')+label(x(i),241,1-Number(rows[i][i]),blue,19))+label(369,241,'…')+footer('Позиция '+n+' · '+rows[n-1][n-1]+' → '+(1-Number(rows[n-1][n-1])),clay)
 })
 teach(6,'Число приближений',0,7,1,2,'Увеличение стороны квадрата при строгой границе площади','Начните с метра. Каждый раз проходите половину оставшегося расстояния до √2.',n=>{
   const a=i=>Math.SQRT2-(Math.SQRT2-1)/2**i,s=120*a(n),L=120*Math.SQRT2
   return header('Площадь < 2 м²')+
     rect(100,228-s,s,s,honey,blue)+path([[100,228],[100,228-L],[100+L,228-L],[100+L,228],[100,228]],clay,2,'none',true)+
     label(100+s/2,230-s/2,'x²',violet,20)+
     label(324,115,'x, м',blue,17)+label(324,140,num(a(n),5),blue,19)+label(324,193,'√2',clay,19)+
     footer('Площадь ≈ '+num(a(n)**2,5)+' м²')
 })
 figures['u1/7']={...figures['1/7'],prompt:'Сужайте полосу и наблюдайте, как меняется первый подходящий номер.'}
 teach(8,'Количество n',1,60,1,8,'Приближение средней цены к тридцати рублям','Увеличьте заказ. Проследите за разрывом между средней ценой и её пределом.',n=>{
   const {axes,X,Y,project,xl,yl}=graph(0,60,28,44,'n','₽')
   const f=n=>30+60/(n+4)
   return header('Цена · '+num(f(n))+' ₽')+axes+line(X(0),Y(30),X(60),Y(30),blue,2,true)+yl(30,'30',blue)+yl(42)+
    repeat(60,i=>dot(X(i+1),Y(f(i+1)),violet,2.7))+project(n,f(n))+xl(n)+footer('Сверх 30 ₽ · '+num(60/(n+4),3)+' ₽',clay)
 })
 teach(9,'Номер показания',1,24,1,8,'Две подпоследовательности с пределами 1 и −1','Переключайте чётные и нечётные номера. К какой линии приближается каждая группа?',n=>{
   const {axes,X,Y,xl,yl}=graph(0,24,-1.3,1.8,'n','aₙ')
   const f=k=>(-1)**k+1/k
   return header('aₙ = (−1)ⁿ + 1/n')+axes+[-1,1].map(v=>line(X(0),Y(v),X(24),Y(v),v>0?blue:violet,1.5,true)+yl(v)).join('')+
    repeat(24,i=>dot(X(i+1),Y(f(i+1)),i%2?blue:violet,4))+dot(X(n),Y(f(n)),clay,6)+xl(n)+footer((n%2?'Нечётный':'Чётный')+' номер · aₙ ≈ '+num(f(n),4))
 })
 teach(10,'Номер дня',1,9,1,4,'Геометрическое убывание оставшегося пути','Сдвиньте границу между пройденным путём и остатком. Сравните остаток с 0,1 м.',n=>{
   const x=i=>53+354*(1-2**(-i))
   return header('Пройдено · '+num(1-2**(-n),5)+' м')+
    repeat(n,i=>rect(x(i),106,x(i+1)-x(i),44,i%2?violet:blue,paper))+rect(x(n),106,407-x(n),44,honey,clay)+
    line(53,169,407,169,ink,1.3)+label(53,193,'0')+label(407,193,'1 м')+
    arrow(x(n),68,x(n),103,clay,2)+line(371.6,155,371.6,211,clay,1.7,true)+label(372,231,'0,9 м',clay,15)+
    footer('Осталось · '+num(2**(-n),5)+' м',clay)
 })
 teach(11,'Радиус r',0.5,3.5,0.25,2,'Открытая окрестность внутри рабочей зоны','Расширяйте окрестность пятёрки до первого выхода за рабочую зону.',r=>{
   const x=v=>230+(v-5)*49
   const bar=(a,b,y,c)=>line(x(a),y,x(b),y,c,6)+ring(x(a),y,c)+ring(x(b),y,c)+label(x(a),y+29,num(a),c,16)+label(x(b),y+29,num(b),c,16)
   return header('Рабочая зона (2, 7)')+
    line(x(2),64,x(2),193,violet,1.5,true)+line(x(7),64,x(7),193,violet,1.5,true)+bar(2,7,79,violet)+
    bar(5-r,5+r,182,r>2?clay:blue)+dot(x(5),182)+label(x(5),158,'5')+
    footer(r>2?'Точка 7 попала внутрь':'Вся окрестность в рабочей зоне')
 })
 teach(12,'Радиус окрестностей',0.05,0.5,0.05,0.1,'Метки 1/n у нуля и у отдельной точки 1/2','Сужайте обе окрестности. В какой из них перестают встречаться соседние метки?',r=>{
   const x=v=>180+238*v
   const row=(v,y)=>{
     let s=rect(x(v-r),y-15,476*r,30,honey)+arrow(47,y,431,y,ink,1.4)+ring(x(v-r),y,blue)+ring(x(v+r),y,blue)
     for(let k=80;k>0;k--)s+=dot(x(1/k),y,Math.abs(1/k-v)<r-1e-8?clay:violet,k>18?2.2:4.3)
     return s+label(x(v),y-27,v?'1/2':'0',blue)+label(x(1),y+34,'1')+label(x(1/3),y+34,'1/3')
   }
   return header('Открытые окрестности')+row(0,90)+row(.5,195)+footer(r>1/6?'Рядом с 1/2 есть и другие метки':'Метка 1/2 отделена от остальных')
 })
 teach(13,'Число отмеченных точек',1,8,1,4,'Последовательные замкнутые отрезки, исключающие очередные точки','На каждом шаге выберите крайнюю треть, которая не содержит очередную точку. Каждая строка увеличена.',n=>{
   const sample=[.2,.92,.47,.61,.15,.83,.29,.68]
   let s=header('Вложенные отрезки')
   for(let i=0;i<n;i++){
     const a=sample[i],b=a<=1/3?280:80,y=57+23*i
     s+=label(50,y+5,i+1,violet,14)+line(80,y,380,y,violet,2)+rect(b,y-7,100,14,honey,blue)+dot(80+a*300,y,clay,5)
     if(i<n-1)s+=line(b,y+7,80,y+23,blue,1,true)+line(b+100,y+7,380,y+23,blue,1,true)
   }
   return s+footer('Остался отрезок длины 1/'+3**n)
 })
 teach(14,'Значение x',2,4,0.05,3,'Вычисление отношения по обе стороны от тройки','Подходите к тройке с обеих сторон и проверьте, что происходит ровно в тройке.',x=>{
   const {axes,X,Y,plot,project,xl,yl}=graph(2,4,4.5,7.5)
   return header('f(x) = (x² − 9)/(x − 3)')+axes+plot(t=>t+3)+xl(3)+yl(6)+
    line(X(3),Y(4.5),X(3),Y(6),blue,1.3,true)+line(X(2),Y(6),X(3),Y(6),blue,1.3,true)+ring(X(3),Y(6))+
    (Math.abs(x-3)<1e-8?'':project(x,x+3))+footer(Math.abs(x-3)<1e-8?'В точке 3 значение не задано':'f('+num(x)+') = '+num(x+3),clay)
 })
 teach(15,'Начислений в год',1,60,1,12,'Рост вклада при увеличении частоты начислений','Увеличьте частоту начислений и сравните множитель с числом e.',n=>{
   const {axes,X,Y,project,xl,yl}=graph(0,60,1.9,2.83,'n','')
   const f=k=>(1+1/k)**k
   return header('(1 + 1/n)ⁿ')+axes+
    line(X(0),Y(Math.E),X(60),Y(Math.E),blue,1.8,true)+yl(Math.E,'e',blue)+yl(2)+
    repeat(60,i=>dot(X(i+1),Y(f(i+1)),violet,2.8))+project(n,f(n))+xl(n)+footer('За год · × '+num(f(n),5),clay)
 })
 teach(16,'Значение в нуле',0,4,0.25,2,'Согласование значения функции с двумя пределами','Совместите точку с местом встречи двух ветвей.',v=>{
   const {axes,X,Y,plot,xl,yl}=graph(-2,2,-.2,6.2)
   return header('Слева x² + 2, справа 2 − x')+axes+plot(x=>x*x+2,violet,-2,0)+plot(x=>2-x,blue,0,2)+
    ring(X(0),Y(2))+dot(X(0),Y(v),clay,6)+xl(0)+yl(2)+line(X(-2),Y(2),X(0)-9,Y(2),clay,1.3,true)+
    footer(v===2?'Оба предела совпали с f(0)':'Отклонение от предела · '+num(Math.abs(v-2)),clay)
 })
 teach(17,'Цена на пороге, ₽',40,90,5,65,'Значение в точке скачка и два разных предела','Передвигайте цену на границе. Следите за тарифами по обе стороны от порога.',v=>{
   const {axes,X,Y,plot,yl,xl}=graph(0,4,36,94,'кг','₽')
   return header('Тариф хранения')+axes+plot(x=>50,violet,0,2)+plot(x=>80,blue,2,4)+
    line(X(2),Y(36),X(2),Y(94),clay,1.4,true)+line(X(0),Y(80),X(2),Y(80),blue,1.3,true)+
    yl(50)+yl(80)+xl(2)+ring(X(2),Y(50))+ring(X(2),Y(80),blue)+dot(X(2),Y(v),clay,6)+footer('Скачок · 80 − 50 = 30 ₽')
 })
 teach(18,'Последний момент t',0,5,0.1,4.9,'Достижение наибольшей температуры на отрезке и полуинтервале','Подведите последний замер к правому концу. В какой записи есть этот момент?',t=>{
   const x=65+64*t
   const row=(y,closed)=>label(65,y-27,closed?'[0, 5]':'[0, 5)',violet,17,'start')+
    line(65,y,385,y,violet,4)+dot(65,y,violet,6)+(closed?dot(385,y,violet,6):ring(385,y))+
    (closed||t<5?dot(x,y,clay,6):'')+label(385,y-27,closed||t<5?num(18+2*t)+' °C':'Нет замера',clay,17,'end')+
    label(65,y+27,'0')+label(385,y+27,'5')
   return header('T(t) = 18 + 2t')+row(96,true)+row(201,false)+footer('Верхняя грань · 28 °C')
 })
 teach(19,'Площадь, π см²',1,16,1,9,'Радиус как неотрицательный корень из площади, делённой на π','Меняйте площадь. Проследите, во сколько раз нужно увеличить её для удвоения радиуса.',v=>{
   const r=Math.sqrt(v)
   return header('S = '+v+'π см²')+circle(230,146,90,violet,1.3)+circle(230,146,r*22.5,blue,2.6,honey)+
    line(230,146,230+r*22.5,146,clay,2.5)+dot(230,146,clay,4)+label(230+r*11.25,134,'r',clay,18)+footer('r = √'+v+' ≈ '+num(r,3)+' см')
 })
 teach(20,'Точка x',0,2.99,0.01,2.99,'Изменение квадрата при фиксированном шаге на шкале','Сдвигайте пару точек на 0,01 друг от друга. Ищите наибольшее изменение квадрата.',x=>{
   const y=x+.01,d=y*y-x*x
   return header('x = '+num(x)+'    y = '+num(y))+
    label(58,80,'Шаг 0,01 на отрезке от 0 до 3',violet,16,'start')+
    line(58,109,402,109,violet,2)+dot(58+x*344/3,109,blue,5)+dot(58+y*344/3,109,clay,4)+
    label(58,162,'Разность квадратов',violet,16,'start')+
    rect(58,180,344,24,paper,violet)+rect(58,180,344*d/.06,24,honey)+line(402,171,402,212,clay,2)+
    label(58,230,'0')+label(402,230,'0,06',clay)+footer('y² − x² = '+num(d,4))
 })
 teach(21,'Приращение h, с',-1,1,0.05,0.5,'Переход от секущей к касательной графика пути','Подводите вторую точку к первой и сравните наклоны секущей и касательной.',h=>{
   const {axes,X,Y,plot,xl,yl}=graph(1.8,4.2,1,18,'t','s')
   const m=6+h
   return header('s(t) = t²')+axes+plot(t=>t*t)+plot(t=>9+6*(t-3),blue,1.8,4.2,2,true)+
    plot(t=>9+m*(t-3),clay,1.9,4.2,2)+dot(X(3),Y(9),blue,5)+xl(3)+yl(9)+
    (h?dot(X(3+h),Y((3+h)**2),clay,6):'')+footer(h?'Наклон секущей · '+num(m)+' м/с':'Наклон касательной · 6 м/с',clay)
 })
 teach(22,'Время t, с',0,4,0.1,2,'Прирост площади за следующую десятую долю секунды','Сравните тонкие кольца у малого и большого пятна за одинаковое время 0,1 с.',t=>{
   const r=1+2*t,d=(r+.2)**2-r*r
   return header('r = '+num(r)+' см')+circle(230,146,(r+.2)*10,clay,2.5,honey)+circle(230,146,r*10,blue,1.6,soft)+
    line(230,146,230+r*10,146,blue,2)+dot(230,146,blue,4)+
    footer('За 0,1 с добавится '+num(d)+'π см²',clay)
 })
 teach(23,'Аргумент x',0.5,6,0.25,4,'Наклон касательной к натуральному логарифму','Сравните наклоны касательных у начала шкалы и на её правом краю.',x=>{
   const {axes,X,Y,plot,xl}=graph(0,6.8,-1.7,2.6)
   const y=Math.log(x),a=Math.max(.05,x-2),b=Math.min(6.8,x+2,x+x*(2.55-y))
   return header('y = ln x')+axes+plot(Math.log,violet,.2,6.8)+plot(t=>y+(t-x)/x,clay,a,b,2.2)+
    dot(X(x),Y(y),clay,6)+xl(x)+footer('Наклон · 1/'+num(x)+' ≈ '+num(1/x,4))
 })
 teach(24,'Момент t, мин',1,3,0.1,1.5,'Параллельность касательной и хорды графика пройденного пути','Подберите момент, когда касательная станет параллельна синей хорде.',t=>{
   const {axes,X,Y,plot,xl}=graph(.5,3.5,-.5,12.5,'t','s')
   return header('Хорда · 4 км/мин')+axes+plot(x=>x*x)+line(X(1),Y(1),X(3),Y(9),blue,2.5)+
    dot(X(1),Y(1),blue)+dot(X(3),Y(9),blue)+plot(x=>t*t+2*t*(x-t),clay,Math.max(.5,t-.85),Math.min(3.5,t+.85),2.5)+
    dot(X(t),Y(t*t),clay,6)+xl(1)+xl(3)+footer('Касательная · '+num(2*t)+' км/мин',clay)
 })
 teach(25,'Шаг h',0.01,1,0.01,.1,'Линейная и квадратичная ошибки как функции шага','Уменьшайте шаг в десять раз и сравнивайте отношение ошибок.',v=>{
   const {axes,X,Y,plot,xl}=graph(0,1,0,3.1,'h','')
   return header('A = 3h²       B = 2h')+axes+plot(t=>3*t*t,violet)+plot(t=>2*t,blue)+
    line(X(v),Y(0),X(v),Y(Math.max(3*v*v,2*v)),clay,1.6,true)+
    dot(X(v),Y(3*v*v),violet,6)+dot(X(v),Y(2*v),blue,5)+xl(v)+label(418,78,'A',violet)+label(418,125,'B',blue)+
    footer('A / B = '+num(1.5*v,3),clay)
 })
 teach(26,'Аргумент x',-0.1,0.1,0.01,0.1,'Остаток Тейлора при квадратичном приближении экспоненты','Меняйте знак аргумента. Сравните ошибку с границами ±0,0002.',v=>{
   const {axes,X,Y,plot,project,xl}=graph(-.1,.1,-.00022,.00022,'x','R')
   const f=x=>Math.exp(x)-1-x-x*x/2
   return header('R = exp(x) − (1 + x + x²/2)')+axes+[-.0002,.0002].map(y=>line(X(-.1),Y(y),X(.1),Y(y),blue,1.5,true)).join('')+
    plot(f)+project(v,f(v))+xl(-.1)+xl(.1)+footer('Остаток ≈ '+num(f(v),7),clay)
 })
 teach(27,'Сторона x, м',.5,9.5,.5,3,'Прямоугольники с периметром двадцать метров','Двигайте сторону ограды. Сравните площади при перестановке длины и ширины.',x=>{
   const w=19*x,h=19*(10-x)
   return header('Периметр · 20 м')+rect(230-w/2,146-h/2,w,h,honey,violet)+
    label(230,146+h/2+18,num(x),blue,16)+label(217-w/2,151,num(10-x),violet,16,'end')+
    footer('Площадь · '+num(x*(10-x))+' м²',clay)
 })
 teach(28,'Первая нагрузка',0,8,.5,2,'Квадраты двух нагрузок с неизменной суммой','Перераспределите восемь единиц нагрузки и найдите наименьший суммарный расход.',x=>{
   const bar=(a,k,c)=>rect(a,216-2.35*k*k,85,2.35*k*k,c)+label(a+42.5,204-2.35*k*k,num(k*k),c,17)+label(a+42.5,236,num(k),ink,16)
   return header('Расход за два промежутка')+bar(105,x,violet)+bar(270,8-x,blue)+
    line(72,216,390,216,ink,1.5)+line(72,216-2.35*16,390,216-2.35*16,clay,1.6,true)+
    label(54,221-2.35*16,'16',clay,15)+footer('Всего · '+num(x*x+(8-x)**2),clay)
 })
}
{
 const unit=(id,name,min,max,step,value,title,prompt,draw)=>{
  figures['u2/'+id]={name,min,max,step,value,title,prompt,draw}
 }
 const cap=(text,c=clay)=>label(230,275,text,c,18)
 const note=(y,text,c=ink)=>label(361,y,text,c,17)
 const axes=(x,y,r=428,t=30)=>arrow(x-8,y,r,y,ink,1.5)+arrow(x,y+8,x,t,ink,1.5)
 const arc=(a,b,F)=>range(91,i=>F(a+(b-a)*i/90))
 const graph=(X,Y,f,a,b,c=blue,w=3)=>path(arc(a,b,x=>[X(x),Y(f(x))]),c,w)
 const trace=(t,max,F,D,h,caption,unit,slope)=>{
  const X=x=>54+344*x/max,Y=y=>224-162*y/h
  const f=F(t),d=D(t),lo=Math.max(0,t-max*.078),hi=Math.min(max,t+max*.078)
  return axes(54,224)+label(421,247,'t')+label(36,247,'0')+label(54,20,unit)+
   graph(X,Y,F,0,max)+line(X(t),224,X(t),Y(f),violet,1.5,true)+
   line(X(lo),Y(f+d*(lo-t)),X(hi),Y(f+d*(hi-t)),clay,3)+dot(X(t),Y(f))+
   label(230,32,caption+' = '+fmt(f,3),blue,18)+cap(slope+' = '+fmt(d,3))
 }
 unit(1,'Время t, с',0,2.2,.1,2,'Координата тележки и касательная к графику движения','Найдите момент, когда тележка меняет направление.',t=>
  trace(t,2.2,t=>t**3-2*t+4,t=>3*t*t-2,10.2,'x(t)','x','v(t)'))
 unit(2,'Верхний предел b',.2,1.2,.05,1,'Площади до и после подстановки u = x²','Двигайте правую границу и сравнивайте области до и после замены.',b=>{
  let s=''
  for(const [x,n,a,f,c,txt] of [[37,1.2,b,x=>x**3*Math.exp(x*x),blue,'x³ exp(x²)'],[258,1.44,b*b,u=>u*Math.exp(u)/2,violet,'u exp(u) / 2']]){
   const X=t=>x+152*t/n,Y=t=>216-18*n*t
   s+=label(x+76,30,txt,c)+path([[x,216],...arc(0,a,t=>[X(t),Y(f(t))]),[X(a),216]],'none',0,honey)
   s+=axes(x,216,x+172,45)+graph(X,Y,f,0,n,c)+line(X(a),216,X(a),Y(f(a)),clay,2)+dot(X(a),Y(f(a)))
   s+=label(x+76,238,(x===37?'b = ':'b² = ')+fmt(a,4),c)
  }
  return s+cap('Оба интеграла ≈ '+fmt(((b*b-1)*Math.exp(b*b)+1)/2,4))
 })
 unit(3,'Число шагов a',0,5,1,3,'Путь из u шагов по первой оси и двух по второй','Оставьте два шага b и измените число шагов a.',u=>{
  const P=(a,b)=>[76+34*(a+b),194-34*(a-b)]
  let s=axes(76,194,409,16)+label(405,215,'x')+label(57,25,'y')+label(53,215,'0')
  for(let j=0;j<=2;j++)s+=line(...P(0,j),...P(5,j),violet,1,true)
  for(let i=0;i<=5;i++)s+=line(...P(i,0),...P(i,2),violet,1,true)
  for(let i=0;i<u;i++)s+=arrow(...P(i,0),...P(i+1,0),blue,3)
  for(let i=0;i<2;i++)s+=arrow(...P(u,i),...P(u,i+1),clay,3)
  return s+dot(...P(u,2))+label(358,33,'a = (1, 1)',blue)+label(358,60,'b = (1, −1)',clay)+label(293,252,u+'a + 2b = ('+(u+2)+', '+fmt(u-2)+')',ink,18)
 })
 unit(4,'Номер N',2,18,1,5,'Точки хвоста последовательности в полосе от нуля до 1/N','Увеличьте N и проследите, как сжимается хвост у выколотой точки.',n=>{
  const X=i=>50+355/i
  let s=label(230,49,'pₙ = (1/n, 0)',blue,21)+rect(50,107,355/n,80,honey)+arrow(29,147,436,147,ink,1.8)
  for(let j=1;j<=32;j++)s+=dot(X(j),147,j<n?violet:blue,j<=8?4:2)
  return s+circle(50,147,6,clay,2.5,paper)+label(50,178,'0',clay)+label(405,178,'1')+
   line(X(n),100,X(n),147,clay,2)+dot(X(n),147)+label(X(n),92,'p'+n,clay)+cap('Диаметр хвоста = 1/'+n)
 })
 unit(5,'Ошибка по оси y, мм',-3,3,.25,3,'Евклидова длина вектора ошибки при постоянной максимальной норме','Передвиньте точку вдоль стороны квадрата. Где ошибка максимальна?',b=>{
  const y=142-30*b
  return rect(57,52,180,180,soft,violet)+circle(147,142,90,blue,2,paper)+axes(147,142,268,23)+
   line(147,142,237,142,violet,2,true)+line(237,142,237,y,violet,2,true)+arrow(147,142,237,y,clay,3)+dot(237,y)+
   note(80,'‖h‖∞ = 3',violet)+note(142,'‖h‖₂ ≈',blue)+note(171,fmt(Math.hypot(3,b),3)+' мм',clay)+cap('h = (3, '+fmt(b)+')',ink)
 })
 unit(6,'Время t',0,100,1,9,'Ограниченный сигнал, приближающийся к единице','Проследите, уменьшается ли зазор до единицы при росте времени.',t=>{
  const X=x=>55+3.5*x,Y=v=>225-151*v,f=x=>x/(1+x)
  return axes(55,225)+label(34,80,'1')+label(425,247,'t')+label(36,247,'0')+
   line(55,74,415,74,violet,2,true)+path(range(201,i=>[X(i*i/400),Y(f(i*i/400))]),blue,3)+
   line(X(t),225,X(t),Y(f(t)),clay,1.5,true)+line(X(t),Y(f(t)),X(t),74,clay,4)+dot(X(t),Y(f(t)))+
   label(230,37,'f(t) = t / (1 + t)',blue,18)+cap('1 − f(t) ≈ '+fmt(1-f(t),4))
 })
 unit(7,'Радиус r',0,2.5,.1,1,'Кольцо с включённой внутренней и исключённой внешней окружностью','Сравните результат при радиусах 1 и 2.',r=>{
  const x=145+49*r
  return circle(145,140,98,'none',0,honey)+path(arc(0,Math.PI*2,t=>[145+98*Math.cos(t),140+98*Math.sin(t)]),violet,2,'none',true)+
   circle(145,140,49,blue,3,paper)+arrow(145,140,281,140,ink,1.4)+dot(145,140,ink,3)+
   label(194,166,'1',blue)+label(243,166,'2',violet)+dot(x,140,clay,6)+note(83,'r = 1',blue)+note(108,'входит',blue)+
   note(174,'r = 2',violet)+note(199,'исключён',violet)+cap(r>=1&&r<2?'В зоне':'Вне зоны')
 })
 unit(8,'Координата посадки x',0,1,.05,1,'Расстояние от дрона до точки на диаметре круга','Сдвиньте посадку с границы внутрь круга и проследите за длиной пути.',x=>{
  const p=151+107*x
  return circle(151,140,107,blue,2.4,soft)+arrow(24,140,428,140,ink,1.3)+label(424,161,'x')+
   line(p,140,365,140,clay,4)+dot(151,140,ink,4)+dot(365,140,violet,6)+dot(p,140,clay,6)+
   label(151,169,'0')+label(258,169,'1')+label(365,169,'2')+label(365,114,'дрон',violet)+cap('Расстояние = '+fmt(2-x))
 })
 unit(9,'Наклон прямой m',-2,2,.1,1,'Подход к началу координат вдоль прямой с наклоном m','Сравните показания на оси, на диагонали и на прямой y = −2x.',m=>{
  const d=98/Math.sqrt(1+m*m),p=k=>[144+d*k,142-m*d*k]
  let s=axes(144,142,269,21)+line(26,142,144,142,ink,1.5)+line(144,142,144,254,ink,1.5)+label(262,164,'x')+label(122,29,'y')
  s+=line(...p(-1),...p(1),blue,3)+arrow(...p(-.6),...p(-.25),clay,3)+arrow(...p(.6),...p(.25),clay,3)+circle(144,142,6,clay,2,paper)
  return s+note(88,'y = mx',blue)+note(146,'m / (1 + m²)')+note(178,'≈ '+fmt(m/(1+m*m),3),clay)
 })
 unit(10,'Направление h, °',-180,180,5,-30,'Приращение линейного сигнала для малых сдвигов в разных направлениях','Поверните вектор длины 0,01 и сравните модуль ошибки с допуском.',a=>{
  const u=Math.cos(a*Math.PI/180),v=Math.sin(a*Math.PI/180),z=2*u-v
  return circle(145,142,87,blue,2,soft)+axes(145,142,265,24)+line(36,142,145,142,ink,1.5)+line(145,142,145,244,ink,1.5)+
   arrow(145,142,145+87*u,142-87*v,clay,3)+dot(145+87*u,142-87*v)+note(93,'|2a − b|',clay)+note(121,'≈ '+fmt(.01*Math.abs(z),5),clay)+
   note(173,'допуск',violet)+note(200,'0,03',violet)+cap('‖h‖₂ = 0,01',blue)
 })
 unit(11,'Положение на отрезке',0,1,.025,.375,'Пример непрерывной смены температуры вдоль отрезка пластины','На этом примере найдите нулевую температуру между холодным и тёплым краями.',x=>{
  const X=t=>50+352*t,Y=t=>175-23*(8*t-3)
  return rect(50,60,132,184,soft)+rect(182,60,220,184,honey)+line(43,175,420,175,ink,1.5)+label(32,180,'0')+
   line(50,Y(0),182,175,blue,3)+line(182,175,402,Y(1),clay,3)+label(67,226,'−3',blue)+label(398,45,'+5',clay)+
   line(X(x),175,X(x),Y(x),violet,1.7,true)+dot(X(x),Y(x),ink,6)+label(230,271,'T = '+fmt(8*x-3)+' °C',ink,19)
 })
 unit(12,'Прибавка к длине h, м',0,.6,.025,.1,'Две добавочные полоски ткани и остаток в углу','Меняйте длину, сохраняя прибавку к ширине 0,2 м. Следите за маленьким углом.',h=>{
  const d=81*h
  return rect(80,70,243,162,soft,violet)+rect(80,53.8,243,16.2,honey,violet)+rect(323,70,d,162,honey,violet)+
   rect(323,53.8,d,16.2,clay)+line(323+d/2,60,365,31,clay,1.3)+label(308,31,'h · 0,2',clay)+
   label(201,156,'3 × 2',violet,21)+label(230,266,'ΔS = '+fmt(2*h+.6+.2*h,3)+' м²    dS = '+fmt(2*h+.6,3)+' м²',ink,17)
 })
 unit(13,'Масштаб сдвига t',0,2,.1,1,'Сравнение двух линейных прогнозов с точными изменениями','Измените масштаб сдвига (0,1t, −0,2t). Сравните прогноз и точное приращение.',t=>{
  let s=label(230,32,'Δx = '+fmt(.1*t)+'    Δy = '+fmt(-.2*t),ink,18)
  for(const [y,txt,v,w] of [[100,'x² + y',.2*t,.2*t+.01*t*t],[185,'xy',-.1*t,-.1*t-.02*t*t]]){
   s+=line(227,y-35,227,y+35,ink,1.4)+label(60,y+6,txt,violet)
   for(const [u,Y,c] of [[v,y-14,blue],[w,y+14,clay]]){
    const x=227+292*u
    s+=line(227,Y,x,Y,c,8)+label(x+(u<0?-12:12),Y+5,fmt(u,4),c,15,u<0?'end':'start')
   }
  }
  return s+label(125,258,'дифференциал',blue)+label(325,258,'точно',clay)
 })
 unit(14,'Время t',0,3,.1,1,'Температура вдоль пути и скорость её изменения','Проследите, когда касательная становится горизонтальной и нагрев сменяется охлаждением.',t=>
  trace(t,3,t=>t*t*(3-t),t=>6*t-3*t*t,4,'T(t)','T','dT/dt'))
 unit(15,'Значение x',0,3,.1,1,'Две точки с общими показаниями и диагональ их совпадения','Приближайте x к 2. Когда две пары сливаются?',x=>{
  const X=x=>53+62*x,Y=y=>227-62*y
  return axes(53,227,266,17)+label(37,242,'0')+label(258,247,'x')+label(33,26,'y')+label(X(2),250,'2')+label(34,Y(2)+5,'2')+
   line(X(0),Y(0),X(3.15),Y(3.15),violet,1.7,true)+line(X(x),Y(2),X(2),Y(x),clay,1.5,true)+
   dot(X(x),Y(2),blue,7)+dot(X(2),Y(x),clay,5)+note(59,'(x, 2)',blue)+note(86,'(2, x)',clay)+
   note(135,'x + 2 = '+fmt(x+2))+note(163,'2x = '+fmt(2*x))+note(222,'det = '+fmt(x-2),violet)
 })
 unit(16,'Расстояние x, м',.5,4.8,.1,3,'Стержень длины пять и скорости его концов','Отодвигайте нижний конец со скоростью 2 м/с и следите за скоростью верхнего.',x=>{
  const y=Math.sqrt(25-x*x),X=54+39*x,Y=235-39*y
  return path([[54,235],[54,Y],[X,235],[54,235]],violet,2,soft)+line(54,22,54,243,ink,2)+line(38,235,285,235,ink,2)+
   line(54,Y,X,235,blue,4)+arrow(54,Y,54,Y+24*x/y,clay,3)+arrow(X,235,X+24,235,clay,3)+
   dot(54,Y)+dot(X,235)+label(154,268,'x = '+fmt(x)+' м',blue)+note(75,'y ≈ '+fmt(y)+' м',violet)+
   note(135,'dx/dt = 2',clay)+note(184,'dy/dt ≈',clay)+note(213,fmt(-2*x/y)+' м/с',clay)
 })
 unit(17,'Показание w',16,26,1,20,'Проверка согласованности трёх показаний по формуле w = uv','Измените показание третьего канала до исчезновения расхождения.',w=>{
  const X=t=>60+(t-16)*34
  let s=label(230,38,'u = 7     v = 3',violet,20)
  for(const [v,y,c,txt] of [[21,104,blue,'uv'],[w,191,clay,'w']]){
   s+=label(39,y+7,txt,c)+line(X(16),y,X(26),y,ink,1.3)
   for(let i=16;i<=26;i++)s+=line(X(i),y-5,X(i),y+5,ink,1.3)
   s+=dot(X(v),y,c,7)+label(X(v),y-17,v,c,18)
  }
  return s+line(X(21),115,X(21),217,blue,1.5,true)+cap('w − uv = '+fmt(w-21))
 })
 unit(18,'Координата x',-3,3,.25,2,'Частная производная по x как линейная функция y при закреплённом x','Сравните наклоны при разных x. Насколько меняется чувствительность при росте y на единицу?',x=>{
  const X=y=>63+168*y,Y=v=>145-8*v
  return axes(63,145,431,26)+line(63,145,63,249,ink,1.5)+label(426,167,'y')+
   graph(X,Y,y=>2*x*y,0,2)+line(X(1),Y(2*x),X(2),Y(2*x),violet,2,true)+line(X(2),Y(2*x),X(2),Y(4*x),clay,3)+
   dot(X(1),Y(2*x),blue)+dot(X(2),Y(4*x))+label(230,34,'∂f/∂x = 2xy',blue,19)+cap('Наклон = '+fmt(2*x))
 })
 unit(19,'Координата станции x',0,4,.1,2,'Сумма квадратов расстояний от станции до двух домов','Двигайте станцию вдоль прямой y = 1. Найдите наименьшую сумму.',x=>{
  const X=t=>69+80*t,p=X(x)
  return line(X(0),222,X(4),62,violet,1.5,true)+line(X(0),142,X(4),142,ink,1.6,true)+
   line(X(0),222,p,142,blue,3)+line(X(4),62,p,142,blue,3)+dot(X(0),222,blue,6)+dot(X(4),62,blue,6)+dot(p,142,clay,7)+
   label(X(0),250,'(0, 0)')+label(X(4),41,'(4, 2)')+label(118,52,'y = 1',violet)+cap('F = '+fmt(10+2*(x-2)**2))
 })
 unit(20,'Новый замер, с',25,59,1,42,'Четыре промежутка между замерами и самый длинный из них','Передвиньте новый замер в пределах последнего интервала. Минимизируйте самый большой пропуск.',t=>{
  const X=x=>47+6.1*x,T=[0,6,24,t,60],d=[6,18,t-24,60-t],m=Math.max(...d)
  let s=label(230,37,'Интервалы между замерами, с',ink,17)
  d.forEach((v,i)=>{
   const x=X(T[i]),h=v*3.4
   s+=rect(x,197-h,X(T[i+1])-x,h,v===m?honey:soft,violet)+dot(x,197,i===3?clay:violet,4)
   if(v>=5)s+=label(x+v*3.05,187-h,v,v===m?clay:blue,16)
   if(i!==3)s+=label(x,223,T[i],ink,16)
  })
  return s+dot(X(60),197,violet,4)+label(X(60),223,60,ink,16)+line(X(t),52,X(t),198,clay,2,true)+cap('Диаметр = '+m+' с')
 })
 unit(21,'Число частей n',1,120,1,10,'Нижние и верхние прямоугольники для графика y = x','Сужайте жёлтую полосу между суммами Дарбу. Когда её площадь станет не больше 0,01?',n=>{
  const d=190/n
  let s=''
  for(let i=0;i<n;i++){
   const x=51+i*d,y=226-i*d
   s+=rect(x,y,d,i*d,soft,n>35?'none':violet)+rect(x,y-d,d,d,honey,n>35?'none':clay)
  }
  return s+axes(51,226,264,18)+line(51,226,241,36,blue,2.5)+label(37,247,'0')+label(241,249,'1')+label(111,51,'y = x',blue)+
   note(65,'Нижняя',violet)+note(92,'≈ '+fmt(.5-.5/n,4),violet)+note(151,'Верхняя',clay)+note(178,'≈ '+fmt(.5+.5/n,4),clay)+
   cap('Разность ≈ '+fmt(1/n,5))
 })
 unit(22,'Доля интервала',0,1,.05,0,'Интегральная сумма для двух промежутков разной длины','Сдвигайте точки отсчёта слева направо. Сравните объёмы при долях 0, 0,5 и 1.',a=>{
  const X=t=>56+112*t,Y=t=>224-25*(2*t+1)
  let s=''
  for(const [t,d] of [[0,1],[1,2]]){
   const x=t+a*d
   s+=rect(X(t),Y(x),112*d,224-Y(x),honey,violet)+line(X(x),224,X(x),Y(x),clay,1.6,true)
  }
  return s+axes(56,224)+graph(X,y=>y,Y,0,3)+dot(X(a),Y(a))+dot(X(1+2*a),Y(1+2*a))+
   label(156,50,'q(t) = 2t + 1',blue)+label(56,246,'0')+label(168,246,'1')+label(392,246,'3')+label(425,245,'t')+
   cap('Объём по сумме = '+fmt(7+10*a)+' л')
 })
 unit(23,'Полуширина δ',.01,.45,.01,.1,'Верхний прямоугольник на участке вокруг одиночного выброса','Сужайте интервал вокруг сбоя и наблюдайте за верхней суммой.',d=>{
  const a=230-340*d,b=230+340*d
  return rect(a,69,b-a,153,honey,clay)+axes(60,222)+line(60,222,400,222,blue,3)+circle(230,222,5,blue,2,paper)+
   dot(230,69,clay,6)+label(36,75,'10')+label(230,43,'2δ = '+fmt(2*d),clay)+
   label(60,245,'0')+label(230,245,'1/2')+label(400,245,'1')+cap('Верхняя сумма = '+fmt(20*d))
 })
 unit(24,'Первый промежуток, ч',1,5,.25,2,'Две средние температуры и взвешенное среднее за смену','Перенесите границу между двумя промежутками, сохраняя полную длительность смены.',t=>{
  const X=t=>62+57*t,Y=v=>226-v*7.5,m=24-t
  return rect(62,Y(18),57*t,135,soft,violet)+rect(X(t),Y(24),57*(6-t),180,honey,violet)+
   axes(62,226)+line(62,Y(m),404,Y(m),clay,3,true)+label(62+28.5*t,157,'18°',blue,19)+label(X(t)+28.5*(6-t),157,'24°',violet,19)+
   label(62,248,'0')+label(X(t),248,fmt(t),clay)+label(404,248,'6')+cap('Среднее = '+fmt(m)+' °C')
 })
 unit(25,'Угол сечения, °',0,90,5,25,'Сечение поверхности после замены координат в окрестности седла','Поворачивайте сечение в координатах u, v. Сравните подъём и спуск возле нуля.',a=>{
  const angle=a*Math.PI/180,point=(u,v)=>[230+95*(u-v),137+39*(u+v)-67*(u*u-v*v)]
  let s=''
  for(let j=-9;j<=9;j++){
   const t=j/9,c=j===0?violet:blue,w=j===0?2:1
   s+=path(arc(-1,1,u=>point(u,t)),c,w)+path(arc(-1,1,v=>point(t,v)),c,w)
  }
  const slice=arc(-1,1,t=>point(t*Math.cos(angle),t*Math.sin(angle)))
  return s+path(slice,paper,7)+path(slice,clay,3.6)+dot(...point(0,0),ink)+
   label(230,27,'z = u² − v²',violet,18)+cap(a===45?'Вдоль сечения z = 0':a<45?'В сечении минимум':'В сечении максимум')
 })
}
{
 const {PI:pi,exp,sin,cos,sqrt,max,min,abs,log}=Math
 const sum=(n,f)=>range(n,i=>f(i+1)).reduce((a,b)=>a+b,0)
 const register=(id,name,min,max,step,value,title,prompt,draw)=>{figures['u3/'+id]={name,min,max,step,value,title,prompt,draw}}
 const top=(text)=>label(230,29,text,violet,18)
 const bottom=(text)=>label(230,269,text,clay,18)
 function chart(l,r,b,t,title){
  const X=x=>50+354*(x-l)/(r-l),Y=y=>222-163*(y-b)/(t-b)
  const pts=(f,a=l,z=r,n=144)=>range(n+1,i=>{const x=a+(z-a)*i/n;return [X(x),Y(f(x))]})
  const curve=(f,c=violet,w=2.8,a=l,z=r)=>path(pts(f,a,z),c,w)
  const shade=(f,a=l,z=r,c=honey)=>path([[X(a),Y(0)],...pts(f,a,z),[X(z),Y(0)]],'none',0,c)
  const pin=(x,y,c=clay)=>line(X(x),Y(0),X(x),Y(y),c,1.6,true)+dot(X(x),Y(y),c)
  const tick=(x,v=fmt(x))=>line(X(x),222,X(x),227,ink,1.3)+label(X(x),244,v,ink,15)
  const axes=top(title)+arrow(42,Y(0),421,Y(0),ink,1.3)+arrow(X(max(0,l)),226,X(max(0,l)),46,ink,1.3)+tick(l)+tick(r)
  return {X,Y,curve,shade,pin,tick,axes}
 }
 function bars(n,f,limit,title,caption,target){
  const d=347/n,Y=v=>220-158*v/limit
  let s=top(title)+line(47,220,410,220,ink,1.3)
  for(let j=1;j<=n;j++){
   const x=55+(j-1)*d
   s+=rect(x,Y(f(j)),d*.83,220-Y(f(j)),j===n?honey:soft,j===n?clay:violet)
   if(n<=10||j===n||j===1)s+=label(x+.42*d,241,j,ink,14)
  }
  if(target)s+=line(42,Y(target),409,Y(target),blue,1.6,true)
  return s+bottom(caption)
 }
 register(1,'Число шагов',1,10,1,7,'Частичные суммы длин шагов','Проследите, на каком шаге остаток станет меньше сантиметра.',n=>
  bars(n,k=>1-2**(-k),1,'Пройденный путь · цель 1 м','Осталось '+fmt(100*2**(-n),3)+' см',1))
 register(2,'Число порций',1,18,1,6,'Сумма порций и верхняя оценка','Сравните объём порций с верхней оценкой при росте их числа.',n=>{
  const a=sum(n,k=>1/(k*k+k+1)),b=1-1/(n+1)
  return top('Общий запас · 1 л')+[[a,'Отмерено',violet],[b,'Оценка сверху',blue]].map(([v,l,c],j)=>{
   const y=95+102*j
   return label(53,y-12,l,c,16,'start')+rect(53,y,350,33,paper,ink)+rect(53,y,350*v,33,c)+label(399,y-12,fmt(v,3)+' л',c,16,'end')
  }).join('')+bottom('Запас ≈ '+fmt(1-a,3)+' л')
 })
 register(3,'Число множителей',1,24,1,6,'Сумма обратных квадратов и её предел','Добавляйте множители и следите за приближением суммы к синей линии.',n=>
  bars(n,j=>sum(j,k=>1/(k*k)),1.7,'1 + 1/4 + … + 1/n²','Сумма ≈ '+fmt(sum(n,k=>1/(k*k)),4)+'    π²/6 ≈ 1,6449',pi*pi/6))
 register(4,'Число членов',2,30,1,19,'Колебания частичных сумм около ln 2','Сравните значения для соседних чётного и нечётного номеров.',n=>{
  const {axes,X,Y}=chart(1,30,0,1.05,'Частичные суммы и ln 2')
  const pts=range(n,i=>[X(i+1),Y(sum(i+1,k=>(-1)**(k+1)/k))])
  return axes+line(50,Y(log(2)),407,Y(log(2)),blue,2,true)+path(pts,violet,2.3)+dot(...pts[n-1])+bottom('Оценка ошибки ≤ 1/'+(n+1))
 })
 register(5,'Степень n',0,7,1,4,'Пары степеней при умножении рядов','Меняйте степень и считайте пути от первого множителя ко второму.',n=>{
  const x=i=>55+i*50
  return top('Показатели в двух множителях')+range(8,i=>{
   let c=i<=n?blue:violet
   return (i<=n?arrow(x(i),90,x(n-i),193,clay,1.7):'')+[67,216].map(y=>circle(x(i),y,17,c,1.5,i<=n?honey:paper)+label(x(i),y+5,i,c,16)).join('')
  }).join('')+bottom('i + j = '+n+'     Пар  '+(n+1))
 })
 register(6,'Граница R',5,100,5,50,'Оставшаяся площадь за границей R','Передвиньте границу. Найдите точку, где площадь хвоста равна 0,02.',R=>{
  const {axes,X,Y,curve,pin}=chart(5,100,0,.21,'Площадь хвоста как функция R')
  return axes+curve(x=>1/x)+line(48,Y(.02),410,Y(.02),blue,1.8,true)+pin(R,1/R)+bottom('Площадь = 1/'+R+' ≈ '+fmt(1/R,4))
 })
 register(7,'Показатель у (1 − x)',1,5,1,2,'Площадь под графиком x(1 − x)ᵏ','Увеличьте показатель и проследите, как меняется площадь.',k=>{
  const {axes,curve,shade}=chart(0,1,0,.27,'y = x(1 − x)ᵏ')
  const f=x=>x*(1-x)**k
  return shade(f)+axes+curve(f)+bottom('B(2, '+(k+1)+') = 1/'+((k+1)*(k+2)))
 })
 register(8,'Множитель a',1,6,.25,1,'Гауссов колокол при изменении масштаба','Сравните ширину колокола при a = 1 и a = 4.',a=>{
  const {axes,curve,shade}=chart(-3,3,0,1.05,'y = exp(−ax²)')
  const f=x=>exp(-a*x*x)
  return shade(f)+axes+curve(f)+bottom('Вся площадь ≈ '+fmt(sqrt(pi/a),3))
 })
 register(9,'Параметр n',4,64,1,9,'Центральная полоса и дальние края гауссова пика','Сравните жёлтую полосу с краями за отметками ±0,5.',n=>{
  const {axes,curve,shade,tick}=chart(-1,1,0,1.05,'y = exp(−nx²)')
  const f=x=>exp(-n*x*x)
  return shade(f,-1,-.5,soft)+shade(f,.5,1,soft)+shade(f,-1/sqrt(n),1/sqrt(n))+axes+curve(f)+tick(-.5)+tick(.5)+bottom('Ширина полосы ≈ '+fmt(2/sqrt(n),3))
 })
 register(10,'Степень n',1,30,1,8,'Подвижная точка с ошибкой 1/2','Увеличивайте n и проследите за точкой, где ошибка равна половине.',n=>{
  const {axes,curve,X,Y,pin}=chart(0,1,0,1.05,'y = xⁿ')
  const x=.5**(1/n)
  return axes+line(X(0),Y(.5),X(1),Y(.5),blue,1.5,true)+curve(t=>t**n)+pin(x,.5)+dot(X(1),Y(1),blue)+bottom('xₙ ≈ '+fmt(x,4)+'     xₙⁿ = 0,5')
 })
 register(11,'Наклон a',0,1,.01,.42,'Приближение наклона конечным набором','Выберите наклон между линиями сетки и сравните его с ближайшим.',a=>{
  const {axes,curve}=chart(0,1,0,1,'Сетка из десяти наклонов')
  const b=.05+min(9,Math.floor(10*a))*.1
  return axes+range(10,i=>curve(x=>(.05+.1*i)*x,soft,2)).join('')+curve(x=>x*b,blue,3)+curve(x=>a*x,clay,2.5)+bottom('Ближайший  '+fmt(b)+'    Ошибка  '+fmt(abs(a-b)))
 })
 register(12,'Расстояние δ',.02,.5,.02,.2,'Предельное расхождение функций с ограниченной производной','Меняйте шаг по x и проверьте границу изменения высоты.',d=>{
  const {axes,curve,pin,X,Y}=chart(0,1,-3,3,'−3x ≤ f(x) ≤ 3x')
  return rect(50,Y(3*d),X(d)-50,Y(-3*d)-Y(3*d),honey)+axes+curve(x=>3*x,blue,1.8)+curve(x=>-3*x,blue,1.8)+curve(x=>sin(3*x))+pin(d,3*d)+pin(d,-3*d)+bottom('На [0, δ]    |f(x)| ≤ '+fmt(3*d))
 })
 register(13,'Номер n',1,25,1,4,'Сжимающийся треугольник','Сравните ошибку в отмеченной точке и площадь всего треугольника.',n=>{
  const {axes,pin,X,Y}=chart(0,1,0,1.05,'y = max(1 − nx, 0)')
  return path([[50,Y(0)],[50,Y(1)],[X(1/n),Y(0)]],violet,2.6,honey)+axes+pin(.5/n,.5)+bottom('S = 1/'+(2*n)+'    Ошибка в точке  0,5')
 })
 register(14,'Номер n',1,125,1,100,'Максимальная ошибка x/(1 + nx)','Найдите первый номер, когда отмеченная точка ниже синей линии.',n=>{
  const {axes,X,Y,curve,pin}=chart(0,1,0,max(.012,1.1/(n+1)),'y = x/(1 + nx) · порог 0,01')
  return axes+line(50,Y(.01),405,Y(.01),blue,2,true)+curve(x=>x/(1+n*x))+pin(1,1/(1+n))+bottom('Максимум = 1/'+(n+1)+' ≈ '+fmt(1/(n+1),5))
 })
 register(15,'Аргумент x',-.6,.6,.05,.5,'Первые 16 членов степенного ряда','Сравните знаки и размеры членов на обоих концах интервала и за ними.',x=>{
  const f=k=>(2*x)**k/k,m=max(1,...range(16,i=>abs(f(i+1))))
  const {axes,Y,X}=chart(1,16,-m,m,'Члены ряда  (2x)ⁿ/n')
  return axes+range(16,i=>line(X(i+1),Y(0),X(i+1),Y(f(i+1)),f(i+1)<0?clay:violet,6)).join('')+bottom('|2x| = '+fmt(abs(2*x))+'    a₁₆ ≈ '+fmt(f(16),4))
 })
 register(16,'Число членов',1,12,1,4,'Приближение логарифма многочленами','Добавьте члены ряда. Где отклонение от синего графика заметнее?',n=>{
  const {axes,curve,pin}=chart(0,.95,0,3,'−ln(1 − x) и первые n членов')
  const f=x=>sum(n,k=>x**k/k)
  return axes+curve(x=>-log(1-x),blue,2.3)+curve(f,clay,2.6)+pin(.95,f(.95))+bottom('При x = 0,95   ошибка ≈ '+fmt(-log(.05)-f(.95),3))
 })
 register(17,'Число сумм',2,25,1,9,'Чередование частичных сумм и их средних','Сравните разброс фиолетовых сумм и красных средних.',n=>{
  const {axes,Y,X}=chart(1,25,0,1,'Частичные суммы и средние Чезаро')
  const f=k=>Math.ceil(k/2)/k
  return axes+line(50,Y(.5),405,Y(.5),blue,1.5,true)+range(n,i=>dot(X(i+1),Y(1-i%2),violet,4)).join('')+path(range(n,i=>[X(i+1),Y(f(i+1))]),clay,2.2)+dot(X(n),Y(f(n)))+bottom('Среднее ≈ '+fmt(f(n),4))
 })
 function ladder(n){let a=1,b=1;for(let i=2;i<=n;i++)[a,b]=[b,a+b];return b}
 register(18,'Номер ступени',2,9,1,5,'Пути на лестнице с шагами длины один и два','Проследите, как складываются количества путей с двух предыдущих ступеней.',n=>{
  const x=k=>44+40*k,y=k=>214-15*k
  let s=top('Число путей до каждой ступени')
  for(let i=0;i<=n;i++)s+=rect(x(i)-17,y(i),36,227-y(i),i===n?honey:soft,violet)+label(x(i),y(i)-8,ladder(i),i===n?clay:violet,17)+label(x(i),245,i,ink,14)
  return s+bottom(ladder(n-2)+' + '+ladder(n-1)+' = '+ladder(n))
 })
 register(19,'Длина серии k',2,5,1,3,'Гонка k орлов против решки с k−1 орлами','Измените длину серии. Сравните доли побед двух комбинаций.',k=>{
  const heads='О'.repeat(k),other='Р'+'О'.repeat(k-1),m=2**k
  let s=top('Равновероятные начала игры')
  const w=340/min(m,8)
  for(let i=0;i<m;i++)s+=rect(61+(i%8)*w,66+35*Math.floor(i/8),w-4,28,i===0?honey:soft,i===0?clay:violet)
  return s+label(230,237,heads+'   1/'+m,clay,18)+label(230,266,other+'   '+(m-1)+'/'+m,violet,18)
 })
 register(20,'Диагональ k',0,7,1,3,'Равные слагаемые на одной диагонали','Сдвиньте диагональ и проследите за числом клеток и их суммой.',k=>{
  let s=top('m + n = '+k+'    Значение клетки  1/'+2**k)
  for(let i=0;i<8;i++){
   s+=label(154+25*i,54,i,ink,13)+label(130,74+21*i,i,ink,13)
   for(let j=0;j<8;j++)s+=rect(143+25*i,60+21*j,22,18,i+j===k?honey:soft,i+j===k?clay:'none')
  }
  return s+bottom('Сумма диагонали  '+(k+1)+'/'+2**k)
 })
 register(21,'Частота t',0,7,.25,2,'Общий контроль хвостов для разных частот','Меняйте частоту и проверьте, выходит ли график за синие границы.',t=>{
  const {axes,curve}=chart(1,8,-1,1,'cos(tx)/x² и границы ±1/x²')
  return axes+curve(x=>1/(x*x),blue,1.6)+curve(x=>-1/(x*x),blue,1.6)+curve(x=>cos(t*x)/(x*x),clay,2.3)+bottom('При R = 100    |хвост| ≤ 0,01')
 })
 register(22,'Параметр t',-1,1,.05,0,'Площадь под экспонентой и линейное приближение','Сравните площадь с линейным приближением 1 + t/2 вблизи нуля.',t=>{
  const {axes,curve,shade}=chart(0,1,0,2.8,'y = exp(tx)')
  const f=x=>exp(t*x)
  return shade(f)+axes+curve(()=>1,blue,1.4)+curve(f)+bottom('S ≈ '+fmt(t?Math.expm1(t)/t:1,4)+'    1 + t/2 = '+fmt(1+t/2,3))
 })
 register(23,'Параметр t',.05,1,.05,.2,'Доля площади экспоненциального хвоста за R = 5','Уменьшайте t. Какую долю площади ещё видно левее границы?',t=>{
  const {axes,curve,shade,tick,X,Y}=chart(0,15,0,1,'y = t·exp(−tx)    R = 5')
  const f=x=>t*exp(-t*x)
  return shade(f,0,5)+shade(f,5,15,soft)+axes+tick(5)+line(X(5),Y(0),X(5),Y(1),blue,1.8,true)+curve(f)+bottom('Площадь правее 5 ≈ '+fmt(exp(-5*t),4))
 })
 register(24,'Верхний предел x',0,36,1,4,'Рост половинного интеграла единицы','Увеличьте отрезок в девять раз. Как изменится значение интеграла?',x=>{
  const {axes,curve,pin}=chart(0,36,0,7,'Половинный интеграл константы 1')
  const f=x=>2*sqrt(x/pi)
  return axes+curve(f)+pin(x,f(x))+bottom('2√(x/π) ≈ '+fmt(f(x),3))
 })
 register(25,'Сдвиг x',-.5,2.5,.05,1.4,'Пересечение двух отрезков единичной длины','Совместите отрезки, затем сдвиньте один до исчезновения перекрытия.',x=>{
  const X=v=>230+(v-.5)*89,a=max(0,x-1),b=min(1,x)
  return top('Перекрытие двух импульсов')+rect(X(0),77,89,30,soft,blue)+label(X(.5),66,'[0, 1]',blue)+rect(X(x-1),147,89,30,soft,violet)+label(X(x-.5),202,'[x−1, x]',violet)+
   (b>a?rect(X(a),108,X(b)-X(a),38,honey,clay):'')+line(X(-1.5),226,X(2.5),226,ink,1.4)+range(4,i=>label(X(i-1),244,i-1,ink,15)).join('')+bottom('Длина = '+fmt(max(0,b-a)))
 })
 register(26,'Сдвиг x в долях π',0,2,.05,.25,'Произведение двух гармоник и среднее за период','Сдвигайте вторую волну. При каком сдвиге среднее равно нулю?',a=>{
  const {axes,curve,Y}=chart(0,2,-1,1,'cos t · cos(x − t)   по t/π')
  const m=cos(pi*a)/2
  return axes+curve(v=>cos(v*pi)*cos((a-v)*pi))+line(50,Y(m),406,Y(m),clay,2,true)+bottom('Среднее ≈ '+fmt(m,3))
 })
 register(27,'Коэффициент b',-5,5,.25,4,'Сложение ортогональных гармоник','Смените знак b и сравните средние квадраты сигналов.',b=>{
  const {axes,curve}=chart(0,2,-6,6,'3cos x + b·sin x    по x/π')
  return axes+curve(x=>3*cos(pi*x),blue,1.5)+curve(x=>b*sin(pi*x),clay,1.5)+curve(x=>3*cos(pi*x)+b*sin(pi*x),violet,3)+bottom('Средний квадрат  '+fmt((9+b*b)/2,4))
 })
 register(28,'Число гармоник',1,15,1,5,'Частичные суммы ряда для скачка между уровнями 2 и 8','Добавляйте нечётные гармоники. Следите за значением в точке скачка.',n=>{
  const {axes,X,Y,curve}=chart(-2.5,2.5,0,10,'Скачок с 2 до 8 и ряд Фурье')
  const f=x=>5+12/pi*sum(n,k=>sin((2*k-1)*x)/(2*k-1))
  return axes+line(50,Y(2),X(0),Y(2),blue,1.8,true)+line(X(0),Y(8),404,Y(8),blue,1.8,true)+curve(f)+dot(X(0),Y(5))+bottom('В нуле  S = '+fmt(f(0)))
 })
 register(29,'Время t',0,1,.02,.12,'Затухание двух гармоник температуры','Сравните синюю первую и красную третью гармоники с их суммой.',t=>{
  const {axes,curve}=chart(0,1,-1.1,1.6,'Температура вдоль стержня · x/π')
  const a=exp(-t),b=exp(-9*t),u=x=>a*sin(pi*x),v=x=>b*sin(3*pi*x)
  return axes+curve(u,blue,1.6)+curve(v,clay,1.6)+curve(x=>u(x)+v(x))+bottom('A₁ ≈ '+fmt(a,3)+'    A₃ ≈ '+fmt(b,4))
 })
 register(30,'Полуширина a',.5,3,.25,1,'Спектр прямоугольного импульса и первый положительный нуль','Расширьте импульс. Куда сдвинется первый положительный нуль спектра?',a=>{
  const {axes,curve,X,Y}=chart(0,10,-.65,2.5,'Спектр импульса на [−a, a]')
  const f=x=>sqrt(2/pi)*(x?sin(a*x)/x:a)
  return axes+curve(f)+dot(X(pi/a),Y(0))+bottom('Первый нуль  π/a ≈ '+fmt(pi/a,3))
 })
}
{
const pi=Math.PI, D=(i,name,min,max,step,value,title,prompt,draw)=>{add('u4',i,name,min,max,step,value,title,draw);figures['u4/'+i].prompt=prompt}
const loop=(n,fn)=>range(n,fn).join(''),txt=(v,y=266)=>label(230,y,v,ink,18)
const plot=(fn,a,b,c=blue,w=3,fill='none')=>path(range(81,i=>fn(a+(b-a)*i/80)),c,w,fill)
const ring=(r,a=0,b=2*pi,x=211,y=133)=>range(65,i=>[x+r*Math.cos(a+(b-a)*i/64),y-r*Math.sin(a+(b-a)*i/64)])
const box=(x,y,w,h,bg=soft,c=violet)=>rect(x,y,w,h,bg,c)
const guide=(x,y,X,Y)=>line(x,y,X,Y,clay,2,true)
const axes=()=>arrow(55,221,405,221,ink,1.6)+arrow(66,233,66,26,ink,1.6)
D(1,'Делений ребра',1,8,1,4,'Разбиение куба на равные ячейки','Удвойте число делений. Как изменится диагональ одной ячейки?',n=>{
 const P=(x,y,z)=>[111+153*x+78*y,229-43*y-153*z]
 return loop(3,j=>{let q=(s,t)=>j===0?P(s,0,t):j===1?P(s,t,1):P(1,s,t)
 return path([q(0,0),q(0,1),q(1,1),q(1,0)],blue,1,[paper,soft,honey][j])+loop(n+1,k=>line(...q(k/n,0),...q(k/n,1),violet,1.2)+line(...q(0,k/n),...q(1,k/n),violet,1.2))})+arrow(...P(0,0,0),...P(1/n,1/n,1/n),clay,3)+txt(n+'³ = '+n**3+'    d ≈ '+fmt(Math.sqrt(3)/n,3))
})
D(2,'Частота n',1,20,1,5,'Коридор ошибки для синусоидальной добавки','Следите за полосой, из которой не выходит ошибка при любом x.',n=>box(52,132-91/n,356,182/n,honey)+arrow(40,132,424,132,ink,1.3)+plot(x=>[52+356*x,132-91*Math.sin(n*x)/n],0,1)+label(225,30,'sin(nx) / n',violet)+txt('Максимальный допуск   1/'+n))
D(3,'Положение x',0,2,.1,1,'Полосы равной ширины при плотности x + 2y','Сравните массу на единицу ширины слева и справа.',x=>loop(32,i=>loop(16,j=>rect(62+10.5*i,215-10.5*(j+1),10.6,10.6,'hsl(43 92% '+(97-(i+2*j)*.71)+'%)')))+line(62+168*x,47,62+168*x,215,blue,5)+label(42,57,'1')+label(62,237,'0')+label(398,237,'2')+txt('x + 1 = '+fmt(x+1)))
figures['u4/4']={...figures['4/1'],prompt:'Передвиньте сечение от вершины до края. Сравните длину и плотность.'}
D(5,'Положение x',-2,2,.05,0,'Сечение кольца вертикальной прямой','Передвиньте прямую через внутреннюю окружность. Сколько отрезков осталось?',x=>{
 let a=Math.sqrt(4-x*x)*52,b=Math.sqrt(Math.max(0,1-x*x))*52,X=230+x*52
 return circle(230,129,104,violet,2,honey)+circle(230,129,52,violet,2,paper)+guide(X,16,X,242)+loop(2,i=>line(X,129+(i?1:-1)*a,X,129+(i?1:-1)*b,blue,5))+txt('Длина ≈ '+fmt((a-b)/26))
})
D(6,'Внутренний радиус',0,3,.25,1,'Сектор толщины 1 и угла 1 радиан','Сдвиньте один и тот же шаг по радиусу. Как меняется площадь?',r=>{
 const arc=k=>ring(54*k,-.5,.5,97,132)
 return loop(5,i=>path(arc(i),violet,1))+path([...arc(r),...arc(r+1).reverse(),arc(r)[0]],blue,2,honey)+loop(2,i=>line(97,132,...arc(4)[64*i]))+dot(97,132)+txt('Площадь = '+fmt(r+.5))
})
D(7,'Поворот, °',0,360,15,90,'Поворот диска вокруг центра','Поверните диск и сравните положения точки и её образа с центром.',v=>{
 const P=a=>[224+86*Math.cos(a),133-86*Math.sin(a)],a=v*pi/180
 return circle(224,133,104,violet,2,soft)+line(224,133,...P(0),violet)+path(ring(86,0,a,224,133),clay,2)+arrow(224,133,...P(a),blue,3)+dot(...P(0))+dot(...P(a),blue)+dot(224,133,ink)+txt('F(0, 0) = (0, 0)')
})
D(8,'Расстояние до центра',0,1,.05,.4,'Проекция точек, сходящихся к центру с двух сторон','Подведите обе точки к центру. Что происходит с их проекциями?',v=>circle(230,131,101,violet,2,soft)+loop(2,i=>{const c=i?blue:clay,p=k=>[230+(i?0:101*k),131-(i?101*k:0)];return guide(230,131,...p(1))+(v?arrow(...p(v),...p(1),c,2.5)+circle(...p(1),6,c):'')+dot(...p(v),c,5)})+txt(v?'Две разные точки на краю':'В центре проекция не определена'))
D(9,'Радиус R',1,10,.2,3,'Масса последовательных кольцевых слоёв','Расширьте кольцо. К какому числу приближается масса?',r=>circle(222,133,10*r,blue,2,honey)+loop(Math.ceil(r-1),i=>circle(222,133,(i+1)*10,violet,1))+circle(222,133,10,clay,2,paper)+line(222,133,222+10*r,133,blue,2)+txt('m ≈ '+fmt(2*pi*(1-1/r))+'     2π ≈ 6,28'))
D(10,'Начало B',0,4,.25,2,'Два отрезка и их пересечение','Двигайте начало второго отрезка. Проследите, какая часть посчитана дважды.',x=>box(64,64,246,50,honey)+box(64+x*82,142,82*(4-x),50,soft)+box(64+x*82,64,82*Math.max(0,3-x),128,'#214eeb29',blue)+label(42,95,'A')+label(42,174,'B')+loop(5,i=>label(64+82*i,222,i))+txt('Длина объединения   '+fmt(7-x-Math.max(0,3-x))))
D(11,'Число интервалов',1,9,1,4,'Убывающие покрытия первых рациональных точек при ε = 1','Добавляйте интервалы. Сравните сумму длин с половиной единицы.',n=>line(46,212,414,212)+loop(n,i=>{let X=46+368*[.5,1/3,2/3,.25,.75,.2,.4,.6,.8][i],w=368/2**(i+2),Y=33+19*i;return line(X-w/2,Y,X+w/2,Y,blue,6)+dot(X,212)+line(X,Y,X,212,violet,.8,true)})+txt('Сумма длин   '+fmt((1-2**-n)/2,4)))
D(12,'Число отрезков',1,15,1,5,'Отрезок и квадраты на его частях','Сравните длину линии с суммарной площадью квадратов под ней.',n=>loop(n,i=>box(128+i*204/n,30,204/n,204/n,i%2?soft:honey))+line(128,30,332,30,blue,5)+txt('Длина 1    Площадь '+fmt(1/n,3)))
D(13,'Число шагов',0,5,1,3,'Этапы построения множества Кантора','На каждом шаге удалите среднюю треть. Сравните длину и число частей.',n=>{
 const paint=(x,y,w,k)=>k?paint(x,y,w/3,k-1)+paint(x+2*w/3,y,w/3,k-1):rect(x,y,w,16,blue)
 return loop(n+1,i=>paint(35,35+i*35,390,i))+txt(2**n+' отр.   Длина ≈ '+fmt((2/3)**n,3))
})
D(14,'Доля высоты 4',0,1,.05,.25,'Интеграл двухступенчатой функции из задания на проверку','В дополнительном примере высоты равны 4 и 2. Измените долю первого уровня.',x=>box(66,53,327*x,168,honey)+box(66+327*x,137,327*(1-x),84,soft)+axes()+label(44,61,'4')+label(44,145,'2')+txt('4 · '+fmt(x)+' + 2 · '+fmt(1-x)))
D(15,'Высота n',1,12,1,4,'Растущий пик постоянной площади','Увеличьте высоту. Хватает ли сужения основания для исчезновения площади?',n=>box(66,221-15*n,328/n,15*n,honey)+axes()+label(43,227-15*n,n)+label(66+328/n,241,'1/'+n)+txt('Высота × ширина = '+n+' × 1/'+n))
D(16,'Наклон k',0,1.4,.1,1,'Образ квадрата на плоскости z = k(u + v)','Сравните квадрат основания и поднятую ячейку при k = 1.',k=>{
 const p=(x,y,z=k)=>[212+147*x-110*y,220-24*x-44*y-44*z*(x+y)]
 const poly=z=>[p(0,0,z),p(1,0,z),p(1,1,z),p(0,1,z),p(0,0,z)]
 return path(poly(0),violet,2,soft)+loop(4,i=>guide(...poly(0)[i],...poly(k)[i]))+path(poly(k),blue,2,honey)+arrow(...p(0,0),...p(1,0),clay,3)+arrow(...p(0,0),...p(0,1),blue,3)+txt('S ≈ '+fmt(Math.hypot(1,k,k)))
})
D(17,'Высота h',1,5,.25,3,'Цилиндр и развёртка без оснований','Измените высоту цилиндра. Как меняются стороны развёртки?',h=>{
 const y=212-h*31,oval=y=>ring(69,0,2*pi,110,y).map(([x,t])=>[x,y+(t-y)*.31])
 return rect(41,y,138,212-y,soft)+path(oval(212),violet,2,soft)+line(41,y,41,212)+line(179,y,179,212)+path(oval(y),violet,2,paper)+line(110,y,179,y,blue)+arrow(193,145,228,145,clay)+box(244,y,174,212-y,honey)+label(331,y-9,'4π')+txt('S = '+fmt(4*h)+'π')
})
D(18,'Число клеток',1,105,1,8,'Покрытие диагонали клетками','Сделайте покрытие тоньше. Сравните фиксированную длину с площадью клеток.',n=>box(126,28,208,208,paper)+loop(n,i=>box(126+208*i/n,28+208*i/n,208/n,208/n,honey))+line(126,28,334,236,blue,2.5)+txt('Длина √2   Площадь ≈ '+fmt(1/n,4)))
D(19,'Сечение x',-2,2,.1,0,'Критическая прямая и её образ под действием x²','Перемещайте вертикальную прямую. При каком x производная обращается в нуль?',x=>box(36,46,184,170,soft)+line(128+42*x,46,128+42*x,216,blue,4)+arrow(232,132,298,132,ink)+line(346,47,346,216,ink)+dot(346,216-42*x*x,clay,7)+label(378,220-42*x*x,fmt(x*x))+label(265,120,'f')+txt('∂f/∂x = '+fmt(2*x)+'     ∂f/∂y = 0'))
D(20,'Уровень t',0,2,.1,1,'Вертикальные линии уровня на квадрате','Сместите уровень t на единицу. На сколько сместится сечение?',t=>box(131,32,198,198,soft)+loop(11,i=>line(131+i*19.8,32,131+i*19.8,230,violet,1))+line(131+99*t,32,131+99*t,230,blue,5)+label(151+99*t,25,'t',blue)+txt('x = '+fmt(t/2)+'     Длина = 1'))
D(21,'Перемещение по y',-2,6,.5,2,'Постоянная сила и перемещение (3,y)','Измените только подъём. Когда работа станет нулевой?',y=>arrow(95,178,95+132,178-44*y/2,blue,3)+arrow(95,178,183,200,clay,3)+label(241,183-22*y,'Δr',blue,18,'start')+label(196,212,'F',clay)+txt('W = 2 · 3 − '+(y<0?'('+fmt(y)+')':fmt(y))))
D(22,'Сторона квадрата',.5,2,.1,1,'Вклад правой стороны квадрата в интеграл x dy','Измените сторону квадрата и сравните длину правого ребра со значением x на нём.',a=>{
 const w=98*a,P=[[126,224],[126+w,224],[126+w,224-w],[126,224-w],[126,224]]
 return box(126,224-w,w,w,honey)+loop(4,i=>arrow(...P[i],...P[i+1],i===1?clay:blue,i===1?4:2))+label(136+w,230-w/2,'x = '+fmt(a),clay,17,'start')+txt('Обход против часовой стрелки')
})
figures['u4/23']={...figures['4/23'],prompt:'Выберите вторую схему. Согласуйте обход края с направлением нормали.'}
}
return {figures,fmt};
})();
