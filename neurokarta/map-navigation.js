const mapHistoryKey = 'neuromap';
const mapLinkKinds = new Map();
const mapHistoryMemory = new Map();
const mapTasksById = new Map([...tasks, ...numberedExercises].map(task => [task.id, task]));
const mapCameraKeys = ['cx', 'cy', 'fit', 'zoom', 'dx', 'dy', 'angle', 'fullView'];
let currentMapEntry;
let mapNavigationDepth = 0;
let mapHistoryTimer;
let mapLocationHandled = '';
let mapLinkRestore = 0;

function mapHref({ kind, id }) {
  return '#' + (kind === 'concept' ? 'topic' : kind) + '=' + encodeURIComponent(id);
}

function parseMapHref(hash) {
  const match = /^#([a-z]+)=(.*)$/.exec(hash);
  if (!match) return null;
  const kind = match[1] === 'topic' ? 'concept' : match[1];
  if (!mapLinkKinds.has(kind)) return null;
  try {
    return { kind, id:decodeURIComponent(match[2].replace(/\+/g, ' ')) };
  } catch {
    return { kind, id:'' };
  }
}

function registerMapLink(kind, resolve, open) {
  mapLinkKinds.set(kind, { resolve, open });
}

function mapEdgeById(id) {
  return edges.find(edge => edge.id === id);
}

function mapTaskById(id) {
  return mapTasksById.get(id) ?? (id?.startsWith('relation:') ? mapEdgeById(id.slice('relation:'.length)) : null);
}

function lineReference(line) {
  if (line.edges.length === 1) return { kind:'relation', id:line.edges[0].id };
  return { kind:'line', id:[line.level, line.from.id, line.to.id].join(':') };
}

function resolveMapLine(id) {
  const [level, from, to] = id.split(':');
  return Object.hasOwn(graphs, level) && graphs[level].find(line => line.from.id === from && line.to.id === to);
}

function selectedMapReference() {
  if (openExercise) return { kind:'task', id:openExercise.id };
  if (activeEdge) return { kind:'relation', id:activeEdge.id };
  if (activeBundle) return lineReference(activeBundle.line);
  return { kind:'concept', id:selected };
}

function mapCopyReference() {
  const reference = parseMapHref(window.location.hash);
  if (reference && mapLinkKinds.get(reference.kind).resolve(reference.id)) {
    if (['domain', 'part', 'cluster'].includes(reference.kind) || isMethodsReference(reference) || isSolverReference(reference)) return reference;
    const selection = selectedMapReference();
    if (selection.kind === reference.kind && selection.id === reference.id) return reference;
    if (reference.kind === 'task' && activeEdge && reference.id === 'relation:' + activeEdge.id) return reference;
  }
  return selectedMapReference();
}

function isLocalMapReference(reference) {
  return Boolean(reference?.id);
}

function refreshMapLinkControls() {
  const reference = mapCopyReference();
  const local = isLocalMapReference(reference);
  for (const controls of document.querySelectorAll('[data-map-link-controls]')) {
    controls.hidden = !reference?.id || !$('map-link-missing').hidden;
    const caveat = controls.querySelector('[data-map-link-local]');
    caveat.hidden = !local;
    const copy = controls.querySelector('[data-copy-map-link]');
    if (local) copy.setAttribute('aria-describedby', caveat.id);
    else copy.removeAttribute('aria-describedby');
    controls.querySelector('[data-map-link-feedback]').textContent = '';
    controls.querySelector('[data-map-link-fallback]').hidden = true;
  }
}

async function copyMapLink(copy) {
  const controls = copy.closest('[data-map-link-controls]');
  const feedback = controls.querySelector('[data-map-link-feedback]');
  const fallback = controls.querySelector('[data-map-link-fallback]');
  const reference = mapCopyReference();
  const url = new URL(mapHref(reference), window.location.href).href;
  try {
    await navigator.clipboard.writeText(url);
    fallback.hidden = true;
    feedback.textContent = 'Ссылка скопирована.';
  } catch {
    fallback.hidden = false;
    fallback.value = url;
    fallback.focus();
    fallback.select();
    feedback.textContent = 'Скопируйте выделенный адрес.';
  }
}

function showMissingMapLink(reference) {
  const text = $('map-link-missing-text');
  text.textContent = isLocalMapReference(reference)
    ? 'В этой карте нет такой записи. Проверьте ссылку или загрузите сохранённую карту.'
    : 'Объект по этой ссылке не найден. Его можно поискать по названию.';
  $('map-link-missing').hidden = false;
  text.focus({ preventScroll:true });
  $('map-link-missing').scrollIntoView({ block:'nearest' });
}

function mapReadingDetails() {
  return [...document.querySelectorAll('#article details, #inspector details')].filter(item => !item.hasAttribute('data-practice-review'));
}

