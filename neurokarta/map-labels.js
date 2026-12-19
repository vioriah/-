const overviewConcepts = new Set(topicGroups.map(([, , ids]) => ids[0]));
let mapLabelBoxes = [];
let mapObstacles = [];
const labelSlots = new Map();
let clusterLabelsDirty = false;

function updateClusterLabels() {
  if (detail === 'clusters') clusterLabelsDirty = true;
}

function overlaps(a, b) {
  return a.left < b.right + 4 && a.right + 4 > b.left && a.top < b.bottom + 4 && a.bottom + 4 > b.top;
}

function rectInMap(element, viewportRect) {
  const rect = element.getBoundingClientRect();
  return { left: rect.left - viewportRect.left, right: rect.right - viewportRect.left,
    top: rect.top - viewportRect.top, bottom: rect.bottom - viewportRect.top };
}

function labelPlacement(point, width, height, radius, occupied, important, previousSlot) {
  const { x, y } = point;
  const edge = 6;
  if (width > view.width - edge * 2 || height > view.height - edge * 2) return null;
  // Try the closest positions first. Important labels can use an extra row.
  const offsets = detail === 'domains' && view.width < 530 ? [0, 13, 30, 49, 72, 96, 125]
    : important ? [0, 13, 30, 49, 72] : [0, 12, 26];
  const candidates = [];
  for (const extra of offsets) {
    const gap = radius + 5 + extra;
    const diagonal = (radius + extra) * .71 + 6;
    for (const [left, top] of [
      [x - width / 2, y + gap], [x - width / 2, y - gap - height],
      [x + gap, y - height / 2], [x - gap - width, y - height / 2],
      [x + diagonal, y + diagonal], [x - diagonal - width, y + diagonal],
      [x + diagonal, y - diagonal - height], [x - diagonal - width, y - diagonal - height],
      [x - width * .18, y + gap], [x - width * .82, y + gap],
      [x - width * .18, y - gap - height], [x - width * .82, y - gap - height]
    ]) {
      const bx = Math.max(edge, Math.min(view.width - width - edge, left));
      const by = Math.max(edge, Math.min(view.height - height - edge, top));
      candidates.push({ left: bx, right: bx + width, top: by, bottom: by + height, slot: candidates.length });
    }
  }
  const fits = box => occupied.every(other => !overlaps(box, other));
  const previous = candidates[previousSlot];
  return previous && fits(previous) ? previous : candidates.find(fits);
}

function prominentClusterNodes(onScreen, activeNodes) {
  const points = new Map(onScreen);
  const local = shownLinks().filter(link => points.has(link.from) && points.has(link.to));
  const prominent = new Set(activeNodes);
  const strongest = local.filter(link => !link.context && link.edges.length > 1)
    .sort((a, b) => b.edges.length - a.edges.length)
    .slice(0, view.width < 560 ? 1 : 2);
  for (const { from, to } of strongest) {
    prominent.add(from);
    prominent.add(to);
  }

  let closest;
  let distance = Math.min(195, view.width * .3);
  for (const { from, to } of local) {
    if (activeNodes.has(from) === activeNodes.has(to)) continue;
    const a = points.get(from);
    const b = points.get(to);
    const length = Math.hypot(a.x - b.x, a.y - b.y);
    if (length >= distance) continue;
    closest = activeNodes.has(from) ? to : from;
    distance = length;
  }
  if (closest) prominent.add(closest);
  return prominent;
}

function placeMapLabels(positions) {
  const onScreen = [...positions].filter(([, point]) => pointInViewport(point));
  clusterLabelsDirty = false;
  for (const [item] of positions) nodeButtons.get(item.id).querySelector('.node-label').hidden = true;

  const viewportRect = viewport.getBoundingClientRect();
  mapObstacles = [$('stats').parentElement, $('zoom-in').parentElement, $('show-all-links'), $('open-line-task')]
    .filter(element => !element.hidden)
    .map(element => rectInMap(element, viewportRect));
  for (const [item, point] of positions) {
    const r = screenRadius(item);
    if (point.x < -r || point.x > view.width + r || point.y < -r || point.y > view.height + r) continue;
    mapObstacles.push({ left: point.x-r, right: point.x+r, top: point.y-r, bottom: point.y+r });
  }
  mapLabelBoxes = [];

  const focusEdges = view.focus ?? (activeEdge ? [activeEdge] : []);
  const members = graphMembers[detail];
  const endpoints = new Set(focusEdges.flatMap(edge => [members.get(edge.from), members.get(edge.to)]));
  const clusters = detail === 'clusters';
  if (clusters && !focusEdges.length) {
    const visible = new Set(onScreen.map(([item]) => item));
    const selectedLink = shownLinks().filter(link =>
      connectionIsSelected(link) && visible.has(link.from) && visible.has(link.to))
      .reduce((largest, link) => !largest || link.edges.length > largest.edges.length ? link : largest, null);
    if (selectedLink) {
      endpoints.add(selectedLink.from);
      endpoints.add(selectedLink.to);
    } else {
      endpoints.add(members.get(selected));
    }
  }
  const prominent = clusters ? prominentClusterNodes(onScreen, endpoints) : null;
  const priority = item => {
    if (nodeButtons.get(item.id).matches(':focus-visible') || item.id === hovered ||
        (clusters && (hoveredLink?.from === item || hoveredLink?.to === item))) return 4;
    if (item.id === selected || endpoints.has(item) || clusterTree?.depth.get(item) === 0) return 3;
    if (shownFocus()?.neighbors.has(item)) return 1;
    return 2;
  };
  const anchors = onScreen
    .map(([item, point]) => ({ item, point, rank: priority(item), label: nodeButtons.get(item.id).querySelector('.node-label') }))
    .filter(({ item, rank }) => clusters ? rank >= 3 || prominent.has(item)
      : detail !== 'concepts' || onScreen.length <= 50 || clusterTree || view.focus || rank >= 3 || overviewConcepts.has(item.id));
  anchors.sort((a, b) => b.rank - a.rank);

  for (const { label } of anchors) label.hidden = false;
  const sizes = anchors.map(anchor => {
    const { width, height } = anchor.label.getBoundingClientRect();
    return { ...anchor, width, height };
  });
  const occupied = [...mapObstacles];
  for (const { item, point, label, rank, width, height } of sizes) {
    const box = labelPlacement(point, width, height, screenRadius(item), occupied,
      rank >= 3 || clusters || detail === 'domains', labelSlots.get(item));
    label.hidden = !box;
    if (!box) continue;
    label.style.setProperty('--label-x', box.left - point.x + 'px');
    label.style.setProperty('--label-y', box.top - point.y + 'px');
    labelSlots.set(item, box.slot);
    occupied.push(box);
    mapLabelBoxes.push(box);
  }
}

