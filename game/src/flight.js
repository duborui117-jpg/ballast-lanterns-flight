// Ballast & Lanterns — Flight dynamics, stall/spin physics, damage asymmetry, gate threading, and landing grading.

import { applyCargoShock, computeLoadMetrics, dropHeaviestCrate, executeDecisionDrop, previewDecisionDrop } from './cargo.js';
import { GATE_SCORING, LANDING_GRADES, PHYSICS, clamp, radToDeg } from './config.js';
import { sampleWind, updateWeather } from './world.js';

export function createFlightState(sortie, world, aircraft, equippedRefits, bays) {
  const initMetrics = computeLoadMetrics(aircraft, equippedRefits, bays, null, null, sortie.airDensity, 1);
  const dep = world.departureRunway;

  const plane = {
    x: dep.x, y: dep.y + 1.85, z: 30,
    vx: 0, vy: 0, vz: 14, speedKt: 27,
    pitch: 0.04, roll: 0, yaw: 0, pitchRate: 0, rollRate: 0,
    aoa: 0, vsiFpm: 0, headingDeg: 0,
    throttle: 0.85, flaps: 1, gear: true, airbrake: false, lamps: true,
    fuelKg: initMetrics.fuelCap, fuelStartKg: initMetrics.fuelCap,
    wingFlex: initMetrics.wingFlex, wingFlexVel: 0,
    gearCompress: initMetrics.gearSag, propAngle: 0, gLoad: 1.0,
    onGround: true, hasTakenOff: false,
    stalled: false, stallWarn: false, stallTimer: 0,
    spinning: false, spinDir: 1, recoveredSpin: false,
    crashed: false, landed: false, crashReason: '',
    damage: { leftWing: 0, rightWing: 0, engine: 0, hull: 0 },
    engineSputter: 1.0,
  };

  return {
    sortie, world, aircraft, equippedRefits, bays, plane, metrics: initMetrics,
    time: 0, score: 0, streak: 0, bestStreak: 0,
    gatesPassed: 0, gatesMissed: 0, bullseyes: 0,
    bonusGatesPassed: 0, bonusGatesMissed: 0, thinMarginGate: false,
    startCargoMass: initMetrics.cargoMass, startManifestPay: initMetrics.manifestPay,
    startImbalance: initMetrics.lateralImbalance, startLoadedCount: initMetrics.loadedCount,
    cratesDropped: 0, droppedPayLost: 0, emergencyDropUsed: false,
    decisionTriggered: false, decisionChoice: null, decisionPreview: null, pressBonusActive: false,
    touchdown: null, summary: null,
    droppedCrates: [], particles: [], toasts: [],
    windNow: { wx: sortie.windBaseX, wy: 0, wz: sortie.windHead },
    shake: 0, damageFlash: 0, gateFlash: 0,
  };
}

export function pushToast(flight, title, detail, tone = 'info', duration = 3.5) {
  flight.toasts.unshift({ title, detail, tone, ttl: duration, maxTtl: duration });
  if (flight.toasts.length > 4) flight.toasts.length = 4;
}

export function triggerManualDrop(flight, audio) {
  const { aircraft, equippedRefits, bays, plane, sortie } = flight;
  if (plane.crashed || plane.landed) return null;

  const stallMarginBefore = plane.speedKt - flight.metrics.stallSpeedKt;
  const res = dropHeaviestCrate(aircraft, equippedRefits, bays, plane, sortie.airDensity);
  if (!res) {
    pushToast(flight, 'BAYS EMPTY', 'No crates left to jettison', 'warn', 2.0);
    return null;
  }

  flight.droppedCrates.push(res.falling);
  flight.cratesDropped += 1;
  flight.droppedPayLost += res.payLost;
  flight.metrics = res.metricsAfter;

  // Immediate tactile lightening kick: plane lifts slightly, wing flex eases, spin can recover
  if (!plane.onGround) {
    plane.vy += 1.8;
    plane.wingFlexVel -= 3.4;
    if (plane.spinning && stallMarginBefore < 10) {
      plane.spinning = false;
      plane.recoveredSpin = true;
    }
    if (stallMarginBefore <= 8) flight.emergencyDropUsed = true;
  }
  flight.shake = Math.max(flight.shake, 0.25);

  const sSign = res.stallDelta <= 0 ? '' : '+';
  const cSign = res.climbDelta >= 0 ? '+' : '';
  pushToast(
    flight,
    `DROPPED ${res.crate.short} (-${res.massDropped} kg)`,
    `STALL ${sSign}${res.stallDelta.toFixed(1)}kt · CLIMB ${cSign}${res.climbDelta}fpm · -${res.payLost} Ag`,
    'warn', 4.2,
  );
  if (audio) audio.playDrop();
  return res;
}

