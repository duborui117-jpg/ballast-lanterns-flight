// Ballast & Lanterns — 720-Sortie deterministic generator, player profile persistence, and 60-feat evaluator.

import { AIRCRAFT, CARGO_KINDS, CONTRACTS, FEATS, REFITS, ROUTES, SEASONS, getAircraftById, getRefitById } from './catalog.js';
import { GATE_SCORING, STORAGE_KEY, clamp } from './config.js';
import { SeededRng, sortieSeed } from './rng.js';

export function sortieIndexOf(routeIdx, seasonIdx, contractIdx) {
  return (routeIdx * SEASONS.length + seasonIdx) * CONTRACTS.length + contractIdx;
}

export function sortieCodeOf(routeIdx, seasonIdx, contractIdx) {
  const r = ROUTES[routeIdx] || ROUTES[0];
  const s = SEASONS[seasonIdx] || SEASONS[0];
  const c = CONTRACTS[contractIdx] || CONTRACTS[0];
  return `${r.id}-${s.id}-${c.id}`;
}

export function buildSortie(routeIdx, seasonIdx, contractIdx, extraSeed = 1) {
  const rIdx = clamp(routeIdx | 0, 0, ROUTES.length - 1);
  const sIdx = clamp(seasonIdx | 0, 0, SEASONS.length - 1);
  const cIdx = clamp(contractIdx | 0, 0, CONTRACTS.length - 1);

  const route = ROUTES[rIdx];
  const season = SEASONS[sIdx];
  const contract = CONTRACTS[cIdx];

  const seed = sortieSeed(rIdx, sIdx, cIdx, extraSeed);
  const rng = new SeededRng(seed);

  const lengthMeters = Math.round(route.distKm * 1000);
  const departureLen = 460;
  const runwayLen = route.stripLen;
  const runwayWidth = 44;
  const runwayZ = lengthMeters - runwayLen - 180;

  // Deterministic valley river spline parameters
  const riverFreqA = rng.range(0.00058, 0.00086);
  const riverFreqB = rng.range(0.00125, 0.00175);
  const riverPhaseA = rng.range(0, Math.PI * 2);
  const riverPhaseB = rng.range(0, Math.PI * 2);
  const riverAmpA = route.bendAmp * rng.range(0.76, 1.08);
  const riverAmpB = route.bendAmp * rng.range(0.24, 0.42);

  // Smooth river centerline that straightens cleanly onto departure (z<450) and arrival (z>runwayZ-280)
  const riverXAt = (z) => {
    const startEase = clamp((z - 320) / 560, 0, 1);
    const endEase = clamp((runwayZ - 140 - z) / 680, 0, 1);
    const env = startEase * startEase * (3 - 2 * startEase) * endEase * endEase * (3 - 2 * endEase);
    return (Math.sin(z * riverFreqA + riverPhaseA) * riverAmpA
      + Math.sin(z * riverFreqB + riverPhaseB) * riverAmpB) * env;
  };

  // Gentle terraced elevation slope from departure plateau down to arrival riverside strip
  const startAlt = 64 + route.diff * 12;
  const runwayAlt = 22;
  const riverYAt = (z) => {
    const t = clamp(z / Math.max(1, runwayZ), 0, 1);
    const smoothT = t * t * (3 - 2 * t);
    return startAlt * (1 - smoothT) + runwayAlt * smoothT;
  };

  // Wind conditions
  const windDir = rng.chance(0.5) ? 1 : -1;
  const windBaseX = windDir * route.wind * season.windMult * rng.range(0.82, 1.18);
  const windHead = rng.range(-3.5, 4.5) * season.windMult;
  const windGustAmp = season.gustAmp * (0.75 + route.diff * 0.14);

  // Generate lantern gates along the valley spline
  const gateCount = route.gates;
  const firstGateZ = 820;
  const lastGateZ = runwayZ - 540;
  const decisionZ = Math.round(firstGateZ + (lastGateZ - firstGateZ) * contract.decisionRatio);

  const gates = [];
  let bonusAssigned = 0;
  for (let i = 0; i < gateCount; i++) {
    const frac = gateCount > 1 ? i / (gateCount - 1) : 0.5;
    const z = Math.round(firstGateZ + frac * (lastGateZ - firstGateZ));
    const cx = riverXAt(z);
    const cy = riverYAt(z);

    // Slight artistic offset across river bends, narrowing near approach
    const maxOffset = Math.min(route.valleyW * 0.24, 48) * (1 - frac * 0.45);
    const lateralOff = rng.range(-maxOffset, maxOffset);
    const agl = i === gateCount - 1
      ? 54 // last gate guides cleanly onto glideslope
      : rng.range(48, 92 + route.diff * 6);

    const isPostDecision = z > decisionZ;
    const isBonus = isPostDecision && bonusAssigned < contract.bonusGates;
    if (isBonus) bonusAssigned++;

    gates.push({
      index: i,
      z,
      x: cx + lateralOff,
      y: cy + agl,
      radius: isBonus ? 25 : 29 - route.diff * 1.1,
      isBonus,
      bonusMult: isBonus ? GATE_SCORING.PRESS_ON_BONUS_MULT : 1.0,
      bannerColor: isBonus ? '#b84232' : (i % 2 === 0 ? '#d89b48' : '#3d6e67'),
      lanternCount: isBonus ? 12 : 10,
      passed: false,
      missed: false,
      result: null, // 'BULLSEYE' | 'CLEAN' | 'CLIP' | 'MISS'
      flash: 0,
    });
  }

  // Generate cargo manifest (8 crates tailored to contract & route)
  const manifest = [];
  const manifestCount = 8;
  for (let i = 0; i < manifestCount; i++) {
    const kind = rng.weightedPick(CARGO_KINDS, (k) => {
      let w = 1.0;
      if (k.fragility >= 0.5) w *= (0.45 + contract.fragileBias * 2.8);
      if (k.massKg >= 80) w *= (0.4 + contract.heavyBias * 2.9);
      if (k.massKg <= 55) w *= (1.4 - contract.heavyBias * 0.7);
      return w;
    });
    const payScaled = Math.round(kind.pay * season.payMult * contract.payMult * rng.range(0.94, 1.1));
    manifest.push({
      uid: `${rIdx}_${sIdx}_${cIdx}_${i}`,
      kindId: kind.id,
      name: kind.name,
      short: kind.short,
      massKg: kind.massKg,
      pay: payScaled,
      fragility: kind.fragility,
      color: kind.color,
      bandColor: kind.bandColor,
      icon: kind.icon,
      desc: kind.desc,
    });
  }

  const payBase = Math.round(route.pay * season.payMult * contract.payMult);
  const parTimeSec = Math.round(lengthMeters / (contract.parSpeedKt * 0.5144));

  return {
    routeIdx: rIdx,
    seasonIdx: sIdx,
    contractIdx: cIdx,
    sortieIndex: sortieIndexOf(rIdx, sIdx, cIdx),
    sortieNumber: sortieIndexOf(rIdx, sIdx, cIdx) + 1,
    code: sortieCodeOf(rIdx, sIdx, cIdx),
    seed,
    route,
    season,
    contract,
    lengthMeters,
    departureLen,
    runwayZ,
    runwayLen,
    runwayWidth,
    startAlt,
    runwayAlt,
    riverXAt,
    riverYAt,
    windBaseX,
    windHead,
    windGustAmp,
    airDensity: season.density,
    gates,
    decisionZ,
    manifest,
    payBase,
    parTimeSec,
  };
}

