'use strict';

const $ = (id) => document.getElementById(id);
restoreConnections();
const byId = new Map(nodes.map(node => [node.id, node]));
const outgoing = new Map();
const incoming = new Map();
const relatedArticles = new Map(nodes.map(({ id }) =>
  [id, nodes.filter(node => articles[node.id][4].includes(id)).map(node => node.id)]
));
const viewport = $('viewport');
const canvas = $('canvas');
const ctx = canvas.getContext('2d');
const compactMotion = matchMedia('(prefers-reduced-motion: reduce)');
const fmt = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
const nodeButtons = new Map();
const relationMarkers = new Map();
const taskByConcept = new Map(tasks.map(task => [task.to, task]));
const levelButtons = [...document.querySelectorAll('[data-level]')];
const levelScale = { domains: .42, parts: .57, clusters: .86, concepts: 1 };
const levelsOrder = Object.keys(levelScale);
const levelNames = {
  domains: ['Дисциплина', 'дисциплина', 'дисциплины', 'дисциплин'],
  parts: ['Раздел', 'раздел', 'раздела', 'разделов'],
  clusters: ['Кластер', 'кластер', 'кластера', 'кластеров'],
  concepts: ['Нейрон', 'нейрон', 'нейрона', 'нейронов']
};
const storageKey = paperKeys.layout;
const archivedPositions = {};
const filterButtons = new Map();
const domainButtons = new Map();
const exampleButtons = new Map();
const view = { width: 0, height: 0, dpr: 1, cx: 0, cy: 0, fit: 1, zoom: levelScale.domains, dx: 0, dy: 0, angle: 0, fullView: true, focus: null };
let detail = nodes.length ? 'concepts' : 'domains';
let zoomTarget = null;
let selected = nodes.at(-1)?.id ?? null;
let openExercise = null;
let hovered = null;
let frame = 0;
let positionRevision = 0;
let session = null;
let drag = null;
let draggedId = null;

const glyphs = {};

function topicDomain(node) { return node.subject ?? 'analysis'; }

const groups = {
  domains: activeDomains.map(domain => ({
    ...domain, subject: domain.id, level: 'domains', id: 'domain-' + domain.id,
    members: nodes.filter(node => topicDomain(node) === domain.id)
  })),
  parts: sections.map((section, i) => ({
    ...section,
    id: 'part-' + (i + 1),
    part: i + 1,
    label: partTitles[i], level: 'parts', subject: domains.find(domain => domain.parts.includes(i + 1)).id,
    members: nodes.filter(node => node.part === i + 1)
  })).filter(section => activeParts.has(section.part)),
  clusters: topicGroups.map(([id, title, ids]) => {
    const members = ids.map(id => byId.get(id));
    const part = members[0].part;
    return { ...sections[part - 1], id, title, label: clusterLabels[id] ?? title, part, level:'clusters',
      subject:topicDomain(members[0]), members, initiative:members.every(node => node.initiative) };
  }),
  concepts: nodes
};
const items = Object.values(groups).flat();
const itemById = new Map(items.map(item => [item.id, item]));

function membersOf(item) { return item.members ?? [item]; }

function centerOf(items) {
  const sum = items.reduce(({ x, y }, item) => ({ x: x + item.x, y: y + item.y }), { x: 0, y: 0 });
  return { x: sum.x / items.length, y: sum.y / items.length };
}

function arrangeClusterBases() {
  if (!nodes.length) return;
  const center = centerOf(groups.domains.map(group => centerOf(group.members)));
  for (const { members } of groups.clusters) {
    // The cluster catalog lists the introductory concept first.
    const [base] = members;
    const distance = ({ x, y }) => Math.hypot(x-center.x, y-center.y);
    const nearest = members.reduce((a, b) => distance(a) <= distance(b) ? a : b);
    [base.x, nearest.x] = [nearest.x, base.x];
    [base.y, nearest.y] = [nearest.y, base.y];
  }
}
arrangeClusterBases();
const originalPositions = new Map(nodes.map(({ id, x, y }) => [id, { x, y }]));

const graphMembers = Object.fromEntries(levelsOrder.map(level => [
  level, new Map(groups[level].flatMap(item => membersOf(item).map(node => [node.id, item])))
]));
const graphs = {};
const graphLinksByEdge = {};
const internalLinks = {};

function aggregate(level, relations = edges) {
  const parent = graphMembers[level];
  const bundles = new Map();
  const leaves = [];
  const inside = new Map();
  for (const edge of relations) {
    const origin = parent.get(edge.from);
    const destination = parent.get(edge.to);
    if (origin === destination) {
      inside.set(origin.id, (inside.get(origin.id) ?? 0)+1);
      continue;
    }
    const ordered = origin.id < destination.id;
    const [a,b] = ordered ? [origin,destination] : [destination,origin];
    const key = a.id + ':' + b.id;
    if (!bundles.has(key)) {
      bundles.set(key, { level, from:a, to:b, edges:[], forward:0, reverse:0, lanes:[] });
    }
    const bundle = bundles.get(key);
    bundle.edges.push(edge);
    if (ordered) bundle.forward++;
    else bundle.reverse++;
    if (level === 'concepts') {
      const lane = { level, from:origin, to:destination, edges:[edge], forward:1, reverse:0 };
      bundle.lanes.push(lane);
      leaves.push(lane);
    }
  }
  if (level === 'concepts') {
    for (const { lanes } of bundles.values()) {
      lanes.forEach((link, index) => {
        const sign = link.from.id < link.to.id ? 1 : -1;
        link.lane = (index - (lanes.length-1)/2)*sign;
      });
    }
  }
  const links = level === 'concepts' ? leaves : [...bundles.values()];
  return {
    links,
    index: new Map(links.flatMap(link => link.edges.map(edge => [edge,link]))),
    inside
  };
}

function rebuildGraphIndexes() {
  levelTransition = null;
  for (const node of nodes) {
    outgoing.set(node.id, []);
    incoming.set(node.id, []);
  }
  for (const edge of edges) {
    outgoing.get(edge.from).push(edge);
    incoming.get(edge.to).push(edge);
  }
  for (const level of levelsOrder) {
    const { links, index, inside } = aggregate(level);
    graphs[level] = links;
    graphLinksByEdge[level] = index;
    internalLinks[level] = inside;
  }
}
rebuildGraphIndexes();

function refreshGroupPositions() {
  for (const item of [...groups.domains, ...groups.parts, ...groups.clusters]) {
    Object.assign(item, centerOf(item.members));
  }
}

