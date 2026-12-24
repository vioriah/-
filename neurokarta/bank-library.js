// Problem numbers refer to the two editions indexed in book-d.js and book-m.js.
window.ProblemIndex=(()=>{
'use strict';
const books={D:window.TextbookD,M:window.TextbookM};
const names={D:'Демидович',M:'Минорский',B:'Контрольная'};
const norm=s=>String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[−–—]/g,'-').replace(/²/g,'^2').replace(/³/g,'^3').replace(/\s+/g,' ').trim();
const key=s=>norm(s).replace(/\s+/g,'').replace(/[·*]/g,'').replace(/≤/g,'<=').replace(/≥/g,'>=');
const themes=[
 ['двойн|∬|dx\\s*dy|dy\\s*dx|повторн|планиметр','double'],
 ['тройн|∭|объ[её]м|тел[ао](?: |$)','triple'],
 ['смен[а-я]* поряд|мен[яи][а-я]* поряд|поряд[оа]к интегр|порядк[аи] интегр|изменени[ея] пределов|перестановк[аи] интеграл','iter'],
 ['криволиней|линейн.+интегр|циркуляц|вдоль|работ[ау] пол','I2'],
 ['поверхностн|поверхност[ьи]|оболочк','S'],
 ['поток|гаусс|остроградск|поверхностн[а-я]* интеграл второго рода','phi'],
 ['дивергенц|\\bdiv\\b','div'],['rot\\b|ротор','rot'],['градие|grad\\b','grad'],
 ['стокс','stokes'],['грина','green'],['цилиндр','cl'],['коническ|конус','cone'],
 ['сфер|шар','ball'],['полусфер|полушар|половин[а-я]* сфер','hemi'],['эллипс','ellipse'],['гипербол(?!ическ)','hyperbola'],['треуголь','triangle'],['сектор','sector'],['якобиан|замен[ауы] переменн','jac'],['лапласиан','lap'],['полн[а-я]* дифференц|независим.*пут|потенциал','pot'],['длине дуги|первого рода по длине','I1'],['гаусс|остроградск','gauss'],['парабол','para'],['пирамид|тетраэдр','tetra'],
 ['круг|окружност','circle'],['полярн','polar'],['масс[ауые]|плотност','bodymass'],
 ['площад','area'],['касательн','tangent'],['(?<![а-я])предел(?![а-я ]{0,3}(?:интегр|кратн|двойн|тройн))|\\blim','lim'],
 ['производн|дифференцир|\\bd/dx','der'],['дифференциал','diff'],['частн[а-я]* производн','partial'],
 ['неопредел[её]нн|первообразн','anti'],['(^|[^а-я])определ[её]нн|∫|интегр','one'],
 ['(?<![а-я])ряд(?:[ауыо ]|$)','series'],['уравнен','equation'],['матриц|определител','matrix'],
 ['непрерывн','continuous'],['экстремум|максимум|минимум','extrema'],['функци','function']
].map(([p,k])=>[new RegExp(p,'iu'),k]);
function tags(s){
 s=norm(s).replace(/(?<![а-я])[ху]+(?![а-я])/g,m=>m.replace(/х/g,'x').replace(/у/g,'y'));
 const found=new Set(themes.filter(([re])=>re.test(s)).map(([,k])=>k));
 const a=key(s);
 if(a.includes('x^2+y^2+z^2'))found.add('ball');
 else if(a.includes('x^2+y^2'))found.add('circle');
 if(/[<>]/.test(a)&&a.includes('x')&&a.includes('y'))found.add(a.includes('z')?'triple':'double');
 if(a.includes('x^2+y^2')&&a.includes('y<=x')&&!a.includes('z'))found.add('sector');
 if(/[xyz]=[+-]?(?:\d+\*?)?[xy]\^2(?![+-][xy]\^2)/.test(a))found.add('para');
 if(/xy=|y=(?:\d+|[a-z])\/x/.test(a))found.add('hyperbola');
 if(/x\^2[^=]*=/.test(a)&&!/[<>]/.test(a))found.add('equation');
 return [...found]
}
function section(code,n){return books[code]?.sections.find(([a,b])=>a<=n&&n<=b)}
function page(code,n){
 const pages=books[code]?.pages||[];
 return pages.filter(([start])=>start<=n).at(-1)?.[1]||1;
}
function reference(code,n){
 const sectionName=section(code,n)?.[2];
 if(!sectionName)return null;
 return {id:code+n,source:code,number:String(n),title:books[code].keywords?.[n]||sectionName,ref:true,page:page(code,n),tags:tags(sectionName+' '+(books[code].keywords?.[n]||''))}
}
function label(t){return t.source==='B'&&window.Coursework?Coursework.label(t):names[t.source]+' № '+t.number}
// A leading coefficient, decimal or bound is not an exercise number.
function citation(value){
 const s=norm(value).replace(/[№#]/g,'№').replace(/\bn[oо°]\.?\s*(?=\d)/g,'№ ').replace(/№\s*(\d)\s+(\d)\s+(\d)\s+(\d)(?!\d)/g,'№ $1$2$3$4');
 const author=s.match(/демидов[а-я]*|минорск[а-я]*|^\s*[дмmd](?=\s*№?\s*\d)/i);
 const code=author?(/^[дd]/i.test(author[0])?'D':'M'):'';
 const tail=author?s.replace(author[0],'').trim().replace(/^[.,:—-]\s*/,''):s;
 const m=tail.match(/^(?:(?:задач[ау]|упр(?:ажнение)?\.?|номер)\s*)?(?:№\s*)?(\d{1,4})(?:\.(\d{1,2}))?(?=$|[\s.)*,:;])/i);
 if(!m)return {code};
 const rest=tail.slice(m[0].length).replace(/^[.)*,:;\s]+/,'');
 if(!author&&/^\d/.test(tail)&&m[2]&&!knownMap.has('D'+m[1]+'.'+m[2])&&!knownMap.has('M'+m[1]+'.'+m[2]))return {code};
 if(!author&&!/^[а-я№]/.test(tail)&&rest&&
   (m[1].length<3||m[2]||/^[+\-*/=<>≤≥^]/.test(rest)||!/^[.)*:]/.test(tail.slice(m[0].length))))return {code};
 const n=+(m[1]+(m[2]?'.'+m[2]:''));
 return {code,n,rest};
}
const source=s=>citation(s).code;
const number=s=>citation(s).n||null;
const known=Problems.filter(p=>p.source!=='B');
const knownMap=new Map(Problems.map(t=>[t.id,t]));
function get(id){return knownMap.get(id)||reference(id?.[0],parseInt(id?.slice(1)))}
function refs(s){
 const {n,code}=citation(s);
 if(!n)return [];
 const candidates=code?[code]:['D','M'];
 const explicit=candidates.map(b=>knownMap.get(b+n)).filter(Boolean);
 if(!Number.isInteger(n)&&explicit.length)return explicit;
 return candidates.map(b=>knownMap.get(b+n)||reference(b,Math.floor(n))).filter(Boolean)
}
// Normalise typography only. Changing signs, exponents, orientation or a
// bound must never select a ready-made solution for another problem.
const statement=s=>key(norm(s)
 .replace(/(?<![а-я])[ху]+(?![а-я])/g,m=>m.replace(/х/g,'x').replace(/у/g,'y'))
 .replace(/(?:найдите|найти|вычислить|вычислите|определите|определить)(?=\s)/g,'найти')
 .replace(/√\s*\(/g,'sqrt(').replace(/[×⋅]/g,'*').replace(/(\d)\s*[·*]\s*(?=\d)/g,'$1×')
 .replace(/[.,;?!:]+$/,''));
// Alternative mathematical notation when an exercise is read from the page.
// The full expression must agree. Never resolve a changed coefficient by number.
const aliases=[
 ['D2179','Найти площадь, ограниченную эллипсом (y-x)^2+x^2=1'],
 ['D2180','Найти площадь, ограниченную параболами y^2=10x+25 и y^2=-6x+9'],
 ['D2181','Переходя к полярным координатам, найти площадь, ограниченную линиями x^2+y^2=2x, x^2+y^2=4x, y=x, y=0'],
 ['D2182','Найти площадь, ограниченную прямой r cos φ = 1 и окружностью r = 2. (Имеется в виду площадь, не содержащая полюса.)'],
 ['D2183','Найти площадь, ограниченную кривыми r=a(1+cos φ) и r=a cos φ (a>0)']
];
const stems=new Map(Problems.map(p=>[statement(p.question),p]));
for(const t of Problems){
 const q=window.TaskSolutions?.records[t.id]?.question;
 if(q)stems.set(statement(q),t)
}
for(const [id,text] of aliases)stems.set(statement(text),knownMap.get(id));
function verified(s){
 const {n,code,rest}=citation(s);
 if(n&&!rest){
  if(!Number.isInteger(n)&&!knownMap.has(code+n)&&code)return null;
  const items=refs(s);
  return items.length===1?items[0]:null;
 }
 const p=stems.get(statement(rest||s));
 return p&&(!code||p.source===code)&&(!n||+p.number===n)?p:null
}
// Legacy catalogue lookup accepts an explicit reference followed by a hint.
// The photo editor uses match() below so a hint cannot replace an equation.
function exact(s){
 const p=verified(s);
 if(p)return p;
 return source(s)?refs(s)[0]||null:null
}
const ignore=/^(?:най|в[ыи]числ|определит|определят|реши|между|через|задач|услов|помощ|показ|доказ|докаж|проверь|котор|данн|сво[ей]|одной|части|демид|минор|ответ|постро|задан|выпол|рисун|значен|считат|уравнен|требуе|укажи|функц|интегр|поряд|перв|втор|пример)/;
const tokens=s=>new Set(norm(s).match(/[а-яa-z]{4,}/g)?.filter(w=>!ignore.test(w)).map(w=>w.slice(0,6))||[]);
const allSections=Object.entries(books).flatMap(([source,b])=>(b?.sections||[]).map(([first,last,title])=>({source,id:source+first,number:String(first),first,last,title,tags:tags(title),ref:true})));
const core=new Set(['one','anti','der','double','triple','iter','phi','I2','I1','grad','rot','div','green','stokes','gauss','bodymass','area','lim','extrema','series','continuous','tangent','lap','pot']);
const shapes=new Set(['ellipse','circle','hemi','para','tetra','hyperbola','cone','ball','triangle','sector','cl']);
function features(title,extra=[]){
 const topics=new Set([...tags(title),...extra]);
 if(['double','triple','I1','I2','S','phi','anti','iter','bodymass','area','stokes','green'].some(k=>topics.has(k)))topics.delete('one');
 if(topics.has('double')||topics.has('triple')||topics.has('iter'))topics.delete('lim');
 if(topics.has('circF')||topics.has('work'))topics.add('I2');
 if(topics.has('IS2')||topics.has('sphereflow'))topics.add('phi');
 if(topics.has('IS1')||topics.has('sArea'))topics.add('S');
 if(topics.has('volume'))topics.add('triple');
 if(topics.has('rot2'))topics.add('rot');
 if(topics.has('S')&&topics.has('area'))topics.add('sArea');
 if(topics.has('area')&&!topics.has('S')&&!topics.has('triple')&&!topics.has('I2'))topics.add('planeArea');
 return {topics,words:tokens(title),key:key(title)}
}
let corpus;
function documents(){
 if(corpus)return corpus;
 const detailed=Object.entries(books).flatMap(([code,b])=>Object.keys(b.keywords||{}).filter(n=>!knownMap.has(code+n)).map(n=>reference(code,+n)).filter(Boolean));
 return corpus=[...known,...allSections,...detailed].map(t=>{
  const context=t.ref&&!t.first?section(t.source,+t.number)?.[2]:'';
  const content=[t.title,t.question,context].filter(Boolean).join(' ');
  return {t,...features(content,t.tags),context}
 })
}
function related(text,solution={},exclude=''){
 const title=solution?.title||'';
 if(/^(Квадратное|Линейное) уравнение$/.test(title))return [];
 const {rest}=citation(text);
 let titleHint=title;
 if(!title&&/∫|интеграл/i.test(text)&&
    !/[∭∬]|∫\s*∫|двойн|тройн|поверхн|криволинейн|циркуляц|поток|поряд|несобствен|рядов|(?<![а-я])предел|площад/i.test(text)){
  const definite=/∫\s*[_0-9]|от\s*\d.*до\s*\d|(?<![а-я])определ[её]нн/i.test(text);
  titleHint=definite?'Определённый интеграл':'Неопределённый интеграл';
 }
 const simple=/^(Определённый интеграл|Неопределённый интеграл|Производная функции)$/.test(titleHint);
 const input=[rest??text,title,...(simple?[]:(solution?.expressions||[]))].filter(Boolean).join(' ');
 const {topics:parts,words}=features(input,solution?.tags);
 const vector=key(input).match(/\([xyz0-9+^/-]+,[xyz0-9+^/-]+,[xyz0-9+^/-]+\)/)?.[0];
 const field=['phi','rot','grad','div','I2','stokes','green'].some(k=>parts.has(k));
 const intent=[...parts].some(k=>core.has(k));
 const score=({t,topics:set,words:other,key:body,context})=>{
  if(simple){
   if(!t.first)return 0;
   if(titleHint==='Определённый интеграл')return /ньютон|вычисление определ[её]нных интегралов$/i.test(t.title)?15:/(?:^|\s)определ[её]нн.*интеграл/i.test(t.title)&&!/(?:площадь|физические|рядов)/i.test(t.title)?6:0;
   if(titleHint==='Неопределённый интеграл')return /табличные неопредел|непосредственное интегрир|первообразн/i.test(t.title)?15:/неопредел[её]нн.*интеграл|интегрирование по частям/i.test(t.title)?6:0;
   return /дифференцирован|производн/i.test(t.title)&&!/частн|направлен|дифференциальн|нескольк|векторн/i.test(t.title)?(/элементарн|алгебраич|правила/i.test(t.title)?14:6):0;
  }
  let value=0,primary=false,geometry=0,shared=0;
  for(const k of parts)if(set.has(k)){
   if(core.has(k)){primary=true;value+=k==='one'?4:8}
   else if(shapes.has(k)){geometry++;value+=k==='hemi'?10:7}
   else if(['sArea','planeArea','polar','jac','S','matrix','diff'].includes(k)){value+=5;primary=true}
  }
  for(const w of words)if(other.has(w)){value+=2;shared++}
  if(!primary&&(intent||(!geometry&&!shared)))return 0;
  if(field&&!['phi','rot','grad','div','I2','stokes','green','gauss'].some(k=>parts.has(k)&&set.has(k)))return 0;
  if(parts.has('planeArea')&&(set.has('sArea')||set.has('triple')||set.has('S')))return 0;
  if(parts.has('sArea')&&!set.has('S')&&!set.has('sArea'))return 0;
  if(parts.has('phi')&&!set.has('phi')&&!set.has('gauss'))return 0;
  if(parts.has('partial')&&!set.has('partial'))return 0;
  if(parts.has('lim')&&!set.has('lim'))return 0;
  if(parts.has('area')&&set.has('bodymass')&&!parts.has('bodymass'))return 0;
  if(parts.has('rot')&&/ротор/i.test(t.title))value+=8;
  if(parts.has('grad')&&/градиент/i.test(t.title))value+=8;
  if(parts.has('div')&&/дивергенц/i.test(t.title))value+=8;
  if(parts.has('ball')&&parts.has('phi')&&!set.has('ball'))value-=8;
  if(parts.has('circle')&&parts.has('area')&&!set.has('circle'))value-=5;
  if(parts.has('iter')&&!set.has('iter'))value-=6;
  if(parts.has('bodymass')&&!set.has('bodymass'))value-=7;
  if(parts.has('triple')&&!set.has('triple'))value-=5;
  if(parts.has('area')&&!set.has('area'))value-=5;
  if(parts.has('phi')&&/поток/i.test(t.title))value+=3;
  if(vector&&body.includes(vector))value+=10;
  if(!t.ref)value+=2;
  // A per-number keyword makes a stronger recommendation only when it
  // carries information beyond the shared section heading.
  if(context&&!geometry&&![...tokens(t.title)].some(w=>words.has(w)))return 0;
  return value
 };
 const ranked=documents().filter(d=>d.t.id!==exclude).map(d=>({t:d.t,score:score(d)})).filter(a=>a.score>=5).sort((a,b)=>b.score-a.score);
 const results=[];
 for(const code of ['D','M']){
  const picked=[];
  for(const item of ranked){
   const {t}=item;
   if(t.source!==code||picked.some(v=>v.t.id===t.id||v.t.title===t.title))continue;
   if(picked.length>=2&&item.score<picked[0].score*.45)break;
   picked.push(item);
   if(picked.length===3)break;
  }
  results.push(...picked)
 }
 return results.sort((a,b)=>b.score-a.score).map(a=>a.t)
}
function match(text,data,exclude=''){
 const exact=verified(text);
 const ref=refs(text);
 const similar=related(exact?.question||text,data||exact,exclude||exact?.id);
 if(!exact)for(const p of ref.slice().reverse())if(p.id!==exclude&&!similar.some(q=>q.id===p.id))similar.unshift(p);
 const reason=exact?(exact.ref?'Номер найден в указателе.':'Найден готовый разбор.')
  :ref.length?'Проверьте совпадение по номеру. Для расчёта используется введённое условие.'
  :similar.length?'По теме и форме условия нашлись похожие задачи.':'В указателях обоих сборников совпадений нет.';
 return {exact,similar,reason}
}
function search(term){
 const r=refs(term),n=norm(term);
 if(n.length<3||number(n))return r;
 const groups=allSections.filter(t=>n.split(' ').every(w=>norm(names[t.source]+' '+t.title).includes(w)));
 const numbers=Object.entries(books.D.keywords||{}).filter(([,kw])=>norm(kw).includes(n)).slice(0,2).map(([n])=>reference('D',Number(n))).filter(Boolean);
 const first=['D','M'].map(c=>groups.find(t=>t.source===c)).filter(Boolean);
 return [...new Set([...first,...numbers,...groups])].slice(0,4)
}
return {books,names,norm,key,tags,section,page,reference,label,source,number,get,refs,exact,match,related,search,allSections};
})();
