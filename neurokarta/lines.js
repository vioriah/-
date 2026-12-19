const pathCache = new WeakMap();
let levelTransition = null;

function connectionPath(link) {
  const { from, to } = link;
  const start = displayPoint(from);
  const end = displayPoint(to);
  const sourceRadius = displayRadius(from);
  const targetRadius = displayRadius(to);
  const treeBranch = !link.context && clusterTree?.members.has(from) && clusterTree.members.has(to);
  const outside = link.outerRoute && (link.outerRoute === 'top' ? view.height*.16 : view.height*.84);
  const controls = outside ? [start,end].map(p => worldPoint(screenPoint(p).x,outside)) : [];
  const coordinates = [start.x,start.y,end.x,end.y,sourceRadius,targetRadius,...controls.flatMap(p => [p.x,p.y])];
  const cached = pathCache.get(link);
  if (cached && cached.coordinates.every((value, i) => value === coordinates[i]) && cached.treeBranch === treeBranch) return cached.path;

  const dx = end.x-start.x;
  const dy = end.y-start.y;
  const length = Math.hypot(dx, dy);
  const distance = Math.max(length, 16);
  const ux = length ? dx/length : 1;
  const uy = length ? dy/length : 0;
  const side = from.id < to.id ? 1 : -1;
  const offset = (link.lane ?? 0) * 25;
  const bow = Math.min(44, .085*distance) * side;
  const anchors = controls.length ? controls : [.32, .68].map((along, i) => {
    const across = offset + (i ? .57 : 1) * bow;
    return { x: start.x + distance*ux*along - uy*across, y: start.y + distance*uy*along + ux*across };
  });
  const source = point(start.x, start.y, treeBranch ? (dx < 0 ? Math.PI : 0) : Math.atan2(anchors[0].y-start.y, anchors[0].x-start.x),
    Math.min(sourceRadius*.86, distance*.17));
  const target = point(end.x, end.y, treeBranch ? (dx < 0 ? 0 : Math.PI) : Math.atan2(anchors[1].y-end.y, anchors[1].x-end.x),
    Math.min(targetRadius*.91, distance*.17));
  const points = [source, ...anchors, target];
  const tangents = points.map((p, i) => {
    const before = points[Math.max(0, i-1)];
    const after = points[Math.min(points.length-1, i+1)];
    const span = Math.hypot(after.x-before.x, after.y-before.y) || 1;
    return { x: (after.x-before.x)/span, y: (after.y-before.y)/span };
  });
  const x = (source.x + target.x)/2;
  const segments = treeBranch ? [{ a:source, b:{x,y:source.y}, c:{x,y:target.y}, d:target }] : points.slice(1).map((d, i) => {
    const a = points[i];
    const reach = Math.hypot(d.x-a.x, d.y-a.y)*.30;
    return {
      a,
      b: { x: a.x + reach*tangents[i].x, y: a.y + reach*tangents[i].y },
      c: { x: d.x - reach*tangents[i+1].x, y: d.y - reach*tangents[i+1].y },
      d
    };
  });
  const samples = [{ ...source, distance: 0 }];
  let last = source;
  let total = 0;
  for (const segment of segments) for (let i=1; i<=10; i++) {
    const next = cubic(segment, i/10);
    total += Math.hypot(next.x-last.x, next.y-last.y);
    samples.push({ ...next, distance: total });
    last = next;
  }
  const xs = samples.map(sample => sample.x);
  const ys = samples.map(sample => sample.y);
  const bounds = { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
  const path = { from, to, segments, samples, distance: total, bounds };
  pathCache.set(link, { coordinates, path, treeBranch });
  return path;
}

function atDistance(path, fraction) {
  const target = path.distance * Math.max(0, Math.min(1, fraction));
  const samples = path.samples;
  const index = samples.findIndex(item => item.distance >= target);
  if (index < 0) return samples.at(-1);
  if (index === 0) return samples[0];
  const a = samples[index-1];
  const b = samples[index];
  const t = (target-a.distance)/(b.distance-a.distance || 1);
  return interpolatePoint(a, b, t);
}

function rotatePoint(x, y, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: x*cos - y*sin, y: x*sin + y*cos };
}

function screenPoint(p) {
  const k = scale();
  const delta = rotatePoint(p.x-view.cx, p.y-view.cy, view.angle);
  return {
    x: view.width/2 + view.dx + delta.x*k,
    y: view.height/2 + view.dy + delta.y*k
  };
}

function canvasPoint(clientX, clientY) {
  const rect = viewport.getBoundingClientRect();
  return worldPoint(clientX-rect.left, clientY-rect.top);
}

function worldPoint(screenX, screenY) {
  const k = scale();
  const x = (screenX - view.width/2 - view.dx)/k;
  const y = (screenY - view.height/2 - view.dy)/k;
  const delta = rotatePoint(x, y, -view.angle);
  return { x: view.cx + delta.x, y: view.cy + delta.y };
}

function tracePath(segments) {
  ctx.beginPath();
  ctx.moveTo(segments[0].a.x, segments[0].a.y);
  for (const { b,c,d } of segments) ctx.bezierCurveTo(b.x,b.y,c.x,c.y,d.x,d.y);
}

function interpolatePoint(a, b, t) {
  return { x: a.x + (b.x-a.x)*t, y: a.y + (b.y-a.y)*t };
}

function startLevelTransition(previous, next) {
  levelTransition = null;
  if (compactMotion.matches || !view.width || !view.height) return;
  const splitting = levelsOrder.indexOf(previous) < levelsOrder.indexOf(next);
  const coarse = splitting ? previous : next;
  const fine = splitting ? next : previous;
  const parentById = graphMembers[coarse];
  const parts = primaryLinks(fine).map(link => {
    const parent = shownLinkIndex(coarse).get(link.edges[0]);
    const origin = parentById.get(membersOf(link.from)[0].id);
    return {
      link,
      parent,
      origin,
      reversed: parent?.to === origin
    };
  });
  levelTransition = { coarse, fine, parts, splitting, start: performance.now() };
}

function drawLevelTransition(now) {
  if (!levelTransition) return false;
  const { coarse, parts, splitting, start } = levelTransition;
  const elapsed = Math.max(0, now-start)/230;
  if (elapsed >= 1) {
    levelTransition = null;
    return false;
  }
  const eased = elapsed*elapsed*(3-2*elapsed);
  const spread = splitting ? eased : 1-eased;
  const k = scale();
  ctx.save();
  ctx.globalAlpha = 1-spread;
  for (const parent of primaryLinks(coarse)) {
    tracePath(connectionPath(parent).segments);
    ctx.lineWidth = linkWidth(parent)/k;
    ctx.strokeStyle = rgba(parent.from, .62);
    ctx.stroke();
  }
  ctx.globalAlpha = spread;
  for (const { link, parent, origin, reversed } of parts) {
    const fine = connectionPath(link).segments;
    const ancestor = parent ? connectionPath(parent).segments : null;
    const segments = fine.map((segment, i) => {
      const coarseSegment = ancestor?.[reversed ? fine.length-1-i : i];
      const result = {};
      for (const [key, opposite] of [['a','d'],['b','c'],['c','b'],['d','a']]) {
        const initial = coarseSegment?.[reversed ? opposite : key] ?? origin;
        result[key] = interpolatePoint(initial, segment[key], spread);
      }
      return result;
    });
    tracePath(segments);
    ctx.lineWidth = linkWidth(link)/k;
    ctx.strokeStyle = rgba(link.from, connectionIsSelected(link) ? .93 : .67);
    ctx.stroke();
  }
  ctx.restore();
  requestDraw();
  return true;
}