export function applyDecisionChoice(flight, choice, audio) {
  const { aircraft, equippedRefits, bays, plane, sortie } = flight;
  flight.decisionChoice = choice;

  if (choice === 'DROP') {
    const dropped = executeDecisionDrop(aircraft, equippedRefits, bays, plane, sortie.airDensity);
    let totalMass = 0;
    for (let i = 0; i < dropped.length; i++) {
      flight.droppedCrates.push(dropped[i].falling);
      flight.cratesDropped += 1;
      flight.droppedPayLost += dropped[i].payLost;
      totalMass += dropped[i].massDropped;
    }
    flight.metrics = computeLoadMetrics(aircraft, equippedRefits, bays, plane.fuelKg, plane.damage, sortie.airDensity, plane.flaps);
    flight.pressBonusActive = false;
    plane.vy += 2.2;
    flight.shake = 0.35;
    pushToast(
      flight,
      `LIGHTENED LOAD (-${totalMass} kg)`,
      `Stall ${Math.round(flight.metrics.stallSpeedKt)}kt · Climb +${flight.metrics.bestClimbFpm}fpm · Safe corridor`,
      'ok', 4.5,
    );
    if (audio) audio.playDrop();
  } else {
    flight.pressBonusActive = true;
    pushToast(
      flight,
      'PRESSING ON HEAVY (×1.6 BONUS)',
      `Hold speed above ${Math.round(flight.metrics.stallSpeedKt)}kt through golden gates!`,
      'warn', 4.5,
    );
    if (audio) audio.playUiClick(true);
  }
}

export function stepFlight(flight, controls, dt, audio) {
  const { plane, world, sortie, aircraft, equippedRefits, bays } = flight;
  if (plane.crashed || plane.landed) return null;

  flight.time += dt;
  flight.shake = Math.max(0, flight.shake - dt * 1.9);
  flight.damageFlash = Math.max(0, flight.damageFlash - dt * 1.6);
  flight.gateFlash = Math.max(0, flight.gateFlash - dt * 2.1);

  for (let i = flight.toasts.length - 1; i >= 0; i--) {
    flight.toasts[i].ttl -= dt;
    if (flight.toasts[i].ttl <= 0) flight.toasts.splice(i, 1);
  }

  const metrics = computeLoadMetrics(aircraft, equippedRefits, bays, plane.fuelKg, plane.damage, sortie.airDensity, plane.flaps);
  flight.metrics = metrics;

  const wind = sampleWind(world, plane.x, plane.y, plane.z, flight.time);
  flight.windNow = wind;
  updateWeather(world, dt, plane.speedKt, wind.wx);

  if (controls.throttleDelta !== 0) {
    plane.throttle = clamp(plane.throttle + controls.throttleDelta * dt * 0.65, 0, 1);
  }
  plane.airbrake = !!controls.airbrake;

  // Fuel burn & damaged engine sputter
  const hasFuel = plane.fuelKg > 0.05;
  if (hasFuel) {
    const burnKgS = (metrics.fuelBurnPerMin / 60) * (0.18 + 0.82 * plane.throttle);
    plane.fuelKg = Math.max(0, plane.fuelKg - burnKgS * dt);
  }
  plane.engineSputter = 1.0;
  if (plane.damage.engine > 0.15) {
    const wave = Math.sin(flight.time * 17.3) * Math.sin(flight.time * 5.7);
    if (wave > 0.55 - plane.damage.engine * 0.4) plane.engineSputter = 1 - plane.damage.engine * 0.65;
  }
  const effThrottle = hasFuel ? plane.throttle * plane.engineSputter : 0;
  plane.propAngle = (plane.propAngle + dt * (12 + effThrottle * 48)) % (Math.PI * 2);

  // Runway & altitude geometry
  const groundY = world.terrainHeight(plane.x, plane.z);
  const dep = world.departureRunway;
  const arr = world.arrivalRunway;
  const onDepStrip = plane.z >= dep.zStart && plane.z <= dep.zEnd && Math.abs(plane.x - dep.x) <= dep.width * 0.62;
  const onArrStrip = plane.z >= arr.zStart && plane.z <= arr.zEnd && Math.abs(plane.x - arr.x) <= arr.width * 0.62;
  const onAnyRunway = onDepStrip || onArrStrip;
  const wheelOffset = plane.gear ? 1.85 : 0.75;
  const agl = plane.y - groundY - wheelOffset;

  // Stall & recoverable spin state machine
  const stallMarginKt = plane.speedKt - metrics.stallSpeedKt;
  plane.stallWarn = !plane.onGround && stallMarginKt < PHYSICS.STALL_MARGIN_WARN_KT;
  const isStalling = !plane.onGround && stallMarginKt < 0;

  if (isStalling) {
    plane.stalled = true;
    plane.stallTimer += dt;
    const asym = Math.abs(plane.roll) > 0.36 || Math.abs(plane.damage.leftWing - plane.damage.rightWing) > 0.22;
    if (plane.stallTimer > PHYSICS.SPIN_TRIGGER_SEC && asym && !plane.spinning) {
      plane.spinning = true;
      plane.spinDir = plane.roll >= 0 ? 1 : -1;
      pushToast(flight, 'AERODYNAMIC SPIN!', 'Nose down [S] + opposite bank + throttle (or [X] drop)', 'alert', 3.4);
    }
  } else {
    plane.stalled = false;
    plane.stallTimer = Math.max(0, plane.stallTimer - dt * 1.8);
    if (plane.spinning && stallMarginKt > PHYSICS.SPIN_RECOVERY_SPEED_MARGIN) {
      plane.spinning = false;
      plane.recoveredSpin = true;
      pushToast(flight, 'SPIN RECOVERED', 'Airflow restored over wings', 'ok', 2.4);
    }
  }

  const vMaxMs = Math.max(28, metrics.maxSpeedKt * PHYSICS.KT_TO_MS);
  const aPeak = 4.0 + (metrics.effectivePower / metrics.totalMass) * 24;
  const auth = clamp((plane.speedKt - 18) / Math.max(25, metrics.stallSpeedKt), 0.14, 1.15);
  const turnScale = metrics.turnRateDegS / 42;

  if (plane.onGround) {
    const res = stepGroundRoll(flight, controls, dt, effThrottle, vMaxMs, aPeak, wind, dep, arr, onArrStrip, onAnyRunway, wheelOffset, audio);
    if (res) return res;
  } else {
    const res = stepAirborne(flight, controls, dt, effThrottle, vMaxMs, aPeak, auth, turnScale, wind, stallMarginKt, agl, dep, arr, wheelOffset, audio);
    if (res) return res;
  }

  plane.vsiFpm = plane.vy * PHYSICS.MS_TO_FPM;
  plane.headingDeg = (radToDeg(plane.yaw) + 360) % 360;

  if (plane.z > arr.zEnd + 240 && !plane.onGround) {
    return triggerCrash(flight, 'Overshot arrival landing strip', audio);
  }

  checkGates(flight, audio);
  updateDroppedCrates(flight, dt);
  updateParticles(flight, dt);

  if (!flight.decisionTriggered && plane.z >= sortie.decisionZ && !plane.onGround && metrics.loadedCount > 0) {
    flight.decisionTriggered = true;
    flight.decisionPreview = previewDecisionDrop(aircraft, equippedRefits, bays, plane.fuelKg, plane.damage, sortie.airDensity, plane.flaps);
    return { event: 'DECISION' };
  }
  return null;
}

