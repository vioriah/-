// Bounds for solids. A mode lists the coordinates from outermost to innermost.
// Work in actual coordinates throughout. Angles are in radians.
window.SolidSections=(()=>{
'use strict';
const PI=Math.PI,TAU=2*PI,xyz='xyz',eps=1e-10,abs=Math.abs;
const small=x=>abs(x)<eps;
const clean=x=>small(x)?0:x;
const sqrt=x=>Math.sqrt(Math.max(0,x));
const nums=x=>Number(x.toPrecision(8)).toString().replace(/e([+-]?\d+)/,'\\cdot 10^{$1}');
function tex(x){
 if(abs(x)<1e-12)return '0';
 if(x<0)return '-'+tex(-x);
 if(x>1e-5&&x<1e7){
  for(const [v,token] of [[1,''],[PI,'\\pi']]){
   for(let d=1;d<=24;d++){
    const k=Math.round(d*x/v);
    if(k&&abs(k*v/d-x)<1e-10){
     const numerator=(k===1&&token?'':k)+token;
     return d===1?numerator:'\\frac{'+numerator+'}{'+d+'}';
    }
   }
  }
  for(let d=1;d<=12;d++){
   const k=Math.round(d*d*x*x);
   if(k>0&&k<1000&&abs(Math.sqrt(k)/d-x)<1e-10){
    const n='\\sqrt{'+k+'}';
    return d===1?n:'\\frac{'+n+'}{'+d+'}';
   }
  }
 }
 return nums(x)
}
function sum(items){
 let text='';
 for(const [a,v] of items){
  if(small(a))continue;
  text+=(a<0?'-':text?'+':'')+(small(abs(a)-1)&&v?'':tex(abs(a)))+v
 }
 return text||'0'
}
function maxmin(type,terms){
 const values=[...new Set(terms)];
 return values.length===1?values[0]:'\\'+type+'\\left\\{'+values.join(',\\,')+'\\right\\}';
}
const constant=a=>({lo:()=>a[0],hi:()=>a[1],loTex:tex(a[0]),hiTex:tex(a[1])});
const part=(lo,hi,bands)=>({lo,hi,loTex:tex(lo),hiTex:tex(hi),bands});
function merge(bounds){
 const out=[];
 for(const [a,b] of bounds.filter(p=>p.every(Number.isFinite)&&p[0]<=p[1]+eps).sort((p,q)=>p[0]-q[0])){
  const p=out.at(-1);
  if(p&&a<=p[1]+eps)p[1]=Math.max(b,p[1]);
  else out.push([a,Math.max(a,b)])
 }
 return out
}
function analytic(parts){
 const bands=t=>parts.filter(p=>p.lo<=t+eps&&t<=p.hi+eps).flatMap(p=>p.bands);
 const ranges=(segments,t,s)=>merge(segments.map(b=>[b.lo(t,s),b.hi(t,s)]));
 return {parts,slice:t=>ranges(bands(t),t),line:(t,s)=>ranges(bands(t).filter(b=>b.lo(t)<=s+eps&&s<=b.hi(t)+eps).flatMap(b=>b.inner),t,s),clipped:false,approximate:false}
}
// Expand scalar polynomials through degree two. Unsupported syntax takes the
// numerical path, never infer an analytic formula from a few function values.
const names=['','x','y','z','xx','yy','zz','xy','xz','yz'];
const zero=()=>Array(10).fill(0);
const add=(p,q,m=1)=>p.map((v,k)=>v+m*q[k]);
const scale=(p,m)=>p.map(v=>v*m);
function polynomial(src,params){
 const fail=()=>{throw new Error('Не полином')};
 function product(a,b){
  const r=zero();
  for(let j=0;j<10;j++)if(a[j])for(let k=0;k<10;k++)if(b[k]){
   const z=names.indexOf([...names[j]+names[k]].sort().join(''));
   if(z<0)fail();r[z]+=a[j]*b[k]
  }
  return r
 }
 let i=0;
 function expr(rank=0){
  let a=zero();
  const c=src[i],v=src.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[Ee][+-]?\d+)?/);
  if(v){a[0]=+v[0];i+=v[0].length}
  else if(c==='('){i++;a=expr();if(src[i++]!==')')fail()}
  else if(c==='-'||c==='+'){i++;a=scale(expr(3),c==='-'?-1:1)}
  else if(c&&xyz.includes(c)){a[xyz.indexOf(c)+1]=1;i++}
  else if(src.startsWith('pi',i)){i+=2;a[0]=PI}
  else if(c==='e'){i++;a[0]=Math.E}
  else if(Object.hasOwn(params,c)){a[0]=params[c];i++}
  else fail();
  while(i<src.length&&src[i]!==')'){
   const op=src[i],prec=op==='^'?4:op==='+'||op==='-'?1:2;
   if(prec<rank)break;
   if('+-*/^'.includes(op))i++;
   const b=expr(prec+(op==='^'?0:1));
   if(op==='+'||op==='-')a=add(a,b,op==='-'?-1:1);
   else if(op==='/'){if(!b[0]||b.slice(1).some(Boolean))fail();a=scale(a,1/b[0])}
   else if(op==='^'){
    if(b.slice(1).some(Boolean))fail();
    if(!a.slice(1).some(Boolean))a[0]=a[0]**b[0];
    else if(b[0]===2)a=product(a,a);
    else if(b[0]!==1)fail()
   }else a=product(a,b)
  }
  return a
 }
 const p=expr();
 if(i!==src.length||!p.every(Number.isFinite))fail();
 return p
}
function expand(source,params){
 const rows=[];
 const cleanSource=source.replace(/\s+/g,'').replaceAll('π','pi').replaceAll('²','^2').replaceAll('³','^3').replace(/[−–]/g,'-').replace(/[·×⋅]/g,'*').replaceAll('÷','/').replaceAll('≤','<=').replaceAll('≥','>=').replace(/[хХ]/g,'x').replace(/[уУ]/g,'y').replaceAll('**','^').replaceAll('&&',';').replaceAll('√','sqrt');
 // The two canonical square root bounds can be squared with their sign restrictions.
 const checks=[];
 for(const cond of cleanSource.split(';')){
  const tokens=cond.split(/(<=?|>=?)/);
  for(let j=0;j+2<tokens.length;j+=2){
   let l=tokens[j],r=tokens[j+2];
   if(tokens[j+1].startsWith('>'))[l,r]=[r,l];
   if(l==='sqrt(x^2+y^2)'&&r==='z'){rows.push(polynomial('-z',params));l='x^2+y^2';r='z^2'}
   else if(l==='z'&&r.startsWith('sqrt(')&&r.endsWith(')')){
    checks.push('z');l='z^2';r=r.slice(5,-1)
   }
   let a=add(polynomial(l,params),polynomial(r,params),-1);
   const k=Math.max(...a.map(abs));
   if(k>0)rows.push(scale(a,1/k))
  }
 }
 if(checks.length&&!rows.some(p=>p[0]>=0&&p[3]<0&&p.slice(1).every((v,i)=>i===2||v===0)))return null;
 return rows.length?rows:null
}
// Project a polytope by comparing every lower bound with every upper bound.
// After a per-axis shift or square this also handles many curved solids.
function eliminate(rows){
 let plus=[],minus=[],remaining=[];
 for(const row of rows){
  const c=row.at(-1),rest=row.slice(0,-1);
  if(small(c))remaining.push(rest);
  else(c<0?minus:plus).push(scale(rest,-1/c).map(clean))
 }
 if(!minus.length||!plus.length||minus.length*plus.length>900)return null;
 for(const l of minus)for(const h of plus)remaining.push(add(l,h,-1));
 const unique=new Map();
 for(const row of remaining){
  const m=Math.max(0,...row.slice(1).map(abs));
  if(small(m)){if(row[0]>eps)return null;continue}
  const reduced=scale(row,1/m).map(clean),key=reduced.slice(1).map(v=>v.toPrecision(12)).join(',');
  if(!unique.has(key)||reduced[0]>unique.get(key)[0])unique.set(key,reduced)
 }
 return {remaining:[...unique.values()],minus,plus}
}
function project(rows){
 const levels=[];
 while(rows.length&&rows[0].length>1){
  const r=eliminate(rows);
  if(!r)return null;
  levels.unshift(r);rows=r.remaining
 }
 if(levels.length!==3)return null;
 return levels
}
function univariate(row){
 const ind=[];
 for(let i=0;i<3;i++)if(row[i+1]||row[i+4])ind.push(i);
 return ind.length===1?ind[0]:-1
}
const linearAxis=(name)=>({name,square:false,change:n=>n});
const squareAxis=(name,c=0)=>({name:c?'('+name+(c<0?'+':'-')+tex(abs(c))+')^2':name+'^2',square:true,c,neg:true,pos:true,change:n=>(n-c)**2});
function axisSystem(rows){
 const axes=[],after=[];
 const pending=rows.slice();
 for(let i=0;i<3;i++){
  const q=rows.find(r=>r[i+4]);
  if(!q){axes.push(linearAxis(xyz[i]));continue}
  const c=clean(-q[i+1]/(2*q[i+4])),axis=squareAxis(xyz[i],c);
  let low=-Infinity,high=Infinity;
  for(let k=pending.length-1;k>=0;k--){
   const p=pending[k];
   if(!p[i+4]&&univariate(p)===i){
    const bound=-p[0]/p[i+1];
    if(p[i+1]>0)high=Math.min(high,bound);else low=Math.max(low,bound);
    pending.splice(k,1);
   }else if(!small(p[i+1]+2*c*p[i+4]))return null
  }
  if(low>=high)return null;
  if(low>=c-eps)axis.neg=false;
  if(high<=c+eps)axis.pos=false;
  if(axis.neg&&axis.pos&&!(low===-Infinity&&high===Infinity)&&!small(low+high-2*c))return null;
  axes.push(axis);
  const a=Math.max(0,low-c,c-high),b=Math.max(c-low,high-c);
  const lower=[a*a,0,0,0];lower[i+1]=-1;after.push(lower);
  if(Number.isFinite(b)){const upper=[-b*b,0,0,0];upper[i+1]=1;after.push(upper)}
 }
 for(const p of pending){
  const row=[p[0]];
  for(let i=0;i<3;i++){
   if(axes[i].square){row[0]-=p[i+4]*axes[i].c**2;row.push(p[i+4])}
   else row.push(p[i+1])
  }
  after.push(row)
 }
 return {axes,rows:after}
}
function intervals(level,axis,prev){
 const bound=(terms,isLower)=>{
  if(terms.length>1){
   const signs=prev.map(a=>a.square||a.name==='\\varphi');
   terms=terms.filter((p,i)=>!terms.some((v,j)=>{
    if(i===j)return false;
    const dif=add(p,v,-1);
    if(dif.every(small))return j<i;
    return dif.every((c,k)=>small(c)||((!k||signs[k-1])&&(isLower?c<0:c>0)))
   }))
  }
  const type=isLower?'max':'min';
  const text=terms.map(a=>sum(a.map((v,k)=>[v,k?prev[k-1].name:''])));
  const evalAt=(t,s)=>{
   let a=isLower?-Infinity:Infinity;
   for(const p of terms){
    let v=p[0];
    if(p.length>1)v+=p[1]*prev[0].change(t);
    if(p.length>2)v+=p[2]*prev[1].change(s,t);
    a=isLower?Math.max(a,v):Math.min(a,v)
   }
   return a
  };
  return {evaluate:evalAt,text:maxmin(type,text)}
 };
 const L=bound(level.minus,true),U=bound(level.plus,false);
 if(!axis.square)return [{lo:L.evaluate,hi:U.evaluate,loTex:L.text,hiTex:U.text}];
 const c=axis.c;
 function branch(a,sign){
  const x=(t,s)=>c+sign*sqrt(a.evaluate(t,s));
  let label=(c?tex(c):'')+(sign===-1?'-':c?'+':'')+'\\sqrt{'+a.text+'}';
  if(a.text==='0')label=tex(c);
  else if(a.text==='r^2'&&!c)label=sign===1?'r':'-r';
  else if(/^-?\d+(\.\d+)?$/.test(a.text))label=tex(x(0,0));
  return [x,label]
 }
 function band(a,b){
  return {lo:a[0],hi:b[0],loTex:a[1],hiTex:b[1]}
 }
 if(axis.neg&&axis.pos&&L.text==='0')return [band(branch(U,-1),branch(U,1))];
 const intervals=[];
 if(axis.neg)intervals.push(band(branch(U,-1),branch(L,-1)));
 if(axis.pos)intervals.push(band(branch(L,1),branch(U,1)));
 return intervals
}
function cartesian(sys,mode){
 const order=[...mode].map(c=>xyz.indexOf(c)),axes=order.map(i=>sys.axes[i]);
 const levels=project(sys.rows.map(row=>[row[0],...order.map(i=>row[i+1])]));
 if(!levels)return null;
 const [outer,middle,inner]=levels.map((l,i)=>intervals(l,axes[i],axes.slice(0,i)));
 const bands=middle.map(b=>({...b,inner}));
 const parts=outer.filter(p=>p.hi()-p.lo()>eps).map(p=>part(p.lo(),p.hi(),bands));
 return parts.length?analytic(parts):null
}
// Angular half-planes in the xy plane. Rejoin intervals straddling φ = 0.
function angles(conditions){
 if(!conditions.length)return [[0,TAU]];
 const cuts=[0,TAU];
 for(const [a,b] of conditions)for(const s of [-1,1])cuts.push((Math.atan2(b,a)+s*PI/2+TAU)%TAU);
 cuts.sort((a,b)=>a-b);
 const spans=[];
 for(let i=1;i<cuts.length;i++){
  const t=(cuts[i-1]+cuts[i])/2;
  if(cuts[i]-cuts[i-1]>eps&&conditions.every(([a,b])=>a*Math.cos(t)+b*Math.sin(t)<=eps))spans.push([cuts[i-1],cuts[i]])
 }
 const all=merge(spans);
 if(all.length>1&&small(all[0][0])&&small(all.at(-1)[1]-TAU))all[0][0]=all.pop()[0]-TAU;
 return all
}
const cos='\\cos\\varphi',sin='\\sin\\varphi',ct='\\cos\\theta',st='\\sin\\theta';
function cylindrical(sys){
 if(!sys||!sys.axes.slice(0,2).every(a=>a.square&&small(a.c)))return null;
 let ratio=null;
 const reduced=[[0,-1,0,0],[-TAU,1,0,0],[0,0,-1,0]];
 for(const [c,x,y,z] of sys.rows){
  if(small(c)&&small(z)&&x<=0&&y<=0)continue;
  if(!small(x)||!small(y)){
   if(x*y<=0||ratio!==null&&!small(y-ratio*x))return null;
   ratio=y/x
  }
  reduced.push([c,0,x,z])
 }
 const levels=project(reduced);
 if(!levels||!ratio)return null;
 const plane=[];
 for(let i=0;i<2;i++){
  const {neg,pos}=sys.axes[i];
  if(!neg)plane.push(i?[0,-1]:[-1,0]);
  if(!pos)plane.push(i?[0,1]:[1,0])
 }
 const r=squareAxis('r'),phi=linearAxis('\\varphi'),axis=sys.axes[2];r.neg=false;
 const middle=intervals(levels[1],r,[phi]);
 if(!small(ratio-1)){
  const factor=t=>Math.cos(t)**2+ratio*Math.sin(t)**2;
  const label='\\cos^2\\varphi+'+tex(ratio)+'\\sin^2\\varphi';
  const a=middle[0];
  for(const key of ['lo','hi'])if(a[key+'Tex']!=='0'){
   const f=a[key];a[key]=t=>f(t)/sqrt(factor(t));
   a[key+'Tex']='\\frac{'+a[key+'Tex']+'}{\\sqrt{'+label+'}}'
  }
  r.name='r^2('+label+')';r.change=(v,t)=>factor(t)*v*v
 }
 const inner=intervals(levels[2],axis,[phi,r]);
 const bands=middle.map(b=>({...b,inner}));
 const parts=angles(plane).map(([l,h])=>part(l,h,bands));
 return parts.length?analytic(parts):null
}
function linearCylinder(rows,bounded){
 if(!bounded||rows.some(r=>r.slice(4).some(Boolean)))return null;
 const plane=[],up=[],gauge=[];let minZ=-Infinity;
 for(const [a,x,y,z] of rows){
  if(!z&&!a){plane.push([x,y]);continue}
  if(z<0&&!x&&!y){minZ=Math.max(minZ,-a/z);continue}
  if(z<0||a>=0)return null;
  const g=(t,k)=>k*(x*Math.cos(t)+y*Math.sin(t));
  if(x||y)gauge.push({val:t=>g(t,-1/a),text:sum([[-x/a,cos],[-y/a,sin]])});
  if(z)up.push({val:(t,s)=>-a/z-g(t,s/z),text:sum([[-a/z,''],[-x/z,'r'+cos],[-y/z,'r'+sin]])});
 }
 if(!up.length||!gauge.length||!Number.isFinite(minZ)||(!small(minZ)&&rows.some(r=>r[3]&&(r[1]||r[2]))))return null;
 const upper=t=>1/Math.max(...gauge.map(g=>g.val(t)));
 const z={lo:()=>minZ,hi:(t,s)=>Math.min(...up.map(f=>f.val(t,s))),loTex:tex(minZ),hiTex:maxmin('min',up.map(f=>f.text))};
 const r={lo:()=>0,hi:upper,loTex:'0',hiTex:'\\frac{1}{'+maxmin('max',gauge.map(g=>g.text))+'}',inner:[z]};
 const parts=angles(plane).map(([l,h])=>part(l,h,[r]));
 return parts.length?analytic(parts):null
}
// A ray from the origin cuts a star-shaped body at its first exit.
// Work with the inverse radius so grazing rays never require division by zero.
function spherical(rows,bounded){
 const plane=[],upper=[];let sectors=[[0,PI]],lower=0,closed=false;
 const cut=list=>{sectors=merge(sectors.flatMap(([l,h])=>list.map(([a,b])=>[Math.max(l,a),Math.min(h,b)]))).filter(([a,b])=>b-a>eps)};
 for(const [a,x,y,z,X,Y,Z] of rows){
  if(!x&&!y&&!z&&small(X-Y)&&small(Y-Z)&&X<0&&a>0){
   lower=Math.max(lower,sqrt(-a/X));continue
  }
  if(a>0)return null;
  if(!a&&!x&&!y&&!z&&small(X-Y)&&X*Z<0){
   const angle=Math.atan(sqrt(-Z/X));
   cut(X>0?[[0,angle],[PI-angle,PI]]:[[angle,PI-angle]]);continue
  }
  if(!a&&!X&&!Y&&!Z){
   if(!z){plane.push([x,y]);continue}
   if(x||y)return null;
   cut(z<0?[[0,PI/2]]:[[PI/2,PI]]);continue
  }
  if(!a&&z&&!x&&!y&&X>0&&small(X-Y)&&Z>=0){
   cut(z<0?[[0,PI/2]]:[[PI/2,PI]]);
   if(small(X-Z)){
    closed=true;upper.push({val:(t,s)=>-z/X*Math.cos(s),text:sum([[-z/X,ct]])});continue
   }
   const q=sum([[X,'\\sin^2\\theta'],[Z,'\\cos^2\\theta']]);
   upper.push({val:(t,s)=>-z*Math.cos(s)/(X*Math.sin(s)**2+Z*Math.cos(s)**2),
    text:'\\frac{'+sum([[-z,ct]])+'}{'+q+'}'});
   continue
  }
  if(a>=0||Math.min(X,Y,Z)<0)return null;
  const lin=(x||y||z)?sum([[-x/a,st+cos],[-y/a,st+sin],[-z/a,ct]]):null;
  const L=(t,s)=>-((x*Math.cos(t)+y*Math.sin(t))*Math.sin(s)+z*Math.cos(s))/a;
  if(!X&&!Y&&!Z){
   const single=(!x&&!y&&z>0)?'\\frac{'+tex(-a/z)+'}{'+ct+'}':null;
   upper.push({g:L,inv:lin,single});continue
  }
  if(X>0&&Y>0&&Z>0)closed=true;
  const quad=(t,s)=>-((X*Math.cos(t)**2+Y*Math.sin(t)**2)*Math.sin(s)**2+Z*Math.cos(s)**2)/a;
  const Q=small(X-Y)&&small(Y-Z)?tex(-X/a):small(X-Y)?sum([[-X/a,'\\sin^2\\theta'],[-Z/a,'\\cos^2\\theta']]):
    sum([[-X/a,'\\sin^2\\theta\\cos^2\\varphi'],[-Y/a,'\\sin^2\\theta\\sin^2\\varphi'],[-Z/a,'\\cos^2\\theta']]);
  if(lin){
   upper.push({g:(t,s)=>.5*(L(t,s)+sqrt(L(t,s)**2+4*quad(t,s))),
    inv:'\\frac{'+lin+'+\\sqrt{('+lin+')^2+4('+Q+')}}{2}'});
  }else if(small(X-Y)&&small(Y-Z)){
   const radius=sqrt(-a/X);upper.push({g:()=>1/radius,inv:tex(1/radius),single:tex(radius),radius});
  }else if(small(X-Y)&&!Z){
   upper.push({g:(t,s)=>sqrt(-X/a)*Math.sin(s),inv:sum([[sqrt(-X/a),st]])})
  }else upper.push({g:(t,s)=>sqrt(quad(t,s)),inv:'\\sqrt{'+Q+'}'})
 }
 if(!upper.length||!sectors.length||!(bounded||closed))return null;
 if(lower&&upper.some(g=>!g.radius||g.radius<=lower))return null;
 const inverse=upper.filter(g=>g.g);
 const direct=upper.filter(g=>g.val);
 if(inverse.length)direct.push({
   val:(t,s)=>1/Math.max(0,...inverse.map(f=>f.g(t,s))),
   text:inverse.length===1&&inverse[0].single?inverse[0].single:'\\frac{1}{'+maxmin('max',inverse.map(g=>g.inv))+'}'
 });
 const rho={lo:()=>lower,hi:(t,s)=>Math.min(...direct.map(f=>f.val(t,s))),loTex:tex(lower),hiTex:maxmin('min',direct.map(g=>g.text))};
 const bands=sectors.map(v=>({...constant(v),inner:[rho]}));
 const parts=angles(plane).map(([l,h])=>part(l,h,bands));
 return parts.length?analytic(parts):null
}
// Overlapping balls on the z-axis and a ball cut by the cone r <= z.
// Project their circle of intersection before solving for z.
function axial(rows,mode){
 const balls=rows.filter(([a,x,y,z,X,Y,Z])=>!x&&!y&&X>0&&small(X-Y)&&small(Y-Z));
 const data=balls.map(([a,x,y,z,X])=>{const c=-z/(2*X);return {c,r2:c*c-a/X}}).sort((p,q)=>p.c-q.c);
 let l,h,rad,fromCone=false;
 if(rows.length===2&&balls.length===2){
  [l,h]=data;
  if(!small(l.r2-h.r2))return null;
  rad=l.r2-((h.c-l.c)/2)**2
 }else if(rows.length===3&&balls.length===1&&rows.some(([a,x,y,z,X,Y,Z])=>!a&&!x&&!y&&!z&&X>0&&small(X-Y)&&small(X+Z))
   &&rows.some(p=>!p[0]&&univariate(p)===2&&p[3]<0&&!p[6])){
  l=data[0];if(l.c<=0||!small(l.r2-l.c**2))return null;
  fromCone=true;rad=l.r2
 }else return null;
 if(!(rad>0))return null;
 // With z outside, two horizontal disk families meet in the seam
 // z = (c1+c2)/2 (or z = radius for the cone).
 if(mode[0]==='z'||mode[1]==='z'){
  const top=sqrt(l.r2),center=fromCone?l.c:(h.c+l.c)/2;
  const x=mode[0]==='z'?mode[1]:mode[0];
  function section(ball){
   const rad=z=>ball?ball.r2-(z-ball.c)**2:z*z;
   const shift=ball?.c;
   const label=ball?tex(ball.r2)+'-'+(shift?'(z'+(shift>0?'-':'+')+tex(abs(shift))+')':'z')+'^2':'z^2';
   const half=z=>sqrt(rad(z));
   const widthLabel=ball?'\\sqrt{'+label+'}':'z';
   const final=(t,s)=>mode[0]==='z'?sqrt(rad(t)-s*s):sqrt(rad(s)-t*t);
   const finalLabel='\\sqrt{'+label+'-'+x+'^2}';
   const inner=[{lo:(t,s)=>-final(t,s),hi:final,loTex:'-'+finalLabel,hiTex:finalLabel}];
   return {lo:t=>-half(t),hi:half,loTex:'-'+widthLabel,hiTex:widthLabel,inner}
  }
  const low=section(h),high=section(l);
  if(mode[0]==='z')return analytic([part(fromCone?0:h.c-top,center,[low]),part(center,l.c+top,[high])]);
  const w='\\sqrt{'+tex(l.r2)+'-'+x+'^2}';
  const first={...low,lo:fromCone?t=>abs(t):t=>h.c-sqrt(l.r2-t*t),hi:()=>center,loTex:fromCone?'|'+x+'|':(h.c?tex(h.c):'')+'-'+w,hiTex:tex(center)};
  const second={...high,lo:()=>center,hi:t=>l.c+sqrt(l.r2-t*t),loTex:tex(center),hiTex:(l.c?tex(l.c)+'+':'')+w};
  return analytic([part(-sqrt(rad),sqrt(rad),[first,second])])
 }
 const cyl=mode==='cyl',u=mode[0],v=mode[1],x=cyl?'r^2':u+'^2+'+v+'^2';
 const width=t=>sqrt(rad-t*t);
 const mid=cyl?constant([0,sqrt(rad)]):{lo:t=>-width(t),hi:width,loTex:'-\\sqrt{'+tex(rad)+'-'+u+'^2}',hiTex:'\\sqrt{'+tex(rad)+'-'+u+'^2}'};
 const r2=(t,s)=>cyl?s*s:t*t+s*s,root='\\sqrt{'+tex(l.r2)+'-'+x.replace('+','-')+'}';
 const last={lo:fromCone?(t,s)=>sqrt(r2(t,s)):(t,s)=>h.c-sqrt(h.r2-r2(t,s)),hi:(t,s)=>l.c+sqrt(l.r2-r2(t,s)),
  loTex:fromCone?(cyl?'r':'\\sqrt{'+x+'}'):(h.c?tex(h.c):'')+'-'+root,hiTex:(l.c?tex(l.c)+'+':'')+root};
 return analytic([part(cyl?0:-sqrt(rad),cyl?TAU:sqrt(rad),[{...mid,inner:[last]}])])
}
function exact(rows,mode){
 if(!rows||rows.some(p=>p.slice(7).some(Boolean)))return null;
 const sys=axisSystem(rows);
 if(mode==='cyl')return cylindrical(sys)||linearCylinder(rows,sys&&cartesian(sys,'xyz'))||axial(rows,mode);
 if(mode==='sph')return spherical(rows,sys&&cartesian(sys,'xyz'));
 return (sys&&cartesian(sys,mode))||axial(rows,mode)
}
function cart(mode,t,s,u){
 if(mode==='cyl')return [s*Math.cos(t),s*Math.sin(t),u];
 if(mode==='sph')return [u*Math.sin(s)*Math.cos(t),u*Math.sin(s)*Math.sin(t),u*Math.cos(s)];
 return [[t,s,u][mode.indexOf('x')],[t,s,u][mode.indexOf('y')],[t,s,u][mode.indexOf('z')]]
}
function scan(f,lo,hi,n,iterations){
 let a=f(lo),l=lo;const ans=[];
 for(let i=1;i<=n;i++){
  const x=lo+(hi-lo)*i/n,b=f(x);
  if(a!==b){
   let p=x-(hi-lo)/n,q=x;
   for(let j=0;j<iterations;j++){const m=(p+q)/2;if(f(m)===a)p=m;else q=m}
   if(a)ans.push([l,(p+q)/2]);else l=(p+q)/2;
   a=b;
  }
 }
 if(a)ans.push([l,hi]);return ans
}
// Exact intersections of a single straight line with any number of quadrics.
// Projection onto the two outer coordinates is still computed by sampling.
function rayIntervals(rows,o,d,l,h){
 let spans=[[l,h]];
 const [x,y,z]=o,[a,b,c]=d;
 for(const [v,X,Y,Z,A,B,C,D,E,F] of rows){
  const q=A*a*a+B*b*b+C*c*c+D*a*b+E*a*c+F*b*c;
  const r=X*a+Y*b+Z*c+2*(A*a*x+B*b*y+C*c*z)+D*(x*b+y*a)+E*(x*c+z*a)+F*(y*c+z*b);
  const k=v+X*x+Y*y+Z*z+A*x*x+B*y*y+C*z*z+D*x*y+E*x*z+F*y*z;
  let allowed;
  if(small(q)){
   if(small(r)){if(k>eps)return [];continue}
   allowed=r>0?[[l,-k/r]]:[[-k/r,h]]
  }else{
   const det=r*r-4*q*k;
   if(det<0){if(q>0)return [];continue}
   const m=-r/(2*q),w=sqrt(det)/(2*abs(q));
   allowed=q>0?[[m-w,m+w]]:[[l,m-w],[m+w,h]]
  }
  const subset=[];
  for(const [a,b] of spans)for(const [p,q] of allowed){
   const left=Math.max(a,p),right=Math.min(b,q);
   if(right>=left)subset.push([left,right])
  }
  if(!subset.length)return [];
  spans=subset
 }
 return spans
}
function numeric(obj,rows,mode,extent,params){
 const cyl=mode==='cyl',sph=mode==='sph',polar=cyl||sph;
 const tMin=polar?0:-extent,tMax=polar?TAU:extent;
 const sMin=polar?0:-extent,sMax=sph?PI:cyl?extent*Math.SQRT2:extent;
 let clipped=false,split=false;
 const state={...params};
 const hasLength=spans=>spans.some(([l,h])=>h-l>extent*1e-8);
 function line(t,s,quality=96){
  const o=cart(mode,t,s,0),unit=cart(mode,t,s,1);
  const d=unit.map((v,i)=>v-o[i]);
  let l=sph?0:-extent,h=sph?extent/Math.max(...d.map(abs)):extent;
  if(cyl&&(abs(o[0])>extent+eps||abs(o[1])>extent+eps))return [];
  function contains(u){
   state.x=o[0]+d[0]*u;state.y=o[1]+d[1]*u;state.z=o[2]+d[2]*u;
   return obj.distance(state)<=0
  }
  const ranges=rows?rayIntervals(rows,o,d,l,h):scan(contains,l,h,quality,18);
  if(!clipped&&ranges.length){
   const extra=extent*1e-5;
   if((!sph&&small(ranges[0][0]-l)&&contains(l-extra))||(small(ranges.at(-1)[1]-h)&&contains(h+extra)))clipped=true;
   if(!clipped){
    const u=(ranges[0][0]+ranges[0][1])/2;
    contains(u);
    for(const key of xyz)if(abs(state[key])>=extent-eps){
     const tmp=state[key];state[key]+=Math.sign(tmp)*extra;
     if(obj.distance(state)<=0)clipped=true;
     state[key]=tmp
    }
   }
  }
  if(ranges.length>1)split=true;
  return ranges
 }
 const cache=new Map();
 function slice(t){
  if(cache.has(t))return cache.get(t);
  const bands=scan(s=>hasLength(line(t,s,48)),sMin,sMax,64,18).filter(([l,h])=>h-l>(sMax-sMin)*1e-7);
  if(cache.size>512)cache.clear();
  cache.set(t,bands);return bands
 }
 const outer=scan(t=>hasLength(slice(t)),tMin,tMax,72,19);
 if(!outer.length)return {parts:[],slice,line,clipped,approximate:true,warning:'В окне не найдено сечений положительной площади. Проверьте неравенства и предел осей.'};
 const [a,b,c]=sph?['\\varphi','\\theta','\\rho']:cyl?['\\varphi','r','z']:[...mode];
 const manyMiddle=[...cache.values()].some(s=>s.length>1);
 const last={lo:(t,s)=>line(t,s)[0]?.[0]??NaN,hi:(t,s)=>line(t,s)[0]?.[1]??NaN,loTex:c+(split?'_{j,-}(':'_{-}(')+a+','+b+')',hiTex:c+(split?'_{j,+}(':'_{+}(')+a+','+b+')'};
 const middle={lo:t=>slice(t)[0]?.[0]??NaN,hi:t=>slice(t)[0]?.[1]??NaN,loTex:b+(manyMiddle?'_{i,-}(':'_{-}(')+a+')',hiTex:b+(manyMiddle?'_{i,+}(':'_{+}(')+a+')',inner:[last]};
 const parts=outer.map(([l,h])=>part(l,h,[middle]));
 const notes=['Пределы найдены численно по сечениям. Узкие участки могут быть пропущены.'];
 if(clipped)notes.unshift('Тело выходит за предел осей. Увеличьте окно или добавьте ограничения.');
 if(split||manyMiddle)notes.push('Для нескольких отрезков учитывается сумма по всем частям сечения.');
 return {parts,approximate:true,clipped,slice,line,warning:notes.join(' '),split:split||manyMiddle}
}
const models=new WeakMap();
function solve({source,params={},extent=3.2,mode='xyz'}){
 if(!['xyz','xzy','yxz','yzx','zxy','zyx','cyl','sph'].includes(mode))throw new Error('Неизвестный порядок интегрирования');
 if(!(extent>0&&Number.isFinite(extent)))throw new Error('Нужен положительный предел осей');
 params={...LabMath.parameters,...params};
 source=LabMath.normalize(source);
 const obj=LabMath.compile(source);
 if(obj.type!=='region'||!obj.usesZ)throw new Error('Для тела нужны неравенства с координатой z.');
 let rows=null;
 try{rows=expand(source,params)}catch{}
 let shape=exact(rows,mode);
 const sys=rows&&!rows.some(p=>p.slice(7).some(Boolean))&&axisSystem(rows);
 if(sys){
  const boxes=['xyz','yzx','zxy'].map(mode=>cartesian(sys,mode));
  if(boxes.every(Boolean))extent=Math.max(extent,1.04*Math.max(...boxes.flatMap(q=>q.parts.flatMap(p=>[abs(p.lo),abs(p.hi)]))))
 }
 if(!shape)shape=numeric(obj,rows,mode,extent,params);
 const result={...shape,mode,extent};
 if(sys&&!result.approximate)models.set(result,{sys,rows,params});
 return result
}
// Gauss–Legendre quadrature on [0,1]. The cosine substitution at both
// endpoints removes the square-root cusps of ball and cylinder projections.
const rules=new Map();
function nodes(n,smooth){
 const key=n+' '+smooth;if(rules.has(key))return rules.get(key);
 const pairs=[];
 for(let j=0;j<n;j++){
  let x=Math.cos(PI*(j+.75)/(n+.5)),d;
  for(let k=0;k<14;k++){
   let p=1,q=x;
   for(let i=2;i<=n;i++){const t=((2*i-1)*x*q-(i-1)*p)/i;p=q;q=t}
   d=n*(x*q-p)/(x*x-1);const v=q/d;x-=v;
   if(abs(v)<1e-14)break
  }
  const w=1/((1-x*x)*d*d),u=(1+x)/2;
  pairs.push(smooth?[(1-Math.cos(PI*u))/2,w*PI*Math.sin(PI*u)/2]:[u,w])
 }
 rules.set(key,pairs);return pairs
}
// Elementary moment identities, independent of the selected order. We only
// simplify coefficients in identifiable elementary families, never by fitting
// the numerical quadrature result to a multiple of pi.
function closedForm(model,f){
 const {sys,rows}=model;
 const {axes}=sys;
 let factor=1,pi=false,explanation='';
 const first=[],second=[],cross=[];
 const square=axes.map(a=>a.square);
 if(square.every(v=>!v)&&rows.every(p=>univariate(p)>=0)){
  for(const mode of ['xyz','yzx','zxy']){
   const q=cartesian(sys,mode);
   if(!q)return;
   const {lo,hi}=q.parts[0];
   factor*=hi-lo;
   first.push((hi+lo)/2);second.push((lo*lo+hi*lo+hi*hi)/3)
  }
  explanation='Объём прямоугольного бруса равен произведению длин трёх рёбер.'
 }else if(square.every(v=>!v)&&rows.length===4&&rows.filter(p=>!p[0]&&univariate(p)>=0&&p[1+univariate(p)]<0).length===3){
  const plane=rows.find(p=>p[0]<0&&p.slice(1,4).every(v=>v>0));
  if(!plane)return;
  const lengths=plane.slice(1,4).map(n=>-plane[0]/n);
  factor=lengths.reduce((a,b)=>a*b,1)/6;
  lengths.forEach(v=>{first.push(v/4);second.push(v*v/10)});
  for(const [j,k] of [[0,1],[0,2],[1,2]])cross.push(lengths[j]*lengths[k]/20);
  explanation='Тетраэдр в первом октанте занимает одну шестую бруса с теми же отрезками на осях.'
 }else if(square.every(Boolean)){
  const ellipsoid=sys.rows.find(p=>p[0]<0&&p.slice(1).every(v=>v>0));
  if(!ellipsoid)return;
  const other=sys.rows.filter(p=>p!==ellipsoid&&(p[0]||p.slice(1).some(k=>k>0)));
  if(other.length){
   const cone=other[0];
   if(other.length>1||cone[0]||!(cone[1]>0&&small(cone[1]-cone[2])&&small(cone[1]+cone[3])))return;
   if(!small(ellipsoid[1]-ellipsoid[2])||!small(ellipsoid[1]-ellipsoid[3])||axes.some(a=>a.c)||f.slice(1).some(Boolean))return;
   const radius=sqrt(-ellipsoid[0]/ellipsoid[1]),cuts=axes.filter(a=>!a.pos||!a.neg).length;
   factor=f[0]*4*radius**3/3/2**cuts;
   explanation='В сферических координатах граница конуса образует угол π/4 с осью z. Интеграл sin θ от 0 до π/4 даёт 1 − 1/√2. Интеграл ρ² даёт куб радиуса, делённый на три. Учитываем доступные углы и число полостей конуса.';
   return {factor,pi:true,explanation,multiplier:1-1/Math.SQRT2,suffix:'\\left(1-\\frac{1}{\\sqrt{2}}\\right)'}
  }
  const radii=ellipsoid.slice(1).map(n=>sqrt(-ellipsoid[0]/n));
  const signs=axes.map(a=>a.pos&&a.neg?0:a.pos?1:-1);
  factor=radii.reduce((a,b)=>a*b,1)*4/3/2**signs.filter(Boolean).length;pi=true;
  for(let i=0;i<3;i++){
   const shift=axes[i].c,avg=signs[i]*3*radii[i]/8;
   first.push(shift+avg);second.push(shift*shift+2*shift*avg+radii[i]**2/5)
  }
  for(const [i,[j,k]] of [[0,1],[0,2],[1,2]].entries()){
   if(f[7+i]&&signs[j]*signs[k])return;
   const cj=axes[j].c,ck=axes[k].c;
   cross.push(cj*first[k]+ck*first[j]-cj*ck)
  }
  explanation='Масштабируем единичный шар вдоль осей. Его объём 4π/3 умножается на произведение полуосей.'+(signs.some(Boolean)?' Каждая координатная плоскость через центр оставляет половину соответствующей части.':'')
 }else if(square[0]&&square[1]&&!square[2]&&f.every((v,i)=>[0,3,6].includes(i)||!v)){
  // In the normalized projection s = r². The two heights are affine in s.
  const q=cylindrical(sys);if(!q||q.parts.length!==1)return;
  const p=q.parts[0],b=p.bands[0],g=b.inner[0];
  if(b.lo(.5)!==0||!small(b.hi(.3)-b.hi(.8)))return;
  const radial=b.hi(.5);
  const primitive=z=>z*(f[0]+z*(f[3]/2+z*f[6]/3));
  const h=u=>primitive(g.hi(0,radial*sqrt(u)))-primitive(g.lo(0,radial*sqrt(u)));
  const levels=project(sys.rows);
  if(!levels||levels[2].minus.length!==1||levels[2].plus.length!==1)return;
  factor=(p.hi-p.lo)/TAU*radial*radial*(h(0)+4*h(.5)+h(1))/6;
  pi=true;
  explanation='Интегрируем по высоте от нижней границы до верхней. В круговой проекции замена s = r² даёт r dr = ds/2. Полученный многочлен по s интегрируем по всему диапазону.';
  return {factor,pi,explanation}
 }else return;
 if(!cross.length)for(const [j,k] of [[0,1],[0,2],[1,2]])cross.push(first[j]*first[k]);
 const moments=[1,...first,...second,...cross];
 factor*=moments.reduce((total,v,k)=>total+v*f[k],0);
 if(f.slice(1).some(Boolean))explanation+=' Раскладываем плотность по степеням координат. Интеграл каждого слагаемого равен его среднему по телу, умноженному на объём.';
 return {factor,pi,explanation}
}
function exactResult(solution,source,params,v,error){
 const model=models.get(solution);
 if(!model||/pi|π|[a-z]{2,}\(/i.test(source))return;
 const f=polynomial(source.replace(/\s+/g,'').replaceAll('²','^2'),{...model.params,...params});
 const direct=closedForm(model,f);
 if(!direct)return;
 const {factor,pi,explanation,multiplier=1,suffix=""}=direct,value=factor*(pi?PI:1)*multiplier;
 if(!Number.isFinite(value)||abs(value-v)>Math.max(1e-6*Math.max(1,abs(v)),8*error))return;
 for(let d=1;d<=480;d++){
  const n=Math.round(abs(factor)*d);
  if(!Number.isSafeInteger(n)||abs(n/d-abs(factor))>2e-12||n===0&&factor!==0)continue;
  const top=pi&&n?(n===1?'':n)+'\\pi':String(n);
  const exactTex=(factor<0?'-':'')+(d===1?top:'\\frac{'+top+'}{'+d+'}')+(n?suffix:'');
  return {value,error:abs(value-v),exactTex,steps:[explanation,'Сверяем результат с численным интегрированием по выбранным сечениям.']}
 }
}
function integrate(solution,{source='1',params={},mode=solution.mode}={}){
 if(!solution.parts.length||solution.clipped)throw new Error(solution.warning||'Не удалось получить замкнутое тело.');
 const state={...LabMath.parameters,...models.get(solution)?.params,...params};
 if(mode!==solution.mode)throw new Error('Сначала перестройте пределы в выбранной системе координат.');
 const f=LabMath.compile('0=('+source+')');
 const bands=(p,t)=>solution.approximate?solution.slice(t):p.bands.map(b=>[b.lo(t),b.hi(t)]);
 if(f.type!=='equation'||f.hasLimits)throw new Error('Введите функцию трёх переменных.');
 function value(t,s,u){
  [state.x,state.y,state.z]=cart(mode,t,s,u);
  const v=-f.distance(state)*(mode==='cyl'?s:mode==='sph'?u*u*Math.sin(s):1);
  if(!Number.isFinite(v))throw new Error('Функция не определена в одной из точек тела.');
  return v
 }
 // A max/min bound may switch formula within an interval. Refine only the
 // affected outer and middle quadrature panels when the initial rules disagree.
 function adaptive(){
  const low=nodes(6,false),high=nodes(10,false),inner=nodes(16,false);
  let remaining=280000,delta=0;
  function rule(points,f,l,h){
   let value=0;
   for(const [x,w] of points)value+=w*f(l+(h-l)*x);
   return (h-l)*value
  }
  function refine(f,p=0,q=1,depth=0){
   const a=rule(low,f,p,q),b=rule(high,f,p,q);
   if(remaining<=0||depth>=10||abs(a-b)<1e-8*Math.max(1,abs(b))){delta=Math.max(delta,abs(a-b));return b}
   const m=(p+q)/2;
   return refine(f,p,m,depth+1)+refine(f,m,q,depth+1)
  }
  function sweep(l,h,f){
   if(h<=l)return 0;
   return refine(u=>{
    const v=PI*u;
    return (h-l)*PI*Math.sin(v)*f(l+(h-l)*(1-Math.cos(v))/2)/2
   })
  }
  let total=0;
  for(const p of solution.parts)total+=sweep(p.lo,p.hi,t=>{
   let slice=0;
   for(const [l,h] of bands(p,t))slice+=sweep(l,h,s=>{
    let line=0;
    for(const [a,b] of solution.line(t,s)){
     remaining-=inner.length;
     line+=rule(inner,u=>value(t,s,u),a,b)
    }
    return line
   });
   return slice
  });
  return remaining>0?{total,delta}:null
 }
 function evaluate(n){
  const middleRule=nodes(n,true),innerRule=nodes(Math.min(n,18),false),outerRule=nodes(n,mode!=='cyl'&&mode!=='sph');
  function quad(pairs,a,b,f){
   if(!(a<b))return 0;
   let v=0;for(const [x,w] of pairs)v+=w*f(a+(b-a)*x);
   return (b-a)*v
  }
  let result=0;
  for(const p of solution.parts)result+=quad(outerRule,p.lo,p.hi,t=>{
   let area=0;
   for(const [a,b] of bands(p,t))area+=quad(middleRule,a,b,s=>{
    let sum=0;
    for(const [l,h] of solution.line(t,s))sum+=quad(innerRule,l,h,u=>value(t,s,u));
    return sum
   });
   return area
  });
  if(!Number.isFinite(result))throw new Error('Не удалось получить конечное значение.');
  return result
 }
 let v=evaluate(8),error=Infinity;
 for(const n of (solution.approximate?[14,24,36]:[14,24,40,64])){
  const w=evaluate(n);error=abs(v-w);v=w;
  if(error<(solution.approximate?1e-5:1e-8)*Math.max(1,abs(v)))break
 }
 if(!solution.approximate&&error>1e-7*Math.max(1,abs(v))){
  const refined=adaptive();
  if(refined&&Number.isFinite(refined.total)&&abs(refined.total-v)<10*error){
   v=refined.total;error=refined.delta
  }
 }
 try{const cert=exactResult(solution,source,params,v,error);if(cert)return cert}catch{}
 const steps=['При фиксированных двух внешних переменных суммируем вклады всех отрезков внутри тела.','Интегрируем полученную величину по сечению и затем по внешней переменной.'];
 const warning=error>1e-4*Math.max(1,abs(v))?'Уточнение сетки заметно меняет результат. Проверьте границы и возможные особенности функции.':solution.approximate?'Оценка зависит от численного поиска границ.':undefined;
 return {value:v,error,steps,warning}
}
// For bounded linear systems the same half-spaces give an exact outline.
// Intersect triples of planes and retain vertices satisfying every inequality.
function planarFaces({source,params={}}){
 let rows;
 try{rows=expand(LabMath.normalize(source),{...LabMath.parameters,...params})}catch{return null}
 if(!rows||rows.length<4||rows.length>28||rows.some(p=>p.slice(4).some(Boolean)))return null;
 const dot=(v,w)=>v[0]*w[0]+v[1]*w[1]+v[2]*w[2];
 const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
 const pts=[],faces=[],lines=[],edges=new Set(),seen=new Set(),norms=rows.map(p=>p.slice(1,4));
 const d=(i,v)=>dot(norms[i],v)+rows[i][0];
 for(let i=0;i<rows.length;i++)for(let j=0;j<i;j++)for(let k=0;k<j;k++){
  const a=cross(norms[j],norms[k]),b=cross(norms[k],norms[i]),c=cross(norms[i],norms[j]);
  const det=dot(a,norms[i]);if(abs(det)<1e-13)continue;
  const pt=a.map((x,t)=>-(x*rows[i][0]+b[t]*rows[j][0]+c[t]*rows[k][0])/det);
  if(pt.every(Number.isFinite)&&rows.every((_,m)=>d(m,pt)<1e-9)&&!pts.some(v=>v.every((x,t)=>abs(x-pt[t])<1e-8)))pts.push(pt)
 }
 if(pts.length<4)return null;
 for(const [i,n]of norms.entries()){
  const ids=pts.map((_,j)=>j).filter(j=>abs(d(i,pts[j]))<1e-8);
  if(ids.length<3||seen.has(ids.join()))continue;
  seen.add(ids.join());
  const drop=n.map(abs).indexOf(Math.max(...n.map(abs))),u=(drop+1)%3,v=(drop+2)%3;
  const avg=t=>ids.reduce((sum,j)=>sum+pts[j][t],0)/ids.length,cu=avg(u),cv=avg(v);
  const angle=j=>Math.atan2(pts[j][v]-cv,pts[j][u]-cu);
  ids.sort((a,b)=>angle(a)-angle(b));
  for(const [j,a] of ids.entries()){
   const b=ids[(j+1)%ids.length],edge=Math.min(a,b)+','+Math.max(a,b);
   if(!edges.has(edge)){edges.add(edge);lines.push([pts[a],pts[b]])}
  }
  for(let j=2;j<ids.length;j++)faces.push([pts[ids[0]],pts[ids[j-1]],pts[ids[j]],pts[ids[j]]])
 }
 if(pts.length-edges.size+seen.size!==2)return null;
 return {faces,lines,vertices:pts,points:[],arrows:[],flat:[],count:faces.length}
}
return {solve,integrate,planarFaces};
})();
