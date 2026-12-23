// Iterated integration over the same sections used in the drawing.
// The numeric branch uses LabMath; the independent symbolic branch deliberately
// accepts a smaller set for which it can construct and check an antiderivative.
window.Quadrature=(()=>{
'use strict';
const {abs,sin,cos,PI}=Math;
const err=msg=>{throw new Error(msg)};
const funcs=new Set(('sin cos tan tg cot ctg asin acos atan arcsin arccos arctan arccot sinh cosh tanh coth exp ln log log10 abs sqrt cbrt floor round ceil sign min max pow atan2').split(' '));
const variable=v=>({kind:'var',v}),number=v=>({kind:'num',v:String(v)});
const bin=(kind,a,b)=>({kind,a,b});

// Preserve the precedence and implicit products of LabMath. Keep the original
// variable names for TeX, including model parameters such as a, b and R.
function parse(src){
 if(typeof src!=='string'||src.length>300)err('Формула должна содержать не более 300 знаков');
 const s=src.replace(/\s+/g,'').replaceAll('π','(pi)').replaceAll('√','sqrt')
  .replaceAll('²','^2').replaceAll('³','^3').replace(/[−–]/g,'-').replace(/[·×⋅]/g,'*')
  .replaceAll('÷','/').replace(/[хХ]/g,'x').replace(/[уУ]/g,'y').replaceAll('**','^').replace(/\|([^|]+)\|/g,'abs($1)');
 const tokens=[];
 for(let i=0;i<s.length;){
  const part=s.slice(i);
  const n=part.match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
  if(n){tokens.push(number(n[0]));i+=n[0].length;continue}
  const name=part.match(/^(?:atan2|log10|[a-zA-Z]+)/)?.[0];
  if(name){
   i+=name.length;
   if(funcs.has(name))tokens.push(name);
   else if(name==='pi'||name==='e')tokens.push(variable(name));
   else for(const v of name){
    if(!'xyztuv'.includes(v)&&!Object.hasOwn(LabMath.parameters,v))err('Проверьте обозначения в формуле');
    tokens.push(variable(v))
   }
   continue
  }
  if(!'+-*/^(),'.includes(s[i]))err('В поле функции нужно одно выражение, без знаков равенства и неравенства');
  tokens.push(s[i++])
 }
 let at=0;
 const pri={'+':1,'-':1,'*':2,'/':2,'^':4};
 function expression(min=0,depth=0){
  if(depth>64)err('Упростите запись формулы');
  const t=tokens[at++];let a;
  if(typeof t==='object')a=t;
  else if(t==='+'||t==='-'){
   const u=expression(3,depth+1);
   a=t==='+'?u:{kind:'neg',a:u}
  }else if(t==='('){
   a=expression(0,depth+1);
   if(tokens[at++]!==')')err('Закройте скобку')
  }else if(funcs.has(t)){
   if(tokens[at++]!=='(')err('Укажите аргумент функции в скобках');
   const args=[expression(0,depth+1)];
   while(tokens[at]===','){at++;args.push(expression(0,depth+1))}
   if(tokens[at++]!==')')err('Проверьте скобки функции');
   if(t!=='min'&&t!=='max'&&args.length!==(['atan2','pow'].includes(t)?2:1))err('Проверьте число аргументов функции');
   a=t==='pow'?bin('^',...args):{kind:'call',name:t,args}
  }else err('Введите число или переменную');
  while(at<tokens.length&&tokens[at]!==','&&tokens[at]!==')'){
   const token=tokens[at],op=typeof token==='string'&&Object.hasOwn(pri,token)?token:'*';
   const p=pri[op];if(p<min)break;
   if(token===op)at++;
   a=bin(op,a,expression(p+(op==='^'?0:1),depth+1))
  }
  return a
 }
 const root=expression();
 if(at!==tokens.length)err('Проверьте скобки и запятые');
 return root
}
const phi='\\varphi',angC='\\cos\\varphi',angS='\\sin\\varphi';
const polar=mode=>['polar','radial','cyl','sph'].includes(mode);
const radialSquare=(node,mode)=>{
 if(!polar(mode)||node.kind!=='+')return false;
 const axes=[];
 function visit(n){
  if(n.kind==='+')return visit(n.a)&&visit(n.b);
  if(n.kind!=='^'||n.a.kind!=='var'||n.b.kind!=='num'||+n.b.v!==2)return false;
  axes.push(n.a.v);return true
 }
 return visit(node)&&axes.sort().join('')===(mode==='sph'?'xyz':'xy')
};
function simplify(node,mode){
 if(radialSquare(node,mode))return bin('^',variable('r'),number(2));
 if(node.kind==='call'){
  if(node.name==='sqrt'&&radialSquare(node.args[0],mode))return variable('r');
  return {...node,args:node.args.map(a=>simplify(a,mode))}
 }
 if(!node.a)return node;
 return {...node,a:simplify(node.a,mode),b:node.b&&simplify(node.b,mode)}
}
const paren=x=>'\\left('+x+'\\right)';
const names={tg:'tan',ctg:'cot',asin:'arcsin',acos:'arccos',atan:'arctan',log10:'log_{10}'};
function emit(node,mode,precedence=0){
 let s,rank=5;
 const sub=(a,p)=>emit(a,mode,p);
 const r=mode==='sph'?'\\rho':'r';
 switch(node.kind){
  case 'num':s=String(node.v).replace(/[eE]([+-]?\d+)$/,'\\cdot 10^{$1}');if(s.includes('10^'))rank=2;break;
  case 'var':{
   const v=node.v;
   if(polar(mode)&&(v==='x'||v==='y')){
    s=r+(mode==='sph'?'\\sin\\theta':'')+(v==='x'?angC:angS);rank=2
   }else if(mode==='sph'&&v==='z'){s='\\rho\\cos\\theta';rank=2}
   else s=v==='pi'?'\\pi':v==='r'?r:v;
   break
  }
  case 'neg':rank=3;s='-'+sub(node.a,3);break;
  case '+':case '-':rank=1;s=sub(node.a,1)+node.kind+sub(node.b,node.kind==='-'?2:1);break;
  case '*':rank=2;s=sub(node.a,2)+'\\,'+sub(node.b,node.b.kind==='neg'?4:2);break;
  case '/':rank=4;s='\\frac{'+sub(node.a)+'}{'+sub(node.b)+'}';break;
  case '^':rank=4;s=sub(node.a,5)+'^{'+sub(node.b)+'}';break;
  case 'call':{
   const a=node.args.map(q=>sub(q)).join(',\\,');
   const fn=names[node.name]||node.name;
   if(fn==='sqrt'||fn==='cbrt')s='\\sqrt'+(fn==='cbrt'?'[3]':'')+'{'+a+'}';
   else if(fn==='abs')s='\\left|'+a+'\\right|';
   else if(fn==='floor'||fn==='ceil')s='\\left\\l'+fn+' '+a+'\\right\\r'+fn;
   else s=(['round','sign','arccot','atan2'].includes(fn)?'\\operatorname{'+fn+'}':'\\'+fn)+paren(a);
   break
  }
 }
 return rank<precedence?paren(s):s
}
const tex=(source,mode='xy')=>emit(simplify(parse(source),mode),mode);

// Generate the open Gauss–Legendre rules once. Smooth the two ends using a
// sine map so that square-root boundaries have a regular transformed integrand.
const rules=new Map();
function rule(n){
 if(rules.has(n))return rules.get(n);
 const table=[];
 for(let j=0;j<n;j++){
  let t=cos(PI*(j+.75)/(n+.5)),slope;
  for(let step=0;step<12;step++){
   let a=1,b=t;
   for(let k=2;k<=n;k++){const next=((2*k-1)*t*b-(k-1)*a)/k;a=b;b=next}
   slope=n*(a-t*b)/(1-t*t);
   t-=b/slope;
   if(abs(b/slope)<1e-15)break
  }
  const h=t*PI/2;
  table.push([sin(h),PI*cos(h)/((1-t*t)*slope*slope)])
 }
 rules.set(n,table);return table
}
function partition(a,b,angle){
 const list=[a];
 if(angle){
  for(let j=Math.floor(a/(PI/2))+1;j*PI/2<b&&list.length<10;j++)list.push(j*PI/2)
 }else if(a<0&&b>0)list.push(0);
 list.push(b);
 return list
}
const badInput='Функция не определена на части области. Проверьте знаменатель, корни и логарифмы.';
function quadrature(sol,mode,f,n,budget){
 let value=0,mass=0,compensate=0;
 const table=rule(n);
 const radial=mode==='radial',standardPolar=mode==='polar';
 function add(term){
  if(!Number.isFinite(term))err(badInput);
  const t=term-compensate,newSum=value+t;
  compensate=(newSum-value)-t;value=newSum;mass+=abs(term)
 }
 for(const part of sol.parts){
  const bounds=partition(part.lo,part.hi,standardPolar);
  for(let j=1;j<bounds.length;j++){
   const start=bounds[j-1],finish=bounds[j],half=(finish-start)/2,mid=start+half;
   if(half<=0)continue;
   for(const [point,w]of table){
    if(--budget.slices<0)err('Слишком много участков для надёжного расчёта. Попробуйте другой порядок или систему координат.');
    const outer=mid+point*half;
    const intervals=(sol.approximate||!part.bands?.length)&&sol.slice?sol.slice(outer):
     part.bands.map(b=>[b.lo(outer),b.hi(outer)]);
    const c=standardPolar?cos(outer):0,s=standardPolar?sin(outer):0;
    for(const [lo,hi]of intervals){
     if(!Number.isFinite(lo)||!Number.isFinite(hi))err('Не удалось определить границы сечения.');
     if(hi<=lo)continue;
     const limits=partition(lo,hi,radial);
     for(let k=1;k<limits.length;k++){
      if((budget.points-=n)<0)err('Слишком много сечений для надёжного расчёта. Попробуйте другой порядок.');
      const h=(limits[k]-limits[k-1])/2,center=limits[k-1]+h;
      const scale=w*half*h;
      for(const [v,weight]of table){
       const u=center+v*h;
       let y;
       if(standardPolar)y=u*f(u*c,u*s);
       else if(radial)y=outer*f(outer*cos(u),outer*sin(u));
       else y=mode==='yx'?f(u,outer):f(outer,u);
       add(weight*scale*y)
      }
     }
    }
   }
  }
 }
 if(!Number.isFinite(value)||!Number.isFinite(mass))err(badInput);
 return {value,mass}
}
function numeric(sol,mode,f){
 const budget={points:550000,slices:5000};
 let previous,answer;
 const caution='При сгущении сетки результат меняется. Проверьте разрывы и сравните с другим порядком интегрирования.';
 for(const n of [10,22,44,88,132]){
  let sample;
  try{sample=quadrature(sol,mode,f,n,budget)}
  catch(e){
   if(e.message===badInput||!answer)throw e;
   return {...answer,warning:e.message}
  }
  if(previous){
   const {value,mass}=sample;
   const error=Math.max(abs(value-previous.value),Number.EPSILON*mass*40);
   const massChange=abs(mass-previous.mass)/Math.max(mass,previous.mass,1e-300);
   answer={value,error};
   if(error<=1e-8*Math.max(abs(value),mass*.01,1e-10)&&massChange<.002)return answer;
   if(n>=88&&massChange>.035&&mass>previous.mass&&abs(value)<.0001*mass)
    err('Модуль функции даёт неустойчивый интеграл. Нельзя считать, что положительная и отрицательная части сокращаются.');
  }
  previous=sample
 }
 // Don't display a seemingly meaningful finite value for a likely pole.
 if(answer.error>.005*previous.mass)err('Устойчивое значение не найдено. Проверьте, нет ли разрыва или расходящегося интеграла.');
 return {...answer,warning:caution}
}

// Reduced rationals. Bound complexity before attempting substitutions: a valid
// numeric input should not expand into a huge symbolic polynomial in the UI.
function check(ok){if(!ok)throw new Error('Численный метод')}
function Q(p,q=1n){
 if(typeof p!=='bigint')p=BigInt(p);
 if(typeof q!=='bigint')q=BigInt(q);
 check(q!==0n);
 if(q<0n){p=-p;q=-q}
 let a=p<0n?-p:p,b=q;
 while(b)[a,b]=[b,a%b];
 p/=a;q/=a;
 check(p.toString().length<54&&q.toString().length<54);
 return {p,q}
}
const q0=Q(0),q1=Q(1);
const plus=(a,b)=>Q(a.p*b.q+b.p*a.q,a.q*b.q),prod=(a,b)=>Q(a.p*b.p,a.q*b.q);
const negative=a=>Q(-a.p,a.q);
const real=a=>Number(a.p)/Number(a.q);
function decimal(x){
 const m=String(x).match(/^(-?)(\d*)\.?(\d*)$/);
 check(m&&m[2].length+m[3].length<=9);
 return Q(BigInt(m[1]+m[2]+m[3]),10n**BigInt(m[3].length))
}
function rootQ(x){
 check(x.p>=0n);
 const a=BigInt(Math.round(Math.sqrt(Number(x.p)))),b=BigInt(Math.round(Math.sqrt(Number(x.q))));
 check(a*a===x.p&&b*b===x.q);return Q(a,b)
}
function term(a,body=''){
 const p=a.p<0n?-a.p:a.p;
 const top=(body&&p===1n?'':String(p))+body;
 return (a.p<0n?'-':'')+(a.q===1n?top:'\\frac{'+top+'}{'+a.q+'}')
}
const powerTex=(s,n)=>n===0?'':n===1?s:s+'^{'+(n%1?String(2*n)+'/2':n)+'}';
function collect(terms){
 let s='';
 for(const [c,t] of terms)if(c.p!==0n)s+=(s&&c.p>0n?'+':'')+term(c,t);
 return s||'0'
}
// Three exponents represent x,y,r. In polar mode the first two slots stand for
// cos(φ) and sin(φ). Half-powers allow inverted parabolas, e.g. x=√y.
const all=p=>Array.from(p,([key,value])=>[key.split(',').map(Number),value]);
const mono=(a,i=0,j=0,k=0)=>a.p===0n?new Map():new Map([[[i,j,k].join(','),a]]);
const one=mono(q1),zero=new Map();
const add=(p,q)=>{
 const out=new Map(p);
 for(const [key,c] of q){
  const v=plus(out.get(key)||q0,c);
  if(v.p===0n)out.delete(key);else out.set(key,v)
 }
 check(out.size<=48);return out
};
const scale=(p,a)=>a.p===0n?zero:new Map(Array.from(p,([key,c])=>[key,prod(c,a)]));
const sub=(p,q)=>add(p,scale(q,Q(-1)));
function mul(p,q){
 check(p.size*q.size<=240);
 let v=zero;
 const pairs=all(q);
 for(const [a,c]of all(p))for(const [b,d]of pairs){
  const exps=a.map((n,i)=>n+b[i]);check(exps.every(n=>n<=32));
  v=add(v,mono(prod(c,d),...exps))
 }
 return v
}
function constant(p){
 check(!p.size||p.size===1&&p.has('0,0,0'));
 return p.get('0,0,0')||q0
}
function power(p,n){
 check(n>=0&&n<=32);
 if(n%1!==0){
  check(n%1===.5&&p.size<=1);
  if(!p.size)return zero;
  const [[e,c]]=all(p);
  check(e.every(i=>i===0||i===1));
  return power(mono(rootQ(c),...e.map(i=>i/2)),2*n)
 }
 let r=one;
 for(let i=0;i<n;i++)r=mul(r,p);
 return r
}
function polynomial(a,params,mode){
 const read=n=>polynomial(n,params,mode);
 switch(a.kind){
  case 'num':return mono(decimal(a.v));
  case 'var':
   if(a.v==='x')return mono(q1,1,0,mode==='polar'?1:0);
   if(a.v==='y')return mono(q1,0,1,mode==='polar'?1:0);
   if(a.v==='r')return mono(q1,0,0,1);
   check(Object.hasOwn(LabMath.parameters,a.v));return mono(decimal(params[a.v]));
  case 'neg':return scale(read(a.a),Q(-1));
  case '+':return add(read(a.a),read(a.b));
  case '-':return sub(read(a.a),read(a.b));
  case '*':return mul(read(a.a),read(a.b));
  case '/':{const c=constant(read(a.b));return scale(read(a.a),Q(c.q,c.p))}
  case '^':return power(read(a.a),real(constant(read(a.b))));
  case 'call':
   if(a.name==='sqrt')return power(read(a.args[0]),.5);
   if(mode==='angle'&&a.args[0].kind==='var'&&a.args[0].v==='x'){
    if(a.name==='cos')return mono(q1,1);
    if(a.name==='sin')return mono(q1,0,1)
   }
 }
 check(false)
}
function primitive(p,index){
 let out=zero;
 for(const [e,c]of all(p)){
  e[index]++;
  out=add(out,mono(prod(c,Q(2,2*e[index])),...e))
 }
 return out
}
function put(p,index,bound){
 let out=zero;
 for(const [e,c]of all(p)){
  const n=e[index];e[index]=0;
  out=add(out,mul(mono(c,...e),power(bound,n)))
 }
 return out
}
function evaluate(p,index,lower,upper){return sub(put(p,index,upper),put(p,index,lower))}
function write(p,angle=false){
 const parts=all(p).sort(([a],[b])=>b[2]-a[2]||b[0]-a[0]||b[1]-a[1]);
 return collect(parts.map(([[i,j,k],c])=>[c,powerTex('r',k)+(angle?
  (i?powerTex('\\cos',i)+'\\varphi':'')+(j?powerTex('\\sin',j)+'\\varphi':''):
  powerTex('x',i)+powerTex('y',j))]))
}
function endpoint(label,value,angle=false){
 const txt=String(label??value);
 const m=txt.match(/^(-?)(?:\\frac\{(\d*)(\\pi)?\}\{(\d+)\}|(\d*)(\\pi)?)$/);
 check(m);
 const unit=!!(m[3]||m[6]);
 const q=Q((m[1]==='-'?-1:1)*Number(m[2]||m[5]||1),Number(m[4]||1));
 check((unit===angle||q.p===0n)&&abs(real(q)*(unit?PI:1)-value)<3e-9);return q
}
const bracket=(p,v,a,b)=>'\\left['+p+'\\right]_{'+v+'='+a+'}^{'+v+'='+b+'}';
// PlaneSections serializes an exact fraction both as TeX (e.g. 4/9)
// and as a JS double. Recover only the very same fraction printed there.
function boundaryTree(b,side){
 const text=b[side+'Tex']||'';
 const expr=String(b[side+'Expr']).replace(/\b\d+\.\d{8,}\b/g,s=>{
  const x=+s;
  for(let q=2;q<=48;q++){
   const p=Math.round(x*q);
   if(abs(x-p/q)<=abs(x)*3e-15&&text.includes('\\frac{'+p+'}{'+q+'}'))return '('+p+'/'+q+')'
  }
  return s
 });
 return parse(expr)
}
function parseBound(b,side,params,mode){
 const expr=b[side+'Expr'];
 if(expr!=null)return polynomial(boundaryTree(b,side),params,mode);
 const text=b[side+'Tex'];
 if(/^-?\d+(?:\.\d+)?$/.test(text))return mono(decimal(text));
 check(false)
}
// Integrate cos^i(φ) sin^j(φ) exactly by reducing one exponent by two.
// Each result consists of a polynomial in cos,sin and a multiple of φ.
function anglePrimitive(p){
 let q=zero,linear=q0;
 for(const [[i,j,k],a]of all(p)){
  check(k===0&&Number.isInteger(i)&&Number.isInteger(j));
  let m=i,n=j,c=a;
  while(m>=1){
   const d=prod(c,Q(1,m+n));
   q=add(q,mono(d,m-1,n+1));c=prod(d,Q(m-1));m-=2
  }
  while(n>=1){
   const d=prod(c,Q(1,n));
   q=add(q,mono(negative(d),1,n-1));c=prod(d,Q(n-1));n-=2
  }
  linear=plus(linear,c)
 }
 return {q,linear}
}
// At multiples of π/4 every monomial is rational or a rational times √2.
// Also handle π/6, π/3, etc. where √3 plays the same role.
function angleValue(p,u){
 const twelfths=Math.round(real(u)*12);
 check(abs(twelfths-12*real(u))<1e-12&&(twelfths%2===0||twelfths%3===0));
 const angle=twelfths*PI/12;
 const entry=x=>[Math.sign(x),Math.round(4*x*x)];
 const [signC,C]=entry(cos(angle)),[signS,S]=entry(sin(angle));
 const values=[q0,q0,q0,q0];
 for(const [[i,j],c]of all(p)){
  if(!C&&i||!S&&j)continue;
  let factor=Number(signC)**i*Number(signS)**j,root=1;
  for(const [b,n]of [[C,i],[S,j]]){
   factor*=b**Math.floor(n/2);
   if(n%2){if(b===4)factor*=2;else root*=b}
  }
  if(root===4){root=1;factor*=2}
  check(Number.isSafeInteger(factor)&&root<=3);
  values[root-1]=plus(values[root-1],prod(c,Q(BigInt(factor),2n**BigInt(i+j))))
 }
 return values
}
const sumValues=(a,b)=>a.map((v,i)=>plus(v,b[i]));
function angleDefinite(primitive,a,b){
 const {q,linear}=primitive;
 const r=sumValues(angleValue(q,b),angleValue(q,a).map(negative));
 r[3]=prod(linear,plus(b,negative(a)));return r
}
const valueTex=r=>collect(r.map((v,i)=>[v,['','\\sqrt{2}','\\sqrt{3}','\\pi'][i]]));
function writeAngular({q,linear}){
 const x=write(q,true);
 if(!linear.p)return x;
 return (x==='0'?'':x+(linear.p>0n?'+':''))+term(linear,phi)
}

// On a circular or elliptic arc use x=c+A sin t and √g(x)=B cos t.
// Handle a clipped segment as well as a full ellipse. Only use this branch
// when the substitution and endpoint angles have exact rational descriptions.
function arcIntegral(b,lo,hi,params,outer,anti,first){
 let radicand;
 function replaceRadical(a){
  if(a.kind==='call'&&a.name==='sqrt'){
   const g=polynomial(a.args[0],params,'xy');
   if(radicand)check(sub(radicand,g).size===0);
   radicand=g;
   return variable('r')
  }
  if(!a.a)return a;
  return {...a,a:replaceRadical(a.a),b:a.b&&replaceRadical(a.b)}
 }
 const expressions=['lo','hi'].map(key=>polynomial(replaceRadical(boundaryTree(b,key)),params,'xy'));
 check(!!radicand);
 const coeff=[q0,q0,q0];
 for(const [e,c]of all(radicand)){
  check(e[1-outer]===0&&e[2]===0&&[0,1,2].includes(e[outer]));coeff[e[outer]]=c
 }
 const [c0,c1,c2]=coeff;
 check(c2.p<0n);
 const center=prod(c1,Q(-c2.q,2n*c2.p));
 const vertical2=plus(c0,negative(prod(c2,prod(center,center))));
 const A=rootQ(prod(vertical2,Q(-c2.q,c2.p))),B=rootQ(vertical2);
 const coordinate=add(mono(center),mono(A,0,1)),radical=mono(B,1);
 const endpointAngle=q=>{
  const v=prod(plus(q,negative(center)),Q(A.q,A.p));
  check(2n%v.q===0n&&abs(real(v))<=1);
  return real(v)===0?q0:real(v)===1?Q(1,2):real(v)===-1?Q(-1,2):Q(Math.sign(real(v)),6)
 };
 const alpha=endpointAngle(lo),beta=endpointAngle(hi);
 function transform(p,inside,other){
  let out=zero;
  for(const [e,c]of all(p)){
   const f=mul(power(coordinate,e[outer]),power(inside,e[1-outer]));
   out=add(out,scale(mul(f,power(other,e[2])),c))
  }
  return out
 }
 const [low,high]=expressions.map(p=>transform(p,zero,radical));
 const section=sub(transform(anti,high,zero),transform(anti,low,zero));
 const area=mul(section,mono(A,1));
 const G=anglePrimitive(area),value=angleDefinite(G,alpha,beta);
 const v='xy'[outer];
 const asT=s=>s.replaceAll(phi,' t');
 const angleTex=q=>q.p===0n?'0':term(q,'\\pi');
 return {value,lines:[first,
  v+'='+asT(write(coordinate,true))+',\\quad d'+v+'='+term(A,'\\cos t')+'\\,dt',
  '\\int_{'+angleTex(alpha)+'}^{'+angleTex(beta)+'}'+paren(asT(write(area,true)))+'\\,dt',
  bracket(asT(writeAngular(G)),'t',angleTex(alpha),angleTex(beta))+'='+valueTex(value)
 ]}
}
function symbolic(sol,tree,params,mode){
 const polarMode=polar(mode);
 const p=polynomial(simplify(tree,mode),params,polarMode?'polar':'xy');
 const outer=mode==='xy'?0:mode==='yx'?1:null,inner=polarMode?2:1-outer;
 const antiderivative=primitive(polarMode?mul(p,mono(q1,0,0,1)):p,inner);
 const x=polarMode?phi:'xy'[outer],y=polarMode?'r':'xy'[inner];
 const count=sol.parts.reduce((n,p)=>n+p.bands.length,0);
 check(count>0&&count<=6&&p.size<=20);
 let sum=[q0,q0,q0,q0],steps=[],pieces=[];
 const partial=[];
 const used=new Set();
 function variables(n){
  if(n.kind==='var'&&Object.hasOwn(LabMath.parameters,n.v))used.add(n.v);
  if(n.a)variables(n.a);if(n.b)variables(n.b);n.args?.forEach(variables)
 }
 variables(tree);
 const variableNames=[...used];
 if(variableNames.length)steps.push(variableNames.map(v=>v+'='+term(decimal(params[v]))).join(',\\quad '));
 if(mode!=='radial')for(const part of sol.parts)for(const b of part.bands){
  partial.push(bracket(write(antiderivative,polarMode),y,b.loTex,b.hiTex))
 }
 try{
  for(const part of sol.parts)for(const b of part.bands){
   const lo=endpoint(part.loTex,part.lo,mode==='polar'),hi=endpoint(part.hiTex,part.hi,mode==='polar');
   let contribution;
   if(mode==='radial'){
    // Constant angular bounds and a rotationally symmetric integrand.
    check(all(p).every(([[i,j]])=>!i&&!j));
    const alpha=endpoint(b.loTex,b.lo((part.lo+part.hi)/2),true),beta=endpoint(b.hiTex,b.hi((part.lo+part.hi)/2),true);
    const factor=plus(beta,negative(alpha));
    const value=prod(factor,constant(evaluate(antiderivative,2,mono(lo),mono(hi))));
    contribution=[q0,q0,q0,value];
    const integrand=write(mul(p,mono(q1,0,0,1)));
    steps.push(bracket((integrand==='1'?'':paren(integrand))+phi,phi,b.loTex,b.hiTex)+'='+term(factor,'\\pi')+paren(integrand));
    steps.push(term(factor,'\\pi')+bracket(write(antiderivative),'r',part.loTex,part.hiTex)+'='+valueTex(contribution))
   }else if(!polarMode&&[b.loExpr,b.hiExpr].some(e=>e?.includes('sqrt'))&&/\^2/.test(b.loExpr+b.hiExpr)){
    const arc=arcIntegral(b,lo,hi,params,outer,antiderivative,partial[pieces.length]);
    contribution=arc.value;steps.push(...arc.lines)
   }else{
    const inputs=polarMode?'angle':'xy';
    const a=parseBound(b,'lo',params,inputs),z=parseBound(b,'hi',params,inputs);
    const reduced=evaluate(antiderivative,inner,a,z);
    steps.push(bracket(write(antiderivative,polarMode),y,b.loTex,b.hiTex)+'='+write(reduced,polarMode));
    let primitiveText;
    if(polarMode){
     const primitive2=anglePrimitive(reduced);
     primitiveText=writeAngular(primitive2);contribution=angleDefinite(primitive2,lo,hi)
    }else{
     const primitive2=primitive(reduced,outer);
     primitiveText=write(primitive2);
     contribution=[constant(evaluate(primitive2,outer,mono(lo),mono(hi))),q0,q0,q0]
    }
    steps.push(bracket(primitiveText,x,part.loTex,part.hiTex)+'='+valueTex(contribution))
   }
   sum=sumValues(sum,contribution);pieces.push(valueTex(contribution))
  }
  const exactTex=valueTex(sum);
  if(count>1)steps.push(pieces.map(s=>s.includes('+')||s.includes('-')?paren(s):s).join('+')+'='+exactTex);
  return {steps,exactTex,value:sum.reduce((a,c,i)=>a+real(c)*[1,Math.SQRT2,Math.sqrt(3),PI][i],0)}
 }catch{return partial.length&&partial.every(s=>s.length<360)?{partial}:null}
}
function integrate(solution,{source='1',params={},mode=solution.mode||'xy'}={}){
 if(!['xy','yx','polar','radial'].includes(mode))err('Выберите порядок двойного интегрирования');
 if(!solution.parts?.length)return {value:NaN,error:NaN,warning:'Нет сечений положительной длины.'};
 const parsed=parse(source);
 const expr=LabMath.compile('('+source.replaceAll('π','(pi)')+')=0');
 if(expr.usesZ)err('Для двойного интеграла укажите функцию от x и y');
 const v={...LabMath.parameters,...params,x:0,y:0};
 const f=(x,y)=>{v.x=x;v.y=y;return expr.distance(v)};
 let result;
 try{result=numeric(solution,mode,f)}catch(e){return {value:NaN,error:NaN,warning:e.message}}
 // Except for directly checked polynomial cases, the estimate is the change
 // between quadrature rules. It cannot measure uncertainty of sampled limits.
 if(solution.clipped){
  result.warning=result.warning||'Результат относится только к части области внутри окна.';
  return result
 }
 if(solution.approximate){
  result.warning=result.warning||'Границы подобраны численно. Оценка погрешности не учитывает неточность границ.';
  return result
 }
 if(!result.warning){
  try{
   const sym=symbolic(solution,parsed,v,mode);
   if(sym?.exactTex&&abs(sym.value-result.value)<=Math.max(8*result.error,1e-10*Math.max(1,abs(result.value)))&&sym.steps.every(x=>x.length<480)){
    result.exactTex=sym.exactTex;result.steps=sym.steps;
    if(sym.value===0&&abs(result.value)<=Math.max(result.error*8,1e-13))result.value=0
   }else if(sym?.partial)result.steps=sym.partial
  }catch{/* Outside the intentionally limited exact grammar. */}
 }
 return result
}
return {tex,integrate,parse,emit}
})();
