const methodEntries = buildMethods();
const methodInputIds = ['method-query', 'method-given', 'method-goal'];
let activeMethod = null;
let methodOrigin = null;
let methodReturnHash = '';

function methodById(id) {
  return methodEntries.find(method => method.id === id);
}

function methodMatches() {
  const stopWords = new Set(['из', 'на', 'по', 'для', 'при', 'или', 'как', 'что', 'дано', 'дана', 'даны', 'нужно', 'надо', 'найти']);
  const significantWords = value => searchText(value).split(/[^\p{L}\p{N}]+/u)
    .filter(word => word.length > 1 && !stopWords.has(word));
  const [query, from, to] = methodInputIds.map(id => significantWords($(id).value));
  function contains(words, text) {
    const available = significantWords(text);
    return words.every(word => available.some(candidate => candidate === word ||
      (word.length >= 5 && candidate.startsWith(word.slice(0, -2)))));
  }
  return methodEntries.map(method => {
    const title = searchText(method.title);
    const phrase = searchText($('method-query').value);
    const indirect = [method.given, method.goal, method.recognize, ...method.keywords].join(' ');
    if (!contains(query, [title, indirect].join(' ')) ||
        !contains(from, method.given) || !contains(to, method.goal)) return null;
    const rank = phrase && title.includes(phrase) ? 3 : phrase && searchText(indirect).includes(phrase) ? 2 : 1;
    return { method, rank };
  }).filter(Boolean).sort((a, b) => b.rank - a.rank).map(({ method }) => method);
}

function methodLink(reference, label, className = 'source-link') {
  const link = document.createElement('a');
  link.className = className;
  link.href = mapHref(reference);
  link.textContent = label;
  link.addEventListener('click', event => {
    if (event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const route = mapLinkKinds.get(reference.kind);
    const target = route?.resolve(reference.id);
    if (!target) return;
    event.preventDefault();
    route.open(target, reference.id);
  });
  return link;
}

function methodAppliesTo(method, reference) {
  const hasExample = (kind, id) => method.examples.some(example => example.ref.kind === kind && example.ref.id === id);
  if (reference.kind === 'concept') return method.concepts.includes(reference.id);
  if (reference.kind === 'relation') return method.relations.includes(reference.id) || hasExample('task', 'relation:' + reference.id);
  if (reference.kind !== 'task') return false;
  return hasExample('task', reference.id) ||
    (reference.id.startsWith('relation:') && method.relations.includes(reference.id.slice('relation:'.length)));
}

function fillMethodBacklinks(container, reference, origin = null) {
  const matching = reference ? methodEntries.filter(method => methodAppliesTo(method, reference)) : [];
  container.hidden = !matching.length;
  container.replaceChildren();
  if (!matching.length) return;
  const label = document.createElement('strong');
  label.textContent = matching.length === 1 ? 'Метод' : 'Методы';
  const list = document.createElement('ul');
  list.className = 'reading-tags';
  for (const method of matching) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'reading-tag reading-tag-link method-backlink';
    button.textContent = '★ ' + method.title;
    button.addEventListener('click', () => openMethod(method, origin));
    item.append(button);
    list.append(item);
  }
  container.append(label, list);
}

function makeMethodBlock(title, content, listTag) {
  const section = document.createElement('section');
  section.className = 'method-block';
  const heading = document.createElement('h4');
  heading.textContent = title;
  section.append(heading);
  const block = document.createElement(listTag ?? 'p');
  if (listTag) for (const text of content) {
    const item = document.createElement('li');
    renderMathText(item, text);
    block.append(item);
  } else renderMathText(block, content);
  section.append(block);
  return section;
}

function updateMethodMatches() {
  const methods = methodMatches();
  $('methods-results').replaceChildren();
  $('method-search-status').textContent = methods.length
    ? methods.length + ' ' + plural(methods.length, ['метод', 'метода', 'методов'])
    : methodEntries.length ? 'Ничего не найдено. Попробуйте изменить формулировку.' : 'Здесь появятся ваши способы решения и примеры.';
  for (const method of methods) {
    const link = methodLink({ kind:'method', id:method.id }, '', 'practice-option method-result');
    const name = document.createElement('strong');
    name.textContent = '★ ' + method.title;
    const description = document.createElement('span');
    description.textContent = method.recognize;
    link.append(name, description);
    $('methods-results').append(link);
  }
}

function methodTaskLabel(reference) {
  const task = mapTaskById(reference.id);
  if (!task) return '';
  if (reference.id.startsWith('relation:')) return 'Задача на связи «' + task.title + '»';
  return task.number ? exerciseAuthors[task.source] + ' № ' + task.number + ' · ' + task.title : task.title;
}

