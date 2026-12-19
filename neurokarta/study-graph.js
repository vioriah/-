const studyPositions = new Map();
const studyMapCameraKeys = ['cx', 'cy', 'fit', 'zoom', 'dx', 'dy', 'angle', 'fullView', 'focus'];
let studyMode = 'prerequisites';
let studyPathsForDisplay = [];
let studyPrerequisiteResult = null;
let studyCamera = null;

function selectedStudyPath() {
  return studyPathsForDisplay[Number($('study-route').value)];
}

function selectedStudyArrows() {
  return selectedStudyPath()?.map(({ link }) => link) ?? studyPrerequisiteResult?.arrows ?? [];
}

function studyTargetId() {
  return studyMode === 'paths' ? $('study-target').value : $('study-source').value;
}

function studyOverlayArrows() {
  return studyCamera ? selectedStudyArrows() : [];
}

function studyPanelOpen() {
  return !$('study-graph-panel').hidden;
}

function studyDependencies() {
  return new Map(nodes.map(({ id }) => [id, articles[id][4].filter(needed => byId.has(needed))]));
}

function studyLinkData() {
  return edges.map(edge => ({
    id:edge.id,from:edge.from,to:edge.to,category:studyRelationCategory(edge.kind,edge.title),
    explanation:edge.explanation,edited:true
  }));
}

function studyCount(count, words) {
  return count + ' ' + plural(count, words);
}

function makeStudyPrerequisites(target, dependencies) {
  const depth = $('study-depth').value === 'all' ? Infinity : Number($('study-depth').value);
  const result = studyPrerequisites(target, depth, dependencies);
  const count = result.topics.length;
  $('study-status').textContent = count
    ? studyCount(count, ['предпосылка', 'предпосылки', 'предпосылок']) + '. Путь под картой.'
    : 'На выбранной глубине у понятия нет отдельных предпосылок.';
  return result;
}

function makeStudyPaths(source, target, dependencies) {
  if (!target || source === target) {
    $('study-status').textContent = target ? 'Выберите два разных понятия.' : 'Выберите конечное понятие.';
    return [];
  }
  const categories = new Set([...document.querySelectorAll('[data-study-category]:checked')]
    .map(element => element.dataset.studyCategory));
  if (!categories.size) {
    $('study-status').textContent = 'Путь не найден. Включите хотя бы один вид связи.';
    return [];
  }
  const ranked = studyPaths(source, target, studyLinkData(dependencies), categories);
  // Avoid long detours presented as alternatives to a short teaching route.
  const paths = ranked.filter(path => path.length <= ranked[0].length + 2);
  const guide = paths.some(path => path.some(step => step.reversed))
    ? ' Обратный обход показывает связь между темами. Вывод о причинах требует отдельного обоснования.'
    : '';
  $('study-status').textContent = paths.length
    ? studyCount(paths.length, ['путь', 'пути', 'путей']) + '.' + guide
    : 'Путь не найден с выбранными видами связей.';
  return paths;
}

function updateStudyLogic() {
  const results = $('study-results');
  results.replaceChildren();
  const path = selectedStudyPath();
  $('study-logic').hidden = !studyPanelOpen() || (!path && !studyPrerequisiteResult);
  if (path) renderPathLogic(results, path);
  else if (studyPrerequisiteResult) renderPrerequisiteLogic(results, studyTargetId(), studyPrerequisiteResult);
}


function frameStudyArrows() {
  const endpoints = new Set(selectedStudyArrows().flatMap(arrow => [arrow.from, arrow.to]));
  const items = [...endpoints].map(id => byId.get(id));
  if (!items.length || !view.width) return;
  if (!studyCamera) {
    writeMapHistory();
    studyCamera = {
      view:Object.fromEntries(studyMapCameraKeys.map(key => [key, view[key]])),
      detail, clusterTree, focusedGraphs, zoomTarget, overrides:new Map(pointOverrides), positions:studyPositions
    };
  }
  const target = studyTargetId();
  markStudyTarget(target);
  studyCamera.items = items;
  const bounds = cameraBounds('concepts', items.map(item => studyCamera.positions.get(item.id) ?? item));
  const zoom = levelScale.concepts;
  const margin = 22;
  const viewportInset = Math.max(.5, 1 - 2 * margin / Math.min(view.width, view.height));
  Object.assign(view, {
    cx:bounds.x, cy:bounds.y, fit:bounds.fit * viewportInset / zoom, zoom,
    dx:0, dy:0, angle:0, fullView:false, focus:null
  });
  clusterTree = null;
  focusedGraphs = null;
  zoomTarget = null;
  pointOverrides.clear();
  levelTransition = null;
  hovered = null;
  hoveredLink = null;
  viewport.classList.remove('on-connection');
  setDetail('concepts', true);
  refreshLayer();
  positionNodes();
  requestDraw();
}

