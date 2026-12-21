// Ballast & Lanterns — Procedural terraced valley terrain, villages, lantern lines, runways, windsocks, and weather.

import { clamp, smoothstep } from './config.js';
import { SeededRng, fbm1D, noise1D } from './rng.js';

export function createWorld(sortie) {
  const rng = new SeededRng(sortie.seed ^ 0x517cc1b7);
  const valleyHalfW = sortie.route.valleyW * 0.5;
  const riverHalfW = clamp(sortie.route.valleyW * 0.16, 22, 42);
  const ridgeH = sortie.route.ridgeH;
  const terrainSeed = (sortie.seed & 0xffff) + 17;

  // Compute terrain height at any (x, z)
  // Creates flat departure strip, winding river, stepped terraced paddies/orchards on both banks,
  // outer ridges, and flat arrival runway plateau.
  function terrainHeight(x, z) {
    const cx = sortie.riverXAt(z);
    const baseRiverY = sortie.riverYAt(z);

    // Departure strip flattening (z in -120 .. departureLen + 80)
    const depFlat = 1 - smoothstep(sortie.departureLen - 40, sortie.departureLen + 140, z);
    // Arrival runway plateau flattening (z in runwayZ - 140 .. runwayZ + runwayLen + 260)
    const arrStart = smoothstep(sortie.runwayZ - 260, sortie.runwayZ - 40, z);
    const arrEnd = 1 - smoothstep(sortie.runwayZ + sortie.runwayLen + 120, sortie.runwayZ + sortie.runwayLen + 360, z);
    const arrFlat = arrStart * arrEnd;

    const dx = Math.abs(x - cx);
    const side = x >= cx ? 1 : -1;

    // Flat runway corridor when near departure or arrival
    const runwayHalfClear = sortie.runwayWidth * 0.95;
    if (depFlat > 0.01 && dx < runwayHalfClear + 36) {
      const stripBlend = depFlat * (1 - smoothstep(runwayHalfClear, runwayHalfClear + 36, dx));
      const raw = terraceProfile(dx, side, z, baseRiverY, riverHalfW, valleyHalfW, ridgeH, terrainSeed);
      return raw * (1 - stripBlend) + sortie.startAlt * stripBlend;
    }
    if (arrFlat > 0.01 && dx < runwayHalfClear + 44) {
      const stripBlend = arrFlat * (1 - smoothstep(runwayHalfClear, runwayHalfClear + 44, dx));
      const raw = terraceProfile(dx, side, z, baseRiverY, riverHalfW, valleyHalfW, ridgeH, terrainSeed);
      return raw * (1 - stripBlend) + sortie.runwayAlt * stripBlend;
    }

    return terraceProfile(dx, side, z, baseRiverY, riverHalfW, valleyHalfW, ridgeH, terrainSeed);
  }

  function terraceProfile(dx, side, z, baseRiverY, rHalf, vHalf, rH, seed) {
    if (dx <= rHalf) {
      return baseRiverY - 2.5; // River surface level
    }
    const bankDist = dx - rHalf;
    const norm = bankDist / Math.max(40, vHalf);
    const warp = fbm1D(z * 0.0022 + side * 7.3, seed, 3) * 0.22;
    const u = Math.max(0, norm + warp * clamp(norm, 0, 1));

    // 5 crisp agricultural terrace steps rising up the valley walls
    const terraceCount = 5;
    const scaled = clamp(u, 0, 1.35) * terraceCount;
    const stepIdx = Math.floor(scaled);
    const stepFrac = scaled - stepIdx;
    // Steep stone retaining wall (first 16% of step), flat lush terrace bench (remaining 84%)
    const stepRise = smoothstep(0, 0.16, stepFrac);
    const terraceElev = (stepIdx + stepRise) * (rH * 0.155);

    // Beyond the 5th terrace, dramatic mountain ridges rise smoothly
    const outerRidge = u > 1.0 ? Math.pow(u - 1.0, 1.45) * rH * 1.45 : 0;
    const ridgeNoise = (fbm1D(z * 0.0034 + side * 13.1, seed + 41, 3) * 0.5 + 0.5) * rH * 0.28 * clamp(u - 0.35, 0, 1);

    return baseRiverY + 4 + terraceElev + outerRidge + ridgeNoise;
  }

  // Generate dense lit villages perched on both slopes across lower and mid terraces
  const villages = [];
  const villageSpacing = 225;
  for (let z = 340; z < sortie.runwayZ + sortie.runwayLen - 40; z += villageSpacing) {
    const nearStrip = z > sortie.runwayZ - 140;
    for (const side of [-1, 1]) {
      // Place clusters on both banks; occasionally skip one for natural rhythm except near landmarks
      if (!nearStrip && rng.chance(0.16)) continue;
      const vz = z + rng.range(-65, 65);
      const cx = sortie.riverXAt(vz);
      const minBench = nearStrip ? Math.max(riverHalfW + 26, sortie.runwayWidth * 0.95 + 22) : riverHalfW + 14;
      const maxBench = nearStrip ? riverHalfW + valleyHalfW * 0.68 : riverHalfW + valleyHalfW * 0.64;
      const benchDist = rng.range(minBench, Math.max(minBench + 18, maxBench));
      const vx = cx + side * benchDist;
      const vy = terrainHeight(vx, vz);

      const houseCount = rng.int(7, 13);
      const houses = [];
      for (let h = 0; h < houseCount; h++) {
        const hx = vx + rng.range(-38, 38);
        const hz = vz + rng.range(-68, 68);
        // Keep arrival strip corridor clear
        const rcx = sortie.riverXAt(hz);
        if (hz > sortie.runwayZ - 120 && Math.abs(hx - rcx) < sortie.runwayWidth * 0.85 + 14) continue;
        const hy = terrainHeight(hx, hz);
        const isPagoda = h === 0 && rng.chance(0.58);
        const isTower = h === 1 && rng.chance(0.32);
        houses.push({
          x: hx,
          y: hy,
          z: hz,
          w: isPagoda ? rng.range(11.5, 16.5) : rng.range(8.5, 15.0),
          h: isPagoda ? rng.range(11.0, 16.0) : isTower ? rng.range(11.5, 15.5) : rng.range(7.2, 12.2),
          roofH: isPagoda ? rng.range(4.6, 6.8) : rng.range(3.5, 5.8),
          windows: rng.int(3, 6),
          rows: rng.chance(0.55) ? 2 : 1,
          warmth: rng.range(0.82, 1.0),
          isPagoda,
          isTower,
          hasDoorLantern: rng.chance(0.75),
        });
      }
      if (houses.length > 0) villages.push({ x: vx, y: vy, z: vz, side, houses });
    }
  }

  // Generate dense riverbank & multi-tier terrace paper-lantern strings (hundreds of warm light points)
  const lanternPosts = [];
  const lanternStrings = [];
  const tierDefs = [
    { tier: 0, stepZ: 42, offsetFrac: 0.0, pad: 6.5, poleH: 5.2, size: 1.15 },
    { tier: 1, stepZ: 58, offsetFrac: 0.24, pad: 0, poleH: 4.4, size: 0.96 },
    { tier: 2, stepZ: 74, offsetFrac: 0.50, pad: 0, poleH: 4.0, size: 0.86 },
    { tier: 3, stepZ: 96, offsetFrac: 0.78, pad: 0, poleH: 3.8, size: 0.78 },
  ];
  for (const td of tierDefs) {
    for (const side of [-1, 1]) {
      let prev = null;
      for (let z = 180; z < sortie.runwayZ + sortie.runwayLen + 100; z += td.stepZ) {
        const zj = z + (td.tier > 0 ? (side > 0 ? td.stepZ * 0.35 : 0) : 0);
        const cx = sortie.riverXAt(zj);
        const distFromRiver = riverHalfW + td.pad + valleyHalfW * td.offsetFrac;
        // Skip riverbank posts that sit inside arrival runway width
        if (td.tier === 0 && zj > sortie.runwayZ - 40 && distFromRiver < sortie.runwayWidth * 0.72) {
          prev = null;
          continue;
        }
        const lx = cx + side * distFromRiver;
        const ly = terrainHeight(lx, zj) + td.poleH;
        const node = {
          x: lx,
          y: ly,
          z: zj,
          tier: td.tier,
          side,
          flickerPhase: rng.range(0, Math.PI * 2),
          size: td.size * rng.range(0.88, 1.16),
          hue: rng.chance(0.18) ? 'amber' : 'cream',
        };
        lanternPosts.push(node);
        // Connect nearby river & lower-terrace nodes with hanging festoon strings + mid-span bulbs
        if (prev && td.tier <= 2 && zj - prev.z <= td.stepZ + 6) {
          lanternStrings.push({
            x0: prev.x, y0: prev.y, z0: prev.z,
            x1: node.x, y1: node.y, z1: node.z,
            z: (prev.z + node.z) * 0.5,
            tier: td.tier,
          });
        }
        prev = node;
      }
    }
  }

  // Pine / cypress silhouettes clustered along terrace benches & ridge crests
  const trees = [];
  for (let z = 220; z < sortie.runwayZ + sortie.runwayLen + 140; z += 56) {
    for (const side of [-1, 1]) {
      const clusterCount = rng.int(1, 3);
      for (let k = 0; k < clusterCount; k++) {
        const tz = z + rng.range(-26, 26);
        const cx = sortie.riverXAt(tz);
        const bandFrac = rng.chance(0.45) ? rng.range(0.14, 0.52) : rng.range(0.56, 1.06);
        const tx = cx + side * (riverHalfW + 10 + valleyHalfW * bandFrac);
        if (tz > sortie.runwayZ - 110 && Math.abs(tx - cx) < sortie.runwayWidth * 0.9 + 12) continue;
        const ty = terrainHeight(tx, tz);
        trees.push({
          x: tx,
          y: ty,
          z: tz,
          h: rng.range(13, 25),
          w: rng.range(6.5, 11.5),
          tiers: rng.int(3, 4),
          lean: rng.range(-0.08, 0.08),
          shade: rng.range(0.82, 1.15),
        });
      }
    }
  }

  // River lantern boats / floating lotus lanterns with shimmering reflections
  const riverLanterns = [];
  for (let z = 320; z < sortie.runwayZ - 90; z += 68) {
    const rz = z + rng.range(-26, 26);
    const rx = sortie.riverXAt(rz) + rng.range(-riverHalfW * 0.68, riverHalfW * 0.68);
    const ry = sortie.riverYAt(rz) - 1.4;
    riverLanterns.push({
      x: rx,
      y: ry,
      z: rz,
      phase: rng.range(0, Math.PI * 2),
      scale: rng.range(0.85, 1.45),
      isBoat: rng.chance(0.28),
    });
  }

  // Valley mist ribbons nestled along river bends and lower terraces
  const mistBands = [];
  for (let z = 380; z < sortie.runwayZ + sortie.runwayLen + 200; z += 210) {
    const mz = z + rng.range(-50, 50);
    const mx = sortie.riverXAt(mz) + rng.range(-valleyHalfW * 0.4, valleyHalfW * 0.4);
    const my = sortie.riverYAt(mz) + rng.range(12, 54);
    mistBands.push({
      x: mx,
      y: my,
      z: mz,
      w: rng.range(115, 230),
      h: rng.range(16, 36),
      alpha: rng.range(0.11, 0.24) * (1 + sortie.season.visFog * 0.8),
      phase: rng.range(0, Math.PI * 2),
    });
  }

  // Cloud banks drifting over valley ridges
  const clouds = [];
  const cloudCount = sortie.season.precip === 'rain' ? 42 : sortie.season.precip === 'mist' ? 38 : 30;
  for (let i = 0; i < cloudCount; i++) {
    const cz = rng.range(350, sortie.lengthMeters + 700);
    const cx = sortie.riverXAt(cz) + rng.range(-valleyHalfW * 1.5, valleyHalfW * 1.5);
    const cy = sortie.riverYAt(cz) + rng.range(155, 310);
    clouds.push({
      x: cx,
      y: cy,
      z: cz,
      w: rng.range(85, 200),
      h: rng.range(24, 54),
      alpha: rng.range(0.16, 0.34),
      drift: rng.range(1.5, 5.5),
    });
  }

  // Windsocks at departure threshold and arrival threshold + midpoint
  const depX = sortie.riverXAt(120);
  const arrX = sortie.riverXAt(sortie.runwayZ + 40);
  const windsocks = [
    { x: depX + sortie.runwayWidth * 0.72, y: sortie.startAlt, z: 180, height: 11 },
    { x: arrX - sortie.runwayWidth * 0.72, y: sortie.runwayAlt, z: sortie.runwayZ + 32, height: 12 },
    { x: arrX + sortie.runwayWidth * 0.72, y: sortie.runwayAlt, z: sortie.runwayZ + sortie.runwayLen * 0.55, height: 12 },
  ];

  // Control pagodas / lantern sheds beside departure & arrival strips
  const hangars = [
    { x: depX - sortie.runwayWidth * 0.88, y: sortie.startAlt, z: 120, w: 22, h: 13, isDeparture: true },
    { x: arrX + sortie.runwayWidth * 0.92, y: sortie.runwayAlt, z: sortie.runwayZ + 115, w: 26, h: 15, isDeparture: false },
  ];

  // Screen-space weather particles (rain streaks, snow flurries, autumn embers, mist wisps)
  const weatherParticles = [];
  const pCount = sortie.season.precip === 'none' ? 32
    : sortie.season.precip === 'rain' ? 115
    : sortie.season.precip === 'snow' ? 90
    : 75;
  for (let i = 0; i < pCount; i++) {
    weatherParticles.push({
      x: rng.range(0, 1),
      y: rng.range(0, 1),
      speed: rng.range(0.55, 1.35),
      size: rng.range(0.7, 1.8),
      phase: rng.range(0, Math.PI * 2),
    });
  }

  // Rich night starfield across upper valley sky
  const stars = [];
  for (let i = 0; i < 165; i++) {
    stars.push({
      x: rng.range(0.08, 0.92),
      y: rng.range(0.06, 0.44),
      r: rng.chance(0.12) ? rng.range(1.6, 2.4) : rng.range(0.6, 1.5),
      alpha: rng.range(0.28, 0.88),
      twinkle: rng.range(0, Math.PI * 2),
      sparkle: rng.chance(0.1),
    });
  }

  // Runway metadata for rendering and touchdown grading
  const departureRunway = {
    x: depX,
    y: sortie.startAlt,
    zStart: -40,
    zEnd: sortie.departureLen,
    width: sortie.runwayWidth,
  };
  const arrivalRunway = {
    x: arrX,
    y: sortie.runwayAlt,
    zStart: sortie.runwayZ,
    zEnd: sortie.runwayZ + sortie.runwayLen,
    targetZ: sortie.runwayZ + 115, // Painted bullseye target ring position
    width: sortie.runwayWidth,
  };

  return {
    sortie,
    valleyHalfW,
    riverHalfW,
    ridgeH,
    terrainSeed,
    terrainHeight,
    villages,
    lanternPosts,
    lanternStrings,
    trees,
    mistBands,
    riverLanterns,
    clouds,
    windsocks,
    hangars,
    weatherParticles,
    stars,
    departureRunway,
    arrivalRunway,
    moonX: rng.range(0.53, 0.57),
    moonY: rng.range(0.195, 0.215),
    moonPhase: sortie.seasonIdx === 3 ? 1.0 : rng.range(0.76, 0.98),
  };
}

