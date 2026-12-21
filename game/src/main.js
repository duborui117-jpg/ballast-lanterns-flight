// Ballast & Lanterns — Application bootstrap, fixed-timestep loop, state controller, and event wiring.

import { FlightAudio } from './audio.js';
import { getAircraftById } from './catalog.js';
import { autoLoadManifest, cloneBays, computeLoadMetrics, createBayState } from './cargo.js';
import { HUD_LAYOUT, PHYSICS, STATES, TOTALS, clamp } from './config.js';
import { applyDecisionChoice, createFlightState, pushToast, stepFlight, triggerManualDrop } from './flight.js';
import { InputManager } from './input.js';
import { buildSortie, getEquippedForAircraft, loadProfile, recordSortieOutcome, saveProfile } from './missions.js';
import { renderDecisionCard, renderFlightHud } from './render-hud.js';
import { renderScene } from './render-scene.js';
import {
  createScreenState,
  renderAtlasScreen,
  renderDebriefScreen,
  renderFeatsScreen,
  renderHangarScreen,
  renderLoadScreen,
  renderPauseOverlay,
} from './screens.js';
import { applyDeterministicShot, parseShotParams } from './shots.js';
import { createWorld } from './world.js';

class BallastAndLanternsApp {
  constructor() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    this.statusEl = document.getElementById('status');

    this.profile = loadProfile();
    this.audio = new FlightAudio(this.profile.muted);
    this.ui = createScreenState();
    this.state = STATES.ATLAS;
    this.sortie = null;
    this.world = null;
    this.loadBays = [];
    this.flight = null;
    this.backdropFlight = null;
    this.lastNewFeats = [];
    this.freezeForShot = false;

    this.logicalW = HUD_LAYOUT.REF_W;
    this.logicalH = HUD_LAYOUT.REF_H;
    this.dpr = 1;
    this.accumulator = 0;
    this.lastFrameMs = 0;

    this.input = new InputManager(this.canvas, (action, payload) => this.handleAction(action, payload));

    this._setupResize();

    // Check deterministic screenshot query (?shot=play|decision|load|land&seed=1)
    const shotSpec = parseShotParams();
    if (shotSpec) {
      applyDeterministicShot(this, shotSpec);
      if (this.state === STATES.ATLAS) {
        this._buildBackdropFlight();
      }
      this.render();
      this._announce(`Shot ${shotSpec.shot} ready`);
      return;
    }

