'use strict';

const authorKinds={
  topics:['Понятия','Добавить понятие','Редактировать понятие'],
  links:['Связи','Добавить связь','Редактировать связь'],
  tasks:['Задачи','Добавить задачу','Редактировать задачу'],
  tests:['Контрольные и билеты','Создать контрольную','Редактировать работу'],
  methods:['Методы','Добавить метод','Редактировать метод'],
  sources:['Материалы','Добавить материал','Редактировать материал']
};
function make(tag,content,cls){
  const el=document.createElement(tag);
  if(cls) el.className=cls;
  if(content) el.textContent=content;
  return el;
}
function authorButton(label,kind,entry=null){
  const action=button('secondary');
  action.textContent=label;
  action.addEventListener('click',()=>openAuthor(kind,entry));
  return action;
}
function field(host,name,label,value='',options={}){
  const wrap=make('label',label);
  const el=make(options.choices?'select':options.rows?'textarea':'input');
  el.name=name;
  if(options.choices){
    for(const [id,title] of options.choices) addOption(el,id,title);
  }else{
    if(options.rows) el.rows=options.rows;
    else el.type=options.type||'text';
    el.maxLength=options.max||(options.rows?16000:180);
    el.placeholder=options.hint||'';
  }
  el.required=!!options.required;
  if(el.required) wrap.classList.add('required-field');
  el.value=value||'';
  wrap.append(el);
  host.append(wrap);
  return el;
}
function choices(list,none='Без привязки'){
  return [['',none],...list.map(n=>[n.id,n.title+(n.domain?' · '+n.domain:'')])];
}
function inputSection(title,open=false){
  const area=make('details',null,'editor-exercise');area.open=open;
  area.append(make('summary',title));
  $('author-inputs').append(area);
  return area;
}
function pair(host){
  const group=make('div',null,'editor-grid');host.append(group);return group;
}
function drawTopicFields(entry,base){
  const host=$('author-inputs');
  const group=make('div',null,'hierarchy'); host.append(group);
  const hierarchy=entry||base||{};
  const pickers=['domain','section','cluster'].map((key,i)=>{
    const el=field(group,key,['Дисциплина','Раздел','Кластер'][i],hierarchy[key],{hint:'Выбрать или вписать',max:90});
    const list=make('datalist'); list.id='options-'+key;
    el.setAttribute('list',list.id);el.autocomplete='off';el.after(list);
    return {el,list,key};
  });
  function suggest(){
    pickers.forEach(({list,key},index)=>{
      const suitable=paper.topics.filter(n=>pickers.slice(0,index).every(({el,key})=>!el.value||normalizeGroup(n[key])===normalizeGroup(el.value)));
      list.replaceChildren(...[...new Set(suitable.map(n=>n[key]).filter(Boolean))].map(value=>new Option(value,value)));
    });
  }
  pickers.forEach(({el},index)=>el.addEventListener('input',()=>{
    if(!entry) for(const child of pickers.slice(index+1)) child.el.value='';
    suggest();
  }));
  suggest();
  field(host,'description','Определение или заметка',entry?.description,{rows:3,hint:'Объясните понятие своими словами'});
  field(host,'formula','Формула',entry?.formula,{max:750,hint:'Можно использовать LaTeX'});
  const extra=inputSection('Подпись, свойства и пример',!!entry);
  const labels=pair(extra);
  field(labels,'label','Короткая подпись',entry?.label,{hint:'По умолчанию — название',max:55});
  field(labels,'glyph','Символ на карте',entry?.glyph,{max:3,hint:'Первая буква'});
  field(extra,'basis','Математическая основа',entry?.basis,{rows:2});
  field(extra,'properties','Свойства по одному в строке',entry?.properties,{rows:3});
  field(extra,'example','Пример',entry?.example,{rows:3});
  field(extra,'image','Ссылка на иллюстрацию',entry?.image,{type:'url',hint:'https://',max:2000});
}
function addQuestion(host,value={}){
  const block=make('div',null,'test-question');
  const remove=button('quiet');
  remove.textContent='Убрать вопрос';remove.onclick=()=>{block.remove();renumber();};
  block.append(make('strong'));
  field(block,'question','Условие',value.prompt,{rows:2,required:true});
  field(block,'criteria','Критерии самопроверки',value.criteria,{rows:2,required:true});
  block.append(remove);host.append(block);
  function renumber(){
    [...host.children].forEach((row,i)=>{
      row.querySelector('strong').textContent='Вопрос '+(i+1);
      row.querySelector('button').hidden=host.children.length===1;
    });
  }
  renumber();
  return block;
}
let editingEntry;
function openAuthor(kind,entry=null,notice=''){
  if(kind==='links') return openConnectionEditor(entry);
  if(kind==='tasks'&&!nodes.length){
    return openAuthor('topics',null,'Задача привязывается к понятию. После сохранения понятия откроется редактор задачи.');
  }
  const data=entry?paper[kind].find(record=>record.id===entry.id):null;
  const host=$('author-inputs');
  const dialog=$('author-dialog');
  const base=byId.get(selected);
  editingEntry={kind,id:entry?.id,thenTask:kind==='topics'&&notice.startsWith('Задача')};
  host.replaceChildren();
  $('author-error').textContent='';
  $('author-title').textContent=authorKinds[kind][entry?2:1];
  $('delete-entry').hidden=!entry;
  if(notice) host.append(make('p',notice,'author-notice'));
  const title=field(host,'title','Название',data?.title,{required:true,max:125,hint:kind==='topics'?'Название понятия':''});
  if(kind==='topics'){
    drawTopicFields(data,base);
  }else{
    const topic=field(host,'to','Понятие',data?.to??base?.id,{required:kind==='tasks',choices:choices(nodes,kind==='tasks'?'Выберите понятие':'Без привязки')});
    if(kind==='tasks' && !topic.value && nodes.length) topic.value=nodes[0].id;
  }
  if(kind==='tasks'){
    field(host,'prompt','Условие',data?.prompt,{rows:3,required:true});
    field(host,'explanation','Разбор или ответ',data?.explanation,{rows:3});
    field(host,'check','Как проверить решение',data?.check,{rows:2});
    const details=inputSection('Источник и номер задачи',!!data?.number);
    const grid=pair(details);
    field(grid,'number','Номер задачи',data?.number,{max:24});
    field(grid,'page','Страница',data?.page,{max:20});
    field(details,'sourceName','Название сборника или автор',data?.sourceName);
    field(details,'url','Ссылка на источник',data?.url,{type:'url',max:2000,hint:'https://'});
  }
  if(kind==='tests'){
    field(host,'mode','Вид работы',data?.mode||'control',{choices:Object.entries(testKinds)});
    const questions=make('div',null,'test-questions');host.append(questions);
    for(const q of data?.questions||[{}])addQuestion(questions,q);
    const extra=button('secondary');extra.textContent='+ Добавить вопрос';extra.onclick=()=>addQuestion(questions).querySelector('textarea').focus();host.append(extra);
    const ref=inputSection('Источник работы');
    field(ref,'sourceName','Название источника',data?.sourceName);
    field(ref,'url','Ссылка на источник',data?.url,{type:'url',max:2000,hint:'https://'});
  }
  if(kind==='methods'){
    const grid=pair(host);
    field(grid,'given','Что дано',data?.given);
    field(grid,'goal','Что нужно найти',data?.goal);
    field(host,'recognize','Как распознать метод',data?.recognize,{rows:2});
    field(host,'steps','Шаги решения по одному в строке',data?.steps,{rows:4,required:true});
    const details=inputSection('Условия, примеры и связи',!!entry);
    field(details,'conditions','Условия по одному в строке',data?.conditions,{rows:2});
    field(details,'mistake','Типичная ошибка',data?.mistake,{rows:2});
    field(details,'transfer','Где ещё работает',data?.transfer,{rows:2});
    field(details,'limit','Ограничение или контрпример',data?.limit,{rows:2});
    field(details,'example','Пример',data?.example,{rows:3});
    field(details,'keywords','Ключевые слова через запятую',data?.keywords);
    field(details,'task','Задача',data?.task,{choices:choices(tasks)});
    field(details,'relation','Связь',data?.relation,{choices:choices(edges)});
  }
  if(kind==='sources'){
    field(host,'type','Вид материала',data?.type||'source',{choices:Object.entries(sourceKinds)});
    field(host,'author','Автор или источник',data?.author);
    field(host,'url','Ссылка на материал',data?.url,{type:'url',max:2000,hint:'https://'});
    field(host,'body','Текст или заметки',data?.body,{rows:5,max:130000,hint:'Можно вставить конспект или указать ссылку выше'});
    const details=inputSection('Курс, примеры и самопроверка',!!data?.collection);
    const grid=pair(details);
    const course=field(grid,'collection','Название курса',data?.collection,{hint:'Выбрать или вписать'});
    const list=make('datalist');list.id='courses';
    list.append(...[...new Set(paper.sources.map(s=>s.collection).filter(Boolean))].map(name=>new Option(name,name)));
    course.setAttribute('list',list.id);course.after(list);
    field(grid,'stage','Раздел курса',data?.stage);
    field(details,'cues','Пункты плана или таймкоды по одному в строке',data?.cues,{rows:3,hint:'00:00 Введение'});
    field(details,'example','Пример',data?.example,{rows:2});
    field(details,'image','Ссылка на иллюстрацию',data?.image,{type:'url',max:2000,hint:'https://'});
    field(details,'question','Вопрос для самопроверки',data?.question,{rows:2});
    field(details,'answer','Разбор',data?.answer,{rows:2});
  }
  host.append(make('small','Обязательные поля отмечены звёздочкой. Формулы в тексте можно выделять знаками $.' ,'author-hint'));
  dialog.showModal();
  dialog.scrollTop=0;title.focus({preventScroll:true});
}

