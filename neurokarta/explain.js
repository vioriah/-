// Single-variable exercises. Reuse the graph's closed grammar and its TeX
// emitter. All graph rows are compiled before the explanation is returned.
window.ExplainMath=(()=>{
'use strict';
const Q=window.Quadrature,raw=String.raw,stop=()=>{throw new Error('unsupported')};
const N=v=>{if(!Number.isFinite(v))stop();return v<0?{kind:'neg',a:N(-v)}:{kind:'num',v:String(v)}};
const X={kind:'var',v:'x'},one=N(1),zero=N(0),two=N(2);
const op=(kind,a,b)=>({kind,a,b}),fn=(name,a)=>({kind:'call',name,args:[a]});
const is=(q,v)=>q.kind==='num'&&+q.v===v;
const depends=t=>!!t&&(t.kind==='var'?t.v==='x':t.args?t.args.some(depends):depends(t.a)||depends(t.b));
const tex=q=>Q.emit(q,'xy');
const par=t=>raw`\left(${t}\right)`;
const trim=n=>String(+n.toPrecision(11)),approx=n=>trim(n).replace(/e([+-]?\d+)$/,raw`\cdot 10^{$1}`);
function write(q,p=0){
 const {kind:k,a,b}=q;
 if(k==='num'||k==='var')return q.v;
 if(k==='call')return q.name+'('+write(q.args[0])+')';
 const rank={'+':1,'-':1,'*':2,'/':2,'neg':3,'^':4}[k];
 const s=k==='neg'?'-'+write(a,2):write(a,rank+(k==='^'?1:0))+k+write(b,rank+(k==='-'||k==='/'?1:0));
 return p>rank?'('+s+')':s
}
function callable(q){const g=LabMath.compile('y='+write(q)).explicit;return x=>g({x})}
const value=q=>callable(q)(0);
const neg=a=>is(a,0)?a:a.kind==='neg'?a.a:op('neg',a);
const isNum=t=>t.kind==='num'||t.kind==='neg'&&isNum(t.a);
const int=(t)=>isNum(t)&&Number.isSafeInteger(value(t));
function add(a,b){
 if(is(a,0))return b;if(is(b,0))return a;
 if(b.kind==='neg')return sub(a,b.a);
 if(int(a)&&int(b))return N(value(a)+value(b));
 return op('+',a,b)
}
function sub(a,b){
 if(is(b,0))return a;if(is(a,0))return neg(b);
 if(b.kind==='neg')return add(a,b.a);
 if(int(a)&&int(b))return N(value(a)-value(b));
 return op('-',a,b)
}
function mul(a,b){
 if(is(a,0)||is(b,0))return zero;
 if(is(a,1))return b;if(is(b,1))return a;
 if(a.kind==='neg')return neg(mul(a.a,b));
 if(b.kind==='neg')return neg(mul(a,b.a));
 if(isNum(b)&&!isNum(a))return mul(b,a);
 if(int(a)&&int(b))return N(value(a)*value(b));
 if(int(a)&&b.kind==='*'&&int(b.a))return mul(mul(a,b.a),b.b);
 if(b.kind==='/'&&int(a)&&int(b.b)&&value(a)===value(b.b))return b.a;
 return op('*',a,b)
}
function div(a,b){
 if(is(b,0))stop();if(is(a,0)||is(b,1))return a;
 if(a.kind==='neg')return neg(div(a.a,b));
 if(b.kind==='neg')return neg(div(a,b.a));
 if(int(a)&&int(b)&&value(a)%value(b)===0)return N(value(a)/value(b));
 return op('/',a,b)
}
function pow(a,b){
 if(is(b,0)||is(a,1))return one;
 if(is(b,1))return a;
 if(isNum(a)&&int(b)&&Math.abs(value(b))<32&&Number.isSafeInteger(value(a)**value(b)))return N(value(a)**value(b));
 return op('^',a,b)
}
const square=a=>pow(a,two);
const unary=new Set('sin cos tan tg cot ctg exp ln log sqrt abs atan arctan asin acos arcsin arccos sinh cosh tanh'.split(' '));
function parse(s){
 if(s.length>176||/x\d/.test(s)||/\d\s+\d/.test(s)||/\d\.(?:\d*)\./.test(s))stop();
 // Common printed notation with no parentheses around a single argument.
 s=s.replace(/(x|\))\s*(?=(?:sin|cos|tan|tg|ctg|ln|log|exp|sqrt|e\^))/g,'$1*')
    .replace(/(sin|cos|tan|tg|ctg|ln|log|exp|sqrt)\s*(\d+)\s*x(?!\^)/g,'$1($2*x)')
    .replace(/(sin|cos|tan|tg|ctg|ln|log|exp|sqrt)\s*\^([2-9])\s*(x|\([^()]+\))/g,'$1($3)^$2')
    .replace(/(sin|cos|tan|tg|ctg|ln|log|exp|sqrt)\s*(x(?:\^\d+)?)/g,'$1($2)')
    .replace(/пи(?![а-я])/gu,'pi');
 const node=Q.parse(s);
 let count=0;
 (function inspect(t){
  if(!t)return;
  if(++count>75)stop();
  if(t.kind==='num'&&(!Number.isFinite(+t.v)||+t.v>1e9))stop();
  if(t.kind==='var'&&!['pi','e','x'].includes(t.v))stop();
  if(t.kind==='call'&&(!unary.has(t.name)||t.args.length!==1))stop();
  if(t.args)t.args.forEach(inspect);else{inspect(t.a);inspect(t.b)}
  if(!depends(t)&&!Number.isFinite(value(t)))stop()
 })(node);
 return node
}
// Build a coefficient vector only when the whole input is a polynomial.
function polynomial(q){
 const {kind:k,a,b}=q;
 if(k==='num')return [+q.v];
 if(k==='var')return q.v==='x'?[0,1]:null;
 if(k==='call')return null;
 const u=polynomial(a);if(!u)return null;
 if(k==='neg')return u.map(c=>-c);
 const v=polynomial(b);if(!v)return null;
 const clean=p=>{while(p.length>1&&p.at(-1)===0)p.pop();return p.every(v=>Number.isFinite(v)&&Math.abs(v)<1e12)?p:null};
 if(k==='+'||k==='-')return clean(Array.from({length:Math.max(u.length,v.length)},(_,j)=>(u[j]||0)+(k==='+'?1:-1)*(v[j]||0)));
 if(k==='/')return v.length===1&&v[0]?clean(u.map(c=>c/v[0])):null;
 function product(p,r){
  if(p.length+r.length>19)return null;
  const w=Array(p.length+r.length-1).fill(0);
  p.forEach((c,i)=>r.forEach((d,j)=>w[i+j]+=c*d));
  return clean(w)
 }
 if(k==='*')return product(u,v);
 if(k==='^'&&v.length===1&&Number.isInteger(v[0])&&v[0]>=0&&v[0]<=16){
  let p=[1];for(let j=0;j<v[0]&&p;j++)p=product(p,u);return p
 }
 return null
}
function rational(x){
 if(!x||Number.isSafeInteger(x))return N(x);
 if(x<0)return neg(rational(-x));
 // Keep small fractional coefficients from integration readable.
 for(let b=1;b<=2000;b++){
  const a=Math.round(x*b);
  if(a&&Math.abs(x-a/b)<=Number.EPSILON*Math.abs(x)*8)return div(N(a),N(b))
 }
 return N(x)
}
function polyNode(p){
 let r=zero;
 for(let j=p.length-1;j>=0;j--){
  if(!p[j])continue;
  const c=rational(Math.abs(p[j])),xj=pow(X,N(j));
  const term=c.kind==='/'?div(mul(c.a,xj),c.b):mul(c,xj);
  r=p[j]>0?add(r,term):sub(r,term)
 }
 return r
}
const step=(title,body,tex)=>({title,body,tex});
function derive(f,steps){
 let visited=0;
 function d(t){
  if(++visited>100)stop();
  if(!depends(t))return zero;
  if(t.kind==='var')return one;
  const k=t.kind,a=t.args?.[0]||t.a,b=t.b;
  const u=d(a),v=b?d(b):null;
  let out,title,body;
  if(k==='neg')return neg(u);
  if(k==='+'||k==='-'){
   out=k==='+'?add(u,v):sub(u,v);
   title='Сумма и разность';body='Дифференцируем слагаемые отдельно. Производная постоянного слагаемого равна нулю.'
  }else if(k==='*'){
   out=add(mul(u,b),mul(a,v));
   if(!depends(a)||!depends(b)){
    title='Постоянный множитель';body='Выносим постоянный множитель за знак производной.'
   }else{
    title='Произведение';body='Берём производную первого множителя, затем второго и складываем оба произведения.'
   }
  }else if(k==='/'){
   out=depends(b)?div(sub(mul(u,b),mul(a,v)),square(b)):div(u,b);
   title='Частное';body='Из произведения производной числителя на знаменатель вычитаем произведение числителя на производную знаменателя. Делим результат на квадрат знаменателя.'
  }else if(k==='^'){
   if(!depends(b)){
    out=mul(mul(b,pow(a,sub(b,one))),u);
    title='Степенная функция';body='Умножаем на показатель, уменьшаем степень на единицу и умножаем на производную основания.'
   }else if(!depends(a)){
    if(value(a)<=0)stop();
    out=mul(mul(t,a.v==='e'?one:fn('ln',a)),v);
    title='Показательная функция';body='Умножаем исходную функцию на логарифм основания и на производную показателя.'
   }else{
    out=mul(t,add(mul(v,fn('ln',a)),mul(b,div(u,a))));
    title='Логарифмическое дифференцирование';body='При положительном основании логарифм степени равен произведению показателя на логарифм основания. Дифференцируем и умножаем на исходную функцию.'
   }
  }else if(k==='call'){
   const outer={
    sin:()=>fn('cos',a),cos:()=>neg(fn('sin',a)),tan:()=>div(one,square(fn('cos',a))),
    cot:()=>neg(div(one,square(fn('sin',a)))),exp:()=>t,ln:()=>div(one,a),
    sqrt:()=>div(one,mul(two,t)),abs:()=>div(a,t),
    atan:()=>div(one,add(one,square(a))),
    asin:()=>div(one,fn('sqrt',sub(one,square(a)))),
    acos:()=>neg(div(one,fn('sqrt',sub(one,square(a))))),
    sinh:()=>fn('cosh',a),cosh:()=>fn('sinh',a),tanh:()=>div(one,square(fn('cosh',a)))
   };
   const name=({tg:'tan',ctg:'cot',log:'ln',arcsin:'asin',arccos:'acos',arctan:'atan'})[t.name]||t.name;
   out=mul(outer[name](),u);
   title=a.v==='x'?'Табличная производная':'Правило цепочки';
   body=a.v==='x'?'Используем производную этой элементарной функции.':'Сначала дифференцируем внешнюю функцию, затем умножаем на производную её аргумента.'
  }else stop();
  const p=polynomial(out);if(p)out=polyNode(p);
  if(steps&&steps.length<12)steps.push(step(title,body,raw`${par(tex(t))}'=${tex(out)}`));
  return out
 }
 return d(f)
}
function derivative(f){
 const steps=[step('Записываем функцию','Ищем скорость изменения функции по x.',raw`f(x)=${tex(f)}`)];
 const g=derive(f,steps),answerTex=raw`f'(x)=${tex(g)}`;
 if(steps.length===1)steps.push(step('Базовая производная',depends(f)?'Производная x равна единице.':'Производная постоянной равна нулю.',answerTex));
 steps.push(step('Сравниваем графики','Первая кривая показывает функцию, вторая — производную. Положительная производная соответствует росту функции, отрицательная — убыванию. Формула действует там, где все её составляющие и исходная функция определены.',answerTex));
 return {title:'Производная функции',tags:['part','der'],steps,answer:"f′(x) = "+write(g),answerTex,expressions:['y='+write(f),'y='+write(g)],range:4}
}
// Try a symbolic rule only when its substitution is accounted for. Compare
// polynomial coefficients exactly instead of sampling a candidate derivative.
function primitive(t,steps){
 const p=polynomial(t);
 const done=(F,title,body,rule)=>{
  if(steps.length<10){
   if(rule)steps.push(step(title,body,rule));
   steps.push(step(rule?'Первообразная':title,rule?'Подставляем переменную обратно и выбираем одну первообразную.':body,
    raw`\int ${tex(t)}\,dx=${tex(F)}+C`))
  }
  return F
 };
 if(p){
  const F=polyNode([0,...p.map((c,j)=>c/(j+1))]);
  if(p.length>2&&t.kind==='*')steps.push(step('Раскрываем скобки','Собираем подобные степени x.',tex(t)+'='+tex(polyNode(p))));
  return done(F,'Интегрируем по степеням','Каждую степень увеличиваем на единицу и делим на полученный показатель. Постоянные множители сохраняем.',raw`\int x^n\,dx=\frac{x^{n+1}}{n+1}+C,\quad n\ne -1`)
 }
 if(!depends(t))return done(mul(t,X),'Интегрируем постоянную','Умножаем постоянную на x.');
 const {kind:k,a,b}=t;
 if(k==='neg')return neg(primitive(a,steps));
 if(k==='+'||k==='-'){
  steps.push(step('Линейность интеграла','Разделяем выражение на слагаемые и сохраняем знак между ними.',raw`\int ${par(tex(t))}\,dx=\int ${tex(a)}\,dx${k}\int ${par(tex(b))}\,dx`));
  const u=primitive(a,steps),v=primitive(b,steps);
  return k==='+'?add(u,v):sub(u,v)
 }
 if(k==='*'&&(!depends(a)||!depends(b))||k==='/'&&!depends(b)){
  const c=k==='/'?div(one,b):depends(a)?b:a,u=k==='/'?a:depends(a)?a:b;
  steps.push(step('Постоянный множитель','Выносим коэффициент за знак интеграла.',raw`\int ${tex(t)}\,dx=${tex(c)}\int ${par(tex(u))}\,dx`));
  return mul(c,primitive(u,steps))
 }
 function proportional(w,u){
  const l=polynomial(w),r=polynomial(derive(u));
  if(!l||!r||l.length!==r.length||r.at(-1)===0)return null;
  if(!l.every((c,i)=>c*r.at(-1)===l.at(-1)*r[i]))return null;
  return rational(l.at(-1)/r.at(-1))
 }
 function known(u,g,w){
  const c=proportional(w,u);if(!c)return null;
  const du=derive(u),identity=u.v==='x'&&is(c,1);
  if(identity)return done(g,'Табличный интеграл','Выбираем функцию, производная которой равна подынтегральному выражению.');
  return done(mul(c,g),'Делаем замену','Находим дифференциал новой переменной. Учитываем коэффициент перед ним.',raw`u=${tex(u)},\quad du=${par(tex(du))}\,dx,\quad ${par(tex(w))}\,dx=${tex(c)}\,du`)
 }
 if(k==='/'){
  const den=polynomial(b);
  if(!depends(a)&&den?.length===3&&den[0]===1&&den[1]===0&&den[2]===1)
   return done(mul(a,fn('atan',X)),'Интеграл арктангенса','В знаменателе единица плюс квадрат переменной. Используем табличную первообразную.');
  if(!depends(a)&&b.name==='sqrt'){
   const r=polynomial(b.args[0]);
   if(r?.length===3&&r[0]===1&&r[1]===0&&r[2]===-1)
    return done(mul(a,fn('asin',X)),'Интеграл арксинуса','Берём первообразную на интервале от −1 до 1.');
  }
  const logAnswer=known(b,fn('ln',fn('abs',b)),a);
  if(logAnswer)return logAnswer;
  if(b.name==='sqrt'){
   const u=b.args[0],F=known(u,mul(two,b),a);if(F)return F
  }
  if(b.kind==='^'&&!depends(b.b)){
   const e=neg(b.b),f=known(b.a,antiPower(b.a,e),a);if(f)return f
  }
 }
 function antiPower(u,n){
  const m=add(n,one);
  if(value(m)===0)return fn('ln',fn('abs',u));
  return div(pow(u,m),m)
 }
 // A factor in front of g(u) can be proportional to u'.
 for(const [g,w]of k==='*'?[[a,b],[b,a]]:[[t,one]]){
  let u,F;
  if(g.kind==='call'){
   u=g.args[0];
   const tab={
    sin:()=>neg(fn('cos',u)),cos:()=>fn('sin',u),exp:()=>g,sinh:()=>fn('cosh',u),cosh:()=>fn('sinh',u),
    tan:()=>neg(fn('ln',fn('abs',fn('cos',u)))),cot:()=>fn('ln',fn('abs',fn('sin',u))),
    sqrt:()=>div(mul(two,mul(u,g)),N(3)),ln:()=>sub(mul(u,g),u),abs:()=>div(mul(u,g),two)
   };
   F=tab[({tg:'tan',ctg:'cot',log:'ln'})[g.name]||g.name]?.()
  }else if(g.kind==='^'&&!depends(g.b)){
   if(['sin','cos'].includes(g.a.name)&&is(g.b,2)){
    u=g.a.args[0];const s=div(fn('sin',mul(two,u)),N(4));
    F=g.a.name==='sin'?sub(div(u,two),s):add(div(u,two),s);
    steps.push(step('Понижаем степень','Выражаем квадрат через косинус удвоенного аргумента.',raw`${tex(g)}=\frac{1${g.a.name==='sin'?'-':'+'}\cos\left(2\cdot${par(tex(u))}\right)}{2}`))
   }else{u=g.a;F=antiPower(u,g.b)}
  }else if(g.kind==='^'&&!depends(g.a)&&value(g.a)>0&&value(g.a)!==1){
   u=g.b;F=g.a.v==='e'?g:div(g,fn('ln',g.a))
  }
  if(u&&F){
   const mapped=known(u,F,w);if(mapped)return mapped;
   const p=polynomial(w),r=polynomial(u);
   if(p?.length===2&&r?.length===2){
    // For a linear factor, the second integral no longer has a polynomial factor.
    let H;
    if(g.name==='sin'||g.name==='cos')H=neg(g);
    else if(g.name==='exp'||(g.kind==='^'&&g.a.v==='e'))H=g;
    if(H){
     const v=div(F,rational(r[1])),tail=mul(rational(p[1]/(r[1]*r[1])),H);
     steps.push(step('Интегрирование по частям','Линейный множитель берём за u, остальное за dv. После дифференцирования u остаётся постоянная.',raw`u=${tex(w)},\quad dv=${tex(g)}\,dx,\quad v=${tex(v)}`));
     return done(sub(mul(w,v),tail),'Собираем результат','Из произведения u и v вычитаем интеграл v du.',raw`\int u\,dv=uv-\int v\,du`)
    }
   }
  }
 }
 stop()
}
// Conservative interval enclosure. This prevents evaluating a primitive
// across a pole (for example log|x| at x = 0) or over an undefined interval.
function bounds(t,l,h){
 if(!depends(t)){const c=value(t);if(!Number.isFinite(c))stop();return [c,c]}
 if(t.kind==='var')return [l,h];
 const [a,b]=bounds(t.args?.[0]||t.a,l,h),[c,d]=t.b?bounds(t.b,l,h):[0,0];
 const between=xs=>{if(!xs.every(Number.isFinite))stop();return [Math.min(...xs),Math.max(...xs)]};
 switch(t.kind){
 case 'neg':return [-b,-a];
 case '+':return between([a+c,b+d]);
 case '-':return between([a-d,b-c]);
 case '*':return between([a*c,a*d,b*c,b*d]);
 case '/':if(c<=0&&d>=0)stop();return between([a/c,a/d,b/c,b/d]);
 case '^':{
   if(a<0&&!(c===d&&Number.isInteger(c))||a<=0&&b>=0&&c<0)stop();
   const points=[a**c,b**c,a**d,b**d];
   if(a<=0&&b>=0&&c>0)points.push(0);
   return between(points)
 }
 case 'call':{
   const name=t.name;
   if(name==='sin'||name==='cos')return [-1,1];
   if(['tan','tg','cot','ctg'].includes(name)){
    const offset=name==='tan'||name==='tg'?Math.PI/2:0;
    if(Math.ceil((a-offset)/Math.PI-1e-13)<=Math.floor((b-offset)/Math.PI+1e-13))stop()
   }
   const f=callable(fn(name,X));
   return between([f(a),f(b),...(a<=0&&b>=0?[f(0)]:[])])
 }
 default:stop()
 }
}
function replaceX(t,v){
 if(!depends(t))return t;
 if(t.kind==='var')return v;
 if(t.kind==='call'){
  const u=replaceX(t.args[0],v),f=fn(t.name,u),z=value(u);
  if(t.name==='abs')return z>=0?u:neg(u);
  if(t.name==='sqrt'&&Number.isInteger(Math.sqrt(z)))return N(Math.sqrt(z));
  if(t.name==='exp'&&z===0||t.name==='cos'&&z===0)return one;
  if(t.name==='ln'&&z===1||t.name==='sin'&&z===0||t.name==='atan'&&z===0)return zero;
  if(['sin','cos'].includes(t.name)&&Number.isInteger(z/(Math.PI/2)))return N(Math.round(value(f)));
  return f
 }
 const left=replaceX(t.a,v);
 return t.kind==='neg'?neg(left):({'+':add,'-':sub,'*':mul,'/':div,'^':pow})[t.kind](left,replaceX(t.b,v))
}
function numericIntegral(f,a,b,steps){
 // Nested composite Simpson rules. Reject unstable approximations.
 const g=callable(f);
 function simpson(n){
  const h=(b-a)/n;
  let sum=g(a)+g(b);
  for(let i=1;i<n;i++)sum+=(i%2===1?4:2)*g(a+h*i);
  return sum*h/3
 }
 let last=simpson(128),diff=Infinity;
 for(let n=256;n<=8192;n*=2){
  const z=simpson(n),d=Math.abs(z-last);
  if(!Number.isFinite(z))stop();
  if(d<=1e-9*Math.max(1,Math.abs(z))&&diff<=1e-8*Math.max(1,Math.abs(z))&&Math.abs(z-simpson(n+2))<=1e-8*Math.max(1,Math.abs(z))){
   steps.push(step('Считаем численно','Используем формулу Симпсона. Делим отрезок на равные части и объединяем узлы тройками. Это приближение.',raw`h=\frac{b-a}{n},\qquad I_n=\frac h3\left(f_0+4f_1+2f_2+\cdots+4f_{n-1}+f_n\right)`),
    step('Проверяем устойчивость','Удваиваем число частей. Разность двух результатов показывает, как меняется приближение.',raw`I_{${n/2}}\approx ${approx(last)},\quad I_{${n}}\approx ${approx(z)}`));
   return {answer:'≈ '+trim(z),answerTex:'I\\approx '+approx(z)}
  }
  diff=d;last=z
 }
 stop()
}
function integral(f,A,B){
 const limits=!!A,g=callable(f);
 const a=limits?value(A):0,b=limits?value(B):0,lo=Math.min(a,b),hi=Math.max(a,b);
 if(limits){
  if(!Number.isFinite(a+b)||Math.max(Math.abs(a),Math.abs(b))>800)stop();
  bounds(f,lo,hi)
 }
 const steps=[step(limits?'Уточняем пределы':'Выделяем подынтегральную функцию',
  limits?'На графике выделяем часть между кривой и осью x. При движении слева направо участки ниже оси дают отрицательный вклад.'+(b<a?' Пределы здесь стоят в обратном порядке.':''):'Ищем функцию, производная которой равна подынтегральному выражению.',
  raw`I=\int${limits?'_{'+tex(A)+'}^{'+tex(B)+'}':''} ${par(tex(f))}\,dx`)];
 let F;
 try{F=primitive(f,steps)}catch{if(!limits)stop();steps.length=1}
 let answer,answerTex,range=4;
 const expressions=['y='+write(f)];
 if(!limits){
  answer=write(F)+' + C';answerTex=tex(F)+'+C';
  steps.push(step('Проверяем производной','Дифференцируем первообразную там, где задана функция. На графике показан вариант с C = 0.',raw`\frac{d}{dx}${par(tex(F)+'+C')}=${tex(f)}`));
  expressions.push('y='+write(F))
 }else{
  if(F){
   const fa=replaceX(F,A),fb=replaceX(F,B),res=sub(fb,fa);
   const v=value(res);
   if(!Number.isFinite(v))stop();
   const rationalInputs=t=>t.kind==='num'||t.kind==='neg'&&rationalInputs(t.a)||['+','-','*','/'].includes(t.kind)&&rationalInputs(t.a)&&rationalInputs(t.b);
   const result=rationalInputs(res)?rational(v):res;
   answer=write(result);answerTex=tex(result);
   if(!rationalInputs(res)){answer+=' ≈ '+trim(v);answerTex+=raw`\approx ${approx(v)}`}
   steps.push(step('Формула Ньютона — Лейбница','Подставляем верхний предел, затем нижний. Из первого значения вычитаем второе.',raw`I=\left[${tex(F)}\right]_{${tex(A)}}^{${tex(B)}}`),
    step('Вычитаем значения','Сохраняем знак каждого слагаемого при подстановке.',raw`I=${par(tex(fb))}-${par(tex(fa))}=${answerTex}`))
  }else({answer,answerTex}=numericIntegral(f,a,b,steps));
  if(lo!==hi){
   const low=trim(lo),high=trim(hi),interval=low+'<=x<='+high;
   expressions.push(interval+';y*(y-('+write(f)+'))<=0','x='+low+';y*(y-('+write(f)+'))<=0','x='+high+';y*(y-('+write(f)+'))<=0');
   const maxY=Math.max(...Array.from({length:33},(_,i)=>Math.abs(g(lo+(hi-lo)*i/32))));
   range=Math.min(1000,Math.max(1,Math.max(Math.abs(lo),Math.abs(hi))*1.3,Math.min(maxY*1.12,Math.max(4,(hi-lo)*3))))
  }
 }
 return {title:limits?'Определённый интеграл':'Неопределённый интеграл',tags:limits?['one','NL']:['anti'],steps,answer,answerTex,expressions,range}
}

function equation(lhs,rhs){
 if(!depends(lhs)&&!depends(rhs))stop();
 const p=polynomial(sub(lhs,rhs));if(!p||p.length>3)stop();
 const [c,b=0,a=0]=p,f=polyNode(p);
 const expressions=['y='+write(f),'y=0'];
 const steps=[step('Собираем подобные','Переносим всё в левую часть. Решения — абсциссы пересечений графика с осью x.',tex(f)+'=0')];
 let answer,answerTex,roots=[];
 if(a){
  const d=b*b-4*a*c;
  steps.push(step('Находим коэффициенты','Считываем коэффициенты при квадрате переменной, первой степени и свободный член.',
    'a='+tex(rational(a))+',\\quad b='+tex(rational(b))+',\\quad c='+tex(rational(c))),
   step('Вычисляем дискриминант',d<0?'Дискриминант отрицателен. Парабола не пересекает ось x.':d===0?'Дискриминант равен нулю. Парабола касается оси x.':'Дискриминант положителен. Будет два различных корня.',
    'D=b^2-4ac='+tex(rational(d))));
  if(d<0){answer='Действительных корней нет';answerTex='S=\\varnothing'}
  else{
   const h=Math.sqrt(d),x=(-b-h)/(2*a),y=(-b+h)/(2*a);
   roots=d===0?[x]:[x,y];
   const formula=d===0?'x=-\\frac{b}{2a}':'x_{1,2}=\\frac{-b\\pm\\sqrt D}{2a}';
   steps.push(step('Подставляем в формулу корней','Делим весь числитель на удвоенный старший коэффициент.',formula));
   if(Number.isInteger(h)){
    answer=roots.map((r,i)=>(d===0?'x':i===0?'x₁':'x₂')+' = '+write(rational(r))).join(', ');
    answerTex=roots.map((r,i)=>(d===0?'x':'x_'+(i+1))+'='+tex(rational(r))).join(',\\quad ')
   }else{
    answer='x₁ ≈ '+trim(x)+', x₂ ≈ '+trim(y);
    answerTex='x_{1,2}=\\frac{'+tex(rational(-b))+'\\pm\\sqrt{'+tex(rational(d))+'}}{'+tex(rational(2*a))+'}'
   }
  }
 }else if(b){
  const x=-c/b;roots=[x];
  steps.push(step('Оставляем слагаемое с x','Меняем знак свободного члена и переносим его направо.',tex(polyNode([0,b]))+'='+tex(rational(-c))));
  answer='x = '+write(rational(x));answerTex='x='+tex(rational(x))
 }else{
  answer=c===0?'Любое действительное число':'Решений нет';
  answerTex=c===0?'x\\in\\mathbb R':'S=\\varnothing'
 }
 steps.push(step('Ответ',roots.length?'На графике отмечаем найденные корни.':answer,answerTex));
 for(const z of roots)expressions.push('('+trim(z)+',0)');
 const range=Math.min(1000,Math.max(3,...roots.map(x=>Math.abs(x)*1.25),a?1.3*Math.abs(-b/(2*a)):0));
 return {title:a?'Квадратное уравнение':'Линейное уравнение',tags:[],steps,answer,answerTex,expressions,range}
}
const digits=(s,J)=>[...s].map(x=>J.indexOf(x)).join('');
function clean(s){
 if(typeof s!=='string'||s.length>540)stop();
 let t=s.toLowerCase().trim()
  .replace(/^(?:№\s*)?\d{1,5}[.)]\s+/,'')
  .replace(/[$]/g,'').replace(/\\(?:left|right|quad)|\\[,;! ]/g,' ')
  .replace(/\\(?:cdot|times)/g,'*').replace(/\\int(?=[^a-zA-Z]|$)/g,'∫')
  .replace(/\\(sin|cos|tan|cot|ln|log|exp|sqrt|arctan|arcsin|arccos|pi)\b/g,'$1')
  .replace(/\\mathrm\{d\}/g,'d').replace(/[·⋅×]/g,'*').replace(/÷/g,'/')
  .replace(/[‐‑‒–—−]/g,'-').replace(/(?<![а-яё])х(?![а-яё])/g,'x').replace(/(?<![а-яё])у(?![а-яё])/g,'y')
  .replace(/([₀-₉]+)/gu,m=>'_'+digits(m,'₀₁₂₃₄₅₆₇₈₉'))
  .replace(/([⁻]?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/gu,(_,sign,d)=>'^'+(sign?'-':'')+digits(d,'⁰¹²³⁴⁵⁶⁷⁸⁹'))
  .replace(/√/g,'sqrt').replace(/\s+/g,' ')
  .replace(/\[([+-]?\d+),\s*([+-]?\d+)\]/g,'[$1;$2]')
  .replace(/\\frac\{d\}\{dx\}/g,'d/dx')
  .replace(/([\d]),(?=\d)/g,'$1.').replace(/\s*[.?]\s*$/,'')
  .trim();
 for(let i=0;i<5&&/\\[dt]?frac/.test(t);i++)t=t.replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g,'(($1)/($2))');
 return t.replace(/[{}]/g,x=>x==='{'?'(':')').trim()
}

