import init, { MechaGame } from './pkg/game_wasm.js';
import { StationRenderer } from './renderer.js?v=2';
import { drawVectorPreview } from './vector-preview.js';
import { sfx } from './audio.js';

const el = (id) => document.getElementById(id);

const canvas = el('game-canvas');
const minimap = el('minimap');
const renderer = new StationRenderer(canvas, minimap);

let engine = null;
let lastSnap = null;
let paused = false;
let inMenu = true;
let hackingOpen = false;
let pendingAttack = false;
let pendingInteract = false;
let victorySaved = false;
let authToken = null;
let serverConnected = false;
let currentSeed = 0;
let enteringPortal = false;

const keys = new Set();
const touchMove = { x: 0, y: 0, sprint: false };

const STORAGE_KEY = 'mecha_salvager_runs_v1';

function loadLocalRuns() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveLocalRun(run) {
  const list = loadLocalRuns();
  list.push(run);
  list.sort((a, b) => a.elapsed_time - b.elapsed_time);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 10)));
}

async function fetchLeaderboard() {
  try {
    const res = await fetch('/api/mecha/leaderboard');
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.runs)) return { source: 'SQLite Server', runs: data.runs };
    }
  } catch {
    // Offline/static server mode: fall back silently to localStorage
  }
  return { source: 'Lokal Browser', runs: loadLocalRuns() };
}

async function persistRun(run) {
  saveLocalRun(run);
  try {
    await fetch('/api/mecha/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(run),
    });
  } catch {
    // Standalone mode: localStorage already saved
  }
}

async function refreshLeaderboardUI() {
  const { source, runs } = await fetchLeaderboard();
  el('leaderboard-source').textContent = `Sumber: ${source}`;
  const list = el('leaderboard-list');
  if (!runs.length) {
    list.innerHTML = '<li>Belum ada misi selesai.</li>';
    return;
  }
  list.innerHTML = runs
    .slice(0, 5)
    .map(
      (r) =>
        `<li><strong>${escapeHtml(r.pilot)}</strong> · ${Number(r.elapsed_time).toFixed(1)}s · Dmg ${r.damage_taken} · Hack ${r.hack_attempts}x</li>`
    )
    .join('');
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

async function fetchServerProgress() {
  try {
    const res = await fetch('/api/mecha/progress', { cache: 'no-store' });
    if (res.ok) return await res.json();
  } catch {
    // Offline/static mode
  }
  return null;
}

function buildProgressPayload(snap) {
  return {
    seed: currentSeed,
    collected_ciphers: snap.ciphers.filter((c) => c.collected).map((c) => c.id),
    gate_open: Boolean(snap.gate_open),
    boss_defeated: !snap.boss.alive,
    boss_hp: snap.boss.alive ? Math.max(0, Math.round(snap.boss.hp)) : 0,
    checkpoint: snap.player.checkpoint === 'boss_gate' ? 'boss_gate' : 'starting_base',
    elapsed_time: Number(snap.elapsed_time.toFixed(2)),
    damage_taken: Math.max(0, Math.round(snap.damage_taken)),
    hack_attempts: Math.max(0, Math.round(snap.hack_attempts)),
    player_x: Number(snap.player.pos.x.toFixed(2)),
    player_y: Number(snap.player.pos.y.toFixed(2)),
  };
}

async function saveServerProgress(snap, keepalive = false) {
  if (!serverConnected || !snap) return;
  try {
    await fetch('/api/mecha/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildProgressPayload(snap)),
      keepalive,
    });
  } catch {
    // Offline/static mode
  }
}

async function resetServerProgress(seed) {
  if (!serverConnected) return;
  try {
    await fetch('/api/mecha/progress/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ seed }),
    });
  } catch {
    // Offline/static mode
  }
}

async function loginAndStart() {
  const username = (el('pilot-name').value || '').trim();
  const password = el('pilot-password').value || '';
  const statusEl = el('login-status');

  if (!username || !password) {
    statusEl.textContent = 'Username dan password wajib diisi.';
    statusEl.style.color = '#f87171';
    return;
  }

  statusEl.textContent = 'Memeriksa akun...';
  statusEl.style.color = 'var(--muted)';
  serverConnected = false;

  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      statusEl.textContent = data.error || data.message || 'Username atau password salah.';
      statusEl.style.color = '#f87171';
      return;
    }
    authToken = data.token || null;
    serverConnected = true;
    statusEl.textContent = '';
  } catch {
    // Offline/static server mode: lanjutkan dengan penyimpanan lokal
    statusEl.textContent = '';
  }

  const saved = serverConnected ? await fetchServerProgress() : null;
  const hasSaved =
    saved &&
    (saved.seed > 0 ||
      (Array.isArray(saved.collected_ciphers) && saved.collected_ciphers.length > 0) ||
      saved.gate_open ||
      saved.boss_defeated);

  startMission(hasSaved ? saved : null);
}