const formulaLabels = new Map();
let previousFormulaView;

function equationLinkAt(target) {
  const anchor = target.closest('.equation-label .formula-link');
  const edge = anchor && mathTarget(mathReference(anchor));
  return edge ? shownLinkIndex().get(edge) : null;
}

function nearHoveredFormula(clientX, clientY) {
  const edge = hoveredLink?.edges[0];
  const element = edge && formulaLabels.get(edge.id);
  if (!element || element.hidden) return false;
  const rect = element.getBoundingClientRect();
  return clientX >= rect.left-18 && clientX <= rect.right+18 &&
    clientY >= rect.top-38 && clientY <= rect.bottom+38;
}

function showConnectionLabel() {
  const previewEdge = formulaPreviewEdge();
  const state = [detail, positionRevision, activeEdge, hoveredLink, previewEdge, focusedGraphs,
    Boolean(drag?.moved), Boolean(levelTransition)];
  if (previousFormulaView && state.every((value, index) => value === previousFormulaView[index])) return;
  previousFormulaView = state;

  const placedLabels = new Set();
  if (detail !== 'domains' && !drag?.moved && !levelTransition) {
    const links = shownLinks().filter(link => link.edges.length === 1 && link.edges[0].equation);
    const nearby = links.filter(link => !link.context && connectionPath(link).distance*scale() >= 75 &&
      pointInViewport(screenPoint(displayPoint(link.from))) && pointInViewport(screenPoint(displayPoint(link.to))));
    const chosen = new Set();
    for (const link of [shownLinkIndex().get(previewEdge), hoveredLink]) {
      if (links.includes(link)) chosen.add(link);
    }
    if (focusedGraphs || view.focus || scale() >= .65) {
      const selected = links.find(link => link.edges[0] === activeEdge);
      if (selected) chosen.add(selected);
      if (detail !== 'clusters' && nearby.length <= 14) for (const link of nearby) chosen.add(link);
    }

    if (chosen.size) {
      const layer = $('equation-layer');
      const viewportRect = viewport.getBoundingClientRect();
      const markers = [...relationMarkers.values()].filter(element => !element.hidden);
      const occupied = [...mapObstacles, ...mapLabelBoxes, ...markers.map(element => rectInMap(element, viewportRect))];

      for (const link of chosen) {
        const edge = link.edges[0];
        const path = connectionPath(link);
        let element = formulaLabels.get(edge.id);
        if (!element) {
          element = document.createElement('span');
          element.className = 'equation-label';
          layer.append(element);
          formulaLabels.set(edge.id, element);
        }
        const formula = formulaForRelation(edge) ?? edge.equation;
        if (element.dataset.formula !== formula || element.dataset.title !== edge.title) {
          renderMath(element, edge.equation, formulaForRelation(edge), { kind:'relation', id:edge.id });
          element.dataset.formula = formula;
          element.dataset.title = edge.title;
        }
        element.hidden = false;
        const { width, height } = element.getBoundingClientRect();
        let placed;
        for (const fraction of [.5,.34,.66]) {
          const p = screenPoint(atDistance(path, fraction));
          if (!pointInViewport(p, 12)) continue;
          const left = Math.max(8, Math.min(view.width-width-8, p.x-width/2));
          for (const offset of [-height-15,15,-height-35,35]) {
            const top = p.y + offset;
            const candidate = { left, right:left+width, top, bottom:top+height };
            if (top < 6 || candidate.bottom > view.height-6 || occupied.some(box => overlaps(box,candidate))) continue;
            placed = candidate;
            break;
          }
          if (placed) break;
        }
        if (!placed) continue;
        element.style.left = placed.left + 'px';
        element.style.top = placed.top + 'px';
        occupied.push(placed);
        placedLabels.add(element);
      }
    }
  }
  for (const element of formulaLabels.values()) element.hidden = !placedLabels.has(element);
}
