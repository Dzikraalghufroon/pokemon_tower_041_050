export const VIEW_W = 960;
export const VIEW_H = 540;
export const TILE_PX = 42;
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

export class StationRenderer {
  constructor(canvas, minimapCanvas) {
    this.canvas = canvas;
    this.canvas.width = VIEW_W;
    this.canvas.height = VIEW_H;
    this.ctx = canvas.getContext('2d');

    this.minimap = minimapCanvas;
    this.mctx = minimapCanvas ? minimapCanvas.getContext('2d') : null;

    this.mapImg = new Image();
    this.mapImg.src = './sprites/station-map.jpg';
    this.mapReady = false;
    this.mapImg.onload = () => {
      this.mapReady = true;
    };

    this.oilTiles = [];
    this.breachTiles = [];
    this.gateTiles = [];
    this.mapAscii = [];
    this.popups = [];
    this.shake = 0;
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
    return { cx, cy };
  }

  render(snap, timeMs, dt) {
    const ctx = this.ctx;
    const { cx, cy } = this.cameraFor(snap.player);

    let sx = 0;
    let sy = 0;
    if (this.shake > 0.2) {
      sx = (Math.random() - 0.5) * this.shake;
      sy = (Math.random() - 0.5) * this.shake;
      this.shake *= Math.exp(-10 * dt);
    } else {
      this.shake = 0;
    }

    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    ctx.save();
    ctx.translate(-cx + sx, -cy + sy);

    // 1. Station Map Background
    if (this.mapReady) {
      ctx.drawImage(this.mapImg, 0, 0, WORLD_W, WORLD_H);
    } else {
      ctx.fillStyle = '#0b101b';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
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
    // Oil shimmer
    for (const { c, r } of this.oilTiles) {
      const pulse = 0.14 + 0.08 * Math.sin(timeMs / 420 + c + r);
      ctx.fillStyle = `rgba(250, 204, 21, ${pulse.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(
        (c + 0.5) * TILE_PX,
        (r + 0.5) * TILE_PX,
        TILE_PX * 0.42,
        TILE_PX * 0.3,
        0.3,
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
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.38)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, TILE_PX * 0.32, ang, ang + Math.PI * 1.15);
      ctx.stroke();
    }

    // Void wind suction zones (animated inward streamlines & shrinking rings)
    if (snap && snap.wind_zones) {
      for (const zone of snap.wind_zones) {
        const cx = zone.center.x * TILE_PX;
        const cy = zone.center.y * TILE_PX;
        const maxR = zone.radius * TILE_PX;

        // Subtle outer danger ring
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Two shrinking suction rings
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

        // Inward spiraling wind streaks
        const count = 14;
        for (let i = 0; i < count; i++) {
          const phase = (timeMs / 950 + i / count + zone.id * 0.17) % 1;
          const r1 = maxR * (1 - phase);
          const r0 = Math.min(maxR, r1 + 22);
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
      const pulse = 0.35 + 0.25 * Math.sin(timeMs / 280);
      ctx.strokeStyle = snap.gate_open
        ? 'rgba(74, 222, 128, 0.45)'
        : `rgba(56, 189, 248, ${pulse.toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tx, ty, 18 + 4 * Math.sin(timeMs / 320), 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = snap.gate_open ? '#4ade80' : '#38bdf8';
      ctx.font = 'bold 10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(t.label, tx, ty - 22);
    }

    // Boss Gate Checkpoint aura
    const cpX = 45.5 * TILE_PX;
    const cpY = 17.5 * TILE_PX;
    ctx.strokeStyle =
      snap.player.checkpoint === 'boss_gate'
        ? 'rgba(74, 222, 128, 0.55)'
        : 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(cpX, cpY, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Iron Gate laser barrier (closed vs open)
    for (const { c, r } of this.gateTiles) {
      const x = c * TILE_PX;
      const y = r * TILE_PX;
      if (!snap.gate_open) {
        const flicker = 0.7 + 0.25 * Math.sin(timeMs / 90 + r);
        ctx.fillStyle = `rgba(239, 68, 68, ${(0.25 * flicker).toFixed(2)})`;
        ctx.fillRect(x + 8, y, TILE_PX - 16, TILE_PX);
        ctx.strokeStyle = `rgba(248, 113, 113, ${flicker.toFixed(2)})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x + TILE_PX * 0.5, y);
        ctx.lineTo(x + TILE_PX * 0.5, y + TILE_PX);
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(74, 222, 128, 0.28)';
        ctx.fillRect(x + 14, y + 4, 14, TILE_PX - 8);
      }
    }
  }

  drawCiphers(ctx, snap, timeMs) {
    for (const item of snap.ciphers) {
      if (item.collected) continue;
      const x = item.pos.x * TILE_PX;
      const bob = Math.sin(timeMs / 260 + item.id) * 4;
      const y = item.pos.y * TILE_PX + bob;

      // Halo
      const grad = ctx.createRadialGradient(x, y, 2, x, y, 22);
      grad.addColorStop(0, 'rgba(34, 211, 238, 0.55)');
      grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();

      // Holo diamond chip
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#0891b2';
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2;
      ctx.fillRect(-9, -9, 18, 18);
      ctx.strokeRect(-9, -9, 18, 18);
      ctx.restore();

      ctx.fillStyle = '#ecfeff';
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${item.label} (${item.vec.x},${item.vec.y})`, x, y - 16);
    }
  }

  drawLaserBeam(ctx, x0, y0, x1, y1, color = '#ef4444') {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = '#fecaca';
    ctx.lineWidth = 2.5;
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

      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ox, oy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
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
      ctx.arc(dx, dy, 4.2 * TILE_PX, fang - 0.78, fang + 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;

      this.drawLaserBeam(ctx, dx, dy, ex, ey, d.state === 'alert' ? '#ef4444' : '#fb7185');

      // Drone chassis
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(fang);
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotors
      const spin = timeMs / 80;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      for (const [rx, ry] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 4, spin, spin + Math.PI * 1.4);
        ctx.stroke();
      }

      // Eye sensor
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(6, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = col;
      ctx.font = 'bold 9px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(d.state.toUpperCase(), dx, dy - 18);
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
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
      ctx.beginPath();
      ctx.arc(tx, ty, rad * progress, 0, Math.PI * 2);
      ctx.fill();
    }

    const ang = Math.atan2(b.facing.y, b.facing.x);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(ang);

    // Aura
    const pulse = 26 + 4 * Math.sin(timeMs / 180);
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Monster body
    ctx.fillStyle = b.hit_flash > 0 ? '#ffffff' : '#581c87';
    ctx.strokeStyle = b.attack_mode === 'light_windup' ? '#fde047' : '#e879f9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(8, -18);
    ctx.lineTo(-18, -14);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-18, 14);
    ctx.lineTo(8, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing core & mandibles
    ctx.fillStyle = b.hit_flash > 0 ? '#fca5a5' : '#f43f5e';
    ctx.beginPath();
    ctx.arc(2, 0, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Boss HP Bar
    const bw = 68;
    const bh = 7;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(bx - bw / 2, by - 36, bw, bh);
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(bx - bw / 2 + 1, by - 35, ((bw - 2) * b.hp) / b.max_hp, bh - 2);
    ctx.fillStyle = '#fce7f3';
    ctx.font = 'bold 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`XENOMECH (${b.hp}/${b.max_hp})`, bx, by - 41);
  }

  drawLabPortal(ctx, snap, timeMs) {
    const px = snap.boss.pos.x * TILE_PX;
    const py = snap.boss.pos.y * TILE_PX;
    const pulse = 1 + 0.08 * Math.sin(timeMs / 160);
    const spin = timeMs / 520;

    ctx.save();
    ctx.translate(px, py);

    // Outer ambient glow
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 44 * pulse);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.92)');
    grad.addColorStop(0.45, 'rgba(168, 85, 247, 0.55)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 44 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Rotating energy ring
    ctx.save();
    ctx.rotate(spin);
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 26 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Inner counter-rotating ring
    ctx.save();
    ctx.rotate(-spin * 1.4);
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Portal core
    ctx.fillStyle = '#0c4a6e';
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(timeMs / 130);
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.restore();

    // Label
    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PORTAL LAB B1 [E]', px, py - 38);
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
          const offset = i * 9;
          const startD = -18 + phase * 18;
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

    // Melee energy blade swing arc (0.2s active duration)
    if (p.attack_timer > 0) {
      const t = 1 - p.attack_timer / 0.2;
      const startA = ang - 1.15;
      const endA = ang + 1.15;
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 10 * (1 - t * 0.4);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(px, py, 1.0 * TILE_PX + 14, startA, startA + (endA - startA) * Math.min(1, t * 1.4));
      ctx.stroke();

      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, 1.0 * TILE_PX + 14, startA, endA);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang);

    // Sprint thrusters
    if (p.sprinting) {
      const flame = 10 + Math.random() * 8;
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

    // Mecha shoulders + chassis
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.fillRect(-10, -13, 18, 26);
    ctx.strokeRect(-10, -13, 18, 26);

    // Head / Helmet
    ctx.fillStyle = '#0ea5e9';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(2, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing Visor
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(5, -5, 5, 10);

    // Right arm energy blade emitter
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(4, 9, 10, 4);

    ctx.restore();
    ctx.globalAlpha = 1;

    // Nearby interaction floating hint
    if (snap.nearby) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      const w = Math.max(140, snap.nearby.label.length * 6.8 + 16);
      ctx.fillRect(px - w / 2, py - 42, w, 20);
      ctx.strokeRect(px - w / 2, py - 42, w, 20);
      ctx.fillStyle = '#e0f2fe';
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(snap.nearby.label, px, py - 28);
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
      ctx.fillStyle = p.color;
      ctx.font = 'bold 13px ui-monospace, monospace';
      ctx.textAlign = 'center';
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
        if (ch === '.') m.fillStyle = '#253248';
        else if (ch === '~') m.fillStyle = '#854d0e';
        else if (ch === '#') m.fillStyle = '#475569';
        else if (ch === 'G') m.fillStyle = snap.gate_open ? '#22c55e' : '#ef4444';
        else continue;
        m.fillRect(c * s, r * s, s, s);
      }
    }

    // Terminal
    m.fillStyle = '#38bdf8';
    m.fillRect(TERMINAL_POS.x * s - 2, TERMINAL_POS.y * s - 2, 5, 5);

    // Uncollected ciphers
    for (const c of snap.ciphers) {
      if (c.collected) continue;
      m.fillStyle = '#22d3ee';
      m.fillRect(c.pos.x * s - 2, c.pos.y * s - 2, 4, 4);
    }

    // Drones
    for (const d of snap.drones) {
      m.fillStyle = STATE_COLOR[d.state] || '#facc15';
      m.fillRect(d.pos.x * s - 2, d.pos.y * s - 2, 4, 4);
    }

    // Boss
    if (snap.boss.alive) {
      m.fillStyle = '#e879f9';
      m.fillRect(snap.boss.pos.x * s - 3, snap.boss.pos.y * s - 3, 6, 6);
    }

    // Player
    m.fillStyle = '#fef08a';
    m.beginPath();
    m.arc(snap.player.pos.x * s, snap.player.pos.y * s, 3, 0, Math.PI * 2);
    m.fill();
  }
}
