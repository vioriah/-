const practiceStorage = paperKeys.practice;
let practiceDrafts = {};
try {
  const saved = JSON.parse(localStorage.getItem(practiceStorage));
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) practiceDrafts = saved;
} catch {
  // Text fields remain editable for the current visit.
}

function savePracticeDrafts() {
  try {
    localStorage.setItem(practiceStorage, JSON.stringify(practiceDrafts));
  } catch {
    // Keep the draft for the current visit.
  }
}

function sourceForTask(task) { return task.url || ''; }
const exerciseAuthors = taskSources;
function taskCitation(task) {
  return [task.sourceName,task.number ? '№ '+task.number : '',task.page ? 'с. '+task.page : ''].filter(Boolean).join(' · ') || 'Моя задача';
}

function numberedTaskButton(task) {
  const choice = button('practice-option');
  const title = document.createElement('strong');
  title.textContent = task.title;
  const citation = document.createElement('span');
  citation.textContent = taskCitation(task);
  choice.append(title, citation);
  choice.addEventListener('click', () => openPracticeTask(task));
  return choice;
}

function numberedTasksForConcept(id) {
  return numberedExercises.filter(task => task.to === id || task.related.includes(id));
}

function practiceDraft(key) {
  const stored = practiceDrafts[key];
  return stored && typeof stored === 'object' ? stored : (practiceDrafts[key] = {});
}

function practiceField(draft, key, title, placeholder, rows, onChange) {
  const label = document.createElement('label');
  label.className = 'practice-field';
  const text = document.createElement('textarea');
  text.rows = rows;
  text.maxLength = 1500;
  text.placeholder = placeholder;
  text.value = typeof draft[key] === 'string' ? draft[key] : '';
  text.addEventListener('input', () => {
    draft[key] = text.value;
    savePracticeDrafts();
    onChange?.(text.value);
  });
  label.append(title, text);
  return label;
}

function practiceDisclosure(title, draft, key) {
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = title;
  details.append(summary);
  details.dataset.practiceReview = '';
  details.open = draft[key] === true;
  // Save before navigation can replace this disclosure, without waiting for a toggle event.
  summary.addEventListener('click', event => {
    if (!details.isConnected || event.defaultPrevented) return;
    event.preventDefault();
    details.open = !details.open;
    draft[key] = details.open;
    savePracticeDrafts();
  });
  return details;
}

function practiceParagraph(text, className = '') {
  const paragraph = document.createElement('p');
  if (className) paragraph.className = className;
  renderMathText(paragraph, text);
  return paragraph;
}

function practiceConceptLinks(ids, terms = []) {
  const list = document.createElement('ul');
  list.className = 'reading-tags';
  linkArticles(list, [...new Set(ids)], terms);
  return list;
}

function practiceSourceDisclosure(draft, entries, task = null) {
  const source = practiceDisclosure('Источники', draft, 'sources');
  const seen = new Set();
  const taskUrl = task && sourceForTask(task);
  if (taskUrl) {
    source.append(externalLink(task.number ? taskCitation(task) : 'Открыть источник задачи', taskUrl, 'source-link'));
    seen.add(taskUrl);
  }
  for (const [title, pages, excerpt, url, unit = 'с.'] of entries) {
    if (url && seen.has(url)) continue;
    const citation = (typeof title === 'number' ? 'Часть ' + title : title) + (pages ? ' · ' + unit + ' ' + pages : '');
    if (url) {
      seen.add(url);
      const paragraph = document.createElement('p');
      paragraph.append(externalLink(citation, url, 'source-link'));
      if (excerpt) paragraph.append(' ' + excerpt);
      source.append(paragraph);
    } else if (citation) {
      source.append(practiceParagraph(excerpt ? citation + ' · ' + excerpt : citation));
    }
  }
  return source.childElementCount > 1 ? source : null;
}

function practiceGoal(draft) {
  return practiceField(draft, 'goal', 'Учебная цель', 'Какой способ я хочу освоить?', 2);
}