    // Normal interactive startup -> immediately playable Atlas over live night valley
    this.selectSortieCombo(
      this.profile.selectedRouteIdx,
      this.profile.selectedSeasonIdx,
      this.profile.selectedContractIdx,
      false,
    );
    this.openAtlas();
    this._startLoop();
  }

  _setupResize() {
    const resize = () => {
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(800, Math.round(rect.width || window.innerWidth || HUD_LAYOUT.REF_W));
      const h = Math.max(540, Math.round(rect.height || window.innerHeight || HUD_LAYOUT.REF_H));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.logicalW = w;
      this.logicalH = h;
      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
      this.input.setLogicalSize(w, h);
      if (this.freezeForShot) this.render();
    };
    resize();
    window.addEventListener('resize', resize);
  }

  _announce(text) {
    if (this.statusEl) this.statusEl.textContent = text;
  }

  selectSortieCombo(routeIdx, seasonIdx, contractIdx, playClick = true) {
    this.profile.selectedRouteIdx = clamp(routeIdx, 0, TOTALS.ROUTES - 1);
    this.profile.selectedSeasonIdx = clamp(seasonIdx, 0, TOTALS.SEASONS - 1);
    this.profile.selectedContractIdx = clamp(contractIdx, 0, TOTALS.CONTRACTS - 1);
    this.ui.routePage = Math.floor(this.profile.selectedRouteIdx / 10);
    saveProfile(this.profile);

    this.sortie = buildSortie(
      this.profile.selectedRouteIdx,
      this.profile.selectedSeasonIdx,
      this.profile.selectedContractIdx,
      1,
    );
    this.world = createWorld(this.sortie);
    this.rebuildLoadBays();
    this._buildBackdropFlight();
    if (playClick) this.audio.playUiClick();
  }

  rebuildLoadBays() {
    const craft = getAircraftById(this.profile.selectedAircraftId);
    const equipped = getEquippedForAircraft(this.profile, craft.id);
    this.loadBays = createBayState(craft);
    const baseCap = computeLoadMetrics(craft, equipped, this.loadBays, null, null, this.sortie.airDensity, 1).maxLoad;
    autoLoadManifest(this.loadBays, this.sortie.manifest, baseCap, 'balanced');
    this.ui.selectedCrateUid = null;
  }

  _buildBackdropFlight() {
    const craft = getAircraftById(this.profile.selectedAircraftId);
    const equipped = getEquippedForAircraft(this.profile, craft.id);
    const fl = createFlightState(this.sortie, this.world, craft, equipped, cloneBays(this.loadBays));
    fl.plane.onGround = false;
    fl.plane.hasTakenOff = true;
    fl.plane.gear = false;
    fl.plane.flaps = 0;
    fl.plane.z = 920;
    fl.plane.x = this.sortie.riverXAt(920);
    fl.plane.y = this.sortie.riverYAt(920) + 84;
    fl.plane.speedKt = 82;
    this.backdropFlight = fl;
  }

  openAtlas() {
    this.state = STATES.ATLAS;
    this.audio.updateFlight(false, null, 0.016);
    this._announce(`Atlas: Sortie ${this.sortie.sortieNumber} of ${TOTALS.SORTIES}, ${this.sortie.route.name}`);
  }

  openLoadScreen() {
    if (!this.loadBays || this.loadBays.length === 0) this.rebuildLoadBays();
    this.state = STATES.LOAD;
    this.audio.updateFlight(false, null, 0.016);
    this.audio.playUiClick(true);
    this._announce(`Cargo apron for ${this.sortie.route.name}`);
  }

  openHangar() {
    this.state = STATES.HANGAR;
    this.audio.updateFlight(false, null, 0.016);
    this.audio.playUiClick();
    this._announce('Hangar and refits workshop');
  }

  openFeats() {
    this.state = STATES.FEATS;
    this.audio.updateFlight(false, null, 0.016);
    this.audio.playUiClick();
    this._announce('Courier feats ledger');
  }

  quickLaunchSortie() {
    this.rebuildLoadBays();
    this.launchLoadedSortie();
  }

  launchLoadedSortie() {
    // Rebuild fresh sortie & world so gates/weather reset cleanly
    this.sortie = buildSortie(
      this.profile.selectedRouteIdx,
      this.profile.selectedSeasonIdx,
      this.profile.selectedContractIdx,
      1,
    );
    this.world = createWorld(this.sortie);
    const craft = getAircraftById(this.profile.selectedAircraftId);
    const equipped = getEquippedForAircraft(this.profile, craft.id);

    this.flight = createFlightState(this.sortie, this.world, craft, equipped, cloneBays(this.loadBays));
    this.lastNewFeats = [];
    this.state = STATES.FLY;
    this.audio.unlock();
    this.audio.playUiClick(true);
    pushToast(
      this.flight,
      `TAKEOFF · ${this.sortie.route.name.toUpperCase()}`,
      `Load ${this.flight.metrics.cargoMass}kg · Rotate at ${Math.round(this.flight.metrics.stallSpeedKt * 1.07)}kt · Thread Lantern Gates`,
      'info',
      4.0,
    );
    this._announce(`Taking off on ${this.sortie.route.name}`);
  }

  retrySortie() {
    this.launchLoadedSortie();
  }

  advanceToNextSortie() {
    const nextIdx = (this.sortie.sortieIndex + 1) % TOTALS.SORTIES;
    const contractIdx = nextIdx % TOTALS.CONTRACTS;
    const seasonIdx = Math.floor(nextIdx / TOTALS.CONTRACTS) % TOTALS.SEASONS;
    const routeIdx = Math.floor(nextIdx / (TOTALS.CONTRACTS * TOTALS.SEASONS)) % TOTALS.ROUTES;
    this.selectSortieCombo(routeIdx, seasonIdx, contractIdx, false);
    this.openLoadScreen();
  }

  handleAction(action, payload) {
    if (action === 'POINTER_UNLOCK') {
      this.audio.unlock();
      return;
    }

    if (action === 'MUTE') {
      this.profile.muted = this.audio.toggleMute();
      saveProfile(this.profile);
      return;
    }

    if (action === 'WHEEL') {
      if (this.state === STATES.ATLAS) {
        const dir = payload.deltaY > 0 ? 1 : -1;
        this.ui.routePage = clamp(this.ui.routePage + dir, 0, 2);
      } else if (this.state === STATES.FEATS) {
        const dir = payload.deltaY > 0 ? 1 : -1;
        this.ui.featPage = clamp(this.ui.featPage + dir, 0, 3);
      }
      return;
    }

    // Global quick-navigation shortcuts
    if (action === 'HANGAR' && this.state !== STATES.FLY && this.state !== STATES.DECISION) {
      this.openHangar();
      return;
    }
    if (action === 'FEATS' && this.state !== STATES.FLY && this.state !== STATES.DECISION) {
      this.openFeats();
      return;
    }

    // State-specific action handling
    if (this.state === STATES.ATLAS) {
      if (action === 'CONFIRM') this.openLoadScreen();
      return;
    }

    if (this.state === STATES.LOAD) {
      if (action === 'CONFIRM') this.launchLoadedSortie();
      else if (action === 'BACK') this.openAtlas();
      return;
    }

    if (this.state === STATES.HANGAR || this.state === STATES.FEATS) {
      if (action === 'BACK') this.openAtlas();
      else if (action === 'CONFIRM' && this.state === STATES.HANGAR) this.openLoadScreen();
      return;
    }

    if (this.state === STATES.DEBRIEF || this.state === STATES.CRASH) {
      if (action === 'CONFIRM') {
        if (this.state === STATES.CRASH) this.retrySortie();
        else this.advanceToNextSortie();
      } else if (action === 'RETRY') {
        this.retrySortie();
      } else if (action === 'BACK') {
        this.openAtlas();
      }
      return;
    }

    if (this.state === STATES.PAUSED) {
      if (action === 'PAUSE' || action === 'BACK') {
        this.state = STATES.FLY;
        this.audio.playUiClick();
      } else if (action === 'RETRY') {
        this.retrySortie();
      }
      return;
    }

    if (this.state === STATES.DECISION) {
      if (action === 'DECISION_1') {
        this._resolveDecision('DROP');
      } else if (action === 'DECISION_2') {
        this._resolveDecision('PRESS');
      }
      return;
    }

    if (this.state === STATES.FLY && this.flight) {
      const p = this.flight.plane;
      if (action === 'FLAPS') {
        p.flaps = (p.flaps + 1) % 3;
        this.audio.playUiClick();
        pushToast(this.flight, `FLAPS STAGE ${p.flaps}`, p.flaps === 2 ? 'Full landing flaps · Low stall speed' : p.flaps === 1 ? 'Approach/takeoff flaps' : 'Clean wings · Max cruise', 'info', 1.8);
      } else if (action === 'GEAR') {
        if (!p.onGround) {
          p.gear = !p.gear;
          this.audio.playUiClick();
          pushToast(this.flight, p.gear ? 'LANDING GEAR DOWN' : 'LANDING GEAR RETRACTED', p.gear ? 'Ready for strip touchdown' : 'Drag reduced for cruise', 'info', 1.8);
        }
      } else if (action === 'LAMPS') {
        p.lamps = !p.lamps;
        this.audio.playUiClick();
      } else if (action === 'DROP_CRATE') {
        triggerManualDrop(this.flight, this.audio);
      } else if (action === 'PAUSE') {
        this.state = STATES.PAUSED;
        this.audio.updateFlight(false, null, 0.016);
      } else if (action === 'RETRY') {
        this.retrySortie();
      } else if (action === 'BACK') {
        this.state = STATES.PAUSED;
        this.audio.updateFlight(false, null, 0.016);
      }
    }
  }

  _resolveDecision(choice) {
    if (!this.flight || this.state !== STATES.DECISION) return;
    applyDecisionChoice(this.flight, choice, this.audio);
    this.state = STATES.FLY;
    this._announce(choice === 'DROP' ? 'Dropped heavy crates, continuing light' : 'Pressing on heavy for 1.6x bonus');
  }

  _startLoop() {
    this.lastFrameMs = performance.now();
    const tick = (now) => {
      const elapsed = Math.min(0.1, (now - this.lastFrameMs) / 1000);
      this.lastFrameMs = now;
      this.update(elapsed);
      this.render();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  update(dt) {
    if (this.ui.hangarNoticeTtl > 0) {
      this.ui.hangarNoticeTtl = Math.max(0, this.ui.hangarNoticeTtl - dt);
    }

    // Gentle living backdrop animation on Atlas
    if (this.state === STATES.ATLAS && this.backdropFlight) {
      this.backdropFlight.time += dt;
      this.backdropFlight.plane.propAngle = (this.backdropFlight.plane.propAngle + dt * 28) % (Math.PI * 2);
      this.backdropFlight.plane.z += dt * 16;
      if (this.backdropFlight.plane.z > this.sortie.runwayZ - 600) {
        this.backdropFlight.plane.z = 780;
      }
      this.backdropFlight.plane.x = this.sortie.riverXAt(this.backdropFlight.plane.z);
      this.backdropFlight.plane.y = this.sortie.riverYAt(this.backdropFlight.plane.z) + 84;
    }

    if (this.state !== STATES.FLY || !this.flight) {
      this.audio.updateFlight(false, null, dt);
      return;
    }

    // Fixed-timestep flight physics
    this.accumulator += dt;
    const controls = this.input.sampleFlightControls();
    let safetySteps = 0;

    while (this.accumulator >= PHYSICS.FIXED_DT && safetySteps < 6) {
      const outcome = stepFlight(this.flight, controls, PHYSICS.FIXED_DT, this.audio);
      this.accumulator -= PHYSICS.FIXED_DT;
      safetySteps++;

      if (outcome) {
        if (outcome.event === 'DECISION') {
          this.state = STATES.DECISION;
          this.audio.updateFlight(false, null, dt);
          this._announce('Mid-route decision: press 1 to drop heavy crates or 2 to press on heavy');
          break;
        }
        if (outcome.event === 'LANDED') {
          this.lastNewFeats = recordSortieOutcome(this.profile, this.sortie, outcome.summary);
          this.state = STATES.DEBRIEF;
          this.audio.updateFlight(false, null, dt);
          this._announce(`Sortie complete, grade ${outcome.summary.grade}`);
          break;
        }
        if (outcome.event === 'CRASHED') {
          this.lastNewFeats = recordSortieOutcome(this.profile, this.sortie, outcome.summary);
          this.state = STATES.CRASH;
          this.audio.updateFlight(false, null, dt);
          this._announce(`Sortie lost: ${outcome.summary.crashReason}`);
          break;
        }
      }
    }

    this.audio.updateFlight(this.state === STATES.FLY, this.flight.plane, dt);
  }

  render() {
    const ctx = this.ctx;
    const w = this.logicalW;
    const h = this.logicalH;

    this.input.clearHits();
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    if (this.state === STATES.ATLAS) {
      if (this.backdropFlight) renderScene(ctx, this.backdropFlight, w, h);
      renderAtlasScreen(ctx, this, w, h);
    } else if (this.state === STATES.LOAD) {
      renderLoadScreen(ctx, this, w, h);
    } else if (this.state === STATES.HANGAR) {
      renderHangarScreen(ctx, this, w, h);
    } else if (this.state === STATES.FEATS) {
      renderFeatsScreen(ctx, this, w, h);
    } else if (this.state === STATES.FLY && this.flight) {
      renderScene(ctx, this.flight, w, h);
      renderFlightHud(ctx, this.flight, this.profile, w, h, this.input, (a) => this.handleAction(a));
    } else if (this.state === STATES.DECISION && this.flight) {
      renderScene(ctx, this.flight, w, h);
      renderFlightHud(ctx, this.flight, this.profile, w, h, null, null);
      renderDecisionCard(ctx, this.flight, w, h, this.input, (choice) => this._resolveDecision(choice));
    } else if (this.state === STATES.PAUSED && this.flight) {
      renderScene(ctx, this.flight, w, h);
      renderFlightHud(ctx, this.flight, this.profile, w, h, null, null);
      renderPauseOverlay(ctx, this, w, h);
    } else if ((this.state === STATES.DEBRIEF || this.state === STATES.CRASH) && this.flight) {
      renderScene(ctx, this.flight, w, h);
      renderDebriefScreen(ctx, this, w, h, this.state === STATES.CRASH);
    }

    ctx.restore();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__ballastLanterns = new BallastAndLanternsApp();
});