function stepGroundRoll(flight, controls, dt, effThrottle, vMaxMs, aPeak, wind, dep, arr, onArrStrip, onAnyRunway, wheelOffset, audio) {
  const { plane, world, metrics } = flight;
  const targetPitch = clamp(0.03 + controls.pitch * 0.24, -0.02, 0.26);
  plane.pitch += (targetPitch - plane.pitch) * Math.min(1, dt * 6);
  plane.roll *= Math.max(0, 1 - dt * 8);
  plane.yaw = clamp(plane.yaw + controls.roll * dt * 0.42, -0.28, 0.28) * Math.max(0, 1 - dt * 2.4);

  const speedMs = plane.speedKt * PHYSICS.KT_TO_MS;
  // Ground thrust scales inversely with mass so heavy planes need noticeably longer takeoff runs!
  const thrust = (aPeak * 1.12) * effThrottle;
  const aeroDrag = (aPeak * 0.38) * Math.pow(speedMs / vMaxMs, 2);
  const rollFriction = 0.65 + (plane.airbrake ? PHYSICS.WHEEL_BRAKE_DECEL * metrics.brakePower : (effThrottle < 0.12 ? 2.6 : 0));

  const nextMs = Math.max(0, speedMs + (thrust - aeroDrag - rollFriction) * dt);
  plane.speedKt = nextMs * PHYSICS.MS_TO_KT;
  plane.vx = Math.sin(plane.yaw) * nextMs + wind.wx * 0.08;
  plane.vz = Math.cos(plane.yaw) * nextMs;
  plane.vy = 0;

  plane.x += plane.vx * dt;
  plane.z += plane.vz * dt;
  plane.y = world.terrainHeight(plane.x, plane.z) + wheelOffset;

  const liftoffKt = metrics.stallSpeedKt * 1.06;
  if (plane.speedKt >= liftoffKt && (controls.pitch > 0.1 || plane.speedKt > liftoffKt + 8)) {
    if (!plane.hasTakenOff || !onArrStrip) {
      plane.onGround = false;
      plane.hasTakenOff = true;
      plane.vy = 2.8 + Math.max(0, controls.pitch) * 2.4;
      plane.pitch = Math.max(0.11, plane.pitch);
      pushToast(flight, 'AIRBORNE', `Load ${metrics.cargoMass}kg · Stall ${Math.round(metrics.stallSpeedKt)}kt · Climb +${metrics.bestClimbFpm}fpm`, 'ok', 3.2);
    }
  }

  if (plane.hasTakenOff && onArrStrip && plane.speedKt < 18) {
    plane.landed = true;
    flight.summary = buildFlightSummary(flight, true);
    return { event: 'LANDED', summary: flight.summary };
  }
  if (plane.hasTakenOff && !onAnyRunway && plane.speedKt > 28) {
    return triggerCrash(flight, 'Ran off the lit runway into terrace stone wall', audio);
  }
  if (!plane.hasTakenOff && plane.z > dep.zEnd + 35) {
    return triggerCrash(flight, 'Failed to lift off before end of departure strip — reduce cargo or add flaps', audio);
  }
  return null;
}

