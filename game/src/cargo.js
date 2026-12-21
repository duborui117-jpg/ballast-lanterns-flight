// Ballast & Lanterns — Cargo loading, bay geometry, live flight-model coupling, and mid-flight jettison.
// Central rule: THE PLANE YOU LOAD IS THE PLANE YOU FLY.

import { getCargoById, getRefitById } from './catalog.js';
import { PHYSICS, clamp } from './config.js';

export function createBayState(aircraft) {
  return aircraft.bays.map((b, idx) => ({
    index: idx,
    id: b.id,
    label: b.label,
    side: b.side,
    armX: b.armX,
    armZ: b.armZ,
    maxKg: b.maxKg,
    vx: b.vx,
    vy: b.vy,
    crate: null, // { uid, kindId, name, short, massKg, pay, fragility, color, bandColor, icon, damaged, broken }
  }));
}

export function cloneBays(bays) {
  return bays.map((b) => ({
    ...b,
    crate: b.crate ? { ...b.crate } : null,
  }));
}

export function computeRefitAggregate(equippedMapOrList) {
  const agg = {
    massDelta: 0,
    wingAreaPct: 0,
    powerPct: 0,
    dragPct: 0,
    stallDelta: 0,
    turnPct: 0,
    fuelCapDelta: 0,
    burnPct: 0,
    trimAuthority: 0,
    hullDelta: 0,
    lampRange: 0,
    brakePower: 0,
    gearStrength: 0,
    fragDamp: 0,
    maxLoadPct: 0,
  };
  if (!equippedMapOrList) return agg;
  const ids = Array.isArray(equippedMapOrList)
    ? equippedMapOrList
    : Object.values(equippedMapOrList);
  for (let i = 0; i < ids.length; i++) {
    const refit = getRefitById(ids[i]);
    if (!refit || !refit.mods) continue;
    const m = refit.mods;
    for (const k of Object.keys(m)) {
      if (k in agg) agg[k] += m[k];
    }
  }
  return agg;
}

export function canLoadCrate(bays, bayIdx, crate, maxLoadCap) {
  const bay = bays[bayIdx];
  if (!bay || bay.crate || !crate) return false;
  if (crate.massKg > bay.maxKg) return false;
  let currentCargo = 0;
  for (let i = 0; i < bays.length; i++) {
    if (bays[i].crate) currentCargo += bays[i].crate.massKg;
  }
  // Allow slight overload up to 118% of rated maxLoad (creates dramatic high-stall challenge)
  return currentCargo + crate.massKg <= maxLoadCap * 1.18;
}

export function loadCrateIntoBay(bays, bayIdx, crate) {
  const bay = bays[bayIdx];
  if (!bay || bay.crate || !crate) return false;
  bay.crate = {
    uid: crate.uid,
    kindId: crate.kindId,
    name: crate.name,
    short: crate.short,
    massKg: crate.massKg,
    pay: crate.pay,
    fragility: crate.fragility,
    color: crate.color,
    bandColor: crate.bandColor,
    icon: crate.icon,
    damaged: false,
    broken: false,
  };
  return true;
}

export function unloadBay(bays, bayIdx) {
  const bay = bays[bayIdx];
  if (!bay || !bay.crate) return null;
  const removed = bay.crate;
  bay.crate = null;
  return removed;
}