function startMission(saved = null) {
  const seed = saved && saved.seed > 0 ? saved.seed : Math.floor(Math.random() * 100000) + 1;
  currentSeed = seed;
  if (!engine) {
    engine = new MechaGame(seed);
  } else {
    engine.reset(seed);
  }
  if (saved) {
    engine.apply_progress(JSON.stringify(saved));
  }
  renderer.setMapAscii(JSON.parse(engine.get_map_ascii()));
  lastSnap = JSON.parse(engine.snapshot());
  inMenu = false;
  paused = false;
  hackingOpen = false;
  enteringPortal = false;
  victorySaved = Boolean(saved && saved.boss_defeated);
  pendingAttack = false;
  pendingInteract = false;

  el('menu-overlay').hidden = true;
  el('pause-overlay').hidden = true;
  el('gameover-overlay').hidden = true;
  el('victory-overlay').hidden = true;
  el('hack-overlay').hidden = true;
  el('game-shell').hidden = false;
  updateHud(lastSnap);
  canvas.focus();

  if (!saved && serverConnected) {
    saveServerProgress(lastSnap);
  }
}

async function startNewMission() {
  const seed = Math.floor(Math.random() * 100000) + 1;
  currentSeed = seed;
  await resetServerProgress(seed);
  startMission({
    seed,
    collected_ciphers: [],
    gate_open: false,
    boss_defeated: false,
    boss_hp: 160,
    checkpoint: 'starting_base',
    elapsed_time: 0,
    damage_taken: 0,
    hack_attempts: 0,
    player_x: null,
    player_y: null,
  });
}

function openHackingModal(snap) {
  hackingOpen = true;
  keys.clear();
  const collected = snap.ciphers.filter((c) => c.collected);
  const selA = el('hack-cipher-a');
  const selB = el('hack-cipher-b');
  selA.replaceChildren();
  selB.replaceChildren();
  for (const c of collected) {
    const label = `${c.label} (${c.vec.x}, ${c.vec.y})`;
    selA.append(new Option(label, String(c.id)));
    selB.append(new Option(label, String(c.id)));
  }
  if (collected.length >= 2) {
    selA.selectedIndex = 0;
    selB.selectedIndex = 1;
  }
  el('hack-target').textContent = `Target = (${snap.target_vector.x}, ${snap.target_vector.y})`;
  el('hack-w1').value = '';
  el('hack-w2').value = '';
  el('hack-feedback').textContent = '';
  el('hack-feedback').className = 'feedback';
  el('hack-overlay').hidden = false;
  updateHackPreview();
  el('hack-w1').focus();
}

function updateHackPreview() {
  if (!lastSnap) return;
  const idA = Number(el('hack-cipher-a').value);
  const idB = Number(el('hack-cipher-b').value);
  const cA = lastSnap.ciphers.find((c) => c.id === idA);
  const cB = lastSnap.ciphers.find((c) => c.id === idB);
  const w1Raw = el('hack-w1').value.trim();
  const w2Raw = el('hack-w2').value.trim();
  const w1 = w1Raw === '' ? NaN : Number(w1Raw);
  const w2 = w2Raw === '' ? NaN : Number(w2Raw);

  const a = cA ? { label: cA.label, x: cA.vec.x, y: cA.vec.y } : null;
  const b = cB ? { label: cB.label, x: cB.vec.x, y: cB.vec.y } : null;
  const det = a && b ? a.x * b.y - a.y * b.x : 0;
  const dependent = Boolean(a && b && Math.abs(det) <= 1e-6);
  el('hack-det').textContent = a && b ? `det([v₁, v₂]) = ${det.toFixed(2)} ${dependent ? '(Dependen!)' : '(Bebas Linear ✓)'}` : 'det = -';

  drawVectorPreview(
    el('hack-plot'),
    el('hack-plot-caption'),
    a,
    b,
    w1,
    w2,
    dependent,
    lastSnap.target_vector
  );
}