function stepAirborne(flight, controls, dt, effThrottle, vMaxMs, aPeak, auth, turnScale, wind, stallMarginKt, agl, dep, arr, wheelOffset, audio) {
  const { plane, world, sortie, metrics, bays } = flight;

  if (plane.spinning) {
    plane.rollRate += (plane.spinDir * PHYSICS.SPIN_ROLL_RATE - controls.roll * 2.1 - plane.rollRate) * dt * 3.5;
    plane.pitchRate += (PHYSICS.SPIN_NOSE_DROP - plane.pitch + controls.pitch * 0.45) * dt * 2.8;
  } else {
    const eqRoll = clamp(metrics.trimPullRoll * 0.85, -0.45, 0.45);
    const eqPitch = clamp((metrics.trimAngleDeg * Math.PI) / 180, -0.16, 0.14);
    const rollStab = Math.abs(controls.roll) < 0.05 ? (eqRoll - plane.roll) * 1.35 : 0;
    const pitchStab = Math.abs(controls.pitch) < 0.05 ? (eqPitch - plane.pitch) * 1.25 : 0;
    const rollTarget = (controls.roll * 1.75 * turnScale * auth) + rollStab + metrics.trimPullRoll * 0.35;
    const pitchTarget = (controls.pitch * 1.15 * turnScale * auth) + pitchStab + metrics.trimPullPitch * 0.25;
    const stallPush = plane.stalled ? -0.52 * clamp(-stallMarginKt / 14, 0.25, 1.3) : 0;

    plane.rollRate += (rollTarget - plane.rollRate) * Math.min(1, dt * PHYSICS.ROLL_DAMP);
    plane.pitchRate += (pitchTarget + stallPush - plane.pitchRate) * Math.min(1, dt * PHYSICS.PITCH_DAMP);
  }

  plane.roll = clamp(plane.roll + plane.rollRate * dt, -PHYSICS.ROLL_MAX_RAD, PHYSICS.ROLL_MAX_RAD);
  plane.pitch = clamp(plane.pitch + plane.pitchRate * dt, PHYSICS.PITCH_MIN_RAD, PHYSICS.PITCH_MAX_RAD);

  plane.yaw = clamp(plane.yaw + Math.sin(plane.roll) * PHYSICS.YAW_TURN_FACTOR * turnScale * dt, -1.08, 1.08);
  if (Math.abs(plane.roll) < 0.04) plane.yaw *= Math.max(0, 1 - dt * 0.22);

  // Clean thrust-drag equilibrium: full throttle clean level cruise equals metrics.maxSpeedKt
  const extraDrag = (PHYSICS.FLAP_DRAG_PENALTY[plane.flaps] || 0)
    + (plane.gear ? PHYSICS.GEAR_DRAG : 0)
    + (plane.airbrake ? PHYSICS.AIRBRAKE_DRAG * metrics.brakePower : 0);
  const extraDragRatio = extraDrag / Math.max(0.015, metrics.effectiveDrag);

  const speedMs = Math.max(10, plane.speedKt * PHYSICS.KT_TO_MS);
  const thrustMs2 = aPeak * effThrottle;
  const dragMs2 = aPeak * Math.pow(speedMs / vMaxMs, 2) * (1 + extraDragRatio * 0.78);
  const gravPitchMs2 = -Math.sin(plane.pitch) * PHYSICS.GRAVITY_MS2 * 0.72;

  const nextMs = clamp(speedMs + (thrustMs2 - dragMs2 + gravPitchMs2) * dt, 10, vMaxMs * 1.32);
  plane.speedKt = nextMs * PHYSICS.MS_TO_KT;

  // Lift & climb ceiling tightly coupled to load metrics
  const groundEff = agl < PHYSICS.GROUND_EFFECT_M ? (1 - agl / PHYSICS.GROUND_EFFECT_M) * PHYSICS.GROUND_EFFECT_LIFT : 0;
  const flapLift = PHYSICS.FLAP_LIFT_BONUS[plane.flaps] || 0;
  const brakeSpoil = plane.airbrake ? PHYSICS.AIRBRAKE_LIFT_SPOIL : 0;
  const liftRatio = Math.pow(plane.speedKt / Math.max(24, metrics.stallSpeedKt), 1.65)
    * (1 + flapLift + groundEff - brakeSpoil)
    * Math.cos(plane.roll * 0.85);

  const maxClimbMs = metrics.bestClimbFpm * PHYSICS.FPM_TO_MS;
  let targetVy = Math.sin(plane.pitch) * nextMs * 0.82;
  if (targetVy > maxClimbMs) targetVy = maxClimbMs + (targetVy - maxClimbMs) * 0.25;
  if (liftRatio < 1.0) targetVy -= (1 - liftRatio) * 14.5 * (plane.stalled ? 1.55 : 1.0);
  if (plane.spinning) targetVy = Math.min(targetVy, -11.5);

  plane.vy += (targetVy + wind.wy * 0.26 - plane.vy) * Math.min(1, dt * 3.8);
  plane.vx = Math.sin(plane.yaw) * Math.cos(plane.pitch) * nextMs + wind.wx * 0.34;
  plane.vz = Math.max(8, Math.cos(plane.yaw) * Math.cos(plane.pitch) * nextMs - wind.wz * 0.22);

  plane.x += plane.vx * dt;
  plane.y += plane.vy * dt;
  plane.z += plane.vz * dt;

  // Spring-damped wing flex & fragile cargo G-load shock
  const pullG = 1 + (plane.pitchRate * 1.45) + (1 / Math.max(0.45, Math.cos(plane.roll)) - 1) * 0.65;
  plane.gLoad += (clamp(pullG, 0.2, 3.6) - plane.gLoad) * Math.min(1, dt * 6);
  const flexForce = (metrics.wingFlex + (plane.gLoad - 1) * 0.24 - plane.wingFlex) * PHYSICS.WING_FLEX_SPRING - plane.wingFlexVel * PHYSICS.WING_FLEX_DAMP;
  plane.wingFlexVel += flexForce * dt;
  plane.wingFlex = clamp(plane.wingFlex + plane.wingFlexVel * dt, -0.2, 1.45);

  if (plane.gLoad > 2.55) {
    const broken = applyCargoShock(bays, (plane.gLoad - 2.2) * dt * 1.8, metrics.fragDamp);
    if (broken.length > 0) pushToast(flight, 'FRAGILE CRATE CRACKED', `${broken[0].crate.name} stressed by high-G turn`, 'alert', 2.8);
  }

  // Valley ridge soft boundary
  const riverCx = sortie.riverXAt(plane.z);
  const maxLat = world.valleyHalfW * 1.25;
  if (Math.abs(plane.x - riverCx) > maxLat) {
    plane.x = riverCx + Math.sign(plane.x - riverCx) * maxLat;
    plane.yaw *= 0.4;
    pushToast(flight, 'VALLEY RIDGE WALL', 'Turn back toward the lantern line!', 'warn', 1.8);
  }

  // Ground contact & touchdown grading capture
  const newGroundY = world.terrainHeight(plane.x, plane.z);
  if (plane.y - wheelOffset <= newGroundY) {
    const sinkFpm = Math.max(0, -plane.vy * PHYSICS.MS_TO_FPM);
    const bankDeg = Math.abs(radToDeg(plane.roll));
    const onArrNow = plane.z >= arr.zStart - 15 && plane.z <= arr.zEnd + 15 && Math.abs(plane.x - arr.x) <= arr.width * 0.68;
    const onDepNow = plane.z >= dep.zStart && plane.z <= dep.zEnd && Math.abs(plane.x - dep.x) <= dep.width * 0.68;

    if (onArrNow || (onDepNow && !plane.hasTakenOff)) {
      if (sinkFpm > PHYSICS.CRASH_TOUCHDOWN_FPM * metrics.gearStrength || bankDeg > 34 || plane.spinning) {
        return triggerCrash(flight, `Hard impact on runway (${Math.round(sinkFpm)} fpm sink)`, audio);
      }
      plane.y = newGroundY + wheelOffset;
      plane.onGround = true;
      plane.vy = 0;
      plane.roll = 0;
      plane.pitch = 0.02;

      if (onArrNow && !flight.touchdown) {
        flight.touchdown = {
          sinkFpm, bankDeg,
          centerlineErrM: Math.abs(plane.x - arr.x),
          targetErrM: Math.abs(plane.z - arr.targetZ),
          gearDown: plane.gear, flaps: plane.flaps, lampsOn: plane.lamps,
        };
        if (!plane.gear) {
          plane.damage.hull = clamp(plane.damage.hull + 0.34, 0, 1);
          applyCargoShock(bays, 0.95, metrics.fragDamp);
          flight.damageFlash = 0.85;
          flight.shake = 0.7;
          pushToast(flight, 'GEAR-UP BELLY LANDING!', 'Hull scraped & cargo jarred — braking hard', 'alert', 3.5);
        } else if (sinkFpm > PHYSICS.HARD_TOUCHDOWN_FPM * metrics.gearStrength) {
          plane.damage.hull = clamp(plane.damage.hull + 0.16, 0, 1);
          applyCargoShock(bays, 0.72, metrics.fragDamp);
          flight.shake = 0.45;
          pushToast(flight, 'HARD TOUCHDOWN', `${Math.round(sinkFpm)} fpm sink — hold [Space] to brake`, 'warn', 3.0);
        } else {
          pushToast(flight, 'TOUCHDOWN!', `${Math.round(sinkFpm)} fpm · Hold [Space] to brake on strip`, 'ok', 3.0);
        }
        if (audio) audio.playTouchdown(!plane.gear || sinkFpm > 400);
      }
    } else if (sinkFpm < 260 && agl > -1.5 && plane.damage.hull < 0.65) {
      plane.y = newGroundY + wheelOffset + 2.5;
      plane.vy = Math.max(4.5, -plane.vy * 0.45);
      const sideDmg = plane.roll >= 0 ? 'rightWing' : 'leftWing';
      plane.damage[sideDmg] = clamp(plane.damage[sideDmg] + 0.24, 0, 1);
      plane.damage.hull = clamp(plane.damage.hull + 0.18, 0, 1);
      flight.damageFlash = 0.75;
      flight.shake = 0.65;
      pushToast(flight, 'TERRACE STRIKE!', `${sideDmg === 'leftWing' ? 'Left' : 'Right'} wing fabric torn — lift asymmetric`, 'alert', 3.2);
      if (audio) audio.playHit();
    } else {
      return triggerCrash(flight, 'Struck terraced valley terrain', audio);
    }
  }
  return null;
}