function restorePositions() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    for (const id of archivedConcepts) {
      const point = saved?.[id];
      if (Number.isFinite(point?.x) && Number.isFinite(point?.y)) archivedPositions[id] = point;
    }
    for (const node of nodes) {
      const point = saved?.[node.id];
      if (Number.isFinite(point?.x) && Number.isFinite(point?.y)) {
        node.x = point.x;
        node.y = point.y;
      }
    }
  } catch {
    // The graph also works when storage is unavailable.
  }
  refreshGroupPositions();
}

function savePositions() {
  const changed = nodes.filter(node => {
    const original = originalPositions.get(node.id);
    return node.x !== original.x || node.y !== original.y;
  });
  $('layout-reset').disabled = changed.length === 0;
  try {
    if (changed.length || Object.keys(archivedPositions).length) {
      localStorage.setItem(storageKey, JSON.stringify({
        ...archivedPositions, ...Object.fromEntries(changed.map(({ id, x, y }) => [id, { x, y }]))
      }));
    } else {
      localStorage.removeItem(storageKey);
    }
  } catch {
    // Keep the in-memory positions for the current session.
  }
}

function resetPositions() {
  setAttractionStrength(0);
  attractionBaseline = null;
  finishRelaxation();
  for (const node of nodes) Object.assign(node, originalPositions.get(node.id));
  refreshGroupPositions();
  savePositions();
  fitGraph(detail);
  $('status').textContent = 'Исходная раскладка восстановлена.';
}

function icon(name) {
  return '<svg aria-hidden="true"><use href="#' + name + '"></use></svg>';
}

const markerColors = {
  initiative: ['151,151,151', '78,78,78'],
  analysis: ['122,148,215', '63,90,146'],
  geometry: ['93,175,139', '39,105,78'],
  mechanics: ['224,144,102', '151,76,50'],
  continuum: ['106,161,194', '56,104,134'],
  differential: ['207,134,162', '144,65,99'],
  applicants: ['156,179,92', '84,112,46'],
  physics: ['224,177,73', '135,96,27'],
  ocean: ['92,173,180', '32,101,109'],
  waves: ['162,112,203', '96,53,132'],
  atmosphere: ['211,108,103', '125,49,48']
};

const analysisMarkerColors = [
  markerColors.analysis, markerColors.geometry, ['161,134,199', '100,68,146'], markerColors.mechanics
];

function markerPalette(item) {
  // Independent initiatives share a grey palette regardless of discipline.
  if (item.initiative) return markerColors.initiative;
  if (item.subject && domainPalette.has(item.subject)) return Object.values(markerColors)[1 + domainPalette.get(item.subject) % 10];
  const subject = item.subject ?? 'analysis';
  if (subject === 'analysis' && item.part) return analysisMarkerColors[item.part - 1] ?? markerColors.analysis;
  return markerColors[subject] ?? markerColors.analysis;
}

function setTone(element, item) {
  const [paint, ink] = markerPalette(item);
  element.style.setProperty('--marker', 'rgb(' + paint + ')');
  element.style.setProperty('--tone', 'rgb(' + ink + ')');
  element.style.setProperty('--rgb', ink);
}

function button(className, label) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = className;
  if (label) element.setAttribute('aria-label', label);
  return element;
}

function plural(n, forms) {
  if (n % 100 >= 11 && n % 100 <= 14) return forms[2];
  return n % 10 === 1 ? forms[0] : n % 10 >= 2 && n % 10 <= 4 ? forms[1] : forms[2];
}


function setUp() {
  [{ id: null, title: 'Вся карта' }, ...activeDomains].forEach(domain => {
    const filter = button('filter');
    const count = domain.id ? nodes.filter(node => topicDomain(node) === domain.id).length : nodes.length;
    filter.innerHTML = (domain.id ? '<i class="section-dot" aria-hidden="true"></i>' : icon('layers')) +
      '<strong>' + escapeLabel(markedName(domain)) + '</strong><span class="count">' + count + '</span>';
    if (domain.id) setTone(filter, { ...domain, subject:domain.id });
    filter.addEventListener('click', () => selectDomain(domain.id));
    $('domain-filters').append(filter);
    domainButtons.set(domain.id, filter);
  });

  groups.parts.forEach(section => {
    const number = section.part;
    const filter = button('filter');
    const count = nodes.filter(node => node.part === number).length;
    filter.innerHTML = '<i class="section-dot" aria-hidden="true"></i><strong>' + escapeLabel(markedName(section)) +
      '</strong><span class="count">' + count + '</span>';
    setTone(filter, section);
    filter.addEventListener('click', () => selectPart(number));
    $('filters').append(filter);
    filterButtons.set(number, filter);
  });

  examples.forEach(example => {
    const element = button('example');
    element.innerHTML = '<span class="example-icon" aria-hidden="true">' + example.icon + '</span><strong>' + escapeLabel(example.label) + '</strong>';
    element.addEventListener('click', () => {
      const node = byId.get(example.id);
      frameView('concepts', [node]);
      setNavigator(topicDomain(node), node.part);
      activate(node.id);
      closePanelOnNarrowScreen('navigation');
    });
    $('examples').append(element);
    exampleButtons.set(example.id, element);
  });


  items.forEach(item => {
    const count = item.members?.length;
    const action = item.members ? 'Раскрыть' : 'Открыть определение';
    const countLabel = count ? ', ' + count + ' ' + plural(count, ['понятие', 'понятия', 'понятий']) : '';
    const name = displayName(item);
    const element = button(item.level === 'domains' ? 'node group domain-node' : item.members ? 'node group' : 'node', name + countLabel + '. ' + action);
    element.title = name + countLabel;
    element.dataset.id = item.id;
    element.classList.toggle('node-initiative', Boolean(item.initiative));
    element.setAttribute('aria-keyshortcuts', 'Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown');
    element.innerHTML = '<span class="node-glyph" aria-hidden="true">' + escapeLabel(item.glyph ?? count ?? '') +
      '</span><span class="node-label" aria-hidden="true" hidden></span>';
    element.querySelector('.node-label').textContent = markedName(item, item.label);
    setTone(element, item);
    element.addEventListener('click', event => {
      if (event.detail && draggedId === item.id) return;
      if (item.members) openGroup(item, event.detail === 0);
      else readConcept(item.id);
    });
    if (!item.members) element.addEventListener('dblclick', () => activate(item.id));
    element.addEventListener('keydown', event => moveWithKeyboard(event, item));
    element.addEventListener('pointerenter', () => {
      hovered = item.id;
      if (detail === 'concepts' && element.querySelector('.node-label').hidden) positionNodes();
      updateClusterLabels();
      requestDraw();
    });
    element.addEventListener('pointerleave', () => {
      if (hovered === item.id) hovered = null;
      updateClusterLabels();
      requestDraw();
    });
    element.addEventListener('focus', () => {
      if (detail === 'concepts') positionNodes();
      updateClusterLabels();
      requestDraw();
    });
    element.addEventListener('blur', () => {
      if (detail === 'concepts') positionNodes();
      updateClusterLabels();
      requestDraw();
    });
    $('node-layer').append(element);
    nodeButtons.set(item.id, element);
  });

  setUpRelationMarkers();
}

