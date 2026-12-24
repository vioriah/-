// Printed contents, finer topic labels and page locations are distinct indices.
// Keep one canonical path per exercise, including solved subproblems.
window.BankDirectory=(()=>{
 'use strict';
 const I=ProblemIndex,C=Coursework;
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const course=t=>+(t.source==='D'&&+t.number>=2113&&+t.number<=2400);
 const ready=Problems.filter(t=>t.source!=='B').sort((a,b)=>a.source.localeCompare(b.source)||course(b)-course(a)||Number(a.number)-Number(b.number));
 const books={},parts=new Map(),paths=new Map(),byNumber=new Map();
 for(const t of ready){
  const key=t.source+parseInt(t.number);
  if(!byNumber.has(key))byNumber.set(key,[]);
  byNumber.get(key).push(t)
 }
 const missing=id=>id==='D2388';
 const path=t=>paths.get(t.source+parseInt(t.number));
 for(const [code,list] of Object.entries(BookContents)){
  const chapters=list.map(([no,title,sections])=>{
   const chapter={code,no,title,first:sections[0][2],last:sections.at(-1)[3],page:sections[0][4]};
   chapter.sections=sections.map(([num,name,first,last,page])=>{
    const part={source:code,chapter,no:num,title:name,page,first,last,key:code+'-'+no+'-'+num};
    parts.set(part.key,part);
    for(let i=first;i<=last;i++)paths.set(code+i,part);
    return part
   });
   return chapter
  });
  books[code]={chapters,paragraphs:chapters.flatMap(c=>c.sections),count:I.books[code].count-(code==='D'?1:0)}
 }
 const range=t=>'№ '+t.first+(t.first===t.last?'':'–'+t.last);
 const chevron='<svg aria-hidden="true" class="ico dir-arrow" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>';
 const count=n=>n+' '+(n%100>=11&&n%100<=14?'задач':n%10===1?'задача':[2,3,4].includes(n%10)?'задачи':'задач');
 const norm=s=>I.norm(s).replace(/[№·,.«»:()]/g,' ').replace(/\s+/g,' ').trim();
 const matches=(text,q)=>{const t=norm(text);return norm(q).split(' ').every(w=>t.includes(w))};
 const link=(attr,label)=>'<button type="button" '+attr+'>'+label+'</button>';
 const trail=items=>'<div class="dir-trail">'+items.join('<span aria-hidden="true">/</span>')+'</div>';
 function paragraph(p){
  return link('class="dir-para" data-part="'+p.key+'"','<span class="dir-no">§ '+p.no+'</span><span>'+esc(p.title)+'</span><small>'+range(p)+'</small><small>с. '+p.page+'</small>'+chevron)
 }
 function chapterRow(c,open,sections=c.sections){
  return '<details class="dir-chapter" data-chapter="'+c.no+'"'+(open?' open':'')+'><summary><span class="dir-no">Глава '+c.no+'</span><strong>'+esc(c.title)+'</strong><small>'+range(c)+'</small><small>с. '+c.page+'</small>'+chevron+'</summary><div>'+sections.map(paragraph).join('')+'</div></details>'
 }
 function numbers(code,first,last){
  const buttons=[];
  for(let n=first;n<=last;n++){
   const id=code+n;
   if(missing(id))continue;
   const known=byNumber.get(id),item=known?.[0]||I.reference(code,n);
   const title=I.label(item)+' · '+item.title;
   buttons.push(link('class="dir-number'+(known?' is-solved':'')+'" data-item="'+item.id+'" title="'+esc(title)+'" aria-label="'+esc(title+(known?' · с разбором':''))+'"',n))
  }
  return '<div class="dir-numbers">'+buttons.join('')+'</div>'
 }
 function exerciseGroup(scope){
  const {source:code,first,last}=scope;
  const p=path({source:code,number:first});
  const routes=[link('data-filter="'+code+'"','Все главы'),link('data-expand="'+p.chapter.no+'"','Глава '+p.chapter.no)];
  if(scope.key)routes.push('§ '+p.no);
  else routes.push(link('data-part="'+p.key+'"','§ '+p.no));
  const topics=I.books[code].sections.filter(([a,b])=>a<=last&&b>=first);
  const solved=ready.filter(t=>t.source===code&&parseInt(t.number)>=first&&parseInt(t.number)<=last);
  const html='<div class="dir-section"><h2>'+esc(scope.title)+'</h2><div class="dir-range">'+range(scope)+(scope.key?' · с. '+p.page:'')+
   (solved.length?'<span class="dir-key">С разбором · '+solved.length+'</span>':'')+'</div>'+
   (code==='D'&&first<=2388&&last>=2388?'<p>В этом издании после № 2387 идёт № 2389.</p>':'')+
   topics.map(([a,b,title])=>'<section class="dir-group">'+(topics.length===1?'':'<h3>'+esc(title)+'</h3>')+numbers(code,Math.max(first,a),Math.min(last,b))+'</section>').join('')+'</div>';
  return {summary:trail(routes),html}
 }
 function textbook(code,q,scope,expanded,row){
  const book=books[code];
  if(!q&&scope)return exerciseGroup(scope);
  if(!q)return {summary:book.chapters.length+' глав · '+book.paragraphs.length+' параграфа · '+count(book.count),
   html:book.chapters.map(c=>chapterRow(c,c.no===expanded)).join('')};
  const num=q.match(/^(\d{1,4})(?:[.,](\d+))?$/);
  if(num){
   const id=code+Number(num[1]),p=paths.get(id);
   if(!p)return {summary:'Поиск по номеру',html:''};
   const summary=trail([link('data-expand="'+p.chapter.no+'"','Глава '+p.chapter.no),link('data-part="'+p.key+'"','§ '+p.no+'. '+esc(p.title))]);
   if(missing(id))return {summary,html:'<p>В этом издании № 2388 пропущен. Открыть соседние номера</p>'+numbers(code,2387,2389)};
   const t=num[2]?byNumber.get(id)?.find(v=>v.id===id+'.'+num[2]):I.get(id);
   return {summary,html:t?row(t)+(num[2]?'':(byNumber.get(id)||[]).filter(v=>v.id!==id).map(row).join('')):''}
  }
  const query=norm(q);
  const found=[],headings=new Set();
  for(const c of book.chapters){
   const byTitle=matches(c.title,query)||query==='глава '+I.norm(c.no)||query===I.norm(c.no);
   const secs=c.sections.filter(p=>matches(p.title,query)||/^§\s*\d+$/.test(query)&&p.no===query.slice(1).trim());
   if(byTitle||secs.length){const visible=byTitle?c.sections:secs;visible.forEach(p=>headings.add(norm(p.title)));found.push(chapterRow(c,true,visible))}
  }
  const tasks=ready.filter(t=>t.source===code&&matches(t.title+' '+t.question,q));
  const cross=I.allSections.filter(t=>t.source===code&&matches(t.title,q)&&!headings.has(norm(t.title)));
  const extra=Object.entries(I.books[code].keywords||{}).filter(([n,kw])=>!missing(code+n)&&!byNumber.has(code+n)&&matches(kw,q)).map(([n])=>I.reference(code,+n));
  const hits=[...tasks,...cross,...extra];
  const html=found.join('')+(hits.length?'<h3 class="dir-subhead">По темам и условиям</h3>'+hits.map(row).join(''):'');
  return {summary:link('data-filter="'+code+'"','Все главы')+' · Результаты поиска',html}
 }
 function mine(q,section,variant,saved,row){
  const assigned=key=>saved.filter(t=>t.topic===key);
  const topic=C.topics.find(t=>t.key===section),block=topic?.block||C.blocks.find(b=>String(b.no)===section);
  const groupRows=b=>[...b.tasks,...saved.filter(t=>t.topic?.startsWith(b.no+'-'))];
  const topicRows=t=>[...t.tasks,...assigned(t.key)];
  const tab=(key,title,n)=>link('data-shelf="'+key+'" aria-pressed="'+(section===key)+'"',title+' <span>'+n+'</span>');
  const subnav='<div class="dir-tabs">'+tab('all','Контрольные',C.blocks.reduce((s,b)=>s+groupRows(b).length,0))+tab('saved','Сохранённые',saved.length)+'</div>';
  if(q){
   const request=q.match(/^(?:кр\s*№?\s*([1-3])(?:\s*·?\s*№?\s*|$))?(?:([1-4])\s*[.,]\s*([12]))?$/);
   const rows=[...C.blocks.flatMap(b=>b.tasks),...saved].filter(t=>{
    const m=C.meta.get(t.id);
    if(!m){
     const tag=C.topics.find(k=>k.key===t.topic);
     return matches(t.text+(tag?' КР '+tag.block.no+' '+tag.title:''),q)
    }
    if(request)return (!request[1]||+request[1]===m.block.no)&&(!request[2]||request[2]+'.'+request[3]===m.number);
    return matches([C.label(t),C.searchText(t),t.title,t.question].join(' '),q)
   });
   const resources=C.topics.filter(t=>t.resource&&matches(t.title,q)).map(t=>link('class="dir-resource" data-shelf="'+t.key+'"',t.title+chevron)).join('');
   return {summary:link('data-shelf="all"','Мои задачи')+' · Результаты поиска',html:resources+rows.map(row).join('')}
  }
  if(!block){
   if(section==='saved')return {summary:subnav,html:'<p class="dir-help">Ваши условия и параметры хранятся в этом браузере. Можно назначить им тему контрольной.</p>'+
    (saved.length?saved.map(row).join(''):'<div class="bk-empty">Сохранённых задач пока нет.'+link('data-new class="bk-secondary"','Ввести условие')+'</div>')};
   const columns=C.blocks.map(b=>'<section class="dir-exam" data-exam="'+b.no+'">'+
    link('class="dir-exam-title" data-shelf="'+b.no+'"','<span><b>КР '+b.no+'</b>'+count(groupRows(b).length)+'</span><strong>'+b.title+'</strong>')+
    b.topics.map(t=>link('class="dir-topic" data-shelf="'+t.key+'"','<span>'+t.title+'</span><small>'+(topicRows(t).length||(t.key==='1-1'?'4':'А–Я'))+'</small>'+chevron)).join('')+'</section>').join('');
   return {summary:subnav,html:'<div class="dir-exams">'+columns+'</div><div class="dir-total"><span>Задача может встречаться в нескольких темах.</span><strong>Всего · '+count(C.blocks.reduce((s,b)=>s+groupRows(b).length,0))+'</strong></div>'}
  }
  const nav=[link('data-shelf="all"','Контрольные')];
  nav.push(topic?link('data-shelf="'+block.no+'"','КР '+block.no):'КР '+block.no);
  if(topic)nav.push('Тема '+topic.key.split('-')[1]);
  const rows=topic?topicRows(topic):groupRows(block);
  const options=[0,1,2].filter(n=>!n||rows.some(t=>C.meta.get(t.id)?.variant===n));
  const tabs=options.length>1?'<div class="dir-tabs dir-variants">'+options.map(v=>link('data-variant="'+v+'" aria-pressed="'+(v===variant)+'"',v?'Вариант '+v:'Все')).join('')+'</div>':'';
  const resource=topic?.resource&&window.TaskSolutions?TaskSolutions.resource(topic.resource[1].endsWith('practice')?'practice':'terms'):'';
  return {summary:trail(nav),html:'<section class="dir-section"><h2>'+esc(topic?.title||block.title)+'</h2>'+resource+tabs+rows.filter(t=>!variant||C.meta.get(t.id)?.variant===variant).map(row).join('')+'</section>'}
 }
 return {books,parts,ready,path,textbook,mine,matches,missing,byNumber}
})();