function checkGates(flight, audio) {
  const { plane, sortie, metrics } = flight;
  for (let i = 0; i < sortie.gates.length; i++) {
    const g = sortie.gates[i];
    if (g.passed || g.missed) {
      if (g.flash > 0) g.flash = Math.max(0, g.flash - 0.03);
      continue;
    }
    if (plane.z < g.z) continue;

    const dx = plane.x - g.x;
    const dy = plane.y - g.y;
    const ratio = Math.hypot(dx, dy) / g.radius;

    if (ratio <= GATE_SCORING.CLIP_RATIO) {
      g.passed = true;
      g.flash = 1.0;
      flight.gatesPassed += 1;
      flight.streak += 1;
      if (flight.streak > flight.bestStreak) flight.bestStreak = flight.streak;

      const bonusMult = (g.isBonus && flight.pressBonusActive) ? GATE_SCORING.PRESS_ON_BONUS_MULT : 1.0;
      if (g.isBonus) flight.bonusGatesPassed += 1;

      const margin = plane.speedKt - metrics.stallSpeedKt;
      if (g.isBonus && margin <= 6 && margin >= -1) flight.thinMarginGate = true;

      let basePts = GATE_SCORING.CLEAN_PTS;
      if (ratio <= GATE_SCORING.BULLSEYE_RATIO) {
        g.result = 'BULLSEYE';
        basePts = GATE_SCORING.BULLSEYE_PTS;
        flight.bullseyes += 1;
      } else if (ratio <= GATE_SCORING.CLEAN_RATIO) {
        g.result = 'CLEAN';
      } else {
        g.result = 'CLIP';
        basePts = GATE_SCORING.CLIP_PTS;
        const part = dx < 0 ? 'leftWing' : 'rightWing';
        plane.damage[part] = clamp(plane.damage[part] + 0.22, 0, 1);
        if (Math.abs(dy) > g.radius * 0.65) plane.damage.engine = clamp(plane.damage.engine + 0.16, 0, 1);
        plane.damage.hull = clamp(plane.damage.hull + 0.12, 0, 1);
        flight.damageFlash = 0.65;
        flight.shake = 0.55;
        pushToast(flight, 'GATE RIM CLIPPED!', `${part === 'leftWing' ? 'Left' : 'Right'} wing torn · Lift asymmetric`, 'alert', 3.0);
        if (audio) audio.playHit();
      }

      const pts = Math.round(basePts * (1 + Math.min(flight.streak - 1, 10) * 0.12) * bonusMult);
      flight.score += pts;
      flight.gateFlash = 0.9;
      spawnLanternBurst(flight, g.x, g.y, g.z, g.isBonus ? 18 : 12);

      if (g.result !== 'CLIP') {
        const tag = g.isBonus && flight.pressBonusActive ? ' (×1.6 BONUS)' : '';
        pushToast(flight, `${g.result} GATE #${i + 1}${tag}`, `+${pts} pts · Streak ×${flight.streak}`, g.result === 'BULLSEYE' ? 'ok' : 'info', 2.1);
        if (audio) audio.playGateChime(flight.streak, g.result === 'BULLSEYE');
      }
    } else {
      g.missed = true;
      g.result = 'MISS';
      flight.gatesMissed += 1;
      if (g.isBonus) flight.bonusGatesMissed += 1;
      flight.streak = 0;
      pushToast(flight, `MISSED GATE #${i + 1}`, 'Streak reset — stay on the lantern line', 'warn', 2.0);
    }
  }
}

