// Analytic illustrations. Coordinates are projected into the same 460 × 292 drawing area.
window.Geo=(()=>{
const {PI,cos,sin,hypot}=Math, tau=2*PI;
const navy='var(--graphite)',violet='var(--violet)',cobalt='var(--cobalt)',clay='var(--clay)',honey='var(--honey)';
const pt=([x,y])=>x.toFixed(2)+' '+y.toFixed(2);
const path=(d,c=violet,w=1.5,fill='none',extra='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+fill+'" '+extra+'/>';
const line=(a,b,c,w,extra='')=>path('M'+pt(a)+'L'+pt(b),c,w,'none',extra);
const dash=(a,b,c=violet)=>line(a,b,c,1.25,'stroke-dasharray="4 5"');
const dot=(p,c=violet,r=4)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r+'" fill="'+c+'" stroke="white" stroke-width="1.5"/>';
const label=([x,y],t,c=navy,sz=19,anchor='middle')=>'<text style="font-family:Atlas Mono,DejaVu Sans Mono,monospace;font-style:normal" x="'+x+'" y="'+y+'" font-size="'+sz+'" fill="'+c+'" text-anchor="'+anchor+'">'+t+'</text>';
function arrow(a,b,c=navy,w=1.8,k=8){
 if(hypot(b[0]-a[0],b[1]-a[1])<1)return '';
 const angle=Math.atan2(b[1]-a[1],b[0]-a[0]),back=d=>[b[0]-k*cos(angle+d),b[1]-k*sin(angle+d)];
 return line(a,b,c,w)+path('M'+pt(back(PI/4))+'L'+pt(b)+'L'+pt(back(-PI/4)),c,w)
}
const sample=(fn,a=0,b=1,n=48)=>Array.from({length:n+1},(_,j)=>fn(a+(b-a)*j/n));
const poly=(pts,c=violet,w=1.5,f='none',closed=true,extra='')=>path('M'+pts.map(pt).join('L')+(closed?'Z':''),c,w,f,extra);
const curve=(fn,a,b,c,w,extra)=>poly(sample(fn,a,b),c,w,'none',false,extra);
const svg=(s,title)=>'<svg class="drawing" viewBox="0 0 460 292" role="img" aria-label="'+title+'" stroke-linecap="round" stroke-linejoin="round">'+s+'</svg>';
const boundary=(f,a=0,b=1,c=0,d=1)=>[...sample(t=>f(t,c),a,b,22),...sample(t=>f(b,t),c,d,22),...sample(t=>f(t,d),b,a,22),...sample(t=>f(a,t),d,c,22)];
function mesh(fn,color=violet,fill=honey,n=11){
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
  s+=arrow([32,base],[431,base],violet)+label([435,base+21],'x');
  if(i===1)s+=arrow([62,254],[62,23],violet)+label([42,33],'y');
  if(g>.01){
   s+=dash(p,[p[0],base])+dash(q,[q[0],base])+line([p[0],base],[q[0],base],cobalt,4);
   s+=line(p,[q[0],p[1]],cobalt,1.6)+line([q[0],p[1]],q,cobalt,1.6)+label([(p[0]+q[0])/2,base+25],'dt',cobalt);
  }
  s+=curve(f,0,1,violet,3.6);
  for(let j=0;j<=10;j++)s+=dot(f(j/10),violet,3.5);
  s+=curve(f,d,e,clay,7)+dot(p,clay)+dot(q,clay);
  s+=label([61,base+26],i===0?'a':'0')+label([393,base+26],i===0?'b':'1');
  s+=line([q[0]-7,q[1]-12],[q[0]+24,q[1]-55],clay,1.3)+label([q[0]+36,q[1]-61],i===0?'dx':'dl',clay,23);
  if(i===1)s+=label([143,f(.27)[1]-29],'L',violet,26);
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
  s+='<defs><linearGradient id="surface-shade" x1="0" x2=".25" y1="0" y2="1"><stop stop-color="var(--honey)" stop-opacity=".85"/><stop offset=".56" stop-color="var(--honey)" stop-opacity=".78"/><stop offset="1" stop-color="var(--cream)" stop-opacity=".73"/></linearGradient></defs>';
  s+=mesh(F,violet,'url(#surface-shade)',16);
  if(surface&&k>0){
   s+=poly(patch(xy),cobalt,1.9,'#769CF4');
   for(const a of [p,q])for(const b of [r,l])s+=dash(F(a,b),xy(a,b),cobalt);
   s+=line(xy(q,r),[370,231],cobalt,1.4)+label([395,236],'dA',cobalt,23);
  }
  s+=poly(patch(F),clay,2,clay);
  const t=F(q,r);s+=line(t,[382,t[1]-31],clay,1.4)+label([404,t[1]-31],surface?'dS':'dA',clay,24);
  const a=F(.1,.62);s+=label([a[0]-36,a[1]-36],surface?'S':'D',violet,28);
  for(const c of corners)s+=dot(F(...c),violet,3.5);
  const o=xy(0,1);s+=arrow(o,xy(1.16,1),violet,1.3)+label([298,xy(1.16,1)[1]+2],'x');
  s+=arrow(o,xy(0,-.12),violet,1.3)+label([288,xy(0,-.12)[1]+6],'y');
  if(surface)s+=arrow(o,[o[0],42],violet,1.3)+label([o[0]-12,43],'z');
 }else{
  const f=(a,b,c)=>[163+a*187-b*78,125+a*44+b*81-c*106];
  s+=dash(f(0,0,0),f(1,0,0))+dash(f(0,0,0),f(0,1,0))+dash(f(0,0,0),f(0,0,1));
  s+=mesh((a,b)=>f(a,1,b),clay,'#FFEAB4DA',7)+mesh((a,b)=>f(1,a,b),clay,'#F6D781DA',7)+mesh((a,b)=>f(a,b,1),clay,'#FFF4CE',7);
  const p=(x,y,z)=>f((6+x)/7,(6+y)/7,(6+z)/7);
  for(const face of [(a,b)=>p(1,a,b),(a,b)=>p(a,1,b),(a,b)=>p(a,b,1)])s+=poly(boundary(face),clay,2,clay);
  s+=line(p(1,0,1),[351,94],clay)+label([372,88],'dV',clay,24)+label([137,179],'V',clay,28);
 }
 return svg(s,['Отрезок и элемент dx','Дуга и её проекция на ось x','Плоская область D и элемент dA','Участок поверхности dS и его проекция dA','Тело из малых ячеек dV'][i])
}
// The drawing and the ruler use the very same vertices, measured in metres.
function wire(k,n){
 const points=sample(t=>[t,2*k*t*(1-t)],0,1,n);
 const length=points.slice(1).reduce((l,[x,y],j)=>l+hypot(x-points[j][0],y-points[j][1]),0);
 const project=([x,y])=>[50+x*360,232-y*360];
 const vertices=points.map(project);
 let s=dash([50,232],[410,232],navy)+label([230,269],'1 м',navy,20);
 if(k>.08){
  s+=dash([230,232],vertices[n/2],violet)+label([239,221-k*64],String(Math.round(50*k*10)/10).replace('.',',')+' см',violet,18,'start');
 }
 s+=curve(t=>project([t,2*k*t*(1-t)]),0,1,violet,5);
 s+=poly(vertices,clay,3.5,'none',false);
 for(const point of vertices)s+=dot(point,clay,n<12?5.5:3.6);
 s+=dot(vertices[0],navy,6)+dot(vertices[n],navy,6)+label([33,240],'A')+label([427,240],'B');
 return {length,html:svg(s,'Путь провода и вписанная ломаная из '+n+' звеньев. Расстояние между клеммами один метр.')};
}
function radial(i,radius=3){
 if(i===0)return domains(1,1);
 if(i===2)return domains(3,.95);
 let s='';
 if(i===1||i===3){
  const cylinder=i===3,cy=cylinder?94:145;
  const f=(r,t,h=0)=>[224+144*r*cos(t),cy-(cylinder?55:114)*r*sin(t)+h];
  if(cylinder){
   s+=poly([...sample(t=>f(1,t,111),PI,tau),...sample(t=>f(1,t),tau,PI)],violet,1.8,honey);
   for(let j=0;j<=12;j++)s+=line(f(1,j*PI/12+PI),f(1,j*PI/12+PI,111),violet,1);
   for(let j=1;j<5;j++)s+=curve(t=>f(1,t,j*111/5),PI,tau,violet,1);
  }
  s+=poly(sample(t=>f(1,t),0,tau),violet,2,'#FFEDB5');
  for(let j=1;j<=5;j++)s+=curve(t=>f(j/5,t),0,tau,violet,.9);
  for(let j=0;j<24;j++)s+=line(f(0,0),f(1,tau*j/24),violet,.85);
  const a=PI/6,b=a+PI/12;
  const inner=radius/5,outer=(radius+1)/5;
  s+=poly([...sample(t=>f(inner,t),a,b),...sample(t=>f(outer,t),b,a)],clay,1.9,clay);
  s+=line(f(0,0),f(inner,a),navy,2)+label([244,cy+15],'r')+line(f(outer,b),[365,32],clay)+label([393,29],cylinder?'dV':'dA',clay,22);
  if(cylinder){s+=dash(f(.6,a),f(.6,a,24),clay)+dash(f(.8,b),f(.8,b,24),clay)+line([388,94],[388,205],navy)+label([407,154],'H')}
  else s+=curve(t=>f(.23,t),0,a,navy,2)+label([278,135],'φ');
 }else{
  const f=(a,b)=>[221+119*sin(a)*cos(b),144-108*cos(a)+43*sin(a)*sin(b)];
  s+='<circle cx="221" cy="144" r="118" fill="#FFEDB5" stroke="var(--cobalt)" stroke-width="1.6"/>';
  for(let j=1;j<10;j++)s+=curve(t=>f(j*PI/10,t),0,PI,cobalt,.85);
  for(let j=0;j<=12;j++)s+=curve(t=>f(t,j*PI/12),0,PI,cobalt,.85);
  s+=poly(boundary((u,v)=>f((3+u)*PI/10,(3+v)*PI/12)),clay,1.8,clay);
  s+=arrow([221,144],[221,6],navy)+label([235,16],'z')+arrow([221,144],f(.3*PI,PI/4),clay,2.4)+label([248,105],'r',clay,22)+label([235,113],'θ');
  s+=line(f(.3*PI,PI/4),[339,48],clay)+label([366,45],'dV',clay,22)
 }
 return svg(s,'Элемент в новых координатах')
}
function pieces(i,split){
 let s='';
 if(i===0){
  const left=split?190:230,right=460-left;
  s+=line([60,144],[left,144],violet,4)+line([right,144],[400,144],cobalt,4);
  for(const [x,name] of [[60,'a'],[left,'c'],[right,'c'],[400,'b']])s+=dot([x,144],navy,5)+label([x,174],name);
  s+=label([60,122],'−',violet,26)+label([400,122],'+',cobalt,26);
  if(split)s+=label([left,122],'+',clay,25)+label([right,122],'−',clay,25);
  else s+=label([230,90],'F(c) − F(c) = 0',clay,23);
 }else{
  const box=i===3,curved=i===2,gap=split?42:0;
  for(const sign of [-1,1]){
   const col=sign<0?violet:cobalt;
   const f=(t,v,h=0)=>{
    const u=sign*t;
    return [230+sign*gap+u*123-v*(box?32:40),147+u*12+v*(box?28:61)-h*68+(curved?52*u*u-26-15*v*v:0)]
   };
   if(box){
    s+=mesh((u,v)=>f(u,1,2*v-1),col,sign<0?'#FFEAB4':'#d9e9f9',4);
    s+=mesh((u,v)=>f(u,2*v-1,1),col,sign<0?'#FFF3CD':'#ecf5fd',4);
    if(sign>0||split)s+=mesh((u,v)=>f(sign<0?0:1,2*u-1,2*v-1),sign<0?clay:cobalt,sign<0?'#FFDDC4':'#b6d6ef',4);
    s+=arrow(f(1,0,0),f(1.38,0,0),col,2.5);
    if(split)s+=arrow(f(0,0,0),f(-.29,0,0),clay,2.8);
    else s+=dash(f(0,1,-1),f(0,1,1));
   }else{
    s+=mesh((u,v)=>f(u,2*v-1),col,sign<0?'#FFEBAC':'#deedff',5);
    for(const y of [-1,1])s+=arrow(f(.52-sign*y*.13,y),f(.52+sign*y*.13,y),col,2.6);
    s+=arrow(f(1,sign*.15),f(1,-sign*.15),col,2.6);
    if(split)s+=arrow(f(0,-sign*.62),f(0,sign*.62),clay,3.4);
    if(curved)s+=arrow(f(.6,0),[f(.6,0)[0]+sign*24,f(.6,0)[1]-69],col,2.3)
   }
  }
 }
 return svg(s,split?'Две соседние части с противоположными ориентациями общей границы':'После сложения остаётся внешняя граница')
}
function laws(i){
 let s='';
 const c=[violet,cobalt,clay][i],p=(a,r=1,z=0)=>[226+148*r*cos(a),161-(i===0?91:48)*r*sin(a)-z];
 if(i===2){
  const F=(a,t)=>[224+104*cos(a)*cos(t),147-101*sin(t)-32*sin(a)*cos(t)];
  s+='<circle cx="224" cy="147" r="105" fill="#FFF1C8" stroke="var(--clay)" stroke-width="1.8"/>';
  for(let j=-4;j<5;j++)s+=curve(t=>F(t,j*PI/10),PI,tau,c,1.1);
  for(let j=0;j<=10;j++)s+=curve(t=>F(PI+j*PI/10,t),-PI/2,PI/2,c,1.1);
  for(let j=0;j<12;j++){
   const a=j*PI/6,point=r=>[224+r*104*cos(a),147+r*104*sin(a)];
   s+=arrow(point(1),point(1.32),c,2.5)
  }
  s+=label([225,153],'V',c,29)+label([356,76],'∂V',c,23);
 }else{
  if(i===0){
   s+=poly(sample(pAngle=>p(pAngle),0,tau,80),c,2.4,'#FFEBAC');
   for(let a=-3;a<=3;a++)for(let b=-2;b<=2;b++){
    if(!a&&!b||a*a+b*b>10)continue;
    const x=226+35*a,y=161-22*b;
    s+=arrow([x+6*b,y+4*a],[x-6*b,y-4*a],violet,1.65,6)
   }
   s+=label([226,167],'D',c,24);
  }else{
   const f=(a,b)=>p(a,cos(b),114*sin(b));
   s+=poly([...sample(t=>f(t,0),0,PI),...sample(t=>f(t,PI/2),PI,0)],c,0,'#d9ecfa');
   s+=poly([...sample(t=>f(t,0),PI,tau),...sample(t=>f(t,PI/2),tau,PI)],c,0,'#d9ecfa');
   for(let j=0;j<9;j++)s+=curve(t=>f(t,PI*j/18),PI,tau,c,1.15);
   for(let j=0;j<=15;j++)s+=curve(t=>f(j*PI/15+PI,t),0,PI/2,c,1.1);
   for(const a of [-1,0,1])s+=arrow([226+a*83,115+a*a*19],[226+a*108,44+a*a*22],violet,2.4);
   s+=label([245,48],'n',violet,23)+label([222,180],'S',c,24);
  }
  s+=curve(t=>p(t),0,tau,c,2.6);
  for(const a of [.2,2.1,3.65,5.45])s+=arrow(p(a-.08),p(a),c,2.6,10);
  s+=label([371,222],i===0?'∂D':'∂S',c,23)
 }
 return svg(s,['Положительный обход плоской области','Граница полусферы и нормали','Поток наружу из шара'][i])
}
function vector(angle,sign,normal=sign){
 const a=angle*PI/180,dx=cos(a)*114,dz=-sin(a)*114,o=[214,144],f=[214+dx,144+dz],x=[214+dx,144],z=[214,144+dz];
 const tile=(u,v)=>[o[0]+u*138-v*58,o[1]+v*43];
 let s=mesh((u,v)=>tile(2*u-1,2*v-1),violet,'#F6D78166',6);
 s+=arrow([o[0]-137*sign,144],[o[0]+145*sign,144],cobalt,2.4)+label([o[0]+sign*157,135],'τ',cobalt,24);
 s+=arrow([214,144+normal*111],[214,144-normal*125],clay,2.1)+label([197,150-normal*123],'n',clay,22);
 s+=dash(x,f,violet)+dash(z,f,violet)+line(o,x,cobalt,5)+line(o,z,clay,5);
 s+=arrow(o,f,violet,3.8,12)+dot(o,navy,4.5);
 const labelY=f[1]+(dz>0?6:-6),labelX=f[0]+(dx>0?16:-16);
 s+=label([labelX,labelY],'F',violet,25);
 return svg(s,'Проекции поля на касательную и нормаль')
}
function sliced(solid){
 let s='';
 if(!solid){
  const xy=(x,y)=>[67+322*x,235-183*y],f=x=>xy(x,x*x);
  s+=arrow([38,235],[430,235],violet)+arrow([67,257],[67,20],violet);
  s+=poly([...sample(f),xy(1,0)],violet,1.9,'#FFEBAC');
  for(let j=1;j<20;j++)s+=line(xy(j/20,0),f(j/20),violet,.8);
  s+=line(xy(.72,0),f(.72),clay,5)+dot(f(.72),clay)+dot(xy(.72,0),clay);
  s+=label([267,111],'y = x²',violet,23)+label([337,205],'D',violet,25)+label([390,259],'1')+label([299,260],'x₀',clay)+label([45,32],'y')+label([428,260],'x')+label([52,254],'0');
 }else{
  const a=[175,198],b=[399,240],c=[53,258],d=[175,29],v=[239,207],t=[239,129];
  s+=poly([b,c,d],violet,1.9,'#FFEBAC')+poly([a,c,d],violet,1.4,'#F6D78177')+poly([a,b,d],violet,1.5,'#FFEDB560');
  s+=dash(a,c)+dash(a,b)+dash(a,d)+poly([a,b,c],cobalt,1.5,'#c1dae39c');
  s+=line(v,t,clay,4)+dot(v,clay)+dot(t,clay)+line(t,[307,97],clay);
  s+=label([343,93],'1 − x − y',clay)+label([175,19],'z')+label([415,248],'x')+label([40,268],'y')+label([173,243],'D',cobalt,22)+label([136,157],'V',violet,26)
 }
 return svg(s,solid?'Тетраэдр и вертикальный отрезок над треугольником':'Сечение под параболой при фиксированном x')
}
return {domains,wire,radial,pieces,laws,vector,sliced}
})();
