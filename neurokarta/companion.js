// Equation and field cards use the same safe scalar parser as the integral input.
// Take derivatives symbolically so a slider never turns a parameter into a variable.
window.MathCompanion=(()=>{
'use strict';
const raw=String.raw;
const n=v=>v<0?{kind:'neg',a:n(-v)}:{kind:'num',v:String(v)};
const op=(kind,a,b)=>({kind,a,b});
const func=(name,...args)=>({kind:'call',name,args});
const is=(a,v)=>a.kind==='num'&&Number(a.v)===v;
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const integer=a=>a.kind==='num'&&Number.isSafeInteger(+a.v);
const negative=a=>a.kind==='neg';
const neg=a=>is(a,0)?a:negative(a)?a.a:op('neg',a);
const isNum=(node)=>node.kind==='num'||negative(node)&&node.a.kind==='num';
const value=node=>negative(node)?-value(node.a):+node.v;
const has=(a,v)=>!!a&&(a.kind==='var'?a.v===v:a.kind==='call'?a.args.some(q=>has(q,v)):has(a.a,v)||has(a.b,v));
const hasSpace=a=>['x','y','z'].some(v=>has(a,v));
const stop=()=>{throw new Error('Используем общую формулу')};
const simple=(a,b,fn)=>isNum(a)&&isNum(b)&&Number.isSafeInteger(value(a))&&Number.isSafeInteger(value(b))&&Number.isSafeInteger(fn(value(a),value(b)))?n(fn(value(a),value(b))):null;
function combine(a,b,direction){
 const unpack=x=>x.kind==='*'&&integer(x.a)?[Number(x.a.v),x.b]:[1,x];
 const [ka,fa]=unpack(a),[kb,fb]=unpack(b);
 return equal(fa,fb)&&Number.isSafeInteger(ka+direction*kb)?mul(n(ka+direction*kb),fa):null
}
function add(a,b){
 if(is(a,0))return b;if(is(b,0))return a;
 const exact=simple(a,b,(x,y)=>x+y);if(exact)return exact;
 if(negative(b))return sub(a,b.a);
 if(negative(a))return sub(b,a.a);
 return combine(a,b,1)||op('+',a,b)
}
function sub(a,b){
 if(is(a,0))return neg(b);if(is(b,0))return a;
 if(negative(b))return add(a,b.a);
 if(equal(a,b))return n(0);
 return simple(a,b,(x,y)=>x-y)||combine(a,b,-1)||op('-',a,b)
}
function mul(a,b){
 if(is(a,0)||is(b,0))return n(0);
 if(is(a,1))return b;if(is(b,1))return a;
 if(negative(a))return neg(mul(a.a,b));
 if(negative(b))return neg(mul(a,b.a));
 if(isNum(b)&&!isNum(a))return mul(b,a);
 if(b.kind==='/'&&equal(a,b.b))return b.a;
 if(a.kind==='/'&&equal(b,a.b))return a.a;
 if(b.kind==='*'&&integer(b.a)&&a.kind==='var'&&b.b.kind==='var'){
  const [p,q]=a.v<b.b.v?[a,b.b]:[b.b,a];
  return mul(b.a,p.v===q.v?sq(p):op('*',p,q))
 }
 if(a.kind==='var'&&b.kind==='var'&&a.v===b.v)return sq(a);
 if(integer(a)&&b.kind==='*'&&integer(b.a)&&Number.isSafeInteger(+a.v*b.a.v))return mul(n(+a.v*b.a.v),b.b);
 return simple(a,b,(x,y)=>x*y)||op('*',a,b)
}
function div(a,b){
 if(is(b,0))stop();if(is(a,0)||is(b,1))return a;
 if(equal(a,b))return n(1);
 if(a.kind==='*'&&b.kind==='*'&&integer(a.a)&&equal(a.a,b.a))return div(a.b,b.b);
 if(negative(b))return neg(div(a,b.a));
 if(negative(a))return neg(div(a.a,b));
 return simple(a,b,(x,y)=>x/y)||op('/',a,b)
}
function pow(a,b){
 if(is(b,0))return n(1);if(is(b,1)||is(a,1))return a;
 if(negative(a)&&integer(b)&&+b.v%2===0)return pow(a.a,b);
 if(integer(a)&&integer(b)&&+b.v<40&&Number.isSafeInteger(a.v**b.v))return n(a.v**b.v);
 return op('^',a,b)
}
const sq=a=>pow(a,n(2));
const norm2=vec=>vec.map(sq).reduce(add);
const cross=(a,b)=>a.map((_,i)=>{const j=(i+1)%3,k=(i+2)%3;return sub(mul(a[j],b[k]),mul(a[k],b[j]))});
function d(node,v){
 if(!has(node,v))return n(0);
 if(node.kind==='var')return n(1);
 const a=node.kind==='call'?node.args[0]:node.a,b=node.kind==='call'?node.args[1]:node.b;
 const da=()=>d(a,v),db=()=>d(b,v),one=n(1);
 switch(node.kind){
  case 'neg':return neg(da());
  case '+':return add(da(),db());
  case '-':return sub(da(),db());
  case '*':return add(mul(da(),b),mul(a,db()));
  case '/':return has(b,v)?div(sub(mul(da(),b),mul(a,db())),sq(b)):div(da(),b);
  case '^':
   if(!has(b,v))return mul(mul(b,pow(a,sub(b,one))),da());
   if(!has(a,v))return mul(mul(node,a.v==='e'?one:func('ln',a)),db());
   return mul(node,add(mul(db(),func('ln',a)),mul(b,div(da(),a))))
 }
 let outer;
 switch(node.name){
  case 'sin':outer=func('cos',a);break;
  case 'cos':outer=neg(func('sin',a));break;
  case 'tg':case 'tan':outer=div(one,sq(func('cos',a)));break;
  case 'ctg':case 'cot':outer=neg(div(one,sq(func('sin',a))));break;
  case 'asin':case 'arcsin':outer=div(one,func('sqrt',sub(one,sq(a))));break;
  case 'acos':case 'arccos':outer=neg(div(one,func('sqrt',sub(one,sq(a)))));break;
  case 'atan':case 'arctan':outer=div(one,add(one,sq(a)));break;
  case 'arccot':outer=neg(div(one,add(one,sq(a))));break;
  case 'atan2':return div(sub(mul(b,da()),mul(a,db())),add(sq(a),sq(b)));
  case 'sinh':outer=func('cosh',a);break;
  case 'cosh':outer=func('sinh',a);break;
  case 'tanh':outer=div(one,sq(func('cosh',a)));break;
  case 'coth':outer=neg(div(one,sq(func('sinh',a))));break;
  case 'exp':outer=node;break;
  case 'ln':case 'log':return div(da(),a);
  case 'log10':return div(da(),mul(a,func('ln',n(10))));
  case 'sqrt':return div(da(),mul(n(2),node));
  case 'cbrt':return div(da(),mul(n(3),sq(node)));
  case 'abs':outer=div(a,node);break;
  default:stop()
 }
 return mul(outer,da())
}
const grad=(node,vars)=>[...vars].map(v=>d(node,v));
const parse=s=>Quadrature.parse(s);
function tex(a){
 // Very long symbolic expansions are harder to read than the general formula.
 let count=0;
 (function limit(t){if(!t)return;if(++count>170)stop();if(t.args)t.args.forEach(limit);else{limit(t.a);limit(t.b)}})(a);
 return Quadrature.emit(a,'xy')
}
const vec=parts=>'\\left('+parts.map(tex).join(',\\,')+'\\right)';
const norm=parts=>tex(func('sqrt',norm2(parts)));
const row=(name,tex,detail)=>detail?{name,tex,detail}:{name,tex};
const card=(title,topics,...rows)=>({title,topics:topics.split(' '),rows});
function region(out,input,label){
 try{if(LabMath.compile(input).type==='region')Object.assign(out,{region:input,regionLabel:label})}catch{}
 return out
}
// Reuse derivatives as editable densities for Green's and Gauss's formulas.
// Retain all grouping, especially for powers and unary minus. Do not emit
// strings too long for the density input, or pass unsupported terms through.
function editable(node){
 function write(q,min=0){
  if(q.kind==='var'||q.kind==='num')return q.v;
  if(q.kind==='call')return q.name+'('+q.args.map(x=>write(x)).join(',')+')';
  const k=q.kind,prec={'+':1,'-':1,'*':2,'/':2,neg:3,'^':4}[k];
  const text=k==='neg'?'-'+write(q.a,3):write(q.a,prec+(k==='^'?1:0))+k+write(q.b,prec+(k==='-'||k==='/'?1:0));
  return prec<min?'('+text+')':text
 }
 let s=write(node);
 if(s.length>180)return;
 try{LabMath.compile('('+s+')=0');return s}catch{return}
}
function vectorCard(values){
 const planar=values.length===2&&!values.some(q=>has(q,'z'));
 const F=values.length===2?[...values,n(0)]:values;
 const intro=row('Компоненты','\\mathbf F='+vec(F.length===3&&!planar?F:values),values.length===2&&!planar?'Третью компоненту берём равной нулю.':null);
 const topics=planar?'F div rot2 green circF':'F div rot gauss stokes';
 const title=planar?'Поле на плоскости':'Поле в пространстве';
 try{
  const matrix=F.map(a=>grad(a,'xyz'));
  const divergence=add(add(matrix[0][0],matrix[1][1]),matrix[2][2]);
  const curl=[sub(matrix[2][1],matrix[1][2]),sub(matrix[0][2],matrix[2][0]),sub(matrix[1][0],matrix[0][1])];
  const flux=row('Дивергенция','\\operatorname{div}\\mathbf F='+(planar?'P_x+Q_y':'P_x+Q_y+R_z')+'='+tex(divergence),planar?'Интеграл по площади даёт поток наружу через границу.':'По Гауссу интеграл от дивергенции по телу равен потоку через его оболочку с внешней нормалью.');
  const circ=planar?row('Плоский ротор','Q_x-P_y='+tex(curl[2]),'По Грину интеграл этого выражения по области даёт циркуляцию вдоль положительно ориентированного контура.'):
    row('Ротор','\\operatorname{rot}\\mathbf F='+vec(curl),'По Стоксу поток ротора через ориентированную поверхность равен циркуляции по её краю.');
  const result=card(title,topics,intro,flux,circ,row('Условия','\\mathbf F\\in C^1','Проверьте гладкость во всей области вместе с границей. Если есть особые точки, формулу для всей области применять сразу нельзя.'));
  result.fieldDimension=planar?2:3;
  result.divergence=editable(divergence);
  if(planar)result.curl=editable(curl[2]);
  return result
 }catch{
  return card(title,topics,intro,row('Дивергенция',planar?'P_x+Q_y':'P_x+Q_y+R_z','Автоматическая производная недоступна. Эти формулы применяют на гладких участках поля.'),row('Ротор',planar?'Q_x-P_y':raw`(R_y-Q_z,P_z-R_x,Q_x-P_y)`))
 }
}
function parametric(values,type){
 const r=values.length===2?[...values,n(0)]:values;
 if(type==='point')return card('Точка','radiusvec radius',row('Радиус-вектор','\\mathbf r='+vec(values)),row('Расстояние до начала координат','|\\mathbf r|='+norm(values)));
 if(type==='curve'){
  const desc=card('Параметрическая кривая','rt dr dl I1 I2',row('Положение','\\mathbf r(t)='+vec(values)));
  try{
   const vel=values.map(q=>d(q,'t'));
   desc.rows.push(row('Скорость',"\\mathbf r'(t)="+vec(vel)),row('Элемент длины','dl='+norm(vel)+'\\,dt','Параметр t возрастает. Длина всегда учитывается с положительным знаком.'))
  }catch{
   desc.rows.push(row('Гладкие участки',raw`dl=|\mathbf r'(t)|\,dt`,'Разделите кривую в точках излома. Для каждого участка запишите скорость отдельно.'))
  }
  desc.rows.push(row('Работа',raw`\int_{t_0}^{t_1}\mathbf F(\mathbf r(t))\cdot\mathbf r'(t)\,dt`,'Изменение направления обхода меняет знак работы.'));
  return desc
 }
 const desc=card('Параметрическая поверхность','param np unit ds IS1 IS2',row('Положение','\\mathbf r(u,v)='+vec(r)));
 try{
  const a=r.map(x=>d(x,'u')),b=r.map(x=>d(x,'v')),normal=cross(a,b);
  if(normal.every(x=>is(x,0))){
   desc.rows.push(row('Вырожденная параметризация',raw`\mathbf r_u\times\mathbf r_v=0`,'Нужны два независимых касательных направления. Проверьте зависимость от u и v.'));
   return desc
  }
  const rows=[row('Касательные','\\mathbf r_u='+vec(a)+',\\quad\\mathbf r_v='+vec(b))];
  if(vec(normal).length<220)rows.push(row('Вектор нормали','\\mathbf N='+vec(normal)));
  desc.rows.push(...rows)
 }catch{}
 desc.rows.push(row('Элемент площади',raw`dS=|\mathbf r_u\times\mathbf r_v|\,du\,dv`),row('Вектор площади',raw`d\mathbf S=(\mathbf r_u\times\mathbf r_v)\,du\,dv`,'Поменяйте множители в векторном произведении местами, чтобы выбрать другую сторону.'));
 return desc
}
// A sum of squared, optionally shifted, coordinates with a positive right-hand side.
const sumParts=a=>a.kind==='+'?[...sumParts(a.a),...sumParts(a.b)]:[a];
const isSquare=a=>a.kind==='^'&&is(a.b,2);
function squaredAxis(a){
 let scale=null;
 if(a.kind==='/'&&isSquare(a.b)&&!hasSpace(a.b)){scale=a.b.a;a=a.a}
 if(!isSquare(a))return null;
 let v=a.a;
 if(v.kind==='/'&&!hasSpace(v.b)&&!scale){scale=v.b;v=v.a}
 const center=v.kind==='+'||v.kind==='-'?!hasSpace(v.b)?(v.kind==='-'?v.b:neg(v.b)):null:n(0);
 if(!center)return null;
 if(v.kind==='+'||v.kind==='-')v=v.a;
 if(v.kind!=='var'||!'xyz'.includes(v.v))return null;
 return {v:v.v,center,scale}
}
function radialShape(eq,params){
 const {a,b,left,right,three,limits,display}=eq;
 let expression=a,constant=b,rawConstant=right,inequality=left+'<='+right;
 if(!hasSpace(a)){expression=b;constant=a;rawConstant=left;inequality=right+'<='+left}
 const axes=sumParts(expression).map(squaredAxis);
 if(axes.length<2||axes.length>3||!axes.every(Boolean))return;
 axes.sort((p,q)=>p.v.localeCompare(q.v));
 let radius,restricted=limits.length>0;
 const labels=axes.map(p=>p.v).join('');
 if(labels!=='xy'&&labels!=='xyz')return;
 const sphere=labels==='xyz',cylinder=three&&!sphere;
 const toRegion=(obj,label)=>region(obj,[inequality,...limits].join(';'),label);
 if(axes.every(p=>!p.scale)&&is(constant,0))return card('Вырожденное сечение','radius grad',display,row('Радиус','r=0','При нулевом радиусе единичная нормаль не определяется.'));
 if(!hasSpace(constant)){
  const rightValue=LabMath.compile('('+rawConstant+')=0').distance(params);
  if(!Number.isFinite(rightValue))return;
  if(rightValue<0)return card('Нет вещественных точек','radius',display,row('Сумма квадратов','\\sum_i u_i^2\\ge0','Правая часть отрицательна.'));
  if(!rightValue)return card('Нулевой радиус','radius',display,row('Радиус','r=0','Измените параметр, чтобы увидеть невырожденную фигуру.'));
  if(isSquare(constant)){
   const base=constant.a;
   radius=base.kind==='var'&&params[base.v]>0?base:base.kind==='num'?base:func('abs',base)
  }else if(integer(constant)&&Number.isInteger(Math.sqrt(+constant.v)))radius=n(Math.sqrt(+constant.v));
  else radius=func('sqrt',constant)
 }else if(constant.kind==='*'&&constant.b.kind==='var'&&labels.includes(constant.b.v)&&!hasSpace(constant.a)&&axes.every(p=>is(p.center,0)&&!p.scale)){
  const shift=constant.a.kind==='*'&&is(constant.a.a,2)?constant.a.b:div(constant.a,n(2));
  axes.find(p=>p.v===constant.b.v).center=shift;
  if(is(shift,0)||shift.kind==='var'&&params[shift.v]===0)return;
  radius=shift.kind==='var'&&params[shift.v]>0?shift:func('abs',shift)
 }else return;
 if(axes.some(p=>p.scale)){
  if(axes.some(p=>p.scale?.kind==='var'&&params[p.scale.v]===0))return;
  const names=axes.map(p=>p.scale?(p.scale.kind==='var'&&params[p.scale.v]>0?p.scale:func('abs',p.scale)):n(1));
  const radii=names.map(q=>mul(radius,q)),[x,y,z]=radii.map(tex);
  const centered=axes.every(p=>is(p.center,0));
  const o=card(sphere?'Эллипсоид':cylinder?'Эллиптический цилиндр':'Эллипс',sphere?'ellipse sphereflow V dV triple':'ellipse elcoords elarea',display,row('Полуоси',vec(radii)));
  if(centered){
   const chart=sphere?'x='+x+'\\sin\\theta\\cos\\varphi,\\quad y='+y+'\\sin\\theta\\sin\\varphi,\\quad z='+z+'\\cos\\theta':'x='+x+'\\cos\\varphi,\\quad y='+y+'\\sin\\varphi';
   o.rows.push(row('Параметризация',chart,cylinder?'Высота z меняется независимо.':restricted?'Сохраните также ограничения из исходной записи.':null))
  }
  if(!restricted&&!cylinder)o.rows.push(row(sphere?'Объём тела':'Площадь внутри',sphere?'V=\\frac43\\pi\\cdot '+tex(radii.reduce(mul)):'A=\\pi\\cdot '+tex(radii.reduce(mul))));
  return toRegion(o,sphere?'Исследовать тело':cylinder?'Исследовать цилиндр':'Исследовать область эллипса')
 }
 const center=axes.map(p=>p.center);
 const origin=center.every(p=>is(p,0));
 const r=tex(radius),r2=tex(sq(radius)),r3=tex(pow(radius,n(3)));
 const shifted=(k,angle)=>center[k]&&!is(center[k],0)?tex(center[k])+'+'+r+angle:r+angle;
 const point=origin?'\\mathbf r':'(\\mathbf r-\\mathbf c)';
 const addendum=restricted?'Сохраняем дополнительные ограничения из редактора.':'';
 if(sphere){
  const upper=origin&&limits.length===1&&['z>=0','0<=z','z>0','0<z'].includes(limits[0]);
  const lower=origin&&limits.length===1&&['z<=0','0>=z','z<0','0>z'].includes(limits[0]);
  const angle=upper?'0\\le\\theta\\le\\pi/2':lower?'\\pi/2\\le\\theta\\le\\pi':'0\\le\\theta\\le\\pi';
  const out=card(upper?'Верхняя полусфера':lower?'Нижняя полусфера':restricted?'Участок сферы':'Сфера','sphnorm ds IS1 IS2 sph ball triple',display,
   row('Параметризация','\\begin{aligned}x&='+shifted(0,'\\sin\\theta\\cos\\varphi')+'\\\\y&='+shifted(1,'\\sin\\theta\\sin\\varphi')+'\\\\z&='+shifted(2,'\\cos\\theta')+'\\end{aligned}'),
   row('Углы',angle+',\\quad 0\\le\\varphi<2\\pi','Угол θ отсчитываем от положительной полуоси z. '+(upper||lower?'':addendum)),
   row('Внешняя единичная нормаль','\\mathbf n=\\frac{'+point+'}{'+r+'}'+(origin?'':',\\quad\\mathbf c='+vec(center))),
   row('Элемент площади','dS='+r2+'\\sin\\theta\\,d\\theta\\,d\\varphi','При переходе от поверхности к телу радиус становится переменной.'));
  if(!restricted||upper||lower)out.rows.push(row('Площадь и объём внутри','S='+(restricted?'2':'4')+'\\pi\\cdot '+r2+',\\quad V=\\frac{'+(restricted?'2':'4')+'\\pi}{3}\\cdot '+r3));
  return toRegion(out,upper||lower?'Исследовать полушар':restricted?'Исследовать часть шара':'Исследовать шар')
 }
 const pair='x='+shifted(0,'\\cos\\varphi')+',\\quad y='+shifted(1,'\\sin\\varphi');
 if(cylinder){
  return toRegion(card('Круговой цилиндр','cl cyl ds cylvol',display,row('Параметризация',pair,'Высота меняется независимо от угла. '+addendum),
   row('Внешняя единичная нормаль',raw`\mathbf n=(\cos\varphi,\sin\varphi,0)`),
   row('Боковая поверхность','dS='+r+'\\,d\\varphi\\,dz')),'Исследовать цилиндр')
 }
 const o=card(restricted?'Дуга окружности':'Окружность','circ dl circle polar double',display,row('Параметризация',pair,addendum),
  row('Элемент длины','dl='+r+'\\,d\\varphi','Угол возрастает против часовой стрелки.'));
 if(!restricted)o.rows.push(row('Длина и площадь внутри','L=2\\pi\\cdot '+r+',\\quad A=\\pi\\cdot '+r2));
 return toRegion(o,restricted?'Исследовать часть круга':'Исследовать круг')
}
function explicit(eq,side,expr,rawExpr){
 const {limits,three,display}=eq;
 const planar=!three,axis=side.v;
 const vars=(three?'xyz':'xy').replace(axis,'');
 const label=planar?'График на плоскости':'График функции двух переменных';
 const topics=planar?'graphline dl I1 I2':axis==='z'?'zgraph ng dsg vds IS1':'S projS dsg IS1';
 const out=card(label,topics,display);
 try{
  const derivatives=grad(expr,vars);
  if(planar){
   const v=vars[0];
   out.rows.push(row('Производная','\\frac{d'+axis+'}{d'+v+'}='+tex(derivatives[0])),
    row('Элемент длины','dl='+norm([n(1),...derivatives])+'\\,d'+v,'В этой записи '+v+' возрастает.'))
  }else{
   const normal=derivatives.map(neg);normal.splice('xyz'.indexOf(axis),0,n(1));
   const measure='\\,d'+vars[0]+'\\,d'+vars[1];
   out.rows.push(row('Частные производные',axis+'_{'+vars[0]+'}='+tex(derivatives[0])+',\\quad '+axis+'_{'+vars[1]+'}='+tex(derivatives[1])),
    row('Вектор нормали','\\mathbf N='+vec(normal),'Выбрана сторона в направлении положительной оси '+axis+'. Для потока можно взять вектор площади N d'+vars[0]+' d'+vars[1]+'.'),
    row('Элемент площади','dS='+norm(normal)+measure,'В точках дифференцируемости множитель показывает, во сколько раз участок поверхности больше проекции.'));
   if(axis==='z')out.areaFactor=editable(func('sqrt',norm2(normal)))
  }
 }catch{
  out.rows.push(row(planar?'Элемент длины':'Элемент площади',planar?"dl=\\sqrt{1+(f')^2}\\,d"+vars:'dS=\\sqrt{1+f_{'+vars[0]+'}^2+f_{'+vars[1]+'}^2}\\,d'+vars[0]+'\\,d'+vars[1],'Применяйте общую формулу на каждом гладком участке.'))
 }
 const independent=limits.filter(c=>!c.includes(axis));
 if(axis==='z'&&independent.length&&independent.length===limits.length&&out.areaFactor){
  const input=independent.join(';');
  try{if(LabMath.compile(input).type==='region')out.projection=input}catch{}
 }
 const upper=limits.some(c=>c.includes(axis+'<')||c.includes('>='+axis)||c.includes('>'+axis));
 if(axis==='z'&&upper&&!independent.length&&rawExpr.includes('sqrt(')){
  return region(out,[axis+'>='+rawExpr,...limits].join(';'),'Тело над графиком в заданных пределах')
 }
 if(independent.length||!planar&&rawExpr.includes('-')&&[...vars].every(v=>has(expr,v))){
  return region(out,['0<='+axis+'<='+rawExpr,...limits].join(';'),planar?'Под графиком при '+axis+' ≥ 0':'Тело под графиком при '+axis+' ≥ 0')
 }
 return out
}
function implicit(eq){
 const {three,a,b,display}=eq;
 const out=card(three?'Поверхность уровня':'Неявная кривая',three?'level grad nl unit dslev':'L grad dl',display);
 const G=sub(a,b);
 try{
  const g=grad(G,three?'xyz':'xy');
  out.rows.push(row('Функция уровня','G='+tex(G)),row('Вектор нормали','\\nabla G='+vec(g),'Выбираем направление роста G в точках, где градиент отличен от нуля.'));
  const idx=g.findLastIndex(q=>!is(q,0));
  if(idx!==-1){
   const v='xyz'[idx],base=(three?'xyz':'xy').replace(v,'').split('').map(w=>'\\,d'+w).join('');
   out.rows.push(row(three?'Элемент площади':'Элемент длины',(three?'dS':'dl')+'=\\frac{|\\nabla G|}{|G_'+v+'|}'+base+',\\quad G_'+v+'\\ne0','Формула действует локально. Если проекции нескольких частей совпадают, их вклады складывают.'))
  }
 }catch{out.rows.push(row('Вектор нормали',three?'\\nabla G=(G_x,G_y,G_z)':'\\nabla G=(G_x,G_y)','Перенесите всё в левую часть, чтобы получить G = 0. На гладких участках найдите ненулевой градиент.'))}
 return out
}
function splitCoords(text){
 const out=[];let depth=0,index=0;
 for(let i=0;i<text.length;i++){
  if(text[i]==='(')depth++;if(text[i]===')')depth--;
  if(text[i]===','&&!depth){out.push(parse(text.slice(index,i)));index=i+1}
 }
 out.push(parse(text.slice(index)));return out
}
function describe({source,params={}}){
 try{
  const obj=LabMath.compile(source);
  if(obj.type==='region')return null;
  const items=LabMath.normalize(source).replace(/\s+/g,'').replaceAll('≤','<=').replaceAll('≥','>=').replaceAll('&&',';').replace(/\{(.+?)\}/g,';$1').split(';');
  if(obj.coords){
   const values=splitCoords(items[0].replace(/^(?:[fFr]=)?\(/,'').slice(0,-1));
   if(values.length!==obj.coords.length)return null;
   return obj.type==='field'?vectorCard(values):parametric(values,obj.type)
  }
  if(!/[=<>]/.test(items[0]))items[0]='y='+items[0];
  const index=items.findIndex(s=>/^(?!.+[<>])[^=]+=[^=]+$/.test(s));if(index<0)return null;
  const [left,right]=items.splice(index,1)[0].split('='),a=parse(left),b=parse(right);
  const display=row('Уравнение',tex(a)+'='+tex(b),items.length?'Рассматриваем только точки, удовлетворяющие ограничениям в строке.':null);
  const eq={a,b,left,right,three:obj.usesZ,limits:items,display};
  const shape=radialShape(eq,{...LabMath.parameters,...params});
  if(shape)return shape;
  for(const [side,expr,rawExpr] of [[a,b,right],[b,a,left]]){
   if(side.kind==='var'&&'xyz'.includes(side.v)&&!has(expr,side.v))return explicit(eq,side,expr,rawExpr)
  }
  return implicit(eq)
 }catch{return null}
}
return {describe}
})();