export function createDefaultProfile() {
  return {
    silver: 420,
    selectedAircraftId: AIRCRAFT[0].id,
    selectedRouteIdx: 2, // Lantern Gorge — dramatic visual centerpiece
    selectedSeasonIdx: 1, // Autumn Lanterns
    selectedContractIdx: 1, // Merchant Manifest
    unlockedAircraft: ['wren'],
    ownedRefits: [],
    equippedRefits: { wren: {} }, // { [aircraftId]: { [slot]: refitId } }
    completedSorties: [], // array of sortie indices 0..719
    unlockedFeats: [],    // array of feat IDs
    muted: false,
    stats: {
      completedCount: 0,
      uniqueRoutes: 0,
      routesCleared: [],
      seasonsCleared: [],
      contractsCleared: [],
      distanceKm: 0,
      totalGates: 0,
      bestStreak: 0,
      totalDrops: 0,
      totalPressOns: 0,
      sGrades: 0,
      crashes: 0,
    },
  };
}

export function loadProfile() {
  const def = createDefaultProfile();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    return {
      ...def,
      ...parsed,
      stats: { ...def.stats, ...(parsed.stats || {}) },
      equippedRefits: { ...def.equippedRefits, ...(parsed.equippedRefits || {}) },
    };
  } catch {
    return def;
  }
}

export function saveProfile(profile) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function getEquippedForAircraft(profile, aircraftId) {
  if (!profile.equippedRefits[aircraftId]) {
    profile.equippedRefits[aircraftId] = {};
  }
  return profile.equippedRefits[aircraftId];
}