function spawnLanternBurst(flight, x, y, z, count) {
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2;
    const spd = 8 + (i % 4) * 4;
    flight.particles.push({ kind: 'spark', x, y, z, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd + 2, vz: 4, age: 0, maxAge: 1.1, size: 3.2 });
  }
}

function updateDroppedCrates(flight, dt) {
  for (let i = flight.droppedCrates.length - 1; i >= 0; i--) {
    const c = flight.droppedCrates[i];
    c.age += dt;
    c.vy -= PHYSICS.GRAVITY_MS2 * 1.15 * dt;
    c.vz *= Math.max(0, 1 - dt * 0.45);
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.z += c.vz * dt;
    c.rot += c.rotVel * dt;
    if (c.y <= flight.world.terrainHeight(c.x, c.z) || c.age > 9) flight.droppedCrates.splice(i, 1);
  }
}

function updateParticles(flight, dt) {
  const { plane, particles } = flight;
  const emit = !plane.crashed && Math.floor(flight.time * 36) !== Math.floor((flight.time - dt) * 36);
  if (emit) {
    const addSmoke = (ox, oy, sz) => particles.push({
      kind: 'smoke', x: plane.x + ox, y: plane.y + oy, z: plane.z - 1.8,
      vx: flight.windNow.wx * 0.16, vy: 1.0, vz: -3.5, age: 0, maxAge: 1.25, size: sz,
    });
    if (plane.damage.engine > 0.12) addSmoke(0, -0.2, 4 + plane.damage.engine * 8);
    if (plane.damage.leftWing > 0.16) addSmoke(-Math.cos(plane.roll) * 4.5, -Math.sin(plane.roll) * 4.5, 3 + plane.damage.leftWing * 6);
    if (plane.damage.rightWing > 0.16) addSmoke(Math.cos(plane.roll) * 4.5, Math.sin(plane.roll) * 4.5, 3 + plane.damage.rightWing * 6);
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    if (p.age >= p.maxAge) particles.splice(i, 1);
  }
}

