let focusedGraphs = null;
let clusterTree = null;
const arrangedPoints = new Map();
const pointOverrides = new Map();

function makeClusterTree(group) {
  const members = new Set(group.members);
  const local = edges.filter(edge => members.has(byId.get(edge.from)) && members.has(byId.get(edge.to)));
  const children = new Map(group.members.map(node => [node, []]));
  const depth = new Map();
  const roots = [];
  const branches = [];
  for (const root of group.members) {
    if (depth.has(root)) continue;
    roots.push(root);
    depth.set(root, 0);
    const queue = [root];
    for (const node of queue) {
      const connected = local.filter(edge => edge.from === node.id || edge.to === node.id)
        .sort((a,b) => Number(b.from === node.id)-Number(a.from === node.id) || b.weight-a.weight);
      for (const edge of connected) {
        const next = byId.get(edge.from === node.id ? edge.to : edge.from);
        if (depth.has(next)) continue;
        depth.set(next, depth.get(node)+1);
        children.get(node).push(next);
        branches.push(edge);
        queue.push(next);
      }
    }
  }
  return { group, members, roots, depth, children, branches };
}

function makeFocusLevel(level, relations, tree) {
  const parent = graphMembers[level];
  const primary = aggregate(level, relations);
  const central = new Set(relations.flatMap(edge => [parent.get(edge.from), parent.get(edge.to)]));
  if (tree) for (const node of tree.members) central.add(parent.get(node.id));
  const chosen = new Set(relations);
  const adjacent = edges.filter(edge => {
    if (chosen.has(edge)) return false;
    const from = parent.get(edge.from);
    const to = parent.get(edge.to);
    if (from === to) return false;
    return central.has(from) !== central.has(to) || Boolean(tree && central.has(from) && central.has(to));
  });
  const context = aggregate(level, adjacent);
  const neighbors = new Map();
  for (const [i, link] of context.links.entries()) {
    link.context = true;
    if (central.has(link.from) && central.has(link.to)) {
      link.outerRoute = i % 2 ? 'bottom' : 'top';
      continue;
    }
    const [inner, outer] = central.has(link.from) ? [link.from, link.to] : [link.to, link.from];
    if (!neighbors.has(outer)) neighbors.set(outer, new Set());
    neighbors.get(outer).add(inner);
  }
  return {
    primary, context, central, neighbors,
    links: [...primary.links, ...context.links],
    index: new Map([...primary.index, ...context.index]),
    items: [...central, ...neighbors.keys()]
  };
}

function shownFocus(level = detail) {
  return focusedGraphs?.[level];
}

function primaryLinks(level = detail) {
  return shownFocus(level)?.primary.links ?? graphs[level];
}

function shownItems() {
  return studyCamera?.items ?? shownFocus()?.items ?? groups[detail];
}

function displayPoint(item) {
  return studyCamera?.positions?.get(item.id) ?? arrangedPoints.get(item) ?? item;
}

function displayRadius(item) {
  return screenRadius(item) / scale();
}

function screenPlacement(item, point) {
  const override = pointOverrides.get(item);
  const position = override ? { x:override.x*view.width, y:override.y*view.height } : point;
  arrangedPoints.set(item, worldPoint(position.x, position.y));
}

function rememberDisplayPosition(item, x, y) {
  if (!arrangedPoints.has(item)) return;
  pointOverrides.set(item, {
    x: Math.max(18, Math.min(view.width-18,x)) / view.width,
    y: Math.max(18, Math.min(view.height-18,y)) / view.height
  });
}

function arrangeClusterTree(tree) {
  const yOrder = new Map();
  let leafCount = 0;
  function place(node) {
    const children = tree.children.get(node);
    const order = children.length
      ? children.map(place).reduce((sum, y) => sum+y, 0)/children.length
      : leafCount++;
    yOrder.set(node, order);
    return order;
  }
  tree.roots.forEach(place);
  const deepest = Math.max(...tree.depth.values());
  for (const node of tree.members) {
    const x = view.width*(deepest ? .24 + .54*tree.depth.get(node)/deepest : .50);
    const y = view.height*(leafCount > 1 ? .26 + .48*yOrder.get(node)/(leafCount-1) : .50);
    screenPlacement(node, { x, y });
  }
}

function arrangeFocus() {
  arrangedPoints.clear();
  const focus = shownFocus();
  if (!focus) return;
  if (clusterTree && detail === 'concepts') arrangeClusterTree(clusterTree);

  const rails = { left:[], right:[], top:[], bottom:[] };
  for (const [item, contacts] of focus.neighbors) {
    const anchors = [...contacts].map(node => screenPoint(displayPoint(node)));
    const a = centerOf(anchors);
    const location = anchors.some(p => p.x < view.width*.36) && anchors.some(p => p.x > view.width*.64)
      ? (a.y < view.height*.50 ? 'top' : 'bottom')
      : (a.x <= view.width*.50 ? 'left' : 'right');
    rails[location].push({ item, anchor:a });
  }
  const busy = [...focus.central].map(item => ({
    ...screenPoint(displayPoint(item)), radius:screenRadius(item)
  }));
  for (const [side, entries] of Object.entries(rails)) {
    if (!entries.length) continue;
    const vertical = side === 'left' || side === 'right';
    const extent = vertical ? view.height : view.width;
    const padding = Math.min(vertical ? 70 : 98, extent*.25);
    const span = Math.max(1,extent-2*padding);
    const capacity = Math.max(1,Math.floor(span/44)+1);
    const columns = Math.ceil(entries.length/capacity);
    const crossSize = vertical ? view.width : view.height;
    const margin = Math.min(vertical ? 58 : 64, crossSize*.14);
    const advance = Math.min(56, (crossSize*.23-margin)/columns);
    const key = vertical ? 'y' : 'x';
    entries.sort((a,b) => a.anchor[key]-b.anchor[key] || a.item.id.localeCompare(b.item.id));
    const possible = [];
    for (let column=0; column<columns+1; column++) {
      const across = margin + column*advance;
      const rail = side === 'left' || side === 'top' ? across : crossSize-across;
      for (let row=0; row<capacity; row++) {
        const along = capacity > 1 ? padding + row*span/(capacity-1) : extent/2;
        possible.push(vertical ? { x:rail, y:along } : { x:along, y:rail });
      }
    }
    entries.forEach(({item}, index) => {
      const ideal = entries.length > 1 ? padding+index*span/(entries.length-1) : extent*.28;
      let point = null;
      let score = Infinity;
      for (const candidate of possible) {
        if (busy.some(p => Math.hypot(p.x-candidate.x,p.y-candidate.y) < p.radius+25)) continue;
        const cost = Math.abs(candidate[key]-ideal) + Math.abs((vertical ? candidate.x : candidate.y) -
          (side === 'left' || side === 'top' ? margin : crossSize-margin))*2;
        if (cost < score) {
          point = candidate;
          score = cost;
        }
      }
      const fallback = possible[Math.min(possible.length-1, index)];
      screenPlacement(item, point ?? fallback);
      busy.push({ ...screenPoint(displayPoint(item)), radius:14 });
    });
  }
}
