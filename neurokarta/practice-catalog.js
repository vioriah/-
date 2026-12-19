const practiceKinds = new Map([
  ['numbered', 'Задачи из сборников'],
  ['concept', 'Упражнения к понятиям'],
  ['relations', 'Задачи на связях'],
  ['tickets', 'Билеты коллоквиума'],
  ['colloquium', 'Вопросы коллоквиума'],
  ['control', 'Контрольные']
]);

function practiceCatalogEntries() {
  const entries = [];
  for (const task of tasks) {
    const node = byId.get(task.to);
    const numbered = Boolean(task.number);
    entries.push({
      id: task.id,
      kind: numbered ? 'numbered' : 'concept',
      title: markedName(numbered ? {} : node, task.title),
      citation: taskCitation(task),
      sources: [task.source],
      concepts: [node, ...(task.related ?? []).map(id => byId.get(id)).filter(Boolean)],
      description: task.prompt
    });
  }
  for (const edge of edges) {
    entries.push({
      id: 'relation:' + edge.id,
      kind: 'relations',
      title: edge.title,
      citation: connectionCaption(edge),
      sources: ['relations'],
      concepts: [byId.get(edge.from), byId.get(edge.to)],
      description: exercisesForRelation(edge)[0]
    });
  }
  for(const test of paper.tests) entries.push({
    kind:test.mode,title:test.title,citation:test.sourceName || 'Самопроверка',sources:['tests'],
    concepts:[byId.get(test.to)].filter(Boolean),description:test.questions.map(q=>q.prompt).join(' '),
    href:'control.html#'+test.mode+'/'+test.id
  });
  return entries;
}

function renderPracticeCatalogEntry(entry) {
  const card = document.createElement('li');
  card.className = 'practice-catalog-entry';
  const action = entry.href ? document.createElement('a') : button('practice-option');
  action.className = 'practice-option';
  if (entry.href) action.href = entry.href;
  else action.addEventListener('click', () => {
    $('practice-catalog').close();
    openSolver(entry.id);
  });
  const title = document.createElement('strong');
  title.textContent = entry.title;
  const caption = document.createElement('span');
  const section = !entry.href && entry.kind !== 'relations' ? partTitles[entry.concepts[0].part - 1] : '';
  caption.textContent = [entry.citation, section].filter(Boolean).join(' · ');
  action.append(title, caption);
  card.append(action);
  if (entry.pdfs?.length) {
    const sources = document.createElement('div');
    sources.className = 'source-actions';
    for (const [title, href] of entry.pdfs) sources.append(externalLink(title + ' · PDF', href, 'source-link'));
    card.append(sources);
  }
  return card;
}

function setUpPracticeCatalog() {
  const dialog = $('practice-catalog');
  const kinds = $('practice-kind');
  const sources = $('practice-source');
  const parts = $('practice-part');
  const query = $('practice-query');
  const list = $('practice-list');
  const status = $('practice-results-status');
  const sourceNames = new Map(Object.entries({
    ...taskSources,
    tests:'Мои контрольные',
    relations: 'Связи карты'
  }));
  addOption(kinds, 'all', 'Все типы');
  for (const [id, label] of practiceKinds) addOption(kinds, id, label);
  addOption(parts, 'all', 'Все разделы');
  for (const part of groups.parts) addOption(parts, part.part, part.label);

  let entries = [];
  function filterSources() {
    const value = sources.value;
    const available = new Set(entries.filter(entry => kinds.value === 'all' || kinds.value === entry.kind)
      .flatMap(entry => entry.sources));
    sources.replaceChildren();
    addOption(sources, 'all', 'Все источники');
    for (const [key, title] of sourceNames) {
      if (available.has(key)) addOption(sources, key, title);
    }
    sources.value = available.has(value) ? value : 'all';
  }
  function showTasks() {
    const input = searchText(query.value);
    const words = input.split(' ').filter(Boolean);
    const compact = input.replaceAll(' ', '');
    const matching = entries.filter(entry =>
      (kinds.value === 'all' || kinds.value === entry.kind) &&
      (sources.value === 'all' || entry.sources.includes(sources.value)) &&
      (parts.value === 'all' || entry.concepts.some(node => node.part === Number(parts.value))) &&
      (words.every(word => entry.search.includes(word)) || entry.search.replaceAll(' ', '').includes(compact)));
    list.replaceChildren();
    const count = matching.length;
    status.textContent = count
      ? count + ' ' + plural(count, ['материал', 'материала', 'материалов'])
      : entries.length ? 'По этим условиям ничего не найдено.' : 'Задач пока нет. Добавьте упражнение к понятию или создайте контрольную работу.';
    for (const [id, label] of practiceKinds) {
      const sectionEntries = matching.filter(entry => entry.kind === id);
      if (!sectionEntries.length) continue;
      const section = document.createElement('section');
      const heading = document.createElement('h3');
      heading.textContent = label;
      const items = document.createElement('ul');
      items.className = 'practice-list practice-catalog-items';
      items.append(...sectionEntries.map(renderPracticeCatalogEntry));
      section.append(heading, items);
      list.append(section);
    }
  }

  kinds.addEventListener('change', () => {
    filterSources();
    showTasks();
  });
  sources.addEventListener('change', showTasks);
  parts.addEventListener('change', showTasks);
  query.addEventListener('input', showTasks);
  $('practice-btn').addEventListener('click', () => {
    // Rebuild on opening to reflect changes in the connection editor.
    entries = practiceCatalogEntries();
    for (const entry of entries) {
      entry.search = searchText([entry.title, entry.citation, entry.description, practiceKinds.get(entry.kind),
        ...entry.concepts.map(node => node.title), ...entry.sources.map(id => sourceNames.get(id))].join(' '));
    }
    filterSources();
    showTasks();
    dialog.showModal();
  });
}
