// Draw the same object in the two conditions named in the problem.
window.MapDrawing=(key,second)=>{
 const p='var(--violet)',b='var(--cobalt)',c='var(--clay)',g='var(--graphite)',y='var(--honey)';
 const ink=(d,col=p,w=2,fill='none',attr='')=>'<path d="'+d+'" fill="'+fill+'" stroke="'+col+'" stroke-width="'+w+'" '+attr+'/>';
 const dot=(x,z,col=p,r=4)=>'<circle cx="'+x+'" cy="'+z+'" r="'+r+'" fill="'+col+'"/>';
 const line=(x,z,u,v,col=p,w=2,attr='')=>ink('M'+x+','+z+'L'+u+','+v,col,w,'none',attr);
 const dash=(x,z,u,v,col=p)=>line(x,z,u,v,col,1.2,'stroke-dasharray="4 4"');
 const arrow=(x,z,u,v,col=b,w=2,k=7)=>{
  const a=Math.atan2(v-z,u-x);
  return line(x,z,u,v,col,w)+ink('M'+(u-k*Math.cos(a-.52))+','+(v-k*Math.sin(a-.52))+'L'+u+','+v+'L'+(u-k*Math.cos(a+.52))+','+(v-k*Math.sin(a+.52)),col,w)
 };
 const text=(x,z,t,col=g,size=15)=>'<text x="'+x+'" y="'+z+'" font-size="'+size+'" text-anchor="middle" fill="'+col+'">'+t+'</text>';
 const oval=(x,z,r,h,col=p,fill='none',w=1.6)=>'<ellipse cx="'+x+'" cy="'+z+'" rx="'+r+'" ry="'+h+'" stroke="'+col+'" stroke-width="'+w+'" fill="'+fill+'"/>';
 const sample=(fn,n=70)=>Array.from({length:n+1},(_,j)=>fn(j/n).join(',')).join('L');
 const tau=Math.PI*2,cos=Math.cos,sin=Math.sin;
 const captions={
  wire:second?'Кольцо движется влево, сила вправо':'Кольцо и сила направлены вправо',
  plate:second?'Горизонтальный разрез на высоте одной четверти':'Вертикальный разрез при x равном половине',
  ball:second?'Сферический слой внутри шара':'Круговое сечение на высоте один',
  field:second?'Нормали к сторонам рамки направлены наружу':'Колесо в расходящемся и вращающемся потоке',
  signal:second?'Квадрат синуса за один период исходного сигнала':'Отрицательная и положительная полуволны синуса',
  green:second?'Обход O, B, A, O по часовой стрелке':'Обход O, A, B, O против часовой стрелки',
  stokes:second?'Обход A, C, B, A':'Обход A, B, C, A',
  gauss:second?'Поле на сфере радиуса два':'Поле на единичной сфере'
 };
 let a='';
 if(key==='wire'){
  const x=second?245:155;
  a+=ink('M45 75H355',g,7)+line(45,74,355,74,'#c7bde8',3);
  for(const i of [45,355]){
   a+=dot(i,75,g,9)+dot(i,75,y,5)+text(i,55,i===45?'A':'B')+dash(i,88,i,130);
  }
  a+=oval(x,75,8,20,p,y,2.5)+line(x,59,x,33,g,1.3)+arrow(x,33,x+90,33,c,3,10)+text(x+44,22,'F = 3 Н',c);
  a+=arrow(x,98,x+(second?-75:75),98,b,2.8,9)+text(x+(second?-98:98),103,'v',b,17);
  a+=arrow(172,126,45,126,p,1.3)+arrow(228,126,355,126,p,1.3)+text(200,131,'2 м');
 }else if(key==='plate'){
  a+=ink('M95,125 Q198,125 301,17 L301,125 Z',p,2,'#FFE9A9');
  for(let j=1;j<12;j++){
   const t=j/12;
   a+=second?line(95+206*Math.sqrt(t),125-108*t,301,125-108*t,p,.65):line(95+206*t,125,95+206*t,125-108*t*t,p,.65)
  }
  a+=arrow(68,125,336,125,g,1.6)+arrow(95,137,95,9,g,1.6)+text(346,130,'x')+text(81,19,'y')+text(83,144,'0');
  a+=text(228,35,'y = x²',p)+text(301,144,'1')+dash(95,98,198,98)+dash(198,98,198,125);
  a+=line(198,98,second?301:198,second?98:125,c,5)+dot(198,98,c)+text(70,104,'¼',second?c:g,19)+text(198,145,'½',second?g:c,19)
 }else if(key==='ball'||key==='gauss'){
  const ball=key==='ball',r=ball?62:second?55:31;
  a+=oval(200,76,r,r,p,'#FFEEC2',2)+oval(200,76,r*.48,r,p)+oval(200,76,r,r*.28,p);
  if(ball){
   if(second)a+=oval(200,76,41,41,c,y,2)+oval(200,76,41,13,c)+oval(200,76,14,41,c);
   else a+=oval(200,45,53.7,13,c,y,2)+line(200,45,253.7,45,c);
   a+=arrow(200,76,200,5,g,1.25)+text(188,14,'z')+line(200,76,262,76,b,2)+text(230,95,'2',b);
   a+=line(245,second?57:45,289,32,c,1.4)+text(326,37,second?'слой':'z = 1',c)
  }else{
   if(second)a+=oval(200,76,r/2,r/2,c,'none',1);
   for(let j=0;j<12;j++){
    const t=tau*(j+.5)/12,dx=cos(t),dz=sin(t);
    a+=arrow(200+r*dx,76+r*dz,200+1.35*r*dx,76+1.35*r*dz,c,2,6)
   }
   a+=line(200,76,200+r,76,b,2.4)+text(314,82,second?'R = 2':'R = 1',b,18)
  }
  a+=dot(200,76,g,3);
 }else if(key==='field'){
  for(let i=-4;i<=4;i++)for(let j=-2;j<=2;j++){
   if(!(i||j))continue;
   const x=200+i*33,z=76-j*26;
   a+=arrow(x,z,x+2.25*(2*i-j),z-2.25*(i+2*j),p,1.5,4.5)
  }
  a+=ink('M163 39H237V113H163Z',b,2.2);
  if(!second){
   a+=oval(200,76,26,26,c,'#ffe092',1.8);
   for(let j=0;j<8;j++)a+=line(200,76,200+26*cos(tau*j/8),76+26*sin(tau*j/8),c,2.6);
   a+=dot(200,76,g,4)
  }else for(let j=0;j<4;j++){
   const x=cos(tau*j/4),z=sin(tau*j/4);
   a+=arrow(200+37*x,76+37*z,200+63*x,76+63*z,c,3)
  }
 }else if(key==='signal'){
  const y0=second?115:76;
  for(let k=0;k<2;k++){
   const fn=t=>[45+(k+t)*153,y0-(second?82*sin(t*Math.PI)**2:(k?1:-1)*53*sin(t*Math.PI))];
   a+=ink('M'+sample(fn)+'Z',k||second?b:c,2.1,k||second?'#dfe6ff':'#ffe094')
  }
  a+=arrow(25,y0,375,y0,g,1.3)+arrow(second?45:198,138,second?45:198,9,g,1.3)+text(382,y0-8,'t');
  for(let k=0;k<3;k++)a+=text(45+k*153,y0+21,(second?['0','π','2π']:['−π','0','π'])[k]);
  a+=text(120,21,second?'sin² t':'sin t',b)
 }else{
  const flat=key==='green',pts=flat?[[116,124],[293,124],[116,21]]:[[90,125],[312,98],[190,20]];
  const names=flat?['O','A','B']:['A','B','C'];
  if(flat)a+=arrow(86,124,330,124,p,1.5)+arrow(116,140,116,6,p,1.5)+text(345,128,'x')+text(102,16,'y');
  else for(const [x,z] of pts)a+=dash(190,96,x,z);
  a+=ink('M'+pts.join('L')+'Z',p,2,'#F6D781AA');
  for(let j=0;j<3;j++){
   const [x,z]=pts[j],[u,v]=pts[(j+(second?2:1))%3];
   a+=arrow(x+.26*(u-x),z+.26*(v-z),x+.61*(u-x),z+.61*(v-z),b,3,10)+dot(x,z,g);
   a+=text(x+[-15,15,16][j],z+[13,10,-2][j],names[j])
  }
 }
 return '<svg class="case-art" role="img" aria-label="'+captions[key]+'" viewBox="0 0 400 152" stroke-linejoin="round" stroke-linecap="round">'+a+'</svg>'
};