function setUpRelationMarkers() {
  for (const element of relationMarkers.values()) element.remove();
  relationMarkers.clear();
  for (const edge of edges) {
    const element = button('task-point', 'Открыть задачу связи «' + edge.title + '»');
    element.title = 'Задача · ' + edge.title;
    element.hidden = true;
    element.addEventListener('click', () => openRelationExercise(edge));
    $('node-layer').append(element);
    relationMarkers.set(edge, element);
  }
}

function refreshLayer() {
  const visibleItems = shownItems();
  const visibleIds = new Set(visibleItems.map(item => item.id));
  nodeButtons.forEach((element, id) => { element.hidden = !visibleIds.has(id); });
  for (const element of relationMarkers.values()) element.hidden = true;
  const [, ...forms] = levelNames[detail];
  const count = visibleItems.length;
  $('stats').textContent = count + ' ' + plural(count, forms);
  $('legend-node').textContent = levelNames[detail][0];
  $('legend-bundle').hidden = detail === 'concepts';
  $('legend-leaf').hidden = detail !== 'concepts';
  for (const item of visibleItems) {
    const hidden = internalLinks[detail].get(item.id);
    const element = nodeButtons.get(item.id);
    if (detail === 'clusters') element.removeAttribute('title');
    else element.title = displayName(item) + (hidden ? ' · внутри ' + relationCount(hidden) : '');
  }
  levelButtons.forEach(element => element.setAttribute('aria-pressed', String(element.dataset.level === detail)));
  updateConnectionPicker();
  updateLineControls();
}

function setDetail(level, temporary = false) {
  if (level === detail) return;
  if (!temporary) {
    finishRelaxation();
    startLevelTransition(detail, level);
  }
  detail = level;
  viewport.dataset.detail = level;
  hovered = null;
  hoveredLink = null;
  viewport.classList.remove('on-connection');
  refreshLayer();
  if (!temporary && (activeEdge || activeBundle)) showInspector();
  syncSignal();
}


function setNavigator(subject, part) {

  domainButtons.forEach((element, key) => element.setAttribute('aria-pressed', String(key === subject)));
  filterButtons.forEach((element, key) => element.setAttribute('aria-pressed', String(key === part)));
}

function selectConcept(id) {
  selected = id;
  updateClusterLabels();
  zoomTarget = null;
  activeEdge = null;
  activeBundle = null;
  openExercise = null;
  if (focusedGraphs && !clusterTree?.members.has(byId.get(id))) {
    setLineFocus();
    if (view.width) positionNodes();
  }
  showInspector();
  syncSignal();
  updateConnectionPicker();
}


function focusGroup(group, level) {
  const ids = new Set(group.members.map(node => node.id));
  const children = groups[level].filter(item => membersOf(item).every(node => ids.has(node.id)));
  frameView(level, children);
  const nearby = shownLinks().filter(link => link.edges.some(edge => ids.has(edge.from) || ids.has(edge.to)));
  if (nearby.some(connectionIsSelected)) return;
  const line = nearby.find(crossesSections) ?? nearby[0];
  if (line) readLine(line, false);
  else selectConcept(group.members[0].id);
}

function selectDomain(id) {
  return navigateMap(id ? { kind:'domain', id } : null, () => showDomain(id));
}

function showDomain(id) {
  setNavigator(id, 0);
  if (id) {
    focusGroup(groups.domains.find(group => group.subject === id), 'parts');
  } else {
    fitGraph('domains');
    if (!shownLinks().some(connectionIsSelected)) readLine(shownLinks()[0], false);
  }
  closePanelOnNarrowScreen('navigation');
}

function selectPart(index) {
  return navigateMap({ kind:'part', id:String(index) }, () => showPart(index));
}

function showPart(index) {
  const group = itemById.get('part-' + index);
  setNavigator(group.subject, index);
  focusGroup(group, 'clusters');
  closePanelOnNarrowScreen('navigation');
}

function openGroup(item, focusChild) {
  if (item.level === 'domains') selectDomain(item.subject);
  else if (item.level === 'parts') selectPart(item.part);
  else navigateMap({ kind:'cluster', id:item.id }, () => {
    setNavigator(item.subject, item.part);
    frameView('concepts', item.members);
    selectConcept(item.members[0].id);
    setLineFocus(null, item);
    positionNodes();
    $('status').textContent = 'Дерево кластера «' + item.title + '».';
    requestDraw();
  });
  if (focusChild) {
    const first = item.members[0];
    const next = groups[detail].find(child => membersOf(child).includes(first));
    nodeButtons.get(next?.id)?.focus({ preventScroll: true });
  }
}

function relationList(links, direction, explain) {
  const list = document.createElement('div');
  list.className = 'relation-list';
  for (const edge of links) {
    const target = byId.get(edge[direction]);
    const link = button('relation');
    setTone(link, target);
    link.title = 'Открыть задачу связи';
    link.innerHTML = '<i class="dot" aria-hidden="true"></i><span class="link-relation-name"></span><span class="weight"></span>';
    link.querySelector('.link-relation-name').textContent = edge.title;
    link.querySelector('.weight').textContent = fmt.format(edge.weight);
    const detailText = document.createElement('small');
    detailText.textContent = displayName(target) + (explain ? ' · ' + edge.kind : '');
    link.append(detailText);
    link.addEventListener('click', () => openRelationExercise(edge));
    list.append(link);
  }
  return list;
}

function openTask(task) {
  setPanel('inspector', true);
  $('inspector-panel').scrollTop = 0;
  if (focusedGraphs && !clusterTree?.members.has(byId.get(task.to))) {
    setLineFocus();
    if (view.width) positionNodes();
  }
  zoomTarget = null;
  activeEdge = null;
  activeBundle = null;
  selected = task.to;
  openExercise = task;
  showInspector();
  syncSignal();
  updateConnectionPicker();
  requestDraw();
}

