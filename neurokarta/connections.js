const connectionKinds = new Set(relationTypes);
const conceptsById = new Set(nodes.map(node=>node.id));
let previousEdges;
let activeEdge = null;
let activeBundle = null;
let hoveredLink = null;
let editingId = null;
let attractionStrength = 0;
let attractionBaseline = null;
let bridgeFocus = false;
let relaxation = null;

function normalizeConnection(value) {
  if (!value || typeof value.id !== 'string' || !conceptsById.has(value.from) ||
      !conceptsById.has(value.to) || value.from === value.to) return null;
  const title = typeof value.title === 'string' ? value.title.trim().slice(0, 110) : '';
  const explanation = typeof value.explanation === 'string' ? value.explanation.trim().slice(0, 1000) : '';
  if (!title || !explanation || !Number.isFinite(value.weight) || value.weight < 0 || value.weight > 4) return null;
  if (value.width !== null && (!Number.isFinite(value.width) || value.width < .7 || value.width > 12)) return null;
  return {
    id: value.id, from: value.from, to: value.to, title, explanation,
    kind: connectionKinds.has(value.kind) ? value.kind : 'Связь',
    conditions:cleanText(value.conditions),proof:cleanText(value.proof),
    equation: typeof value.equation === 'string' ? value.equation.trim().slice(0, 180) : '',
    mathBasis: typeof value.mathBasis === 'string' ? value.mathBasis.trim().slice(0, 1150) : '',
    weight: value.weight, width: value.width, attraction: value.attraction !== false,
    studyPrompt: typeof value.studyPrompt === 'string' ? value.studyPrompt.trim().slice(0, 900) : '',
    transferPart: activeParts.has(value.transferPart) ? value.transferPart : null,
    transferPrompt: typeof value.transferPrompt === 'string' ? value.transferPrompt.trim().slice(0, 900) : '',
    transferCheck: typeof value.transferCheck === 'string' ? value.transferCheck.trim().slice(0, 700) : ''
  };
}

function restoreConnections() {
  edges.splice(0,edges.length,...paper.links.map(link=>normalizeConnection({...link,transferPart:sectionKeys.indexOf(link.transferKey)+1})).filter(Boolean));
  syncPrerequisites();
}
function syncPrerequisites() {
  for(const node of nodes) articles[node.id][4] = [...new Set(edges.filter(e=>e.to===node.id && e.kind==='Предпосылка').map(e=>e.from))];
}
function saveConnections() {
  paper.links = edges.map(edge=>({...edge,transferKey:sectionKeys[edge.transferPart-1]??''}));
  syncPrerequisites();
  for (const node of nodes) relatedArticles.set(node.id, nodes.filter(other=>articles[other.id][4].includes(node.id)).map(other=>other.id));
  return savePaper(paper);
}

function markedName(item, name = item.title) {
  return (item.initiative ? '★ ' : '') + name;
}

function displayName(node) {
  return markedName(node);
}

function shownLinks(level = detail) {
  return shownFocus(level)?.links ?? graphs[level];
}

function shownLinkIndex(level = detail) {
  return shownFocus(level)?.index ?? graphLinksByEdge[level];
}

function updateLineControls() {
  $('show-all-links').hidden = !focusedGraphs;
  $('open-line-task').hidden = !focusedGraphs || !activeEdge || !shownLinkIndex().has(activeEdge);
}

function setLineFocus(relations = null, group = null) {
  clusterTree = group ? makeClusterTree(group) : null;
  const selectedRelations = clusterTree?.branches ?? relations;
  focusedGraphs = selectedRelations
    ? Object.fromEntries(levelsOrder.map(level => [level, makeFocusLevel(level, selectedRelations, clusterTree)]))
    : null;
  pointOverrides.clear();
  arrangedPoints.clear();
  levelTransition = null;
  hoveredLink = null;
  viewport.classList.remove('on-connection');
  refreshLayer();
}

function crossesSections(link) {
  return link.edges.some(edge => byId.get(edge.from).part !== byId.get(edge.to).part);
}

function connectionCaption(edge) {
  return displayName(byId.get(edge.from)) + ' → ' + displayName(byId.get(edge.to));
}


