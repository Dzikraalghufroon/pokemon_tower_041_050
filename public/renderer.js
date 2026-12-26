export const VIEW_W = 1056;
export const VIEW_H = 594;
export const TILE_PX = 48;
export const MAP_COLS = 64;
export const MAP_ROWS = 36;
export const WORLD_W = MAP_COLS * TILE_PX;
export const WORLD_H = MAP_ROWS * TILE_PX;

const TERMINAL_POS = { x: 45.5, y: 5.5 };
const GATE_CONSOLE_POS = { x: 48.5, y: 15.5 };

const STATE_COLOR = {
  patrol: '#38bdf8',
  suspicious: '#facc15',
  alert: '#ef4444',
};

function loadSprite(src) {
  const img = new Image();
  img.ready = false;
  img.onload = () => {
    img.ready = true;
  };
  img.src = src.includes('?') ? src : `${src}?v=2`;
  return img;
}

export class StationRenderer {
  constructor(canvas, minimapCanvas) {
    this.canvas = canvas;
    this.canvas.width = VIEW_W;
    this.canvas.height = VIEW_H;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;

    this.minimap = minimapCanvas;
    this.mctx = minimapCanvas ? minimapCanvas.getContext('2d') : null;

    // Crisp native 1:1 (64x36 tiles @ 48px = 3072x1728) lossless PNG map
    // built from public/sprites/tiles + tiles_hd + props
    this.mapImg = loadSprite('./sprites/station-map-crisp.png');

    // Sprites extracted from pixel-mecha-alien-clean.png & tileset_transparent.png
    this.sprites = {
      mechaIdle: [
        loadSprite('./sprites/chars/mecha_idle_0.png'),
        loadSprite('./sprites/chars/mecha_idle_1.png'),
      ],
      mechaWalkDown: [
        loadSprite('./sprites/chars/mecha_walk_down_0.png'),
        loadSprite('./sprites/chars/mecha_walk_down_1.png'),
        loadSprite('./sprites/chars/mecha_walk_down_2.png'),
      ],
      mechaWalkRight: [
        loadSprite('./sprites/chars/mecha_walk_right_0.png'),
        loadSprite('./sprites/chars/mecha_walk_right_1.png'),
        loadSprite('./sprites/chars/mecha_walk_right_2.png'),
      ],
      mechaAttack: [
        loadSprite('./sprites/chars/mecha_attack_0.png'),
        loadSprite('./sprites/chars/mecha_attack_1.png'),
      ],
      mechaSlash: loadSprite('./sprites/chars/mecha_slash.png'),
      bossIdle: loadSprite('./sprites/chars/boss_idle.png'),
      bossStand: loadSprite('./sprites/chars/boss_stand.png'),
      bossCrouch: loadSprite('./sprites/chars/boss_crouch.png'),
      bossHeavy: loadSprite('./sprites/chars/boss_heavy.png'),
      drone: loadSprite('./sprites/props/drone.png'),
      turret: loadSprite('./sprites/props/turret.png'),
      cipher: loadSprite('./sprites/props/cipher_crystal.png'),
      gateClosed: loadSprite('./sprites/tiles_hd/gate_closed.png'),
      gateOpen: loadSprite('./sprites/tiles_hd/gate_open.png'),
      portal: loadSprite('./sprites/props/portal_gate.png'),
    };

    this.oilTiles = [];
    this.breachTiles = [];
    this.gateTiles = [];
    this.mapAscii = [];
    this.wallCanvas = null;
    this.popups = [];
    this.shake = 0;
  }

  get mapReady() {
    return Boolean(this.mapImg && this.mapImg.ready);
  }

