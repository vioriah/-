// Direct flux through z=f(x,y). Exact polynomials share FieldSolve's parser.
// For a strip, integrate symbolically in its inner and outer variables.
window.OpenFlux=(()=>{
'use strict';
const {normalise,vectorText,poly,show,diff,lift,add,mul,scale,degree,frac,term,number,val,product,vec,step,need,minus}=FieldSolve.polyAPI;
const display=p=>show(p,true),input=p=>show(p,false);
const constant=p=>{need(p.every(([v])=>!v));return p[0]?.[1]||frac(0)};
const definite=(p,v,lo,hi)=>{
 const antiderivative=p.map(([s,c])=>[s+v,product(c,frac(1,degree(s,v)+1))]);
 const substitute=(q,b)=>lift(q.map(([s,c])=>[s.replaceAll(v,'z'),c]),b);
 return {antiderivative,result:minus(substitute(antiderivative,hi),substitute(antiderivative,lo))}
};
function evaluate(p,x,y=0){
 return p.reduce((s,[u,c])=>s+val(c)*x**degree(u,'x')*y**degree(u,'y'),0)
}
function derive(data,surface,sign,upDefault){
 if(upDefault==null)upDefault=sign===1&&!/вверх|положительн|внешн|наружу|верхн[юея]/i.test(data.rest);
 const [dx,dy]=['x','y'].map(v=>diff(surface,v));
 const restricted=data.fields.map(s=>lift(poly(s),surface));
 const oriented=[scale(dx,frac(-sign)),scale(dy,frac(-sign)),term('',frac(sign))];
 const g=add(...restricted.map((p,i)=>mul(p,oriented[i])));
 need(input(g).length<=175);
 const direction=sign>0?'вверх':'вниз';
 const steps=[
  step('Задаём поверхность','В качестве независимых координат берём x и y. Высоту в каждой точке даёт функция f.',
   '\\mathbf r(x,y)=(x,y,f(x,y)),\\qquad f(x,y)='+display(surface)),
  step('Находим частные производные','При вычислении производной по x считаем y постоянной. Для производной по y фиксируем x.',
   'f_x='+display(dx)+',\\qquad f_y='+display(dy)),
  step('Строим два касательных вектора','Дифференцируем каждую координату радиус-вектора по x и по y.',
   '\\mathbf r_x='+vec(['1','0',display(dx)])+',\\qquad\\mathbf r_y='+vec(['0','1',display(dy)])),
  step('Выбираем нормаль',upDefault?'Ориентация не указана. Берём нормаль вверх. Для противоположной ориентации ответ меняет знак.':
   'Нормаль направлена '+direction+'. Третья компонента векторного произведения должна быть '+(sign>0?'положительной.':'отрицательной.'),
   '\\mathbf N='+ (sign>0?'\\mathbf r_x\\times\\mathbf r_y=(-f_x,-f_y,1)':'\\mathbf r_y\\times\\mathbf r_x=(f_x,f_y,-1)')+'='+vec(oriented.map(display))),
  step('Переходим от поверхности к проекции','Множитель длины нормали в элементе площади сокращается с делителем в единичной нормали.',
   '\\mathbf n\\,dS=\\frac{\\mathbf N}{\\lVert\\mathbf N\\rVert}\\,\\lVert\\mathbf N\\rVert\\,dx\\,dy=\\mathbf N\\,dx\\,dy'),
  step('Подставляем высоту в поле','Подставляем z = f(x,y) во все три компоненты поля.',
   '\\mathbf F(x,y,f(x,y))='+vec(restricted.map(display))),
  step('Находим плотность потока','Перемножаем соответствующие компоненты поля и ориентированной нормали. Складываем три произведения.',
   'g=\\mathbf F\\cdot\\mathbf N='+(sign>0?'-Pf_x-Qf_y+R':'Pf_x+Qf_y-R')+'='+display(g))
 ];
 return {steps,g}
}
// Parse only bounded projections. A third constraint must not be ignored.
function strip(words,source,surface){
 let bounds=source.slice();
 if(/перв[а-яё]*\s+октант/.test(words)||bounds.sort().join(';')==='x>=0;y>=0;z>=0'){
  need(bounds.every(b=>/^[xyz]>=0$/.test(b)));
  const at=k=>surface.find(([v])=>v===k)?.[1];
  const c=at(''),a=at('x'),b=at('y');
  need(surface.length===3&&c&&a&&b&&val(c)>0&&val(a)<0&&val(b)<0);
  const quotient=v=>product(c,frac(-v[1],v[0]));
  const y=add(term('',quotient(b)),term('x',product(a,frac(-b[1],b[0]))));
  bounds=['0<=x<='+input(term('',quotient(a))),'0<=y<='+input(y)]
 }else if(bounds.length===3&&bounds.includes('x>=0')&&bounds.includes('y>=0')){
  const m=bounds.find(s=>/^x\+y<=/.test(s));
  need(m);const c=constant(poly(m.slice(5)));
  bounds=['0<=x<='+input(term('',c)),'0<=y<='+input(term('',c))+'-x']
 }
 const axes={};
 for(const s of bounds){
  const m=s.match(/^([^<>=]+)<=?([xy])<=?([^<>=]+)$/);
  need(m&&!axes[m[2]]);
  const pair=[poly(m[1]),poly(m[3])];
  need(pair.every(p=>p.every(([v])=>!v.includes('z')&&!v.includes(m[2])&&v.length<=2)));
  axes[m[2]]=pair
 }
 need(axes.x&&axes.y);
 const u=axes.x.every(p=>p.every(([v])=>!v))?'x':'y',v=u==='x'?'y':'x';
 const [left,right]=axes[u],[lo,hi]=axes[v],a=val(constant(left)),b=val(constant(right));
 need(a<b);
 const gap=minus(hi,lo),coeff=i=>val(gap.find(([k])=>k===u.repeat(i))?.[1]||frac(0));
 const [c0,c1,c2]=[0,1,2].map(coeff),vertex=-c1/(2*c2);
 const probes=[a,b];if(vertex>a&&vertex<b)probes.push(vertex);
 need(gap.length&&probes.every(q=>c0+c1*q+c2*q*q>=-1e-10));
 return {left,right,lo,hi,u,v,a,b}
}
function stripFlux(data,surface,region,sign,upDefault){
 const {steps,g}=derive(data,surface,sign,upDefault);
 const {left,right,lo,hi,u,v,a,b}=region;
 const [A,B,C,D]=[left,right,lo,hi].map(display);
 const bounds=[left,right,lo,hi].map(input);
 const domain=bounds[0]+'<='+u+'<='+bounds[1]+';'+bounds[2]+'<='+v+'<='+bounds[3];
 const inner=definite(g,v,lo,hi),outer=definite(inner.result,u,left,right);
 const answer=constant(outer.result);
 steps.unshift(step('Записываем поле','Порядок компонент определяет, с какой координатой связано каждое слагаемое.',
  '\\mathbf F=(P,Q,R)='+vec(data.fields.map(s=>display(poly(s))))));
 steps.push(step('Описываем проекцию','Фиксируем '+u+' и проводим сечение вдоль оси '+v+'. Края сечения дают пределы внутреннего интеграла.',
  'D:\\quad '+A+'\\le '+u+'\\le '+B+',\\qquad '+C+'\\le '+v+'\\le '+D));
 steps.push(step('Составляем повторный интеграл','Сначала интегрируем по '+v+', затем по '+u+'.',
  '\\Phi=\\int_{'+A+'}^{'+B+'}\\int_{'+C+'}^{'+D+'}\\left('+display(g)+'\\right)\\,d'+v+'\\,d'+u));
 steps.push(step('Интегрируем по '+v,'В каждом одночлене увеличиваем степень '+v+' на единицу и делим на новый показатель. Вычитаем значение на нижней границе из значения на верхней.',
  'J('+u+')=\\left['+display(inner.antiderivative)+'\\right]_{'+v+'='+C+'}^{'+v+'='+D+'}='+display(inner.result)));
 steps.push(step('Интегрируем по '+u,'Подставляем концы внешнего промежутка.',
  '\\Phi=\\left['+display(outer.antiderivative)+'\\right]_{'+u+'='+A+'}^{'+u+'='+B+'}='+number(answer)));
 const expressions=['z='+input(surface)+';'+domain,domain,data.field];
 expressions.forEach(s=>LabMath.compile(s));
 let extent=Math.max(Math.abs(a),Math.abs(b));
 for(let i=0;i<=24;i++){
  const x=a+(b-a)*i/24;
  const atU=p=>u==='x'?evaluate(p,x):evaluate(p,0,x);
  const lower=atU(lo),upper=atU(hi);
  for(let j=0;j<=16;j++){
   const y=lower+(upper-lower)*j/16;
   const z=u==='x'?evaluate(surface,x,y):evaluate(surface,y,x);
   extent=Math.max(extent,Math.abs(y),Math.abs(z))
  }
 }
 need(extent<700);
 return {title:'Поток через открытую поверхность',tags:['IS2','fgraph','phi','part','proj','double','iter'],steps,
  answerTex:'\\Phi='+number(answer),value:val(answer),range:Math.max(.2,extent*1.25),
  expressions,options:{mode:u+v,density:input(g),slicing:false}}
}
function solve(text){
 try{
  need(typeof text==='string'&&text.length<1200&&/поток|flux/i.test(text));
  const normalized=normalise(text).replace(/\bz\s*=\s*f\s*\(\s*x\s*,\s*y\s*\)\s*=/gi,'z=');
  const data=vectorText(normalized);need(data?.fields.length===3);
  const words=data.rest.toLowerCase().replace(/[fa]\s*[:=]\s*/,'');
  need(!/замкнут|границ[ауые]|тетраэдр|пирамид|гаусс|дивергенц|ротор|циркуляц|оболочк|сфер|направлени[юи] оси [xy]/.test(words.replace(/незамкнут/g,'')));
  const up=/вверх|положительн|(?<![а-яё])верхн|n_?z\s*>\s*0/.test(words);
  const down=/вниз|отрицательн|нижн|n_?z\s*<\s*0/.test(words);
  need(!(up&&down));
  const sign=down?-1:1;
  const compact=words.replace(/n_?z\s*[<>]\s*0/g,'').replace(/[\nа-яё]+/g,';')
   .replace(/\s+/g,'').replace(/[!?]/g,'').replace(/\.(?=;|$)/g,'').replace(/[{}]/g,'')
   .replace(/([xy])∈\[(-?[\d.\/]+)[,;](-?[\d.\/]+)\]/g,'$2<=$1<=$3')
   .replace(/(^|[;,:])(-?[\d.\/]+)<=x,y<=(-?[\d.\/]+)(?=$|[;,:])/g,'$1$2<=x<=$3;$2<=y<=$3')
   .replace(/\bx,y,z>=0/g,'x>=0;y>=0;z>=0').replace(/\bx,y>=0/g,'x>=0;y>=0');
  const eqs=compact.split(/[,;:]/).filter(s=>/[=<>]/.test(s));
  const surfaceEq=eqs.find(s=>/^(?:z|[^=<>]+\+z)=[^=<>]+$/.test(s));
  need(surfaceEq);
  const rest=eqs.filter(s=>s!==surfaceEq);
  if(rest.some(s=>/<=?[xy]<=?/.test(s))||/перв[а-яё]*\s+октант/.test(words)||rest.includes('x>=0')&&rest.includes('y>=0')){
   const [lhs,rhs]=surfaceEq.split('=');
   const surface=lhs==='z'?poly(rhs):minus(poly(rhs),poly(lhs.slice(0,-2)));
   need(surface.every(([v])=>!v.includes('z'))&&rest.length+1===eqs.length);
   need(up||down||!/внутрен|внутрь/.test(words));
   const region=strip(words,rest,surface);
   return stripFlux(data,surface,region,sign,!up&&!down&&!/внешн|наружу/.test(words))
  }
  // Reuse exact radial moments for disks and the original projection solver
  // for circular intersections, inserting the differential derivation once.
  const orientedText=normalized.replace(/n_?z\s*>\s*0/gi,'вверх').replace(/n_?z\s*<\s*0/gi,'вниз');
  const disk=FieldSolve.solve(orientedText);
  need(disk?.tags.includes('IS2'));
  return disk
 }catch{return null}
}
return {solve,derive}
})();