function exerciseCard(task) {
  const card = document.createElement('section');
  card.className = 'exercise';
  card.setAttribute('aria-label', task.number ? 'Задача из сборника' : 'Упражнение к понятию');

  if (!openExercise) {
    const peek = button('exercise-peek');
    peek.innerHTML = '<i aria-hidden="true"></i><span class="exercise-peek-label"></span>';
    peek.querySelector('.exercise-peek-label').textContent = 'Задача · ' + task.title;
    peek.addEventListener('click', event => {
      openPracticeTask(task);
      if (event.detail === 0) $('task-send').focus({ preventScroll: true });
    });
    card.append(peek);
    return card;
  }

  card.innerHTML =
    '<div class="exercise-head"><span>Упражнение к понятию</span><button type="button" class="exercise-close" aria-label="Свернуть задачу">' + icon('close') + '</button></div>' +
    '<h3 class="exercise-title" tabindex="-1"></h3><p class="exercise-prompt"></p>' +
    '<p class="exercise-source"></p>' +
    '<button type="button" id="task-send" class="exercise-send">' + icon('pulse') + 'Подать сигнал</button>';
  card.querySelector('.exercise-title').textContent = task.title;
  card.querySelector('.exercise-head span').textContent = task.number ? 'Задача из сборника' : 'Упражнение к понятию';
  renderMathText(card.querySelector('.exercise-prompt'), task.prompt);
  const citation = card.querySelector('.exercise-source');
  if (task.number && task.notes) citation.append(externalLink(taskCitation(task), task.notes, 'source-link'));
  else citation.textContent = taskCitation(task);
  const methods = document.createElement('div');
  methods.className = 'method-backlinks';
  const taskRef = { kind:'task', id:task.id };
  fillMethodBacklinks(methods, taskRef, taskRef);
  card.querySelector('#task-send').before(solverLaunch(task.id), methods, buildPractice(task));
  card.querySelector('.exercise-close').addEventListener('click', () => {
    readConcept(task.to);
    $('inspector').querySelector('.exercise-peek').focus({ preventScroll: true });
    requestDraw();
  });
  card.querySelector('#task-send').addEventListener('click', () => deliverTask(task));
  return card;
}

function showInspector() {
  if (activeBundle) {
    showBundleInspector(activeBundle);
    return;
  }
  if (activeEdge) {
    showConnectionInspector(activeEdge);
    return;
  }
  if (!selected) return;
  $('inspector-heading').textContent = 'Выбранное понятие';
  const node = byId.get(selected);
  const links = outgoing.get(selected);
  const sources = incoming.get(selected);
  const element = $('inspector');
  element.innerHTML =
    '<span class="concept-type"></span><h3 class="concept-title"></h3>' +
    '<div class="inspector-definition"><span class="definition-label">Определение</span><p class="concept-text"></p></div>' +
    '<div class="formula"></div><details class="math-summary"><summary>Математическая основа</summary><p></p></details><div class="ref">' + icon('book') + '<span></span></div>' +
    '<div class="quick-source"></div><a class="article-link" href="#article">Читать статью о понятии</a>' +
    '<div class="signal"><div class="signal-top"><span>Активация</span><span class="signal-state" id="signal-state"></span></div>' +
    '<div class="meter" aria-hidden="true"><span id="meter-fill"></span></div>' +
    '<div class="meter-label"><span id="charge"></span><span>порог 1</span></div></div>' +
    '<div class="relations"><h3>Передаёт сигнал <span>' + links.length + '</span></h3></div>';
  setTone(element, node);
  element.querySelector('.concept-type').textContent = node.subject ? partTitles[node.part - 1] : 'Часть ' + node.part;
  element.querySelector('.concept-title').textContent = displayName(node);
  element.querySelector('.concept-text').textContent = mathNotation(node.description);
  renderMath(element.querySelector('.formula'), node.formula, conceptLatex[node.id], { kind:'concept', id:node.id });
  element.querySelector('.math-summary p').textContent = mathNotation(conceptFoundations[node.id][0]);
  element.querySelector('.ref').hidden = true;
  element.querySelector('.formula').hidden = !node.formula;
  element.querySelector('.math-summary').hidden = !node.basis;
  element.querySelector('.inspector-definition').hidden = !node.description;
  renderMathText(element.querySelector('.concept-text'), node.description);
  const quick = element.querySelector('.quick-source');
  quick.append(authorButton('Редактировать понятие','topics', node),authorButton('Добавить задачу','tasks'));
  const task = openExercise ?? taskByConcept.get(selected);
  if(task) element.prepend(exerciseCard(task));
  const relations = element.querySelector('.relations');
  if (links.length) {
    relations.append(relationList(links, 'to', false));
  } else {
    relations.insertAdjacentHTML('beforeend', '<p class="no-links">Конец ветви</p>');
  }
  if (sources.length) {
    const details = document.createElement('details');
    details.className = 'incoming';
    details.innerHTML = '<summary>Входы от понятий · ' + sources.length + '</summary>';
    details.append(relationList(sources, 'from', true));
    relations.append(details);
  }
  showArticle(node);
}



function syncSignal() {
  const active = session?.fired.has(selected);
  const value = session?.levels.get(selected) ?? 0;
  const state = $('signal-state');
  if (state) {
    state.textContent = active ? 'Сработал' : value > 0 ? 'Ниже порога' : 'В ожидании';
    state.classList.toggle('on', Boolean(active));
    $('charge').textContent = 'Σ = ' + fmt.format(value);
    $('meter-fill').style.width = Math.min(value, 1) * 100 + '%';
  }
  nodeButtons.forEach((element, id) => {
    const item = itemById.get(id);
    element.classList.toggle('selected', !activeEdge && !activeBundle && id === selected);
    element.classList.toggle('endpoint', Boolean(activeEdge && (activeEdge.from === id || activeEdge.to === id)));
    element.classList.toggle('fired', isFired(item));
    if (!item.members) element.setAttribute('aria-pressed', String(!activeEdge && !activeBundle && id === selected));
  });
  for (const [edge, element] of relationMarkers) {
    const current = edge === activeEdge;
    element.setAttribute('aria-pressed', String(current));
    element.classList.toggle('sent', Boolean(session?.traced.has(edge)));
    element.classList.toggle('attached', current);
  }
  const relationSend = $('relation-signal');
  if (relationSend && activeEdge) {
    relationSend.disabled = activeEdge.weight <= 0 || Boolean(session?.sent.has(activeEdge.id));
  }
  const taskSend = $('task-send');
  if (taskSend) {
    const task = openExercise;
    const sent = session?.sent.has(task.id);
    const received = session?.traced.has(task);
    taskSend.disabled = Boolean(sent);
    const label = received ? 'Сигнал получен' : sent ? 'Сигнал идёт' : 'Подать сигнал · +' + fmt.format(task.weight);
    if (taskSend.textContent !== label) taskSend.innerHTML = icon('pulse') + label;
  }
  exampleButtons.forEach((element, id) => element.classList.toggle('current', session?.source === id));
}

