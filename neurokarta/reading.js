function externalLink(text, url, className = '') {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = text;
  if (className) link.className = className;
  return link;
}

function readConcept(id, scroll = false) {
  if (byId.has(id)) return navigateMap({ kind:'concept', id }, () => showReadConcept(id, scroll));
}

function showReadConcept(id, scroll) {
  const node = byId.get(id);
  if (!scroll) setPanel('inspector', true);
  const { x, y } = screenPoint(clusterTree?.members.has(node) ? displayPoint(node) : node);
  if (detail !== 'concepts' || x < 26 || y < 26 || x > view.width-26 || y > view.height-26) {
    frameView('concepts', [node]);
  }
  setNavigator(topicDomain(node), node.part);
  selectConcept(id);
  requestDraw();
  if (scroll) {
    $('article-title').focus({ preventScroll: true });
    $('article').scrollIntoView({ block: 'start' });
  }
}

function linkArticles(list, ids, labels = []) {
  list.replaceChildren();
  for (const id of ids) {
    const node = byId.get(id);
    if (!node) continue;
    const entry = document.createElement('li');
    const link = button('reading-tag reading-tag-link');
    link.textContent = displayName(node);
    setTone(link, node);
    link.addEventListener('click', () => readConcept(id, true));
    entry.append(link);
    list.append(entry);
  }
  for (const label of labels) {
    const entry = document.createElement('li');
    entry.className = 'reading-tag';
    entry.textContent = label;
    list.append(entry);
  }
}

function appendRelationCard(list, edge, caption, tone) {
  const entry = document.createElement('li');
  const link = button('connection-card');
  setTone(link, edge.initiative ? edge : tone);
  link.innerHTML = '<span class="card-endpoint"></span><strong></strong><span class="card-statement"></span>';
  link.querySelector('.card-endpoint').textContent = caption;
  link.querySelector('strong').textContent = markedName(edge);
  link.querySelector('.card-statement').textContent = mathNotation(exercisesForRelation(edge)[0]);
  link.addEventListener('click', () => openRelationExercise(edge));
  entry.append(link);
  list.append(entry);
}

function fillDirectRelations(id) {
  const list = $('article-connections');
  list.replaceChildren();
  const inputs = incoming.get(id);
  const outputs = outgoing.get(id);
  if (!inputs.length && !outputs.length) {
    const empty = document.createElement('li');
    empty.className = 'no-links';
    empty.textContent = 'У понятия пока нет связей.';
    list.append(empty);
    return;
  }
  for (const edge of [...inputs, ...outputs]) {
    const isInput = edge.to === id;
    const other = byId.get(isInput ? edge.from : edge.to);
    appendRelationCard(list, edge, (isInput ? 'Вход · ' : 'Выход · ') + displayName(other), other);
  }
}

function fillFigure(node, figure = $('article-figure')) {
  figure.replaceChildren();
  figure.hidden = !node.image;
  if(!node.image) return;
  const image = new Image(); image.alt=node.title; image.src=node.image; image.referrerPolicy='no-referrer';
  image.onerror=()=>{figure.replaceChildren(externalLink('Открыть иллюстрацию',node.image,'source-link'));};
  figure.append(image);
}
function fillFoundation(text,ids) {
  renderMathText($('article-basis'), text);
  linkArticles($('article-basis-links'),ids);
}
function fillReadingSources(topicId,sources){
  const list=$('article-sources'); list.replaceChildren();
  for(const doc of paper.sources.filter(s=>s.to===topicId)) {
    const {title,body:excerpt,url}=doc;
    const li = document.createElement('li');
    const read=button('quiet');read.textContent=title;
    read.onclick=()=>openSources(doc.id);li.append(read);
    if(url)li.append(' ',externalLink('Источник',url,'source-link'));
    if(excerpt) li.append(practiceParagraph(excerpt.length>350?excerpt.slice(0,350)+'…':excerpt));
    list.append(li);
  }
  $('article-materials').hidden=!sources.length;
}
function showArticleSections(isBundle) {
  $('article-teachin').hidden=true;
  $('article-collection').hidden=true;
  $('article-examples').querySelector('h3').hidden=false;
  $('article-relations').firstElementChild.hidden=false;
  $('article-edit')?.remove();
  $('article-graph-practice').hidden = true;
  $('article-methods').hidden = true;
  for (const id of ['article-basis-section', 'article-examples', 'article-relations', 'article-materials']) {
    $(id).hidden = isBundle;
  }
  $('article-connections-title').textContent = isBundle ? 'Частные связи' : 'Связи понятия';
  $('article-numbered').hidden = true;
}

