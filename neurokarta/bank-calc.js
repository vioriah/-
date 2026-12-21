// The photo editor and the graph editor share the same section and integration engines.
window.BankCalc=(()=>{
'use strict';
const clean=s=>s.replace(/(?<![а-яё])[хХ](?![а-яё])/gi,'x').replace(/(?<![а-яё])[уУ](?![а-яё])/gi,'y').replace(/[−–—]/g,'-').replace(/≤/g,'<=').replace(/≥/g,'>=').replace(/²/g,'^2').replace(/³/g,'^3').replace(/[·×⋅]/g,'*').replace(/√\(/g,'sqrt(').replace(/(\d),(\d)(?!\s*[,;])/g,'$1.$2');
function withoutNumber(s){
 return s.replace(/^\s*(?:(?:(?:демидович[а-я]*|минорск[а-я]*|[dm])\s*№?\s*|№\s*|задача\s+)\d{1,4}(?:\.\d+)?[.)\s:]|\d{1,4}[.)]\s+)\s*(?=[А-Яа-яё∫∬∭xyz(])/i,'')
}
function read(text){
 text=withoutNumber(text);
 const nested=window.Iterated?.read(text);if(nested)return nested;
 const raw=clean(text.trim()).replace(/\s*([<>])\s*=\s*/g,'$1=');
 const f=raw.match(/(?:f\s*\(\s*x\s*,\s*y(?:\s*,\s*z)?\s*\)|плотност[ьи]|ρ)\s*[:=]\s*([^;\n]+)/i);
 const integral=raw.match(/(?:∬|∭|∫\s*∫(?:\s*∫)?)\s*(?:_?\{?[DVGД]\}?)?\s*([^;\n]*?)\s*(?:d\s*[xyz]\s*){2,3}/i);
 const literal=raw.match(/(?:интеграл\s+(?:от\s+)?|интегрир(?:овать|уйте)\s+)([\sxyz0-9^+*/()\-]+)(?=\s*(?:по|в |между|[;\n]))/i);
 let density=(f?.[1]||integral?.[1]||literal?.[1]?.trim()||'1').trim();
 let part=raw.replace(f?.[0]||'','').replace(integral?.[0]||'','').replace(/([xyz])\s*,\s*([xyz])\s*,\s*([xyz])\s*([<>]=?)\s*0/gi,'$1$40;$2$40;$3$40').replace(/([xyz])\s*,\s*([xyz])\s*([<>]=?)\s*0/gi,'$1$30;$2$30');
 part=part.replace(/([^\n;]*?)[:{]/g,';').replace(/[}\n]/g,';').replace(/,\s*(?=[\d\-xyz(])/gi,';');
 const clauses=[];
 for(let item of part.split(';')){
  item=item.replace(/^.*[а-яё]\s+/i,'').replace(/^(?:D|V|G)\s*=\s*/,'').replace(/[.\s]+$/,'').trim();
  if(/[<>]/.test(item))clauses.push(item);
 }
 let region=clauses.join('; ');
 // A circular segment in a photographed prompt. The side is specified by
 // whether the segment contains the pole, not by which side looks smaller.
 if(!region&&/площад/i.test(raw)&&/полюс/i.test(raw)){
  const a=raw.match(/\br\s*cos\s*[φϕ]\s*=\s*(\d+(?:\.\d+)?)(?=[\s;,.)]|$)/i);
  const r=raw.match(/\br\s*=\s*(\d+(?:\.\d+)?)(?=[\s;,.)]|$)/i);
  const without=/не\s+содержащ[а-я]*\s+полюс/i.test(raw);
  if(a&&r&&+a[1]>0&&+a[1]<+r[1]&&(without||/содержащ[а-я]*\s+полюс/i.test(raw))&&raw.split('=').length===3)
   region='x^2+y^2<='+Number(r[1])**2+'; x'+(without?'>=':'<=')+a[1]
 }
 let mode=/полярн/i.test(raw)?'polar':/цилиндрич/i.test(raw)?'cyl':/сферическ/i.test(raw)?'sph':/dx\s*dy/i.test(raw)?'yx':'';
 if(!region&&!/поток|пол[ея]|циркуляц|ротор|производн|градиент|поверхност/i.test(raw)){
  const match=raw.match(/(?:круг|шар)[а-яё]*\s+(?:с\s+)?радиус[а-яё]*\s*(?:[rR]\s*=\s*)?(\d+(?:\.\d+)?)/i);
  if(match)region=(/шар/i.test(raw)?'x^2+y^2+z^2':'x^2+y^2')+'<='+Number(match[1])**2;
 }
 return {region,density,mode}
}
const order={xy:'xy',yx:'yx',polar:'φr',radial:'rφ',cyl:'φrz',sph:'φθρ',xyz:'xyz',xzy:'xzy',yzx:'yzx',yxz:'yxz',zxy:'zxy',zyx:'zyx'};
const symbol=c=>({'φ':'\\varphi','ρ':'\\rho','θ':'\\theta'})[c]||c;
function solveRegion({region,density,mode}){
 const source=LabMath.normalize(clean(region));
 if(source.length>550||density.length>200)throw Error('Выделите только одну область и одну функцию.');
 const shape=LabMath.compile(source);
 if(shape.type!=='region')throw Error('Укажите границы неравенствами. Например, x^2+y^2<=4; y>=0.');
 const solid=shape.usesZ,engine=solid?SolidSections:PlaneSections;
 if(!mode&&/x(?:\^2|²)\+y(?:\^2|²)/.test(source.replace(/\s+/g,''))){
  if(!solid)mode='polar';
  else if(/z(?:\^2|²)/.test(source))mode='sph'
 }
 if(!Object.hasOwn(order,mode)||order[mode].length!==(solid?3:2))mode=solid?'xyz':'xy';
 const params={...LabMath.parameters},letters=order[mode];
 const unknown=[...new Set((source+' '+density).replace(/(?:sqrt|tan|cos|sin|ln|log|exp|abs|pi)/g,'').match(/[a-zA-Z]/g)||[])].filter(k=>Object.hasOwn(params,k));
 const integrand=clean(density.trim()||'1');
 if(!solid&&/z/.test(integrand))throw Error('Функция содержит z. Укажите границы по z или уберите эту переменную.');
 let sol,extent;
 for(extent of [3.2,12,48,192]){
  sol=engine.solve({source,mode,params,extent});
  if(sol.parts?.length&&!sol.clipped)break;
 }
 if(!sol.parts?.length||sol.clipped)throw Error('Не удалось замкнуть область. Проверьте все знаки неравенств и границы.');
 if(sol.parts.length>28)throw Error('Слишком много частей. Уточните границы области.');
 const val=(solid?SolidSections:Quadrature).integrate(sol,{source:integrand,mode,params});
 if(!Number.isFinite(val.value))throw Error(val.warning||'Не удалось вычислить интеграл. Проверьте подынтегральную функцию.');
 const volume=integrand==='1',title=volume?(solid?'Объём тела':'Площадь области'):(solid?'Тройной интеграл':'Двойной интеграл');
 const steps=[{title:'Область интегрирования',body:'Берём пересечение условий '+region+'.'+(unknown.length?' Параметры для расчёта и рисунка: '+unknown.map(k=>k+' = '+params[k]).join(', ')+'.':'')}];
 const jac={polar:'r',radial:'r',cyl:'r',sph:'\\rho^2\\sin\\theta'}[mode];
 if(jac)steps.push({title:'Замена переменных',body:'Вместе с координатами меняем элемент '+(solid?'объёма':'площади')+'.',tex:mode==='sph'?'x=\\rho\\sin\\theta\\cos\\varphi,\\quad y=\\rho\\sin\\theta\\sin\\varphi,\\quad z=\\rho\\cos\\theta':'x=r\\cos\\varphi,\\quad y=r\\sin\\varphi'});
 const diff=[...letters].reverse().map(k=>'d'+symbol(k)).join('\\,');
 let fn=Quadrature.tex(integrand,mode);
 if(jac)fn=(volume?'':'\\left('+fn+'\\right)\\,')+jac;
 if(jac)steps.push({title:'Якобиан',tex:'d'+(solid?'V':'A')+'='+jac+'\\,'+diff});
 const interval=(b,i)=>b.loTex+'\\le '+symbol(letters[i])+'\\le '+b.hiTex;
 const int=b=>'\\int_{'+b.loTex+'}^{'+b.hiTex+'}';
 let terms=[];
 for(const p of sol.parts){
  for(const band of p.bands)for(const inner of solid?band.inner:[null]){
   const list=[p,band,...(inner?[inner]:[])];
   terms.push({bounds:list.map(interval).join(',\\quad '),formula:list.map(int).join('')+' '+fn+'\\,'+diff});
  }
 }
 steps.push({title:'Проекция и сечения',body:'Сначала находим диапазон '+letters[0]+'. При каждом фиксированном '+letters[0]+' границы пересекают сечение и дают пределы для '+letters[1]+(solid?'. В каждой точке проекции определяем границы для '+letters[2]:'')+'. '+(terms.length>1?'В местах смены границы разбиваем область на части.':'')});
 for(const [i,t] of terms.entries()){
  steps.push({title:terms.length>1?'Пределы для части '+(i+1):'Пределы интегрирования',tex:t.bounds});
  steps.push({title:terms.length>1?'Слагаемое '+(i+1):'Повторный интеграл',tex:t.formula});
 }
 for(const s of val.steps||[])if(s)steps.push({title:'Вычисление',...(solid?{body:s}:{tex:s})});
 if(!val.exactTex)steps.push({title:'Численное интегрирование',body:'Вычисляем внутренний интеграл на каждом сечении, затем суммируем их по внешним переменным.'+(Number.isFinite(val.error)?' Оценка ошибки квадратуры ≈ '+val.error.toExponential(2)+'.':'')});
 if(val.warning||sol.warning)steps.push({title:'Точность',body:val.warning||sol.warning});
 const exact=val.exactTex&&!sol.approximate;
 const ans=(volume?(solid?'V':'S'):'I')+(exact?'='+val.exactTex:'\\approx '+String(+val.value.toPrecision(9)).replace(/e([+-]?\d+)/,'\\cdot10^{$1}'));
 return {title,steps,answerTex:ans,expressions:[source],options:{density:integrand,slicing:true,mode},range:extent,tags:[solid?'triple':'double',mode],value:val.value}
}
function solve({text,region='',density='',mode='',explicit=false}){
 const raw=withoutNumber(text.trim());
 if(!explicit&&/поток|циркуляц|ротор|дивергенц|градиент|(?:div|grad|rot)\s|[Ff]\s*=\s*\(/i.test(raw)){
  const field=window.OpenFlux?.solve(raw)||window.FieldSolve?.solve(raw);
  if(field)return field;
  throw Error('Уточните компоненты поля, поверхность и ориентацию нормали. Для циркуляции укажите контур и направление обхода.');
 }
 if(!explicit&&!region){
  const symbolic=window.ExplainMath?.solve(raw);
  if(symbolic)return symbolic;
 }
 if(region&&!explicit&&density==='1'&&/плотност|\bρ\b|масс[уы]|момент инерц|поверхностн|криволинейн|[∬∭]/i.test(raw)&&!/(?:∬|∭)\s*(?:_?\{?[DVGД]\}?)?\s*1?\s*d\s*[xyz]/i.test(raw))throw Error('Проверьте тип интеграла. Для массы или интеграла по области введите подынтегральную функцию в поле «Функция».');
 if(region)return solveRegion({region,density:density||'1',mode});
 throw Error('Не удалось однозначно прочитать задачу. Проверьте выражение, задайте область и функцию отдельно или выберите подходящий пример.');
}
return {read,solve,solveRegion};
})();

