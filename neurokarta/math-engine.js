// Closed math grammar. Only numbers, known functions and named variables can be evaluated.
window.LabMath=(()=>{
const {sin,cos,sqrt,abs}=Math;
const fn={sin,cos,abs,sqrt,...Object.fromEntries('tan asin acos atan sinh cosh tanh exp floor round ceil sign log10 cbrt'.split(' ').map(k=>[k,Math[k]])),ln:Math.log,log:Math.log,tg:Math.tan,ctg:x=>1/Math.tan(x),cot:x=>1/Math.tan(x),arctan:Math.atan,arcsin:Math.asin,arccos:Math.acos,arccot:x=>Math.PI/2-Math.atan(x),coth:x=>1/Math.tanh(x),min:Math.min,max:Math.max,pow:Math.pow,atan2:Math.atan2};
const parameters={a:1,b:1.5,c:2,R:2,k:1,p:1,h:2,m:1,n:2,d:1};
const constants={pi:Math.PI,e:Math.E};
function fail(t){throw new Error(t)}
const ops={'+':(a,b)=>a+b,'-':(a,b)=>a-b,'*':(a,b)=>a*b,'/':(a,b)=>a/b,'^':(a,b)=>a**b};
function normalize(src){
 // Commas between complete inequalities are separators, unlike function arguments.
 let depth=0,s='';
 for(const ch of src.trim()){
  if(ch==='(')depth++;if(ch===')')depth--;
  if(!depth&&(ch===','||ch==='\n')&&/[<>≤≥=]/.test(src))s+=';';
  else s+=ch
 }
 return s.replace(/\s*;[;\s]*/g,';').replace(/;$/,'').replaceAll('&&',';').replaceAll('≤','<=').replaceAll('≥','>=').replace(/[хХ]/g,'x').replace(/[уУ]/g,'y')
}
function clean(src){
 return src.trim().replace(/\s+/g,'').replaceAll('π','(pi)').replaceAll('√','sqrt').replaceAll('²','^2').replaceAll('³','^3').replace(/[−–]/g,'-').replace(/[·×⋅]/g,'*').replaceAll('÷','/').replaceAll('≤','<=').replaceAll('≥','>=').replace(/[хХ]/g,'x').replace(/[уУ]/g,'y').replaceAll('**','^').replaceAll('&&',';').replace(/\|([^|]+)\|/g,'abs($1)').replace(/\{(.+?)\}/g,';$1');
}
function split(s,sep){
 let lev=0,list=[],idx=0;
 for(let j=0;j<s.length;j++){
  if(s[j]==='(')lev++;if(s[j]===')')lev--;
  if(lev<0)fail('Лишняя закрывающая скобка');
  if(lev>24)fail('Слишком много вложенных скобок');
  if(!lev&&s[j]===sep){list.push(s.slice(idx,j));idx=j+1}
 }
 if(lev)fail('Закройте скобку');list.push(s.slice(idx));return list
}
function compile(source){
 if(source.length>300)fail('Одна строка может содержать до 300 знаков');
 let s=clean(normalize(source));if(!s)fail('Введите формулу');
 const keys=new Set(),symbols=new Set();
 function scalar(str){
  const tokens=[];
  let cursor=0;
  while(cursor<str.length){
   const piece=str.slice(cursor),num=piece.match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
   if(num){tokens.push(+num[0]);cursor+=num[0].length;continue}
   const word=piece.match(/^(?:atan2|log10|[a-zA-Z]+)/);
   if(word){
    const name=word[0];cursor+=name.length;
    if(Object.hasOwn(fn,name)||Object.hasOwn(constants,name))tokens.push(name);
    else for(const v of name){
     if(!'xyztuv'.includes(v)&&!Object.hasOwn(parameters,v))fail('Неизвестное обозначение «'+name+'»');
     symbols.add(v);if(Object.hasOwn(parameters,v))keys.add(v);tokens.push(v)
    }
    continue
   }
   const t=str[cursor++];if(!'()+-*/,^'.includes(t))fail('Неизвестный знак «'+t+'»');tokens.push(t)
  }
  let pos=0;
  function exp(priority=0){
   const t=tokens[pos++];let left;
   if(typeof t==='number')left=()=>t;
   else if(Object.hasOwn(constants,t))left=()=>constants[t];
   else if(t==='-'||t==='+'){const n=exp(3);left=t==='-'?v=>-n(v):n}
   else if(t==='('){left=exp();if(tokens[pos++]!==')')fail('Проверьте скобки')}
   else if(Object.hasOwn(fn,t)){
    if(tokens[pos++]!=='(')fail('Пишите '+t+'(x)');
    const args=[exp()];while(tokens[pos]===','){pos++;args.push(exp())}
    if(tokens[pos++]!==')')fail('Проверьте аргументы '+t);
    const f=fn[t],u=args[0],v=args[1];
    if(['min','max'].includes(t))left=a=>f(...args.map(g=>g(a)));
    else if(['pow','atan2'].includes(t)){if(args.length!==2)fail('Нужны два аргумента');left=a=>f(u(a),v(a))}
    else{if(v)fail('Нужен один аргумент');left=a=>f(u(a))}
   }else if(t&&symbols.has(t))left=a=>a[t];
   else fail('Не хватает числа или переменной');
   while(pos<tokens.length&&![')',','].includes(tokens[pos])){
    const ch=tokens[pos],op=Object.hasOwn(ops,ch)?ch:'*',rank=op==='^'?4:['*','/'].includes(op)?2:1;
    if(rank<priority)break;
    if(ch===op)pos++;
    const right=exp(rank+(op==='^'?0:1)),prev=left,apply=ops[op];
    left=v=>apply(prev(v),right(v))
   }
   return left
  }
  const call=exp();if(pos!==tokens.length)fail('Лишний аргумент');return call
 }
 const clauses=split(s,';'),first=clauses.shift(),field=/^[Ff]=\(/.test(first);
 const tuple=first.replace(/^(F|f|r)=/,'');
 let coords=null,zero=null,tests=[],explicit=null;
 if(tuple.startsWith('(')&&tuple.endsWith(')')&&tuple.includes(',')&&split(tuple.slice(1,-1),',').length>1){
  coords=split(tuple.slice(1,-1),',').map(scalar);
  if(coords.length>3)fail('Нужны две или три координаты');
 }else{
  if(!/[=<>]/.test(first))clauses.unshift('y='+first);
  else clauses.unshift(first);
 }
 for(const clause of clauses){
  const pieces=clause.split(/(<=|>=|=|>|<)/);
  if(pieces.length<3)fail('Запишите ограничение со знаком <, > или =');
  const functions=pieces.filter((_,i)=>!(i%2)).map(scalar);
  for(let j=0;j<functions.length-1;j++){
   const a=functions[j],b=functions[j+1],op=pieces[2*j+1];
   if(op==='='){
    if(zero||coords)fail('Для второго уравнения добавьте строку');
    zero=v=>a(v)-b(v);
    if(pieces[0]==='y'&&!pieces[2].includes('y'))explicit=b;
   }else tests.push(op.startsWith('<')?v=>a(v)-b(v):v=>b(v)-a(v))
  }
 }
 if(!coords&&['t','u','v'].some(t=>symbols.has(t)))fail('Для параметров используйте (x(t), y(t), z(t))');
 if(coords&&!field&&['x','y','z'].some(t=>symbols.has(t)))fail('В параметрической записи используйте t или u, v');
 if(field&&['t','u','v'].some(t=>symbols.has(t)))fail('В поле используйте координаты x, y, z');
 const type=field?'field':coords?(symbols.has('v')||symbols.has('u')?'patch':symbols.has('t')?'curve':'point'):zero?'equation':'region';
 const distance=zero||((v)=>{let m=-Infinity;for(const check of tests)m=Math.max(m,check(v));return m});
 return {type,coords,explicit,usesZ:symbols.has('z')||coords?.length===3,keys:[...keys],distance,
  inside:v=>tests.every(t=>t(v)<=1e-8),limits:tests,hasLimits:!!tests.length,
  point:v=>[coords[0](v),coords[1](v),coords.length===3?coords[2](v):0]}
}
const valid=p=>p.every(Number.isFinite);
function geometry(obj,config){
 const {dim,extent:L,params}=config;
 const {type,usesZ,point,inside,distance}=obj;
 let v={...parameters,...params,x:0,y:0,z:0,t:0,u:0,v:0};
 const pieces={lines:[],faces:[],points:[],arrows:[],flat:[],count:0};
 const {lines,faces,points,arrows,flat}=pieces;
 const add=(a,b)=>{if(a&&b&&valid(a)&&valid(b)&&Math.hypot(...a.map((x,k)=>x-b[k]))<L*1.25)lines.push([a,b])};
 if(type==='point'){let p=point(v);if(valid(p))points.push(p)}
 else if(type==='curve'||type==='patch'){
  const n=type==='curve'?640:42;
  const a=config.t0??0,b=config.t1??2*Math.PI;
  let prev=[];
  for(let j=0;j<=(type==='curve'?0:n);j++){
   let row=[];
   for(let i=0;i<=n;i++){
    v.u=v.t=a+(b-a)*i/n;v.v=(config.v0??0)+((config.v1??Math.PI)-(config.v0??0))*j/n;
    const p=point(v);row.push(inside(v)&&valid(p)?p:null);
    if(type==='curve'&&i)add(row[i-1],row[i]);
    if(type==='patch'&&i&&j){const q=[row[i],row[i-1],prev[i-1],prev[i]];if(q.every(Boolean))faces.push(q)}
   }
   prev=row;
  }
 }else if(type==='field'){
  const q=dim===3&&usesZ?2:5;
  for(let i=-q;i<=q;i++)for(let j=-q;j<=q;j++)for(let k=dim===3&&usesZ?-q:0;k<=(dim===3&&usesZ?q:0);k++){
   const step=L/(q+.5);v.x=i*step;v.y=j*step;v.z=k*step;
   const p=point(v),m=Math.hypot(...p);
   if(inside(v)&&m>1e-9&&Number.isFinite(m))arrows.push([[v.x,v.y,v.z],p.map((a,j)=>[v.x,v.y,v.z][j]+a/m*step*.72),m])
  }
 }else if(!usesZ&&obj.explicit&&type==='equation'){
  let prev=null;
  for(let j=0;j<=1560;j++){
   v.x=-L+2*L*j/1560;v.y=obj.explicit(v);
   const p=inside(v)&&Math.abs(v.y)<=L*1.03?[v.x,v.y,0]:null;add(prev,p);prev=p;
  }
 }else if(!usesZ||dim===2){
  const n=256,h=L*2/n;
  let prev=[];
  for(let j=0;j<=n;j++){
   v.y=-L+h*j;const row=[];
   for(let i=0;i<=n;i++){
    v.x=-L+h*i;const val=distance(v);row.push(val);
    if(!i||!j)continue;
    const x=v.x,y=v.y,vals=[prev[i-1],prev[i],val,row[i-1]];
    if(type==='region'&&val<=0)flat.push([x-h*.5,y-h*.5,h]);
    if(!vals.every(Number.isFinite)||vals.every(a=>a>0)||vals.every(a=>a<=0))continue;
    const corners=[[x-h,y-h],[x,y-h],[x,y],[x-h,y]],cross=[];
    for(let e=0;e<4;e++){
     const f=(e+1)%4,a=vals[e],b=vals[f];if((a>0)===(b>0))continue;
     const r=a/(a-b),pt=corners[e].map((w,k)=>w+(corners[f][k]-w)*r);
     v.x=pt[0];v.y=pt[1];
     if((type==="region"||inside(v))&&Math.abs(distance(v))<Math.max(1e-7,Math.abs(a-b)*.7))cross.push([...pt,0]);
    }
    v.x=x;v.y=y;for(let k=1;k<cross.length;k+=2)add(cross[k-1],cross[k])
   }
   prev=row
  }
 }else{
  // Surface nets: one vertex per sign-changing cell and one face per crossed grid edge.
  const n=config.resolution||42,N=n+1,h=2*L/n,N2=N*N,values=new Float64Array(N*N2),verts=new Array(N*N2),strides=[1,N,N2];
  const offsets=[0,1,N,N+1,N2,N2+1,N2+N,N2+N+1];
  // Interpolate boundary vertices instead of discarding partially visible cells.
  function clipped(face){
   let poly=face;
   for(const test of obj.limits){
    const dist=poly.map(([x,y,z])=>{v.x=x;v.y=y;v.z=z;return test(v)});
    if(dist.every(d=>d<=1e-8))continue;
    const keep=[];
    for(let i=0;i<poly.length;i++){
     const j=(i+1)%poly.length,a=dist[i],b=dist[j],p=poly[i],q=poly[j];
     if(a<=1e-8)keep.push(p);
     if((a<=1e-8)!==(b<=1e-8)&&Number.isFinite(a+b)){
      const r=Math.max(0,Math.min(1,a/(a-b)));
      keep.push(p.map((w,k)=>w+r*(q[k]-w)));
     }
    }
    if(keep.length<3)return;
    poly=keep;
   }
   if(poly.length===4)faces.push(poly);
   else for(let i=1;i<poly.length-1;i++)faces.push([poly[0],poly[i],poly[i+1],poly[i+1]])
  }
  let idx=0;
  for(let z=0;z<=n;z++){v.z=z*h-L;for(let y=0;y<=n;y++){v.y=y*h-L;for(let x=0;x<=n;x++){v.x=x*h-L;values[idx++]=distance(v)}}}
  for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const base=x+N*y+N2*z;
   let mask=0;
   for(let j=0;j<8;j++)if(values[base+offsets[j]]<=0)mask|=1<<j;
   if(!mask||mask===255)continue;
   let a=0,b=0,c=0,count=0;
   for(let j=0;j<8;j++){
    const v0=values[base+offsets[j]];
    for(let k=0;k<3;k++){
     const bit=1<<k;if(j&bit)continue;
     const v1=values[base+offsets[j|bit]];
     if((v0<=0)===(v1<=0)||!Number.isFinite(v0+v1))continue;
     const r=v0/(v0-v1);
     a+=(j&1)+(k===0?r:0);b+=((j>>1)&1)+(k===1?r:0);c+=((j>>2)&1)+(k===2?r:0);count++
    }
   }
   if(!count)continue;
   v.x=(x+a/count)*h-L;v.y=(y+b/count)*h-L;v.z=(z+c/count)*h-L;
   if(type==='equation'&&!inside(v))continue;
   verts[base]=[v.x,v.y,v.z];
   for(let k=0;k<3;k++){
    const j=(k+1)%3,l=(k+2)%3;
    if((mask&1)===((mask>>(1<<k))&1)||![x,y,z][j]||![x,y,z][l])continue;
    const quad=[verts[base],verts[base-strides[j]],verts[base-strides[j]-strides[l]],verts[base-strides[l]]];
    if(quad.every(Boolean)){
     if(type==='equation'&&obj.hasLimits)clipped(quad);else faces.push(quad)
    }
   }
  }
 }
 pieces.count=lines.length+faces.length+points.length+arrows.length+flat.length;
 return pieces
}
return {compile,geometry,parameters,normalize}
})();