function mapHistorySnapshot() {
  const [navigation, inspector] = panelNames.map(name => $(name + '-panel').scrollTop);
  const { focus } = view;
  return {
    camera:Object.fromEntries(mapCameraKeys.map(key => [key, view[key]])),
    focus:focus?.map(edge => edge.id),
    zoomTarget:zoomTarget?.map(edge => edge.id),
    detail, selected, task:openExercise?.id, edge:activeEdge?.id,
    bundle:activeBundle && { level:activeBundle.line.level, edges:[...activeBundle.edges].map(edge => edge.id) },
    cluster:clusterTree?.group.id,
    lines:focusedGraphs?.concepts.primary.links.flatMap(link => link.edges.map(edge => edge.id)),
    points:[...pointOverrides].map(([item, point]) => [item.id, point]),
    subject:[...domainButtons].find(([, item]) => item.getAttribute('aria-pressed') === 'true')?.[0] ?? null,
    part:[...filterButtons].find(([, item]) => item.getAttribute('aria-pressed') === 'true')?.[0] ?? 0,
    panels:{ ...panelState },
    methods:methodsHistoryState(),
    solver:solverHistoryState(),
    search:searchHistoryState(),
    searchFragment:activeSearchFragment,
    details:mapReadingDetails().map(item => item.open),
    scroll:[window.scrollX, window.scrollY, navigation, inspector]
  };
}

function writeMapHistory() {
  if (!currentMapEntry || mapNavigationDepth || mapLinkRestore || studyCamera) return;
  if (history.state?.[mapHistoryKey]?.id !== currentMapEntry.id) return;
  const snapshot = mapHistorySnapshot();
  mapHistoryMemory.set(currentMapEntry.id, snapshot);
  history.replaceState({ ...history.state, [mapHistoryKey]:{ ...currentMapEntry, snapshot } }, '');
}

function queueMapHistory() {
  if (mapNavigationDepth || mapLinkRestore) return;
  clearTimeout(mapHistoryTimer);
  mapHistoryTimer = setTimeout(writeMapHistory, 160);
}

function newMapEntry() {
  return { id:crypto.randomUUID?.() ?? Date.now() + '-' + Math.random() };
}

function navigateMap(reference, action, href = reference ? mapHref(reference) : '', { forceEntry = false } = {}) {
  if (!currentMapEntry || mapNavigationDepth) return action();
  hideStudyArrows();
  writeMapHistory();
  clearSearchFragment();
  $('map-link-missing').hidden = true;
  mapNavigationDepth++;
  try {
    if ($('methods-dialog').open && !isMethodsReference(reference)) closeMethods();
    if ($('solver').open && !isSolverReference(reference)) closeSolver();
    action();
  } finally {
    mapNavigationDepth--;
  }
  if (forceEntry || window.location.hash !== href) {
    currentMapEntry = newMapEntry();
    const url = new URL(window.location.href);
    url.hash = href;
    history.pushState({ [mapHistoryKey]:currentMapEntry }, '', url);
  }
  mapLocationHandled = window.location.href;
  refreshMapLinkControls();
  writeMapHistory();
}

function restoreMapSnapshot(snapshot) {
  const edgesFor = ids => ids?.map(mapEdgeById).filter(Boolean);
  if (!byId.has(snapshot.selected) || (snapshot.task && !mapTasksById.has(snapshot.task)) ||
      (snapshot.edge && !mapEdgeById(snapshot.edge))) return false;
  const edgeList = edgesFor(snapshot.bundle?.edges);
  if (snapshot.bundle && !edgeList?.length) return false;
  const line = edgeList && aggregate(snapshot.bundle.level, edgeList).links[0];
  $('map-link-missing').hidden = true;
  finishRelaxation();
  panelState = { ...snapshot.panels };
  if (drawerLayout.matches && panelState.inspector) panelState.navigation = false;
  refreshPanels();
  resizeGraph();
  const group = itemById.get(snapshot.cluster);
  const focused = edgesFor(snapshot.lines);
  setLineFocus(focused?.length ? focused : null, group);
  for (const [id, point] of snapshot.points) {
    const item = itemById.get(id);
    if (item) pointOverrides.set(item, point);
  }
  setDetail(snapshot.detail);
  levelTransition = null;
  setNavigator(snapshot.subject, snapshot.part);
  selected = snapshot.selected;
  activeEdge = snapshot.edge ? mapEdgeById(snapshot.edge) : null;
  activeBundle = line ? { line, edges:new Set(line.edges) } : null;
  openExercise = mapTasksById.get(snapshot.task) ?? null;
  Object.assign(view, snapshot.camera, { focus:edgesFor(snapshot.focus) ?? null });
  zoomTarget = edgesFor(snapshot.zoomTarget) ?? null;
  showInspector();
  refreshLayer();
  syncSignal();
  positionNodes();
  mapReadingDetails().forEach((item, index) => { item.open = snapshot.details[index] === true; });
  const [x, y, navigation, inspector] = snapshot.scroll;
  const restoreScroll = () => {
    window.scrollTo({ left:x, top:y, behavior:'instant' });
    $(panelNames[0] + '-panel').scrollTop = navigation;
    $(panelNames[1] + '-panel').scrollTop = inspector;
  };
  restoreMethods(snapshot.methods);
  restoreSolver(snapshot.solver);
  restoreSearchFragment(snapshot.searchFragment);
  restoreScroll();
  const restoringEntry = currentMapEntry.id;
  mapLinkRestore++;
  requestAnimationFrame(() => {
    if (currentMapEntry.id === restoringEntry) restoreScroll();
    mapLinkRestore--;
  });
  if (snapshot.search) restoreSearchHistory(snapshot.search);
  requestDraw();
  return true;
}