function reloadMap(href=''){
  history.replaceState(null,'',location.pathname+location.search+href);
  location.reload();
}
function saveEntry(event){
  event.preventDefault();
  const {kind,id,thenTask}=editingEntry;
  const form=event.currentTarget;
  const fd=new FormData(form);
  const item={id:id||kind+'-'+(crypto.randomUUID?.()||Date.now())};
  for(const key of fieldsByKind[kind].split(' ')) item[key]=cleanText(fd.get(key));
  if(kind==='tests'){
    const criteria=fd.getAll('criteria');
    item.questions=fd.getAll('question').map((q,i)=>({prompt:cleanText(q),criteria:cleanText(criteria[i])}));
  }
  const error=msg=>{$('author-error').textContent=msg;$('author-error').scrollIntoView({block:'nearest'});};
  if([...form.querySelectorAll('[required]')].some(el=>!el.value.trim()))return error('Заполните обязательные поля.');
  if(!validLink(item.url)||!validLink(item.image))return error('Введите ссылку, начинающуюся с https:// или http://');
  if(kind==='sources'&&!item.url&&!item.body&&!item.cues&&!item.image&&!item.question)return error('Добавьте текст материала или ссылку.');
  if(kind==='topics'&&paper.topics.some(n=>n.id!==id&&groupKey(n.domain,n.section,n.cluster,n.title)===groupKey(item.domain,item.section,item.cluster,item.title)))return error('Такое понятие уже есть в этой группе. Выберите другое название или группу.');
  const next=structuredClone(paper);
  if(id)next[kind][next[kind].findIndex(n=>n.id===id)]=item;
  else next[kind].push(item);
  if(kind==='tests' && id && JSON.stringify(paper.tests.find(test=>test.id===id)?.questions)!==JSON.stringify(item.questions) && !confirm('Изменение вопросов сбросит ответы на эту работу. Продолжить?'))return;
  if(!savePaper(next))return error('Не удалось сохранить запись. Проверьте свободное место и разрешение на хранение данных в браузере.');
  if(kind==='tests'){
    if(id && JSON.stringify(paper.tests.find(test=>test.id===id)?.questions)!==JSON.stringify(item.questions)) clearAnswers([id],true);
    location.assign('control.html#'+item.mode+'/'+item.id);
    return;
  }
  if(kind==='topics'&&thenTask) sessionStorage.setItem('neurokarta-remix-next','tasks');
  if(kind==='sources') sessionStorage.setItem('neurokarta-remix-source',item.id);
  const ref={topics:'concept',methods:'method',tasks:'solve'}[kind];
  reloadMap(ref?mapHref({kind:ref,id:item.id}):'');
}
function clearAnswers(ids,control=false){
  try{
    const key=control?paperKeys.control:paperKeys.practice;
    const saved=JSON.parse(localStorage.getItem(key)||'{}');
    for(const k of Object.keys(saved)) if(ids.some(id=>control?k.startsWith(id+':'):k===id))delete saved[k];
    localStorage.setItem(key,JSON.stringify(saved));
  } catch {}
}
function deleteEntry(){
  const {kind,id}=editingEntry;
  const current=paper[kind].find(item=>item.id===id);
  if(!current)return;
  const next=structuredClone(paper);
  next[kind]=next[kind].filter(item=>item.id!==id);
  let note='',removed=[];
  if(kind==='topics'){
    const links=next.links.filter(e=>e.from===id||e.to===id);
    const problems=next.tasks.filter(t=>t.to===id);
    if(links.length||problems.length)note=' Вместе с понятием будут удалены связанные записи. Связей — '+links.length+', задач — '+problems.length+'.';
    next.links=next.links.filter(e=>!links.includes(e));
    next.tasks=next.tasks.filter(t=>!problems.includes(t));
    removed=[...links.map(e=>'relation:'+e.id),...problems.map(t=>t.id)];
    for(const row of [...next.methods,...next.sources,...next.tests]) if(row.to===id)row.to='';
  }
  if(kind==='tasks')removed.push(id);
  for(const m of next.methods){
    if(!next.tasks.some(t=>t.id===m.task))m.task='';
    if(!next.links.some(t=>t.id===m.relation))m.relation='';
  }
  if(!confirm('Удалить «'+current.title+'»?'+note))return;
  if(!savePaper(next)){$('author-error').textContent='Не удалось сохранить изменения.';return;}
  if(kind==='tests')clearAnswers([id],true);
  if(removed.length)clearAnswers(removed);
  reloadMap();
}