function isFired(item) {
  return Boolean(session && membersOf(item).some(node => session.fired.has(node.id)));
}


function signalOutputs(id) { return outgoing.get(id).filter(edge => edge.weight > 0); }

function startSession(source) {
  return {
    source,
    active: source ? signalOutputs(source) : [],
    waiting: [],
    start: performance.now(),
    fired: new Set(source ? [source] : []),
    levels: new Map(source ? [[source, 1]] : []),
    traced: new Set(),
    sent: new Set()
  };
}

function activate(id) {
  session = startSession(id);
  selectConcept(id);
  if (!session.active.length) {
    $('status').textContent = 'Сработал один нейрон. Это конец ветви.';
  } else {
    $('status').textContent = 'Источник импульса — ' + byId.get(id).label + '.';
  }
  if (compactMotion.matches) applyWaves(Infinity);
  requestDraw();
}

function deliverTask(task) {
  if (!session) session = startSession(null);
  if (session.sent.has(task.id)) return;
  session.sent.add(task.id);
  if (session.active.length) {
    session.waiting.push(task);
  } else {
    session.active = [task];
    session.start = performance.now();
  }
  if (detail !== 'concepts') {
    frameView('concepts', [byId.get(task.to)]);
  }
  if (matchMedia('(max-width: 720px)').matches) viewport.scrollIntoView({ block: 'nearest' });
  $('status').textContent = 'Сигнал от задачи «' + task.title + '» направлен к понятию.';
  syncSignal();
  if (compactMotion.matches) applyWaves(Infinity);
  requestDraw();
}

function activateRelation(edge) {
  if (edge.weight <= 0) return;
  session = startSession(edge.from);
  session.active = [edge];
  session.sent.add(edge.id);
  $('status').textContent = 'Импульс идёт по связи «' + edge.title + '».';
  syncSignal();
  if (compactMotion.matches) applyWaves(Infinity);
  requestDraw();
}

const stepDuration = 635;
function applyWaves(elapsed) {
  if (!session?.active.length || elapsed < stepDuration) return;
  let remaining = elapsed;
  while (session.active.length && remaining >= stepDuration) {
    const touched = new Set();
    for (const edge of session.active) {
      session.levels.set(edge.to, (session.levels.get(edge.to) ?? 0) + edge.weight);
      session.traced.add(edge);
      touched.add(edge.to);
    }
    const fired = [...touched].filter(id => !session.fired.has(id) && session.levels.get(id) >= 1 - 1e-9);
    fired.forEach(id => session.fired.add(id));
    session.active = [...fired.flatMap(signalOutputs), ...session.waiting];
    session.waiting = [];
    session.start += stepDuration;
    remaining -= stepDuration;
  }
  syncSignal();
  if (!session.active.length) {
    const total = session.fired.size;
    $('status').textContent = 'Сработало ' + total + ' ' + plural(total, ['нейрон', 'нейрона', 'нейронов']) + ' во всей сети.';
  }
}

function reset() {
  session = null;
  $('status').textContent = 'Импульс сброшен.';
  syncSignal();
  requestDraw();
}




function fitGraph(level = detail) {
  frameView(level, groups[level]);
}

function cameraBounds(level, items) {
  const minX = Math.min(...items.map(node => node.x));
  const maxX = Math.max(...items.map(node => node.x));
  const minY = Math.min(...items.map(node => node.y));
  const maxY = Math.max(...items.map(node => node.y));
  const [padX, padY] = {
    domains: [465,390], parts: [255,225], clusters: [190,168], concepts: [165,145]
  }[level];
  const width = level === 'domains' && view.width < 560 ? Math.max(1, view.width-45) : view.width;
  const fit = Math.min(width / (maxX - minX + padX), view.height / (maxY - minY + padY), 1.36);
  return { fit, x: (minX+maxX)/2, y: (minY+maxY)/2+8 };
}

function frameView(level, items) {
  hideStudyArrows();
  if (!view.width || !view.height || !items.length) return;
  finishRelaxation();
  if (focusedGraphs) setLineFocus();
  const bounds = cameraBounds(level, items);
  view.cx = bounds.x;
  view.cy = bounds.y;
  view.zoom = levelScale[level];
  view.fit = bounds.fit / view.zoom;
  view.fullView = items === groups[level];
  view.angle = 0;
  view.focus = null;
  zoomTarget = null;
  view.dx = 0;
  view.dy = 0;
  setDetail(level);
  positionNodes();
  queueRelaxation();
  requestDraw();
}

function frameConnection(level, relations, zoom = levelScale[level]) {
  hideStudyArrows();
  const parents = graphMembers[level];
  const pairs = relations.map(edge => [parents.get(edge.from), parents.get(edge.to)]).filter(([a, b]) => a !== b);
  if (!view.width || !view.height || !pairs.length) return false;
  const [from, to] = pairs[0];
  const angle = -Math.atan2(to.y-from.y, to.x-from.x);
  const endpoints = [...new Set(pairs.flat())];
  const points = endpoints.map(item => rotatePoint(item.x, item.y, angle));
  const left = Math.min(...points.map(point => point.x));
  const right = Math.max(...points.map(point => point.x));
  const top = Math.min(...points.map(point => point.y));
  const bottom = Math.max(...points.map(point => point.y));
  const origin = rotatePoint((left+right)/2, (top+bottom)/2, -angle);
  const size = Math.max(...endpoints.map(radius));
  const fit = Math.min(
    view.width * .86 / Math.max(right-left, 2*size),
    view.height * .73 / Math.max(bottom-top, 2*size),
    view.width / Math.max(1, right-left+2.6*size)
  );
  finishRelaxation();
  Object.assign(view, {
    cx: origin.x, cy: origin.y, fit: fit / zoom, zoom, dx: 0, dy: 0, angle, fullView: false, focus: relations
  });
  zoomTarget = relations;
  setDetail(level);
  positionNodes();
  requestDraw();
  return true;
}

function resizeGraph() {
  const { width, height } = viewport.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  if (width === view.width && height === view.height && dpr === view.dpr) return;
  const initial = !view.width || !view.height;
  Object.assign(view, { width, height, dpr });
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  if (initial || view.fullView) {
    const target = zoomTarget;
    fitGraph(detail);
    zoomTarget = target;
  } else if (view.focus) frameConnection(detail, view.focus, view.zoom);
  else {
    positionNodes();
    requestDraw();
  }
}

function scale() { return view.fit * view.zoom; }

function radius(item) {
  if (item.level === 'domains') return 83;
  if (item.members) return item.level === 'parts' ? 48 : 27;
  return ['limit', 'jac', 'fourier', 'lebesgue'].includes(item.id) ? 16 : (item.id.length % 3 + 11);
}

