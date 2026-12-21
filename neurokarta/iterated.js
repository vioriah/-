// Convert nested, increasing Cartesian limits to the editor's region syntax.
// Read differentials from the inside out. Never infer a missing variable.
window.Iterated=(()=>{
'use strict';
const stop=()=>{throw new Error('unsupported')};
const digits=(s,chars)=>[...s].map(c=>chars.indexOf(c)).join('');
function clean(text){
 if(typeof text!=='string'||text.length>800)stop();
 let s=text.trim().replace(/\$/g,'').replace(/\s+/g,' ')
  .replace(/^(?:№\s*)?\d{1,5}[.)]\s+/,'')
  .replace(/^(?:вычисли(?:ть|те)?|най(?:ти|ди(?:те)?)|реши(?:ть|те)?)\s*[:.]?\s*/i,'')
  .replace(/^(?:(?:двойной|тройной|повторный|определ[её]нный)\s+)?интеграл\s*[:.]?\s*/i,'')
  .replace(/^[iI]\s*=\s*/,'').replace(/[.=]$/,'')
  .replace(/\\(?:left|right|limits|quad|qquad)(?=[^a-zA-Z]|$)|\\[,;! ]/g,' ')
  .replace(/\\int(?=[^a-zA-Z]|$)|\bint(?=[ _^])/g,'∫').replace(/\\mathrm\{d\}/g,'d')
  .replace(/\\(?:cdot|times)/g,'*').replace(/[∙·⋅×]/g,'*')
  .replace(/\\(sin|cos|tan|ln|exp|sqrt|pi)\b/g,'$1')
  .replace(/[‐‑‒–—−]/g,'-').replace(/х/g,'x').replace(/у/g,'y')
  .replace(/[₀-₉]+/gu,m=>'_'+digits(m,'₀₁₂₃₄₅₆₇₈₉'))
  .replace(/([⁻]?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/gu,(_,sg,d)=>'^'+(sg?'-':'')+digits(d,'⁰¹²³⁴⁵⁶⁷⁸⁹'))
  .replace(/[ˣʸᶻ]/gu,c=>'^'+({'ˣ':'x','ʸ':'y','ᶻ':'z'})[c])
  .replace(/(\d),(?=\d)/g,'$1.').replace(/√/g,'sqrt')
  .replace(/∫\s*от\s+(\S+)\s+до\s+(\S+)/gi,'∫_{$1}^{$2}')
  .replace(/∫\s*\[([^;\]]+);([^\]]+)\]/g,'∫_{$1}^{$2}');
 for(let i=0;i<5&&/\\[dt]?frac/.test(s);i++)s=s.replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g,'(($1)/($2))');
 return s.trim()
}
function groupLength(s){
 const end={'(':')','{':'}','[':']'}[s[0]];if(!end)return 0;
 let depth=0;
 for(let i=0;i<s.length;i++){
  if(s[i]===s[0])depth++;
  if(s[i]===end&&--depth===0)return i+1
 }
 stop()
}
function strip(s){
 s=s.trim();
 while(s&&groupLength(s)===s.length)s=s.slice(1,-1).trim();
 return s.replace(/[{\[]/g,'(').replace(/[}\]]/g,')').replace(/\s+/g,'').replaceAll('π','(pi)')
}
function readLimit(s){
 s=s.trim();
 const k=groupLength(s);
 if(k)return [strip(s.slice(0,k)),s.slice(k).trim()];
 // Ungrouped limits consume a single signed term. Put sums in braces.
 const m=s.match(/^[+-]?(?:(?:\d+(?:\.\d*)?|\.\d+)(?:\*?(?:π|pi))?|pi|[πxyzabeR])(?:\^[+-]?\d+)?(?:\/\d+)?/);
 if(!m)stop();
 const len=m[0].length;
 return [strip(m[0]),s.slice(len).trim()]
}
function readPair(s){
 const mark=s[0],other=mark==='_'?'^':'_';
 if(mark!=='_'&&mark!=='^')stop();
 s=s.slice(1).trim();
 let first;
 if(groupLength(s))[first,s]=readLimit(s);
 else{
  let k=s.indexOf(other);if(k<0)stop();
  first=strip(s.slice(0,k));s=s.slice(k)
 }
 if(!s.startsWith(other))stop();
 let [second,tail]=readLimit(s.slice(1));
 return [mark==='_'?[first,second]:[second,first],tail]
}
function validate(s,used){
 if(!s||s.length>140)stop();
 const t=Quadrature.parse(s);
 (function walk(q){
  if(!q)return;
  if(q.kind==='var'&&!['pi','e','a','b','R',...used].includes(q.v))stop();
  if(q.args)q.args.forEach(walk);else{walk(q.a);walk(q.b)}
 })(t);
 return LabMath.compile('('+s+')=0').distance
}
function convert(input){
 let s=clean(input);
 const count=s.split('∫').length-1;
 if(![2,3].includes(count))return null;
 const pairs=[],prefix=[];
 while(s.startsWith('∫')){
  let pair;[pair,s]=readPair(s.slice(1).trim());pairs.push(pair);
  const variable=s.match(/^d\s*([xyz])\s*(?=∫)/);
  if(variable){prefix.push(variable[1]);s=s.slice(variable[0].length)}
 }
 if(pairs.length!==count||prefix.length&&prefix.length!==count-1)stop();
 const suffix=s.match(/(?:\s*\*?\s*d\s*[xyz]\s*)+$/)?.[0];
 if(!suffix)stop();
 const variables=prefix.concat([...suffix].filter(v=>'xyz'.includes(v)).reverse());
 const mode=variables.join('');
 if(variables.slice().sort().join('')!==(count===2?'xy':'xyz'))stop();
 const density=strip(s.slice(0,-suffix.length))||'1';
 validate(density,variables);
 const clauses=[],samples=[{...LabMath.parameters}];
 for(let i=0;i<count;i++){
  const [a,b]=pairs[i],used=variables.slice(0,i),v=variables[i];
  const lo=validate(a,used),hi=validate(b,used);
  const next=[];
  for(const p of samples){
   const l=lo(p),h=hi(p);
   if(!Number.isFinite(l+h)||h<l-1e-10)stop();
   if(i<count-1)for(let j=0;j<=12;j++)next.push({...p,[v]:l+(h-l)*j/12})
  }
  samples.splice(0,samples.length,...next);
  clauses.push(a+'<='+v+'<='+b)
 }
 const region=clauses.join('; ');
 if(LabMath.compile(region).type!=='region')stop();
 return {region,density,mode}
}
return {read(text){try{return convert(text)}catch{return null}}}
})();
