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
return {figures,fmt};
})();