function screenRadius(item) {
  const narrow = view.width < 530;
  if (item.level === 'domains') return narrow ? 12 : 22;
  if (item.level === 'parts') return narrow ? 11 : 15;
  if (item.level === 'clusters') return 9;
  return nodes.length<18 ? 13 : 8;
}

function positionNodes() {
  positionRevision++;
  viewport.classList.toggle('cluster-tree', Boolean(clusterTree));
  arrangeFocus();
  const neighbors = shownFocus()?.neighbors;
  const positions = new Map(shownItems().map(item => [item, screenPoint(displayPoint(item))]));
  for (const [item, { x, y }] of positions) {
    const element = nodeButtons.get(item.id);
    const peripheral = neighbors?.has(item) ?? false;
    const r = screenRadius(item);
    element.classList.toggle('context-node', peripheral);
    element.classList.toggle('tree-root', clusterTree?.depth.get(item) === 0);
    element.style.left = x + 'px';
    element.style.top = y + 'px';
    element.classList.toggle('outside', !pointInViewport({ x, y }));
    element.tabIndex = x >= 9 && x <= view.width-9 && y >= 9 && y <= view.height-9 ? 0 : -1;
    element.style.setProperty('--hit', Math.max(30, r * 2 + 10) + 'px');
    element.style.setProperty('--glyph', Math.max(9, r + 1) + 'px');
    const domain = item.level === 'domains';
    const labelSize = domain ? (view.width < 360 ? 13 : view.width < 530 ? 14 : 18) : 14;
    const multilineDomain = item.subject === 'differential' || item.subject === 'continuum';
    const labelWidth = domain ? (view.width < 530 ? (multilineDomain ? 112 : 141) : 192)
      : Math.min(166, view.width * .43);
    element.style.setProperty('--label', labelSize + 'px');
    element.style.setProperty('--label-width', labelWidth + 'px');
  }
  placeMapLabels(positions);
  positionTasks(positions);
}

function pointInViewport({ x, y }, inset = 0) {
  return x >= inset && x <= view.width-inset && y >= inset && y <= view.height-inset;
}

function positionTasks(positions) {
  for (const marker of relationMarkers.values()) marker.hidden = true;
  const placed = [];
  if (detail === 'concepts' && !studyCamera) {
    const links = primaryLinks().filter(link =>
      pointInViewport(positions.get(link.from)) && pointInViewport(positions.get(link.to)));
    const visible = focusedGraphs
      ? new Set(links.flatMap(link => [link.from, link.to])).size
      : [...positions.values()].filter(point => pointInViewport(point)).length;
    if (visible >= 2 && visible <= 8) {
      for (const link of links) {
        const path = connectionPath(link);
        const marker = relationMarkers.get(link.edges[0]);
        if (!marker) continue;
        const point = [.58,.45,.69,.33].map(fraction => screenPoint(atDistance(path, fraction)))
          .find(p => pointInViewport(p, 15) && placed.every(q => Math.hypot(p.x-q.x, p.y-q.y) >= 24) &&
            mapLabelBoxes.every(box => !overlaps(box, { left:p.x-8, right:p.x+8, top:p.y-8, bottom:p.y+8 })));
        if (!point) continue;
        marker.style.left = point.x + 'px';
        marker.style.top = point.y + 'px';
        marker.hidden = false;
        placed.push(point);
      }
    }
  }
  $('legend-task').hidden = placed.length === 0;
}

function detailForZoom(zoom) {
  return zoom < .49 ? 'domains' : zoom < .7 ? 'parts' : zoom < .97 ? 'clusters' : 'concepts';
}

function changeZoom(value, x = view.width / 2, y = view.height / 2, line = null) {
  const old = view.zoom;
  const overviewFit = cameraBounds('domains', groups.domains).fit;
  const minimum = Math.min(.27, .72 * overviewFit / view.fit);
  const next = Math.max(minimum, Math.min(5.5, value));
  if (old === next) return;
  const level = studyCamera ? 'concepts' : detailForZoom(next);
  if (clusterTree && level !== detail) {
    const items = [...new Set([...clusterTree.members].map(node => graphMembers[level].get(node.id)))];
    frameView(level, items);
    return;
  }
  if (focusedGraphs && !clusterTree && !primaryLinks(level).length) return;
  const relations = clusterTree ? null : line?.edges ?? zoomTarget;
  if (next > old && relations && frameConnection(level, relations, next)) return;
  const ratio = next / old;
  view.zoom = next;
  view.fullView = false;
  view.focus = null;
  view.dx = x - view.width / 2 - (x - view.width / 2 - view.dx) * ratio;
  view.dy = y - view.height / 2 - (y - view.height / 2 - view.dy) * ratio;
  const previous = detail;
  setDetail(level);
  positionNodes();
  if (previous !== level) queueRelaxation();
  requestDraw();
}

function rgba(item, strength, ink = false) {
  return 'rgba(' + markerPalette(item)[Number(ink)] + ',' + strength + ')';
}

function point(x, y, angle, distance) {
  return { x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance };
}


function cubic(curve, t) {
  const u = 1 - t;
  const a = u ** 3;
  const b = 3 * u ** 2 * t;
  const c = 3 * u * t ** 2;
  const d = t ** 3;
  return { x: a * curve.a.x + b * curve.b.x + c * curve.c.x + d * curve.d.x,
    y: a * curve.a.y + b * curve.b.y + c * curve.c.y + d * curve.d.y };
}