function showBundleArticle(bundle) {
  showArticleSections(true);

  showConceptExtras(null);
  $('article-jump').textContent = 'Состав линии';
  setArticleTask(null, '');
  setTone($('article'), bundle.line.to);
  $('article-title').textContent = lineCaption(bundle.line);
  $('article-byline').textContent = 'Объединённая линия';
  $('article-definition-label').textContent = 'Состав';
  $('article-intro').textContent = 'Линия объединяет ' + relationCount(bundle.edges.size) + '.';
  $('direct-relations').hidden = false;
  $('article-teachin').hidden = true;
  const list = $('article-connections');
  list.replaceChildren();
  for (const edge of bundle.edges) {
    appendRelationCard(list, edge, connectionCaption(edge), byId.get(edge.to));
  }
}

function showConceptExtras(node) {
  for (const id of ['article-study','article-transfer','article-conditions','article-proof','article-symbolic']) $(id).hidden = true;
  $('article-definition').hidden = false;
  const list = $('properties-list');
  list.replaceChildren();
  $('article-properties').hidden = !conceptProperties[node?.id]?.length;
  for (const property of conceptProperties[node?.id] ?? []) {
    const entry = document.createElement('li');
    renderMathText(entry, property, { kind:'concept', id:node.id });
    list.append(entry);
  }
}

function showArticle(node) {
  const [intro, formula, example, , needs, terms, uses, sources] = articles[node.id];
  const reference = { kind:'concept', id:node.id };
  showArticleSections(false);
  showConceptExtras(node);
  $('article-jump').textContent = 'К подробному описанию';
  setTone($('article'), node);
  setArticleTask(taskByConcept.has(node.id)?node.id:null, 'Попробовать задачу');
  const taskRef = openExercise ? { kind:'task', id:openExercise.id } : null;
  fillMethodBacklinks($('article-methods'), taskRef ?? reference, taskRef);
  $('article-title').textContent = displayName(node);
  $('article-byline').textContent = [node.domain,node.section,node.cluster].filter(Boolean).join(' · ') || 'Понятие';
  $('article-definition-label').textContent = 'Определение';
  $('article-definition').hidden=!intro;
  renderMathText($('article-intro'),intro,reference);
  const edit=authorButton('Редактировать понятие','topics',node);edit.id='article-edit';
  $('article-title').after(edit);
  $('direct-relations').hidden = false;
  fillDirectRelations(node.id);
  const numbered = tasks.filter(task=>task.to===node.id);
  $('article-numbered-list').replaceChildren(...numbered.map(numberedTaskButton));
  $('article-numbered').hidden = !numbered.length;
  fillFoundation(...conceptFoundations[node.id]);
  $('article-basis-section').hidden=!node.basis;
  $('article-examples').hidden=!(formula || example || node.image);
  $('article-examples').querySelector('h3').hidden=!example;
  $('article-relations').hidden=!needs.length && !relatedArticles.get(node.id).length;
  $('article-relations').firstElementChild.hidden=!needs.length;
  $('article-formula').hidden = !formula;
  renderMath($('article-formula'), formula, conceptLatex[node.id], reference);
  renderMathText($('article-example'), example, reference);
  $('article-use-section').hidden = !relatedArticles.get(node.id).length;
  linkArticles($('article-needs'), needs, terms);
  linkArticles($('article-uses'), relatedArticles.get(node.id), uses);
  fillFigure(node);
  $('article-materials-title').textContent = 'Материалы по теме';
  fillReadingSources(node.id,sources);
}

