// Gua Gelap (48x32) — menggunakan aset pixel art LibreSprite (public/sprites/gua/)
// dan karakter Mecha Salvager (public/sprites/chars/) dengan pencahayaan lentera.

export const COLS = 48;
export const ROWS = 32;
export const TILE_SIZE = 32;

const T = {
  WALL: 0,
  FLOOR: 1,
  START: 2,
  B1: 3,
  B2: 4,
  B3: 5,
  B4: 6,
  EXIT: 7,
  PILLAR: 8,
};

export const rooms = [
  { id: 1, code: 'B1', name: 'Brankas determinan', flag: 'vault_unlocked', tileCode: T.B1, color: '#fbbf24', rgb: [251, 191, 36], tiles: [{ c: 18, r: 22 }, { c: 18, r: 23 }, { c: 18, r: 24 }], center: { c: 18, r: 23 }, spriteKey: 'doorB1' },
  { id: 2, code: 'B2', name: 'Kalibrasi SPL', flag: 'spl_calibrated', tileCode: T.B2, color: '#22d3ee', rgb: [34, 211, 238], tiles: [{ c: 23, r: 10 }, { c: 24, r: 10 }, { c: 25, r: 10 }], center: { c: 24, r: 10 }, spriteKey: 'doorB2' },
  { id: 3, code: 'B3', name: 'Lift matriks', flag: 'lift_activated', tileCode: T.B3, color: '#c084fc', rgb: [192, 132, 252], tiles: [{ c: 36, r: 13 }, { c: 37, r: 13 }, { c: 38, r: 13 }], center: { c: 37, r: 13 }, spriteKey: 'doorB3' },
  { id: 4, code: 'B4', name: 'Verifikasi rank', flag: 'skill_rank_verified', tileCode: T.B4, color: '#4ade80', rgb: [74, 222, 128], tiles: [{ c: 43, r: 19 }, { c: 43, r: 20 }, { c: 43, r: 21 }], center: { c: 43, r: 20 }, spriteKey: 'doorB4' },
];

export const labComplete = (flags) => rooms.every((room) => Boolean(flags[room.flag]));

const CAVE_ZONES = [
  { id: 'start', name: 'Gerbang Bos · Masuk Gua', x: 2, y: 21, w: 6, h: 7 },
  { id: 'r1', name: 'Ruang Gua 1 · Sektor B1', x: 11, y: 20, w: 7, h: 8 },
  { id: 'r2', name: 'Ruang Gua 2 · Pilar Tengah', x: 20, y: 12, w: 9, h: 9 },
  { id: 'r3', name: 'Ruang Gua 3 · Sungai Bawah Tanah', x: 31, y: 4, w: 9, h: 8 },
  { id: 'r4', name: 'Ruang Gua 4 · Aula Akhir', x: 34, y: 16, w: 9, h: 9 },
  { id: 'exit', name: 'Cahaya Permukaan · Menara L1', x: 44, y: 19, w: 3, h: 3 },
];

const EXIT_CENTER = { c: 45.5, r: 20.5 };
const START_SPAWN = { x: 4.5 * TILE_SIZE, y: 24.5 * TILE_SIZE };
const RETURN_SPAWN = { x: 41.5 * TILE_SIZE, y: 20.5 * TILE_SIZE };

const LIGHT_RADIUS = 132;
const PLAYER_RADIUS = 10;
const PLAYER_SPEED = 128;

const CRYSTALS = [
  { c: 2, r: 21, color: 'rgba(96, 165, 250, 0.28)' },
  { c: 13, r: 17, color: 'rgba(167, 139, 250, 0.28)' },
  { c: 14, r: 29, color: 'rgba(251, 191, 36, 0.25)' },
  { c: 17, r: 13, color: 'rgba(56, 189, 248, 0.28)' },
  { c: 28, r: 3, color: 'rgba(129, 140, 248, 0.28)' },
  { c: 39, r: 5, color: 'rgba(34, 211, 238, 0.30)' },
  { c: 31, r: 23, color: 'rgba(52, 211, 153, 0.28)' },
  { c: 41, r: 16, color: 'rgba(56, 189, 248, 0.28)' },
  { c: 41, r: 24, color: 'rgba(167, 139, 250, 0.28)' },
];