function exerciseMethodBacklinks(id) {
  const element = document.createElement('div');
  element.className = 'method-backlinks';
  fillMethodBacklinks(element, { kind:'task', id }, { kind:'solve', id });
  return element;
}

function buildPractice(task, full = false) {
  const draft = practiceDraft(task.id);
  const section = document.createElement('div');
  section.className = 'practice-work';
  section.append(practiceGoal(draft),
    practiceField(draft, 'attempt', 'Моя проба', 'С чего начать? Запишите ход решения.', full ? 6 : 3));

  const [, , , , needs, terms, , references] = articles[task.to];
  const support = practiceDisclosure('Нужна опора', draft, 'support');
  support.append(practiceConceptLinks(full ? [task.to, ...needs] : needs, terms));
  if (full) {
    support.append(exerciseMethodBacklinks(task.id));
  } else {
    const article = document.createElement('a');
    article.href = '#article';
    article.className = 'source-link';
    article.textContent = 'Определение и связи';
    support.append(article);
  }

  const sources = practiceSourceDisclosure(draft, task.number ? [] : references, task);

  const related = practiceDisclosure('Связанные понятия', draft, 'related');
  const links = [...outgoing.get(task.to), ...incoming.get(task.to)];
  const neighborIds = links.map(edge => edge.from === task.to ? edge.to : edge.from);
  const ids = [...new Set([...(task.related ?? []), ...neighborIds])].slice(0, 5);
  related.append(practiceConceptLinks(ids));
  const neighbors = ids.slice(0, 3).map(id => taskByConcept.get(id)).filter(Boolean);
  if (!full && neighbors.length) {
    const paths = document.createElement('div');
    paths.className = 'practice-paths';
    for (const other of neighbors) {
      const option = button('secondary');
      option.textContent = 'Задача · ' + byId.get(other.to).title;
      option.addEventListener('click', () => openPracticeTask(other));
      paths.append(option);
    }
    related.append(paths);
  }

  const review = practiceDisclosure('Сверить ход решения', draft, 'reviewed');
  review.append(practiceParagraph(task.explanation || 'Сопоставьте свой ответ с определением и условиями задачи.', 'practice-review-answer'),
    practiceParagraph(task.check || 'Назовите решающий шаг. Проверьте, какие условия задачи позволяют его сделать.', 'practice-review-check'),
    practiceField(draft, 'reflection', 'Что удалось освоить?',
      'Как изменился мой способ? В какой другой задаче я его применю?', 3));

  section.append(support);
  if (sources) section.append(sources);
  if (ids.length) section.append(related);
  section.append(review);
  return section;
}

function openPracticeTask(task) {
  if (task) return navigateMap({ kind:'task', id:task.id }, () => showPracticeTask(task));
}

function showPracticeTask(task) {
  const node = byId.get(task.to);
  if ($('practice-catalog').open) $('practice-catalog').close();
  const position = clusterTree?.members.has(node) ? displayPoint(node) : node;
  if (detail !== 'concepts' || !pointInViewport(screenPoint(position), 28)) {
    const relation = outgoing.get(node.id)[0] ?? incoming.get(node.id)[0];
    if (relation && !clusterTree?.members.has(node)) frameConnection('concepts', [relation]);
    else frameView('concepts', [node]);
  }
  setNavigator(topicDomain(node), node.part);
  openTask(task);
  viewport.scrollIntoView({ block: 'nearest' });
  $('inspector').querySelector('.exercise-title').focus({ preventScroll: true });
}

function setArticleTask(id, label) {
  const action = $('article-task');
  action.hidden = !id;
  action.dataset.concept = id ?? '';
  action.textContent = label;
}