function markStudyTarget(id) {
  const oldTarget = nodeButtons.get(studyCamera.target);
  const target = nodeButtons.get(id);
  oldTarget?.removeAttribute('aria-describedby');
  target?.setAttribute('aria-describedby', 'study-target-legend');
  $('study-target-legend').hidden = !target;
  $('study-move-hint').hidden = !target;
  studyCamera.target = id;
}

function restoreStudyCamera() {
  if (!studyCamera) return;
  const original = studyCamera;
  markStudyTarget(null);
  studyCamera = null;
  Object.assign(view, original.view);
  clusterTree = original.clusterTree;
  focusedGraphs = original.focusedGraphs;
  zoomTarget = original.zoomTarget;
  pointOverrides.clear();
  for (const pair of original.overrides) pointOverrides.set(...pair);
  setDetail(original.detail, true);
  refreshLayer();
  positionNodes();
  requestDraw();
}

function hideStudyArrows() {
  if (!studyCamera) return;
  $('study-arrows').checked = false;
  restoreStudyCamera();
}

function refreshStudyResults() {
  if (!studyPanelOpen()) return;
  const source = $('study-source').value;
  const paths = studyMode === 'paths';
  const target = $('study-target').value;
  const toggle = $('study-arrows');
  $('study-source-label').textContent = paths ? 'От понятия' : 'Понятие';
  $('study-target-field').hidden = !paths;
  $('study-depth-field').hidden = paths;
  $('study-filters').hidden = !paths;
  const dependencies = studyDependencies();
  studyPathsForDisplay = paths ? makeStudyPaths(source, target, dependencies) : [];
  studyPrerequisiteResult = paths ? null : makeStudyPrerequisites(source, dependencies);
  const route = $('study-route');
  route.replaceChildren();
  studyPathsForDisplay.forEach((_, index) => addOption(route, index, 'Путь ' + (index + 1)));
  $('study-route-field').hidden = studyPathsForDisplay.length < 2;
  toggle.disabled = !selectedStudyArrows().length;
  if (toggle.disabled) toggle.checked = false;
  updateStudyArrows();
  updateStudyLogic();
}

function updateStudyArrows() {
  const enabled = $('study-arrows').checked;
  if (enabled) frameStudyArrows();
  else restoreStudyCamera();
}

function setUpStudyGraph() {
  const panel = $('study-graph-panel');
  const launch = $('study-graph-btn');
  const source = $('study-source');
  const target = $('study-target');
  const toggle = $('study-arrows');
  const options = [...nodes].sort((a, b) => a.title.localeCompare(b.title, 'ru'));
  addOption(target, '', 'Выберите понятие');
  for (const node of options) {
    addOption(source, node.id, displayName(node));
    addOption(target, node.id, displayName(node));
  }
  launch.addEventListener('click', () => {
    if (!studyPanelOpen()) {
      panel.hidden = false;
      launch.setAttribute('aria-expanded', 'true');
      source.value = selected;
      refreshStudyResults();
    }
    source.focus();
  });
  $('study-graph-close').addEventListener('click', () => {
    hideStudyArrows();
    studyPositions.clear();
    panel.hidden = true;
    $('study-logic').hidden = true;
    launch.setAttribute('aria-expanded', 'false');
    launch.focus();
  });
  for (const mode of panel.querySelectorAll('[data-study-mode]')) {
    mode.addEventListener('click', () => {
      studyMode = mode.dataset.studyMode;
      for (const other of panel.querySelectorAll('[data-study-mode]')) {
        other.setAttribute('aria-pressed', String(mode === other));
      }
      refreshStudyResults();
    });
  }
  $('study-graph-controls').addEventListener('submit', event => event.preventDefault());
  $('study-graph-controls').addEventListener('change', event => {
    if (event.target === $('study-route')) {
      updateStudyArrows();
      updateStudyLogic();
    } else if (event.target === toggle) {
      updateStudyArrows();
      if (toggle.checked) viewport.scrollIntoView({ block:'nearest' });
    } else refreshStudyResults();
  });
}