function triggerCrash(flight, reason, audio) {
  flight.plane.crashed = true;
  flight.plane.crashReason = reason;
  flight.damageFlash = 1.0;
  flight.shake = 1.0;
  flight.summary = buildFlightSummary(flight, false);
  if (audio) audio.playCrash();
  return { event: 'CRASHED', summary: flight.summary };
}

export function buildFlightSummary(flight, landed) {
  const { plane, sortie, metrics, bays } = flight;
  const td = flight.touchdown || { sinkFpm: 240, bankDeg: 4, centerlineErrM: 6, targetErrM: 40, gearDown: plane.gear, flaps: plane.flaps, lampsOn: plane.lamps };

  const W = LANDING_GRADES.WEIGHTS;
  const sinkScore = clamp(1 - Math.max(0, td.sinkFpm - LANDING_GRADES.SINK_IDEAL_FPM) / (LANDING_GRADES.SINK_MAX_FPM - LANDING_GRADES.SINK_IDEAL_FPM), 0, 1) * W.sink;
  const alignScore = clamp(1 - Math.max(0, td.bankDeg - LANDING_GRADES.BANK_IDEAL_DEG) / (LANDING_GRADES.BANK_MAX_DEG - LANDING_GRADES.BANK_IDEAL_DEG), 0, 1) * W.alignment;
  const gearScore = td.gearDown ? (td.flaps >= 1 ? W.gear : W.gear * 0.8) : 0;
  const centerScore = clamp(1 - Math.max(0, td.centerlineErrM + td.targetErrM * 0.08 - LANDING_GRADES.CENTER_IDEAL_M) / (LANDING_GRADES.CENTER_MAX_M - LANDING_GRADES.CENTER_IDEAL_M), 0, 1) * W.centerline;
  const intactRatio = flight.startLoadedCount > 0 ? (metrics.loadedCount - metrics.brokenCount * 0.75) / flight.startLoadedCount : 1;
  const cargoScore = clamp(intactRatio, 0, 1) * W.cargo;

  const gradePts = landed ? Math.round(sinkScore + alignScore + gearScore + centerScore + cargoScore) : 0;
  const band = LANDING_GRADES.BANDS.find((b) => gradePts >= b.min) || LANDING_GRADES.BANDS[LANDING_GRADES.BANDS.length - 1];

  let fragileDelivered = 0;
  let fragileBroken = 0;
  for (let i = 0; i < bays.length; i++) {
    const c = bays[i].crate;
    if (c && c.fragility >= 0.5) {
      if (c.broken) fragileBroken++;
      else fragileDelivered++;
    }
  }

  const maxPartDamage = Math.max(plane.damage.leftWing, plane.damage.rightWing, plane.damage.engine, plane.damage.hull);
  const dmgSum = plane.damage.leftWing + plane.damage.rightWing + plane.damage.engine + plane.damage.hull;
  const contractBasePay = landed ? Math.round(sortie.payBase * band.payMult) : 0;
  const cargoDeliveredPay = landed ? metrics.intactPay : 0;
  const gateBonusPay = landed ? Math.round(flight.score * 0.09) : 0;
  const pressBonusPay = (landed && flight.pressBonusActive) ? Math.round(cargoDeliveredPay * 0.25 + flight.bonusGatesPassed * 28) : 0;
  const repairCost = Math.round(dmgSum * 115);
  const netPay = landed ? Math.max(40, contractBasePay + cargoDeliveredPay + gateBonusPay + pressBonusPay - repairCost) : 0;

  return {
    landed, crashReason: plane.crashReason,
    routeIdx: sortie.routeIdx, seasonIdx: sortie.seasonIdx, contractIdx: sortie.contractIdx,
    sortieCode: sortie.code, distanceM: Math.max(0, Math.round(plane.z)), durationSec: Math.round(flight.time),
    score: flight.score, gatesPassed: flight.gatesPassed, gatesTotal: sortie.gates.length,
    bullseyes: flight.bullseyes, bestStreak: flight.bestStreak,
    bonusGatesPassed: flight.bonusGatesPassed, bonusGatesMissed: flight.bonusGatesMissed,
    thinMarginGate: flight.thinMarginGate, decisionChoice: flight.decisionChoice,
    cratesDropped: flight.cratesDropped, droppedPayLost: flight.droppedPayLost, emergencyDropUsed: flight.emergencyDropUsed,
    startCargoMass: flight.startCargoMass, startImbalance: flight.startImbalance,
    endCargoMass: metrics.cargoMass, endLoadRatio: metrics.loadRatio, endImbalance: metrics.lateralImbalance,
    endLoadedCount: metrics.loadedCount, capacityCount: metrics.capacityCount,
    fragileDelivered, fragileBroken, endFuelRatio: plane.fuelKg / Math.max(1, metrics.fuelCap),
    maxPartDamage, recoveredSpin: plane.recoveredSpin,
    touchdownSinkFpm: Math.round(td.sinkFpm), touchdownBankDeg: Number(td.bankDeg.toFixed(1)),
    centerlineErrM: Number(td.centerlineErrM.toFixed(1)), targetErrM: Math.round(td.targetErrM),
    gearOnTouchdown: td.gearDown, flapsOnTouchdown: td.flaps, lampsOnTouchdown: td.lampsOn,
    gradePts, grade: band.grade, gradeLabel: band.label,
    gradeBreakdown: {
      sink: Math.round(sinkScore), alignment: Math.round(alignScore),
      gear: Math.round(gearScore), centerline: Math.round(centerScore), cargo: Math.round(cargoScore),
    },
    contractBasePay, cargoDeliveredPay, gateBonusPay, pressBonusPay, repairCost, netPay,
    salvagePay: !landed ? Math.round(flight.score * 0.04) : 0,
  };
}
