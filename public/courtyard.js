const TILE = 32;
const COLUMNS = 56;
const ROWS = 60;
const WIDTH = 480;
const HEIGHT = 320;
const SPAWN = [10, 14];

const TILE_FILES = {
  floor: 'floor.png',
  floor_grid: 'floor_grid.png',
  floor_dark: 'floor_dark.png',
  wall: 'wall.png',
  breach: 'breach.png',
  portal: 'portal.png',
};

const BLOCKED = new Set(['wall', 'breach']);

const ROOMS = [
  { id: 'spawn', x0: 4, y0: 8, x1: 16, y1: 20, floor: 'floor' },
  { id: 'portal', x0: 22, y0: 6, x1: 34, y1: 22, floor: 'floor' },
  { id: 'boss', x0: 22, y0: 36, x1: 36, y1: 54, floor: 'floor_dark' },
];

const CORRIDORS = [
  { id: 'c1', x0: 16, y0: 13, x1: 22, y1: 15, floor: 'floor_grid' },
];

const VENTS = [
  { dir: [0, -1], tiles: [[9, 7], [10, 7]] },
  { dir: [0, 1],  tiles: [[12, 21], [13, 21]] },
  { dir: [-1, 0], tiles: [[3, 14], [3, 15]] },
  { dir: [0, -1], tiles: [[18, 12], [19, 12]] },
  { dir: [0, 1],  tiles: [[18, 16], [19, 16]] },
  { dir: [0, -1], tiles: [[27, 5], [28, 5]] },
  { dir: [-1, 0], tiles: [[21, 9], [21, 10]] },
  { dir: [0, -1], tiles: [[25, 35], [26, 35]] },
  { dir: [0, 1],  tiles: [[30, 55], [31, 55]] },
  { dir: [-1, 0], tiles: [[21, 40], [21, 41]] },
  { dir: [1, 0],  tiles: [[37, 44], [37, 45]] },
];

const terrain = Array.from({ length: ROWS }, () => Array(COLUMNS).fill('space'));

function fillRect(kind, x0, y0, x1, y1) {
  for (let y = y0; y <= y1; y++) {
    const row = terrain[y];
    if (!row) continue;
    for (let x = x0; x <= x1 && x < COLUMNS; x++) {
      if (x >= 0) row[x] = kind;
    }
  }
}

function drawWallRing(x0, y0, x1, y1) {
  for (let y = y0 - 1; y <= y1 + 1; y++) {
    for (let x = x0 - 1; x <= x1 + 1; x++) {
      if (x < 0 || x >= COLUMNS || y < 0 || y >= ROWS) continue;
      if (x === x0 - 1 || x === x1 + 1 || y === y0 - 1 || y === y1 + 1) {
        if (terrain[y][x] === 'space') terrain[y][x] = 'wall';
      }
    }
  }
}

for (const r of ROOMS) fillRect(r.floor, r.x0, r.y0, r.x1, r.y1);
for (const c of CORRIDORS) fillRect(c.floor, c.x0, c.y0, c.x1, c.y1);
for (const r of ROOMS) drawWallRing(r.x0, r.y0, r.x1, r.y1);
for (const c of CORRIDORS) drawWallRing(c.x0, c.y0, c.x1, c.y1);

for (const v of VENTS) for (const [x,y] of v.tiles) terrain[y][x] = 'breach';

const SCENERY = [
  { x: 31, y: 9, type: 'terminal' },
  { x: 35, y: 13, type: 'portal', w: 1, h: 3, target: [29, 44] },
  { x: 28, y: 35, type: 'portal', w: 1, h: 1, target: [28, 20] },
  { x: 6, y: 9, type: 'crate' },
  { x: 15, y: 9, type: 'crate' },
];

const ENCOUNTERS = [
  { x: 32, y: 46, sprite: 'monster' },
  { x: 28, y: 14, sprite: 'drone' },
];

const DECOR_BOX = {
  portal:   { w: 2, h: 4, dx: -0.5, dy: -1.2 },
  terminal: { w: 1.5, h: 2, dx: -0.25, dy: -1 },
  capsule:  { w: 1, h: 2, dx: 0, dy: -1 },
  crate:    { w: 1, h: 1, dx: 0, dy: 0 },
};

function at(x, y) { return terrain[y]?.[x] ?? 'space'; }

export class Courtyard {
  constructor(canvas) {
    canvas.width = WIDTH; canvas.height = HEIGHT;
    this.ctx = canvas.getContext('2d'); this.ctx.imageSmoothingEnabled = false;
    this.player = { x: SPAWN[0], y: SPAWN[1], sprite: 'mecha' };
    this.sprites = {}; this.tiles = {};
    this.portalOpen = false;
    this.suctionEnabled = false;
    this.lastWind = 0;
    this.flashStart = -1e6;
    this.teleported = false;
    this.renderBg();
    
    for (const [k, f] of Object.entries({mecha:'adventurer', drone:'trainer', monster:'moss-monster'})) {
      const img = new Image(); img.src = `./sprites/${f}.png`; this.sprites[k] = img;
    }
    for (const [k, f] of Object.entries(TILE_FILES)) {
      const img = new Image(); img.src = `./sprites/tiles/${f}`; this.tiles[k] = img;
    }
    for (const k of ['terminal', 'crate', 'capsule']) {
      const img = new Image(); img.src = `./sprites/tiles/${k}.png`; this.tiles[k] = img;
    }
  }

