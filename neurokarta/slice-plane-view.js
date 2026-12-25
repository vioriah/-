// Draw the same intervals that contribute to the iterated integral.
window.PlaneDrawing=(canvas,onPick)=>{
 'use strict';
 const g=canvas.getContext('2d');
 const family=' "Atlas Mono","DejaVu Sans Mono",monospace';
 const tau=2*Math.PI,blue='#214eeb',rust='#bc4c19',outline='#514384';
 let last=null,model,transform,zoom=1,panX=0,panY=0,raf=0,grid=true,drag=null;
 const digits=n=>Number.isFinite(n)?String(+n.toFixed(3)).replace('.',',').replace('-','−'):'';
 const polar=(a,r)=>[r*Math.cos(a),r*Math.sin(a)];
 const cart=(mode,t,s)=>mode==='xy'?[t,s]:mode==='yx'?[s,t]:mode==='polar'?polar(t,s):polar(s,t);
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function prepare(solution,mode){
  const bbox=[0,0,0,0],paths=[];
  const push=p=>{if(!p.every(Number.isFinite))return;
   bbox[0]=Math.min(bbox[0],p[0]);bbox[1]=Math.max(bbox[1],p[0]);bbox[2]=Math.min(bbox[2],p[1]);bbox[3]=Math.max(bbox[3],p[1])
  };
  const total=solution.parts.at(-1).hi-solution.parts[0].lo;
  for(const part of solution.parts){
   const n=Math.max(22,Math.ceil((part.hi-part.lo)/total*380));
   for(const band of part.bands){
    const a=[],b=[];
    for(let i=0;i<=n;i++){
     const q=clamp((1-Math.cos(i*Math.PI/n))*.5,1e-8,1-1e-8),t=part.lo+(part.hi-part.lo)*q;
     const lo=band.lo(t),hi=band.hi(t);
     if(!Number.isFinite(lo+hi))continue;
     const p=cart(mode,t,lo),r=cart(mode,t,hi);
     push(p);push(r);a.push(p);b.push(r)
    }
    if(!a.length)continue;
    const bridge=(t,from,to)=>{
     if(mode!=='radial')return [];
     const v=band[from](t),w=band[to](t),num=Math.min(175,Math.ceil(Math.abs(v-w)*33));
     const ps=[];for(let j=1;j<num;j++){const p=cart(mode,t,v+(w-v)*j/num);ps.push(p);push(p)}
     return ps
    };
    paths.push({part,a,b,cap:bridge(part.hi-(part.hi-part.lo)*1e-8,'lo','hi'),base:bridge(part.lo+(part.hi-part.lo)*1e-8,'hi','lo')})
   }
  }
  return {paths,bbox}
 }
 function paint(){
  raf=0;if(!last||!canvas.clientWidth||!canvas.clientHeight)return;
  const {mode,solution,t,lines,part,trial}=last;
  const H=canvas.clientHeight,W=canvas.clientWidth,dpr=Math.min(2,window.devicePixelRatio||1),compact=H<290||W<480;
  if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr)}
  g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#fff9df';g.fillRect(0,0,W,H);g.lineCap='round';g.lineJoin='round';
  const [l,r,b,u]=model.bbox,dx=Math.max(1e-8,r-l),dy=Math.max(1e-8,u-b);
  const scale=zoom*Math.min((W-(compact?91:175))/dx,(H-(compact?73:107))/dy);
  if(!(scale>0&&Number.isFinite(scale)))return;
  const X=W/2-scale*(l+r)/2+panX,Y=H/2+scale*(b+u)/2+panY;
  transform={X,Y,scale};const p=([x,y])=>[X+x*scale,Y-y*scale];
  const path=(pts,color,w=1,dash=[],fill=null)=>{
   if(!pts.length)return;
   g.beginPath();g.setLineDash(dash);g.moveTo(...pts[0]);
   for(let j=1;j<pts.length;j++)g.lineTo(...pts[j]);
   if(fill){g.closePath();g.fillStyle=fill;g.fill()}
   if(color){g.lineWidth=w;g.strokeStyle=color;g.stroke()}
   g.setLineDash([])
  };
  const line=(a,b,c,w,d)=>path([a,b],c,w,d);
  function arc(r,lo,hi,col,w,d=[]){
   if(r<0||!(Number.isFinite(r+lo+hi)))return;
   g.beginPath();g.setLineDash(d);g.arc(X,Y,r*scale,-lo,-hi,true);g.lineWidth=w;g.strokeStyle=col;g.stroke();g.setLineDash([])
  }
  const text=(s,x,y,col=outline,font='13px'+family,align='center')=>{
   g.font=font;g.textAlign=align;g.textBaseline='middle';g.fillStyle=col;g.fillText(s,x,y)
  };
  function tag(str,x,y,col,side){
   const font='600 '+(compact?12:14)+'px'+family;g.font=font;
   const w=g.measureText(str).width+15,h=compact?21:25;
   x=clamp(x+side*(w/2+8),5+w/2,W-w/2-5);y=clamp(y,5+h/2,H-h/2-5);
   g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,6);g.fillStyle='#ffffffef';g.fill();
   g.lineWidth=1;g.strokeStyle=col+'4a';g.stroke();
   text(str,x,y+.35,col,font)
  }
  function dot(pt,col,size=4.8){
   g.beginPath();g.arc(...pt,size,0,tau);g.fillStyle=col;g.fill();g.strokeStyle='#fff';g.lineWidth=1.65;g.stroke()
  }
  const radial=mode==='radial',angle=mode==='polar',round=radial||angle,horizontal=mode==='yx';
  const unit=(compact?38:57)/scale,magnitude=10**Math.floor(Math.log10(unit)),step=[1,2,2.5,5,10].map(n=>n*magnitude).find(n=>n>=unit)||magnitude*10;
  const xl=Math.ceil(-X/(scale*step)),xh=Math.floor((W-X)/(scale*step)),yl=Math.ceil((Y-H)/(scale*step)),yh=Math.floor(Y/(scale*step));
  const outer=Math.max(...[[0,0],[0,H],[W,H],[W,0]].map(([x,y])=>Math.hypot(x-X,y-Y)))/scale;
  const axis='#51476f',pale='#dfd7bc',numfont=(compact?'12':'13')+'px'+family;
  if(grid){
   if(round){
    for(let i=1;i<=Math.min(200,outer/step);i++)arc(i*step,0,tau,pale,1);
    for(let i=0;i<12;i++)line([X,Y],p(polar(i*tau/12,outer)),pale,1);
   }else{
    for(let i=xl;i<=xh;i++)if(i)line([X+i*step*scale,0],[X+i*step*scale,H],pale);
    for(let i=yl;i<=yh;i++)if(i)line([0,Y-i*step*scale],[W,Y-i*step*scale],pale)
   }
  }
  for(const shape of model.paths){
   const {a,b,cap,base}=shape;
   const poly=[...a,...cap,...b.slice().reverse(),...base].map(p);
   path(poly,null,0,[],shape.part===part?'#f6d781dd':'#f6d78160');
   for(const pts of [a,b])path(pts.map(p),outline,compact?1.85:2.35);
   if(shape.part===solution.parts[0]||shape.part.lo!==solution.parts[solution.parts.indexOf(shape.part)-1]?.hi)path([b[0],...base,a[0]].map(p),outline,1.9);
   if(shape.part===solution.parts.at(-1)||shape.part.hi!==solution.parts[solution.parts.indexOf(shape.part)+1]?.lo)path([a.at(-1),...cap,b.at(-1)].map(p),outline,1.9);
  }
  line([0,Y],[W-10,Y],axis,1.1);line([X,H],[X,10],axis,1.1);
  path([[W-17,Y-3.5],[W-10,Y],[W-17,Y+3.5]],axis,1.5);
  path([[X-3.5,17],[X,10],[X+3.5,17]],axis,1.5);
  const labelFont='500 '+(compact?'16':'20')+'px'+family;
  text('x',W-18,Y-15,'#101b30',labelFont);text('y',X+15,16,'#101b30',labelFont);
  if(grid){
   text('0',X-12,Y+14,axis,numfont);
   const tick=n=>String(+n.toPrecision(5)).replace('.',',').replace('-','−');
   let right=0;
   for(let i=xl;i<=xh;i++){
    const x=X+i*scale*step;
    if(!i||x<12||x>W-33)continue;
    line([x,Y-3],[x,Y+3],axis);
    const value=tick(i*step),half=g.measureText(value).width/2;
    if(x-half<right+4||x+half>W-2||mode==='xy'&&Math.abs(x-X-scale*t)<32)continue;
    text(value,x,Y+16,axis,numfont);right=x+half
   }
   for(let i=yl;i<=yh;i++){
    const y=Y-i*step*scale;
    if(!i||y<25||y>H-11)continue;
    line([X-3,y],[X+3,y],axis);
    if(!horizontal||Math.abs(y-Y+scale*t)>20)text(tick(i*step),X-9,y,axis,numfont,'right')
   }
  }
  const ref=a=>p(cart(mode,a,0));
  if(solution.parts.length<15)for(const [i,section]of solution.parts.entries()){
   const n=section.lo;
   if(!round){
    line(ref(n),ref(section.hi),section===part?blue:'#769cf4',4);
    dot(ref(n),blue,3.7);dot(ref(section.hi),blue,3.7);
    if(i>0){
     const bands=solution.slice(n+(section.hi-n)*1e-5);
     for(const [lo,hi]of bands)line(p(cart(mode,n,lo)),p(cart(mode,n,hi)),'#8375ad',1.25,[4,4])
    }
   }else if(i>0&&angle)line([X,Y],p(polar(n,outer)),'#9689b2',1.1,[5,5]);
   else if(i>0)arc(n,0,tau,'#9689b2',1.1,[5,5])
  }
  if(angle){
   line([X,Y],p(polar(t,outer)),blue,1.45,[6,5]);
   const rad=(compact?24:40)/scale;
   arc(rad,0,t<0?t+tau:t,blue,1.85);
   const [x,y]=p(polar(t/2,rad*1.43));text('φ',x,y,blue,labelFont)
  }else if(radial){
   arc(t,0,tau,blue,1.45,[5,5]);line([X,Y],[X+t*scale,Y],blue,3.5);dot([X+t*scale,Y],blue)
  }else{
   const pt=ref(t);
   if(horizontal)line([0,pt[1]],[W,pt[1]],blue,1.4,[6,5]);
   else line([pt[0],0],[pt[0],H],blue,1.4,[6,5]);
   dot(pt,blue,5)
  }
  const inner={xy:'y',yx:'x',polar:'r',radial:'φ'}[mode];
  function segment(lo,hi,c,w){
   if(!Number.isFinite(lo+hi))return;
   const a=p(cart(mode,t,lo)),b=p(cart(mode,t,hi));
   if(radial)arc(t,lo,hi,c,w);else line(a,b,c,w);
   dot(a,c,5.5);dot(b,c,5.5)
  }
  if(trial)segment(...trial,'#874bb0',9);
  for(const [lo,hi]of lines)segment(lo,hi,rust,compact?3.8:5);
  if(lines.length<=3&&!last.practice){
   for(const [lo,hi]of lines){
    if(!Number.isFinite(lo+hi))continue;
    const a=p(cart(mode,t,lo)),b=p(cart(mode,t,hi)),gap=Math.hypot(a[0]-b[0],a[1]-b[1]);
    const horiz=horizontal||angle&&Math.abs(Math.cos(t))>.76;
    [lo,hi].forEach((v,i)=>{
     if(gap<1&&i===1)return;
     const [x,y]=i?b:a,side=i?1:-1;
     const str=(lines.length===1&&!compact?inner+' = ':'')+digits(v);
     const dx=horiz&&gap<70?side*20:0,dy=horiz?side*21:(gap<24?side*12:0);
     tag(str,x+dx,y+dy,rust,horiz?0:side)
    })
   }
  }
 }
 function draw(){if(!raf)raf=requestAnimationFrame(paint)}
 function update(data){
  if(!last||last.solution!==data.solution){
   model=prepare(data.solution,data.mode);zoom=1;panX=panY=0
  }
  last=data;draw()
 }
 function pick(e){
  if(!transform||!last)return;
  const {X,Y,scale}=transform,b=canvas.getBoundingClientRect(),x=(e.clientX-b.left-X)/scale,y=(Y-e.clientY+b.top)/scale;
  let v={xy:x,yx:y,polar:Math.atan2(y,x),radial:Math.hypot(x,y)}[last.mode];
  if(last.mode==='polar'){
   const parts=last.solution.parts,mid=(parts[0].lo+parts.at(-1).hi)/2;
   v+=Math.round((mid-v)/tau)*tau
  }
  onPick(v)
 }
 canvas.onpointerdown=e=>{if(!last)return;canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,pan:e.shiftKey||e.button===2};if(!drag.pan)pick(e)};
 canvas.onpointermove=e=>{
  if(!drag)return;
  if(drag.pan){panX+=e.clientX-drag.x;panY+=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;draw()}
  else pick(e)
 };
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null;
 const scaleBy=f=>{zoom=clamp(zoom*f,.35,16);draw()};
 canvas.addEventListener('wheel',e=>{e.preventDefault();scaleBy(Math.exp(clamp(-e.deltaY,-180,180)*.0017))},{passive:false});
 new ResizeObserver(draw).observe(canvas);
 canvas.ownerDocument?.fonts?.ready.then(draw);
 return {update,paint,scaleBy,
  camera:()=>({zoom,panX,panY}),
  restore:view=>{({zoom,panX,panY}=view);draw()},
  grid:flag=>{grid=flag;draw()},home:()=>{zoom=1;panX=panY=0;draw()}}
};
