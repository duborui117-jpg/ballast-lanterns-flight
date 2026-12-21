// Ballast & Lanterns — Deterministic screenshot states (?shot=play|decision|load|land&seed=1).
// Each shot boots directly into a rich, fully populated, reproducible visual state with zero interaction needed.

import { getAircraftById } from './catalog.js';
import { autoLoadManifest, computeLoadMetrics, createBayState, previewDecisionDrop } from './cargo.js';
import { STATES } from './config.js';
import { createFlightState, pushToast } from './flight.js';
import { buildSortie, createDefaultProfile, getEquippedForAircraft } from './missions.js';
import { createWorld } from './world.js';

export function parseShotParams() {
  try {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    const seed = Number(params.get('seed')) || 1;
    if (shot && ['play', 'decision', 'load', 'land', 'atlas', 'hangar'].includes(shot)) {
      return { shot, seed };
    }
  } catch {
    // Non-browser fallback
  }
  return null;
}

export function applyDeterministicShot(app, shotSpec) {
  const { shot, seed } = shotSpec;

  // Use a clean deterministic veteran courier profile so counters look authentic and consistent
  const profile = createDefaultProfile();
  profile.silver = 1480;
  profile.unlockedAircraft = ['wren', 'heron', 'kestrel'];
  profile.ownedRefits = ['W2', 'E1', 'T1', 'L2', 'R2'];
  profile.equippedRefits = {
    wren: { WING: 'W2', ENGINE: 'E1', TRIM: 'T1', LAMP: 'L2', RIGGING: 'R2' },
    heron: { WING: 'W2', ENGINE: 'E1', TRIM: 'T1', LAMP: 'L2', RIGGING: 'R2' },
  };
  profile.completedSorties = [0, 1, 4, 8, 12, 15, 22, 29, 44, 51, 67, 84, 102, 118];
  profile.unlockedFeats = ['F01', 'F02', 'F03', 'F06', 'F11', 'F16', 'F23', 'F28', 'F29', 'F33', 'F43', 'F44', 'F53', 'F57'];
  profile.stats.completedCount = 14;
  profile.stats.uniqueRoutes = 8;
  profile.stats.routesCleared = [0, 1, 2, 3, 4, 5, 7, 10];
  profile.stats.seasonsCleared = [0, 1, 2, 3];
  profile.stats.contractsCleared = [0, 1, 2];
  profile.stats.distanceKm = 94.6;
  profile.stats.totalGates = 142;
  profile.stats.bestStreak = 9;
  profile.stats.totalDrops = 6;
  profile.stats.totalPressOns = 3;
  profile.stats.sGrades = 4;

  // Use Wren-IV (iconic biplane with visible wing crates) or Heron-7
  profile.selectedAircraftId = shot === 'load' ? 'heron' : 'wren';
  profile.selectedRouteIdx = 2;    // R03 Lantern Gorge — dramatic terraced valley & pagodas
  profile.selectedSeasonIdx = 1;   // S2 Autumn Lanterns — deep teal + glowing festival embers
  profile.selectedContractIdx = 1; // C2 Merchant Manifest

  app.profile = profile;
  const craft = getAircraftById(profile.selectedAircraftId);
  const equipped = getEquippedForAircraft(profile, craft.id);
  const sortie = buildSortie(profile.selectedRouteIdx, profile.selectedSeasonIdx, profile.selectedContractIdx, seed);
  const world = createWorld(sortie);

  app.sortie = sortie;
  app.world = world;

  // Populate bays with heavy-but-balanced visible cargo crates!
  const bays = createBayState(craft);
  const baseCap = computeLoadMetrics(craft, equipped, bays, null, null, sortie.airDensity, 1).maxLoad;
  autoLoadManifest(bays, sortie.manifest, baseCap, shot === 'decision' ? 'heavy' : 'balanced');
  app.loadBays = bays;

  if (shot === 'load') {
    app.state = STATES.LOAD;
    app.flight = null;
    app.freezeForShot = true;
    return;
  }

  if (shot === 'atlas') {
    app.state = STATES.ATLAS;
    app.flight = createFlightState(sortie, world, craft, equipped, bays);
    app.freezeForShot = true;
    return;
  }

  if (shot === 'hangar') {
    app.state = STATES.HANGAR;
    app.flight = null;
    app.freezeForShot = true;
    return;
  }

  // Build airborne flight state for play / decision / land
  const flight = createFlightState(sortie, world, craft, equipped, bays);
  const p = flight.plane;
  p.onGround = false;
  p.hasTakenOff = true;
  p.gear = false;
  p.flaps = 0;
  p.lamps = true;
  p.throttle = 0.84;

  if (shot === 'play') {
    // Mid-flight loaded, banking slightly into Lantern Gorge with glowing gates lined up ahead!
    const targetGate = sortie.gates[3];
    const startZ = targetGate.z - 220;
    const cx = sortie.riverXAt(startZ);
    const cy = sortie.riverYAt(startZ);

    p.z = startZ;
    p.x = cx - 12;
    p.y = cy + 74;
    p.speedKt = 86;
    p.vz = 44;
    p.vx = 2.4;
    p.vy = 1.6;
    p.pitch = 0.05;
    p.roll = 0.14;
    p.yaw = 0.06;
    p.vsiFpm = 310;
    p.fuelKg = flight.metrics.fuelCap * 0.78;
    // Slight realistic left-wing fabric wear & wisps so airframe integrity panel & scene look alive
    p.damage.leftWing = 0.16;
    p.damage.hull = 0.08;

    for (let i = 0; i < 3; i++) {
      sortie.gates[i].passed = true;
      sortie.gates[i].result = i === 2 ? 'BULLSEYE' : 'CLEAN';
    }
    flight.gatesPassed = 3;
    flight.streak = 3;
    flight.bestStreak = 3;
    flight.bullseyes = 1;
    flight.score = 780;
    flight.time = 34.5;
    flight.metrics = computeLoadMetrics(craft, equipped, bays, p.fuelKg, p.damage, sortie.airDensity, p.flaps);
    p.wingFlex = flight.metrics.wingFlex;
    pushToast(flight, 'BULLSEYE GATE #3 (+310) · THREAD THE LANTERN GATES', 'Steer through Gate #4 (235m ahead) · Streak ×3 · Keep speed above stall', 'ok', 3.4);

    app.flight = flight;
    app.state = STATES.FLY;
    app.freezeForShot = true;
    return;
  }

  if (shot === 'decision') {
    // Mid-route Decision Point right over the glowing valley, showing Drop-vs-Press Card!
    const startZ = sortie.decisionZ;
    const cx = sortie.riverXAt(startZ);
    const cy = sortie.riverYAt(startZ);

    p.z = startZ;
    p.x = cx + 6;
    p.y = cy + 78;
    p.speedKt = 66; // close to heavy stall speed so margin tension is authentic!
    p.vz = 34;
    p.vy = 0.6;
    p.pitch = 0.06;
    p.roll = -0.06;
    p.yaw = 0;
    p.fuelKg = flight.metrics.fuelCap * 0.64;

    for (let i = 0; i < sortie.gates.length; i++) {
      if (sortie.gates[i].z < startZ) {
        sortie.gates[i].passed = true;
        sortie.gates[i].result = 'CLEAN';
        flight.gatesPassed++;
      }
    }
    flight.streak = flight.gatesPassed;
    flight.bestStreak = flight.streak;
    flight.score = flight.gatesPassed * 210;
    flight.time = 64.2;
    flight.decisionTriggered = true;
    flight.metrics = computeLoadMetrics(craft, equipped, bays, p.fuelKg, p.damage, sortie.airDensity, p.flaps);
    p.wingFlex = flight.metrics.wingFlex;
    flight.decisionPreview = previewDecisionDrop(
      craft, equipped, bays, p.fuelKg, p.damage, sortie.airDensity, p.flaps,
    );

    app.flight = flight;
    app.state = STATES.DECISION;
    app.freezeForShot = true;
    return;
  }

  if (shot === 'land') {
    // Dramatic final approach ~270m out from the lantern-lined arrival strip & Target Touchdown Ring!
    const arr = world.arrivalRunway;
    const approachZ = arr.zStart - 255;

    p.z = approachZ;
    p.x = arr.x + 2;
    p.y = arr.y + 32;
    p.speedKt = 61;
    p.vz = 31;
    p.vy = -1.1; // smooth ~215 fpm descent right toward the Target Ring
    p.vsiFpm = -215;
    p.pitch = -0.04;
    p.roll = -0.02;
    p.yaw = 0;
    p.throttle = 0.38;
    p.gear = true;   // GEAR DOWN!
    p.flaps = 2;     // FULL LANDING FLAPS!
    p.lamps = true;  // LANDING LAMPS ILLUMINATING RUNWAY!
    p.fuelKg = flight.metrics.fuelCap * 0.42;

    for (let i = 0; i < sortie.gates.length; i++) {
      sortie.gates[i].passed = true;
      sortie.gates[i].result = i % 3 === 0 ? 'BULLSEYE' : 'CLEAN';
    }
    flight.gatesPassed = sortie.gates.length;
    flight.streak = sortie.gates.length;
    flight.bestStreak = sortie.gates.length;
    flight.decisionTriggered = true;
    flight.decisionChoice = 'PRESS';
    flight.pressBonusActive = true;
    flight.score = 3420;
    flight.time = 112.4;
    flight.metrics = computeLoadMetrics(craft, equipped, bays, p.fuelKg, p.damage, sortie.airDensity, p.flaps);
    p.wingFlex = flight.metrics.wingFlex;

    app.flight = flight;
    app.state = STATES.FLY;
    app.freezeForShot = true;
  }
}