function showLibrary(){
  const host=$('library-items'),kind=$('library-kind').value;
  const query=searchText($('library-filter').value);
  const list=(kind==='links'?edges:paper[kind]).filter(item=>searchText(item.title).includes(query));
  host.replaceChildren();
  for(const item of list){
    const row=make('div',null,'library-row');
    const open=button('practice-option');
    open.append(make('strong',item.title));
    const hint=kind==='topics'?[item.domain,item.section,item.cluster].filter(Boolean).join(' · '):
      kind==='links'?connectionCaption(item):byId.get(item.to)?.title;
    if(hint) open.append(make('span',hint));
    open.onclick=()=>{
      $('map-library').close();
      if(kind==='topics') readConcept(item.id);
      if(kind==='tasks') openSolver(item.id);
      if(kind==='tests') location.assign('control.html#'+item.mode+'/'+item.id);
      if(kind==='links'){focusLine(graphLinksByEdge.concepts.get(item));setPanel('inspector',true);}
      if(kind==='methods')openMethod(methodById(item.id));
      if(kind==='sources')openSources(item.id);
    };
    const edit=authorButton('Изменить',kind,item);
    edit.setAttribute('aria-label','Изменить «'+item.title+'»');
    if(kind==='links')edit.addEventListener('click',()=>$('map-library').close(),true);
    row.append(open,edit);host.append(row);
  }
  if(!list.length)host.append(make('p',query?'Совпадений нет.':'Здесь пока нет записей. Нажмите «Добавить», чтобы создать первую.'));
}
function openSources(id,reveal=false){
  const dialog=$('source-catalog');
  const list=$('material-groups');list.replaceChildren();
  if(!paper.sources.length)list.append(make('p','Добавьте конспект, ссылку на лекцию или свой учебный маршрут. Их можно привязать к понятиям карты.'));
  let selectedDoc;
  const content=new Map(),nav=$('course-list');
  nav.replaceChildren();
  const openPage=(row)=>{
    if(!row) return;
    const target=content.get(row.id);
    target.open=true;
    target.querySelector('summary').focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  };
  const courses=new Map();
  for(const doc of paper.sources){
    const key=doc.collection||'';
    if(!courses.has(key))courses.set(key, new Map());
    const chapters=courses.get(key);
    if(!chapters.has(doc.stage))chapters.set(doc.stage,[]);
    chapters.get(doc.stage).push(doc);
  }
  const ordered=[];
  for(const [course,stages] of courses){
    const group=make('details',null,'course-toc');
    group.append(make('summary',course||'Отдельные материалы'));
    for(const [stage,docs] of stages){
      if(stage)group.append(make('h4',stage));
      for(const doc of docs){
        ordered.push(doc);
        const entry=button('quiet');entry.textContent=doc.title;
        entry.onclick=()=>openPage(doc);group.append(entry);
      }
    }
    if(course||paper.sources.length>1)nav.append(group);
  }
  for(const doc of ordered){
    const details=make('details',null,'source-entry');
    content.set(doc.id,details);
    const summary=make('summary',doc.title);
    details.append(summary,make('small',[doc.collection,doc.stage,sourceKinds[doc.type],doc.author].filter(Boolean).join(' · ')));
    if(doc.body)details.append(practiceParagraph(doc.body,'source-body'));
    if(doc.image){
      const img=make('img');img.src=doc.image;img.alt=doc.title;img.loading='lazy';img.referrerPolicy='no-referrer';details.append(img);
    }
    if(doc.example)details.append(make('h4','Пример'),practiceParagraph(doc.example,'source-body'));
    if(doc.cues){
      const plan=make('details',null,'lesson-note');plan.append(make('summary','План занятия'));
      const points=make('ol');
      for(const line of cleanLines(doc.cues)){
        const point=make('li'),time=line.match(/^(?:(\d+):)?(\d{1,2}):(\d\d)\s+/);
        if(time&&doc.url){
          const url=new URL(doc.url);
          const seconds=Number(time[1]||0)*3600+Number(time[2])*60+Number(time[3]);
          if(/(^|\.)(youtube\.com|youtu\.be)$/.test(url.hostname))url.searchParams.set('t',seconds+'s');
          else url.hash='t='+seconds;
          point.append(externalLink(time[0],url.href,'source-link'),line.slice(time[0].length));
        }else renderMathText(point,line);
        points.append(point);
      }
      plan.append(points);details.append(plan);
    }
    if(doc.question||doc.answer){
      details.append(make('h4','Проверьте себя'));
      if(doc.question)details.append(practiceParagraph(doc.question));
      if(doc.answer){
        const answer=make('details',null,'lesson-note');answer.open=doc.id===id && !!reveal;
        answer.append(make('summary','Разбор'),practiceParagraph(doc.answer,'source-body'));
        details.append(answer);
      }
    }
    const tools=make('div',null,'author-actions');
    if(doc.url)tools.append(externalLink('Открыть материал',doc.url,'source-link'));
    if(byId.has(doc.to)){
      const topic=button('secondary');
      topic.textContent=byId.get(doc.to).title;
      topic.onclick=()=>{dialog.close();readConcept(doc.to);};tools.append(topic);
      const relations=edges.filter(e=>e.from===doc.to||e.to===doc.to);
      if(relations.length){
        const related=make('details',null,'lesson-note');
        related.append(make('summary','Связи с другими темами'));
        for(const edge of relations){
          const link=button('quiet');link.textContent=edge.title;
          link.onclick=()=>{dialog.close();focusLine(graphLinksByEdge.concepts.get(edge));setPanel('inspector',true);};
          related.append(link);
        }
        details.append(related);
      }
    }
    tools.append(authorButton('Изменить','sources',doc));details.append(tools);
    const series=ordered.filter(row=>row.collection===doc.collection);
    const i=series.indexOf(doc);
    const turn=make('div',null,'author-actions');
    for(const [entry,caption] of [[series[i-1],'Назад'],[series[i+1],'Далее']])if(entry){
      const go=button('quiet');go.textContent=caption+' · '+entry.title;
      go.onclick=()=>openPage(entry);turn.append(go);
    }
    if(turn.childElementCount)details.append(turn);
    if(doc.id===id){details.open=true;selectedDoc=summary;}
    list.append(details);
  }
  dialog.showModal();
  if(selectedDoc){selectedDoc.focus();selectedDoc.scrollIntoView({block:'nearest'});}
}
function setUpSourcesCatalog(){$('sources-btn').onclick=()=>openSources();}
function downloadPaper(){
  const file={format:'neurokarta-v1',map:paper};
  for(const [name,key] of Object.entries(paperKeys)){
    if(name!=='map')file[name]=JSON.parse(localStorage.getItem(key)||'{}');
  }
  const url=URL.createObjectURL(new Blob([JSON.stringify(file,null,2)],{type:'application/json'}));
  const link=make('a');link.href=url;link.download='Нейрокарта_'+new Date().toISOString().slice(0,10)+'.json';
  link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
}
async function importPaper(file){
  if(!file)return;
  try{
    const data=JSON.parse(await file.text());
    if(data.format!=='neurokarta-v1')throw new Error('Выберите JSON-файл, скачанный через «Моя карта».');
    const map=validatePaper(data.map);
    const next={map,layout:{},panels:{},practice:{},control:{}};
    for(const topic of map.topics){
      const p=data.layout?.[topic.id];
      if(Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&Math.abs(p.x)<1e7&&Math.abs(p.y)<1e7)next.layout[topic.id]={x:p.x,y:p.y};
    }
    for(const name of panelNames)next.panels[name]=data.panels?.[name]===true;
    for(const name of ['control','practice']){
      for(const [id,record] of Object.entries(data[name]||{})){
        if(!/^[a-z0-9:-]+$/i.test(id)||!record||typeof record!=='object')continue;
        next[name][id]=Object.fromEntries(Object.entries(record).filter(([k,v])=>/^[a-z]+$/i.test(k)&&['string','boolean'].includes(typeof v)));
      }
    }
    const replace=loadProblem||Object.keys(fieldsByKind).some(k=>paper[k].length);
    if(!confirm('Загрузить карту из файла? Понятий — '+map.topics.length+', связей — '+map.links.length+', задач — '+map.tasks.length+'.'+
      (replace?' Текущая карта и ответы в этом браузере будут заменены. Сохраните их копию перед загрузкой.':'')))return;
    const before=Object.values(paperKeys).map(key=>[key,localStorage.getItem(key)]);
    try{
      for(const [key] of before)localStorage.removeItem(key);
      for(const [name,key] of Object.entries(paperKeys)) localStorage.setItem(key,JSON.stringify(next[name]));
    }catch{
      for(const [key] of before)localStorage.removeItem(key);
      for(const [key,value] of before)if(value!==null)localStorage.setItem(key,value);
      throw new Error('Недостаточно места в браузере для загрузки этой карты.');
    }
    reloadMap();
  }catch(error){alert('Не удалось загрузить карту. '+(error instanceof SyntaxError?'Проверьте формат файла JSON.':error.message));}
}
function updateAuthorState(){
  const empty=!nodes.length;
  document.body.classList.toggle('empty',empty);
  $('blank-map').hidden=!empty;
  $('new-concept').hidden=empty;
  $('article').hidden=$('article-jump').hidden=empty;
  for(const id of ['zoom-in','zoom-out','fit','run','reset','inspector-toggle','navigation-toggle','attraction-strength','bridge-toggle','study-graph-btn']){
    $(id).disabled=empty;
  }
  for(const btn of levelButtons)btn.disabled=empty;
  if(empty){
    for(const name of panelNames)setPanel(name,false);
    $('status').textContent=loadProblem?'Не удалось прочитать данные браузера. Загрузите сохранённую копию.':'Изменения сохраняются в этом браузере.';
    $('stats').textContent='0 понятий';
  }
  $('new-relation').title=nodes.length<2?'Сначала добавьте два понятия':'';
  $('relation-pick').disabled=!edges.length;
}
function setUpAuthoring(){
  updateAuthorState();
  for(const el of document.querySelectorAll('[data-create]'))el.onclick=()=>openAuthor(el.dataset.create);
  for(const el of document.querySelectorAll('[data-close]'))el.onclick=()=>el.closest('dialog').close();
  const kinds=$('library-kind');
  for(const [key,[title]] of Object.entries(authorKinds))addOption(kinds,key,title);
  $('library-btn').onclick=()=>{showLibrary();$('map-library').showModal();};
  $('library-filter').oninput=showLibrary;
  kinds.onchange=()=>{$('library-filter').value='';showLibrary();};
  $('library-create').onclick=()=>{if(kinds.value==='links')$('map-library').close();openAuthor(kinds.value);};
  $('export-map').onclick=downloadPaper;
  for(const action of document.querySelectorAll('.import-map'))action.onclick=()=>$('import-file').click();
  $('import-file').onchange=async event=>{await importPaper(event.target.files[0]);event.target.value='';};
  $('author-form').onsubmit=saveEntry;
  $('delete-entry').onclick=deleteEntry;
  try{
    const then=sessionStorage.getItem('neurokarta-remix-next'),doc=sessionStorage.getItem('neurokarta-remix-source');
    sessionStorage.removeItem('neurokarta-remix-next');sessionStorage.removeItem('neurokarta-remix-source');
    if(then==='tasks'&&nodes.length)queueMicrotask(()=>openAuthor('tasks'));
    if(doc)queueMicrotask(()=>openSources(doc));
  }catch{}
}
