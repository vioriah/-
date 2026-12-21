// Problem numbers refer to the two editions indexed in book-d.js and book-m.js.
window.ProblemIndex=(()=>{
'use strict';
const books={D:window.TextbookD,M:window.TextbookM};
const names={D:'Демидович',M:'Минорский',B:'С доски'};
const norm=s=>String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[−–—]/g,'-').replace(/²/g,'^2').replace(/³/g,'^3').replace(/\s+/g,' ').trim();
const key=s=>norm(s).replace(/\s+/g,'').replace(/[·*]/g,'').replace(/≤/g,'<=').replace(/≥/g,'>=');
const themes=[
 ['двойн|∬|dx\\s*dy|dy\\s*dx|повторн|планиметр','double'],
 ['тройн|∭|объ[её]м|тел[ао](?: |$)','triple'],
 ['поряд[оа]|порядк|изменени[ея] пределов','iter'],
 ['криволиней|линейн.+интегр|циркуляц|вдоль|работ[ау] пол','I2'],
 ['поверхностн|поверхност[ьи]|оболочк','S'],
 ['поток|гаусс|остроградск|нормал[ьи]','phi'],
 ['дивергенц|\\bdiv\\b','div'],['rot\\b|ротор','rot'],['градие|grad\\b','grad'],
 ['стокс','stokes'],['грина','green'],['цилиндр','cl'],['коническ|конус','cone'],
 ['сфер|шар|полушар','ball'],['парабол','para'],['пирамид|тетраэдр','tetra'],
 ['круг|окружност','circle'],['полярн','polar'],['масс[ауые]|плотност','bodymass'],
 ['площад','area'],['касательн','tangent'],['преде[л]|\\blim','lim'],
 ['производн|дифференцир|\\bd/dx','der'],['дифференциал','diff'],
 ['неопредел[её]нн|первообразн','anti'],['(^|[^а-я])определ[её]нн|∫|интегр','one'],
 ['ряд[ауыо ]','series'],['уравнен','equation'],['матриц|определител','matrix'],
 ['непрерывн','continuous'],['экстремум|максимум|минимум','extrema'],['функци','function']
].map(([p,k])=>[new RegExp(p,'iu'),k]);
function tags(s){
 const found=new Set(themes.filter(([re])=>re.test(s)).map(([,k])=>k));
 const a=key(s);
 if(a.includes('x^2+y^2+z^2'))found.add('ball');
 else if(a.includes('x^2+y^2'))found.add('circle');
 if(/[<>]/.test(a)&&a.includes('x')&&a.includes('y'))found.add(a.includes('z')?'triple':'double');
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
function label(t){return names[t.source]+(t.source==='B'?' · ':' № ')+t.number}
function source(s){return /демид|\bD(?=\s*№?\s*\d)/i.test(s)?'D':/минор|\bM(?=\s*№?\s*\d)/i.test(s)?'M':''}
function number(s){
 const m=norm(s).match(/(?:демид[а-я]*|минор[а-я]*|^d|^m|№|номер|задача|^)\s*№?\s*(\d{1,4})(?:\.(\d{1,2}))?(?=$|[\s.)*,:])/i);
 return m?+(m[1]+(m[2]?'.'+m[2]:'')):null
}
const known=Problems.filter(p=>p.source!=='B');
const knownMap=new Map(Problems.map(t=>[t.id,t]));
function get(id){return knownMap.get(id)||reference(id?.[0],parseInt(id?.slice(1)))}
function refs(s){
 const n=number(s),book=source(s);
 if(!n)return [];
 return (book?[book]:['D','M']).map(b=>knownMap.get(b+n)||reference(b,Math.floor(n))).filter(Boolean)
}
function exact(s){
 const t=norm(s);
 const byText=Problems.find(p=>key(p.question)===key(t)||key(p.title)===key(t));
 if(byText)return byText;
 const opt=refs(s);
 if(!opt.length||(!/^(?:[dm]\s*|(?:демид|минор)[а-я]*\s*)?(?:№|номер|задача)?\s*\d+(?:\.\d+)?\s*[.)]?\s*$/i.test(t)&&!source(s)))return null;
 return opt.length===1?opt[0]:null
}
const tokens=s=>new Set(norm(s).match(/[а-яa-z]{4,}/g)?.map(w=>w.slice(0,6))||[]);
const allSections=Object.entries(books).flatMap(([source,b])=>(b?.sections||[]).map(([first,last,title])=>({source,id:source+first,number:String(first),first,last,title,tags:tags(title),ref:true})));
function related(text,solution={},exclude=''){
 const simple=solution?.tags?.some(k=>['one','anti','der'].includes(k))&&!solution?.tags?.some(k=>['double','triple','grad','rot','div'].includes(k));
 const input=[text,solution?.title,...(simple?[]:(solution?.expressions||[]))].filter(Boolean).join(' ');
 const single=solution?.title==='Определённый интеграл',anti=solution?.title==='Неопределённый интеграл';
 const derivative=solution?.title==='Производная функции';
 if(/^(Квадратное|Линейное) уравнение$/.test(solution?.title))return [];
 const parts=new Set([...tags(input),...(solution?.tags||[])]),words=tokens(input);
 const score=t=>{
  if(single)return /(?:^|\s)определ[её]нн.*интеграл|ньютон.*лейбниц/i.test(t.title)?(/вычислен|ньютон/i.test(t.title)?12:6):0;
  if(anti)return /неопредел[её]нн.*интеграл|непосредственное интегрир/i.test(t.title)?(/таблич|непосред/i.test(t.title)?12:6):0;
  if(derivative)return /дифференцирован|производн/i.test(t.title)&&!/частн|направлен|дифференциальн/i.test(t.title)?(/элементарн|алгебраич|правила/i.test(t.title)?14:6):0;
  const set=new Set([...(t.tags||[]),...tags(t.title+' '+(t.question||''))]);
  let value=0;
  if(parts.has('phi')&&/поток/i.test(t.title))value+=6;
  if(parts.has('double')&&/двойн/i.test(t.title))value+=5;
  if(parts.has('triple')&&/тройн/i.test(t.title))value+=5;
  for(const k of parts)if(set.has(k))value+=['one','function','equation','S'].includes(k)?1:['double','triple','phi','iter','rot','grad','div','I2','anti','der'].includes(k)?6:3;
  for(const w of tokens(t.title+' '+(t.question||'')))if(words.has(w))value+=2;
  return value
 };
 const rank=pool=>pool.filter(t=>t.id!==exclude).map(t=>({t,score:score(t)})).filter(a=>a.score>=3).sort((a,b)=>b.score-a.score);
 const results=[];
 const detail=Object.entries(books.D.keywords||{}).filter(([n,kw])=>!knownMap.has('D'+n)&&[...tokens(kw)].some(w=>words.has(w))).map(([n])=>reference('D',Number(n))).filter(Boolean);
 for(const code of ['D','M']){
  const direct=rank(known.filter(t=>t.source===code)).slice(0,2);
  const byTopic=rank(allSections.filter(t=>t.source===code)).slice(0,2);
  const byKeyword=code==='D'&&!simple?rank(detail).slice(0,1):[];
  const order=[...direct,...byKeyword,...byTopic].sort((a,b)=>b.score-a.score);
  for(const item of order.slice(0,3))if(!results.some(v=>v.t.id===item.t.id))results.push(item)
 }
 return results.sort((a,b)=>b.score-a.score).map(a=>a.t)
}
function search(term){
 const r=refs(term),n=norm(term);
 if(n.length<3||number(n))return r;
 const groups=allSections.filter(t=>n.split(' ').every(w=>norm(names[t.source]+' '+t.title).includes(w))).slice(0,3);
 const numbers=Object.entries(books.D.keywords||{}).filter(([,kw])=>norm(kw).includes(n)).slice(0,2).map(([n])=>reference('D',Number(n))).filter(Boolean);
 return [...numbers,...groups].slice(0,4)
}
return {books,names,norm,key,tags,section,page,reference,label,source,number,get,refs,exact,related,search,allSections};
})();

