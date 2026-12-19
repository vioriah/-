// Keep prerequisite edges separate from the signal graph and the connection editor.
function studyPrerequisites(targetId, depth, prerequisitesById) {
  const distance = new Map([[targetId, 0]]);
  const reachable = [targetId];
  for (const id of reachable) {
    const level = distance.get(id);
    if (level >= depth) continue;
    for (const prerequisite of prerequisitesById.get(id) ?? []) {
      if (distance.has(prerequisite)) continue;
      distance.set(prerequisite, level + 1);
      reachable.push(prerequisite);
    }
  }

  const dependencies = new Map(reachable.map(id => [
    id, [...new Set(prerequisitesById.get(id) ?? [])].filter(dep => distance.has(dep)).sort()
  ]));
  const arrows = [...dependencies].flatMap(([to, prerequisites]) => prerequisites.map(from => ({ from, to })));

  // Tarjan's components finish dependency-first because traversal follows each
  // topic to its prerequisites. Members of a cycle have no valid internal order.
  const index = new Map();
  const lowLink = new Map();
  const stack = [];
  const inStack = new Set();
  const ordered = [];
  const cycles = [];
  function visit(id) {
    index.set(id, index.size);
    lowLink.set(id, index.get(id));
    stack.push(id);
    inStack.add(id);
    for (const dependency of dependencies.get(id)) {
      if (!index.has(dependency)) {
        visit(dependency);
        lowLink.set(id, Math.min(lowLink.get(id), lowLink.get(dependency)));
      } else if (inStack.has(dependency)) {
        lowLink.set(id, Math.min(lowLink.get(id), index.get(dependency)));
      }
    }
    if (lowLink.get(id) !== index.get(id)) return;
    const component = [];
    let member;
    do {
      member = stack.pop();
      inStack.delete(member);
      component.push(member);
    } while (member !== id);
    component.sort();
    ordered.push(...component);
    if (component.length > 1 || dependencies.get(id).includes(id)) cycles.push(component);
  }
  visit(targetId);
  const topics = ordered.filter(id => id !== targetId).map(id => ({ id, distance:distance.get(id) }));
  return { topics, arrows, cycles };
}

function studyRelationCategory(kind, title = '') {
  if (kind === 'Предпосылка') return 'requirement';
  if (kind === 'Аналогия' || /^аналогия(?:$|[^\p{L}])/iu.test(title.trim())) return 'analogy';
  if (kind === 'Применение') return 'application';
  if (kind === 'Метод') return 'method';
  return 'other';
}

function studyPaths(source, target, links, categories) {
  if (!source || !target || source === target) return [];
  const enabled = categories == null ? null : new Set(categories);
  const adjacency = new Map();
  const costOf = ({ link, reversed }) => 10 + (reversed ? 4 : 0) + (link.category === 'other' ? 1 : 0);
  function add(step) {
    if (!adjacency.has(step.from)) adjacency.set(step.from, new Map());
    const neighbors = adjacency.get(step.from);
    const old = neighbors.get(step.to);
    // Parallel lines are alternatives for one hop, rather than whole new paths.
    if (!old || costOf(step) < costOf(old) ||
        (costOf(step) === costOf(old) && step.link.id < old.link.id)) {
      neighbors.set(step.to, step);
    }
  }
  for (const link of links) {
    if (link.from === link.to || (enabled && !enabled.has(link.category))) continue;
    add({ link, from:link.from, to:link.to, reversed:false });
    add({ link, from:link.to, to:link.from, reversed:true });
  }
  for (const [id, neighbors] of adjacency) {
    adjacency.set(id, [...neighbors.values()].sort((a, b) => a.to.localeCompare(b.to)));
  }

  function shortest(start, blockedNodes, blockedNext) {
    const bestCost = new Map([[start, 0]]);
    const previous = new Map();
    const queue = [{ id:start, cost:0 }];
    while (queue.length) {
      // The finite map has few hundred nodes and only a handful of searches
      // per route. Reuse this bounded Dijkstra search for Yen's deviations.
      queue.sort((a, b) => b.cost - a.cost || b.id.localeCompare(a.id));
      const { id, cost } = queue.pop();
      if (cost !== bestCost.get(id)) continue;
      if (id === target) {
        const steps = [];
        let cursor = target;
        while (cursor !== start) {
          const step = previous.get(cursor);
          steps.push(step);
          cursor = step.from;
        }
        return steps.reverse();
      }
      for (const step of adjacency.get(id) ?? []) {
        if (blockedNodes.has(step.to) || (id === start && blockedNext.has(step.to))) continue;
        const nextCost = cost + costOf(step);
        if (nextCost >= (bestCost.get(step.to) ?? Infinity)) continue;
        bestCost.set(step.to, nextCost);
        previous.set(step.to, step);
        queue.push({ id:step.to, cost:nextCost });
      }
    }
    return null;
  }

  const first = shortest(source, new Set(), new Set());
  if (!first) return [];
  const paths = [first];
  const alternatives = new Map();
  for (let i = 1; i < 3; i++) {
    const previous = paths.at(-1);
    // Branch at each node of the last chosen path. Forbid nodes in the fixed
    // prefix and first hops already used by paths with that prefix.
    for (let j = 0; j < previous.length; j++) {
      const prefix = previous.slice(0, j);
      const blockedNodes = new Set(prefix.map(step => step.from));
      const blockedNext = new Set(paths.filter(path => path.length > j &&
        prefix.every((step, k) => step.to === path[k].to)).map(path => path[j].to));
      const suffix = shortest(previous[j].from, blockedNodes, blockedNext);
      if (!suffix) continue;
      const candidate = [...prefix, ...suffix];
      const key = JSON.stringify(candidate.map(step => step.to));
      alternatives.set(key, { path:candidate, key, cost:candidate.reduce((sum, step) => sum + costOf(step), 0) });
    }
    if (!alternatives.size) break;
    const best = [...alternatives.values()].sort((a, b) => a.cost - b.cost || a.key.localeCompare(b.key))[0];
    paths.push(best.path);
    alternatives.delete(best.key);
  }
  return paths;
}