function relationCount(n) {
  return n + ' ' + plural(n, ['связь','связи','связей']);
}

function lineCaption(link) {
  if (link.forward && link.reverse) return link.from.label + ' ↔ ' + link.to.label;
  if (link.reverse) return link.to.label + ' → ' + link.from.label;
  return link.from.label + ' → ' + link.to.label;
}

function connectionIsSelected(link) {
  return activeBundle ? link.edges.some(edge => activeBundle.edges.has(edge)) : link.edges.includes(activeEdge);
}

function refinementLevel(relations) {
  const finer = levelsOrder.slice(levelsOrder.indexOf(detail)+1);
  return finer.find(level => {
    const byEdge = graphLinksByEdge[level];
    return new Set(relations.map(edge => byEdge.get(edge)).filter(Boolean)).size > 1;
  }) ?? 'concepts';
}

function focusLine(line) {
  hideStudyArrows();
  return navigateMap(lineReference(line), () => showFocusedLine(line));
}

function showFocusedLine(line) {
  const level = refinementLevel(line.edges);
  setLineFocus(line.edges);
  readLine(line, false);
  frameConnection(level, line.edges);
  $('status').textContent = line.edges.length > 1
    ? 'Части линии в центре, соседние связи по краям.'
    : 'Связь в центре. По краям — её соседи.';
}

function readLine(line, reveal = true) {
  if (!line) return;
  if (line.edges.length === 1) {
    readConnection(line.edges[0], false, reveal);
    return;
  }
  activeEdge = null;
  activeBundle = { line, edges: new Set(line.edges) };
  if (reveal) zoomTarget = line.edges;
  selected = line.edges[0].from;
  openExercise = null;
  if (reveal) setPanel('inspector', true);
  showInspector();
  syncSignal();
  updateConnectionPicker();
  updateLineControls();
  updateClusterLabels();
  requestDraw();
}

function readConnection(edge, scroll = false, reveal = true) {
  if (!edge) return;
  activeEdge = edge;
  activeBundle = null;
  if (reveal) zoomTarget = [edge];
  openExercise = null;
  selected = edge.from;
  if (reveal && !scroll) setPanel('inspector', true);
  showInspector();
  syncSignal();
  updateConnectionPicker();
  updateLineControls();
  updateClusterLabels();
  requestDraw();
  if (scroll) {
    $('article-title').focus({ preventScroll: true });
    $('article').scrollIntoView({ block: 'start' });
  }
}

function bundleFragments(bundle, level) {
  return [...new Set([...bundle.edges].map(edge => shownLinkIndex(level).get(edge)).filter(Boolean))];
}

function showBundleInspector(bundle) {
  const element = $('inspector');
  $('inspector-heading').textContent = 'Состав линии';
  element.innerHTML = '<span class="concept-type"></span><h3 class="concept-title"></h3>' +
    '<div class="bundle-tools"></div><div class="bundle-fragments"></div>' +
    '<a class="article-link" href="#article">Все частные связи</a>';
  setTone(element, bundle.line.to);
  element.querySelector('.concept-type').textContent = relationCount(bundle.edges.size);
  element.querySelector('.concept-title').textContent = lineCaption(bundle.line);
  const level = detail === 'concepts' ? null : refinementLevel([...bundle.edges]);
  const tools = element.querySelector('.bundle-tools');
  if (level) {
    const levels = { parts:'разделы', clusters:'кластеры', concepts:'понятия' };
    const next = button('secondary');
    next.textContent = 'Раскрыть на уровне «' + levels[level] + '»';
    next.addEventListener('click', () => {
      setLineFocus([...bundle.edges]);
      frameConnection(level, [...bundle.edges]);
      closePanelOnNarrowScreen('inspector');
    });
    tools.append(next);
  }
  const fragments = bundleFragments(bundle, detail);
  if (fragments.length > 1 && detail !== 'concepts') {
    const list = element.querySelector('.bundle-fragments');
    for (const link of fragments) {
      const fragment = button('secondary');
      fragment.textContent = lineCaption(link);
      fragment.addEventListener('click', () => focusLine(link));
      list.append(fragment);
    }
  }
  const leaves = document.createElement('div');
  leaves.className = 'bundle-leaves';
  const title = document.createElement('h4');
  title.textContent = 'Частные связи';
  const links = document.createElement('div');
  links.className = 'relation-list';
  for (const edge of bundle.edges) {
    const item = button('relation');
    setTone(item, byId.get(edge.to));
    item.innerHTML = '<i class="dot" aria-hidden="true"></i><span></span><small></small>';
    item.querySelector('span').textContent = edge.title;
    item.querySelector('small').textContent = connectionCaption(edge);
    item.addEventListener('click', () => openRelationExercise(edge));
    links.append(item);
  }
  leaves.append(title, links);
  element.querySelector('.article-link').before(leaves);
  showBundleArticle(bundle);
}

