// Karakter laboratorium disamakan dengan Mecha Salvager dari pokemon_tower_041_050/public/renderer.js
const rows = [[3, 4, 5], [2, 0, 6], [1, 0, 7]];
const frameMs = 90;

export function createPenjinak() {
  return { row: 0, angle: 0, moving: false, started: 0, until: -Infinity };
}

export function stepPenjinak(actor, dx, dy, moved, now = performance.now()) {
  if (!dx && !dy) return;
  actor.row = rows[Math.sign(dy) + 1][Math.sign(dx) + 1];
  actor.angle = Math.atan2(dy, dx);
  actor.moving = Boolean(moved);
  if (moved && now >= actor.until) actor.started = now;
  actor.until = moved ? now + frameMs * 4 : -Infinity;
}

export function drawPenjinak(ctx, actor, footX, footY, now = performance.now()) {
  const walking = now < actor.until;
  const bob = walking ? Math.sin(((now - actor.started) / frameMs) * Math.PI) * 1.1 : 0;
  const cx = footX;
  const cy = footY - 10 + bob;

  // Bayangan di lantai
  ctx.fillStyle = '#0f172a88';
  ctx.beginPath();
  ctx.ellipse(footX, footY - 2, 8.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(actor.angle ?? 0);
  ctx.scale(0.66, 0.66);

  // Thruster kecil saat melangkah
  if (walking) {
    const flame = 7 + (Math.sin(now / 45) + 1) * 3;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - flame, -3);
    ctx.lineTo(-12, -1);
    ctx.moveTo(-12, 1);
    ctx.lineTo(-12 - flame, 3);
    ctx.lineTo(-12, 5);
    ctx.fill();
  }

  // Bahu & rangka Mecha
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.fillRect(-10, -13, 18, 26);
  ctx.strokeRect(-10, -13, 18, 26);

  // Kepala / Helm
  ctx.fillStyle = '#0ea5e9';
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(2, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Visor menyala
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(5, -5, 5, 10);

  // Emitter bilah energi di lengan kanan
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(4, 9, 10, 4);

  ctx.restore();
}