function drawEdge(link, step, progress) {
  const path = connectionPath(link);
  const { segments, from, to } = path;
  const a = segments[0].a;
  const d = segments.at(-1).d;
  const grouped = detail !== 'concepts';
  const focus = [from.id, to.id].includes(hovered) || [from.id, to.id].includes(selected);
  const moving = progress === undefined ? [] : link.edges.filter(edge => step.has(edge));
  const traced = session && link.edges.some(edge => session.traced.has(edge));
  const chosen = connectionIsSelected(link) || hoveredLink === link;
  const bridge = crossesSections(link);
  const highlighted = chosen || moving.length || traced || focus || (bridgeFocus && bridge);
  const primary = shownFocus() && !link.context;
  let intensity = grouped ? .67 : (bridge ? .58 : .49);
  if (primary) intensity = Math.max(intensity,.72);
  if (view.focus && !focusedGraphs && !highlighted) intensity *= .55;
  if (bridgeFocus) intensity = bridge ? .89 : .12;
  if (focus) intensity = Math.max(intensity, .64);
  if (traced) intensity = Math.max(intensity, .68);
  if (moving.length) intensity = Math.max(intensity, .86);
  if (chosen) intensity = .99;
  if (link.context) intensity *= chosen || moving.length ? .82 : .65;
  const width = visibleLinkWidth(link) / scale();
  const gradient = ctx.createLinearGradient(a.x, a.y, d.x, d.y);
  const initiativeTone = link.edges.every(edge => edge.initiative) ? { initiative:true } : null;
  gradient.addColorStop(0, rgba(initiativeTone ?? from, intensity * .90));
  gradient.addColorStop(1, rgba(initiativeTone ?? to, intensity));
  tracePath(segments);
  ctx.strokeStyle = gradient;
  ctx.lineWidth = width + (chosen ? 1.6 / scale() : 0);
  ctx.stroke();

  if ((grouped || highlighted || primary) && path.distance * scale() > 34) {
    const directions = link.forward && link.reverse ? [true,false] : [Boolean(link.forward)];
    for (const forward of directions) {
      const end = atDistance(path, forward ? .79 : .21);
      const previous = atDistance(path, forward ? .75 : .25);
      const angle = Math.atan2(end.y-previous.y, end.x-previous.x);
      const size = (grouped ? 9 : 6) / Math.max(.56, scale());
      const left = point(end.x, end.y, angle+2.67, size);
      const right = point(end.x, end.y, angle-2.67, size);
      ctx.beginPath();
      ctx.moveTo(left.x, left.y);
      ctx.lineTo(end.x, end.y);
      ctx.lineTo(right.x, right.y);
      ctx.strokeStyle = rgba(initiativeTone ?? (forward ? to : from), Math.min(.82, intensity + .05), true);
      ctx.lineWidth = (grouped ? 1.35 : 1.05) / scale();
      ctx.stroke();
    }
  }

  if (moving.length) {
    const active = new Set(moving.map(edge => graphMembers[detail].get(edge.from) === from));
    for (const forward of active) {
      drawPulse(t => atDistance(path, forward ? t : 1-t), progress, forward ? to : from, Math.max(3.4, 3.1/scale()));
    }
  }
}

function drawPulse(pointOnLine, progress, tone, r) {
  const position = pointOnLine(progress);
  const trail = pointOnLine(Math.max(0, progress - .072));
  ctx.beginPath();
  ctx.moveTo(trail.x, trail.y);
  ctx.lineTo(position.x, position.y);
  ctx.lineWidth = r * .76;
  ctx.strokeStyle = rgba(tone, .7);
  ctx.stroke();
  ctx.fillStyle = '#db9d37';
  ctx.beginPath();
  ctx.arc(position.x, position.y, r, 0, 2 * Math.PI);
  ctx.fill();
}