function renderMethod(method) {
  $('method-name').textContent = '★ ' + method.title;
  const returnTo = $('method-return-task');
  returnTo.replaceChildren();
  if (methodOrigin && mapTaskById(methodOrigin.id)) {
    returnTo.append(methodLink(methodOrigin, 'Вернуться к исходной задаче', 'secondary method-link'));
  }

  const sections = document.createElement('div');
  sections.className = 'method-sections';
  sections.append(
    makeMethodBlock('Как распознать', method.recognize),
    makeMethodBlock('Условия', method.conditions, 'ul'),
    makeMethodBlock('Шаги', method.steps, 'ol'),
    makeMethodBlock('Типичная ошибка', method.mistake),
    makeMethodBlock('Где ещё работает', method.transfer),
    makeMethodBlock('Ограничение или контрпример', method.limit)
  );

  const examples = document.createElement('section');
  examples.className = 'method-examples';
  const heading = document.createElement('h4');
  heading.textContent = method.examples.length === 1 ? 'Пример' : 'Примеры';
  examples.append(heading);
  for (const example of method.examples) {
    const block = document.createElement('article');
    const name = document.createElement('h5');
    name.textContent = example.title;
    block.append(name);
    if (example.context) {
      const context = document.createElement('p');
      context.className = 'method-context';
      context.textContent = example.context;
      block.append(context);
    }
    for (const text of Array.isArray(example.text) ? example.text : [example.text]) {
      const paragraph = document.createElement('p');
      renderMathText(paragraph, text);
      block.append(paragraph);
    }
    const label = methodTaskLabel(example.ref);
    if (label) block.append(methodLink(example.ref, 'Открыть задачу · ' + label));
    examples.append(block);
  }

  const related = document.createElement('section');
  related.className = 'method-related';
  const relatedHeading = document.createElement('h4');
  relatedHeading.textContent = 'На карте';
  const list = document.createElement('ul');
  list.className = 'reading-tags';
  for (const id of method.concepts) {
    const node = byId.get(id);
    if (!node) continue;
    const item = document.createElement('li');
    const link = methodLink({ kind:'concept', id }, displayName(node), 'reading-tag reading-tag-link');
    setTone(link, node);
    item.append(link);
    list.append(item);
  }
  const relations = method.relations.map(mapEdgeById).filter(Boolean);
  relations.sort((a, b) => Number(b.kind === 'Метод') - Number(a.kind === 'Метод'));
  for (const edge of relations) {
    const item = document.createElement('li');
    const link = methodLink({ kind:'relation', id:edge.id }, edge.kind + ' · ' + markedName(edge), 'reading-tag reading-tag-link');
    setTone(link, edge.initiative ? edge : byId.get(edge.to));
    item.append(link);
    list.append(item);
  }
  related.append(relatedHeading, list);
  [...sections.children].forEach(block=>{ block.hidden = !block.lastElementChild.textContent.trim(); });
  examples.hidden=!method.examples.length;
  related.hidden=!list.children.length;
  $('method-body').replaceChildren(authorButton('Редактировать метод','methods',method), sections, examples, related);
}

function showMethods(method = null, origin = null, restored = null) {
  const dialog = $('methods-dialog');
  if (restored) methodReturnHash = restored.returnHash ?? '';
  else if (!dialog.open) {
    const hash = window.location.hash;
    methodReturnHash = isMethodsReference(parseMapHref(hash)) ? '' : hash;
  }
  activeMethod = method;
  methodOrigin = origin;
  $('methods-index').hidden = Boolean(method);
  $('method-card').hidden = !method;
  $('methods-all').hidden = !method;
  if (method) renderMethod(method);
  else updateMethodMatches();
  if (!dialog.open) dialog.showModal();
  (method ? $('method-name') : $('method-query')).focus({ preventScroll:true });
  dialog.scrollTop = restored?.scroll ?? 0;
}

function isMethodsReference(reference) {
  return reference?.kind === 'method' || reference?.kind === 'methods';
}

function openMethodsIndex() {
  navigateMap({ kind:'methods', id:'all' }, () => showMethods());
}

function openMethod(method, origin = null) {
  navigateMap({ kind:'method', id:method.id }, () => showMethods(method, origin));
}

function methodsHistoryState() {
  if (!$('methods-dialog').open) return null;
  return {
    id:activeMethod?.id,
    origin:methodOrigin,
    returnHash:methodReturnHash,
    query:methodInputIds.map(id => $(id).value),
    scroll:$('methods-dialog').scrollTop
  };
}

function restoreMethods(state) {
  if (!state) return;
  methodInputIds.forEach((id, i) => { $(id).value = state.query[i] ?? ''; });
  showMethods(methodById(state.id), state.origin, state);
}

function closeMethods() {
  if ($('methods-dialog').open) $('methods-dialog').close();
  activeMethod = null;
  methodOrigin = null;
}

function setUpMethods() {
  registerMapLink('methods', id => id === 'all', openMethodsIndex);
  registerMapLink('method', methodById, method => openMethod(method));
  $('methods-btn').addEventListener('click', openMethodsIndex);
  $('methods-all').addEventListener('click', openMethodsIndex);
  const close = () => {
    const previous = parseMapHref(methodReturnHash);
    if (isSolverReference(previous) && mapTaskById(previous.id)) openSolver(previous.id);
    else navigateMap(null, closeMethods, methodReturnHash);
  };
  $('methods-close').addEventListener('click', close);
  $('methods-dialog').addEventListener('cancel', event => {
    event.preventDefault();
    close();
  });
  for (const id of methodInputIds) {
    $(id).addEventListener('input', updateMethodMatches);
    $(id).addEventListener('keydown', event => {
      if (event.key !== 'Enter' || event.isComposing) return;
      event.preventDefault();
      $('method-search').requestSubmit();
    });
  }
  $('method-search').addEventListener('submit', event => {
    event.preventDefault();
    $('methods-results').firstElementChild?.click();
  });
}