function showConnectionInspector(edge) {
  const origin = byId.get(edge.from);
  const destination = byId.get(edge.to);
  const element = $('inspector');
  $('inspector-heading').textContent = 'Выбранная связь';
  element.innerHTML = '<span class="concept-type"></span><h3 class="concept-title"></h3>' +
    '<div class="connection-endpoints"></div><p class="concept-text"></p><div class="statement-formula inspector-formula" hidden></div>' +
    '<details class="math-summary inspector-proof" hidden><summary>Условия и доказательство</summary><p></p><ol></ol></details>' +
    '<p class="connection-facts"></p><div class="connection-more"></div>' +
    '<a class="article-link" href="#article">Условия, доказательство и перенос</a>';
  setTone(element, edge.initiative ? edge : destination);
  element.querySelector('.concept-type').textContent = edge.initiative ? edge.kind + ' · Авторское дополнение' : edge.kind;
  element.querySelector('.concept-title').textContent = markedName(edge);
  renderMathText(element.querySelector('.concept-text'), exercisesForRelation(edge)[0]);
  const endpoints = element.querySelector('.connection-endpoints');
  for (const node of [origin, destination]) {
    const link = button('reading-tag reading-tag-link');
    link.textContent = displayName(node);
    setTone(link, node);
    link.addEventListener('click', () => readConcept(node.id));
    endpoints.append(link);
    if (node === origin) endpoints.append(document.createTextNode('→'));
  }
  const groupLink = shownLinkIndex().get(edge);
  if (byId.get(edge.from).part !== byId.get(edge.to).part) {
    const context = document.createElement('p');
    context.className = 'connection-sections';
    context.textContent = partTitles[origin.part-1] + ' → ' + partTitles[destination.part-1];
    endpoints.after(context);
  }
  if (groupLink?.edges.length > 1) {
    const label = document.createElement('label');
    label.className = 'connection-select';
    label.textContent = 'Связи на этой линии';
    const select = document.createElement('select');
    for (const candidate of groupLink.edges) {
      addOption(select, candidate.id, candidate.title, candidate === edge);
    }
    select.addEventListener('change', () => {
      const next = edges.find(item => item.id === select.value);
      if (next) openRelationExercise(next);
    });
    label.append(select);
    element.querySelector('.connection-more').append(label);
  }
  element.querySelector('.connection-facts').textContent =
    'Вес сигнала ' + fmt.format(edge.weight) + ' · толщина ' + fmt.format(edgeWidth(edge)) +
    ' px · ' + (edge.attraction ? 'участвует в притяжении' : 'притяжение для связи отключено');
  const edit = button('secondary relation-edit');
  edit.textContent = 'Редактировать связь';
  edit.addEventListener('click', () => openConnectionEditor(edge));
  const tools = document.createElement('div');
  tools.className = 'line-tools';
  const reveal = button('secondary');
  reveal.textContent = 'Показать на карте';
  reveal.addEventListener('click', () => {
    focusLine(graphLinksByEdge.concepts.get(edge));
    closePanelOnNarrowScreen('inspector');
    viewport.scrollIntoView({ block: 'nearest' });
  });
  tools.append(reveal, edit);
  const practice = button('secondary');
  practice.textContent = 'Задача связи';
  practice.addEventListener('click', () => openRelationExercise(edge));
  tools.append(practice, solverLaunch('relation:' + edge.id));
  if (groupLink?.edges.length > 1) {
    const bundle = button('secondary');
    bundle.textContent = 'К составу линии';
    bundle.addEventListener('click', () => navigateMap(lineReference(groupLink), () => readLine(groupLink)));
    tools.append(bundle);
  }
  element.querySelector('.connection-more').append(tools);
  showConnectionArticle(edge);
}

