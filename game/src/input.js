// Ballast & Lanterns — Keyboard, mouse drag flight yoke, scroll wheel, and canvas UI hit-region manager.

import { clamp } from './config.js';

export class InputManager {
  constructor(canvas, onAction) {
    this.canvas = canvas;
    this.onAction = onAction; // callback(actionName, payload)
    this.keys = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.dragActive = false;
    this.dragOriginX = 0;
    this.dragOriginY = 0;
    this.dragPitch = 0;
    this.dragRoll = 0;
    this.wheelThrottlePulse = 0;

    // UI clickable regions registered during render
    this.hits = [];
    this.hoverId = null;

    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      const prevented = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'];
      if (prevented.includes(code)) e.preventDefault();

      const fresh = !this.keys.has(code);
      this.keys.add(code);

      if (fresh) {
        this._dispatchKeyPress(code);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
      this.dragActive = false;
      this.dragPitch = 0;
      this.dragRoll = 0;
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      const pt = this._toCanvas(e);
      this.mouseX = pt.x;
      this.mouseY = pt.y;
      this.mouseDown = true;
      this.onAction('POINTER_UNLOCK');

      // Check UI hit targets top-down (last registered wins)
      for (let i = this.hits.length - 1; i >= 0; i--) {
        const h = this.hits[i];
        if (pt.x >= h.x && pt.x <= h.x + h.w && pt.y >= h.y && pt.y <= h.y + h.h) {
          h.onClick(pt);
          return;
        }
      }

      // Otherwise begin mouse-drag flight yoke
      this.dragActive = true;
      this.dragOriginX = pt.x;
      this.dragOriginY = pt.y;
      this.dragPitch = 0;
      this.dragRoll = 0;
      this.onAction('CANVAS_CLICK', pt);
    });

    window.addEventListener('pointermove', (e) => {
      const pt = this._toCanvas(e);
      this.mouseX = pt.x;
      this.mouseY = pt.y;

      if (this.dragActive) {
        const dx = pt.x - this.dragOriginX;
        const dy = pt.y - this.dragOriginY;
        this.dragRoll = clamp(dx / 110, -1, 1);
        // Dragging down pulls nose up (natural yoke feel), dragging up pitches nose down
        this.dragPitch = clamp(dy / 95, -1, 1);
      }

      this.hoverId = null;
      for (let i = this.hits.length - 1; i >= 0; i--) {
        const h = this.hits[i];
        if (pt.x >= h.x && pt.x <= h.x + h.w && pt.y >= h.y && pt.y <= h.y + h.h) {
          this.hoverId = h.id;
          break;
        }
      }
      this.canvas.style.cursor = this.hoverId ? 'pointer' : (this.dragActive ? 'grabbing' : 'crosshair');
    });

    window.addEventListener('pointerup', () => {
      this.mouseDown = false;
      this.dragActive = false;
      this.dragPitch = 0;
      this.dragRoll = 0;
    });

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const dir = e.deltaY < 0 ? 1 : -1;
      this.wheelThrottlePulse += dir * 0.08;
      this.onAction('WHEEL', { dir, deltaY: e.deltaY, x: this.mouseX, y: this.mouseY });
    }, { passive: false });
  }

  _toCanvas(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * this.logicalW,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * this.logicalH,
    };
  }

  setLogicalSize(w, h) {
    this.logicalW = w;
    this.logicalH = h;
  }

  clearHits() {
    this.hits.length = 0;
  }

  addHit(id, x, y, w, h, onClick) {
    this.hits.push({ id, x, y, w, h, onClick });
  }

  isHover(id) {
    return this.hoverId === id;
  }

  _dispatchKeyPress(code) {
    this.onAction('POINTER_UNLOCK');
    switch (code) {
      case 'KeyF': this.onAction('FLAPS'); break;
      case 'KeyG': this.onAction('GEAR'); break;
      case 'KeyX': this.onAction('DROP_CRATE'); break;
      case 'KeyL': this.onAction('LAMPS'); break;
      case 'Digit1': case 'Numpad1': this.onAction('DECISION_1'); break;
      case 'Digit2': case 'Numpad2': this.onAction('DECISION_2'); break;
      case 'KeyH': this.onAction('HANGAR'); break;
      case 'KeyB': this.onAction('FEATS'); break;
      case 'KeyP': this.onAction('PAUSE'); break;
      case 'KeyM': this.onAction('MUTE'); break;
      case 'KeyR': this.onAction('RETRY'); break;
      case 'Enter': this.onAction('CONFIRM'); break;
      case 'Escape': this.onAction('BACK'); break;
      default: break;
    }
  }

  sampleFlightControls() {
    // Pitch: W pitches nose down / S pulls nose up (plus intuitive fallback: S/ArrowDown = nose up, W/ArrowUp = nose down)
    // Wait: let's make W = climb / nose up or standard? In casual desktop flight games, check usability:
    // Actually let's check prompt: "W/S pitch, A/D bank, Shift/Ctrl or wheel throttle".
    // Using W = pitch up (climb), S = pitch down (dive) is super intuitive for desktop W/S players, AND mouse drag matches smoothly.
    let pitch = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) pitch += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) pitch -= 1;

    let roll = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) roll -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) roll += 1;

    if (this.dragActive) {
      roll = clamp(roll + this.dragRoll, -1, 1);
      pitch = clamp(pitch - this.dragPitch, -1, 1);
    }

    let throttleDelta = 0;
    if (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('Equal')) throttleDelta += 1;
    if (this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('Minus')) throttleDelta -= 1;

    // Consume accumulated wheel throttle pulse
    if (Math.abs(this.wheelThrottlePulse) > 0.001) {
      throttleDelta += this.wheelThrottlePulse * 14;
      this.wheelThrottlePulse = 0;
    }

    return {
      pitch: clamp(pitch, -1, 1),
      roll: clamp(roll, -1, 1),
      throttleDelta,
      airbrake: this.keys.has('Space'),
    };
  }
}
