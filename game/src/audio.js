// Ballast & Lanterns — Procedural warm WebAudio synthesizer (no harsh beeps, no external assets).
// Soft prop/engine hum, gentle air rush, warm bronze lantern chimes, crate-drop thump, mute M.

import { clamp } from './config.js';

export class FlightAudio {
  constructor(muted = false) {
    this.ctx = null;
    this.muted = !!muted;
    this.started = false;
    this.masterGain = null;
    this.engineGain = null;
    this.engineOscA = null;
    this.engineOscB = null;
    this.engineFilter = null;
    this.windGain = null;
    this.windFilter = null;
    this.stallPulseTimer = 0;
  }

  unlock() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended' && !this.muted) {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.42;
      master.connect(ctx.destination);
      this.masterGain = master;

      // Soft warm rotary/radial prop hum: two low-pass filtered oscillators (sine + triangle)
      const engFilter = ctx.createBiquadFilter();
      engFilter.type = 'lowpass';
      engFilter.frequency.value = 180;
      engFilter.Q.value = 1.2;

      const engGain = ctx.createGain();
      engGain.gain.value = 0.0001;

      const oscA = ctx.createOscillator();
      oscA.type = 'triangle';
      oscA.frequency.value = 54;

      const oscB = ctx.createOscillator();
      oscB.type = 'sine';
      oscB.frequency.value = 108;

      const subGain = ctx.createGain();
      subGain.gain.value = 0.35;

      oscA.connect(engFilter);
      oscB.connect(subGain);
      subGain.connect(engFilter);
      engFilter.connect(engGain);
      engGain.connect(master);

      oscA.start();
      oscB.start();

      this.engineOscA = oscA;
      this.engineOscB = oscB;
      this.engineFilter = engFilter;
      this.engineGain = engGain;

      // Gentle air/slipstream rush using filtered brown-ish noise buffer
      const bufLen = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufLen; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.04 * white) / 1.04;
        data[i] = lastOut * 2.6;
      }
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      noiseSrc.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 260;
      windFilter.Q.value = 0.7;

      const windGain = ctx.createGain();
      windGain.gain.value = 0.0001;

      noiseSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);
      noiseSrc.start();

      this.windFilter = windFilter;
      this.windGain = windGain;
      this.started = true;
    } catch {
      // Audio unavailable in headless or restricted context
    }
  }

  setMuted(muted) {
    this.muted = !!muted;
    if (this.masterGain && this.ctx) {
      const t = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.42, t, 0.04);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  updateFlight(active, plane, dt) {
    if (!this.started || !this.ctx || !this.engineGain) return;
    const t = this.ctx.currentTime;
    if (!active || this.muted || !plane || plane.crashed || plane.landed) {
      this.engineGain.gain.setTargetAtTime(0.0001, t, 0.12);
      this.windGain.gain.setTargetAtTime(0.0001, t, 0.12);
      return;
    }

    const rpm = clamp(0.28 + plane.throttle * 0.72, 0.2, 1.05) * (plane.fuelKg > 0.05 ? plane.engineSputter : 0.15);
    const baseHz = 44 + rpm * 46;
    this.engineOscA.frequency.setTargetAtTime(baseHz, t, 0.08);
    this.engineOscB.frequency.setTargetAtTime(baseHz * 2.01, t, 0.08);
    this.engineFilter.frequency.setTargetAtTime(140 + rpm * 210, t, 0.08);
    this.engineGain.gain.setTargetAtTime(0.08 + rpm * 0.14, t, 0.08);

    const airRatio = clamp(plane.speedKt / 130, 0, 1.1);
    this.windFilter.frequency.setTargetAtTime(210 + airRatio * 420, t, 0.1);
    this.windGain.gain.setTargetAtTime(0.015 + airRatio * 0.085, t, 0.1);

    // Gentle rhythmic low timber-pulse on stall warning (never a harsh square beep!)
    if (plane.stallWarn || plane.stalled) {
      this.stallPulseTimer -= dt;
      if (this.stallPulseTimer <= 0) {
        this.stallPulseTimer = plane.stalled ? 0.36 : 0.58;
        this.playTimberPulse(plane.stalled ? 196 : 230);
      }
    } else {
      this.stallPulseTimer = 0.1;
    }
  }

  playTimberPulse(freq = 220) {
    if (!this.started || this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.78, t + 0.14);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.16);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  playGateChime(streak = 1, bullseye = false) {
    if (!this.started || this.muted || !this.ctx) return;
    const pentatonic = [329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
    const root = pentatonic[(Math.max(1, streak) - 1) % pentatonic.length];
    const t = this.ctx.currentTime;

    const notes = bullseye ? [root, root * 1.5] : [root];
    notes.forEach((hz, idx) => {
      const start = t + idx * 0.055;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, start);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.16, start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, start + 0.62);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.65);
    });
  }

  playDrop() {
    if (!this.started || this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    // Wooden latch thump + descending whistle
    const thump = this.ctx.createOscillator();
    const tg = this.ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(145, t);
    thump.frequency.exponentialRampToValueAtTime(52, t + 0.18);
    tg.gain.setValueAtTime(0.22, t);
    tg.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    thump.connect(tg);
    tg.connect(this.masterGain);
    thump.start(t);
    thump.stop(t + 0.24);

    const dropTone = this.ctx.createOscillator();
    const dg = this.ctx.createGain();
    dropTone.type = 'sine';
    dropTone.frequency.setValueAtTime(340, t + 0.06);
    dropTone.frequency.exponentialRampToValueAtTime(165, t + 0.42);
    dg.gain.setValueAtTime(0.07, t + 0.06);
    dg.gain.exponentialRampToValueAtTime(0.0008, t + 0.45);
    dropTone.connect(dg);
    dg.connect(this.masterGain);
    dropTone.start(t + 0.06);
    dropTone.stop(t + 0.46);
  }

  playTouchdown(hard = false) {
    if (!this.started || this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(hard ? 115 : 88, t);
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.24);
    g.gain.setValueAtTime(hard ? 0.28 : 0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.28);
  }

  playHit() {
    if (!this.started || this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 320;
    osc.frequency.setValueAtTime(135, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.24);
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.28);
  }

  playCrash() {
    this.playHit();
    this.playTouchdown(true);
  }

  playUiClick(confirm = false) {
    if (!this.started || this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(confirm ? 460 : 340, t);
    osc.frequency.exponentialRampToValueAtTime(confirm ? 560 : 280, t + 0.06);
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.075);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.08);
  }
}