export function findBestBayForCrate(bays, crate, maxLoadCap) {
  // Prefer the open bay that minimizes resulting lateral imbalance while respecting bay capacity
  let currentLat = 0;
  let currentCargo = 0;
  for (let i = 0; i < bays.length; i++) {
    if (bays[i].crate) {
      currentLat += bays[i].crate.massKg * bays[i].armX;
      currentCargo += bays[i].crate.massKg;
    }
  }
  if (currentCargo + crate.massKg > maxLoadCap * 1.18) return -1;
  let bestIdx = -1;
  let bestScore = Infinity;
  for (let i = 0; i < bays.length; i++) {
    const b = bays[i];
    if (b.crate || crate.massKg > b.maxKg) continue;
    const newLat = Math.abs(currentLat + crate.massKg * b.armX);
    // Slight preference for center bays for very heavy crates
    const centerBias = b.side === 'C' && crate.massKg >= 90 ? -15 : 0;
    const score = newLat + Math.abs(b.armX) * 4 + centerBias;
    if (score < bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function autoLoadManifest(bays, manifest, maxLoadCap, mode = 'balanced') {
  // Clear bays first
  for (let i = 0; i < bays.length; i++) bays[i].crate = null;
  const sorted = manifest.slice();
  if (mode === 'heavy') {
    sorted.sort((a, b) => (b.pay - a.pay) || (b.massKg - a.massKg));
  } else if (mode === 'light') {
    sorted.sort((a, b) => (b.pay / b.massKg) - (a.pay / a.massKg));
  } else {
    // Balanced: good pay/kg up to ~78% maxLoad
    sorted.sort((a, b) => (b.pay / Math.sqrt(b.massKg)) - (a.pay / Math.sqrt(a.massKg)));
  }

  const targetCap = mode === 'light' ? maxLoadCap * 0.52
    : mode === 'heavy' ? maxLoadCap * 1.06
    : maxLoadCap * 0.78;

  let loadedMass = 0;
  const usedUids = new Set();
  for (let i = 0; i < sorted.length; i++) {
    const c = sorted[i];
    if (loadedMass + c.massKg > targetCap && usedUids.size >= 2) continue;
    const bayIdx = findBestBayForCrate(bays, c, maxLoadCap);
    if (bayIdx !== -1) {
      loadCrateIntoBay(bays, bayIdx, c);
      loadedMass += c.massKg;
      usedUids.add(c.uid);
    }
  }
  return usedUids;
}

export function computeLoadMetrics(
  aircraft,
  equippedRefits,
  bays,
  fuelKg,
  damage = null,
  airDensity = 1.0,
  flaps = 0,
) {
  const ref = computeRefitAggregate(equippedRefits);
  const dmg = damage || { leftWing: 0, rightWing: 0, engine: 0, hull: 0 };

  const emptyMass = Math.max(320, aircraft.emptyMass + ref.massDelta);
  const maxLoad = Math.round(aircraft.maxLoad * (1 + ref.maxLoadPct));
  const fuelCap = Math.max(60, aircraft.fuelCap + ref.fuelCapDelta);
  const actualFuel = clamp(fuelKg ?? fuelCap, 0, fuelCap);
  const hullMax = Math.max(50, aircraft.hullMax + ref.hullDelta);

  let cargoMass = 0;
  let leftMass = 0;
  let centerMass = 0;
  let rightMass = 0;
  let lateralMoment = 0; // kg·m (+ = right heavy, - = left heavy)
  let pitchMoment = 0;   // kg·m (+ = nose heavy, - = tail heavy)
  let manifestPay = 0;
  let intactPay = 0;
  let loadedCount = 0;
  let fragileCount = 0;
  let brokenCount = 0;
  let heaviestBayIdx = -1;
  let heaviestScore = -1;

  for (let i = 0; i < bays.length; i++) {
    const b = bays[i];
    if (!b.crate) continue;
    const c = b.crate;
    loadedCount++;
    cargoMass += c.massKg;
    if (b.side === 'L') leftMass += c.massKg;
    else if (b.side === 'R') rightMass += c.massKg;
    else centerMass += c.massKg;
    lateralMoment += c.massKg * b.armX;
    pitchMoment += c.massKg * b.armZ;
    manifestPay += c.pay;
    if (c.broken) {
      brokenCount++;
      intactPay += Math.round(c.pay * 0.25);
    } else if (c.damaged) {
      intactPay += Math.round(c.pay * 0.62);
    } else {
      intactPay += c.pay;
    }
    if (c.fragility >= 0.5) fragileCount++;
  }

  // Pick which crate drops next: heaviest crate, biased toward relieving lateral imbalance
  for (let i = 0; i < bays.length; i++) {
    const b = bays[i];
    if (!b.crate) continue;
    const relievesImbalance = Math.sign(lateralMoment) === Math.sign(b.armX) && Math.abs(lateralMoment) > 35;
    const score = b.crate.massKg + (relievesImbalance ? 28 : 0);
    if (score > heaviestScore) {
      heaviestScore = score;
      heaviestBayIdx = i;
    }
  }

  const totalMass = emptyMass + cargoMass + actualFuel;
  const referenceMass = emptyMass + fuelCap * 0.7;
  const maxTakeoffMass = emptyMass + maxLoad + fuelCap;
  const loadRatio = cargoMass / Math.max(1, maxLoad);

  const effectiveWingArea = aircraft.wingArea * (1 + ref.wingAreaPct);
  const wingDamageAvg = (dmg.leftWing + dmg.rightWing) * 0.5;
  const effectivePower = aircraft.power * (1 + ref.powerPct) * (1 - dmg.engine * PHYSICS.ENGINE_DAMAGE_THRUST_LOSS);
  const cargoDragAdd = (cargoMass / 1000) * 0.011; // external underwing crates add parasite drag
  const effectiveDrag = Math.max(0.014, (aircraft.dragCd0 + cargoDragAdd) * (1 + ref.dragPct) * (1 + wingDamageAvg * 0.35));

  const wingLoading = totalMass / effectiveWingArea; // kg / m^2

  // Stall speed rises with sqrt(totalMass / (wingArea * airDensity)) + wing damage, falls with flaps
  const massFactor = Math.sqrt(totalMass / Math.max(200, referenceMass));
  const areaFactor = Math.sqrt(aircraft.wingArea / effectiveWingArea);
  const densityFactor = Math.sqrt(1 / Math.max(0.75, airDensity));
  const damageStallAdd = wingDamageAvg * PHYSICS.WING_DAMAGE_STALL_ADD_KT + Math.abs(dmg.leftWing - dmg.rightWing) * 4.5;
  const cleanStallKt = (aircraft.baseStallKt * massFactor * areaFactor * densityFactor) + ref.stallDelta + damageStallAdd;
  const flapRed = PHYSICS.FLAP_STALL_REDUCTION_KT[clamp(flaps, 0, 2)] || 0;
  const stallSpeedKt = Math.max(26, cleanStallKt - flapRed);

  // Max cruise speed
  const maxSpeedKt = aircraft.maxSpeedKt
    * Math.pow(effectivePower / aircraft.power, 0.31)
    * Math.pow(aircraft.dragCd0 / effectiveDrag, 0.24)
    * (1 - loadRatio * 0.08);

  // Best climb rate (fpm): strongly sensitive to weight & excess power!
  // Dropping 100kg visibly boosts climb by +160 to +280 fpm.
  const powerToWeight = (effectivePower / totalMass) / (aircraft.power / referenceMass);
  const dragPenalty = (effectiveDrag / aircraft.dragCd0 - 1) * 260;
  const densityClimb = 0.65 + 0.35 * airDensity;
  const bestClimbFpm = Math.round(
    clamp((aircraft.climbBase * (powerToWeight * 1.28 - 0.28) * densityClimb) - dragPenalty - loadRatio * 145, 65, 1650),
  );

  // Turn rate & handling authority
  const turnRateDegS = aircraft.turnRate
    * (1 + ref.turnPct)
    * (referenceMass / totalMass)
    * (1 - wingDamageAvg * 0.22);

  // Fuel burn (kg/min at full cruise): increases with total mass and power
  const fuelBurnPerMin = aircraft.burnRate
    * (1 + ref.burnPct)
    * (0.86 + 0.28 * (totalMass / referenceMass));

  // Trim pull from cargo balance + wing damage asymmetry (relieved by TRIM refits)
  const trimRelief = clamp(1 - ref.trimAuthority, 0.12, 1.0);
  const damageRollPull = (dmg.rightWing - dmg.leftWing) * PHYSICS.WING_DAMAGE_ROLL_TORQUE;
  const trimPullRoll = (lateralMoment * PHYSICS.LATERAL_TRIM_SCALE * trimRelief) + damageRollPull;
  const trimPullPitch = -(pitchMoment * PHYSICS.PITCH_TRIM_SCALE * trimRelief) - loadRatio * 0.045;

  // Visual airframe coupling: wing flex, gear sag, and trim pitch angle
  const wingFlex = clamp(0.08 + loadRatio * 0.78 + (cargoMass / 900) * 0.2, 0.05, 1.15);
  const gearSag = clamp(loadRatio * 0.92 + (actualFuel / fuelCap) * 0.14, 0.06, 1.15);
  const trimAngleDeg = clamp((pitchMoment * -0.022) - loadRatio * 2.8, -8.5, 6.5);

  let safetyBand = 'LIGHT';
  if (loadRatio > 1.0) safetyBand = 'OVERLOAD';
  else if (loadRatio >= 0.74) safetyBand = 'HEAVY';
  else if (loadRatio >= 0.36) safetyBand = 'BALANCED';

  return {
    emptyMass,
    cargoMass,
    fuelMass: actualFuel,
    totalMass,
    maxLoad,
    maxTakeoffMass,
    loadRatio,
    leftMass,
    centerMass,
    rightMass,
    lateralImbalance: lateralMoment,
    pitchMoment,
    wingLoading,
    effectiveWingArea,
    effectivePower,
    effectiveDrag,
    cleanStallKt,
    stallSpeedKt,
    maxSpeedKt,
    bestClimbFpm,
    turnRateDegS,
    fuelBurnPerMin,
    fuelCap,
    hullMax,
    trimPullRoll,
    trimPullPitch,
    wingFlex,
    gearSag,
    trimAngleDeg,
    manifestPay,
    intactPay,
    loadedCount,
    capacityCount: bays.length,
    fragileCount,
    brokenCount,
    heaviestBayIdx,
    safetyBand,
    lampRange: 1 + ref.lampRange,
    brakePower: 1 + ref.brakePower,
    gearStrength: 1 + ref.gearStrength,
    fragDamp: clamp(ref.fragDamp, 0, 0.85),
    trimAuthority: ref.trimAuthority,
  };
}

export function spawnDroppedCrate(bay, crate, plane) {
  const worldOffsetX = Math.cos(plane.roll) * bay.armX * 1.4;
  const worldOffsetY = -1.3 - Math.sin(plane.roll) * bay.armX * 0.6;
  return {
    x: plane.x + worldOffsetX,
    y: plane.y + worldOffsetY,
    z: plane.z - 0.5,
    vx: plane.vx * 0.92 + bay.armX * 0.65,
    vy: plane.vy - 2.6,
    vz: plane.vz * 0.88,
    rot: 0,
    rotVel: (bay.side === 'L' ? -2.8 : bay.side === 'R' ? 2.8 : 1.7),
    massKg: crate.massKg,
    color: crate.color,
    bandColor: crate.bandColor,
    short: crate.short,
    age: 0,
    splashed: false,
  };
}

export function dropHeaviestCrate(aircraft, equippedRefits, bays, plane, airDensity = 1.0) {
  const before = computeLoadMetrics(aircraft, equippedRefits, bays, plane.fuelKg, plane.damage, airDensity, plane.flaps);
  if (before.heaviestBayIdx === -1) return null;

  const bay = bays[before.heaviestBayIdx];
  const crate = bay.crate;
  bay.crate = null;

  const after = computeLoadMetrics(aircraft, equippedRefits, bays, plane.fuelKg, plane.damage, airDensity, plane.flaps);
  const falling = spawnDroppedCrate(bay, crate, plane);

  return {
    bayId: bay.id,
    bayLabel: bay.label,
    crate,
    falling,
    massDropped: crate.massKg,
    payLost: crate.pay,
    stallBefore: before.stallSpeedKt,
    stallAfter: after.stallSpeedKt,
    stallDelta: after.stallSpeedKt - before.stallSpeedKt,
    climbBefore: before.bestClimbFpm,
    climbAfter: after.bestClimbFpm,
    climbDelta: after.bestClimbFpm - before.bestClimbFpm,
    metricsAfter: after,
  };
}

export function previewDecisionDrop(aircraft, equippedRefits, bays, fuelKg, damage, airDensity = 1.0, flaps = 0) {
  const before = computeLoadMetrics(aircraft, equippedRefits, bays, fuelKg, damage, airDensity, flaps);
  const simBays = cloneBays(bays);
  const dropped = [];
  const dropTarget = Math.min(2, before.loadedCount);
  for (let n = 0; n < dropTarget; n++) {
    const m = computeLoadMetrics(aircraft, equippedRefits, simBays, fuelKg, damage, airDensity, flaps);
    if (m.heaviestBayIdx === -1) break;
    const bay = simBays[m.heaviestBayIdx];
    dropped.push({ bayId: bay.id, bayLabel: bay.label, crate: { ...bay.crate } });
    bay.crate = null;
  }
  const after = computeLoadMetrics(aircraft, equippedRefits, simBays, fuelKg, damage, airDensity, flaps);
  const massDropped = dropped.reduce((s, d) => s + d.crate.massKg, 0);
  const payLost = dropped.reduce((s, d) => s + d.crate.pay, 0);
  return {
    before,
    after,
    dropped,
    massDropped,
    payLost,
    stallDelta: after.stallSpeedKt - before.stallSpeedKt,
    climbDelta: after.bestClimbFpm - before.bestClimbFpm,
  };
}

export function executeDecisionDrop(aircraft, equippedRefits, bays, plane, airDensity = 1.0) {
  const results = [];
  for (let n = 0; n < 2; n++) {
    const res = dropHeaviestCrate(aircraft, equippedRefits, bays, plane, airDensity);
    if (!res) break;
    results.push(res);
  }
  return results;
}

export function applyCargoShock(bays, shockIntensity, fragDamp = 0) {
  const effectiveShock = shockIntensity * (1 - fragDamp);
  const affected = [];
  for (let i = 0; i < bays.length; i++) {
    const c = bays[i].crate;
    if (!c || c.broken) continue;
    const risk = c.fragility * effectiveShock;
    if (risk >= 0.85) {
      c.broken = true;
      c.damaged = true;
      affected.push({ crate: c, state: 'broken' });
    } else if (risk >= 0.45 && !c.damaged) {
      c.damaged = true;
      affected.push({ crate: c, state: 'damaged' });
    }
  }
  return affected;
}

export function getCrateKindSummary(kindId) {
  return getCargoById(kindId);
}
