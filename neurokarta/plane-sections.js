// A section is an ordered union of intervals, not the envelope of their endpoints.
// Build candidate boundary curves, intersect them with a line or a ray, and
// check the intervening intervals against the original LabMath predicates.
window.PlaneSections=(()=>{
'use strict';
const PI=Math.PI,TAU=2*PI,abs=Math.abs,finite=Number.isFinite,arr=Array.isArray;
const functions={
 ...Object.fromEntries('sin cos tan asin acos atan sinh cosh tanh exp floor ceil round abs sign cbrt sqrt min max atan2 log10'.split(' ').map(k=>[k,Math[k]])),
 tg:Math.tan,ctg:x=>1/Math.tan(x),cot:x=>1/Math.tan(x),coth:x=>1/Math.tanh(x),
 arcsin:Math.asin,arccos:Math.acos,arctan:Math.atan,arccot:x=>PI/2-Math.atan(x),
 ln:Math.log,log:Math.log,'+':(a,b)=>a+b,'-':(a,b)=>a-b,'*':(a,b)=>a*b,'/':(a,b)=>a/b,'^':(a,b)=>a**b
};
const num=a=>typeof a==='number';
const same=(a,b)=>a===b||arr(a)&&arr(b)&&JSON.stringify(a)===JSON.stringify(b);
const has=(a,v)=>a===v||arr(a)&&a.slice(1).some(x=>has(x,v));
function calc(op,...a){
 if(a.every(num))return functions[op](...a);
 const [p,q]=a;
 if(op==='+')return add(p,q);
 if(op==='-')return add(p,neg(q));
 if(op==='*')return mul(p,q);
 if(op==='/')return div(p,q);
 if(op==='^')return power(p,q);
 return [op,...a]
}
function neg(a){
 if(num(a))return -a;
 if(a[0]==='+')return add(neg(a[1]),neg(a[2]));
 if(a[0]==='*'&&num(a[1]))return mul(-a[1],a[2]);
 if(a[0]==='/')return div(neg(a[1]),a[2]);
 return ['*',-1,a]
}
function mul(a,b){
 if(a===0||b===0)return 0;
 if(a===1)return b;if(b===1)return a;
 if(num(a)&&num(b))return a*b;
 if(num(b))return mul(b,a);
 if(b[0]==='*'&&num(b[1]))return num(a)?mul(a*b[1],b[2]):mul(b[1],mul(a,b[2]));
 if(a[0]==='*'&&num(a[1]))return mul(a[1],mul(a[2],b));
 if(same(a,b))return power(a,2);
 if(num(a)&&b[0]==='+'&&a===-1)return neg(b);
 return ['*',a,b]
}
function div(a,b){
 if(b===1||a===0)return a;
 if(b===-1)return neg(a);
 if(num(a)&&num(b))return a/b;
 if(same(a,b))return 1;
 if(b[0]==='*'&&num(b[1])&&b[1])return div(div(a,b[1]),b[2]);
 if(num(b)){
  if(a[0]==='+')return add(div(a[1],b),div(a[2],b));
  if(a[0]==='*'&&num(a[1]))return mul(a[1]/b,a[2]);
  return mul(1/b,a)
 }
 return ['/',a,b]
}
function power(a,b){
 if(b===0)return 1;if(b===1)return a;
 if(num(a)&&num(b))return a**b;
 if(a[0]==='*'&&num(a[1])&&Number.isInteger(b))return mul(a[1]**b,power(a[2],b));
 return ['^',a,b]
}
const scaleOf=a=>a[0]==='*'&&num(a[1])?[a[1],a[2]]:[1,a];
function add(a,b){
 if(a===0)return b;if(b===0)return a;
 if(num(a)&&num(b))return a+b;
 if(num(b))return add(b,a);
 if(num(a)&&b[0]==='+'&&num(b[1]))return add(a+b[1],b[2]);
 if(!num(a)){
  const [m,u]=scaleOf(a),[n,v]=scaleOf(b);
  if(same(u,v))return mul(m+n,u);
  if(a[0]==='+'&&num(a[1]))return add(a[1],add(a[2],b));
  if(b[0]==='+'&&num(b[1]))return add(b[1],add(a,b[2]));
  if(m===n&&u[0]==='^'&&v[0]==='^'&&u[2]===2&&v[2]===2&&
     ((u[1][0]==='cos'&&v[1][0]==='sin')||(u[1][0]==='sin'&&v[1][0]==='cos'))&&same(u[1][1],v[1][1]))return m;
  if(m<0&&n>0)return ['+',b,a]
 }
 if(num(a)&&a<0&&scaleOf(b)[0]>0)return ['+',b,a];
 return ['+',a,b]
}
const minus=(a,b)=>add(a,neg(b));
function clean(s){
 return s.trim().replace(/\s+/g,'').replaceAll('π','pi').replaceAll('√','sqrt').replaceAll('²','^2').replaceAll('³','^3').replace(/[−–]/g,'-').replace(/[·×⋅]/g,'*').replaceAll('÷','/').replaceAll('≤','<=').replaceAll('≥','>=').replace(/[хХ]/g,'x').replace(/[уУ]/g,'y').replaceAll('**','^').replaceAll('&&',';').replace(/\|([^|]+)\|/g,'abs($1)').replace(/\{(.+?)\}/g,';$1');
}
// LabMath validates the input first. A small, closed syntax tree retains the
// expressions needed for polynomial elimination and for printing bounds.
function parse(s,params){
 const tokens=[];
 for(const t of s.match(/(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|[a-zA-Z]+|./g)||[]){
  if(/^[\d.]/.test(t))tokens.push(+t);
  else if(t==='pi'||t==='e')tokens.push(t==='pi'?PI:Math.E);
  else if(t==='pow'||Object.hasOwn(functions,t)||!/^[a-zA-Z]/.test(t))tokens.push(t);
  else for(const v of t)tokens.push(Object.hasOwn(params,v)?Number(params[v]):v)
 }
 let i=0;
 function read(priority=0){
  const t=tokens[i++];let a;
  if(t==='('){a=read();if(tokens[i++]!==')')throw Error()}
  else if(t==='-'||t==='+'){a=read(3);if(t==='-')a=neg(a)}
  else if(num(t)||t==='x'||t==='y')a=t;
  else if(t==='pow'||Object.hasOwn(functions,t)){
   if(tokens[i++]!=='(')throw Error();
   const args=[read()];
   while(tokens[i]===','){i++;args.push(read())}
   if(tokens[i++]!==')')throw Error();
   a=calc(t==='pow'?'^':t,...args)
  }else throw Error();
  while(i<tokens.length&&tokens[i]!==')'&&tokens[i]!==','){
   const op=['+','-','*','/','^'].includes(tokens[i])?tokens[i]:'*';
   const rank=op==='^'?4:op==='*'||op==='/'?2:1;
   if(rank<priority)break;
   if(tokens[i]===op)i++;
   a=calc(op,a,read(rank+(op==='^'?0:1)))
  }
  return a
 }
 const tree=read();if(i!==tokens.length)throw Error();return tree
}
function scalar(tree){
 if(num(tree))return ()=>tree;
 if(!arr(tree))return t=>t;
 const [op,...args]=tree,ev=args.map(scalar),f=functions[op];
 if(op==='sqrt')return t=>{const x=ev[0](t);return f(x<0&&x>-1e-13?0:x)};
 if(op==='asin'||op==='acos')return t=>{const x=ev[0](t);return f(abs(x)>1&&abs(x)<1+1e-13?Math.sign(x):x)};
 if(ev.length===1)return t=>f(ev[0](t));
 if(ev.length===2)return t=>f(ev[0](t),ev[1](t));
 return t=>f(...ev.map(g=>g(t)))
}
function rational(x,max=48){
 if(!finite(x))return;
 for(let q=1;q<=max;q++){
  const p=Math.round(x*q);
  if(p!==0&&abs(x-p/q)<2e-9&&Math.abs(p)<1e7)return [p,q]
 }
}
const frac=(n,q)=>q===1?n:'\\frac{'+n+'}{'+q+'}';
function texNumber(x,flag){
 if(abs(x)<2e-9)return '0';
 const sign=x<0?'-':'';x=abs(x);
 const n=rational(x);
 if(n)return sign+frac(String(n[0]),n[1]);
 for(const [value,mark]of [[PI,'\\pi'],[Math.E,'e']]){
  const pq=rational(x/value,36);
  if(pq)return sign+frac((pq[0]===1?'':pq[0])+mark,pq[1])
 }
 if(x<200)for(const d of [2,3,5,6,7,10,11,13,14,15,17,19,21,22,23,26,29,30,31,33,34,35,37,38,39,41]){
  const pq=rational(x/Math.sqrt(d),24);
  if(pq)return sign+frac((pq[0]===1?'':pq[0])+'\\sqrt{'+d+'}',pq[1])
 }
 if(flag)flag.inexact=true;
 return sign+String(+x.toPrecision(7))
}
const precedence={'+':1,'*':2,'/':2,'^':4};
function tex(tree,flag,rank=0){
 if(num(tree))return texNumber(tree,flag);
 if(!arr(tree))return tree==='q'?'\\varphi':tree;
 let [op,a,b]=tree;
 const write=(v,k=0)=>tex(v,flag,k);
 let out;
 if(op==='+'){
  const t=write(b,1);
  out=write(a,1)+(t.startsWith('-')?'':'+')+t
 }else if(op==='*'){
  const first=a===-1?'-':write(a,2),last=write(b,2);
  out=first+(/^\d/.test(last)&&first!=='-'?'\\cdot ':first.endsWith('pi')?' ':'')+last
 }else if(op==='/'){
  const parts=num(a)&&rational(abs(a));
  if(parts&&parts[1]>1)out=(a<0?'-':'')+'\\frac{'+parts[0]+'}{'+parts[1]+write(b,2)+'}';
  else if(num(a)&&a<0)out='-\\frac{'+write(-a)+'}{'+write(b)+'}';
  else out='\\frac{'+write(a)+'}{'+write(b)+'}'
 }
 else if(op==='^'){
  if(arr(a)&&['sin','cos'].includes(a[0]))out='\\'+a[0]+'^{'+write(b)+'} '+write(a[1],3);
  else out=write(a,5)+'^{'+write(b)+'}'
 }else if(op==='sqrt')out='\\sqrt{'+write(a)+'}';
 else if(op==='abs')out='\\left|'+write(a)+'\\right|';
 else if(op==='exp')out='e^{'+write(a)+'}';
 else{
  const name=({asin:'arcsin',acos:'arccos',atan:'arctan',tg:'tan',ctg:'cot',log:'ln'})[op]||op;
  const f=['sin','cos','tan','cot','ln','arcsin','arccos','arctan','sinh','cosh','tanh','min','max'].includes(name)?'\\'+name+' ':'\\operatorname{'+name+'}';
  out=f+(tree.length===2&&!arr(a)?write(a):'\\left('+tree.slice(1).map(t=>write(t)).join(',')+'\\right)')
 }
 return (precedence[op]||6)<rank?'\\left('+out+'\\right)':out
}
function expr(a){
 if(num(a))return a<0?'('+a+')':String(a);
 if(!arr(a))return a==='q'||a==='r'?'x':a;
 if(Object.hasOwn(precedence,a[0]))return '('+expr(a[1])+a[0]+expr(a[2])+')';
 return a[0]+'('+a.slice(1).map(expr).join(',')+')'
}
// Increasing powers, with the other variable retained in the coefficients.
function times(p,q){
 if(!p||!q||p.length+q.length>7)return null;
 const a=Array(p.length+q.length-1).fill(0);
 p.forEach((u,i)=>q.forEach((v,j)=>a[i+j]=add(a[i+j],mul(u,v))));
 return a
}
function poly(tree,v){
 if(tree===v)return [0,1];
 if(!has(tree,v))return [tree];
 const [op,a,b]=tree;
 const p=poly(a,v);
 if(!p)return null;
 if(op==='/'&&!has(b,v))return p.map(u=>div(u,b));
 if(op==='^'&&Number.isInteger(b)&&b>=0&&b<=5){
  let q=[1];
  for(let i=0;i<b;i++)q=times(q,p);
  return q
 }
 if(op==='*')return times(p,poly(b,v));
 if(op==='+'){
  const q=poly(b,v);
  if(!q)return null;
  return Array.from({length:Math.max(p.length,q.length)},(_,i)=>add(p[i]??0,q[i]??0))
 }
 return null
}
function conic(tree){
 const p=poly(tree,'x');
 if(!p||p.length>3)return;
 const q=p.map(t=>poly(t,'y'));
 if(!q.every((f,i)=>f&&f.length<=3-i&&f.every(finite)))return;
 return [q[0][0],q[1]?.[0]||0,q[0][1]||0,q[2]?.[0]||0,q[1]?.[1]||0,q[0][2]||0]
}
const cos=['cos','q'],sin=['sin','q'];
function polar(t){
 if(t==='x')return mul('r',cos);
 if(t==='y')return mul('r',sin);
 if(!arr(t))return t;
 return calc(t[0],...t.slice(1).map(polar))
}
function polarPoly([c,x,y,xx,xy,yy]){
 const deg2=xx===yy?xx:add(mul(xx,power(cos,2)),mul(yy,power(sin,2)));
 return [c,add(mul(x,cos),mul(y,sin)),add(deg2,mul(xy,mul(cos,sin)))]
}
function roots(p,cut){
 if(!p)return;
 while(p.length>1&&p.at(-1)===0)p.pop();
 if(p.length===1){cut(p[0]);return []}
 const [c,b=0,a=0]=p;
 if(p.length===2){cut(b);return [div(neg(c),b)]}
 if(p.length>3){
  const n=p.length-1;
  if(p.slice(1,n).every(x=>x===0)&&num(p[n])){
   const d=div(neg(c),p[n]);
   if(n===3)return [calc('cbrt',d)];
   if(n===4){cut(d);const root=calc('sqrt',calc('sqrt',d));return [neg(root),root]}
  }
  return
 }
 cut(a);
 if(c===0)return [0,div(neg(b),a)];
 if(num(c)&&!num(a)&&b!==0){
  // A vanishing quadratic term is common on an axial ray. The conjugate
  // formula retains the finite linear root instead of subtracting infinities.
  const delta=minus(power(b,2),mul(4*c,a));
  cut(delta);
  const radical=calc('sqrt',delta);
  return [div(-2*c,add(b,radical)),div(-2*c,minus(b,radical))]
 }
 const mid=div(neg(b),mul(2,a)),d=minus(power(mid,2),div(c,a));
 cut(d);
 const radius=calc('sqrt',d);
 return [minus(mid,radius),add(mid,radius)]
}
// On a circle of radius r, an unshifted conic or shifted circle has a single
// harmonic. Solve in the angle including both branches and the 2π seam.
function angles(coeff,cut){
 if(!coeff)return;
 const [c,x,y,xx,xy,yy]=coeff;
 const a=(xx-yy)/2,b=xy/2,m=(xx+yy)/2;
 if((a||b)&&(x||y)){
  if(b||x&&y)return;
  // Eliminate one squared sine/cosine. This also covers y = x² in polar coordinates.
  const second=x?xx-yy:yy-xx;
  const line=x||y;
  const pivot=x?yy:xx;
  const result=[],solutions=[];
  if(c===0){
   if(pivot===0)solutions.push(0,div(-line/second,'r'));
   else{
    const disc=minus(line**2,mul(4*second*pivot,power('r',2)));
    cut(disc);const root=calc('sqrt',disc);
    for(const sign of [-1,1])solutions.push(div(mul(-2*pivot,'r'),add(line,mul(sign,root))))
   }
  }else{
   const center=div(-line/2/second,'r');
   const disc=add(div((line/(2*second))**2-c/second,power('r',2)),-pivot/second);
   cut(disc);
   const root=calc('sqrt',disc);
   solutions.push(add(center,root),minus(center,root))
  }
  for(const u of solutions){
   cut(add(u,1));cut(add(u,-1));
   const arc=calc(x?'acos':'asin',u);
   result.push(arc,minus(x?TAU:PI,arc));if(!x)result.push(add(TAU,arc))
  }
  return result
 }
 if(!a&&!b&&!x&&!y){cut(add(c,mul(m,power('r',2))));return []}
 const k=a||b?2:1,A=k===2?a:x,B=k===2?b:y;
 const radius=B===0?A:Math.hypot(A,B),phase=B===0?0:Math.atan2(B,A);
 const d=add(div(-c/radius,power('r',k)),k===2?-m/radius:mul(-m/radius,'r'));
 cut(add(d,1));cut(add(d,-1));
 const v=calc('acos',d),candidates=[];
 for(let i=-1;i<=k+1;i++)for(const sign of [1,-1]){
  const base=(phase+TAU*i)/k;
  if(base>=-PI/k&&base<=TAU+PI/k)candidates.push(add(base,mul(sign/k,v)))
 }
 return candidates
}
function boundary(left,right,mode,cut,L){
 const radial=mode==='radial',ray=mode==='polar',v=ray?'r':mode==='xy'?'y':'x';
 function eq(a,b){
  const difference=minus(a,b);
  const quadratic=ray||radial?conic(difference):null;
  if(radial)return angles(quadratic,cut);
  return roots(ray?(quadratic?polarPoly(quadratic):poly(polar(difference),'r')):poly(difference,v),cut)
 }
 // Split absolute values and min/max envelopes into candidate levels.
 // Original inequalities select only valid branches of these equations.
 function expand(a,leftovers){
  if(!arr(a))return [a];
  const [op,...arg]=a;
  const split=op==='abs'||op==='min'||op==='max';
  if(split&&leftovers<=0)throw Error('Сложная граница');
  const groups=arg.map(t=>expand(t,leftovers-Number(split)));
  if(op==='min'||op==='max')return groups.flat();
  if(op==='abs')return groups[0].flatMap(g=>[g,neg(g)]);
  let products=[[]];
  for(const list of groups){
   if(products.length*list.length>16)throw Error('Сложная граница');
   products=products.flatMap(base=>list.map(x=>[...base,x]))
  }
  return products.map(parts=>calc(op,...parts))
 }
 if(/"(abs|min|max)"/.test(JSON.stringify([left,right]))){
  const l=expand(left,3),r=expand(right,3);
  if(l.length*r.length>16)return;
  const values=l.flatMap(a=>r.map(b=>eq(a,b)));
  if(values.every(Boolean))return values.flat()
 }
 const simple=eq(left,right);
 if(simple)return simple;
 function transform(a,b){
  if(!arr(a))return;
  if(a[0]==='*'&&num(a[1])&&a[1]!==0){b=div(b,a[1]);a=a[2]}
  const [op,arg,other]=a;
  if(!ray&&!radial&&['sin','cos','tan','tg'].includes(op)&&!has(b,v)){
   const p=poly(arg,v);if(!p||p.length!==2||!p.every(finite)||!p[1])return;
   const [h,k]=p,period=op==='tan'||op==='tg'?PI:TAU;
   const start=Math.floor((h-abs(k)*L)/period)-1,end=Math.ceil((h+abs(k)*L)/period)+1;
   if(end-start>48)return;
   const result=[],arc=calc(op==='sin'?'asin':op==='cos'?'acos':'atan',b);
   if(period===TAU){cut(add(b,1));cut(add(b,-1))}
   for(let i=start;i<=end;i++){
    result.push(div(add(i*period-h,arc),k));
    if(period===TAU)result.push(div(minus(i*period-h+(op==='sin'?PI:0),arc),k));
    else result.push(((i+.5)*PI-h)/k)
   }
   return result
  }
  let pairs;
  if(op==='sqrt')pairs=[[arg,power(b,2)],[arg,0]];
  if(op==='abs')pairs=[[arg,b],[arg,neg(b)]];
  if(op==='cbrt')pairs=[[arg,power(b,3)]];
  if(op==='ln'||op==='log')pairs=[[arg,calc('exp',b)],[arg,0]];
  if(op==='exp')pairs=[[arg,calc('ln',b)]];
  if(op==='/')pairs=[[arg,mul(b,other)],[other,0]];
  if(!pairs)return;
  const results=pairs.map(([p,q])=>eq(p,q));
  return results.every(Boolean)?results.flat():undefined
 }
 return transform(left,right)||transform(right,left)
}
function conditions(source,params){
 const result=[];
 for(const clause of clean(source).split(';')){
  const sides=clause.split(/(<=|>=|<|>)/);
  for(let i=1;i<sides.length;i+=2){
   const a=sides[i-1],b=sides[i+1],label=a+sides[i]+b;
   try{result.push({a:parse(a,params),b:parse(b,params),label})}
   catch{result.push({label})}
  }
 }
 return result
}
function distinct(values,eps){
 values.sort((a,b)=>a-b);
 return values.filter((v,i)=>!i||v-values[i-1]>eps)
}
function bisect(fn,a,b,first){
 for(let i=0;i<44;i++){
  const mid=(a+b)/2;
  if(fn(mid)===first)a=mid;else b=mid
 }
 return (a+b)/2
}
// Detect changes of sign as well as endpoints of the real domain.
function crossings(fn,lo,hi,n,domain=false){
 const classify=v=>!finite(v)?2:v<=0?-1:1,at=u=>classify(fn(u));
 const found=[];
 let a=lo,u=fn(lo),s=classify(u);
 for(let i=1;i<=n;i++){
  const b=lo+(hi-lo)*i/n,v=fn(b),r=classify(v);
  if(r!==s&&(domain||r!==2&&s!==2))found.push(bisect(at,a,b,s));
  else if(v===0&&u!==0)found.push(b);
  a=b;u=v;s=r
 }
 return found
}
function solve({source,params={},extent=3.2,mode='xy'}={}){
 const model=LabMath.compile(source);
 if(model.type!=='region'||model.usesZ)throw Error('Задайте плоскую область неравенствами по x и y.');
 const ray=mode==='polar',radial=mode==='radial',xy=mode==='xy',round=ray||radial;
 if(!round&&!xy&&mode!=='yx')throw Error('Неизвестный порядок интегрирования.');
 const vars={...LabMath.parameters,...params,x:0,y:0};
 const tests=model.limits;
 const input=conditions(LabMath.normalize?.(source)??source,{...LabMath.parameters,...params});
 // Include constant cuts or compact ellipses residing beyond the initial viewport.
 const centers=[];
 let L=Math.min(1e4,Math.max(.1,Number(extent)||3.2));
 for(const {a,b} of input)if(a!=null){
  try{
   const c=conic(minus(a,b));if(!c)continue;
   const [d,x,y,xx,xy,yy]=c;
   let support=0;
   if(!xx&&!yy&&!xy&&Boolean(x)!==Boolean(y))support=abs(d/(x||y));
   else if(!xy&&xx&&yy&&xx*yy>0){
    const cx=-x/(2*xx),cy=-y/(2*yy),e=xx*cx**2+yy*cy**2-d;
    support=Math.max(abs(cx)+Math.sqrt(e/xx),abs(cy)+Math.sqrt(e/yy));
    if(finite(support))centers.push([cx,cy])
   }
   if(support>L&&support<=Math.max(L*16,64))L=support*1.08
  }catch{}
 }
 const candidates=[],cuts=[],generic=[],explicit=[];
 const cut=tree=>{
  if(num(tree))return;
  const p=poly(tree,xy?'x':round?ray?'q':'r':'y');
  if(p&&p.length<=3&&p.every(finite)){
   const cuts=roots(p,()=>{});
   if(cuts)explicit.push(...cuts.filter(finite));
  }
  cuts.push(scalar(tree))
 };
 for(const [i,item] of input.entries()){
  const {a,b,label}=item;
  let values;
  try{if(a!=null)values=boundary(a,b,mode,cut,L)}catch{}
  if(!values){generic.push(i);continue}
  for(const tree of values){
   if(num(tree)&&!finite(tree))continue;
   const fn=scalar(tree);
   if(!candidates.some(c=>same(c.tree,tree)))candidates.push({id:'s'+candidates.length,tree,fn,label})
  }
 }
 const eps=1e-10*Math.max(1,L),flag={inexact:false};
 function trial(scale){
  const bottom=round?0:-scale,top=radial?TAU:ray?Math.SQRT2*scale:scale;
  const lower={id:'L',tree:bottom,fn:()=>bottom,label:round?'0':'Граница окна',window:!round};
  const upper={id:'U',tree:top,fn:()=>top,label:radial?'2π':'Граница окна',window:!radial};
  const intervals=(u,isolated=false)=>{
   const cx=ray?Math.cos(u):0,sy=ray?Math.sin(u):0;
   const at=v=>{
    if(round){vars.x=ray?cx*v:u*Math.cos(v);vars.y=ray?sy*v:u*Math.sin(v)}
    else{vars.x=xy?u:v;vars.y=xy?v:u}
    return vars
   };
   const inside=(v,tolerance=0)=>{
    at(v);
    for(const test of tests){
     const d=test(vars);
     if(!(d<=tolerance)||!finite(d))return false
    }
    return true
   };
   const points=[{v:bottom,b:lower},{v:top,b:upper}];
   function include(v,b){if(finite(v)&&v>=bottom-eps&&v<=top+eps)points.push({v:Math.min(top,Math.max(bottom,v)),b})}
   for(const b of candidates)include(b.fn(u),b);
   for(const i of generic){
    const f=v=>tests[i](at(v));
    let idx=0;
    for(const v of crossings(f,bottom,top,224,true)){
     include(v,{id:'n'+i+'_'+idx++,label:input[i].label,numeric:true})
    }
   }
   points.sort((p,q)=>p.v-q.v);
   const unique=[];
   for(const p of points){
    const last=unique.at(-1);
    if(!last||p.v-last.v>24*Number.EPSILON*Math.max(abs(p.v),abs(last.v)))unique.push(p);
    else if(last.b.window||last.b.numeric&&!p.b.numeric||
            !last.b.numeric&&!p.b.numeric&&p.b.id<last.b.id)unique[unique.length-1]=p
   }
   const out=[];
   for(let i=1;i<unique.length;i++){
    const lo=unique[i-1],hi=unique[i];
    if(!inside((lo.v+hi.v)/2,isolated?1e-11:0))continue;
    if(out.at(-1)?.hi===lo)out.at(-1).hi=hi;
    else out.push({lo,hi})
   }
   if(isolated&&!out.length){
    for(const p of unique)if(inside(p.v,1e-10))out.push({lo:p,hi:p})
   }
   return out
  };
  let lo=round?0:-scale,hi=ray?TAU:radial?Math.SQRT2*scale:scale;
  if(ray&&intervals(0).length&&!intervals(PI).length){lo=-PI;hi=PI}
  const width=hi-lo,cache=new Map();
  const signature=u=>{
   if(!cache.has(u)){
    const bands=intervals(u);
    cache.set(u,bands.map(({lo,hi})=>lo.b.id+':'+hi.b.id).join('|'))
   }
   return cache.get(u)
  };
  // A change in active boundary, a birth/death of a band, or a split into
  // disconnected bands is a cut. Intersections also seed very thin pieces.
  const seeds=[lo,hi,...explicit.filter(t=>t>lo&&t<hi)];
  for(const [x,y]of centers){
   let center=round?ray?Math.atan2(y,x):Math.hypot(x,y):xy?x:y;
   if(ray&&center<lo)center+=TAU;
   if(lo<center&&center<hi){
    // Surround the centre with two tiny interior probes, even when a
    // translated ellipse occupies less than a single uniform grid cell.
    const h=Math.min(width*1e-8,(hi-center)/2,(center-lo)/2);
    seeds.push(center-h,center+h)
   }
  }
  for(const fn of cuts)seeds.push(...crossings(fn,lo,hi,72,true));
  if(candidates.length<20){
   for(let i=0;i<candidates.length;i++){
    const a=candidates[i];
    for(const b of [...candidates.slice(0,i),lower,upper]){
     if(num(a.tree)&&num(b.tree))continue;
     seeds.push(...crossings(t=>a.fn(t)-b.fn(t),lo,hi,48))
    }
   }
  }
  const anchors=[lo,hi,0,...(ray?[PI/2,-PI/2,PI,3*PI/2]:[]),...seeds.slice(2)];
  const n=generic.length?320:260;
  for(let i=1;i<n;i++)seeds.push(lo+width*i/n);
  const grid=distinct(seeds,1e-11*width);
  const changes=[lo],midpoints=grid.slice(1).map((t,i)=>(t+grid[i])/2);
  for(let i=1;i<midpoints.length;i++){
   const a=midpoints[i-1],b=midpoints[i];
   let left=a;
   for(let count=0;count<6&&signature(left)!==signature(b);count++){
    const v=bisect(signature,left,b,signature(left));
    changes.push(v);
    left=Math.min(v+width*1e-10,b)
   }
  }
  changes.push(hi);
  const parts=[];
  let clipped=false;
  // At a tangency double roots can coincide within one floating point ulp.
  // Snap only to confirmed analytic cuts in that neighbourhood.
  for(let i=1;i<changes.length-1;i++){
   const x=changes[i],tol=4e-7*Math.max(1,abs(x));
   const anchor=anchors.find(v=>abs(x-v)<tol);
   if(anchor!==undefined)changes[i]=anchor;
   const value=changes[i],rat=rational(value);
   if(rat&&abs(value-rat[0]/rat[1])<1e-11)changes[i]=rat[0]/rat[1];
   if(ray){
    const pq=rational(value/PI);
    if(pq&&abs(value-PI*pq[0]/pq[1])<1e-11)changes[i]=PI*pq[0]/pq[1]
   }
  }
  const merged=distinct(changes,width*2e-9);
  for(let i=1;i<merged.length;i++){
   const start=merged[i-1],end=merged[i];
   // Do not infer the formula from a single (possibly tangent) central slice.
   const samples=[.5,.38196601125,.61803398875].map(w=>start+w*(end-start));
   const [mid,first,last]=samples.map(signature);
   const u=first===last&&mid!==first?samples[1]:samples[0];
   const spans=intervals(u);
   if(!spans.length)continue;
   if(!ray&&((start===lo&&!radial&&intervals(lo-width*1e-7).length)||(abs(end-hi)<1e-8*width&&intervals(hi+width*1e-7).length)))clipped=true;
   const bands=spans.map(({lo,hi},index)=>{
    const band={};
    for(const [side,p] of [['lo',lo],['hi',hi]]){
     const b=p.b;
     if(b.window)clipped=true;
     band[side+'Source']=b.label;
     band[side+'Tex']=b.numeric?'g_{'+(parts.length+1)+','+(2*index+(side==='lo'?1:2))+'}':tex(b.tree,flag);
     band[side+'Expr']=b.numeric?null:expr(b.tree);
     const at=t=>b.numeric?intervals(t)[index]?.[side]?.v:b.fn(t);
     band[side]=t=>{
      let y=at(t);
      if(!finite(y)&&t>=start-eps&&t<=end+eps)y=at(t+1e-9*(u-t));
      return y
     }
    }
    return band
   });
   parts.push({lo:start,hi:end,loTex:texNumber(start,flag),hiTex:texNumber(end,flag),bands})
  }
  const slice=t=>{
   // At a polar origin every angle denotes the same point. Show the
   // limiting arcs of the first positive-radius section instead.
   if(radial&&t===0&&parts[0]?.lo===0){
    const first=parts[0];
    return first.bands.map(b=>[b.lo(b.loExpr?0:1e-7*first.hi),b.hi(b.hiExpr?0:1e-7*first.hi)])
   }
   return intervals(t,true).map(({lo,hi})=>[lo.v||0,hi.v||0])
  };
  return {parts,clipped,slice,extent:scale}
 }
 const result=trial(L);
 if(!result.parts.length){
  return {...result,approximate:true,warning:'В этом окне не найдено области положительной площади. Проверьте неравенства или увеличьте предел осей.'}
 }
 result.approximate=!!(generic.length||flag.inexact||result.clipped);
 const notes=[];
 if(result.clipped)notes.push('Область выходит за пределы окна. Добавьте ограничивающие неравенства или увеличьте предел осей.');
 if(generic.length)notes.push('Часть границ найдена численно. Обозначения g указывают на точки пересечения сечения с контуром.');
 else if(flag.inexact)notes.push('Десятичные пределы округлены.');
 result.warning=notes.join(' ');
 return result
}
return {solve}
})();