function exercisesForRelation(edge) {
  const from = byId.get(edge.from);
  const to = byId.get(edge.to);
  const nearby = [...outgoing.get(to.id), ...incoming.get(to.id)].flatMap(path => [byId.get(path.from), byId.get(path.to)]);
  const transfer = edge.transferPart || nearby.find(node => node.part !== from.part && node.part !== to.part)?.part ||
    groups.parts.find(part => part.part !== from.part && part.part !== to.part)?.part || to.part;
  return [
    edge.studyPrompt || 'Объясните на примере, как понятие «' + from.title + '» связано с понятием «' + to.title + '». Какие условия для этого нужны?',
    transfer,
    edge.transferPrompt || 'Придумайте другую ситуацию для этой связи. Какие данные изменятся и как проверить результат?',
    edge.transferCheck || 'Сопоставьте исходные условия и результат с формулировкой связи.'
  ];
}

function openRelationExercise(edge) {
  if (edge) return navigateMap({ kind:'task', id:'relation:' + edge.id }, () => showRelationExercise(edge));
}

function showRelationExercise(edge) {
  if ($('practice-catalog').open) $('practice-catalog').close();
  focusLine(graphLinksByEdge.concepts.get(edge));
  closePanelOnNarrowScreen('inspector');
  $('article-title').focus({ preventScroll: true });
  $('article').scrollIntoView({ block: 'start' });
}

function relationPracticeSupport(edge, draft, full = false) {
  const support = practiceDisclosure('Нужна опора', draft, 'support');
  const notes = studiedRelationNotes(edge.id);
  const ids = [edge.from, ...(notes?.needs ?? []), ...articles[edge.from][4]];
  support.append(practiceConceptLinks([...new Set(ids)].slice(0, 4)));
  if (full) support.append(exerciseMethodBacklinks('relation:' + edge.id));
  return support;
}

function relationPracticeReview(title, draft, answerKey, reviewedKey, showAnswer) {
  const action = button('secondary');
  action.textContent = title;
  action.disabled = !String(draft[answerKey] ?? '').trim();
  action.hidden = draft[reviewedKey] === true;
  action.addEventListener('click', () => {
    if (!String(draft[answerKey] ?? '').trim()) return;
    draft[reviewedKey] = true;
    savePracticeDrafts();
    action.hidden = true;
    showAnswer();
  });
  return action;
}

function relationPracticeTransfer(draft, part, prompt, check) {
  const region = document.createElement('div');
  region.className = 'practice-work';
  const heading = document.createElement('h3');
  heading.textContent = 'Перенос способа';
  const result = document.createElement('div');
  result.className = 'transfer-result';
  result.hidden = draft.transferReviewed !== true;
  result.append(practiceParagraph(check || 'Проверьте условия и сравните полученное с формулировкой.'),
    practiceField(draft, 'reflection', 'Какой способ перенесён?',
      'Отметьте, что сработало и где этот способ пригодится дальше.', 2));
  const review = relationPracticeReview('Сверить применение', draft, 'transfer', 'transferReviewed', () => {
    result.hidden = false;
    result.querySelector('textarea').focus({ preventScroll:true });
  });
  region.append(heading, practiceParagraph(partTitles[part-1], 'transfer-subject'), practiceParagraph(prompt),
    practiceField(draft, 'transfer', 'Моё применение', 'Покажите, как работает найденный способ.', 3,
      text => { review.disabled = !text.trim(); }), review, result);
  return region;
}

function relationPracticeAlternatives(edge) {
  const alternatives = numberedExercises.filter(task => task.relations.includes(edge.id) ||
    (task.to === edge.from && task.related.includes(edge.to)) ||
    (task.to === edge.to && task.related.includes(edge.from)));
  if (!alternatives.length) return null;
  const list = document.createElement('div');
  list.className = 'numbered-task-list';
  list.append(...alternatives.map(numberedTaskButton));
  return list;
}