function addOption(select, value, title, selected = false) {
  const option = document.createElement('option');
  option.value = value;
  option.textContent = title;
  if (selected) option.selected = true;
  select.append(option);
}

function updateConnectionPicker() {
  const picker = $('relation-pick');
  picker.replaceChildren();
  addOption(picker, '', 'Выберите связь', !activeEdge);
  for (const edge of [...edges].sort((a, b) => a.title.localeCompare(b.title, 'ru'))) {
    addOption(picker, edge.id, edge.title, edge === activeEdge);
  }
  picker.value = activeEdge?.id ?? '';
}

function openConnectionEditor(edge = null) {
  if(nodes.length<2) return openAuthor('topics',null,'Для связи нужны два понятия. Добавьте '+(nodes.length?'второе.':'первое.'));
  $('editor-restore').hidden = !previousEdges;
  editingId = edge?.id ?? null;
  $('editor-title').textContent = edge ? 'Редактировать связь' : 'Добавить связь';
  $('editor-from').value = edge?.from ?? selected;
  $('editor-to').value = edge?.to ?? nodes.find(n=>n.id!==selected)?.id ?? '';
  $('editor-name').value = edge?.title ?? '';
  $('editor-kind').value = edge?.kind ?? 'Связь';
  $('editor-explanation').value = edge?.explanation ?? '';
  $('editor-basis').value = edge ? foundationForEdge(edge) : '';
  $('editor-equation').value = edge?.equation ?? '';
  $('editor-conditions').value = edge?.conditions ?? '';
  $('editor-proof').value = edge?.proof ?? '';
  for (const section of $('edge-form').querySelectorAll('details'))section.open=false;
  const [probe,part,transfer,check] = [edge?.studyPrompt??'',edge?.transferPart??'',edge?.transferPrompt??'',edge?.transferCheck??''];
  $('editor-probe').value = probe;
  $('editor-transfer-part').value = String(part);
  $('editor-transfer-prompt').value = transfer;
  $('editor-transfer-check').value = check;
  $('editor-weight').value = edge?.weight ?? 1;
  $('editor-width').value = edge?.width ?? '';
  $('editor-attraction').checked = edge?.attraction ?? true;
  $('editor-error').textContent = '';
  $('editor-remove').hidden = !edge;
  $('relation-editor').showModal();
  $('editor-name').focus();
}

function commitConnections(next, message) {
  const stored = saveConnections();
  session = null;
  if (focusedGraphs) setLineFocus();
  hoveredLink = null;
  view.focus = null;
  zoomTarget = null;
  rebuildGraphIndexes();
  setUpRelationMarkers();
  activeEdge = null;
  activeBundle = null;
  refreshLayer();
  if (next) { fitGraph('concepts'); readConnection(next); }
  else selectConcept(selected);
  refreshStudyResults();
  updateAuthorState();
  if (view.width) positionNodes();
  $('status').textContent = stored ? message : message + ' Правки действуют до закрытия страницы.';
  queueRelaxation();
  requestDraw();
}