  renderBg() {
    this.bgCanvas = document.createElement('canvas');
    this.bgCanvas.width = COLUMNS * TILE; this.bgCanvas.height = ROWS * TILE;
    const bctx = this.bgCanvas.getContext('2d');
    bctx.fillStyle = '#04060c'; bctx.fillRect(0, 0, this.bgCanvas.width, this.bgCanvas.height);
    for (let i = 0; i < 400; i++) {
      const x = Math.abs(Math.sin(i * 123.45) * this.bgCanvas.width);
      const y = Math.abs(Math.cos(i * 678.90) * this.bgCanvas.height);
      const alpha = Math.abs(Math.sin(i)) * 0.5 + 0.2;
      bctx.fillStyle = `rgba(200, 220, 255, ${alpha})`;
      bctx.fillRect(x, y, 1.5, 1.5);
    }
  }

  openPortal() { this.portalOpen = true; }

  ventCenter(v) {
    let sx = 0, sy = 0;
    for (const [x, y] of v.tiles) { sx += x; sy += y; }
    return [(sx / v.tiles.length + 0.5) * TILE, (sy / v.tiles.length + 0.5) * TILE];
  }

  windForce(x, y) {
    for (const v of VENTS) {
      const [dx, dy] = v.dir;
      const xs = v.tiles.map(t => t[0]);
      const ys = v.tiles.map(t => t[1]);
      const minX = Math.min(...xs), maxX = Math.max(...xs);
      const minY = Math.min(...ys), maxY = Math.max(...ys);
      if (dx === 0) {
        if (x < minX || x > maxX) continue;
        const dist = dy === -1 ? y - maxY : minY - y;
        if (dist >= 1 && dist <= 4) return [dx, dy];
      } else {
        if (y < minY || y > maxY) continue;
        const dist = dx === 1 ? minX - x : x - maxX;
        if (dist >= 1 && dist <= 4) return [dx, dy];
      }
    }
    return null;
  }

  stepWind(now) {
    if (!this.suctionEnabled || now - (this.lastWind || 0) < 320) return;
    const force = this.windForce(this.player.x, this.player.y);
    if (!force) return;
    this.lastWind = now;
    const nx = this.player.x + force[0], ny = this.player.y + force[1];
    if (at(nx, ny) === 'breach' || at(nx, ny) === 'space') {
      this.player.x = SPAWN[0];
      this.player.y = SPAWN[1];
      return;
    }
    if (this.canEnter(nx, ny)) { this.player.x = nx; this.player.y = ny; }
  }

  canEnter(x, y) {
    if (x < 0 || x >= COLUMNS || y < 0 || y >= ROWS) return false;
    const kind = at(x, y);
    if (BLOCKED.has(kind)) return false;
    if (SCENERY.some(s => s.type === 'portal' && !this.portalOpen && x >= s.x && x < s.x + (s.w || 1) && y >= s.y && y < s.y + (s.h || 1))) return false;
    if (SCENERY.some(s => s.type !== 'portal' && x === s.x && y === s.y)) return false;
    if (ENCOUNTERS.some(n => n.x === x && n.y === y)) return false;
    return true;
  }

  move(dx, dy) {
    const nx = this.player.x + dx, ny = this.player.y + dy;
    const p = SCENERY.find(s => s.type === 'portal' && nx >= s.x && nx < s.x + (s.w || 1) && ny >= s.y && ny < s.y + (s.h || 1));
    if (p && this.portalOpen) {
      [this.player.x, this.player.y] = p.target;
      this.flashStart = performance.now();
      return true;
    }
    if (this.canEnter(nx, ny)) {
      this.player.x = nx; this.player.y = ny; return true;
    }
    return false;
  }