function buildFullscreenRelationPractice(edge) {
  const draft = practiceDraft('relation:' + edge.id);
  const [, part, transferQuestion, check] = exercisesForRelation(edge);
  const section = document.createElement('div');
  section.className = 'practice-work';
  const support = relationPracticeSupport(edge, draft, true);
  const related = practiceDisclosure('Связанные понятия', draft, 'related');
  related.append(practiceConceptLinks([edge.from, edge.to]));
  const alternatives = relationPracticeAlternatives(edge);
  if (alternatives) related.append(alternatives);
  const sources = practiceSourceDisclosure(draft, edge.studySources ?? articles[edge.to][7]);

  const solution = document.createElement('div');
  solution.className = 'practice-work';
  solution.hidden = draft.revealed !== true;
  const heading = document.createElement('h3');
  heading.textContent = 'Формулировка и обоснование';
  heading.tabIndex = -1;
  const notes = studiedRelationNotes(edge.id)?.reading;
  solution.append(heading, practiceParagraph(notes?.[1] ?? edge.explanation, 'practice-relation-statement'));
  if (edge.equation) {
    const formula = document.createElement('div');
    formula.className = 'statement-formula';
    renderMath(formula, edge.equation, formulaForRelation(edge));
    solution.append(formula);
  }
  if (notes?.[0]) solution.append(practiceParagraph(notes[0], 'practice-relation-conditions'));
  const steps = notes?.slice(2) ?? [foundationForEdge(edge)];
  if (steps.some(Boolean)) {
    const list = document.createElement('ol');
    list.className = 'practice-relation-proof';
    for (const explanation of steps.filter(Boolean)) {
      const item = document.createElement('li');
      renderMathText(item, explanation);
      list.append(item);
    }
    solution.append(list);
  }
  solution.append(relationPracticeTransfer(draft, part, transferQuestion, check));

  const reveal = relationPracticeReview('Сверить ход решения', draft, 'attempt', 'revealed', () => {
    solution.hidden = false;
    heading.focus({ preventScroll:true });
  });
  section.append(practiceGoal(draft),
    practiceField(draft, 'attempt', 'Моя проба', 'Запишите расчёт, идею или возникшее затруднение.', 6,
      text => { reveal.disabled = !text.trim(); }), support);
  if (sources) section.append(sources);
  section.append(related, reveal, solution);
  return section;
}

function mountRelationPractice(edge, setRevealed) {
  const probe = $('article-study');
  const application = $('article-transfer');
  const draft = practiceDraft('relation:' + edge.id);
  const [question, part, transferQuestion, check] = exercisesForRelation(edge);
  probe.hidden = false;
  probe.replaceChildren();
  application.replaceChildren();
  const heading = document.createElement('h3');
  heading.textContent = 'Задача на связи';
  const reveal = relationPracticeReview('Открыть формулировку', draft, 'attempt', 'revealed', () => {
    application.hidden = false;
    setRevealed(true);
    $('article-definition').focus({ preventScroll:true });
  });
  reveal.className = 'primary';
  const full = solverLaunch('relation:' + edge.id);
  probe.append(heading, practiceParagraph(question), full, practiceGoal(draft),
    practiceField(draft, 'attempt', 'Моя проба', 'Запишите расчёт, идею или возникшее затруднение.', 3,
      text => { reveal.disabled = !text.trim(); }), relationPracticeSupport(edge, draft), reveal);

  const alternatives = relationPracticeAlternatives(edge);
  if (alternatives) {
    const examples = practiceDisclosure('Задачи из сборников', draft, 'related');
    examples.append(alternatives);
    probe.append(examples);
  }

  const actions = document.createElement('div');
  actions.className = 'relation-study-actions';
  const route = button('secondary');
  route.textContent = 'Раздел на карте';
  route.addEventListener('click', () => {
    selectPart(part);
    viewport.scrollIntoView({ block:'nearest' });
  });
  const signal = button('secondary');
  signal.id = 'relation-signal';
  signal.textContent = 'Импульс по связи';
  signal.disabled = edge.weight <= 0 || Boolean(session?.sent.has(edge.id));
  signal.addEventListener('click', () => activateRelation(edge));
  actions.append(route, signal);
  application.append(relationPracticeTransfer(draft, part, transferQuestion, check), actions);
  application.hidden = draft.revealed !== true;
  setRevealed(draft.revealed === true);
}

function setUpPractice() {
  $('article-task').addEventListener('click', event => {
    const task = taskByConcept.get(event.currentTarget.dataset.concept);
    if (task) openPracticeTask(task);
  });
}