function setUpConnectionControls() {
  $('new-relation').addEventListener('click', () => openConnectionEditor());
  $('editor-close').addEventListener('click', () => $('relation-editor').close());
  $('relation-pick').addEventListener('change', event => {
    const edge = edges.find(item => item.id === event.target.value);
    if (edge) openRelationExercise(edge);
  });

  const nodesInOrder = [...nodes].sort((a,b) => a.title.localeCompare(b.title, 'ru'));
  for (const name of ['editor-from', 'editor-to']) {
    const select = $(name);
    addOption(select, '', 'Выберите понятие');
    for (const node of nodesInOrder) addOption(select, node.id, displayName(node));
  }
  for (const kind of connectionKinds) addOption($('editor-kind'), kind, kind);
  addOption($('editor-transfer-part'), '', 'Выберите раздел');
  for (const part of groups.parts) addOption($('editor-transfer-part'), part.part, part.label);
  $('edge-form').addEventListener('submit', event => {
    event.preventDefault();
    const width = $('editor-width').value;
    const edge = normalizeConnection({
      id: editingId ?? 'local-' + (globalThis.crypto?.randomUUID?.() ?? Date.now() + '-' + Math.random().toString(36).slice(2)),
      from: $('editor-from').value,
      to: $('editor-to').value,
      title: $('editor-name').value,
      kind: $('editor-kind').value,
      explanation: $('editor-explanation').value,
      mathBasis: $('editor-basis').value,
      equation: $('editor-equation').value,
      conditions:$('editor-conditions').value, proof:$('editor-proof').value,
      weight: Number($('editor-weight').value),
      width: width === '' ? null : Number(width),
      attraction: $('editor-attraction').checked,
      studyPrompt: $('editor-probe').value,
      transferPart: Number($('editor-transfer-part').value),
      transferPrompt: $('editor-transfer-prompt').value,
      transferCheck: $('editor-transfer-check').value
    });
    if (!edge) {
      $('editor-error').textContent = 'Выберите два разных понятия и заполните название, формулировку и параметры.';
      return;
    }
    previousEdges = edges.slice();
    const index = edges.findIndex(item => item.id === edge.id);
    if (index < 0) edges.push(edge);
    else edges[index] = { ...edges[index], ...edge };
    $('relation-editor').close();
    navigateMap({ kind:'relation', id:edge.id },
      () => commitConnections(index < 0 ? edge : edges[index], 'Связь сохранена.'));
  });
  $('editor-remove').addEventListener('click', () => {
    const index = edges.findIndex(edge => edge.id === editingId);
    if (index < 0) return;
    if(!confirm('Удалить связь «'+edges[index].title+'»?')) return;
    previousEdges = edges.slice();
    edges.splice(index, 1);
    $('relation-editor').close();
    navigateMap({ kind:'concept', id:selected },
      () => commitConnections(null, 'Связь удалена.'));
  });
  $('editor-restore').addEventListener('click', () => {
    if (!previousEdges) return;
    edges.splice(0, edges.length, ...previousEdges);
    previousEdges=null;
    $('relation-editor').close();
    navigateMap({ kind:'concept', id:selected }, () => commitConnections(null, 'Последняя правка связей отменена.'));
  });
  $('bridge-toggle').addEventListener('click', () => {
    bridgeFocus = !bridgeFocus;
    $('bridge-toggle').setAttribute('aria-pressed', String(bridgeFocus));
    requestDraw();
  });
  $('attraction-strength').addEventListener('input', event => {
    hideStudyArrows();
    setAttractionStrength(Number(event.target.value));
    queueRelaxation();
  });
}

function setAttractionStrength(value) {
  attractionStrength = value / 100;
  const slider = $('attraction-strength');
  slider.value = value;
  const percent = value + '%';
  slider.setAttribute('aria-valuetext', percent);
  $('attraction-value').value = percent;
}

function automaticWidth(weight) {
  return Math.min(8, 1.05 + 1.4 * weight);
}

function edgeWidth(edge) {
  return edge.width ?? automaticWidth(edge.weight);
}

function linkWidth(link) {
  if (link.level !== 'concepts') return Math.min(21, 2 + 3.8 * (Math.sqrt(link.edges.length) - 1));
  return edgeWidth(link.edges[0]);
}

function visibleLinkWidth(link) {
  const width = linkWidth(link);
  return link.context ? Math.min(3.5, width*.8) : width;
}

function distanceToSegment(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const fraction = Math.max(0, Math.min(1, ((p.x - a.x)*dx + (p.y - a.y)*dy) / (dx*dx + dy*dy || 1)));
  return Math.hypot(p.x - a.x - fraction*dx, p.y - a.y - fraction*dy);
}