export function unlockOrSelectAircraft(profile, aircraftId) {
  const craft = getAircraftById(aircraftId);
  if (!craft) return { ok: false, msg: 'Unknown craft' };
  if (profile.unlockedAircraft.includes(craft.id)) {
    profile.selectedAircraftId = craft.id;
    saveProfile(profile);
    return { ok: true, msg: `Selected ${craft.name}` };
  }
  if (profile.silver < craft.cost) {
    return { ok: false, msg: `Need ${craft.cost - profile.silver} more Ag` };
  }
  profile.silver -= craft.cost;
  profile.unlockedAircraft.push(craft.id);
  profile.selectedAircraftId = craft.id;
  if (!profile.equippedRefits[craft.id]) profile.equippedRefits[craft.id] = {};
  evaluateFeats(profile, null);
  saveProfile(profile);
  return { ok: true, msg: `Purchased & selected ${craft.name}` };
}

export function buyOrEquipRefit(profile, aircraftId, refitId) {
  const refit = getRefitById(refitId);
  if (!refit) return { ok: false, msg: 'Unknown refit' };
  const eq = getEquippedForAircraft(profile, aircraftId);

  // Already equipped -> unequip
  if (eq[refit.slot] === refit.id) {
    delete eq[refit.slot];
    saveProfile(profile);
    return { ok: true, msg: `Removed ${refit.name}` };
  }

  // Owned -> equip
  if (profile.ownedRefits.includes(refit.id)) {
    eq[refit.slot] = refit.id;
    evaluateFeats(profile, null);
    saveProfile(profile);
    return { ok: true, msg: `Fitted ${refit.name}` };
  }

  // Purchase + equip
  if (profile.silver < refit.cost) {
    return { ok: false, msg: `Need ${refit.cost - profile.silver} more Ag` };
  }
  profile.silver -= refit.cost;
  profile.ownedRefits.push(refit.id);
  eq[refit.slot] = refit.id;
  evaluateFeats(profile, null);
  saveProfile(profile);
  return { ok: true, msg: `Purchased & fitted ${refit.name}` };
}

export function evaluateFeats(profile, flightSummary) {
  const newlyUnlocked = [];
  for (let i = 0; i < FEATS.length; i++) {
    const feat = FEATS[i];
    if (profile.unlockedFeats.includes(feat.id)) continue;
    let passed = false;
    try {
      passed = !!feat.check(profile, flightSummary);
    } catch {
      passed = false;
    }
    if (passed) {
      profile.unlockedFeats.push(feat.id);
      profile.silver += feat.reward;
      newlyUnlocked.push(feat);
    }
  }
  return newlyUnlocked;
}

export function recordSortieOutcome(profile, sortie, summary) {
  const st = profile.stats;
  st.distanceKm += Number((summary.distanceM / 1000).toFixed(2));
  st.totalGates += summary.gatesPassed;
  if (summary.bestStreak > st.bestStreak) st.bestStreak = summary.bestStreak;
  st.totalDrops += summary.cratesDropped;

  if (summary.landed) {
    st.completedCount += 1;
    if (!profile.completedSorties.includes(sortie.sortieIndex)) {
      profile.completedSorties.push(sortie.sortieIndex);
    }
    if (!st.routesCleared.includes(sortie.routeIdx)) {
      st.routesCleared.push(sortie.routeIdx);
      st.uniqueRoutes = st.routesCleared.length;
    }
    if (!st.seasonsCleared.includes(sortie.seasonIdx)) {
      st.seasonsCleared.push(sortie.seasonIdx);
    }
    if (!st.contractsCleared.includes(sortie.contractIdx)) {
      st.contractsCleared.push(sortie.contractIdx);
    }
    if (summary.decisionChoice === 'PRESS') st.totalPressOns += 1;
    if (summary.grade === 'S') st.sGrades += 1;
    profile.silver = Math.max(0, profile.silver + summary.netPay);
  } else {
    st.crashes += 1;
    // Small salvage recovery if cargo was dropped / partial run
    if (summary.salvagePay > 0) profile.silver += summary.salvagePay;
  }

  const newFeats = evaluateFeats(profile, summary);
  saveProfile(profile);
  return newFeats;
}

export function getCatalogStats(profile) {
  return {
    sortiesDone: profile.completedSorties.length,
    sortiesTotal: ROUTES.length * SEASONS.length * CONTRACTS.length,
    aircraftOwned: profile.unlockedAircraft.length,
    aircraftTotal: AIRCRAFT.length,
    refitsOwned: profile.ownedRefits.length,
    refitsTotal: REFITS.length,
    featsDone: profile.unlockedFeats.length,
    featsTotal: FEATS.length,
  };
}
