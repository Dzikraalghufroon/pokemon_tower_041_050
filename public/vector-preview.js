// Draw the player's linear combination construction in Cartesian coordinates.
export function drawVectorPreview(plot, caption, a, b, c1, c2, dependent, target = { x: 7, y: 5 }) {
  const origin = { x: 0, y: 0 };
  const joint = a && Number.isFinite(c1) ? { x: c1 * a.x, y: c1 * a.y } : null;
  const end = joint && b && Number.isFinite(c2) ? { x: joint.x + c2 * b.x, y: joint.y + c2 * b.y } : null;
  const points = [target, joint, end].filter(Boolean);
  const overflow = points.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y) || Math.abs(p.x) > 500 || Math.abs(p.y) > 500);
  const visible = overflow ? [target] : points;
  const maxX = Math.max(4, ...visible.map(p => Math.abs(p.x)));
  const maxY = Math.max(4, ...visible.map(p => Math.abs(p.y)));
  const scale = Math.min(18, 145 / maxX, 76 / maxY);
  const cx0 = 170;
  const cy0 = 98;
  const project = p => [cx0 + p.x * scale, cy0 - p.y * scale];

  const layer = document.createDocumentFragment();
  function shape(tag, attributes) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    layer.append(node);
    return node;
  }
  function line(x1, y1, x2, y2, stroke, width, extra = {}) {
    shape('line', { x1, y1, x2, y2, stroke, 'stroke-width': width, ...extra });
  }
  function arrow(from, to, color, width) {
    const [x, y] = project(from);
    const [u, v] = project(to);
    const length = Math.hypot(u - x, v - y);
    if (length < 1) return;
    line(x, y, u, v, color, width);
    const head = Math.min(9, length * 0.45);
    const dx = ((u - x) / length) * head;
    const dy = ((v - y) / length) * head;
    shape('polygon', {
      points: `${u},${v} ${u - dx - dy / 2},${v - dy + dx / 2} ${u - dx + dy / 2},${v - dy - dx / 2}`,
      fill: color,
    });
  }

  // Subtle grid
  for (let gx = -12; gx <= 12; gx++) {
    const [px] = project({ x: gx, y: 0 });
    if (px > 4 && px < 336) line(px, 0, px, 196, '#1c2638', 1);
  }
  for (let gy = -8; gy <= 8; gy++) {
    const [, py] = project({ x: 0, y: gy });
    if (py > 4 && py < 192) line(0, py, 340, py, '#1c2638', 1);
  }

  // Axes
  line(0, cy0, 340, cy0, '#4d5d7a', 1.2);
  line(cx0, 0, cx0, 196, '#4d5d7a', 1.2);

  if (dependent && a && Math.hypot(a.x, a.y) > 1e-6) {
    const extent = 400 / Math.hypot(a.x, a.y);
    line(
      cx0 - a.x * extent,
      cy0 + a.y * extent,
      cx0 + a.x * extent,
      cy0 - a.y * extent,
      '#c084fc',
      2,
      { 'stroke-dasharray': '5 4' }
    );
  }

  if (!overflow && joint) arrow(origin, joint, '#38bdf8', 3.5);
  if (!overflow && end) arrow(joint, end, '#4ade80', 3.5);

  shape('circle', { cx: cx0, cy: cy0, r: 2.5, fill: '#e2e8f0' });

  if (!overflow && end) {
    const [ex, ey] = project(end);
    shape('circle', { cx: ex, cy: ey, r: 4.5, fill: 'none', stroke: '#4ade80', 'stroke-width': 2 });
  }

  // Target beacon
  const [tx, ty] = project(target);
  shape('circle', { cx: tx, cy: ty, r: 6, fill: 'none', stroke: '#facc15', 'stroke-width': 2 });
  line(tx, ty, tx, ty - 14, '#facc15', 2);
  shape('path', { d: `M${tx} ${ty - 15} l12 4 -12 4 z`, fill: '#facc15' });

  plot.replaceChildren(layer);
  const fmt = n => String(Number(n.toFixed(2)));
  let text = `Pilih dua Cipher dan masukkan bobot a, b untuk mencapai Target (${target.x}, ${target.y}).`;
  if (overflow) text = 'Nilai kombinasi terlalu besar untuk digambar.';
  else if (end) {
    const hit = Math.hypot(end.x - target.x, end.y - target.y) <= 1e-2;
    text = `Hasil a·v₁ + b·v₂ = (${fmt(end.x)}, ${fmt(end.y)}) ${hit ? '== TARGET!' : `vs Target (${target.x}, ${target.y})`}.`;
  } else if (joint) {
    text = `Langkah 1: a·v₁ = (${fmt(joint.x)}, ${fmt(joint.y)}). Masukkan b untuk melanjutkan.`;
  }
  if (dependent && a && b) {
    text += ` ${a.label} dan ${b.label} segaris (det = 0), hanya berada pada garis ungu!`;
  }
  caption.textContent = text;
}
