function drawStudyOverlay() {
  if (detail !== 'concepts') return;
  const arrows = studyOverlayArrows();
  if (!arrows.length) return;

  // The main renderer has restored its device-pixel transform here.
  const visible = new Set(shownItems());
  const lanes = new Map();
  const seen = new Set();
  for (const arrow of arrows) {
    const from = byId.get(arrow.from);
    const to = byId.get(arrow.to);
    if (from === to || !visible.has(from) || !visible.has(to)) continue;
    const key = JSON.stringify([arrow.from, arrow.to, arrow.category]);
    if (seen.has(key)) continue;
    seen.add(key);

    const pair = arrow.from < arrow.to
      ? JSON.stringify([arrow.from, arrow.to]) : JSON.stringify([arrow.to, arrow.from]);
    if (!lanes.has(pair)) lanes.set(pair, []);
    lanes.get(pair).push({ from, to });
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, view.width, view.height);
  ctx.clip();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const group of lanes.values()) {
    group.forEach(({ from, to }, index) => {
      drawStudyArrow(from, to, index - (group.length - 1) / 2);
    });
  }
  const target = byId.get(studyCamera.target);
  if (visible.has(target)) {
    const center = screenPoint(displayPoint(target));
    ctx.beginPath();
    ctx.arc(center.x, center.y, screenRadius(target) + 6, 0, 2 * Math.PI);
    ctx.setLineDash([]);
    ctx.strokeStyle = '#fffdf5';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = '#504274';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawStudyArrow(from, to, lane) {
  const a = screenPoint(displayPoint(from));
  const b = screenPoint(displayPoint(to));
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 1) return;

  const side = from.id < to.id ? 1 : -1;
  const bend = side * (-Math.max(22, Math.min(44, distance * .13)) + lane * 20);
  const middle = {
    x:(a.x + b.x) / 2 - dy / distance * bend,
    y:(a.y + b.y) / 2 + dx / distance * bend
  };
  const radiusA = screenRadius(from) + (from.id === studyCamera.target ? 8 : 3);
  const radiusB = screenRadius(to) + (to.id === studyCamera.target ? 8 : 3);
  const controlDistance = Math.hypot(middle.x - a.x, middle.y - a.y);
  const start = point(a.x, a.y, Math.atan2(middle.y - a.y, middle.x - a.x), Math.min(radiusA, controlDistance * .7));
  const angle = Math.atan2(b.y - middle.y, b.x - middle.x);
  const end = point(b.x, b.y, angle + Math.PI, Math.min(radiusB, controlDistance * .7));

  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.quadraticCurveTo(middle.x, middle.y, end.x, end.y);
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = '#fffdf5';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = '#504274';
  ctx.lineWidth = 2.1;
  ctx.stroke();

  const left = point(end.x, end.y, angle + 2.60, 7);
  const right = point(end.x, end.y, angle - 2.60, 7);
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(left.x, left.y);
  ctx.lineTo(end.x, end.y);
  ctx.lineTo(right.x, right.y);
  ctx.stroke();
}