function submitHacking() {
  if (!engine) return;
  const idA = Number(el('hack-cipher-a').value);
  const idB = Number(el('hack-cipher-b').value);
  const w1 = Number(el('hack-w1').value);
  const w2 = Number(el('hack-w2').value);
  if (!Number.isFinite(w1) || !Number.isFinite(w2) || el('hack-w1').value.trim() === '' || el('hack-w2').value.trim() === '') {
    el('hack-feedback').textContent = 'Masukkan bobot koordinat a dan b terlebih dahulu.';
    el('hack-feedback').className = 'feedback error';
    sfx.hackFail();
    return;
  }
  const res = JSON.parse(engine.submit_hack(idA, idB, w1, w2));
  lastSnap = JSON.parse(engine.snapshot());
  if (res.valid) {
    sfx.hackSuccess();
    sfx.gateOpen();
    saveServerProgress(lastSnap);
    renderer.addPopup(lastSnap.player.pos.x, lastSnap.player.pos.y - 0.8, 'GERBANG TERBUKA!', '#4ade80');
    el('hack-feedback').textContent = res.message;
    el('hack-feedback').className = 'feedback ok';
    setTimeout(() => {
      hackingOpen = false;
      el('hack-overlay').hidden = true;
      canvas.focus();
    }, 650);
  } else {
    sfx.hackFail();
    el('hack-feedback').textContent = res.message;
    el('hack-feedback').className = 'feedback error';
  }
  updateHud(lastSnap);
}

function handleEvents(snap) {
  let shouldSave = false;
  for (const ev of snap.events || []) {
    if (ev === 'slash') sfx.slash();
    else if (ev === 'hit_boss') {
      sfx.hitBoss();
      renderer.triggerShake(6);
      renderer.addPopup(snap.boss.pos.x, snap.boss.pos.y - 0.9, '-20', '#38bdf8');
      shouldSave = true;
    } else if (ev === 'laser_hit') {
      sfx.laserHit();
      renderer.triggerShake(10);
      renderer.addPopup(snap.player.pos.x, snap.player.pos.y - 0.8, '-20 HP', '#ef4444');
    } else if (ev === 'boss_hit') {
      sfx.laserHit();
      renderer.triggerShake(9);
      renderer.addPopup(snap.player.pos.x, snap.player.pos.y - 0.8, '-15 HP', '#f87171');
    } else if (ev === 'boss_heavy') {
      sfx.laserHit();
      renderer.triggerShake(14);
      renderer.addPopup(snap.player.pos.x, snap.player.pos.y - 0.8, '-30 HP', '#ef4444');
    } else if (ev === 'pickup') {
      sfx.pickup();
      renderer.addPopup(snap.player.pos.x, snap.player.pos.y - 0.8, '+CIPHER', '#22d3ee');
      shouldSave = true;
    } else if (ev === 'energy_regen') {
      renderer.addPopup(snap.player.pos.x, snap.player.pos.y - 0.8, '+2 EN', '#facc15');
    } else if (ev === 'checkpoint') {
      sfx.checkpoint();
      renderer.addPopup(snap.player.pos.x, snap.player.pos.y - 0.9, 'CHECKPOINT BOSS GATE!', '#4ade80');
      shouldSave = true;
    } else if (ev === 'void_fall' || ev === 'die') {
      sfx.die();
      renderer.triggerShake(14);
    } else if (ev === 'open_hacking') {
      openHackingModal(snap);
    } else if (ev === 'hack_need_ciphers') {
      sfx.hackFail();
      renderer.addPopup(snap.player.pos.x, snap.player.pos.y - 0.8, 'BUTUH 2 CIPHER!', '#facc15');
    } else if (ev === 'victory') {
      sfx.victory();
      shouldSave = true;
      if (!victorySaved) {
        victorySaved = true;
        const pilot = (el('pilot-name').value || 'Mecha-01').trim();
        persistRun({
          pilot,
          elapsed_time: Number(snap.elapsed_time.toFixed(2)),
          damage_taken: snap.damage_taken,
          hack_attempts: snap.hack_attempts,
        }).then(refreshLeaderboardUI);
      }
    } else if (ev === 'portal_open') {
      renderer.addPopup(snap.boss.pos.x, snap.boss.pos.y - 1.1, 'PORTAL LAB B1 TERBUKA!', '#c084fc');
      shouldSave = true;
    } else if (ev === 'enter_lab_portal') {
      if (!enteringPortal) {
        enteringPortal = true;
        saveServerProgress(snap, true).finally(() => {
          window.location.assign('./lab.html');
        });
      }
    }
  }
  if (shouldSave) {
    saveServerProgress(snap);
  }
}