const MUSHROOMS = [
  { c: 6, r: 27 },
  { c: 11, r: 20 },
  { c: 20, r: 20 },
  { c: 28, r: 13 },
  { c: 32, r: 10 },
  { c: 34, r: 17 },
];

function hash2D(c, r) {
  const n = Math.sin(c * 127.1 + r * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function buildCaveData() {
  const tilemap = Array.from({ length: ROWS }, () => Array(COLS).fill(T.WALL));
  const noise = Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, (_, c) => hash2D(c, r))
  );
  const streamTiles = new Set();

  const carveRect = (x, y, w, h, code = T.FLOOR) => {
    for (let r = y; r < y + h; r++) {
      for (let c = x; c < x + w; c++) {
        if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
          tilemap[r][c] = code;
        }
      }
    }
  };

  // Ruangan utama sesuai peta_gua_aljabar_linear.html
  for (const z of CAVE_ZONES) {
    carveRect(z.x, z.y, z.w, z.h, T.FLOOR);
  }

  // Lorong penghubung & ceruk eksplorasi
  carveRect(8, 23, 3, 3);
  carveRect(12, 28, 3, 2);
  carveRect(13, 17, 3, 3);
  carveRect(18, 22, 5, 3);
  carveRect(21, 21, 3, 3);
  carveRect(17, 13, 3, 3);
  carveRect(23, 6, 3, 6);
  carveRect(26, 6, 5, 3);
  carveRect(27, 3, 3, 3);
  carveRect(36, 12, 3, 4);
  carveRect(31, 21, 3, 3);
  carveRect(43, 19, 2, 3);

  // Titik START, EXIT, dan Pilar Tengah
  tilemap[24][3] = T.START;
  tilemap[24][4] = T.START;
  tilemap[20][45] = T.EXIT;
  tilemap[20][46] = T.EXIT;
  tilemap[16][24] = T.PILLAR;

  // Sungai bawah tanah di Ruang 3
  for (let c = 32; c <= 39; c++) streamTiles.add(`${c},4`);
  for (let c = 31; c <= 34; c++) streamTiles.add(`${c},11`);

  // Pasang barrier pintu B1..B4
  for (const door of rooms) {
    for (const { c, r } of door.tiles) {
      tilemap[r][c] = door.tileCode;
    }
  }

  return { tilemap, noise, streamTiles };
}

function loadImg(src) {
  const img = new Image();
  img.ready = false;
  img.onload = () => { img.ready = true; };
  img.src = `${src}?v=1`;
  return img;
}

export class Cave {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;

    this.lightCanvas = document.createElement('canvas');
    this.lightCtx = this.lightCanvas.getContext('2d');

    const { tilemap, noise, streamTiles } = buildCaveData();
    this.tilemap = tilemap;
    this.noise = noise;
    this.streamTiles = streamTiles;

    // Aset pixel art hasil LibreSprite (public/sprites/gua/)
    this.tiles = {
      floor: loadImg('./sprites/gua/cave_floor.png'),
      floorAlt: loadImg('./sprites/gua/cave_floor_alt.png'),
      wallTop: loadImg('./sprites/gua/cave_wall_top.png'),
      wallFront: loadImg('./sprites/gua/cave_wall_front.png'),
      pillar: loadImg('./sprites/gua/cave_pillar.png'),
      stream: loadImg('./sprites/gua/cave_stream.png'),
      start: loadImg('./sprites/gua/cave_start.png'),
      exit: loadImg('./sprites/gua/cave_exit.png'),
      doorB1: loadImg('./sprites/gua/door_locked_b1.png'),
      doorB2: loadImg('./sprites/gua/door_locked_b2.png'),
      doorB3: loadImg('./sprites/gua/door_locked_b3.png'),
      doorB4: loadImg('./sprites/gua/door_locked_b4.png'),
      doorOpen: loadImg('./sprites/gua/door_open.png'),
      crystal: loadImg('./sprites/gua/cave_crystal.png'),
      mushroom: loadImg('./sprites/gua/cave_mushroom.png'),
      lantern: loadImg('./sprites/gua/lantern.png'),
    };

