// Analytic sketches in a common, centred coordinate system.
window.AtlasArt=(()=>{
const {PI:pi,cos,sin,sqrt}=Math,tau=2*pi;
const types={};
for(const [kind,ids] of Object.entries({
  vector:'radiusvec radius pts dir e cos line angle der max zero min norm dr part nabla uv chain diff',
  fields:'U grad gradr hgrad gradrot lap harm radial pot potfield norot potex exu',
  source:'F div source flux0 dvol out constdiv gauss V closedS ball ballv sphereflow sphnorm sphvol sphbounds sph fluxgrad0 fluxrot0',
  sink:'sink',spin:'rot rotr rot2 divrot rint ruf sol circF closedL circ0 rotcase rotresult planeCirc green bdD frot orient',
  plane:'D dA plate area larea circle circlebounds polar polarea ellipse ellbounds elarea elcoords discA sector simple double iter proj ysec xsec',
  curve:'L rt dl polarcurve cyc graphline I1 I2 thread work indep len circ',
  sheet:'S zgraph level param ng nl np unit ds vds IS1 IS2 sArea sMass phi flip projS dsg dslev fgraph join bdS stokes stex',
  volume:'revolve cyl cylvol cylbounds layer volume bodymass height dV triple flatV slicev cl multiply fxy',
  tetra:'tetra tetraex',cone:'cone',para:'para',sine:'sym odd cancel trig reduce period'
}))for(const id of ids.split(' ')) types[id]=kind;
const point=([x,y])=>x.toFixed(2)+','+y.toFixed(2);
const path=(d,opt='')=>'<path d="'+d+'" '+opt+'/>';
const loop=(fn,a=0,b=tau,n=60)=>'M'+Array.from({length:n+1},(_,i)=>point(fn(a+i*(b-a)/n))).join('L');
const line=(a,b,opt='')=>path('M'+point(a)+'L'+point(b),opt);
const arrow=(a,b,k=5)=>{
 const t=Math.atan2(b[1]-a[1],b[0]-a[0]),p=t1=>[b[0]-k*cos(t1),b[1]-k*sin(t1)];
 return line(a,b)+path('M'+point(p(t-Math.PI/4))+'L'+point(b)+'L'+point(p(t+Math.PI/4)),'fill="none"');
};
const oval=(rx,ry,x=0,y=0,attr='')=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" '+attr+'/>';
const disk='fill="currentColor" fill-opacity=".08"', hair='stroke-width="1" opacity=".62"', dash='stroke-dasharray="3 3" opacity=".62"';
function plot(id){
let s='',kind=types[id]||'integral';
if(kind==='source'||kind==='sink'){
 const sphere=!['F','div','source','sink'].includes(id);
 if(sphere){
  s+=oval(31,31,0,0,disk);
  for(const t of [-.72,-.42,0,.42,.72]){
   const r=31*sqrt(1-t*t);
   s+=path(loop(a=>[r*cos(a),28*t+9.6*sqrt(1-t*t)*sin(a)],0,pi),hair);
  }
  for(let r=0;r<30;r+=10)s+=oval(r+.1,31,0,0,hair);
  s+=path(loop(t=>[31*cos(t),9.6*sin(t)],pi,tau),dash);
 }
 for(let j=0;j<(sphere?6:10);j++){
  const t=tau*j/(sphere?6:10),p=r=>[r*cos(t),r*sin(t)];
  if(sphere&&['ballv','sphvol','sph','sphbounds','ball'].includes(id))continue;
  s+=kind==='sink'?arrow(p(36),p(8)):arrow(p(sphere?31:9),p(sphere?44:36));
 }
 if(['sph','sphvol','sphbounds'].includes(id))s+=arrow([0,0],[19,-24])+line([0,0],[19,8],dash)+line([19,8],[19,-24],dash);
 if(!sphere)s+=oval(2,2,0,0,'fill="currentColor"');
}else if(kind==='spin'){
 const diskShape=['green','bdD','planeCirc','rotcase','rotresult','closedL','circF','circ0','orient','rint'].includes(id);
 if(diskShape){
  const fn=t=>[38*cos(t)+3*cos(2*t),-27*sin(t)+3*sin(2*t)];
  s+=path(loop(fn)+'Z',disk);
  for(let i=-3;i<=3;i++){const x=i*7,l=28*sqrt(1-(x/37)**2);s+=line([x,-l*.78],[x,l*.78],hair)}
  for(let a of [.3,2.42,4.43])s+=arrow(fn(a-.17),fn(a),7.5);
  if(['rotresult','rotcase','rint'].includes(id))s+=arrow([-9,2],[4,-4])+arrow([8,4],[-3,13]);
 }else{
  for(let i=0;i<3;i++){
   const r=13+i*11,fn=t=>[r*cos(t),-r*sin(t)];
   s+=path(loop(fn,.23+i,5.94+i))+arrow(fn(5.85+i),fn(5.94+i));
  }
 }
}else if(kind==='sheet'){
 const plane=['stex','ng','unit','nl','level'].includes(id),F=(u,v)=>[33*u+13*v,13*v-7*u+(plane?0:10*u*u-7*v*v)-1];
 if(['projS','dsg','dslev','fgraph'].includes(id)){
  s+=path('M-46 19L20 6L46 27L-20 40Z',disk);
  for(const [u,v] of [[-1,1],[1,1],[-1,-1],[1,-1]])s+=line(F(u,v),[33*u+13*v,23-7*u+10*v],dash);
 }
 const contour=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]];
 let d='';
 for(let i=0;i<4;i++){const a=contour[i],b=contour[i+1];const l=loop(t=>F(a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t),0,1,18);d+=i?'L'+l.slice(1):l}
 s+=path(d+'Z',disk);
 for(let t=-.8;t<1;t+=.2){
  s+=path(loop(x=>F(x,t),-1,1,16),hair)+path(loop(x=>F(t,x),-1,1,16),hair)
 }
 if(!['sArea','sMass','IS1','ds'].includes(id))s+=arrow(F(0,0),id==='flip'?[7,35]:[-8,-37],7);
 if(['stokes','bdS'].includes(id))s+=arrow(F(.16,1),F(.46,1),6)+arrow(F(.15,-1),F(-.18,-1),6);
}else if(kind==='plane'){
 let rx=['ellipse','elarea','elcoords','ellbounds'].includes(id)?42:32,ry=rx>40?23:32;
 if(['sector','discA'].includes(id)){
  const b=id==='sector'?1.65:tau;
  s+=path(loop(a=>[35*cos(a),-35*sin(a)],0,b)+'L'+loop(a=>[17*cos(a),-17*sin(a)],b,0).slice(1)+'Z',disk);
 }else{
  s+=oval(rx,ry,0,0,disk);
  for(let j=-3;j<=3;j++){const a=j/4,b=sqrt(1-a*a);
   if(['circle','polar','circlebounds','elcoords'].includes(id))s+=line([0,0],[rx*cos(j*.88),-ry*sin(j*.88)],hair);
   else if(id==='xsec')s+=line([-rx*b,ry*a],[rx*b,ry*a],hair);
   else s+=line([rx*a,-ry*b],[rx*a,ry*b],hair);
  }
 }
 if(id==='ysec'||id==='xsec')s+=id==='ysec'?arrow([7,30],[7,-30]):arrow([-30,-7],[30,-7]);
}else if(kind==='fields'){
 for(let i=0;i<5;i++)s+=oval(9+i*8,6+i*5,0,0,'transform="rotate(-24)" '+(i===0?disk:hair));
 s+=arrow([7,-3],[39,-18],6);
}else if(kind==='vector'){
 s+=line([-38,24],[41,24],hair)+line([-25,36],[-25,-35],hair)+line([26,24],[26,-23],dash)+line([-25,-23],[26,-23],dash);
 s+=arrow([-25,24],[26,-23],8)+path('M-4 24Q-4 15 -10 10',hair);
 s+=oval(2.2,2.2,-25,24,'fill="currentColor"');
}else if(kind==='curve'){
 const fn=t=>[40*t,19*sin(3.35*t)-10*t];
 if(id==='circ')s+=oval(32,32)+line([0,0],[24,-21]);
 else if(id==='cyc')s+=path(loop(t=>[13*(t-sin(t)-pi),18*cos(t)],0,tau));
 else{s+=path(loop(fn,-1,1),'stroke-width="2.5"')+oval(2,2,...fn(-1),disk)+oval(2,2,...fn(1),disk);
  s+=id==='orient'?arrow(fn(.7),fn(.49)):arrow(fn(-.67),fn(-.46));}
}else if(kind==='volume'||kind==='cone'||kind==='para'){
 const rad=t=>kind==='cone'?t*32:kind==='para'?32*sqrt(t):30;
 for(let j=0;j<=6;j++){const t=j/6,r=rad(t);s+=oval(r,r*.33,0,54*(t-.5),j===0||j===6?disk:hair)}
 for(const p of [-1,1])s+=path(loop(t=>[p*rad(t),54*(t-.5)],0,1));
 if(kind==='volume')s+=line([0,-27],[0,27],dash)+arrow([0,0],[29,0]);
}else if(kind==='tetra'){
 s+=path('M-35 20L-8 -35L38 15L6 35Z M-8 -35L6 35',disk)+line([-35,20],[38,15],dash);
}else{
 const func=kind==='sine'?t=>-23*sin(t*.083):t=>-23+10*sin(t*.10)+.005*t*t;
 const y=kind==='sine'?0:22;
 s+=line([-46,y],[46,y],hair)+line([0,35],[0,-36],hair);
 for(let t=-35;t<=35;t+=7)s+=line([t,y],[t,func(t)],hair);
 s+=path(loop(t=>[t,func(t)],-40,40)+'L40 '+y+'H-40Z',disk);
}
return '<g stroke="currentColor" stroke-width="1.85" fill="none" stroke-linecap="round" stroke-linejoin="round">'+s+'</g>'
}
return {plot,types};
})();