function updateHud(snap) {
  const p = snap.player;
  el('hp-text').textContent = `${p.hp} / ${p.max_hp}`;
  el('hp-bar').style.width = `${(p.hp / p.max_hp) * 100}%`;
  el('en-text').textContent = `${Math.round(p.energy)} / ${p.max_energy}`;
  el('en-bar').style.width = `${(p.energy / p.max_energy) * 100}%`;

  const cpLabel = p.checkpoint === 'boss_gate' ? 'Boss Gate' : 'Starting Base';
  el('checkpoint-badge').textContent = `Checkpoint: ${cpLabel}`;
  el('timer-badge').textContent = `${snap.elapsed_time.toFixed(1)}s`;
  el('status-banner').textContent = snap.status_message;

  const collected = snap.ciphers.filter((c) => c.collected);
  el('cipher-inventory').innerHTML = collected.length
    ? collected.map((c) => `<span class="chip">${c.label} (${c.vec.x},${c.vec.y})</span>`).join('')
    : '<span class="muted">Belum ada Cipher</span>';

  let objective = '';
  if (collected.length < 2) {
    objective = `Kumpulkan Cipher Vector di Salvage Room (${collected.length}/4)`;
  } else if (!snap.gate_open) {
    objective = 'Menuju Main Computer Room (Timur Laut) & retas terminal [E]';
  } else if (snap.boss.alive) {
    objective = `Masuki Boss Arena (Timur) & kalahkan Xenomech (${snap.boss.hp}/${snap.boss.max_hp} HP)`;
  } else {
    objective = 'Dekati portal di tempat monster jatuh & tekan [E] untuk masuk Laboratorium B1';
  }
  el('objective-text').textContent = objective;

  // Math Telemetry
  const vNorm = Math.hypot(p.vel.x, p.vel.y);
  el('vec-telemetry').textContent =
    `Pos (${p.pos.x.toFixed(1)}, ${p.pos.y.toFixed(1)}) · v=(${p.vel.x.toFixed(2)}, ${p.vel.y.toFixed(2)}) · ||v||=${vNorm.toFixed(2)} · ${p.on_oil ? 'OLI (Sliding!)' : 'Lantai Normal'}`;

  el('markov-telemetry').innerHTML = snap.drones
    .map((d) => {
      const probs = d.markov_dist.map((x) => `${Math.round(x * 100)}%`).join('/');
      return `<div class="drone-row"><span class="badge ${d.state}">${d.state.toUpperCase()}</span><span>${d.name}</span><span class="mono">${probs}</span></div>`;
    })
    .join('');

  el('btn-interact').disabled = !snap.nearby;
  el('btn-interact').textContent = snap.nearby ? snap.nearby.label : 'Interaksi (E)';

  // Phase overlays
  if (snap.phase === 'game_over') {
    el('gameover-reason').textContent = snap.death_reason;
    el('gameover-checkpoint').textContent = `Respawn di: ${cpLabel}`;
    el('gameover-overlay').hidden = false;
  } else {
    el('gameover-overlay').hidden = true;
  }

  if (snap.phase === 'victory') {
    el('victory-stats').textContent = `Waktu: ${snap.elapsed_time.toFixed(1)} detik · Damage Diterima: ${snap.damage_taken} · Percobaan Hack: ${snap.hack_attempts}x`;
    el('victory-overlay').hidden = false;
    if (!victorySaved) {
      victorySaved = true;
      const pilot = (el('pilot-name').value || 'Mecha-01').trim();
      persistRun({
        pilot,
        elapsed_time: Number(snap.elapsed_time.toFixed(2)),
        damage_taken: snap.damage_taken,
        hack_attempts: snap.hack_attempts,
      }).then(refreshLeaderboardUI);
    }
  } else {
    el('victory-overlay').hidden = true;
  }
}

function readMovementInput() {
  let mx = touchMove.x;
  let my = touchMove.y;
  if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
  const sprint = touchMove.sprint || keys.has('ShiftLeft') || keys.has('ShiftRight');
  return { mx, my, sprint };
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (engine && !inMenu) {
    if (!paused && !hackingOpen && lastSnap?.phase === 'playing') {
      const { mx, my, sprint } = readMovementInput();
      const snap = JSON.parse(engine.tick(dt, mx, my, sprint, pendingAttack, pendingInteract));
      pendingAttack = false;
      pendingInteract = false;
      lastSnap = snap;
      handleEvents(snap);
      updateHud(snap);
    }
    if (lastSnap) {
      renderer.render(lastSnap, now, dt);
    }
  }
  requestAnimationFrame(loop);
}