  setMapAscii(asciiRows) {
    this.mapAscii = asciiRows;
    this.oilTiles = [];
    this.breachTiles = [];
    this.gateTiles = [];
    for (let r = 0; r < asciiRows.length; r++) {
      const row = asciiRows[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '~') this.oilTiles.push({ c, r });
        else if (ch === 'G') this.gateTiles.push({ c, r });
        else if (ch === ' ' && r >= 9 && r <= 26 && c >= 15 && c <= 41) {
          this.breachTiles.push({ c, r });
        }
      }
    }
    this.buildWallLayer(asciiRows);
  }

  buildWallLayer(asciiRows) {
    if (!asciiRows || !asciiRows.length) {
      this.wallCanvas = null;
      return;
    }
    const rows = asciiRows.length;
    const cols = asciiRows[0].length;
    const canvas = document.createElement('canvas');
    canvas.width = cols * TILE_PX;
    canvas.height = rows * TILE_PX;
    const ctx = canvas.getContext('2d');
    const s = TILE_PX;

    const chAt = (c, r) => {
      if (r < 0 || c < 0 || r >= rows || c >= cols) return ' ';
      return asciiRows[r][c] || ' ';
    };
    const isWall = (c, r) => chAt(c, r) === '#';
    const isFloor = (c, r) => {
      const ch = chAt(c, r);
      return ch === '.' || ch === '~' || ch === 'G';
    };

    // Pass 1: Drop shadows cast by raised walls onto adjacent floor tiles
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!isWall(c, r)) continue;
        const x = c * s;
        const y = r * s;

        if (isFloor(c, r + 1)) {
          const sg = ctx.createLinearGradient(0, y + s, 0, y + s + 16);
          sg.addColorStop(0, 'rgba(2, 6, 23, 0.68)');
          sg.addColorStop(1, 'rgba(2, 6, 23, 0)');
          ctx.fillStyle = sg;
          ctx.fillRect(x, y + s, s, 16);
        }
        if (isFloor(c + 1, r)) {
          const sg = ctx.createLinearGradient(x + s, 0, x + s + 10, 0);
          sg.addColorStop(0, 'rgba(2, 6, 23, 0.48)');
          sg.addColorStop(1, 'rgba(2, 6, 23, 0)');
          ctx.fillStyle = sg;
          ctx.fillRect(x + s, y, 10, s);
        }
        if (isFloor(c - 1, r)) {
          const sg = ctx.createLinearGradient(x, 0, x - 6, 0);
          sg.addColorStop(0, 'rgba(2, 6, 23, 0.32)');
          sg.addColorStop(1, 'rgba(2, 6, 23, 0)');
          ctx.fillStyle = sg;
          ctx.fillRect(x - 6, y, 6, s);
        }
        if (isFloor(c, r - 1)) {
          const sg = ctx.createLinearGradient(0, y, 0, y - 6);
          sg.addColorStop(0, 'rgba(2, 6, 23, 0.32)');
          sg.addColorStop(1, 'rgba(2, 6, 23, 0)');
          ctx.fillStyle = sg;
          ctx.fillRect(x, y - 6, s, 6);
        }
      }
    }

    // Pass 2: Raised 2.5D sci-fi bulkhead walls (seamless connected silhouettes)
    const capH = 26;
    const faceH = s - capH;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!isWall(c, r)) continue;
        const x = c * s;
        const y = r * s;
        const n = isWall(c, r - 1);
        const so = isWall(c, r + 1);
        const w = isWall(c - 1, r);
        const e = isWall(c + 1, r);

        if (!so) {
          const floorSouth = isFloor(c, r + 1);

          // Top armor cap
          const tg = ctx.createLinearGradient(0, y, 0, y + capH);
          tg.addColorStop(0, '#475569');
          tg.addColorStop(1, '#334155');
          ctx.fillStyle = tg;
          ctx.fillRect(x, y, s, capH);

          // Inner recessed armor panel on top cap
          ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
          ctx.fillRect(x + 5, y + 6, s - 10, capH - 12);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 5.5, y + 6.5, s - 11, capH - 13);

          // Rivets
          ctx.fillStyle = 'rgba(203, 213, 225, 0.35)';
          ctx.fillRect(x + 7, y + 8, 2, 2);
          ctx.fillRect(x + s - 9, y + 8, 2, 2);

          // Vertical south-facing front wall face (gives unmistakable 3D wall height)
          const fy = y + capH;
          const fg = ctx.createLinearGradient(0, fy, 0, fy + faceH);
          fg.addColorStop(0, '#1e293b');
          fg.addColorStop(0.55, '#111827');
          fg.addColorStop(1, '#090f1d');
          ctx.fillStyle = fg;
          ctx.fillRect(x, fy, s, faceH);

          // Structural vertical steel ribs on wall face
          for (let rx = 8; rx < s - 4; rx += 12) {
            ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
            ctx.fillRect(x + rx, fy + 2, 2, faceH - 4);
            ctx.fillStyle = 'rgba(100, 116, 139, 0.25)';
            ctx.fillRect(x + rx + 2, fy + 2, 1, faceH - 4);
          }

          // Mid-rail horizontal band
          ctx.fillStyle = floorSouth ? 'rgba(56, 189, 248, 0.22)' : 'rgba(100, 116, 139, 0.22)';
          ctx.fillRect(x, fy + 9, s, 3);

          // Subtle amber marker on walls directly facing a room/corridor
          if (floorSouth && (c + r) % 3 === 0) {
            ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
            ctx.fillRect(x + 16, fy + 9, 16, 2);
          }

          // Crisp roof-edge lip catching overhead light
          ctx.fillStyle = floorSouth ? '#7dd3fc' : '#94a3b8';
          ctx.globalAlpha = floorSouth ? 0.65 : 0.45;
          ctx.fillRect(x, fy - 2, s, 2);
          ctx.globalAlpha = 1;

          // Dark grounding baseboard
          ctx.fillStyle = '#020617';
          ctx.fillRect(x, y + s - 2, s, 2);
        } else {
          // Solid interior/connected wall roof cap
          const tg = ctx.createLinearGradient(0, y, 0, y + s);
          tg.addColorStop(0, '#364359');
          tg.addColorStop(1, '#263246');
          ctx.fillStyle = tg;
          ctx.fillRect(x, y, s, s);

          // Subtle diagonal armor hatch so solid walls never look like flat floor tiles
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 6, y + 6);
          ctx.lineTo(x + s - 6, y + s - 6);
          ctx.moveTo(x + s - 6, y + 6);
          ctx.lineTo(x + 6, y + s - 6);
          ctx.stroke();

          // Recessed center plate
          ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
          ctx.fillRect(x + 8, y + 8, s - 16, s - 16);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 8.5, y + 8.5, s - 17, s - 17);
        }

        // Exposed perimeter bevel edges (merge adjacent wall tiles seamlessly!)
        if (!n) {
          const floorNorth = isFloor(c, r - 1);
          ctx.fillStyle = floorNorth ? '#bae6fd' : '#cbd5e1';
          ctx.globalAlpha = floorNorth ? 0.72 : 0.48;
          ctx.fillRect(x, y, s, 3);
          ctx.globalAlpha = 1;
        }
        if (!w) {
          const floorWest = isFloor(c - 1, r);
          ctx.fillStyle = floorWest ? '#7dd3fc' : '#94a3b8';
          ctx.globalAlpha = floorWest ? 0.6 : 0.4;
          ctx.fillRect(x, y, 3, s);
          ctx.globalAlpha = 1;
        }
        if (!e) {
          const floorEast = isFloor(c + 1, r);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(x + s - 2, y, 2, s);
          ctx.fillStyle = floorEast ? '#7dd3fc' : '#64748b';
          ctx.globalAlpha = floorEast ? 0.55 : 0.35;
          ctx.fillRect(x + s - 4, y, 2, s);
          ctx.globalAlpha = 1;
        }

        // Soft interior seam between adjacent wall blocks for subtle modular look
        ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
        if (e) ctx.fillRect(x + s - 1, y, 1, so ? s : capH);
        if (so) ctx.fillRect(x, y + s - 1, s, 1);
      }
    }

    this.wallCanvas = canvas;
  }

  addPopup(x, y, text, color = '#facc15') {
    this.popups.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
  }

  triggerShake(amount = 8) {
    this.shake = Math.max(this.shake, amount);
  }

  cameraFor(player) {
    const px = player.pos.x * TILE_PX;
    const py = player.pos.y * TILE_PX;
    const cx = Math.min(Math.max(px - VIEW_W / 2, 0), WORLD_W - VIEW_W);
    const cy = Math.min(Math.max(py - VIEW_H / 2, 0), WORLD_H - VIEW_H);
    return { cx: Math.round(cx), cy: Math.round(cy) };
  }

  render(snap, timeMs, dt) {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    const { cx, cy } = this.cameraFor(snap.player);

    let sx = 0;
    let sy = 0;
    if (this.shake > 0.2) {
      sx = Math.round((Math.random() - 0.5) * this.shake);
      sy = Math.round((Math.random() - 0.5) * this.shake);
      this.shake *= Math.exp(-10 * dt);
    } else {
      this.shake = 0;
    }

    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    ctx.save();
    ctx.translate(-cx + sx, -cy + sy);

    // 1. Crisp Tile-Built Station Map (native 1:1 pixel ratio)
    if (this.mapReady) {
      ctx.drawImage(this.mapImg, 0, 0, WORLD_W, WORLD_H);
    } else {
      ctx.fillStyle = '#060a13';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }

    // 1b. High-clarity 2.5D raised bulkhead walls aligned with collision map
    if (this.wallCanvas) {
      ctx.drawImage(this.wallCanvas, 0, 0);
    }

    // 2. Animated Oil Sheen, Void Breach Swirls & Wind Suction
    this.drawEnvironmentEffects(ctx, timeMs, snap);

    // 3. Terminals & Iron Gate
    this.drawTerminalsAndGate(ctx, snap, timeMs);

    // 4. Collectible Cipher Vector Items
    this.drawCiphers(ctx, snap, timeMs);

    // 5. Static Lasers & Patrol Drones
    this.drawLasersAndDrones(ctx, snap, timeMs);

    // 6. Boss Monster & Telegraphs (atau Portal menuju Laboratorium B1 setelah dikalahkan)
    if (snap.boss.alive) {
      this.drawBoss(ctx, snap, timeMs);
    } else {
      this.drawLabPortal(ctx, snap, timeMs);
    }

    // 7. Player Mecha & Melee Slash Arc
    this.drawPlayer(ctx, snap, timeMs);

    // 8. Floating Popups
    this.drawPopups(ctx, dt);

    ctx.restore();

    // 9. Minimap
    this.drawMinimap(snap);
  }

  drawEnvironmentEffects(ctx, timeMs, snap) {
    // Subtle oil specular shimmer over the baked organic oil pools
    for (const { c, r } of this.oilTiles) {
      const pulse = 0.08 + 0.07 * Math.sin(timeMs / 480 + c * 0.9 + r * 1.1);
      ctx.fillStyle = `rgba(250, 204, 21, ${pulse.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(
        (c + 0.5) * TILE_PX,
        (r + 0.5) * TILE_PX,
        TILE_PX * 0.34,
        TILE_PX * 0.22,
        0.25,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // Hull breach vacuum swirl
    for (const { c, r } of this.breachTiles) {
      const x = (c + 0.5) * TILE_PX;
      const y = (r + 0.5) * TILE_PX;
      const ang = (timeMs / 900 + c * 0.7 + r * 0.5) % (Math.PI * 2);
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.34)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, TILE_PX * 0.3, ang, ang + Math.PI * 1.15);
      ctx.stroke();
    }

    // Void wind suction zones
    if (snap && snap.wind_zones) {
      for (const zone of snap.wind_zones) {
        const cx = zone.center.x * TILE_PX;
        const cy = zone.center.y * TILE_PX;
        const maxR = zone.radius * TILE_PX;

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        for (let k = 0; k < 2; k++) {
          const p = (timeMs / 1400 + k * 0.5 + zone.id * 0.23) % 1;
          const r = maxR * (1 - p);
          const alpha = 0.22 * Math.sin(p * Math.PI);
          ctx.strokeStyle = `rgba(125, 211, 252, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(4, r), 0, Math.PI * 2);
          ctx.stroke();
        }

        const count = 14;
        for (let i = 0; i < count; i++) {
          const phase = (timeMs / 950 + i / count + zone.id * 0.17) % 1;
          const r1 = maxR * (1 - phase);
          const r0 = Math.min(maxR, r1 + 24);
          const baseAng = (i / count) * Math.PI * 2 + zone.id * 1.1;
          const twist = phase * 0.55;
          const a0 = baseAng + twist * 0.7;
          const a1 = baseAng + twist;
          const alpha = 0.55 * Math.sin(phase * Math.PI);

          ctx.strokeStyle = `rgba(186, 230, 253, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a0) * r0, cy + Math.sin(a0) * r0);
          ctx.lineTo(cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1);
          ctx.stroke();
        }
      }
    }
  }

  drawTerminalsAndGate(ctx, snap, timeMs) {
    // Main Computer Terminal & Gate Override Console beacons
    for (const t of [
      { pos: TERMINAL_POS, label: 'MAIN COMPUTER' },
      { pos: GATE_CONSOLE_POS, label: 'GATE OVERRIDE' },
    ]) {
      const tx = t.pos.x * TILE_PX;
      const ty = t.pos.y * TILE_PX;
      const pulse = 0.4 + 0.25 * Math.sin(timeMs / 280);
      ctx.strokeStyle = snap.gate_open
        ? 'rgba(74, 222, 128, 0.5)'
        : `rgba(56, 189, 248, ${pulse.toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tx, ty, 20 + 4 * Math.sin(timeMs / 320), 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = snap.gate_open ? '#4ade80' : '#7dd3fc';
      ctx.font = 'bold 10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(t.label, tx, ty - 28);
    }

    // Boss Gate Checkpoint aura
    const cpX = 45.5 * TILE_PX;
    const cpY = 17.5 * TILE_PX;
    ctx.strokeStyle =
      snap.player.checkpoint === 'boss_gate'
        ? 'rgba(74, 222, 128, 0.7)'
        : 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(cpX, cpY, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Iron Gate sprite + laser energy barrier
    for (const { c, r } of this.gateTiles) {
      const x = c * TILE_PX;
      const y = r * TILE_PX;
      const gateSprite = snap.gate_open ? this.sprites.gateOpen : this.sprites.gateClosed;
      if (gateSprite.ready) {
        ctx.drawImage(gateSprite, x, y, TILE_PX, TILE_PX);
      }
      if (!snap.gate_open) {
        const flicker = 0.65 + 0.25 * Math.sin(timeMs / 90 + r);
        ctx.fillStyle = `rgba(239, 68, 68, ${(0.22 * flicker).toFixed(2)})`;
        ctx.fillRect(x + 8, y, TILE_PX - 16, TILE_PX);
        ctx.strokeStyle = `rgba(248, 113, 113, ${flicker.toFixed(2)})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(x + TILE_PX * 0.5, y);
        ctx.lineTo(x + TILE_PX * 0.5, y + TILE_PX);
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(74, 222, 128, 0.16)';
        ctx.fillRect(x + 6, y + 4, TILE_PX - 12, TILE_PX - 8);
      }
    }
  }

  drawCiphers(ctx, snap, timeMs) {
    for (const item of snap.ciphers) {
      if (item.collected) continue;
      const x = item.pos.x * TILE_PX;
      const bob = Math.sin(timeMs / 260 + item.id) * 4;
      const y = item.pos.y * TILE_PX + bob;

      // Ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.beginPath();
      ctx.ellipse(x, item.pos.y * TILE_PX + 14, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Halo glow
      const grad = ctx.createRadialGradient(x, y, 2, x, y, 26);
      grad.addColorStop(0, 'rgba(34, 211, 238, 0.58)');
      grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.fill();

      // Crisp crystal sprite from tileset
      if (this.sprites.cipher.ready) {
        const w = 32;
        const h = 38;
        ctx.drawImage(this.sprites.cipher, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
      } else {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#0891b2';
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 2;
        ctx.fillRect(-9, -9, 18, 18);
        ctx.strokeRect(-9, -9, 18, 18);
        ctx.restore();
      }

      ctx.fillStyle = 'rgba(6, 12, 24, 0.8)';
      const tag = `${item.label} (${item.vec.x},${item.vec.y})`;
      const tw = tag.length * 6.5 + 10;
      ctx.fillRect(x - tw / 2, y - 34, tw, 15);
      ctx.fillStyle = '#ecfeff';
      ctx.font = 'bold 10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(tag, x, y - 23);
    }
  }

  drawLaserBeam(ctx, x0, y0, x1, y1, color = '#ef4444') {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    ctx.globalAlpha = 0.96;
    ctx.strokeStyle = '#fecaca';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
  }

  drawLasersAndDrones(ctx, snap, timeMs) {
    // Static Turret Lasers
    for (const l of snap.lasers) {
      const ox = l.origin.x * TILE_PX;
      const oy = l.origin.y * TILE_PX;
      const ex = l.end.x * TILE_PX;
      const ey = l.end.y * TILE_PX;
      this.drawLaserBeam(ctx, ox, oy, ex, ey, '#f43f5e');

      if (this.sprites.turret.ready) {
        ctx.drawImage(this.sprites.turret, Math.round(ox - 18), Math.round(oy - 22), 36, 36);
      } else {
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ox, oy, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Glowing red emitter eye
      ctx.fillStyle = '#ff4d6d';
      ctx.beginPath();
      ctx.arc(ox, oy - 4, 3.5 + Math.sin(timeMs / 140), 0, Math.PI * 2);
      ctx.fill();
    }

    // Patrol Drones + Markov State + Rotating Lasers
    for (const d of snap.drones) {
      const dx = d.pos.x * TILE_PX;
      const dy = d.pos.y * TILE_PX;
      const ex = d.laser_end.x * TILE_PX;
      const ey = d.laser_end.y * TILE_PX;
      const col = STATE_COLOR[d.state] || '#38bdf8';

      // FOV cone preview
      const fang = Math.atan2(d.facing.y, d.facing.x);
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.09;
      ctx.beginPath();
      ctx.moveTo(dx, dy);
      ctx.arc(dx, dy, 4.4 * TILE_PX, fang - 0.78, fang + 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;

      this.drawLaserBeam(ctx, dx, dy, ex, ey, d.state === 'alert' ? '#ef4444' : '#fb7185');

      // Hover bob + shadow
      const hover = Math.sin(timeMs / 210 + d.id * 1.4) * 3;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.beginPath();
      ctx.ellipse(dx, dy + 16, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Status aura ring
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(dx, dy + hover, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Crisp Drone Sprite
      if (this.sprites.drone.ready) {
        ctx.save();
        ctx.translate(Math.round(dx), Math.round(dy + hover));
        if (d.facing.x < -0.1) ctx.scale(-1, 1);
        ctx.drawImage(this.sprites.drone, -20, -20, 40, 40);
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(dx, dy + hover);
        ctx.rotate(fang);
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Markov State badge
      ctx.fillStyle = 'rgba(6, 10, 20, 0.85)';
      const st = d.state.toUpperCase();
      const sw = st.length * 6 + 10;
      ctx.fillRect(dx - sw / 2, dy + hover - 34, sw, 13);
      ctx.fillStyle = col;
      ctx.font = 'bold 9px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(st, dx, dy + hover - 24);
    }
  }

  drawBoss(ctx, snap, timeMs) {
    const b = snap.boss;
    const bx = b.pos.x * TILE_PX;
    const by = b.pos.y * TILE_PX;
    const col = STATE_COLOR[b.state] || '#ef4444';

    // Heavy attack telegraph circle
    if (b.attack_mode === 'heavy_telegraph') {
      const tx = b.telegraph_pos.x * TILE_PX;
      const ty = b.telegraph_pos.y * TILE_PX;
      const rad = b.telegraph_radius * TILE_PX;
      const progress = Math.min(1, Math.max(0, 1 - b.attack_timer / 0.95));
      ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
      ctx.beginPath();
      ctx.arc(tx, ty, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.92)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
      ctx.beginPath();
      ctx.arc(tx, ty, rad * progress, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.ellipse(bx, by + 26, 40, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Status aura ring
    const pulse = 36 + 5 * Math.sin(timeMs / 180);
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(bx, by, pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Pick crisp boss animation frame from pixel-mecha-alien-clean.png
    let sprite = this.sprites.bossIdle;
    let drawW = 108;
    let drawH = 72;
    if (b.attack_mode === 'heavy_telegraph') {
      sprite = this.sprites.bossHeavy;
      drawW = 84;
      drawH = 100;
    } else if (b.attack_mode === 'light_windup') {
      sprite = this.sprites.bossCrouch;
      drawW = 86;
      drawH = 70;
    } else if (b.state === 'alert') {
      sprite = Math.floor(timeMs / 240) % 2 === 0 ? this.sprites.bossIdle : this.sprites.bossStand;
      if (sprite === this.sprites.bossStand) {
        drawW = 76;
        drawH = 88;
      }
    }

    const bob = Math.sin(timeMs / 260) * 3;
    ctx.save();
    ctx.translate(Math.round(bx), Math.round(by + bob));
    if (b.facing.x > 0.15) ctx.scale(-1, 1);

    if (b.hit_flash > 0) {
      ctx.filter = 'brightness(2.8) saturate(0.2)';
    }

    if (sprite.ready) {
      ctx.drawImage(sprite, Math.round(-drawW / 2), Math.round(-drawH / 2 - 6), drawW, drawH);
    } else {
      ctx.fillStyle = b.hit_flash > 0 ? '#ffffff' : '#581c87';
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.filter = 'none';
    ctx.restore();

    // Boss HP Bar
    const bw = 92;
    const bh = 8;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(bx - bw / 2, by - 54, bw, bh);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx - bw / 2, by - 54, bw, bh);
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(bx - bw / 2 + 1, by - 53, ((bw - 2) * b.hp) / b.max_hp, bh - 2);
    ctx.fillStyle = '#fce7f3';
    ctx.font = 'bold 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`XENOMECH (${b.hp}/${b.max_hp})`, bx, by - 60);
  }

  drawLabPortal(ctx, snap, timeMs) {
    const px = snap.boss.pos.x * TILE_PX;
    const py = snap.boss.pos.y * TILE_PX;
    const pulse = 1 + 0.08 * Math.sin(timeMs / 160);
    const spin = timeMs / 520;

    ctx.save();
    ctx.translate(px, py);

    const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, 52 * pulse);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.85)');
    grad.addColorStop(0.5, 'rgba(168, 85, 247, 0.45)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 52 * pulse, 0, Math.PI * 2);
    ctx.fill();

    if (this.sprites.portal.ready) {
      const pw = Math.round(64 * pulse);
      const ph = Math.round(60 * pulse);
      ctx.drawImage(this.sprites.portal, Math.round(-pw / 2), Math.round(-ph / 2), pw, ph);
    }

    ctx.save();
    ctx.rotate(spin);
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 34 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    ctx.fillStyle = 'rgba(6, 12, 24, 0.82)';
    ctx.fillRect(px - 62, py - 56, 124, 16);
    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PORTAL LAB B1 [E]', px, py - 44);
  }

  pickMechaFrame(p, timeMs) {
    const speed = Math.hypot(p.vel.x, p.vel.y);
    if (p.attack_timer > 0) {
      const idx = p.attack_timer > 0.1 ? 0 : 1;
      return {
        img: this.sprites.mechaAttack[idx],
        flipX: p.facing.x < -0.15,
      };
    }
    if (speed > 0.25) {
      const animRate = p.sprinting ? 95 : 145;
      const side = Math.abs(p.facing.x) >= Math.abs(p.facing.y) * 0.7;
      if (side) {
        const frames = this.sprites.mechaWalkRight;
        return {
          img: frames[Math.floor(timeMs / animRate) % frames.length],
          flipX: p.facing.x < 0,
        };
      }
      const frames = this.sprites.mechaWalkDown;
      return {
        img: frames[Math.floor(timeMs / animRate) % frames.length],
        flipX: false,
      };
    }
    const idle = this.sprites.mechaIdle;
    return {
      img: idle[Math.floor(timeMs / 420) % idle.length],
      flipX: p.facing.x < -0.35,
    };
  }

  drawPlayer(ctx, snap, timeMs) {
    const p = snap.player;
    const px = p.pos.x * TILE_PX;
    const py = p.pos.y * TILE_PX;
    const ang = Math.atan2(p.facing.y, p.facing.x);

    // Wind drag streaks around player when inside a suction zone
    if (snap.player_wind) {
      const wMag = Math.hypot(snap.player_wind.x, snap.player_wind.y);
      if (wMag > 0.1) {
        const wAng = Math.atan2(snap.player_wind.y, snap.player_wind.x);
        const wx = Math.cos(wAng);
        const wy = Math.sin(wAng);
        const nx = -wy;
        const ny = wx;
        ctx.save();
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        for (let i = -1; i <= 1; i++) {
          const phase = (timeMs / 360 + (i + 1) * 0.33) % 1;
          const offset = i * 10;
          const startD = -20 + phase * 18;
          const endD = startD + 16;
          const alpha = 0.65 * Math.sin(phase * Math.PI);
          ctx.strokeStyle = `rgba(186, 230, 253, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(px + wx * startD + nx * offset, py + wy * startD + ny * offset);
          ctx.lineTo(px + wx * endD + nx * offset, py + wy * endD + ny * offset);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Invulnerability blink
    if (p.invuln_timer > 0 && Math.floor(timeMs / 75) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(px, py + 15, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sprint thruster glow ring
    if (p.sprinting) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      const flame = 12 + Math.random() * 10;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.beginPath();
      ctx.moveTo(-12, -7);
      ctx.lineTo(-12 - flame, -4);
      ctx.lineTo(-12, -1);
      ctx.moveTo(-12, 1);
      ctx.lineTo(-12 - flame, 4);
      ctx.lineTo(-12, 7);
      ctx.fill();
      ctx.restore();
    }

    // Melee energy blade swing arc sprite!
    if (p.attack_timer > 0) {
      const t = 1 - p.attack_timer / 0.2;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      if (this.sprites.mechaSlash.ready) {
        ctx.globalAlpha = Math.max(0.25, 1 - t * 0.65);
        const sSize = 62;
        ctx.drawImage(this.sprites.mechaSlash, 10, -sSize / 2, sSize * 0.78, sSize);
      } else {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(0, 0, TILE_PX + 12, -1.1, 1.1);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Crisp Mecha Player Sprite (pixel-mecha-alien-clean.png)
    const { img, flipX } = this.pickMechaFrame(p, timeMs);
    ctx.save();
    ctx.translate(Math.round(px), Math.round(py));
    if (flipX) ctx.scale(-1, 1);
    if (img && img.ready) {
      const size = 54;
      ctx.drawImage(img, -size / 2, -size / 2 - 6, size, size);
    } else {
      ctx.fillStyle = '#0ea5e9';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;

    // Nearby interaction floating hint
    if (snap.nearby) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      const w = Math.max(150, snap.nearby.label.length * 6.8 + 16);
      ctx.fillRect(px - w / 2, py - 48, w, 20);
      ctx.strokeRect(px - w / 2, py - 48, w, 20);
      ctx.fillStyle = '#e0f2fe';
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(snap.nearby.label, px, py - 34);
    }
  }

  drawPopups(ctx, dt) {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      p.y -= 1.2 * dt;
      if (p.life <= 0) {
        this.popups.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = '#060a13';
      ctx.font = 'bold 13px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(p.text, p.x * TILE_PX + 1, p.y * TILE_PX + 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x * TILE_PX, p.y * TILE_PX);
      ctx.restore();
    }
  }

  drawMinimap(snap) {
    if (!this.mctx || !this.mapAscii.length) return;
    const m = this.mctx;
    const s = 3; // 64*3 = 192, 36*3 = 108
    m.clearRect(0, 0, MAP_COLS * s, MAP_ROWS * s);
    m.fillStyle = '#070b14';
    m.fillRect(0, 0, MAP_COLS * s, MAP_ROWS * s);

    for (let r = 0; r < MAP_ROWS; r++) {
      const row = this.mapAscii[r];
      for (let c = 0; c < MAP_COLS; c++) {
        const ch = row[c];
        if (ch === '.') m.fillStyle = '#1e293b';
        else if (ch === '~') m.fillStyle = '#854d0e';
        else if (ch === '#') m.fillStyle = '#94a3b8';
        else if (ch === 'G') m.fillStyle = snap.gate_open ? '#22c55e' : '#ef4444';
        else continue;
        m.fillRect(c * s, r * s, s, s);
      }
    }

    m.fillStyle = '#38bdf8';
    m.fillRect(TERMINAL_POS.x * s - 2, TERMINAL_POS.y * s - 2, 5, 5);

    for (const c of snap.ciphers) {
      if (c.collected) continue;
      m.fillStyle = '#22d3ee';
      m.fillRect(c.pos.x * s - 2, c.pos.y * s - 2, 4, 4);
    }

    for (const d of snap.drones) {
      m.fillStyle = STATE_COLOR[d.state] || '#facc15';
      m.fillRect(d.pos.x * s - 2, d.pos.y * s - 2, 4, 4);
    }

    if (snap.boss.alive) {
      m.fillStyle = '#e879f9';
      m.fillRect(snap.boss.pos.x * s - 3, snap.boss.pos.y * s - 3, 6, 6);
    }

    m.fillStyle = '#fef08a';
    m.beginPath();
    m.arc(snap.player.pos.x * s, snap.player.pos.y * s, 3, 0, Math.PI * 2);
    m.fill();
  }
}