function openMapLocation() {
  const hash = window.location.hash;
  $('map-link-missing').hidden = true;
  const reference = parseMapHref(hash);
  if (!reference) {
    if (hash === '#article') $('article').scrollIntoView({ block:'start' });
    return;
  }
  const route = mapLinkKinds.get(reference.kind);
  const target = route.resolve(reference.id);
  if (target) route.open(target, reference.id);
  else showMissingMapLink(reference);
}

function followMapHistory(event) {
  clearTimeout(mapHistoryTimer);
  if (event.type === 'hashchange' && mapLocationHandled === window.location.href) return;
  hideStudyArrows();
  if (currentMapEntry && (event.type === 'popstate' || history.state?.[mapHistoryKey]?.id !== currentMapEntry.id)) {
    mapHistoryMemory.set(currentMapEntry.id, mapHistorySnapshot());
  }
  clearSearchFragment();
  const saved = history.state?.[mapHistoryKey];
  currentMapEntry = saved ?? newMapEntry();
  const snapshot = saved && (mapHistoryMemory.get(saved.id) ?? saved.snapshot);
  mapNavigationDepth++;
  try {
    dismissFormulaPreview();
    if ($('methods-dialog').open) closeMethods();
    if ($('solver').open) closeSolver();
    for (const dialog of [$('search-dialog'), $('practice-catalog')]) {
      if (dialog.open) dialog.close();
    }
    const reference = parseMapHref(window.location.hash);
    const targetExists = !reference || mapLinkKinds.get(reference.kind).resolve(reference.id);
    if (!targetExists || !snapshot || (isMethodsReference(reference) && !snapshot.methods) ||
        (isSolverReference(reference) && !snapshot.solver) || !restoreMapSnapshot(snapshot)) openMapLocation();
  } finally {
    mapNavigationDepth--;
  }
  mapLocationHandled = window.location.href;
  refreshMapLinkControls();
  if (!saved || !mapLinkRestore) {
    if (!saved) history.replaceState({ ...history.state, [mapHistoryKey]:currentMapEntry }, '');
    writeMapHistory();
  }
}

function setUpMapNavigation() {
  registerMapLink('concept', id => byId.get(id), node => readConcept(node.id));
  registerMapLink('relation', mapEdgeById, edge => {
    setLineFocus([edge]);
    frameConnection('concepts', [edge]);
    const node = byId.get(edge.to);
    setNavigator(topicDomain(node), node.part);
    readConnection(edge);
  });
  registerMapLink('task', mapTaskById, (task, id) => {
    if (id.startsWith('relation:')) openRelationExercise(task);
    else openPracticeTask(task);
  });
  registerMapLink('domain', id => activeDomains.find(domain => domain.id === id), domain => selectDomain(domain.id));
  registerMapLink('part', id => itemById.get('part-' + id), group => selectPart(group.part));
  registerMapLink('cluster', id => itemById.get(id)?.level === 'clusters' ? itemById.get(id) : null,
    group => openGroup(group, false));
  registerMapLink('line', resolveMapLine, line => focusLine(line));

  history.scrollRestoration = 'manual';
  // Use one handler for normal navigation, pasted hashes, and history traversal.
  followMapHistory({ type:'initial' });
  window.addEventListener('popstate', followMapHistory);
  window.addEventListener('hashchange', followMapHistory);
  window.addEventListener('scroll', queueMapHistory, true);
  window.addEventListener('pagehide', writeMapHistory);
  $('map-link-search').addEventListener('click', () => $('search-btn').click());
  document.addEventListener('click', event => {
    const copy = event.target.closest('[data-copy-map-link]');
    if (copy) {
      copyMapLink(copy);
      return;
    }
    const anchor = event.target.closest('a[href="#article"]');
    if (!anchor || event.defaultPrevented || event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (activeEdge) openRelationExercise(activeEdge);
    else navigateMap(null, () => {
      $('article-title').focus({ preventScroll:true });
      $('article').scrollIntoView({ block:'start' });
    }, '#article');
  });
}