window.addEventListener('keydown', (e) => {
  if (inMenu) return;
  if (e.code === 'Escape') {
    if (hackingOpen) {
      hackingOpen = false;
      el('hack-overlay').hidden = true;
      return;
    }
    if (lastSnap?.phase === 'playing') {
      paused = !paused;
      el('pause-overlay').hidden = !paused;
      keys.clear();
    }
    return;
  }
  if (hackingOpen) return;

  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  if (e.code === 'Space' && !e.repeat) pendingAttack = true;
  if (e.code === 'KeyE' && !e.repeat) pendingInteract = true;
  keys.add(e.code);
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

window.addEventListener('blur', () => keys.clear());
window.addEventListener('pagehide', () => {
  if (!inMenu && lastSnap && lastSnap.phase === 'playing') {
    saveServerProgress(lastSnap, true);
  }
});

// UI Bindings
el('btn-start').addEventListener('click', loginAndStart);
el('pilot-password').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    loginAndStart();
  }
});
el('btn-resume').addEventListener('click', () => {
  paused = false;
  el('pause-overlay').hidden = true;
  canvas.focus();
});
el('btn-pause').addEventListener('click', () => {
  if (lastSnap?.phase === 'playing' && !hackingOpen) {
    paused = !paused;
    el('pause-overlay').hidden = !paused;
    if (paused) saveServerProgress(lastSnap);
  }
});
el('btn-restart-pause').addEventListener('click', startNewMission);
el('btn-menu-pause').addEventListener('click', () => {
  if (lastSnap && lastSnap.phase === 'playing') saveServerProgress(lastSnap);
  inMenu = true;
  paused = false;
  el('pause-overlay').hidden = true;
  el('game-shell').hidden = true;
  el('menu-overlay').hidden = false;
  refreshLeaderboardUI();
});
el('btn-respawn').addEventListener('click', () => {
  if (!engine) return;
  lastSnap = JSON.parse(engine.respawn());
  saveServerProgress(lastSnap);
  updateHud(lastSnap);
  canvas.focus();
});
el('btn-restart-over').addEventListener('click', startNewMission);
el('btn-play-again').addEventListener('click', startNewMission);
el('btn-menu-victory').addEventListener('click', () => {
  inMenu = true;
  el('victory-overlay').hidden = true;
  el('game-shell').hidden = true;
  el('menu-overlay').hidden = false;
  refreshLeaderboardUI();
});

el('btn-mute').addEventListener('click', () => {
  sfx.muted = !sfx.muted;
  el('btn-mute').textContent = sfx.muted ? 'Suara: OFF' : 'Suara: ON';
});

el('hack-form').addEventListener('submit', (e) => {
  e.preventDefault();
  submitHacking();
});
el('btn-hack-close').addEventListener('click', () => {
  hackingOpen = false;
  el('hack-overlay').hidden = true;
  canvas.focus();
});
for (const id of ['hack-cipher-a', 'hack-cipher-b', 'hack-w1', 'hack-w2']) {
  el(id).addEventListener('input', updateHackPreview);
  el(id).addEventListener('change', updateHackPreview);
}

// On-screen D-Pad & Action Buttons
for (const btn of document.querySelectorAll('[data-dir]')) {
  const [dx, dy] = btn.dataset.dir.split(',').map(Number);
  const down = (e) => {
    e.preventDefault();
    touchMove.x = dx;
    touchMove.y = dy;
  };
  const up = () => {
    touchMove.x = 0;
    touchMove.y = 0;
  };
  btn.addEventListener('pointerdown', down);
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointerleave', up);
}
el('btn-sprint').addEventListener('pointerdown', () => { touchMove.sprint = true; });
el('btn-sprint').addEventListener('pointerup', () => { touchMove.sprint = false; });
el('btn-sprint').addEventListener('pointerleave', () => { touchMove.sprint = false; });
el('btn-slash').addEventListener('click', () => { pendingAttack = true; });
el('btn-interact').addEventListener('click', () => { pendingInteract = true; });

await init();
await refreshLeaderboardUI();
requestAnimationFrame(loop);