    // Karakter Mecha Salvager (konsisten dengan arena stasiun)
    this.mecha = {
      idle: [
        loadImg('./sprites/chars/mecha_idle_0.png'),
        loadImg('./sprites/chars/mecha_idle_1.png'),
      ],
      walkDown: [
        loadImg('./sprites/chars/mecha_walk_down_0.png'),
        loadImg('./sprites/chars/mecha_walk_down_1.png'),
        loadImg('./sprites/chars/mecha_walk_down_2.png'),
      ],
      walkRight: [
        loadImg('./sprites/chars/mecha_walk_right_0.png'),
        loadImg('./sprites/chars/mecha_walk_right_1.png'),
        loadImg('./sprites/chars/mecha_walk_right_2.png'),
      ],
    };

    this.player = {
      x: START_SPAWN.x,
      y: START_SPAWN.y,
      facingX: 1,
      facingY: 0,
      moving: false,
      radius: PLAYER_RADIUS,
    };
    this.camera = { x: this.player.x, y: this.player.y };
    this.flickerTimer = 0;
    this.viewW = 640;
    this.viewH = 384;
    this.resize(640, 384);
  }

  resize(width, height) {
    this.viewW = width;
    this.viewH = height;
    if (this.canvas.width !== width) this.canvas.width = width;
    if (this.canvas.height !== height) this.canvas.height = height;
    if (this.lightCanvas.width !== width) this.lightCanvas.width = width;
    if (this.lightCanvas.height !== height) this.lightCanvas.height = height;
    this.ctx.imageSmoothingEnabled = false;
  }

  enter(fromTower = false) {
    const sp = fromTower ? RETURN_SPAWN : START_SPAWN;
    this.player.x = sp.x;
    this.player.y = sp.y;
    this.player.facingX = fromTower ? -1 : 1;
    this.player.facingY = 0;
    this.camera.x = sp.x;
    this.camera.y = sp.y;
    this.flickerTimer = 0;
  }

  triggerWrongFeedback() {
    this.flickerTimer = 0.65;
  }

  state() {
    const col = Math.floor(this.player.x / TILE_SIZE);
    const row = Math.floor(this.player.y / TILE_SIZE);
    let zone = 'Lorong Gua Gelap';
    for (const z of CAVE_ZONES) {
      if (col >= z.x && col < z.x + z.w && row >= z.y && row < z.y + z.h) {
        zone = z.name;
        break;
      }
    }
    return { x: this.player.x, y: this.player.y, col, row, zone };
  }

  isSolid(c, r, flags) {
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return true;
    const code = this.tilemap[r][c];
    if (code === T.WALL || code === T.PILLAR) return true;
    if (code >= T.B1 && code <= T.B4) {
      const door = rooms.find((d) => d.tileCode === code);
      return door ? !flags[door.flag] : true;
    }
    return false;
  }

  collidesAt(nx, ny, radius, flags) {
    const left = Math.floor((nx - radius) / TILE_SIZE);
    const right = Math.floor((nx + radius) / TILE_SIZE);
    const top = Math.floor((ny - radius) / TILE_SIZE);
    const bottom = Math.floor((ny + radius) / TILE_SIZE);
    for (let r = top; r <= bottom; r++) {
      for (let c = left; c <= right; c++) {
        if (this.isSolid(c, r, flags)) return true;
      }
    }
    return false;
  }

  update(dt, dx, dy, flags, lockedInput = false) {
    if (this.flickerTimer > 0) {
      this.flickerTimer = Math.max(0, this.flickerTimer - dt);
    }

    if (!lockedInput && (dx !== 0 || dy !== 0)) {
      const len = Math.hypot(dx, dy);
      const nx = dx / len;
      const ny = dy / len;
      this.player.facingX = nx;
      this.player.facingY = ny;
      this.player.moving = true;

      const stepX = nx * PLAYER_SPEED * dt;
      const stepY = ny * PLAYER_SPEED * dt;
      if (!this.collidesAt(this.player.x + stepX, this.player.y, this.player.radius, flags)) {
        this.player.x += stepX;
      }
      if (!this.collidesAt(this.player.x, this.player.y + stepY, this.player.radius, flags)) {
        this.player.y += stepY;
      }
    } else {
      this.player.moving = false;
    }

    const lerp = 1 - Math.exp(-9 * dt);
    this.camera.x += (this.player.x - this.camera.x) * lerp;
    this.camera.y += (this.player.y - this.camera.y) * lerp;
  }

  nearbyDoor(flags) {
    let best = null;
    let bestDist = TILE_SIZE * 2.0;
    for (const door of rooms) {
      if (flags[door.flag]) continue;
      const cx = (door.center.c + 0.5) * TILE_SIZE;
      const cy = (door.center.r + 0.5) * TILE_SIZE;
      const dist = Math.hypot(this.player.x - cx, this.player.y - cy);
      if (dist < bestDist) {
        bestDist = dist;
        best = door;
      }
    }
    return best;
  }

  nearExit(flags) {
    if (!labComplete(flags)) return false;
    const ex = EXIT_CENTER.c * TILE_SIZE;
    const ey = EXIT_CENTER.r * TILE_SIZE;
    return Math.hypot(this.player.x - ex, this.player.y - ey) <= TILE_SIZE * 1.9;
  }

  pickMechaFrame(timeMs) {
    const p = this.player;
    if (p.moving) {
      const side = Math.abs(p.facingX) >= Math.abs(p.facingY) * 0.7;
      if (side) {
        const list = this.mecha.walkRight;
        return { img: list[Math.floor(timeMs / 135) % list.length], flipX: p.facingX < 0 };
      }
      const list = this.mecha.walkDown;
      return { img: list[Math.floor(timeMs / 135) % list.length], flipX: false };
    }
    const idle = this.mecha.idle;
    return { img: idle[Math.floor(timeMs / 420) % idle.length], flipX: p.facingX < -0.25 };
  }

  draw(timeMs, flags, modalOpen = false) {
    const ctx = this.ctx;
    const timeSec = timeMs / 1000;
    ctx.imageSmoothingEnabled = false;

    const worldW = COLS * TILE_SIZE;
    const worldH = ROWS * TILE_SIZE;
    const offsetX = Math.round(Math.min(0, Math.max(this.viewW - worldW, this.viewW / 2 - this.camera.x)));
    const offsetY = Math.round(Math.min(0, Math.max(this.viewH - worldH, this.viewH / 2 - this.camera.y)));

    ctx.fillStyle = '#04060c';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Hitung rentang tile yang terlihat untuk performa optimal
    const c0 = Math.max(0, Math.floor(-offsetX / TILE_SIZE) - 1);
    const c1 = Math.min(COLS - 1, Math.ceil((this.viewW - offsetX) / TILE_SIZE) + 1);
    const r0 = Math.max(0, Math.floor(-offsetY / TILE_SIZE) - 1);
    const r1 = Math.min(ROWS - 1, Math.ceil((this.viewH - offsetY) / TILE_SIZE) + 1);

    ctx.save();
    ctx.translate(offsetX, offsetY);

    // 1. Tile lantai, dinding, sungai, start, exit, pilar
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const px = c * TILE_SIZE;
        const py = r * TILE_SIZE;
        const code = this.tilemap[r][c];
        if (code === T.WALL) {
          const isFront = r + 1 < ROWS && this.tilemap[r + 1][c] !== T.WALL;
          const wallImg = isFront ? this.tiles.wallFront : this.tiles.wallTop;
          if (wallImg.ready) ctx.drawImage(wallImg, px, py, TILE_SIZE, TILE_SIZE);
          else {
            ctx.fillStyle = isFront ? '#222b3e' : '#111622';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          }
        } else {
          const useAlt = this.noise[r][c] > 0.78 || (c * 17 + r * 31) % 5 === 0;
          const floorImg = useAlt ? this.tiles.floorAlt : this.tiles.floor;
          if (floorImg.ready) ctx.drawImage(floorImg, px, py, TILE_SIZE, TILE_SIZE);
          else {
            ctx.fillStyle = '#2d3544';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          }

          if (this.streamTiles.has(`${c},${r}`)) {
            if (this.tiles.stream.ready) ctx.drawImage(this.tiles.stream, px, py, TILE_SIZE, TILE_SIZE);
            const shimmer = 0.08 + 0.08 * Math.sin(timeSec * 3.0 + c * 0.9);
            ctx.fillStyle = `rgba(103, 232, 249, ${shimmer.toFixed(3)})`;
            ctx.fillRect(px, py + 5, TILE_SIZE, TILE_SIZE - 10);
          } else if (code === T.START && this.tiles.start.ready) {
            ctx.drawImage(this.tiles.start, px, py, TILE_SIZE, TILE_SIZE);
          } else if (code === T.EXIT) {
            if (this.tiles.exit.ready) ctx.drawImage(this.tiles.exit, px, py, TILE_SIZE, TILE_SIZE);
            const pulse = labComplete(flags) ? 0.25 + 0.16 * Math.sin(timeSec * 3.5) : 0.08;
            ctx.fillStyle = `rgba(165, 243, 252, ${pulse.toFixed(3)})`;
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          } else if (code === T.PILLAR && this.tiles.pillar.ready) {
            ctx.drawImage(this.tiles.pillar, px, py, TILE_SIZE, TILE_SIZE);
          }
        }
      }
    }

    // 2. Dekorasi kristal & jamur bercahaya
    for (const cr of CRYSTALS) {
      if (cr.c < c0 || cr.c > c1 || cr.r < r0 || cr.r > r1) continue;
      const px = cr.c * TILE_SIZE;
      const py = cr.r * TILE_SIZE;
      if (this.tiles.crystal.ready) ctx.drawImage(this.tiles.crystal, px, py, TILE_SIZE, TILE_SIZE);
    }
    for (const m of MUSHROOMS) {
      if (m.c < c0 || m.c > c1 || m.r < r0 || m.r > r1) continue;
      const px = m.c * TILE_SIZE;
      const py = m.r * TILE_SIZE;
      if (this.tiles.mushroom.ready) ctx.drawImage(this.tiles.mushroom, px, py, TILE_SIZE, TILE_SIZE);
    }

    // 3. Pintu B1..B4 (terkunci vs terbuka)
    for (const door of rooms) {
      const unlocked = Boolean(flags[door.flag]);
      const spr = unlocked ? this.tiles.doorOpen : this.tiles[door.spriteKey];
      for (const { c, r } of door.tiles) {
        const px = c * TILE_SIZE;
        const py = r * TILE_SIZE;
        if (spr && spr.ready) {
          ctx.drawImage(spr, px, py, TILE_SIZE, TILE_SIZE);
        } else {
          ctx.fillStyle = unlocked ? 'rgba(16,185,129,0.2)' : '#3b2420';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        }
      }
      // Label ID ringkas di tengah pintu
      const lx = (door.center.c + 0.5) * TILE_SIZE;
      const ly = (door.center.r + 0.5) * TILE_SIZE;
      ctx.font = 'bold 9px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(4, 6, 12, 0.85)';
      ctx.fillRect(lx - 10, ly - 15, 20, 10);
      ctx.fillStyle = unlocked ? '#6ee7b7' : door.color;
      ctx.fillText(door.code, lx, ly - 10);
    }

    // 4. Karakter Mecha Salvager + Lentera kuningan
    const px = Math.round(this.player.x);
    const py = Math.round(this.player.y);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(px, py + 11, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    const { img, flipX } = this.pickMechaFrame(timeMs);
    ctx.save();
    ctx.translate(px, py);
    if (flipX) ctx.scale(-1, 1);
    if (img && img.ready) {
      ctx.drawImage(img, -19, -23, 38, 38);
    } else {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Lentera berada di sisi arah hadap pemain
    const lx = Math.round(px + this.player.facingX * 14);
    const ly = Math.round(py + this.player.facingY * 8 - 2 + Math.sin(timeSec * 4.2) * 1.2);
    if (this.tiles.lantern.ready) {
      ctx.drawImage(this.tiles.lantern, lx - 8, ly - 8, 16, 16);
    } else {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(lx, ly, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // 5. Lapisan Kegelapan (Fog of War) + destination-out + flicker
    this.drawDarknessOverlay(timeSec, offsetX, offsetY, flags);

    // 6. Prompt Mengambang [E]
    if (!modalOpen) {
      const door = this.nearbyDoor(flags);
      if (door) {
        const sx = offsetX + (door.center.c + 0.5) * TILE_SIZE;
        const sy = offsetY + (door.center.r - 0.65) * TILE_SIZE;
        this.drawPrompt(sx, sy, `[E] Periksa Pintu ${door.code} · ${door.name}`, door.color);
      } else if (this.nearExit(flags)) {
        const sx = offsetX + EXIT_CENTER.c * TILE_SIZE;
        const sy = offsetY + (EXIT_CENTER.r - 1.1) * TILE_SIZE;
        this.drawPrompt(sx, sy, '[E] Naik ke Menara L1', '#67e8f9');
      }
    }
  }

  drawDarknessOverlay(timeSec, offsetX, offsetY, flags) {
    const lctx = this.lightCtx;
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, this.viewW, this.viewH);
    lctx.fillStyle = 'rgba(4, 6, 12, 0.94)';
    lctx.fillRect(0, 0, this.viewW, this.viewH);

    lctx.globalCompositeOperation = 'destination-out';

    const px = offsetX + this.player.x;
    const py = offsetY + this.player.y;
    const flicker = Math.sin(timeSec * 3.1) * 4.5 + Math.sin(timeSec * 7.3) * 2.0;
    const dimFactor = this.flickerTimer > 0 ? 0.5 + 0.25 * Math.sin(timeSec * 45) : 1;
    const radius = Math.max(52, (LIGHT_RADIUS + flicker) * dimFactor);

    const pGrad = lctx.createRadialGradient(px, py, radius * 0.14, px, py, radius);
    pGrad.addColorStop(0, 'rgba(0,0,0,1)');
    pGrad.addColorStop(0.55, 'rgba(0,0,0,0.88)');
    pGrad.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = pGrad;
    lctx.beginPath();
    lctx.arc(px, py, radius, 0, Math.PI * 2);
    lctx.fill();

    // Pendar cahaya pintu B1–B4 sebagai penunjuk navigasi
    for (const door of rooms) {
      const unlocked = Boolean(flags[door.flag]);
      const dx = offsetX + (door.center.c + 0.5) * TILE_SIZE;
      const dy = offsetY + (door.center.r + 0.5) * TILE_SIZE;
      const dRad = (unlocked ? 56 : 48) + Math.sin(timeSec * 2.8 + door.id) * 5;
      const dg = lctx.createRadialGradient(dx, dy, 4, dx, dy, dRad);
      dg.addColorStop(0, unlocked ? 'rgba(0,0,0,0.72)' : 'rgba(0,0,0,0.62)');
      dg.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = dg;
      lctx.beginPath();
      lctx.arc(dx, dy, dRad, 0, Math.PI * 2);
      lctx.fill();
    }

    // Pendar titik Keluar (Cahaya Permukaan)
    const ex = offsetX + EXIT_CENTER.c * TILE_SIZE;
    const ey = offsetY + EXIT_CENTER.r * TILE_SIZE;
    const eRad = labComplete(flags) ? 86 + Math.sin(timeSec * 2.5) * 6 : 52;
    const eg = lctx.createRadialGradient(ex, ey, 6, ex, ey, eRad);
    eg.addColorStop(0, labComplete(flags) ? 'rgba(0,0,0,0.92)' : 'rgba(0,0,0,0.55)');
    eg.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = eg;
    lctx.beginPath();
    lctx.arc(ex, ey, eRad, 0, Math.PI * 2);
    lctx.fill();

    // Pendar lembut kristal & jamur di sekitar agar atmosfer gua terasa hidup
    for (const cr of CRYSTALS) {
      const cx = offsetX + (cr.c + 0.5) * TILE_SIZE;
      const cy = offsetY + (cr.r + 0.5) * TILE_SIZE;
      const cg = lctx.createRadialGradient(cx, cy, 2, cx, cy, 28);
      cg.addColorStop(0, 'rgba(0,0,0,0.42)');
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = cg;
      lctx.beginPath();
      lctx.arc(cx, cy, 28, 0, Math.PI * 2);
      lctx.fill();
    }
    for (const m of MUSHROOMS) {
      const mx = offsetX + (m.c + 0.5) * TILE_SIZE;
      const my = offsetY + (m.r + 0.5) * TILE_SIZE;
      const mg = lctx.createRadialGradient(mx, my, 2, mx, my, 26);
      mg.addColorStop(0, 'rgba(0,0,0,0.38)');
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = mg;
      lctx.beginPath();
      lctx.arc(mx, my, 26, 0, Math.PI * 2);
      lctx.fill();
    }

    this.ctx.drawImage(this.lightCanvas, 0, 0);

    // Hangatkan sedikit cahaya lentera (amber) di sekitar pemain
    const warm = this.ctx.createRadialGradient(px, py, 6, px, py, radius * 0.72);
    warm.addColorStop(0, this.flickerTimer > 0 ? 'rgba(239, 68, 68, 0.16)' : 'rgba(251, 191, 36, 0.14)');
    warm.addColorStop(1, 'rgba(251, 191, 36, 0)');
    this.ctx.fillStyle = warm;
    this.ctx.beginPath();
    this.ctx.arc(px, py, radius * 0.72, 0, Math.PI * 2);
    this.ctx.fill();

    // Beri sedikit warna pendaran pada setiap pintu terkunci
    for (const door of rooms) {
      const [r, g, b] = flags[door.flag] ? [52, 211, 153] : door.rgb;
      const dx = offsetX + (door.center.c + 0.5) * TILE_SIZE;
      const dy = offsetY + (door.center.r + 0.5) * TILE_SIZE;
      const tint = this.ctx.createRadialGradient(dx, dy, 2, dx, dy, 46);
      tint.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${flags[door.flag] ? 0.16 : 0.2})`);
      tint.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      this.ctx.fillStyle = tint;
      this.ctx.beginPath();
      this.ctx.arc(dx, dy, 46, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  drawPrompt(sx, sy, text, borderColor) {
    const ctx = this.ctx;
    ctx.font = 'bold 11px ui-monospace, monospace';
    const tw = ctx.measureText(text).width;
    const pw = tw + 18;
    const ph = 22;
    const x = Math.round(Math.min(Math.max(sx, pw / 2 + 6), this.viewW - pw / 2 - 6));
    const y = Math.round(Math.min(Math.max(sy, ph / 2 + 6), this.viewH - ph / 2 - 6));

    ctx.fillStyle = 'rgba(10, 16, 30, 0.92)';
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.5;
    ctx.fillRect(x - pw / 2, y - ph / 2, pw, ph);
    ctx.strokeRect(x - pw / 2, y - ph / 2, pw, ph);

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
  }
}
