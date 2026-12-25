// Orthographic camera with a shared scale on the three coordinate axes.
window.PlotView=(canvas,get,save)=>{
 const g=canvas.getContext('2d',{alpha:false});
 let width=0,height=0,project,scale,raf=0;
 const drawLine=(a,b,color,w=1)=>{
  g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()
 };
 function arrow(a,b,color,w=2,k=6){
  drawLine(a,b,color,w);const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
  for(const a of [angle-Math.PI/4,angle+Math.PI/4])drawLine(b,[b[0]-k*Math.cos(a),b[1]-k*Math.sin(a)],color,w)
 }
 const font=size=>'500 '+size+'px "Atlas Mono","DejaVu Sans Mono",monospace';
 const text=(s,x,y,col='#514384',size=12)=>{g.font=font(size);g.fillStyle=col;g.fillText(s,x,y)};
 // Keep standalone curves, arrows and points readable on the cream background.
 const ink=({color,customColor})=>!customColor&&color==='#f6d781'?'#514384':color;
 // Use the lit face colour, including custom colours. The area spanned by
 // its projected diagonals shrinks at a grazing angle or on zooming out.
 function meshTone(rgb,[a,b,c,d]){
  const ux=c[0]-a[0],uy=c[1]-a[1],vx=d[0]-b[0],vy=d[1]-b[1];
  const size=Math.abs(ux*vy-uy*vx)/(Math.sqrt(ux*ux+uy*uy+vx*vx+vy*vy)||1);
  const detail=.2+.8*size/(size+2.6);
  const grey=.213*rgb[0]+.715*rgb[1]+.072*rgb[2];
  const depth=(.34+.13*(1-grey/255))*detail;
  const tone=rgb.map(v=>Math.round((v+(grey-v)*.34*detail)*(1-depth)));
  return 'rgb('+tone.join(',')+')'
 }
 function paint(){
  raf=0;
  if(!canvas.clientWidth||!canvas.clientHeight)return;
  const state=get(),{dim,extent:L,zoom,yaw,pitch,panX,panY,drawings}=state,tilted=dim===3;
  const dpr=Math.min(2,window.devicePixelRatio||1);
  width=canvas.clientWidth;height=canvas.clientHeight;
  if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr)}
  g.setTransform(dpr,0,0,dpr,0,0);
  g.fillStyle='#fff9df';g.fillRect(0,0,width,height);g.lineJoin='round';g.lineCap='round';
  scale=Math.min(width,height)*(tilted?.353:.432)/L*zoom;
  let cx=width*.5+panX,cy=height*.5+panY;
  const cs=Math.cos(yaw),sn=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  project=([x,y,z=0])=>{
   if(!tilted)return [cx+x*scale,cy-y*scale,z];
   const a=x*cs-y*sn,b=x*sn+y*cs;
   return [cx+scale*a,cy-scale*(b*sp+z*cp),z*sp-b*cp]
  };
  if(state.fitPoints?.length){
   let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
   for(const pt of state.fitPoints){
    const [x,y]=project(pt);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
   }
   const ratio=Math.min((width-80)/Math.max(1,x1-x0),(height-57)/Math.max(1,y1-y0))*zoom;
   if(ratio>0&&Number.isFinite(ratio)){
    cx-=((x0+x1)*.5-cx)*ratio;cy-=((y0+y1)*.5-cy)*ratio;scale*=ratio
   }
  }
  const major=Math.pow(10,Math.floor(Math.log10(L*.62))),step=[.2,.5,1,2,5,10].map(x=>major*x).find(h=>h>=L/5.2)||major;
  const axes=tilted?['x','y','z']:['x','y'],col=tilted?['#bc4c19','#514384','#214eeb']:['#101b30','#101b30'];
  if(state.grid){
   const occupied=tilted?[]:[[cx-15,cy+15,12]];
   g.font=font(12);
   for(let i=-Math.floor(L/step);i<=Math.floor(L/step);i++){
    const s=i*step;
    if(i===0)continue;
    for(let j=0;j<2;j++){
     const q=k=>project(j?[s,k]:[k,s]);
     drawLine(q(-L),q(L),'#dfd7bc');
     if(!state.axes||tilted&&i%2!==0)continue;
     const p=q(0),value=+s.toPrecision(4),w=g.measureText(value).width;
     const x=p[0]+(j?-w/2:5),y=p[1]+(j?16:-4);
     if(x<1||x+w>=width||y<12||y+3>height)continue;
     if(occupied.some(([a,b,d])=>Math.abs(y-b)<15&&x<a+d+4&&x+w+4>a))continue;
     occupied.push([x,y,w]);text(value,x,y)
    }
   }
  }
  if(state.axes){
   for(let j=0;j<axes.length;j++){
    const q=k=>{const p=[0,0,0];p[j]=k;return project(p)};
    arrow(q(-L*1.07),q(L*1.1),col[j],1.35,7);
    const p=q(1.13*L);text(axes[j],p[0]+4,p[1]+4,col[j],15);
   }
   if(!tilted)text('0',cx-13,cy+15);
  }
  const faces=[];
  for(const drawing of drawings){
   const {geo,color}=drawing;
   if(!geo)continue;
   const honey=color.toLowerCase()==='#f6d781';
   if(geo.flat.length){
    g.fillStyle=color;g.globalAlpha=ink(drawing)!==color?.75:.24;g.beginPath();
    for(const [x,y,h] of geo.flat){
     if(!tilted){
      const p=project([x-h/2,y+h/2]);g.rect(p[0],p[1],scale*h+.32,scale*h+.32)
     }else{
      const a=h*.53;const p=project([x-a,y-a]);g.moveTo(p[0],p[1]);
      for(const v of [[a,-a],[a,a],[-a,a]]){const r=project([x+v[0],y+v[1]]);g.lineTo(r[0],r[1])}
      g.closePath()
     }
    }
    g.fill();g.globalAlpha=1
   }
   const base=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
   const projected=new Map();
   for(const face of geo.faces){
    const pts=face.map(v=>{let p=projected.get(v);if(!p){p=project(v);projected.set(v,p)}return p});
    const a=face[0],u=face[1].map((v,i)=>v-a[i]),v=face[3].map((v,i)=>v-a[i]);
    const nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0];
    const l=Math.hypot(nx,ny,nz)||1,light=Math.abs((-.31*nx-.52*ny+.79*nz)/l);
    const shade=honey?.02+.34*light:.12+.57*light;
    const rgb=base.map(v=>Math.min(255,Math.round(v+(255-v)*shade)));
    const fill='rgb('+rgb.join(',')+')';
    faces.push({pts,d:pts.reduce((s,p)=>s+p[2],0),fill,edge:state.mesh?meshTone(rgb,pts):fill})
   }
  }
  faces.sort((a,b)=>a.d-b.d);
  for(const {pts,fill,edge} of faces){
   g.beginPath();g.moveTo(pts[0][0],pts[0][1]);
   for(let j=1;j<4;j++)g.lineTo(pts[j][0],pts[j][1]);g.closePath();
   g.fillStyle=fill;g.globalAlpha=state.opacity;g.fill();
   g.strokeStyle=edge;g.lineWidth=state.mesh?.88:1.05;g.stroke()
  }
  g.globalAlpha=1;
  for(const drawing of drawings){
   const {geo}=drawing,color=ink(drawing);
   if(!geo)continue;
   g.beginPath();
   for(const [a,b] of geo.lines){let A=project(a),B=project(b);g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1])}
   g.strokeStyle=color;g.lineWidth=geo.vertices?1.55:2.45;g.stroke();
   for(const [a,b,m]of geo.arrows){g.globalAlpha=.55+.4*Math.min(1,m);arrow(project(a),project(b),color,1.6,5)}
   g.globalAlpha=1;
   for(const p of geo.points){const a=project(p);g.beginPath();g.arc(a[0],a[1],5,0,Math.PI*2);g.fillStyle=color;g.fill();g.strokeStyle='white';g.lineWidth=1.7;g.stroke()}
  }
  if(state.cut&&window.Slice3D)Slice3D.paint({g,width,height,project,scale,state,cut:state.cut});
 }
 function draw(){if(!raf)raf=requestAnimationFrame(paint)}
 const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
 function zoomAt(f,x=width/2,y=height/2){
  const s=get(),k=clamp(s.zoom*f,.14,25),r=k/s.zoom;
  s.panX=(s.panX+width/2-x)*r+x-width/2;s.panY=(s.panY+height/2-y)*r+y-height/2;s.zoom=k;draw()
 }
 const fingers=new Map();
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY]);canvas.classList.add('moving')};
 const pair=()=>{const [a,b]=fingers.values();return Math.max(2,Math.hypot(a[0]-b[0],a[1]-b[1]))};
 canvas.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return;
  const prev=fingers.get(e.pointerId),s=get(),x=e.clientX-prev[0],y=e.clientY-prev[1],d=fingers.size===2?pair():0;
  fingers.set(e.pointerId,[e.clientX,e.clientY]);
  if(d){zoomAt(pair()/d);s.panX+=x/2;s.panY+=y/2}
  else if(s.dim===2||e.shiftKey||e.buttons===2||s.pan){s.panX+=x;s.panY+=y}
  else{s.yaw+=x*.009;s.pitch=clamp(s.pitch+y*.009,-1.56,1.56)}
  draw()
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{fingers.delete(e.pointerId);if(!fingers.size){canvas.classList.remove('moving');save()}};
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.addEventListener('wheel',e=>{e.preventDefault();const r=canvas.getBoundingClientRect();zoomAt(Math.exp(-clamp(e.deltaY,-200,200)*.00165),e.clientX-r.left,e.clientY-r.top);save()},{passive:false});
 new ResizeObserver(draw).observe(canvas);
 canvas.ownerDocument?.fonts?.ready.then(draw);
 return {draw,paint,zoomAt}
};
