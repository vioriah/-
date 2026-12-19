// Build from the rendered site's catalogs. Links target existing cards, sections and documents.
const searchDocumentProviders = [];
function searchSourceName(label) { return label; }

function searchNodeDisciplines(ids) {
  return ids.map(id => byId.get(id)).filter(Boolean).map(topicDomain);
}

function searchNodeTitles(ids) {
  return ids.map(id => byId.get(id)?.title).filter(Boolean);
}

function searchCitedNames(refs) {
  return refs.map(([title]) => searchSourceName(title));
}

function searchCitationText(refs) {
  return refs.map(([title, pages, scope]) => [searchSourceName(title), typeof title === 'string' ? title : 'Часть ' + title,
    pages, scope].filter(Boolean).join(' '));
}

function buildSearchDocuments() {
  const documents = new Map();
  const citedSources = new Map();
  const add = record => {
    const { summary = '', text = [], keywords = [], aliases = [], formula = [], disciplines = [],
      sources = [], spoiler = false, initiative = false } = record;
    const unique = values => [...new Set(values.filter(Boolean))];
    documents.set(record.id, {
      ...record, summary, text, keywords, aliases, formula, spoiler, initiative,
      snippet: spoiler ? 'Совпадение в скрытом разборе.' : summary,
      extra: [summary, ...[text].flat(), ...sources].join(' '),
      disciplines: unique(disciplines),
      sources: unique(initiative ? [...sources, 'Авторское дополнение'] : sources)
    });
  };
  const recordCitations = (refs, disciplines) => {
    for (const ref of refs) {
      if (!ref[3]) continue;
      const file = ref[3].split('#')[0];
      if (!citedSources.has(file)) citedSources.set(file, { disciplines:new Set(), fragments:new Map() });
      const source = citedSources.get(file);
      for (const discipline of disciplines) source.disciplines.add(discipline);
      if (ref[2]) source.fragments.set(ref[3], ref);
    }
  };
  const mapTarget = (kind, id, fragment) => ({ kind, id:String(id), ...fragment && { fragment } });
  const urlTarget = href => ({ kind:'url', href });

  for (const domain of activeDomains) {
    add({ id:'domain:' + domain.id, kind:'domain', title:domain.title, label:'Дисциплина', disciplines:[domain.id],
      aliases:[domain.label], text:domain.parts.map(part => partTitles[part-1]), target:mapTarget('domain', domain.id),
      initiative:Boolean(domain.initiative) });
  }
  for (const part of groups.parts) {
    add({ id:'part:' + part.part, kind:'part', title:part.title, label:'Раздел',
      disciplines:[part.subject], text:part.members.map(node => node.title), target:mapTarget('part', part.part),
      initiative:Boolean(part.initiative) });
  }
  for (const cluster of groups.clusters) {
    add({ id:'cluster:' + cluster.id, kind:'cluster', title:cluster.title, label:'Кластер · ' + partTitles[cluster.part-1],
      disciplines:[cluster.subject], text:cluster.members.map(node => node.title), target:mapTarget('cluster', cluster.id),
      initiative:Boolean(cluster.initiative) });
  }

  for (const node of nodes) {
    const [intro, notation, example, flow, needs, terms, uses, refs] = articles[node.id];
    const title = node.title;
    const part = partTitles[node.part-1];
    const disciplines = [topicDomain(node)];
    const sources = searchCitedNames(refs);
    const notes = graphTopicNotes[node.id];
    const formula = [notation, node.formula, conceptLatex[node.id]].filter(Boolean);
    recordCitations(refs, disciplines);
    const basis = conceptFoundations[node.id][0];
    const theorem = /^Теорема\s/u.test(title);
    add({ id:'concept:' + node.id, kind:theorem ? 'theorem' : 'concept', title, label:part, summary:intro,
      text:[basis, example, ...flow, ...terms, ...uses, ...searchNodeTitles(needs), ...searchCitationText(refs),
        ...(conceptProperties[node.id] ?? []), notes?.application, notes?.question],
      aliases:[node.label], disciplines, sources, formula, target:mapTarget('concept', node.id, 'article-intro'),
      initiative:Boolean(node.initiative) });
    if (formula.length) add({
      id:'formula:concept:' + node.id, kind:'formula', title:'Формула · ' + title, label:'Формула · ' + part,
      summary:notation || node.formula, disciplines, sources, formula, target:mapTarget('concept', node.id, 'article-formula'),
      initiative:Boolean(node.initiative)
    });
    const conceptFragments = [
      ['basis', 'Математическая основа', basis, 'article-basis'],
      ['example', 'Пример', example, 'article-example'],
      ['definition-application', 'Применение', notes?.application, 'article-graph-application'],
      ['self-check', 'Самопроверка', notes?.question, 'article-graph-question'],
      ...(conceptProperties[node.id] ?? []).map((property, index) =>
        ['property:' + index, 'Свойство', property, '#properties-list > li:nth-child(' + (index + 1) + ')'])
    ];
    for (const [key, type, summary, fragment] of conceptFragments) {
      if (!summary) continue;
      add({ id:'fragment:concept:' + node.id + ':' + key, kind:'fragment', title:type + ' · ' + title,
        label:part, summary, disciplines, sources, target:mapTarget('concept', node.id, fragment),
        initiative:Boolean(node.initiative) });
    }
    for (const [index, note] of (collectionNotes[node.id] ?? []).entries()) {
      const noteRefs = note.references ?? [];
      recordCitations(noteRefs, disciplines);
      add({ id:'fragment:concept:' + node.id + ':' + index, kind:'fragment', title:note.title,
        label:'Дополнение · ' + title, summary:note.text?.[0], text:[...(note.text ?? []), note.figure?.caption],
        disciplines, sources:[...(note.sources ?? []).map(key => searchSourceName(collectionSources[key])),
          ...searchCitedNames(noteRefs)],
        target:mapTarget('concept', node.id, '#collection-list > .collection-note:nth-child(' + (index + 1) + ')') });
    }
    if (notes?.answer) add({ id:'solution:concept:' + node.id, kind:'solution', title, label:'Ответ для самопроверки',
      text:[notes.answer], disciplines, sources, spoiler:true,
      target:mapTarget('concept', node.id, 'article-graph-answer'), initiative:Boolean(node.initiative) });
  }

  for (const edge of edges) {
    const derivation = studiedRelationNotes(edge.id)?.reading;
    const theorem = edge.kind === 'Теорема';
    const title = edge.title;
    const disciplines = searchNodeDisciplines([edge.from, edge.to]);
    const sources = searchCitedNames(edge.studySources ?? []);
    const formula = [edge.equation, formulaForRelation(edge)].filter(Boolean);
    const [probe, transferPart, transfer, check] = exercisesForRelation(edge);
    const common = { disciplines, sources, initiative:Boolean(edge.initiative) };
    add({ ...common, id:'relation:' + edge.id, kind:theorem ? 'theorem' : 'relation', title,
      label:edge.kind + ' · ' + connectionCaption(edge), summary:connectionCaption(edge),
      text:searchNodeTitles([edge.from, edge.to]), target:mapTarget('relation', edge.id) });
    add({ ...common, id:'task:relation:' + edge.id, kind:'task', title:'Задача · ' + title,
      label:'Задача на связи · ' + connectionCaption(edge), summary:probe,
      target:mapTarget('task', 'relation:' + edge.id, '#article-study p:first-of-type') });
    if (formula.length) add({ ...common, id:'formula:relation:' + edge.id, kind:'formula', title:'Формула · ' + title,
      label:connectionCaption(edge), formula, spoiler:true,
      target:mapTarget('relation', edge.id, 'article-symbolic') });
    const gatedFragments = [
      ['statement', 'Формулировка', derivation?.[1] ?? edge.explanation, 'article-intro'],
      ['conditions', 'Условия', derivation?.[0], 'conditions-text'],
      ['transfer', 'Применение в другом разделе', transfer, 'article-transfer'],
      ['check', 'Проверка переноса', check, '#article-transfer .transfer-result'],
      ...(derivation?.slice(2) ?? []).map((step, index) => ['step:' + index, 'Шаг ' + (index + 1), step,
        '#proof-steps > li:nth-child(' + (index + 1) + ')'])
    ];
    if (derivation?.length > 2) add({ ...common, id:'proof:relation:' + edge.id, kind:'proof',
      title:(theorem ? 'Доказательство · ' : 'Вывод · ') + title, label:edge.kind,
      text:derivation.slice(2), spoiler:true, target:mapTarget('relation', edge.id, 'article-proof') });
    for (const [key, type, text, fragment] of gatedFragments) {
      if (!text) continue;
      add({ ...common, id:'gated:relation:' + edge.id + ':' + key, kind:key.startsWith('step:') ? 'step' : 'solution',
        title:type + ' · ' + title, label:theorem ? 'Теорема' : edge.kind, text:[text, partTitles[transferPart-1]],
        spoiler:true, target:mapTarget('relation', edge.id, fragment) });
    }
  }

  const relatedMethods = new Map();
  for (const method of methodEntries) {
    for (const { ref } of method.examples) {
      if (ref.kind !== 'task') continue;
      if (!relatedMethods.has(ref.id)) relatedMethods.set(ref.id, new Set());
      relatedMethods.get(ref.id).add(method.title);
    }
  }
  for (const task of tasks) {
    const node = byId.get(task.to);
    const related = [task.to, ...(task.related ?? [])];
    const disciplines = searchNodeDisciplines(related);
    const citation = taskCitation(task);
    const aliases = [...(relatedMethods.get(task.id) ?? [])];

    const sourceLabel = task.number ? exerciseAuthors[task.source] : taskSources[task.source];
    const sources = [searchSourceName(sourceLabel)];
    const initiative = !task.number && Boolean(node.initiative);
    add({ id:'task:' + task.id, kind:'task', title:task.title,
      label:task.number ? citation : 'Упражнение · ' + node.title,
      summary:task.prompt, text:[citation, ...searchNodeTitles(related)], aliases, disciplines, sources,
      number:task.number ? String(task.number) : '', target:mapTarget('task', task.id, '#inspector .exercise-prompt'), initiative });
    if (task.explanation) add({
      id:'solution:' + task.id, kind:'solution', title:'Разбор · ' + task.title, label:citation,
      number:task.number ? String(task.number) : '', text:[task.explanation, task.check], disciplines, sources,
      spoiler:true, initiative, target:mapTarget('solve', task.id, '#solver-worksheet .practice-review-answer')
    });
    if (task.notes) recordCitations([[taskCitation(task), '', '', task.notes]], disciplines);
  }

  for (const method of methodEntries) {
    const disciplines = searchNodeDisciplines(method.concepts);
    const common = { title:method.title, disciplines, initiative:true };
    add({ ...common, id:'method:' + method.id, kind:'method', label:'Метод', summary:method.recognize,
      text:[method.given, method.goal, ...method.conditions, ...method.steps, method.mistake, method.transfer, method.limit,
        ...method.examples.map(example => example.title)], keywords:method.keywords, target:mapTarget('method', method.id) });
    for (const [i, step] of method.steps.entries()) {
      add({ ...common, id:'step:method:' + method.id + ':' + i, kind:'step', title:'Шаг ' + (i + 1) + ' · ' + method.title,
        label:'Метод', summary:step, target:mapTarget('method', method.id, '#method-body .method-block:nth-child(3) > ol > li:nth-child(' + (i + 1) + ')') });
    }
    for (const [i, example] of method.examples.entries()) {
      const task = example.ref.kind === 'task' ? mapTaskById(example.ref.id) : null;
      const source = task?.number ? [searchSourceName(taskCitation(task))] : [];
      add({ ...common, id:'solution:method:' + method.id + ':' + i, kind:'solution',
        title:'Разбор · ' + (task?.number ? example.context : example.title),
        label:method.title, sources:source, text:[method.title, example.title, example.context, ...[example.text].flat()],
        spoiler:true, target:mapTarget('method', method.id, '#method-body .method-examples > article:nth-of-type(' + (i + 1) + ')') });
    }
  }

  for (const doc of paper.sources) {
    add({id:'source:'+doc.id,kind:doc.type,title:doc.title,label:sourceKinds[doc.type],
      sources:[doc.author,doc.collection],summary:doc.body,text:[doc.cues,doc.example,doc.stage,doc.question],disciplines:searchNodeDisciplines([doc.to]),
      target:{kind:'paper',id:doc.id}});
    if(doc.answer) add({id:'answer:'+doc.id,kind:'solution',title:'Разбор · '+doc.title,spoiler:true,
      text:[doc.answer],disciplines:searchNodeDisciplines([doc.to]),target:{kind:'paper',id:doc.id,answer:true}});
  }
  for (const test of paper.tests){
    const href='control.html#'+test.mode+'/'+test.id;
    add({id:'test:'+test.id,kind:'assessment',title:test.title,label:testKinds[test.mode],sources:[test.sourceName],
      text:test.questions.map(q=>q.prompt),disciplines:searchNodeDisciplines([test.to]),target:urlTarget(href)});
    test.questions.forEach((q,i)=>add({id:'testsolution:'+test.id+':'+i,kind:'solution',title:'Критерии · '+test.title,
      text:[q.criteria],spoiler:true,disciplines:searchNodeDisciplines([test.to]),target:{...urlTarget(href),fragment:'control-feedback-'+i}}));
  }
  return [...documents.values()];
}