export function sampleWind(world, x, y, z, time) {
  const s = world.sortie;
  // Smooth spatial + temporal gust turbulence
  const gustLat = Math.sin(time * 0.72 + z * 0.0045) * s.windGustAmp
    + noise1D(z * 0.006 + time * 0.35, world.terrainSeed + 91) * s.windGustAmp * 0.65;
  const gustVert = Math.cos(time * 0.58 + z * 0.0052) * (s.windGustAmp * 0.34);

  // Valley ridge turbulence near walls
  const cx = s.riverXAt(z);
  const wallProximity = clamp(Math.abs(x - cx) / Math.max(40, world.valleyHalfW), 0, 1);
  const ridgeLift = wallProximity * wallProximity * Math.sin(z * 0.008 + time) * 2.2;

  // Mild dampening near ground on runway approach so landings remain fair and readable
  const groundH = world.terrainHeight(x, z);
  const aglFactor = clamp((y - groundH) / 28, 0.35, 1.0);

  return {
    wx: (s.windBaseX + gustLat) * aglFactor,
    wy: (gustVert + ridgeLift) * aglFactor,
    wz: s.windHead * aglFactor,
  };
}

export function updateWeather(world, dt, speedKt, crosswind) {
  const pType = world.sortie.season.precip;
  const list = world.weatherParticles;
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    p.phase += dt * 2.2;
    if (pType === 'rain') {
      p.y += dt * (0.95 + p.speed * 0.65);
      p.x += dt * (crosswind * 0.015 + 0.08);
    } else if (pType === 'snow') {
      p.y += dt * (0.16 + p.speed * 0.14);
      p.x += dt * (crosswind * 0.009 + Math.sin(p.phase) * 0.03);
    } else if (pType === 'embers') {
      p.y -= dt * (0.04 + p.speed * 0.05);
      p.x += dt * (crosswind * 0.005 + Math.cos(p.phase) * 0.025);
    } else {
      // mist or clear stars/dust motes
      p.y += dt * 0.03 * p.speed;
      p.x -= dt * (0.02 + speedKt * 0.00025);
    }
    if (p.y > 1.05) p.y -= 1.1;
    if (p.y < -0.05) p.y += 1.1;
    if (p.x > 1.05) p.x -= 1.1;
    if (p.x < -0.05) p.x += 1.1;
  }
}
