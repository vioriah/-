'use strict';
// The site contains no course data. Each browser starts with a private, empty notebook.
const paperKeys={map:'neurokarta-remix-map-v1',layout:'neurokarta-remix-layout-v1',practice:'neurokarta-remix-practice-v1',control:'neurokarta-remix-control-v1',panels:'neurokarta-remix-panels-v1'};
const sourceKinds={source:'Конспект',lecture:'Лекция',course:'Курс',chapter:'Глава',route:'Учебный маршрут',experiment:'Опыт'};
const testKinds={control:'Контрольные',tickets:'Билеты коллоквиума',colloquium:'Вопросы коллоквиума'};
const relationTypes=['Связь','Предпосылка','Аналогия','Определение','Теорема','Закон','Уравнение','Применение','Условие','Метод','Форма','Масштаб','Механизм','Наблюдение','Содержание'];
const blankPaper=()=>({version:1,topics:[],links:[],tasks:[],methods:[],sources:[],tests:[]});
const fieldsByKind={
  topics:'title label glyph domain section cluster description formula basis properties example image',
  links:'title from to kind explanation mathBasis equation conditions proof studyPrompt transferPrompt transferCheck transferKey',
  tasks:'title to prompt explanation check number page url sourceName',
  methods:'title to given goal recognize steps conditions mistake transfer limit keywords example task relation',
  sources:'title to type author body url collection stage example image cues question answer',
  tests:'title to mode sourceName url'
};
const cleanText=value=>typeof value==='string'?value.trim():'';
const cleanLines=value=>cleanText(value).split(/\n+/).map(cleanText).filter(Boolean);
function escapeLabel(value) {
  const element=document.createElement('span');
  element.textContent=String(value);
  return element.innerHTML;
}
function validLink(url) {
  if(!url) return true;
  try { return ['http:','https:'].includes(new URL(url).protocol); } catch { return false; }
}
function validatePaper(raw) {
  const model=blankPaper(), ids=new Set();
  function check(value){if(!value) throw new Error('Проверьте формат файла карты и связи между записями.');}
  check(raw?.version===1);
  for(const [kind,keys] of Object.entries(fieldsByKind)){
    check(Array.isArray(raw[kind]));
    for(const row of raw[kind]){
      const id=row?.id;
      check(typeof id==='string'&&/^[a-z]+-[a-z0-9-]{1,90}$/i.test(id)&&!ids.has(id));
      ids.add(id);
      const item={id};
      for(const key of keys.split(' ')) item[key]=cleanText(row[key]);
      check(item.title&&validLink(item.url)&&validLink(item.image));
      if(kind==='links'){
        check(id.startsWith('local-')&&item.from!==item.to&&item.explanation);
        check(relationTypes.includes(item.kind)&&Number.isFinite(row.weight)&&row.weight>=0&&row.weight<=4);
        check(row.width===null || Number.isFinite(row.width)&&row.width>=.7&&row.width<=12);
        Object.assign(item,{weight:row.weight,width:row.width,attraction:row.attraction!==false});
      }
      if(kind==='tests'){
        check(Object.hasOwn(testKinds,item.mode)&&Array.isArray(row.questions)&&row.questions.length);
        item.questions=row.questions.map(q=>({prompt:cleanText(q.prompt),criteria:cleanText(q.criteria)}));
        check(item.questions.every(q=>q.prompt&&q.criteria));
      }
      if(kind==='sources') check(Object.hasOwn(sourceKinds,item.type));
      model[kind].push(item);
    }
  }
  const topics=new Set(model.topics.map(t=>t.id));
  for(const link of model.links) check(topics.has(link.from)&&topics.has(link.to));
  for(const task of model.tasks) check(topics.has(task.to)&&task.prompt);
  for(const row of [...model.sources,...model.methods,...model.tests]) check(!row.to||topics.has(row.to));
  return model;
}
let paper, loadProblem=false;
try {
  const saved=localStorage.getItem(paperKeys.map);
  paper=saved ? validatePaper(JSON.parse(saved)) : blankPaper();
} catch {paper=blankPaper();loadProblem=true;}
function savePaper(next){
  try {
    if(loadProblem) return false;
    localStorage.setItem(paperKeys.map, JSON.stringify(validatePaper(next)));
    return true;
  } catch {return false;}
}
const sections=[],domains=[],partTitles=[],sectionKeys=[],topicGroups=[],clusterLabels={},domainPalette=new Map();
const normalizeGroup=value=>value.normalize('NFC').toLocaleLowerCase('ru').replace(/\s+/g,' ').trim();
const groupKey=(...values)=>JSON.stringify(values.map(normalizeGroup));
const domainByKey=new Map(),clusterByKey=new Map();
const nodes=paper.topics.map(topic=>{
  const {id,domain,section,cluster,title}=topic;
  const domainKey=groupKey(domain), sectionKey=groupKey(domain,section), clusterKey=groupKey(domain,section,cluster);
  if(!domainByKey.has(domainKey)){
    const group={id:'d-'+id,title:domain||'Без дисциплины',label:domain||'Без дисциплины',parts:[],glyph:domain.slice(0,1).toUpperCase()||'•'};
    domainPalette.set(group.id,domains.length);
    domains.push(group); domainByKey.set(domainKey,group);
  }
  const parent=domainByKey.get(domainKey);
  if(!sectionKeys.includes(sectionKey)){
    const name=section||'Без раздела';
    sectionKeys.push(sectionKey); sections.push({title:name});partTitles.push(name);parent.parts.push(sections.length);
  }
  if(!clusterByKey.has(clusterKey)){
    const group=['c-'+id,cluster||'Без кластера',[]];
    topicGroups.push(group);clusterByKey.set(clusterKey,group);
  }
  const sub=clusterByKey.get(clusterKey);
  sub[2].push(id);
  return {...topic,subject:parent.id,part:sectionKeys.indexOf(sectionKey)+1,label:topic.label||title,
    glyph:topic.glyph||Array.from(title)[0]?.toUpperCase(),x:0,y:0};
});
// Pack the four levels bottom up. Moving a parent still moves all its descendants.
function packGroups(packs,gapX,gapY) {
  if(!packs.length) return {w:0,h:0,items:[]};
  const columns=Math.ceil(Math.sqrt(packs.length));
  const w=Math.max(...packs.map(p=>p.w))+gapX,h=Math.max(...packs.map(p=>p.h))+gapY;
  const items=[];
  packs.forEach((pack,i)=>{
    const offsetX=(i%columns)*w+(w-gapX-pack.w)/2;
    const offsetY=Math.floor(i/columns)*h+(h-gapY-pack.h)/2;
    for(const node of pack.items){node.x+=offsetX;node.y+=offsetY;items.push(node);}
  });
  return {items,w:w*columns-gapX,h:h*Math.ceil(packs.length/columns)-gapY};
}
const topicIndex=new Map(nodes.map(n=>[n.id,n]));
const clusterPacks=topicGroups.map(([, ,ids])=>packGroups(ids.map(id=>({items:[topicIndex.get(id)],w:0,h:0})),190,120));
const sectionPacks=sections.map((_,i)=>packGroups(clusterPacks.filter(c=>c.items[0].part===i+1),240,165));
packGroups(domains.map(d=>packGroups(d.parts.map(n=>sectionPacks[n-1]),300,230)),410,290);
const activeDomains=domains,activeParts=new Set(sections.map((_,i)=>i+1)),archivedConcepts=new Set();
const edges=[], examples=nodes.map(n=>({id:n.id,icon:'∿',label:n.title}));
const articles={},conceptFoundations={},conceptLatex={},conceptProperties={},graphTopicNotes={},collectionNotes={},theoremNotes={};
const studyTopicSummaries={},studyRouteSummaries={};
for(const n of nodes){
  const sources=paper.sources.filter(s=>s.to===n.id).map(s=>[s.title,'',s.body,s.url]);
  articles[n.id]=[n.description,n.formula,n.example,[],[],[],[],sources];
  conceptFoundations[n.id]=[n.basis,[]]; conceptProperties[n.id]=cleanLines(n.properties);
  if(n.formula && /[\\^_{}]/.test(n.formula)) conceptLatex[n.id]=n.formula.replace(/^\$|\$$/g,'');
}
function foundationForEdge(edge){return edge.mathBasis || '';}
function formulaForRelation(edge){return /[\\^_{}]/.test(edge.equation)?edge.equation.replace(/^\$|\$$/g,''):undefined;}
function studiedRelationNotes(id){
  const edge=edges.find(e=>e.id===id);
  if(!edge?.proof&&!edge?.conditions)return null;
  const proof=cleanLines(edge.proof||edge.mathBasis);
  return {reading:[edge.conditions||'',edge.explanation,...proof]};
}
const taskSources={}, tasks=paper.tasks.map(task=>{
  const name=task.sourceName||'Мои задачи';
  const source='book-'+encodeURIComponent(name);
  taskSources[source]=name;
  return {...task,source,notes:task.url,related:[],relations:[],weight:1};
});
const numberedExercises=tasks.filter(t=>t.number);
function buildMethods(){
  return paper.methods.map(row=>{
    const task=tasks.find(t=>t.id===row.task);
    return {...row, keywords:row.keywords.split(/[,;\n]/).map(cleanText).filter(Boolean),
      steps:cleanLines(row.steps),conditions:cleanLines(row.conditions),
      concepts:row.to?[row.to]:[], relations:row.relation?[row.relation]:[],
      examples:task||row.example?[{ref:{kind:'task',id:task?.id||''},title:task?.title||'Применение метода',text:row.example||task?.prompt}]:[]};
  });
}
