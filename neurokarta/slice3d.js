// Overlay for PlotView. Only the section is sampled here, in intrinsic coordinates.
// One solution may be rendered at different camera angles or middle coordinates.
window.Slice3D=(()=>{
 'use strict';
 const {sin,cos,PI,hypot,abs,min,max}=Math;
 const blue='#25649c',orange='#cf561a',white='#ffffff';
 const cache=new WeakMap();
 const good=Number.isFinite;
 const intervals=arr=>(arr||[]).filter(([a,b])=>good(a)&&good(b)&&a<=b);
 const dist=(a,b)=>hypot(b[0]-a[0],b[1]-a[1]);
 const lerp=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
 const clamp=(x,a,b)=>min(b,max(a,x));
 function label(name,n){
  if(name==='θ'||name==='φ'){
   for(const d of [1,2,3,4,6,8,12]){
    const k=Math.round(d*n/PI);
    if(abs(k*PI/d-n)<1e-8)return name+' = '+(k===0?'0':(k<0?'−':'')+(abs(k)===1?'':abs(k))+'π'+(d>1?'/'+d:''))
   }
  }
  const v=abs(n)<1e-10?0:+n.toPrecision(4);
  return name+(abs(v-n)<1e-9?' = ':' ≈ ')+String(v).replace('.',',').replace('-','−')
 }
 function coordinates(mode,t){
  if(mode==='cyl')return (r,z)=>[r*cos(t),r*sin(t),z];
  if(mode==='sph')return (theta,r)=>[r*sin(theta)*cos(t),r*sin(theta)*sin(t),r*cos(theta)];
  const i='xyz'.indexOf(mode[0]),j='xyz'.indexOf(mode[1]),k='xyz'.indexOf(mode[2]);
  return (s,u)=>{const p=[];p[i]=t;p[j]=s;p[k]=u;return p}
 }
 function section(cut){
  const {solution,mode,t}=cut;
  const hit=cache.get(solution);
  if(hit&&hit.mode===mode&&hit.t===t)return hit;
  const point=coordinates(mode,t),ranges=intervals(cut.slices||solution.slice(t));
  const total=ranges.reduce((sum,[a,b])=>sum+b-a,0);
  const patches=[],edges=[],rulings=[];
  // Maintain separate ribbons where the section has holes. Never fill across a gap.
  function run(rows){
   if(!rows.length)return;
   const last=rows.length-1;
   for(let band=0;band<rows[0].spans.length;band++){
    const low=rows.map(({s,spans})=>point(s,spans[band][0]));
    const high=rows.map(({s,spans})=>point(s,spans[band][1]));
    patches.push(low.concat(high.slice().reverse()));
    edges.push(low,high)
   }
   if(last===0)end(rows[0].s,rows[0].spans)
  }
  // Cap only the exposed part of a ribbon at a change of topology.
  function end(s,spans,adjacent=[]){
   for(const [a,b]of spans){
    let start=a;
    for(const [otherLo,otherHi]of adjacent){
     if(otherHi<=start||otherLo>=b)continue;
     if(otherLo>start)edges.push([point(s,start),point(s,otherLo)]);
     start=max(start,otherHi)
    }
    if(b>start)edges.push([point(s,start),point(s,b)])
   }
  }
  for(const [a,b]of ranges){
   const size=(b-a)/(total||1),n=max(8,Math.ceil(size*(solution.approximate?54:112)));
   const sample=s=>({s,spans:intervals(solution.line(t,s))});
   const rows=[];
   // Cosine spacing resolves the steep tangent at the edge of a sphere.
   for(let i=0;i<=n;i++){
    const s=i===0?a:i===n?b:a+(b-a)*(.5-.5*cos(PI*i/n));
    let row=sample(s);
    if(!row.spans.length&&a!==b&&(i===0||i===n)){
     const interior=sample(s+(b-a)*(i?-1:1)*1e-8);
     row={s,spans:interior.spans}
    }
    const prev=rows.at(-1);
    if(prev&&prev.spans.length!==row.spans.length){
     // Refine the boundary of the hole without a division on the filled interior.
     let left=prev,right=row;
     for(let k=0;k<7;k++){
      const mid=sample((left.s+right.s)/2);
      if(mid.spans.length===left.spans.length)left=mid;else right=mid
     }
     const seam=(left.s+right.s)/2;
     rows.push({s:seam,spans:left.spans},{s:seam,spans:right.spans})
    }
    rows.push(row)
   }
   let start=0;
   for(let i=1;i<rows.length;i++){
    const prev=rows[i-1],row=rows[i];
    if(prev.spans.length!==row.spans.length){
     run(rows.slice(start,i));end(prev.s,prev.spans,row.spans);end(row.s,row.spans,prev.spans);start=i
    }
   }
   run(rows.slice(start));end(a,rows[0].spans);end(b,rows.at(-1).spans);
   const count=clamp(Math.floor(size*12),1,12);
   for(let i=1;i<count;i++){
    const s=a+(b-a)*i/count;
    for(const [lo,hi]of intervals(solution.line(t,s)))rulings.push([point(s,lo),point(s,hi)])
   }
  }
  const data={mode,t,point,patches,edges,rulings,ranges};
  cache.set(solution,data);
  return data
 }
 function paint({g,width,height,project,scale,state,cut}){
  if(!cut?.solution||!good(cut.t)||width<=0||height<=0)return;
  const {mode,t,s}=cut,{point,patches,edges,rulings,ranges}=section(cut);
  const names=mode==='sph'?'φθρ':mode==='cyl'?'φrz':mode;
  const arcs=mode==='sph'||mode==='cyl';
  const spans=good(s)?intervals(cut.lines||cut.solution.line(t,s)):[];
  const compact=min(width,height)<320;
  const pixel=compact?13:14;
  g.save();
  try{
   g.lineCap='round';g.lineJoin='round';g.setLineDash([]);
   function stroke(color,w,alpha=1){
    g.globalAlpha=alpha;g.strokeStyle=color;g.lineWidth=w;g.stroke();g.globalAlpha=1
   }
   function path(pts,close=false){
    if(pts.length<2)return;
    g.moveTo(pts[0][0],pts[0][1]);
    for(let i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);
    if(close)g.closePath()
   }
   function world(curves,close=false){
    g.beginPath();for(const curve of curves)path(curve.map(project),close)
   }
   function marker(p,color,r){
    g.beginPath();g.arc(p[0],p[1],r,0,PI*2);g.fillStyle=color;g.fill();stroke(white,1.8)
   }
   world(patches,true);g.fillStyle='rgba(72,145,220,.34)';g.fill('evenodd');
   if(state.mesh!==false){
    world(rulings);stroke(blue,1,.42)
   }
   world(edges);stroke(white,3.7,.82);stroke(blue,1.9);
   // Trace the two fixed coordinates before marking the integration segments.
   const origin=project([0,0,0]),base=project(point(0,0));
   const foot=good(s)?project(point(s,0)):base;
   g.beginPath();
   if(arcs){
    const r=min(state.extent*.21,52/scale);
    const arc=(u,fn)=>path(Array.from({length:49},(_,j)=>project(fn(u*j/48))));
    arc(t,u=>[r*cos(u),r*sin(u),0]);
    const limit=ranges.length?max(...ranges.map(v=>v[1])):0;
    const length=mode==='sph'?max(r,...spans.map(p=>p[1])):max(r,limit);
    path([origin,project([length*cos(t),length*sin(t),0])]);
    if(mode==='sph'&&good(s)){
     arc(s,u=>point(u,r*1.4));
     path([origin,project(point(s,length))])
    }
   }else path([origin,base,foot]);
   g.setLineDash([4,4]);stroke(blue,1.4,.92);g.setLineDash([]);
   if(dist(origin,base)>9)marker(base,blue,3.7);
   if(good(s)&&spans.length){
    const axisMin=min(0,spans[0][0]),axisMax=max(0,spans.at(-1)[1]);
    g.beginPath();path([project(point(s,axisMin)),project(point(s,axisMax))]);
    g.setLineDash([3,5]);stroke(orange,1.6,.82);g.setLineDash([]);
    if(!arcs&&dist(foot,base)>9)marker(foot,blue,3.5)
   }
   if(good(s)&&Array.isArray(cut.trial)&&cut.trial.length===2&&cut.trial.every(good)){
    const trial=cut.trial.map(n=>project(point(s,n)));
    g.beginPath();path(trial);stroke('#874bb0',10,.85);
    for(const p of trial)marker(p,'#874bb0',5.5)
   }
   const ends=[];
   for(const [lo,hi]of spans){
    const a=project(point(s,lo)),b=project(point(s,hi)),length=dist(a,b);
    g.beginPath();path([a,b]);stroke(white,7,.95);stroke(orange,4);
    if(length>44){
     const [x,y]=lerp(a,b,.55),dx=(b[0]-a[0])/length,dy=(b[1]-a[1])/length;
     g.beginPath();path([[x-6*dx-4*dy,y-6*dy+4*dx],[x,y],[x-6*dx+4*dy,y-6*dy-4*dx]]);
     stroke(white,4,.95);stroke(orange,2.5)
    }
    marker(a,orange,4.8);marker(b,orange,4.8);
    ends.push({p:a,other:b,value:lo});
    if(abs(hi-lo)>1e-10)ends.push({p:b,other:a,value:hi})
   }
   // Screen-space callouts stay readable while the camera rotates.
   const occupied=[[width-58,0,width,53],[width-60,height-139,width,height]];
   const overlaps=([x,y,X,Y],[a,b,A,B])=>x<A+3&&X>a-3&&y<B+3&&Y>b-3;
   g.font='500 '+pixel+'px "Atlas Mono","DejaVu Sans Mono",monospace';g.textBaseline='middle';g.textAlign='center';
   const h=pixel+11;
   function tag(x,y,w,text,color){
    g.beginPath();g.roundRect(x,y,w,h,6);g.fillStyle='rgba(255,255,255,.95)';g.fill();
    stroke(color,1,.24);g.fillStyle=color;g.fillText(text,x+w/2,y+h/2+.5);
    occupied.push([x,y,x+w,y+h])
   }
   const fixed=label(names[0],t)+(good(s)?' · '+label(names[1],s):'');
   const tagWidth=g.measureText(fixed).width+17;
   if(tagWidth+67<width)tag(10,10,tagWidth,fixed,blue);
   const marks=ends.map(({p:[x,y]})=>[x-4,y-4,x+4,y+4]);
   const count=compact?2:4;
   const labels=cut.practice?[]:ends.length<=count?ends:[ends[0],ends.at(-1)];
   for(const {p:[x,y],other:[u,v],value}of labels){
    if(x<0||x>width||y<0||y>height)continue;
    const text=label(names[2],value).replace(' = ',cut.solution.approximate?' ≈ ':' = ');
    const w=g.measureText(text).width+15;
    const dx=x-u,dy=y-v,mag=hypot(dx,dy)||1;
    let best=null;
    for(const [i,j]of [[1,0],[-1,0],[0,-1],[0,1],[1,-1],[-1,-1],[1,1],[-1,1]]){
     const a=x+i*(w/2+13)-w/2,b=y+j*(h/2+12)-h/2;
     if(a<5||a+w>width-5||b<5||b+h>height-5)continue;
     const box=[a,b,a+w,b+h];
     if(occupied.some(rect=>overlaps(rect,box))||marks.some(rect=>overlaps(rect,box)))continue;
     const score=(i*dx+j*dy)/(mag*hypot(i,j))+(i===1?.07:0);
     if(!best||score>best.score)best={a,b,score}
    }
    if(!best)continue;
    const {a,b}=best;
    const tip=[clamp(x,a+3,a+w-3),clamp(y,b+3,b+h-3)];
    g.beginPath();path([lerp([x,y],tip,.36),tip]);stroke(orange,1.25,.9);
    tag(a,b,w,text,'#a6410d')
   }
  }finally{g.restore()}
 }
 return {paint}
})();