function parseIntegral(t){
 t=t.trim();
 const token=String.raw`([+-]?\s*(?:\([^()]+\)|(?:\d+(?:\.\d+)?(?:\*?(?:π|pi))?|π|pi|e)(?:\/\d+)?))`;
 const pairs=[
  new RegExp('^_\\s*'+token+'\\s*\\^\\s*'+token),
  new RegExp('^от\\s*'+token+'\\s*до\\s*'+token),
  new RegExp('^\\[\\s*'+token+'\\s*[,;]\\s*'+token+'\\s*\\]'),
  new RegExp('^\\^\\s*'+token+'\\s*_\\s*'+token)
 ];
 let A,B;
 for(let i=0;i<pairs.length;i++){
  const m=t.match(pairs[i]);if(!m)continue;
  A=parse(m[i===3?2:1]);B=parse(m[i===3?1:2]);
  if(depends(A)||depends(B))stop();
  t=t.slice(m[0].length).trim();break
 }
 // Some printed problems put the differential in the numerator.
 t=t.replace(/^d\s*x\s*\//,'1/').replace(/^\(\(d\s*x\)\//,'((1)/');
 const dx=/\s*\*?\s*d\s*x\s*(?:=)?\s*$/.test(t);
 t=t.replace(/\s*\*?\s*d\s*x\s*(?:=)?\s*$/,'').trim();
 if(!t&&dx)t='1';
 return integral(parse(t),A,B)
}
function dispatch(text){
 let t=clean(text);
 if(!t||/[∮∯∬∭∂]|∫.*∫|[<>≤≥]|d\s*[yz]/.test(t))stop();
 t=t.replace(/^(?:вычисли(?:ть|те)?|реши(?:ть|те)?|най(?:ти|ди(?:те)?)|взять|определить)\s*[:.]?\s*/,'')
  .replace(/^(?:(?:не)?определ[её]нный |следующий )?интеграл(?:\s+от(?=\s+∫))?\s*[:.]?\s*∫?\s*/,'∫')
  .replace(/^(?:i\s*=\s*)?(?:int(?=[ _^])|∫)\s*/,'∫')
  .replace(/^∫\s*от\s+(?!.*до\s*)/,'∫');
 // Keep a differential equation distinct from a request to differentiate.
 if(/^(?:y|f\s*\(x\))\s*[′']\s*=|^f[′']\s*\(x\)\s*=/.test(t))stop();
 if(t.startsWith('∫'))return parseIntegral(t.slice(1));
 if(/^(?:производн(?:ая|ую)|d\s*\/\s*dx|f[′']\(x\)|y[′']|дифференцировать)/.test(t)){
  const s=t.replace(/^(?:производн(?:ая|ую)|d\s*\/\s*dx|f[′']\(x\)|y[′']|дифференцировать)\s*[:=]?\s*/,'')
   .replace(/^(?:(?:от|функции)\s+)*(?:(?:f\s*\(x\)|y)\s*=\s*)?/,'').replace(/\s+по\s+x$/,'');
  return derivative(parse(s))
 }
 if(/[′']\s*=?\s*$/.test(t))return derivative(parse(t.replace(/[′']\s*=?\s*$/,'')));
 if(/d\s*x\s*$|^d\s*x\s*\//.test(t))return parseIntegral(t);
 t=t.replace(/^(?:квадратное\s+|линейное\s+)?уравнение\s*[:.]?\s*/,'');
 const eq=t.split('=');
 if(eq.length===2)return equation(parse(eq[0]),parse(eq[1]));
 return null
}
function solve(text){
 try{
  const out=dispatch(text);
  if(!out||out.answerTex.length>800||out.steps.some(s=>s.tex.length>1150))return null;
  out.expressions.forEach(row=>LabMath.compile(row));
  return out
 }catch{return null}
}
return {solve}
})();