  drawWind(ctx, time) {
    for (const v of VENTS) {
      const [dx, dy] = v.dir;
      const [bx, by] = this.ventCenter(v);
      const reach = TILE * 3.2;

      for (let i = 0; i < 8; i++) {
        const t = ((time / 700) + i / 8) % 1;
        const along = -reach + t * reach * 1.35;
        const jitter = ((i * 37) % 11) - 5;
        const ox = dy !== 0 ? jitter : 0;
        const oy = dx !== 0 ? jitter : 0;
        const alpha = Math.max(0, Math.sin(t * Math.PI)) * 0.7;
        ctx.strokeStyle = `rgba(175, 230, 255, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1 + (i % 3) * 0.4;
        ctx.beginPath();
        ctx.moveTo(bx + dx * along + ox, by + dy * along + oy);
        ctx.lineTo(bx + dx * along + ox + dx * 18, by + dy * along + oy + dy * 18);
        ctx.stroke();
      }

      const pulse = 0.18 + 0.12 * Math.sin(time / 260);
      const grad = ctx.createRadialGradient(bx, by, 2, bx, by, TILE * 1.4);
      grad.addColorStop(0, `rgba(150, 220, 255, ${pulse.toFixed(3)})`);
      grad.addColorStop(1, 'rgba(150, 220, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, TILE * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  draw(timeMs = 0) {
    const ctx = this.ctx;
    const { cameraX, cameraY } = this.state();
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.save();
    ctx.translate(-cameraX, -cameraY);
    if (this.bgCanvas) ctx.drawImage(this.bgCanvas, 0, 0);

    const x0 = Math.max(0, Math.floor(cameraX / TILE)), y0 = Math.max(0, Math.floor(cameraY / TILE));
    const x1 = Math.min(COLUMNS, Math.ceil((cameraX + WIDTH) / TILE)), y1 = Math.min(ROWS, Math.ceil((cameraY + HEIGHT) / TILE));

    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const k = at(x, y);
        if (k === 'space') continue;
        const img = this.tiles[k];
        if (img?.complete) ctx.drawImage(img, x * TILE, y * TILE, TILE, TILE);
        else { ctx.fillStyle = k === 'wall' ? '#1a2232' : '#454f65'; ctx.fillRect(x*TILE, y*TILE, TILE, TILE); }
      }
    }

    this.stepWind(timeMs);
    this.drawWind(ctx, timeMs);

    const inV = (p) => p.x * TILE >= cameraX - TILE && p.x * TILE < cameraX + WIDTH + TILE && p.y * TILE >= cameraY - TILE && p.y * TILE < cameraY + HEIGHT + TILE;
    const drawables = [
      ...SCENERY.filter(inV).map(s => ({ ...s, kind: 'decor' })),
      ...ENCOUNTERS.filter(inV).map(n => ({ ...n, kind: 'actor' })),
      { ...this.player, kind: 'actor' }
    ].sort((a, b) => a.y - b.y);

    for (const item of drawables) {
      const x = item.x * TILE, y = item.y * TILE;
      if (item.kind === 'decor') {
        const img = this.tiles[item.type];
        const box = DECOR_BOX[item.type] || { w: 1, h: 1, dx: 0, dy: 0 };
        const dx = (item.x + box.dx) * TILE;
        const dy = (item.y + box.dy) * TILE;
        const dw = box.w * TILE;
        const dh = box.h * TILE;

        if (item.type === 'portal') {
          const cx = dx + dw / 2;
          const cy = dy + dh / 2;
          const pulse = this.portalOpen ? 0.35 + 0.2 * Math.sin(timeMs / 260) : 0.12 + 0.05 * Math.sin(timeMs / 400);
          const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, dw * 1.1);
          glow.addColorStop(0, `rgba(90, 180, 255, ${pulse.toFixed(3)})`);
          glow.addColorStop(1, 'rgba(90, 180, 255, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(cx, cy, dw * 1.1, 0, Math.PI * 2);
          ctx.fill();
        }

        if (img?.complete) {
          if (item.type === 'portal' && !this.portalOpen) {
            ctx.globalAlpha = 0.55;
            ctx.drawImage(img, dx, dy, dw, dh);
            ctx.globalAlpha = 1;
            ctx.strokeStyle = 'rgba(255, 90, 90, 0.8)';
            ctx.lineWidth = 2;
            ctx.strokeRect(dx + 2, dy + 2, dw - 4, dh - 4);
          } else {
            ctx.drawImage(img, dx, dy, dw, dh);
          }
        } else {
          ctx.fillStyle = item.type === 'portal' ? '#60c0ff' : '#888';
          ctx.fillRect(dx, dy, dw, dh);
        }
      } else {
        const img = this.sprites[item.sprite];
        if (img?.complete) ctx.drawImage(img, x, y, TILE, TILE);
        else { ctx.fillStyle = item.sprite === 'mecha' ? '#9fd4ff' : '#f44'; ctx.fillRect(x, y, TILE, TILE); }
      }
    }

    const flash = timeMs - this.flashStart;
    if (flash >= 0 && flash < 320) {
      ctx.fillStyle = `rgba(180, 225, 255, ${(1 - flash / 320).toFixed(2)})`;
      ctx.fillRect(cameraX, cameraY, WIDTH, HEIGHT);
    }
    ctx.restore();
  }
  
  nearSignpost() { const {x,y} = this.player; return SCENERY.some(s => s.type === 'terminal' && Math.abs(s.x-x)+Math.abs(s.y-y)===1); }
  nearby() { const {x,y} = this.player; const id = ENCOUNTERS.findIndex(n => Math.abs(n.x-x)+Math.abs(n.y-y)===1); return id===-1?null:id; }
  state() { const {x,y} = this.player; return {x,y, cameraX: Math.min(Math.max(x*TILE+TILE/2-WIDTH/2, 0), COLUMNS*TILE-WIDTH), cameraY: Math.min(Math.max(y*TILE+TILE/2-HEIGHT/2, 0), ROWS*TILE-HEIGHT)}; }
}