function showConnectionArticle(edge) {
  const origin = byId.get(edge.from);
  const destination = byId.get(edge.to);
  const reference = { kind:'relation', id:edge.id };
  showArticleSections(false);
  showConceptExtras(null);
  $('article-jump').textContent = 'Задача на связи';
  setArticleTask(null, '');
  fillMethodBacklinks($('article-methods'), reference, { kind:'task', id:'relation:' + edge.id });
  setTone($('article'), edge.initiative ? edge : destination);
  $('article-title').textContent = markedName(edge);
  $('article-byline').textContent = edge.kind + ' · ' + connectionCaption(edge) + (edge.initiative ? ' · Авторское дополнение' : '');
  $('article-definition-label').textContent = 'Формулировка';
  const notes = studiedRelationNotes(edge.id);
  const derivation = notes?.reading;
  const proofTitle = edge.kind==='Теорема'?'Доказательство':'Обоснование';
  const edit=button('secondary');edit.id='article-edit';edit.textContent='Редактировать связь';
  edit.onclick=()=>openConnectionEditor(edge);$('article-title').after(edit);
  renderMathText($('article-intro'), derivation?.[1] ?? edge.explanation, reference);
  $('direct-relations').hidden = true;
  const basisIds = [...new Set([
    origin.id, destination.id, ...conceptFoundations[origin.id][1], ...conceptFoundations[destination.id][1]
  ])].filter(id => byId.has(id)).slice(0, 4);
  fillFoundation(foundationForEdge(edge), basisIds);
  $('article-formula').hidden = true;
  renderMath($('article-symbolic'), edge.equation, formulaForRelation(edge), reference);
  renderMathText($('article-example'), edge.example ?? articles[destination.id][2], reference);
  $('article-use-section').hidden = true;
  linkArticles($('article-needs'), [...new Set([origin.id, destination.id, ...(notes?.needs ?? [])])]);
  fillFigure(destination);
  $('article-materials-title').textContent = 'Материалы по теме';
  fillReadingSources(destination.id, edge.studySources ?? articles[destination.id][7]);

  const lectures = !$('article-teachin').hidden;
  renderMathText($('conditions-text'), derivation?.[0] ?? '', reference);
  $('proof-title').textContent = proofTitle;
  const steps = $('proof-steps');
  steps.replaceChildren();
  for (const explanation of derivation?.slice(2) ?? [foundationForEdge(edge)]) {
    const step = document.createElement('li');
    renderMathText(step, explanation, reference);
    steps.append(step);
  }
  mountRelationPractice(edge, open => {
    for (const id of ['article-definition','article-proof','article-basis-section','article-examples','article-materials']) $(id).hidden = !open;
    $('article-symbolic').hidden = !open || !edge.equation;
    $('article-conditions').hidden = !open || !derivation?.[0];
    $('article-examples').hidden = !open || !(destination.image || destination.example);
    $('article-examples').querySelector('h3').hidden=!destination.example;
    $('article-proof').hidden = !open || !(edge.proof || edge.mathBasis);
    $('article-basis-section').hidden = !open || !edge.mathBasis || !edge.proof;
    $('article-materials').hidden = !open || !articles[destination.id][7].length;
    $('article-teachin').hidden = !open || !lectures;
    if (activeEdge === edge) {
      const inspector = $('inspector');
      const compact = inspector.querySelector('.inspector-formula');
      if (compact) {
        compact.hidden = !open || !edge.equation;
        if (open) renderMath(compact, edge.equation, formulaForRelation(edge), reference);
      }
      const details = inspector.querySelector('.inspector-proof');
      if (details) {
        details.hidden = !open || !derivation;
        if (!details.hidden) {
          details.querySelector('summary').textContent = 'Условия и ' + proofTitle.toLocaleLowerCase('ru');
          renderMathText(details.querySelector('p'), derivation[0], reference);
          details.querySelector('ol').replaceChildren(...[...steps.children].map(step => step.cloneNode(true)));
        }
      }
    }
  });
}