function drawMarkerNode(item, emphasized) {
  const { x, y } = displayPoint(item);
  const r = displayRadius(item);
  const phase = (item.id.charCodeAt(0) + item.id.length * 3) % 17;
  const paint = rgba(item, 1);
  ctx.fillStyle = emphasized ? paint : 'color-mix(in srgb, ' + paint + ' 72%, #fffdf5)';

  // The fixed variations give each painted circle a slightly uneven edge.
  ctx.beginPath();
  for (let i = 0; i < 36; i++) {
    const angle = i / 36 * Math.PI * 2;
    const wobble = 1 + .04 * Math.sin(angle * 3 + phase) +
      .02 * Math.cos(angle * 5 - phase) + .012 * Math.sin(angle * 11 + phase);
    const px = x + Math.cos(angle) * r * wobble;
    const py = y + Math.sin(angle) * r * wobble * .97;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawNeuron(node) {
  const focus = (!activeEdge && node.id === selected) || node.id === hovered ||
    activeEdge?.from === node.id || activeEdge?.to === node.id;
  drawMarkerNode(node, focus || isFired(node));
}

function drawGroup(item) {
  const focus = item.id === hovered || Boolean(activeEdge &&
    membersOf(item).some(node => node.id === activeEdge.from || node.id === activeEdge.to));
  drawMarkerNode(item, focus || isFired(item));
}

function render(now) {
  frame = 0;
  if (!view.width || !view.height) return;
  if (relaxation && !drag && !studyCamera) {
    relaxLayout();
    if (relaxation) requestDraw();
  }
  if (clusterLabelsDirty) positionNodes();
  const k = scale();
  let step;
  let progress;
  if (session) {
    const elapsed = Math.max(0, now - session.start);
    applyWaves(elapsed);
    if (session.active.length && !compactMotion.matches) {
      step = new Set(session.active);
      progress = Math.min(1, Math.max(0, (now - session.start) / stepDuration));
      requestDraw();
    }
  }

  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  ctx.clearRect(0, 0, view.width, view.height);
  ctx.save();
  ctx.translate(view.width / 2 + view.dx, view.height / 2 + view.dy);
  ctx.scale(k, k);
  ctx.rotate(view.angle);
  ctx.translate(-view.cx, -view.cy);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const focus = shownFocus();
  if (focus) {
    for (const link of focus.context.links) drawEdge(link, step, progress);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = '#000';
    for (const link of focus.primary.links) {
      tracePath(connectionPath(link).segments);
      ctx.lineWidth = (linkWidth(link)+8)/k;
      ctx.stroke();
    }
    ctx.restore();
  }
  const transitioning = drawLevelTransition(now);
  if (!transitioning) {
    ctx.save();
    if (studyCamera) ctx.globalAlpha = .08;
    primaryLinks().forEach(link => drawEdge(link, step, progress));
    ctx.restore();
  }
  for (const item of shownItems()) {
    if (item.members) drawGroup(item);
    else drawNeuron(item);
  }
  ctx.restore();
  drawStudyOverlay();
  showConnectionLabel();
  updateFormulaPreviewPosition();
}

function requestDraw() {
  if (!frame) frame = requestAnimationFrame(render);
}


viewport.addEventListener('wheel', event => {
  if(!nodes.length) return;
  event.preventDefault();
  if (drag) return;
  const rect = viewport.getBoundingClientRect();
  const multiplier = event.deltaY < 0 ? 1.14 : 1 / 1.14;
  const node = itemById.get(event.target.closest('.node')?.dataset.id);
  if (node?.level === 'clusters' && detailForZoom(view.zoom * multiplier) === 'concepts') {
    openGroup(node);
    return;
  }
  const line = !studyCamera && event.deltaY < 0 && !view.focus && !clusterTree && !event.target.closest('button, a')
    ? hitConnection(event.clientX, event.clientY) : null;
  if (line && !connectionIsSelected(line)) readLine(line, false);
  changeZoom(view.zoom * multiplier, event.clientX - rect.left, event.clientY - rect.top, line);
}, { passive: false });

function positionsOf(item) {
  return membersOf(item).map(node => ({ node, x: node.x, y: node.y }));
}

function moveItems(positions, dx, dy) {
  for (const { node, x, y } of positions) {
    node.x = x + dx;
    node.y = y + dy;
  }
  refreshGroupPositions();
  positionNodes();
  requestDraw();
}

function moveStudyItem(camera, item, x, y) {
  camera.positions.set(item.id, { x, y });
  positionNodes();
  requestDraw();
}

function moveWithKeyboard(event, item) {
  const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const direction = directions[event.key];
  if (!event.shiftKey || !direction) return;
  event.preventDefault();
  const step = 16 / scale();
  const movement = rotatePoint(direction[0] * step, direction[1] * step, -view.angle);
  if (studyCamera) {
    const { x, y } = displayPoint(item);
    moveStudyItem(studyCamera, item, x + movement.x, y + movement.y);
    return;
  }
  finishRelaxation();
  const current = screenPoint(displayPoint(item));
  rememberDisplayPosition(item, current.x+direction[0]*16, current.y+direction[1]*16);
  moveItems(positionsOf(item), movement.x, movement.y);
  savePositions();
  queueRelaxation(true);
}

viewport.addEventListener('pointerdown', event => {
  if (!nodes.length || event.button !== 0 || drag || event.target.closest('.formula-link')) return;
  levelTransition = null;
  const element = event.target.closest('button');
  const item = itemById.get(element?.dataset.id);
  draggedId = null;
  if (element && !item) return;
  const position = item ? displayPoint(item) : null;
  drag = {
    id: event.pointerId, item, element, x: event.clientX, y: event.clientY,
    dx: view.dx, dy: view.dy, scale: scale(), angle: view.angle, study: studyCamera,
    positions: item && !studyCamera ? positionsOf(item) : null,
    studyPosition: studyCamera && position ? { x: position.x, y: position.y } : null,
    displayed: position && !studyCamera ? screenPoint(position) : null,
    link: item || studyCamera ? null : hitConnection(event.clientX, event.clientY), moved: false
  };
  if (!item) viewport.setPointerCapture(event.pointerId);
});

viewport.addEventListener('pointermove', event => {
  if (!drag) {
    const next = studyCamera || event.target.closest('button') ? null : equationLinkAt(event.target) ??
      hitConnection(event.clientX, event.clientY) ??
      (nearHoveredFormula(event.clientX, event.clientY) ? hoveredLink : null);
    if (next !== hoveredLink) {
      hoveredLink = next;
      updateClusterLabels();
      viewport.classList.toggle('on-connection', Boolean(next));
      requestDraw();
    }
    return;
  }
  if (drag.id !== event.pointerId) return;
  if (drag.study !== studyCamera) {
    endDrag(event);
    return;
  }
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!drag.moved) {
    if (Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    if (drag.item) {
      if (!drag.study) finishRelaxation();
      draggedId = drag.item.id;
      drag.element.classList.add('grabbed');
      viewport.setPointerCapture(event.pointerId);
    }
    viewport.classList.add('dragging');
  }
  if (drag.item) {
    const movement = rotatePoint(dx / drag.scale, dy / drag.scale, -drag.angle);
    if (drag.study) {
      const { x, y } = drag.studyPosition;
      moveStudyItem(drag.study, drag.item, x + movement.x, y + movement.y);
    } else {
      rememberDisplayPosition(drag.item, drag.displayed.x+dx, drag.displayed.y+dy);
      moveItems(drag.positions, movement.x, movement.y);
    }
  } else {
    view.fullView = false;
    view.focus = null;
    zoomTarget = null;
    view.dx = drag.dx + dx;
    view.dy = drag.dy + dy;
    positionNodes();
    requestDraw();
  }
});


function endDrag(event) {
  if (drag?.id !== event.pointerId) return;
  const { item, moved, element, link, study } = drag;
  drag = null;
  viewport.classList.remove('dragging');
  if (item && moved) {
    element.classList.remove('grabbed');
    if (!study) {
      savePositions();
      queueRelaxation(true);
    }
  }
  if (!moved && link && event.type === 'pointerup') focusLine(link);
  requestDraw();
}

viewport.addEventListener('pointerleave', () => {
  hoveredLink = null;
  updateClusterLabels();
  viewport.classList.remove('on-connection');
  requestDraw();
});

window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);
viewport.addEventListener('lostpointercapture', event => {
  if (event.target === viewport) endDrag(event);
});

levelButtons.forEach(element => {
  element.addEventListener('click', () => {
    const level = element.dataset.level;
    if (detail === level) return;
    if (level === 'domains') selectDomain(null);
    else fitGraph(level);
  });
});
$('run').addEventListener('click', () => activate(selected));
$('reset').addEventListener('click', reset);
$('layout-reset').addEventListener('click', () => {
  hideStudyArrows();
  resetPositions();
});
$('zoom-in').addEventListener('click', () => changeZoom(view.zoom * 1.25));
$('zoom-out').addEventListener('click', () => changeZoom(view.zoom / 1.25));
$('fit').addEventListener('click', () => {
  if (studyCamera) frameStudyArrows();
  else fitGraph(detail);
});
$('show-all-links').addEventListener('click', () => {
  hideStudyArrows();
  fitGraph(detail);
  $('status').textContent = 'Показаны все связи текущего уровня.';
  $('fit').focus({ preventScroll: true });
});
$('open-line-task').addEventListener('click', () => {
  if (activeEdge) openRelationExercise(activeEdge);
});
$('help-btn').addEventListener('click', () => $('guide').showModal());

compactMotion.addEventListener('change', () => {
  if (compactMotion.matches && session) applyWaves(Infinity);
  requestDraw();
});

restorePositions();
setUp();
setUpConnectionControls();
setUpPanels();
setUpSourcesCatalog();
setUpPractice();
setUpPracticeCatalog();
setUpSearch();
setUpStudyGraph();
$('legend-initiative').hidden = !items.some(item => item.initiative);
savePositions();
setNavigator(null, 0);
refreshLayer();

setUpAuthoring();
if (nodes.length) {
  viewport.dataset.detail = detail;
  selectConcept(selected);
  $('status').textContent = nodes.length === 1 ? 'Добавьте ещё одно понятие, чтобы создать связь.' :
    edges.length ? 'Нажмите на узел или линию, чтобы изучить карту.' : 'Выберите два понятия в редакторе связей.';
}
new ResizeObserver(resizeGraph).observe(viewport);
resizeGraph();
setUpFormulaLinks();
setUpMethods();
setUpSolver();
setUpMapNavigation();
document.fonts?.ready.then(() => {
  if (!view.width) return;
  positionNodes();
  requestDraw();
});
