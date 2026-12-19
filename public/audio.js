// Procedural Web Audio API sound effects (zero external audio dependencies)
class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone(freqStart, freqEnd, duration, type = 'sine', gainVal = 0.14, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + duration);
    gain.gain.setValueAtTime(gainVal, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  slash() {
    this.tone(520, 140, 0.14, 'sawtooth', 0.12);
    this.tone(880, 260, 0.1, 'triangle', 0.08);
  }

  hitBoss() {
    this.tone(180, 55, 0.16, 'square', 0.18);
    this.tone(440, 660, 0.08, 'triangle', 0.1, 0.03);
  }

  laserHit() {
    this.tone(240, 70, 0.22, 'sawtooth', 0.2);
    this.tone(120, 45, 0.24, 'square', 0.14);
  }

  pickup() {
    this.tone(523.25, 659.25, 0.1, 'sine', 0.14, 0);
    this.tone(783.99, 1046.5, 0.16, 'triangle', 0.14, 0.08);
  }

  checkpoint() {
    this.tone(440, 554.37, 0.12, 'triangle', 0.12, 0);
    this.tone(659.25, 880, 0.18, 'triangle', 0.12, 0.1);
  }

  hackSuccess() {
    this.tone(523.25, 523.25, 0.09, 'triangle', 0.13, 0);
    this.tone(659.25, 659.25, 0.09, 'triangle', 0.13, 0.09);
    this.tone(783.99, 1046.5, 0.22, 'sine', 0.15, 0.18);
  }

  hackFail() {
    this.tone(220, 140, 0.16, 'sawtooth', 0.14, 0);
    this.tone(160, 95, 0.2, 'sawtooth', 0.14, 0.12);
  }

  gateOpen() {
    this.tone(90, 220, 0.45, 'sawtooth', 0.15, 0);
    this.tone(330, 660, 0.35, 'sine', 0.1, 0.15);
  }

  die() {
    this.tone(320, 55, 0.45, 'sawtooth', 0.18, 0);
  }

  victory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, f * 1.02, 0.22, 'triangle', 0.15, i * 0.11);
    });
  }
}

export const sfx = new SoundFX();