function hitConnection(clientX, clientY) {
  const p = canvasPoint(clientX, clientY);
  const k = scale();
  let smallest = Infinity;
  let found = null;
  for (const link of shownLinks()) {
    const margin = (7 + visibleLinkWidth(link)/2)/k;
    const path = connectionPath(link);
    const { samples: points, bounds } = path;
    if (p.x < bounds.left-margin || p.x > bounds.right+margin ||
        p.y < bounds.top-margin || p.y > bounds.bottom+margin) continue;
    for (let i=1; i<points.length; i++) {
      const distance = distanceToSegment(p, points[i-1], points[i]);
      const priority = link.context ? distance + 4/k : distance;
      if (distance <= margin && priority < smallest) {
        found = link;
        smallest = priority;
      }
    }
  }
  return found;
}

function pullPairs(links) {
  const pairs = new Map();
  for (const link of links) {
    const eligible = link.edges.filter(edge => edge.attraction).length;
    if (!eligible) continue;
    // A bundle contributes the same share of its width as its eligible connections.
    const thickness = visibleLinkWidth(link) * eligible / link.edges.length;
    const key = [link.from.id, link.to.id].sort().join(':');
    if (!pairs.has(key)) pairs.set(key, { a: link.from, b: link.to, thickness: 0 });
    pairs.get(key).thickness += thickness;
  }
  return [...pairs.values()];
}

function queueRelaxation(rebase = false) {
  if (!view.width) return;
  if (rebase || attractionBaseline?.detail !== detail) attractionBaseline = null;
  if (!attractionStrength && !attractionBaseline) return;
  const pairs = attractionStrength ? pullPairs(shownLinks()) : [];
  if (attractionStrength && !pairs.length) return;
  if (!attractionBaseline) {
    attractionBaseline = {
      detail,
      points: new Map(groups[detail].map(item => [item, { x: item.x, y: item.y }])),
      nodePositions: new Map(nodes.map(node => [node, { x: node.x, y: node.y }]))
    };
  }
  relaxation = { pairs, points: attractionBaseline.points, left: 54 };
  if (compactMotion.matches && !drag) while (relaxation) relaxLayout();
  requestDraw();
}

function finishRelaxation() {
  if (!relaxation) return;
  relaxation = null;
  savePositions();
}

function relaxLayout() {
  if (!relaxation || drag) return;
  const { pairs, points, left } = relaxation;
  const items = groups[detail];
  const maximum = { domains: 985, parts: 345, clusters: 210, concepts: 158 }[detail];
  const minimum = { domains: 540, parts: 165, clusters: 122, concepts: 88 }[detail];
  const tether = attractionStrength ? .055 : .24;
  const offsets = new Map(items.map(item => {
    const anchor = points.get(item);
    return [item, { x: (anchor.x - item.x) * tether, y: (anchor.y - item.y) * tether }];
  }));
  function between(a, b, strength) {
    const dx = b.x - a.x || .001;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy);
    const force = strength(d);
    const x = dx / d * force;
    const y = dy / d * force;
    offsets.get(a).x += x;
    offsets.get(a).y += y;
    offsets.get(b).x -= x;
    offsets.get(b).y -= y;
  }
  for (const { a, b, thickness } of pairs) {
    const strength = thickness / automaticWidth(1) * attractionStrength;
    const ideal = minimum + (maximum - minimum) / (1 + 1.4 * Math.log1p(strength));
    between(a, b, d => Math.max(0, d - ideal) * .028 * Math.min(3, Math.sqrt(strength)));
  }
  if (attractionStrength) {
    for (let i=0; i<items.length; i++) {
      for (let j=i+1; j<items.length; j++) {
        between(items[i], items[j], d => -Math.max(0, minimum - d) * .09);
      }
    }
  }
  let travel = 0;
  const clamp = value => Math.min(12, Math.max(-12, value)) * Math.min(1, left/14);
  for (const [item, offset] of offsets) {
    const dx = clamp(offset.x);
    const dy = clamp(offset.y);
    travel += Math.abs(dx) + Math.abs(dy);
    for (const node of membersOf(item)) {
      node.x += dx;
      node.y += dy;
    }
  }
  relaxation.left--;
  const settled = relaxation.left <= 0 || travel < .035;
  if (settled && !attractionStrength) {
    for (const [node, position] of attractionBaseline.nodePositions) Object.assign(node, position);
    attractionBaseline = null;
  }
  refreshGroupPositions();
  positionNodes();
  if (settled) finishRelaxation();
}
