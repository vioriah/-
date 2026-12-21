// Exact vector calculus on a bounded polynomial grammar. Reuse the editor's
// scalar AST and, for elementary fields, the derivative rules on its cards.
window.FieldSolve=(()=>{
'use strict';
const raw=String.raw, axes='xyz';
function reject(){throw Error('unsupported field or domain')}
function need(ok){if(!ok)reject()}
function gcd(a,b){while(b)[a,b]=[b,a%b];return a<0n?-a:a}
function frac(n,d=1){
 n=BigInt(n);d=BigInt(d);need(d!==0n);
 const g=gcd(n,d)*(d<0n?-1n:1n);
 n/=g;d/=g;need(n.toString().length<80&&d.toString().length<80);
 return [n,d]
}
function decimal(s){
 need(/^-?(?:\d+\.?\d*|\.\d+)$/.test(s)&&s.length<16);
 return frac(s.replace('.',''),10n**BigInt((s.split('.')[1]||'').length))
}
const product=([a,b],[c,d])=>frac(a*c,b*d),sum=([a,b],[c,d])=>frac(a*d+c*b,b*d);
const neg=([n,d])=>[-n,d], pow=([a,b],k)=>frac(a**BigInt(k),b**BigInt(k));
const val=([n,d])=>Number(n)/Number(d), one=frac(1),zero=frac(0);
const number=([n,d])=>d===1n?String(n):(n<0n?'-':'')+'\\frac{'+(n<0n?-n:n)+'}{'+d+'}';
const edit=([n,d])=>d===1n?String(n):n+'/'+d;
const term=(v,c=one)=>c[0]?[[v,c]]:[];
function merge(list){
 const m=new Map();
 for(const [v,c] of list){
  need(v.length<=24);
  m.set(v,sum(m.get(v)||zero,c))
 }
 need(m.size<120);
 return [...m].filter(([,c])=>c[0]!==0n).sort(([a],[b])=>b.length-a.length||(a<b?-1:1))
}
const add=(...items)=>merge(items.flat()),scale=(p,c)=>p.flatMap(([v,d])=>term(v,product(c,d)));
const minus=(p,q)=>add(p,scale(q,frac(-1)));
function mul(a,b){
 need(a.length*b.length<=1200);
 return merge(a.flatMap(([u,c])=>b.map(([v,d])=>[[...u+v].sort().join(''),product(c,d)])))
}
function power(p,n){
 need(Number.isInteger(n)&&n>=0&&n<=24);
 let q=term('');for(let i=0;i<n;i++)q=mul(q,p);return q
}
function polynomial(node){
 const {kind,v,a,b}=node;
 switch(kind){
  case 'num':return term('',decimal(v));
  case 'var':need(axes.includes(v));return term(v);
  case 'neg':return scale(polynomial(a),frac(-1));
  case '+':return add(polynomial(a),polynomial(b));
  case '-':return minus(polynomial(a),polynomial(b));
  case '*':return mul(polynomial(a),polynomial(b));
  case '/':{
   need(b.kind==='num');const [n,d]=decimal(b.v);return scale(polynomial(a),frac(d,n))
  }
  case '^':need(b.kind==='num'&&Number(b.v)<=10);return power(polynomial(a),+b.v);
  default:reject()
 }
}
const poly=s=>polynomial(Quadrature.parse(s));
const degree=(v,x)=>v.split(x).length-1;
const diff=(p,x)=>p.filter(([v])=>v.includes(x)).map(([v,c])=>[v.replace(x,''),product(c,frac(degree(v,x)))]);
const lift=(p,height)=>add(...p.map(([v,c])=>mul(term(v.replaceAll('z',''),c),power(height,degree(v,'z')))));
const div=f=>add(...f.map((p,i)=>diff(p,axes[i])));
const curl=f=>[0,1,2].map(i=>{const j=(i+1)%3,k=(i+2)%3;return minus(diff(f[k],axes[j]),diff(f[j],axes[k]))});
function show(p,tex=true){
 return p.map(([v,c],i)=>{
  const sign=c[0]<0n?'-':i?'+':'',a=c[0]<0n?neg(c):c;
  const num=v&&a[0]===a[1]?'':(tex?number:edit)(a);
  const symbols=[...new Set(v)].map(x=>x+(degree(v,x)>1?(tex?'^{'+degree(v,x)+'}':'^'+degree(v,x)):''));
  return sign+[num,...symbols].filter(Boolean).join(tex?'':'*')
 }).join('')||'0'
}
const vec=a=>'\\left('+a.join(',\\,')+'\\right)';
const step=(title,body,tex)=>({title,body,tex});
const style=(expr,tex)=>{try{return show(poly(expr),tex)}catch{return tex?Quadrature.tex(expr,'xy'):expr}};
function derivative(expr,i){
 try{return show(diff(poly(expr),axes[i]),false)}catch{}
 // The divergence of a field with just one nonzero component is one partial.
 const parts=['0','0','0'];parts[i]=expr;
 const result=MathCompanion.describe({source:'F=('+parts.join(',')+')'})?.divergence;
 need(result);return result
}
function vectorText(t){
 const s=t.replace(/[Ff]\s*\(\s*x\s*[,;]\s*y(?:\s*[,;]\s*z)?\s*\)\s*=/g,'F=')
  .replace(/\bF\s*=\s*\{([^{}]*)\}/gi,'F=($1)');
 const mark=s.match(/(?:\bF|\bA)\s*[:=]\s*\(/i);
 const first=mark?mark.index+mark[0].length-1:s.indexOf('(');
 if(first<0)return null;
 const parts=[];let depth=0,start=first+1;
 for(let i=start;i<s.length;i++){
  if(s[i]==='(')depth++;
  else if((s[i]===','||s[i]===';')&&!depth){parts.push(s.slice(start,i));start=i+1}
  else if(s[i]===')'&&depth--===0){
   parts.push(s.slice(start,i));
   if(parts.length!==2&&parts.length!==3)return null;
   const fields=parts.map(p=>p.replace(/\s+/g,''));
   if(!mark&&!fields.some(x=>/[xyz]/.test(x)))return null;
   const field='F=('+fields.join(',')+')';
   const obj=LabMath.compile(field);
   need(obj.type==='field'&&!obj.hasLimits&&obj.coords.length===fields.length);
   return {fields,field,rest:s.slice(0,first)+' '+s.slice(i+1)}
  }
 }
 return null
}
function normalise(text){
 return text.trim().replace(/\b(div|rot|grad|curl)(?=[FAU]\s*[=(])/ig,'$1 ').replace(/∇\s*[·⋅.]/g,'div ').replace(/∇\s*×/g,'rot ').replace(/\\(?:vec|mathbf)\{F\}/g,'F').replace(/\\(?:left|right)/g,'')
  .replace(/[−–—]/g,'-').replace(/[·⋅×]/g,'*').replaceAll('≤','<=').replaceAll('≥','>=')
  .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,s=>'^'+[...s].map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join(''))
  .replace(/\^\{(\d+)\}/g,'^$1').replaceAll('**','^')
  .replace(/(?<![а-яё])[хХуУ](?![а-яё])/gi,v=>/х/i.test(v)?'x':'y')
  .replace(/([xyz])\s*([23])(?=[,;\s)+=\-]|$)/g,'$1^$2')
  .replace(/∇\s*\*/g,'rot ').replace(/∇\s*F/gi,'grad F')
}
function evaluatePoint(result,values,point,dimension){
 if(!point)return result;
 need(point.length===dimension&&point.every(c=>Math.abs(val(c))<700));
 const numeric=values.map(p=>p.reduce((s,[v,c])=>sum(s,[...v].reduce((a,x)=>product(a,point[axes.indexOf(x)]),c)),zero));
 const answer=numeric.length===1?number(numeric[0]):vec(numeric.map(number));
 const where='('+point.map(edit).join(',')+')';
 result.steps.push(step('Подставляем точку','Сначала дифференцируем, затем заменяем координаты их заданными значениями.','M='+vec(point.map(number))+'\\qquad '+answer));
 result.answerTex=answer;
 result.answer='В точке '+where+' получаем '+(numeric.length===1?edit(numeric[0]):'('+numeric.map(edit).join(', ')+')')+'.';
 result.expressions.push(where);
 result.range=Math.max(result.range,...point.map(c=>Math.abs(val(c))*1.3));
 return result
}
function gradient(t,point){
 const q=t.match(/(?:grad(?:ient)?|градиент[а-яё]*|∇)\s*(?:функци[а-яё]*\s*)?(?:[uf](?:\s*\([xyz,;\s]+\))?\s*[:=]\s*)?([a-z0-9+\-*/^().\s]+?)[?.!]?$/i);
 need(q&&!/\b(?:div|rot)\b/i.test(t));
 const expr=q[1].trim();need(!/[tuv]/.test(expr.replace(/(?:sqrt|tan|tg|atan|cot|ctg|arctan|atan2|exp)/g,'')));
 const v=expr.includes('z')||/\([^)]*z[^)]*\)\s*=/.test(t)?'xyz':'xy';
 need(LabMath.compile('('+expr+')=0').type==='equation');
 const partials=[...v].map((_,i)=>derivative(expr,i));
 const result=vec(partials.map(p=>style(p,true))),field='F=('+partials.join(',')+')';
 LabMath.compile(field);
 const out={title:'Градиент скалярного поля',tags:['U','part','grad'],steps:[
  step('Выбираем координаты','Градиент составляем из частных производных в порядке осей.','U='+Quadrature.tex(expr,'xy')),
  ...partials.map((p,i)=>step('Производная по '+v[i],'Остальные координаты считаем постоянными.','\\frac{\\partial U}{\\partial '+v[i]+'}='+style(p,true))),
  step('Собираем вектор','В точках с ненулевым градиентом стрелка направлена в сторону наибольшего роста функции.','\\nabla U='+result)
 ],answer:'Градиент равен ('+partials.join(', ')+').',answerTex:result,expressions:[field],range:3,options:{slicing:false}}
 if(!point)return out;
 const scalar=poly(expr);
 return evaluatePoint(out,[...v].map(x=>diff(scalar,x)),point,v.length)
}
function differential(data,wantDiv,wantCurl,point){
 const {fields,field}=data,f=fields.length===2?[...fields,'0']:fields,plane=fields.length===2&&!field.includes('z');
 const card=MathCompanion.describe({source:field});need(card?.divergence);
 const steps=[step('Разбираем компоненты','При частном дифференцировании меняется только выбранная координата.',card.rows[0].tex)];
 const answers=[],lines=[];
 if(wantDiv){
  const parts=fields.map((s,i)=>derivative(s,i));
  const value=style(card.divergence,false);
  steps.push(step('Берём производные вдоль осей','Каждую компоненту дифференцируем по её собственной координате.',
   parts.map((p,i)=>'PQR'[i]+'_'+axes[i]+'='+style(p,true)).join(',\\quad ')));
  const formula='\\operatorname{div}\\mathbf F='+(plane?'P_x+Q_y':'P_x+Q_y+R_z')+'='+style(value,true);
  steps.push(step('Складываем результаты','Дивергенция показывает локальную плотность потока наружу.',formula));
  answers.push('Дивергенция равна '+value+'.');lines.push(formula)
 }
 if(wantCurl){
  const values=[],labels=[];
  for(let i=plane?2:0;i<3;i++){
   const j=(i+1)%3,k=(i+2)%3,p=derivative(f[k],j),q=derivative(f[j],k);
   const expr=p===q?'0':q==='0'?p:'('+p+')-('+q+')';
   const formula='PQR'[k]+'_'+axes[j]+'-'+'PQR'[j]+'_'+axes[k]+'='+style(p,true)+'-\\left('+style(q,true)+'\\right)='+style(expr,true);
   steps.push(step(plane?'Вычисляем плоский ротор':'Компонента по оси '+axes[i],'Из первой перекрёстной производной вычитаем вторую. Порядок определяет знак.',formula));
   labels.push(style(expr,true));values.push(style(expr,false))
  }
  lines.push('\\operatorname{rot}\\mathbf F='+(plane?labels[0]:vec(labels)));
  answers.push('Ротор равен '+(plane?values[0]:'('+values.join(', ')+')')+'.')
 }
 const out={title:wantDiv&&wantCurl?'Дивергенция и ротор':wantDiv?'Дивергенция поля':'Ротор поля',steps,
  answer:answers.join(' '),answerTex:lines.join(',\\quad '),expressions:[field],options:{slicing:false},range:3,tags:['F',...(wantDiv?['div']:[]),...(wantCurl?[plane?'rot2':'rot']:[])]}
 if(!point)return out;
 need(!(wantDiv&&wantCurl));
 const values=f.map(poly);
 return evaluatePoint(out,wantDiv?[div(values)]:(plane?curl(values).slice(2):curl(values)),point,plane?2:3)
}
// Moments in r, with exact rational coefficients. The common π is kept
// outside the polynomial until the final step, including for symbolic radii.
function fact(k,by=1){let result=1n;for(;k>0;k-=by)result*=BigInt(k);return result}
function radius(s,isSquared){
 need(s);
 let r=s.replace(/\.$/,'');
 const varName=r.match(/^([abcR])(?:\^2)?$/)?.[1];
 if(varName){
  need(!isSquared||r.endsWith('^2'));
  return {r:varName,r2:varName+'^2',label:varName,size:LabMath.parameters[varName],sq:null}
 }
 if(/^[0-9.]+\^2$/.test(r)){r=r.slice(0,-2);isSquared=false}
 if(!isSquared)r=edit(pow(/^\d+\/\d+$/.test(r)?frac(...r.split('/')):decimal(r),2));
 const sq=/^\d+\/\d+$/.test(r)?frac(...r.split('/')):decimal(r);
 return radiusFromSquare(sq)
}
function radiusFromSquare(sq){
 const size=Math.sqrt(val(sq));need(size>0&&size<500);
 const a=Math.sqrt(Number(sq[0])),b=Math.sqrt(Number(sq[1]));
 const exact=Number.isSafeInteger(a)&&Number.isSafeInteger(b)?frac(a,b):null;
 return {r:exact?edit(exact):'sqrt('+edit(sq)+')',r2:edit(sq),label:exact?number(exact):'\\sqrt{'+number(sq)+'}',size,sq,exact}
}
function evaluateAt(p,rad){
 if(!rad.sq)return p;
 return add(...p.map(([v,c])=>{
  const a=product(c,pow(rad.sq,Math.floor(v.length/2)));
  if(v.length%2)return rad.exact?term('',product(a,rad.exact)):term('r',a);
  return term('',a)
 }))
}
function measured(p,rad,tex=true,pi=true){
 const res=evaluateAt(p,rad);
 const s=show(res,tex).replace(/r(?!ac)/g,tex?rad.label:rad.r);
 if(!pi||s==='0')return s;
 const prefix=s==='1'?'':s==='-1'?'-':res.length===1?s:'('+s+')';
 return prefix+(tex?'\\pi':'π')
}
const orientation=(value,sign)=>scale(value,frac(sign));
function finish(data,title,tags,steps,result,rad,expressions,options,pi=true,extent=0){
 const name=tags.includes('circF')?'Циркуляция':'Поток';
 const field=data.field;
 expressions=[...expressions,field];expressions.forEach(s=>LabMath.compile(s));
 need(!options.density||options.density.length<=175);
 steps.unshift(step('Записываем поле','Сопоставляем компоненты поля с координатами. Здесь все компоненты являются многочленами, поэтому поле гладкое.',
  '\\mathbf{F}='+vec(data.fields.map(v=>Quadrature.tex(v,'xy')))));
 if(!rad.sq)steps.push(step('Как читать рисунок','В ответе параметр остаётся произвольным. Для чертежа его можно менять ползунком.',rad.label+'>0'));
 return {title,tags,steps,answer:name+(name==='Циркуляция'?' равна ':' равен ')+measured(result,rad,false,pi)+'.',
  answerTex:(name==='Циркуляция'?'\\Gamma':'\\Phi')+'=' +measured(result,rad,true,pi),expressions,
  range:Math.max(.2,1.35*Math.max(extent,rad.size)),options}
}
function gaussStep(g,f){
 const terms=f.map((p,i)=>'PQR'[i]+'_'+axes[i]+'='+show(diff(p,axes[i]))).join(',\\quad ');
 return [step('Переходим от оболочки к телу','Для внешней нормали формула Гаусса заменяет интеграл по замкнутой поверхности интегралом по объёму.',
  raw`\Phi_{\partial V}=\iint_{\partial V}\mathbf F\cdot\mathbf n\,dS=\iiint_V\operatorname{div}\mathbf F\,dV`),
 step('Считаем дивергенцию','Берём три частные производные по соответствующим осям и складываем их.',terms+'\\qquad \\operatorname{div}\\mathbf F='+show(g))]
}
function ball(data,f,rad,half,sign,closed){
 const g=div(f),steps=gaussStep(g,f),factor=half?2:4;
 const domain='x^2+y^2+z^2<='+rad.r2+(half?(half===1?';z>=0':';z<=0'):'');
 const angles=half===1?'0\\le\\theta\\le\\pi/2':half===-1?'\\pi/2\\le\\theta\\le\\pi':'0\\le\\theta\\le\\pi';
 if(half)steps.unshift(step('Разбираем полушарие',closed?'Граница включает полусферу и плоский диск.':'Сначала добавляем диск в плоскости z = 0. После вычисления общего потока вычтем вклад диска.',raw`D:\quad x^2+y^2\le ${numberOrSquare(rad)},\ z=0`));
 steps.push(step('Расставляем пределы','Угол θ отсчитываем от положительного направления оси z. В сферических координатах учитываем якобиан.',
  raw`0\le\rho\le ${rad.label},\quad ${angles},\quad 0\le\varphi\le 2\pi,\quad dV=\rho^2\sin\theta\,d\rho\,d\theta\,d\varphi`));
 const radial=add(...g.map(([v,c])=>{
  const [i,j,k]=[...axes].map(x=>degree(v,x));
  if(i%2||j%2||(!half&&k%2))return [];
  const angular=frac(factor*(half===-1&&k%2?-1:1));
  const w=frac(fact(i-1,2)*fact(j-1,2)*fact(k-1,2),fact(v.length+1,2));
  return term('r'.repeat(v.length+2),product(c,product(angular,w)))
 }));
 if(g.every(([v])=>!v))steps.push(step('Вычисляем угловой множитель','Дивергенция постоянна. Интеграл по долготе даёт 2π, а первообразная синуса по углу θ равна −cos θ.',
  raw`\int_0^{2\pi}d\varphi\int_{${half===-1?'\\pi/2':'0'}}^{${half===1?'\\pi/2':'\\pi'}}\sin\theta\,d\theta=${factor}\pi`));
 const total=radial.flatMap(([v,c])=>term(v+'r',product(c,frac(1,v.length+1))));
 steps.push(step('Интегрируем по радиусу',g.every(([v])=>!v)?'Умножаем дивергенцию на угловой множитель и квадрат радиуса. Подставляем пределы в первообразную.':'Слагаемые, нечётные по x или y, дают ноль по симметрии.'+(!half?' То же верно для z.':'')+' После интегрирования по углам остаётся одна переменная.',
  raw`\Phi_{\partial V}=\pi\int_0^{${rad.label}}\left(${show(radial).replace(/r(?!ac)/g,'\\rho ')}\right)d\rho=\pi\left[${show(total).replace(/r(?!ac)/g,'\\rho ')}\right]_0^{${rad.label}}=${measured(total,rad)}`));
 let flux=total;
 const expr=[domain];
 if(half&&!closed){
  const bottom=orientation(lift(f[2],[]),-half),cap=diskIntegral(bottom);
  flux=minus(total,cap);
  steps.push(step('Убираем плоскую часть','Внешняя нормаль к диску направлена '+(half===1?'вниз.':'вверх.')+' Его вклад берём со знаком этой нормали.',
   raw`\Phi_D=\iint_D\left(${show(bottom)}\right)\,dx\,dy=${measured(cap,rad)},\qquad \Phi_S=\Phi_{\partial V}-\Phi_D=${measured(flux,rad)}`));
  expr.push('('+rad.r+'*cos(t),'+rad.r+'*sin(t),0)')
 }
 if(sign<0)steps.push(reverse());
 return finish(data,half?'Поток через полусферу':'Поток через сферу',['gauss','div','dvol','phi','sph','sphereflow',...(half?['join']:['closedS'])],steps,
  orientation(flux,sign),rad,expr,{mode:'sph',slicing:false,density:show(g,false)})
}
function reverse(){return step('Меняем ориентацию','Для противоположной нормали или обратного обхода меняется знак интеграла.',raw`I_-=-I_+`)}
const numberOrSquare=r=>r.sq?number(r.sq):r.label+'^2';
function diskMean(p){
 return add(...p.map(([v,c])=>{
  const i=degree(v,'x'),j=degree(v,'y');need(i+j===v.length);
  if(i%2||j%2)return [];
  const angle=frac(fact(i-1,2)*fact(j-1,2),fact(i+j,2));
  return term('r'.repeat(i+j),product(angle,c))
 }))
}
const diskIntegral=p=>diskMean(p).flatMap(([v,c])=>term(v+'rr',product(c,frac(2,v.length+2))));
function diskSteps(steps,p,rad,symbol){
 const mean=diskMean(p),result=diskIntegral(p);
 steps.push(step('Переходим в полярные координаты','При фиксированном угле луч идёт от центра до окружности. Дополнительный множитель r появляется из элемента площади.',
  raw`x=r\cos\varphi,\quad y=r\sin\varphi,\quad 0\le r\le ${rad.label},\quad 0\le\varphi\le 2\pi,\quad dx\,dy=r\,dr\,d\varphi`));
 steps.push(step('Интегрируем по углу','Усредняем подынтегральную функцию по окружности радиуса r. Нечётные степени x или y в отдельных одночленах дают нулевой вклад.',
  raw`\frac{1}{2\pi}\int_0^{2\pi}g(r\cos\varphi,r\sin\varphi)\,d\varphi=${show(mean)}`));
 steps.push(step('Интегрируем по радиусу','Увеличиваем показатель каждой степени на единицу и делим на новый показатель. Подставляем границы.',
  raw`${symbol}=2\pi\int_0^{${rad.label}}\left(${show(mean)}\right)r\,dr=\pi\left[${show(result)}\right]_0^{${rad.label}}=${measured(result,rad)}`));
 return result
}
function graphDisk(data,f,rad,graph,sign,circ){
 const dx=scale(diff(graph,'x'),frac(-1)),dy=scale(diff(graph,'y'),frac(-1));
 const surface=show(graph,false),steps=[];
 const plane=data.fields.length===2&&!data.field.includes('z')&&!graph.length;
 let vector=f,expr=[],tags=['IS2','fgraph','phi','polar'];
 if(circ){
  vector=curl(f);tags=['circF','polar',plane?'green':'stokes',plane?'rot2':'rot'];
  if(plane)steps.push(step('Применяем формулу Грина','Для положительного обхода область остаётся слева. Циркуляция равна двойному интегралу от плоского ротора.',
   raw`\oint_L P\,dx+Q\,dy=\iint_D(Q_x-P_y)\,dx\,dy,\qquad Q_x-P_y=${show(vector[2])}`));
  else steps.push(step('Применяем формулу Стокса','Натягиваем на контур часть графика над кругом. Обход против часовой стрелки, если смотреть сверху, соответствует нормали вверх.',
   raw`\oint_L\mathbf F\cdot d\mathbf r=\iint_S\operatorname{rot}\mathbf F\cdot\mathbf n\,dS,\qquad \operatorname{rot}\mathbf F=${vec(vector.map(p=>show(p)))}`));
 }
 const disk='x^2+y^2<='+rad.r2;
 // In the task editor the full derivation includes orientation in the
 // projected density. Do not reverse its sign again at the end.
 const direct=!circ&&window.OpenFlux?.derive(data,graph,sign);
 if(!plane){
  if(direct){steps.push(...direct.steps);sign=1}
  else steps.push(step('Находим ориентированный элемент площади','Берём нормаль вверх. Векторное произведение касательных уже учитывает увеличение площади при наклоне.',
   raw`z=${show(graph)},\quad \mathbf n\,dS=(-z_x,-z_y,1)\,dx\,dy=${vec([show(dx),show(dy),'1'])}\,dx\,dy`));
  expr.push('z='+surface+';'+disk)
 }
 const g=direct?direct.g:add(mul(lift(vector[0],graph),dx),mul(lift(vector[1],graph),dy),lift(vector[2],graph));
 steps.push(step('Проецируем на круг',plane?'Внутри окружности получаем диск.':direct?'На каждом элементе проекции поток равен произведению плотности g на площадь этого элемента.':'Подставляем z из уравнения поверхности и берём скалярное произведение с полученным вектором.',
  raw`D:\ x^2+y^2\le ${numberOrSquare(rad)},\quad g(x,y)=${show(g)},\quad ${circ?'\\Gamma':'\\Phi'}=\iint_D g(x,y)\,dx\,dy`));
 const result=diskSteps(steps,g,rad,circ?'\\Gamma':'\\Phi');
 if(sign<0)steps.push(reverse());
 const xx=rad.r+'*cos(t)',yy=rad.r+'*sin(t)';
 const zz=surface.replaceAll('x','('+xx+')').replaceAll('y','('+yy+')');
 const ring='('+xx+','+yy+(plane?'':','+zz)+')';
 if(ring.length<300)expr.push(ring);
 expr.push(disk);
 return finish(data,circ?'Циркуляция по контуру':'Поток через открытую поверхность',tags,steps,orientation(result,sign),rad,expr,
  {density:show(orientation(g,sign),false),mode:'polar',slicing:false},true,graphExtent(graph,rad.size))
}
function graphExtent(p,r){
 let size=0;
 for(let i=0;i<=40;i++)for(let j=0;j<2;j++){
  const x=r*j*Math.cos(i*Math.PI/20),y=r*j*Math.sin(i*Math.PI/20);
  size=Math.max(size,Math.abs(p.reduce((s,[v,c])=>s+val(c)*x**degree(v,'x')*y**degree(v,'y'),0)))
 }
 need(size<=700);return size
}
// The intersection of two coaxial quadratic graphs is a circle.
function intersection(low,high){
 const d=minus(high,low);
 const q=v=>d.find(([u])=>u===v)?.[1]||zero;
 need(d.length===3&&q('')[0]>0n&&q('xx')[0]<0n&&val(q('xx'))===val(q('yy')));
 const [a,b]=q('xx');
 return radiusFromSquare(product(q(''),frac(-b,a)))
}
function between(data,f,lo,hi,rad,sign,lateral=false){
 const g=div(f),steps=gaussStep(g,f);
 const anti=g.map(([v,c])=>[v+'z',product(c,frac(1,degree(v,'z')+1))]);
 const density=minus(lift(anti,hi),lift(anti,lo));
 steps.push(step('Описываем сечения','При фиксированных x и y высота проходит от нижней до верхней границы. В проекции остаётся диск.',
  raw`${show(lo)}\le z\le ${show(hi)},\qquad x^2+y^2\le ${numberOrSquare(rad)}`));
 steps.push(step('Интегрируем по высоте','Интегрируем дивергенцию как многочлен по z и подставляем обе поверхности.',
  raw`g(x,y)=\left[${show(anti)}\right]_{${show(lo)}}^{${show(hi)}}=${show(density)}`));
 let result=diskSteps(steps,density,rad,'\\Phi');
 const domain=show(lo,false)+'<=z<='+show(hi,false)+';x^2+y^2<='+rad.r2;
 const expr=[domain];
 if(lateral){
  const caps=minus(lift(f[2],hi),lift(f[2],lo)),total=diskIntegral(caps);
  result=minus(result,total);
  expr.unshift('x^2+y^2='+rad.r2+';'+show(lo,false)+'<=z<='+show(hi,false));
  steps.push(step('Вычитаем оба основания','На верхнем диске внешняя нормаль направлена вверх, на нижнем — вниз. На боковую часть приходится остаток.',
   raw`\Phi_{\text{осн}}=\iint_D\left(${show(caps)}\right)\,dx\,dy=${measured(total,rad)},\qquad \Phi_{\text{бок}}=\Phi-\Phi_{\text{осн}}=${measured(result,rad)}`))
 }
 if(sign<0)steps.push(reverse());
 return finish(data,lateral?'Поток через боковую поверхность цилиндра':'Поток через границу тела',['gauss','closedS','dvol','triple','cyl'],steps,orientation(result,sign),rad,
  expr,{density:show(orientation(g,sign),false),mode:'cyl',slicing:false},true,Math.max(graphExtent(lo,rad.size),graphExtent(hi,rad.size)))
}
// On x²+y² ≤ z², the radius of each horizontal slice is the height z.
function cone(data,f,height,sign,closed){
 const g=div(f),steps=gaussStep(g,f);
 const h=height.label;
 const section=p=>add(...p.map(([v,c])=>diskIntegral(term(v.replaceAll('z',''),c)).map(([r,a])=>[r+'r'.repeat(degree(v,'z')),a])));
 const slice=section(g);
 const total=slice.map(([r,a])=>[r+'r',product(a,frac(1,r.length+1))]);
 steps.unshift(step('Уточняем поверхность',closed?'Граница состоит из боковой поверхности и верхнего диска.':'Замыкаем конус верхним диском. Внешняя нормаль на боковой поверхности имеет отрицательную вертикальную компоненту.',
  raw`0\le z\le ${h},\quad 0\le r\le z,\quad 0\le\varphi\le 2\pi`));
 steps.push(step('Берём горизонтальное сечение','На каждой высоте интегрируем по кругу радиуса z. В полярных координатах элемент площади равен r dr dφ.',
  raw`J(z)=\iint_{x^2+y^2\le z^2}\operatorname{div}\mathbf F\,dx\,dy=\pi\left(${show(slice).replace(/r(?!ac)/g,'z')}\right)`));
 steps.push(step('Интегрируем по высоте','Получаем внешний поток через замкнутую границу.',
  raw`\Phi_{\partial V}=\int_0^{${h}}J(z)\,dz=\pi\left[${show(total).replace(/r(?!ac)/g,'z')}\right]_0^{${h}}=${measured(total,height)}`));
 let result=total;
 if(!closed){
  const cap=section(f[2]);result=minus(result,cap);
  steps.push(step('Вычитаем поток через основание','Наверху нормаль равна (0, 0, 1), поэтому интегрируем третью компоненту поля.',
   raw`\Phi_D=\iint_D R(x,y,${h})\,dx\,dy=${measured(cap,height)},\quad \Phi_S=\Phi_{\partial V}-\Phi_D=${measured(result,height)}`))
 }
 if(sign<0)steps.push(reverse());
 const expr=['0<=z<='+height.r+';x^2+y^2<=z^2','('+height.r+'*cos(t),'+height.r+'*sin(t),'+height.r+')'];
 return finish(data,closed?'Поток через границу конуса':'Поток через боковую поверхность конуса',['gauss','cone','join','phi','cyl'],steps,
  orientation(result,sign),height,expr,{density:show(g,false),mode:'cyl',slicing:false})
}
function simplex(data,f,rad,sign,circ){
 const steps=[];
 const g=circ?curl(f)[2]:div(f);
 if(circ){
  need(data.fields.length===2&&!data.field.includes('z'));
  steps.push(step('Применяем формулу Грина','При положительном обходе треугольник остаётся слева. Берём разность производных.',
   raw`\Gamma=\iint_D(Q_x-P_y)\,dx\,dy,\qquad Q_x-P_y=${show(g)}`))
 }else steps.push(...gaussStep(g,f));
 const r=rad.label,dom=circ?'x>=0;y>=0;x+y<='+rad.r:'x>=0;y>=0;z>=0;x+y+z<='+rad.r;
 steps.push(step('Находим границы','Каждый следующий отрезок начинается на координатной плоскости или оси. Его длина уменьшается на уже выбранные координаты.',
  raw`0\le x\le ${r},\quad 0\le y\le ${r}-x`+(circ?'':raw`,\quad 0\le z\le ${r}-x-y`)));
 const result=add(...g.map(([v,c])=>{
  const k=v.length+(circ?2:3);
  return term('r'.repeat(k),product(c,frac(fact(degree(v,'x'))*fact(degree(v,'y'))*fact(degree(v,'z')),fact(k))))
 }));
 const simple=g.every(([v])=>!v);
 steps.push(step(simple?'Умножаем на '+(circ?'площадь':'объём'):'Суммируем интегралы одночленов',
  simple?'Подынтегральная функция постоянна, её можно вынести за знак интеграла.':'Последовательное интегрирование степеней даёт формулу для каждого одночлена.',
  simple?(circ?raw`S=\frac{${r}^2}{2}`:raw`V=\frac{${r}^3}{6}`):
   circ?raw`\iint_D x^i y^j\,dA=\frac{i!j!}{(i+j+2)!}${r}^{i+j+2}`:raw`\iiint_V x^i y^j z^k\,dV=\frac{i!j!k!}{(i+j+k+3)!}${r}^{i+j+k+3}`));
 steps.push(step('Подставляем коэффициенты','Подсчёт выполняем для положительной ориентации.',(circ?'\\Gamma':'\\Phi')+'='+measured(result,rad,true,false)));
 if(sign<0)steps.push(reverse());
 return finish(data,circ?'Циркуляция по треугольнику':'Поток через тетраэдр',circ?['green','rot2','circF']:['gauss','tetra','div'],steps,
  orientation(result,sign),rad,[dom],{density:show(orientation(g,sign),false),mode:circ?'xy':'xyz',slicing:false},false)
}
function ellipsoid(data,f,lengths,sign){
 const g=div(f),steps=gaussStep(g,f);
 const labels=lengths.map(r=>r.label),names=['u','v','w'];
 const scaleTex=labels.map(l=>'('+l+')').join('');
 steps.push(step('Растягиваем единичный шар','Делим каждую координату на свою полуось. Объём при обратной замене умножается на произведение трёх полуосей.',
  labels.map((l,i)=>axes[i]+'='+l+names[i]).join(',\\quad ')+raw`,\qquad u^2+v^2+w^2\le 1,\quad dV=${scaleTex}\,du\,dv\,dw`));
 const result=add(...g.map(([v,c])=>{
  const powers=[...axes].map(x=>degree(v,x));
  if(powers.some(p=>p%2))return [];
  const moment=frac(4n*fact(powers[0]-1,2)*fact(powers[1]-1,2)*fact(powers[2]-1,2),fact(v.length+3,2));
  let coeff=product(c,moment),vars='';
  for(let i=0;i<3;i++){
   const a=lengths[i];
   if(a.sq){need(a.exact);coeff=product(coeff,pow(a.exact,powers[i]+1))}
   else vars+=a.r.repeat(powers[i]+1)
  }
  return term([...vars].sort().join(''),coeff)
 }));
 const size=Math.max(...lengths.map(l=>l.size)),params=lengths.filter(l=>!l.sq).map(l=>l.label);
 const rad={size,label:params.join(','),sq:params.length?null:one};
 if(g.some(([v])=>v)){
  steps.push(step('Суммируем по одночленам','Нечётная степень любой координаты даёт нулевой вклад. Для чётных степеней i, j, k применяем интеграл по единичному шару.',
   raw`\iiint_B u^i v^j w^k\,du\,dv\,dw=4\pi\frac{(i-1)!!(j-1)!!(k-1)!!}{(i+j+k+3)!!}`))
 }else steps.push(step('Находим объём','Дивергенция постоянна, поэтому достаточно умножить её на объём эллипсоида.',raw`V=\frac{4\pi}{3}${scaleTex}`));
 steps.push(step('Вычисляем поток','Учитываем якобиан и складываем вклады слагаемых.',raw`\Phi_{\partial V}=${measured(result,rad)}`));
 if(sign<0)steps.push(reverse());
 const region=lengths.map((l,i)=>axes[i]+'^2/('+l.r2+')').join('+')+'<=1';
 return finish(data,'Поток через эллипсоид',['gauss','div','dvol','ellipse','jac'],steps,orientation(result,sign),rad,[region],{density:show(orientation(g,sign),false),mode:'sph',slicing:false})
}
function analyse(data,circ){
 const t=data.rest;
 const f=data.fields.map(poly);if(f.length===2)f.push([]);
 need(circ||data.fields.length===3);
 // Do not infer a whole ball from a sphere in a problem about its intersection.
 const words=t.toLowerCase(),negDir=/вниз|внутрен|внутрь|отрицательн|по часовой|по движению часовой/.test(words);
 const sign=negDir?-1:1;
 const normalUp=/вверх|положительн/.test(words),normalDown=/вниз|отрицательн/.test(words);
 const closed=/(?<!не)замкнут|границ[ауые]|оболочк|поверхност[ьи] тела|полный поток/.test(words);
 const compact=t.replace(/[а-яё]+/gi,';').replace(/\n/g,';').replace(/\s+/g,'').replace(/[!?]/g,'').replace(/\.(?=;|$)/g,'');
 const eqs=compact.split(/[,;:\n]/).map(s=>s.replace(/^[A-QS-Z]=/,'')).filter(s=>/[=<>]/.test(s)&&s.length>1);
 if(!circ&&/конус/.test(words)&&/(?:r=z|z=r|x\^2\+y\^2[<]?=z\^2|z=sqrt\(x\^2\+y\^2\))/.test(compact)){
  const bounds=eqs.find(s=>/^0<=z<=([a-cR]|[\d.]+)$/.test(s));
  need(bounds&&eqs.length===2);
  const height=radius(bounds.split('=').at(-1),false);
  return cone(data,f,height,normalUp?-1:normalDown?1:sign,closed&&!/боков/.test(words))
 }
 const simple=eqs.find(s=>/^x\+y(?:\+z)?(?:<)?=(?:[0-9.]+|[abcR])$/.test(s));
 if(simple&&circ!==simple.includes('z')){
  need((/перв[а-яё]* (?:октант|четверт|квадрант)/.test(words)||compact.includes(circ?'x,y>=0':'x,y,z>=0')||
   [...(circ?'xy':'xyz')].every(x=>compact.includes(x+'>=0'))));
  return simplex(data,f,radius(simple.split('=').at(-1),false),sign,circ)
 }
 if(!circ&&eqs.length===1&&eqs[0].includes('/')&&!/част[ьи]|половин|октант|сегмент/.test(words)){
  const ell=eqs[0].match(/^x\^2(?:\/([0-9.abcR^]+))?\+y\^2(?:\/([0-9.abcR^]+))?\+z\^2(?:\/([0-9.abcR^]+))?<?=1$/);
  if(ell)return ellipsoid(data,f,ell.slice(1).map(v=>radius(v||'1',true)),sign)
 }
 const sphere=eqs.find(s=>/^(?:x\^2\+y\^2|y\^2\+x\^2)\+z\^2(?:<)?=/.test(s));
 const disk=eqs.find(s=>/^(?:x\^2\+y\^2|y\^2\+x\^2)(?:<)?=[0-9.abcR^]+$/.test(s));
 const radiusWord=t.match(/радиус(?:а|у|ом)?\s*(?:[rR]\s*)?(?:[=:]\s*)?([0-9]+(?:[.,]\d+|\/\d+)?|[Rabc])(?![а-яa-z0-9/^]|[,.]\d)/i)?.[1];
 const radiusSetting=eqs.find(q=>/^R=\d+(?:\.\d+)?$/.test(q))?.slice(2);
 const radFromWord=radiusSetting?radius(radiusSetting,false):radiusWord?radius(radiusWord.replace(',','.'),false):null;
 const fromEquation=q=>q.endsWith('=R^2')&&radiusSetting?radFromWord:radius(q.split('=').at(-1),true);
 if(sphere||/сфер[аеыоу]|шар(?:а|у|ом|е)?(?:\s|$)/.test(words)){
  need(!circ&&!disk&&!/октант|сектор|четверт|пересечен|сегмент|слой|центр[а-яё]* (?:в|\()/.test(words));
  const rad=sphere?fromEquation(sphere):radFromWord;need(rad);
  const constraints=eqs.filter(s=>s!==sphere&&!/^R=/.test(s));
  need(constraints.every(s=>/^(?:z[<>]=?0|0[<>]=?z)$/.test(s)));
  const up=/(?<![а-яё])верхн/.test(words)||constraints.some(s=>/z>=?0|0<=?z/.test(s));
  const down=/нижн/.test(words)||constraints.some(s=>/z<=?0|0>=?z/.test(s));
  need(!(up&&down));
  const half=up?1:down?-1:0;
  if(/полусфер|половин/.test(words))need(half);
  if(!half)need(!normalUp&&!normalDown);
  const dir=half===-1&&(normalDown||normalUp)?-sign:sign;
  return ball(data,f,rad,half,dir,closed)
 }
 const diskRadius=disk?fromEquation(disk):radFromWord;
 const others=eqs.filter(s=>s!==disk&&!/^R=/.test(s));
 let upper,lower,graph,secondGraph;
 function setGraph(expr){
  const p=poly(expr);need(p.every(([v])=>!v.includes('z')));return p
 }
 for(const q of others){
  let m;
  if(m=q.match(/^([^<>=]+)<=?z<=?([^<>=]+)$/)){need(!lower&&!upper);lower=setGraph(m[1]);upper=setGraph(m[2])}
  else if(m=q.match(/^z=([^<>=]+)$/)){if(!graph)graph=setGraph(m[1]);else{need(!secondGraph);secondGraph=setGraph(m[1])}}
  else if(m=q.match(/^([^<>=]+)\+z=([^<>=]+)$/)){need(!graph);graph=setGraph(m[2]+'-('+m[1]+')')}
  else if(m=q.match(/^z>=?([^<>=]+)$/)|| (m=q.match(/^([^<>=]+)<=?z$/))){need(!lower);lower=setGraph(m[1])}
  else if(m=q.match(/^z<=?([^<>=]+)$/)|| (m=q.match(/^([^<>=]+)>=?z$/))){need(!upper);upper=setGraph(m[1])}
  else reject()
 }
 if(secondGraph){
  need(!lower&&!upper);
  const atOrigin=p=>val(p.find(([v])=>!v)?.[1]||zero);
  const [lo,hi]=[graph,secondGraph].sort((p,q)=>atOrigin(p)-atOrigin(q));
  const plane=p=>p.every(([v])=>!v);
  if(closed||(plane(lo)&&plane(hi))){lower=lo;upper=hi;graph=null}
  else if(plane(lo)){lower=lo;graph=hi}
  else if(plane(hi)){upper=hi;graph=lo}
  else reject()
 }
 if(lower&&upper&&!graph&&!circ){
  const rad=diskRadius||intersection(lower,upper);
  if(diskRadius)need(lower.every(([v])=>!v)&&upper.every(([v])=>!v)&&val(upper[0]?.[1]||zero)>val(lower[0]?.[1]||zero));
  return between(data,f,lower,upper,rad,sign,!!diskRadius&&/боков/.test(words))
 }
 if(graph&&(lower||upper)){
  need(!diskRadius&&!(lower&&upper));
  const lo=lower||graph,hi=upper||graph;
  const rad=intersection(lo,hi);
  if(closed&&!circ)return between(data,f,lo,hi,rad,sign);
  const dir=(!normalUp&&!normalDown&&!circ&&upper)?-sign:sign;
  const out=graphDisk(data,f,rad,graph,dir,circ);
  out.steps.splice(1,0,step('Определяем край поверхности','Приравниваем высоты двух поверхностей. В проекции получаем окружность, внутри неё лежит диск.',
   raw`${show(lo)}=${show(hi)}\quad\Longrightarrow\quad x^2+y^2=${numberOrSquare(rad)}`));
  return out
 }
 need(!lower&&!upper&&diskRadius);
 if(!graph)need(circ&&data.fields.length===2&&!data.field.includes('z'));
 if(closed&&!circ)reject();
 if(!disk)need(/окружност|круг[ауе]?|диск/.test(words));
 return graphDisk(data,f,diskRadius,graph||[],sign,circ)
}
function solve(text){
 try{
  if(typeof text!=='string'||text.length>1200)return null;
  let t=normalise(text),point;
  t=t.replace(/при\s*x\s*=\s*(-?[0-9.]+)[,;\s]+y\s*=\s*(-?[0-9.]+)(?:[,;\s]+z\s*=\s*(-?[0-9.]+))?\s*$/i,
   (_,x,y,z)=>'в точке ('+[x,y,z].filter(Boolean).join(',')+')');
  const m=t.match(/(?:,?\s*)в\s+точке\s*[A-Za-zА-Яа-я]?\s*\(([-.0-9;,\s]+)\)\s*[.?]?$/i);
  if(m){point=m[1].split(/[,;]/).map(x=>decimal(x.trim()));t=t.slice(0,m.index).trim()}
  if(/в точке|при\s+[xyz]\s*=|норма ротора|модуль|направлени[юи]|найти потенциал|лапласиан|дивергенц[а-яё]* ротора|ротор[а-яё]* градиента/i.test(t))return null;
  const grad=/градиент|\bgrad(?:ient)?\b|∇/i.test(t);
  const flux=/поток|гаусс|остроградск|\bflux\b/i.test(t);
  const circ=/циркуляци|стокс|грина|\bcirculation\b|∮/i.test(t);
  const wantDiv=/дивергенц|\bdiv\b/i.test(t),wantCurl=/ротор|\brot\b|\bcurl\b/i.test(t);
  if(grad&&!circ&&!flux&&!wantDiv&&!wantCurl)return gradient(t,point);
  if(grad||(!flux&&!circ&&!wantDiv&&!wantCurl)||(flux&&circ)||((flux||circ)&&point))return null;
  const data=vectorText(t);if(!data)return null;
  if(flux||circ)return analyse(data,circ);
  return differential(data,wantDiv,wantCurl,point)
 }catch{return null}
}
// Shared exact algebra for open surfaces. Keep the scalar grammar and
// rational arithmetic identical in both field solvers.
return {solve,polyAPI:{normalise,vectorText,poly,show,diff,lift,add,mul,scale,degree,frac,term,number,val,product,vec,step,need,minus}}
})();
