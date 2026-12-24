// Analytic illustrations. Coordinates are projected into the same 460 × 292 drawing area.
window.Geo=(()=>{
const {PI,cos,sin,hypot}=Math, tau=2*PI;
const navy='#1c304e',teal='#1c4bec',light='#819afa',blue='#13659a',orange='#cc460c',gray='#657ea3',violet='#6b42b5';
const pt=([x,y])=>x.toFixed(2)+' '+y.toFixed(2);
const path=(d,c=teal,w=1.5,fill='none',extra='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+fill+'" '+extra+'/>';
const line=(a,b,c,w,extra='')=>path('M'+pt(a)+'L'+pt(b),c,w,'none',extra);
const dash=(a,b,c=gray)=>line(a,b,c,1.25,'stroke-dasharray="4 5"');
const dot=(p,c=teal,r=4)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r+'" fill="'+c+'" stroke="white" stroke-width="1.5"/>';
const label=([x,y],t,c=navy,sz=19,anchor='middle')=>'<text style="font-family:Atlas Mono,DejaVu Sans Mono,monospace;font-style:normal" x="'+x+'" y="'+y+'" font-size="'+sz+'" fill="'+c+'" text-anchor="'+anchor+'">'+t+'</text>';
function arrow(a,b,c=navy,w=1.8,k=8){
 if(hypot(b[0]-a[0],b[1]-a[1])<1)return '';
 const angle=Math.atan2(b[1]-a[1],b[0]-a[0]),back=d=>[b[0]-k*cos(angle+d),b[1]-k*sin(angle+d)];
 return line(a,b,c,w)+path('M'+pt(back(PI/4))+'L'+pt(b)+'L'+pt(back(-PI/4)),c,w)
}
const sample=(fn,a=0,b=1,n=48)=>Array.from({length:n+1},(_,j)=>fn(a+(b-a)*j/n));
const poly=(pts,c=teal,w=1.5,f='none',closed=true,extra='')=>path('M'+pts.map(pt).join('L')+(closed?'Z':''),c,w,f,extra);
const curve=(fn,a,b,c,w,extra)=>poly(sample(fn,a,b),c,w,'none',false,extra);
const svg=(s,title)=>'<svg class="drawing" viewBox="0 0 460 292" role="img" aria-label="'+title+'" stroke-linecap="round" stroke-linejoin="round">'+s+'</svg>';
const boundary=(f,a=0,b=1,c=0,d=1)=>[...sample(t=>f(t,c),a,b,22),...sample(t=>f(b,t),c,d,22),...sample(t=>f(t,d),b,a,22),...sample(t=>f(a,t),d,c,22)];
function mesh(fn,color=teal,fill='#dfeaff',n=11){
 let s=poly(boundary(fn),color,2,fill);
 for(let j=1;j<n;j++){
  s+=curve(t=>fn(t,j/n),0,1,color,1,'opacity=".68"')+curve(t=>fn(j/n,t),0,1,color,1,'opacity=".68"')
 }
 return s
}
function domains(i,k=1){
 let s='';
 if(i<2){
  const g=i===0?0:k,base=i===0?160:215;
  const f=t=>[62+331*t,base-331*2*g*t*(1-t)],d=.65,e=.735,p=f(d),q=f(e);
  s+=arrow([32,base],[431,base],gray)+label([435,base+21],'x');
  if(i===1)s+=arrow([62,254],[62,23],gray)+label([42,33],'y');
  if(g>.01){
   s+=dash(p,[p[0],base])+dash(q,[q[0],base])+line([p[0],base],[q[0],base],blue,4);
   s+=line(p,[q[0],p[1]],blue,1.6)+line([q[0],p[1]],q,blue,1.6)+label([(p[0]+q[0])/2,base+25],'dt',blue);
  }
  s+=curve(f,0,1,teal,3.6);
  for(let j=0;j<=10;j++)s+=dot(f(j/10),teal,3.5);
  s+=curve(f,d,e,orange,7)+dot(p,orange)+dot(q,orange);
  s+=label([61,base+26],i===0?'a':'0')+label([393,base+26],i===0?'b':'1');
  s+=line([q[0]-7,q[1]-12],[q[0]+24,q[1]-55],orange,1.3)+label([q[0]+36,q[1]-61],i===0?'dx':'dl',orange,23);
  if(i===1)s+=label([143,f(.27)[1]-29],'L',teal,26);
 }else if(i<4){
  const surface=i===3;
  const xy=(u,v)=>[227+207*(u-.5)-148*(v-.5), (surface?193:145)+54*(u-.5)+88*(v-.5)];
  const F=(u,v)=>{const [x,y]=xy(u,v);return [x,y-(surface?136*k*(1-((2*u-1)**2+(2*v-1)**2)/2):0)]};
  const corners=[[0,0],[1,0],[1,1],[0,1]];
  const p=.53,q=.64,r=.75,l=.86,patch=fn=>boundary(fn,p,q,r,l);
  if(surface&&k>0){
   s+=poly(boundary(xy),'#94b7c8',1.3,'#dfedf578');
   for(let a=1;a<10;a++)s+=line(xy(a/10,0),xy(a/10,1),'#a2c0d3',.65)+line(xy(0,a/10),xy(1,a/10),'#a2c0d3',.65);
   
   
   
  }
  s+='<defs><linearGradient id="surface-shade" x1="0" x2=".25" y1="0" y2="1"><stop stop-color="#85acff" stop-opacity=".85"/><stop offset=".56" stop-color="#aecaff" stop-opacity=".78"/><stop offset="1" stop-color="#ebf4ff" stop-opacity=".73"/></linearGradient></defs>';
  s+=mesh(F,teal,'url(#surface-shade)',16);
  if(surface&&k>0){
   s+=poly(patch(xy),blue,1.9,'#70acdd');
   for(const a of [p,q])for(const b of [r,l])s+=dash(F(a,b),xy(a,b),blue);
   s+=line(xy(q,r),[370,231],blue,1.4)+label([395,236],'dA',blue,23);
  }
  s+=poly(patch(F),orange,2,'#ff9352');
  const t=F(q,r);s+=line(t,[382,t[1]-31],orange,1.4)+label([404,t[1]-31],surface?'dS':'dA',orange,24);
  const a=F(.1,.62);s+=label([a[0]-36,a[1]-36],surface?'S':'D',teal,28);
  for(const c of corners)s+=dot(F(...c),teal,3.5);
  const o=xy(0,1);s+=arrow(o,xy(1.16,1),gray,1.3)+label([298,xy(1.16,1)[1]+2],'x');
  s+=arrow(o,xy(0,-.12),gray,1.3)+label([288,xy(0,-.12)[1]+6],'y');
  if(surface)s+=arrow(o,[o[0],42],gray,1.3)+label([o[0]-12,43],'z');
 }else{
  const f=(a,b,c)=>[163+a*187-b*78,125+a*44+b*81-c*106];
  s+=dash(f(0,0,0),f(1,0,0))+dash(f(0,0,0),f(0,1,0))+dash(f(0,0,0),f(0,0,1));
  s+=mesh((a,b)=>f(a,1,b),orange,'#ffead8da',7)+mesh((a,b)=>f(1,a,b),orange,'#fbd1b2da',7)+mesh((a,b)=>f(a,b,1),orange,'#fff3e8',7);
  const p=(x,y,z)=>f((6+x)/7,(6+y)/7,(6+z)/7);
  for(const face of [(a,b)=>p(1,a,b),(a,b)=>p(a,1,b),(a,b)=>p(a,b,1)])s+=poly(boundary(face),orange,2,'#f49c63');
  s+=line(p(1,0,1),[351,94],orange)+label([372,88],'dV',orange,24)+label([137,179],'V',orange,28);
 }
 return svg(s,['Отрезок и элемент dx','Дуга и её проекция на ось x','Плоская область D и элемент dA','Участок поверхности dS и его проекция dA','Тело из малых ячеек dV'][i])
}
function radial(i){
 if(i===0)return domains(1,1);
 if(i===2)return domains(3,.95);
 let s='';
 if(i===1||i===3){
  const cylinder=i===3,cy=cylinder?94:145;
  const f=(r,t,h=0)=>[224+144*r*cos(t),cy-(cylinder?55:114)*r*sin(t)+h];
  if(cylinder){
   s+=poly([...sample(t=>f(1,t,111),PI,tau),...sample(t=>f(1,t),tau,PI)],teal,1.8,'#ddf4ef');
   for(let j=0;j<=12;j++)s+=line(f(1,j*PI/12+PI),f(1,j*PI/12+PI,111),teal,1);
   for(let j=1;j<5;j++)s+=curve(t=>f(1,t,j*111/5),PI,tau,teal,1);
  }
  s+=poly(sample(t=>f(1,t),0,tau),teal,2,'#def1ee');
  for(let j=1;j<=5;j++)s+=curve(t=>f(j/5,t),0,tau,teal,.9);
  for(let j=0;j<24;j++)s+=line(f(0,0),f(1,tau*j/24),teal,.85);
  const a=PI/6,b=a+PI/12;
  s+=poly([...sample(t=>f(.6,t),a,b),...sample(t=>f(.8,t),b,a)],orange,1.9,'#ffaf6b');
  s+=line(f(0,0),f(.6,a),navy,2)+label([262,cy+5],'r')+line(f(.8,b),[365,32],orange)+label([393,29],cylinder?'dV':'dA',orange,22);
  if(cylinder){s+=dash(f(.6,a),f(.6,a,24),orange)+dash(f(.8,b),f(.8,b,24),orange)+line([388,94],[388,205],navy)+label([407,154],'H')}
  else s+=curve(t=>f(.23,t),0,a,navy,2)+label([278,135],'φ');
 }else{
  const f=(a,b)=>[221+119*sin(a)*cos(b),144-108*cos(a)+43*sin(a)*sin(b)];
  s+='<circle cx="221" cy="144" r="118" fill="#e0f0f3" stroke="#356e8b" stroke-width="1.6"/>';
  for(let j=1;j<10;j++)s+=curve(t=>f(j*PI/10,t),0,PI,blue,.85);
  for(let j=0;j<=12;j++)s+=curve(t=>f(t,j*PI/12),0,PI,blue,.85);
  s+=poly(boundary((u,v)=>f((3+u)*PI/10,(3+v)*PI/12)),orange,1.8,'#fab684');
  s+=arrow([221,144],[221,6],navy)+label([235,16],'z')+arrow([221,144],f(.3*PI,PI/4),orange,2.4)+label([248,105],'r',orange,22)+label([235,113],'θ');
  s+=line(f(.3*PI,PI/4),[339,48],orange)+label([366,45],'dV',orange,22)
 }
 return svg(s,'Элемент в новых координатах')
}
function pieces(i,split){
 let s='';
 if(i===0){
  const left=split?190:230,right=460-left;
  s+=line([60,144],[left,144],teal,4)+line([right,144],[400,144],blue,4);
  for(const [x,name] of [[60,'a'],[left,'c'],[right,'c'],[400,'b']])s+=dot([x,144],navy,5)+label([x,174],name);
  s+=label([60,122],'−',teal,26)+label([400,122],'+',blue,26);
  if(split)s+=label([left,122],'+',orange,25)+label([right,122],'−',orange,25);
  else s+=label([230,90],'F(c) − F(c) = 0',orange,23);
 }else{
  const box=i===3,curved=i===2,gap=split?42:0;
  for(const sign of [-1,1]){
   const col=sign<0?teal:blue;
   const f=(t,v,h=0)=>{
    const u=sign*t;
    return [230+sign*gap+u*123-v*(box?32:40),147+u*12+v*(box?28:61)-h*68+(curved?52*u*u-26-15*v*v:0)]
   };
   if(box){
    s+=mesh((u,v)=>f(u,1,2*v-1),col,sign<0?'#e1e8ff':'#d9e9f9',4);
    s+=mesh((u,v)=>f(u,2*v-1,1),col,sign<0?'#eef2ff':'#ecf5fd',4);
    if(sign>0||split)s+=mesh((u,v)=>f(sign<0?0:1,2*u-1,2*v-1),sign<0?orange:blue,sign<0?'#ffdec8':'#b6d6ef',4);
    s+=arrow(f(1,0,0),f(1.38,0,0),col,2.5);
    if(split)s+=arrow(f(0,0,0),f(-.29,0,0),orange,2.8);
    else s+=dash(f(0,1,-1),f(0,1,1));
   }else{
    s+=mesh((u,v)=>f(u,2*v-1),col,sign<0?'#dfe6ff':'#deedff',5);
    for(const y of [-1,1])s+=arrow(f(.52-sign*y*.13,y),f(.52+sign*y*.13,y),col,2.6);
    s+=arrow(f(1,sign*.15),f(1,-sign*.15),col,2.6);
    if(split)s+=arrow(f(0,-sign*.62),f(0,sign*.62),orange,3.4);
    if(curved)s+=arrow(f(.6,0),[f(.6,0)[0]+sign*24,f(.6,0)[1]-69],col,2.3)
   }
  }
 }
 return svg(s,split?'Две соседние части с противоположными ориентациями общей границы':'После сложения остаётся внешняя граница')
}
function laws(i){
 let s='';
 const c=[teal,blue,orange][i],p=(a,r=1,z=0)=>[226+148*r*cos(a),161-(i===0?91:48)*r*sin(a)-z];
 if(i===2){
  const F=(a,t)=>[224+104*cos(a)*cos(t),147-101*sin(t)-32*sin(a)*cos(t)];
  s+='<circle cx="224" cy="147" r="105" fill="#ffead8" stroke="#b4551d" stroke-width="1.8"/>';
  for(let j=-4;j<5;j++)s+=curve(t=>F(t,j*PI/10),PI,tau,c,1.1);
  for(let j=0;j<=10;j++)s+=curve(t=>F(PI+j*PI/10,t),-PI/2,PI/2,c,1.1);
  for(let j=0;j<12;j++){
   const a=j*PI/6,point=r=>[224+r*104*cos(a),147+r*104*sin(a)];
   s+=arrow(point(1),point(1.32),c,2.5)
  }
  s+=label([225,153],'V',c,29)+label([356,76],'∂V',c,23);
 }else{
  if(i===0){
   s+=poly(sample(pAngle=>p(pAngle),0,tau,80),c,2.4,'#dceaff');
   for(let a=-3;a<=3;a++)for(let b=-2;b<=2;b++){
    if(!a&&!b||a*a+b*b>10)continue;
    const x=226+35*a,y=161-22*b;
    s+=arrow([x+6*b,y+4*a],[x-6*b,y-4*a],teal,1.65,6)
   }
   s+=label([226,167],'D',c,24);
  }else{
   const f=(a,b)=>p(a,cos(b),114*sin(b));
   s+=poly([...sample(t=>f(t,0),0,PI),...sample(t=>f(t,PI/2),PI,0)],c,0,'#d9ecfa');
   s+=poly([...sample(t=>f(t,0),PI,tau),...sample(t=>f(t,PI/2),tau,PI)],c,0,'#d9ecfa');
   for(let j=0;j<9;j++)s+=curve(t=>f(t,PI*j/18),PI,tau,c,1.15);
   for(let j=0;j<=15;j++)s+=curve(t=>f(j*PI/15+PI,t),0,PI/2,c,1.1);
   for(const a of [-1,0,1])s+=arrow([226+a*83,115+a*a*19],[226+a*108,44+a*a*22],teal,2.4);
   s+=label([245,48],'n',teal,23)+label([222,180],'S',c,24);
  }
  s+=curve(t=>p(t),0,tau,c,2.6);
  for(const a of [.2,2.1,3.65,5.45])s+=arrow(p(a-.08),p(a),c,2.6,10);
  s+=label([371,222],i===0?'∂D':'∂S',c,23)
 }
 return svg(s,['Положительный обход плоской области','Граница полусферы и нормали','Поток наружу из шара'][i])
}
function vector(angle,sign){
 const a=angle*PI/180,dx=cos(a)*114,dz=-sin(a)*114,o=[214,144],f=[214+dx,144+dz],x=[214+dx,144],z=[214,144+dz];
 const tile=(u,v)=>[o[0]+u*138-v*58,o[1]+v*43];
 let s=mesh((u,v)=>tile(2*u-1,2*v-1),gray,'#e6f1f4ad',6);
 s+=arrow([o[0]-137*sign,144],[o[0]+145*sign,144],blue,2.4)+label([o[0]+sign*157,135],'τ',blue,24);
 s+=arrow([214,144+sign*111],[214,144-sign*125],orange,2.1)+label([197,150-sign*123],'n',orange,22);
 s+=dash(x,f,teal)+dash(z,f,teal)+line(o,x,blue,5)+line(o,z,orange,5);
 s+=arrow(o,f,teal,3.8,12)+dot(o,navy,4.5);
 const labelY=f[1]+(dz>0?6:-6),labelX=f[0]+(dx>0?16:-16);
 s+=label([labelX,labelY],'F',teal,25);
 return svg(s,'Проекции поля на касательную и нормаль')
}
function sliced(solid){
 let s='';
 if(!solid){
  const xy=(x,y)=>[67+322*x,235-183*y],f=x=>xy(x,x*x);
  s+=arrow([38,235],[430,235],gray)+arrow([67,257],[67,20],gray);
  s+=poly([...sample(f),xy(1,0)],teal,1.9,'#deebff');
  for(let j=1;j<20;j++)s+=line(xy(j/20,0),f(j/20),teal,.8);
  s+=line(xy(.72,0),f(.72),orange,5)+dot(f(.72),orange)+dot(xy(.72,0),orange);
  s+=label([267,111],'y = x²',teal,23)+label([337,205],'D',teal,25)+label([390,259],'1')+label([299,260],'x₀',orange)+label([45,32],'y')+label([428,260],'x')+label([52,254],'0');
 }else{
  const a=[175,198],b=[399,240],c=[53,258],d=[175,29],v=[239,207],t=[239,129];
  s+=poly([b,c,d],teal,1.9,'#d6e3ff')+poly([a,c,d],teal,1.4,'#97b5ff77')+poly([a,b,d],teal,1.5,'#e3ebff60');
  s+=dash(a,c)+dash(a,b)+dash(a,d)+poly([a,b,c],blue,1.5,'#c1dae39c');
  s+=line(v,t,orange,4)+dot(v,orange)+dot(t,orange)+line(t,[307,97],orange);
  s+=label([343,93],'1 − x − y',orange)+label([175,19],'z')+label([415,248],'x')+label([40,268],'y')+label([173,243],'D',blue,22)+label([136,157],'V',teal,26)
 }
 return svg(s,solid?'Тетраэдр и вертикальный отрезок над треугольником':'Сечение под параболой при фиксированном x')
}
return {domains,radial,pieces,laws,vector,sliced}
})();
