// Ballast & Lanterns — Perspective 3D chase-view renderer for the terraced lantern valley & aircraft.
// Deep moonlit teal night, varied carved terraces, dense lit villages, strung lantern festoons,
// pine silhouettes, mist veils, shimmering river reflections, and a detailed hero biplane.

import { PALETTE, PHYSICS, clamp, lerp } from './config.js';

function radialGlow(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  for (let i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r1, 0, Math.PI * 2);
  ctx.fill();
}

export function createCamera(flight, w, h) {
  const { plane, shake } = flight;
  const focal = (w * 0.5) / Math.tan((PHYSICS.FOV_DEG * Math.PI) / 360);
  const shakeX = shake > 0.01 ? Math.sin(flight.time * 43) * shake * 0.45 : 0;
  const shakeY = shake > 0.01 ? Math.cos(flight.time * 51) * shake * 0.35 : 0;
  const camBack = plane.onGround ? 14.0 : PHYSICS.CAM_BACK_M;
  const camUp = plane.onGround ? 3.8 : PHYSICS.CAM_UP_M;
  const camPitch = clamp(plane.pitch * 0.42 - 0.052, -0.34, 0.25);
  const camRoll = plane.roll * 0.24;
  const camYaw = plane.yaw * 0.55;

  return {
    x: plane.x - Math.sin(plane.yaw) * camBack + shakeX,
    y: plane.y + camUp - plane.pitch * 3.0 + shakeY,
    z: plane.z - Math.cos(plane.yaw) * camBack,
    pitch: camPitch, roll: camRoll, yaw: camYaw,
    cosP: Math.cos(camPitch), sinP: Math.sin(camPitch),
    cosR: Math.cos(camRoll), sinR: Math.sin(camRoll),
    cosY: Math.cos(camYaw), sinY: Math.sin(camYaw),
    focal, w, h, cx: w * 0.5, cy: h * 0.495,
  };
}

export function projectPoint(wx, wy, wz, cam) {
  const dx = wx - cam.x, dy = wy - cam.y, dz = wz - cam.z;
  const rx = dx * cam.cosY - dz * cam.sinY;
  const rz1 = dx * cam.sinY + dz * cam.cosY;
  const ry1 = dy * cam.cosP - rz1 * cam.sinP;
  const rz = dy * cam.sinP + rz1 * cam.cosP;
  if (rz <= 1.2) return null;
  const fx = rx * cam.cosR - ry1 * cam.sinR;
  const fy = rx * cam.sinR + ry1 * cam.cosR;
  const scale = cam.focal / rz;
  return { sx: cam.cx + fx * scale, sy: cam.cy - fy * scale, scale, z: rz };
}

export function renderScene(ctx, flight, w, h) {
  const { world, sortie, plane } = flight;
  const cam = createCamera(flight, w, h);

  drawSkyAndMoon(ctx, world, sortie.season, cam, flight.time);
  drawClouds(ctx, world, cam, flight.time);
  drawTerracedValley(ctx, world, sortie, cam, flight.time);
  drawWorldProps(ctx, flight, cam);
  if (plane.lamps && !plane.crashed) drawLandingLampBeam(ctx, flight, cam);
  drawParticles(ctx, flight, cam);
  drawHeroAircraft(ctx, flight, cam);
  drawWeatherOverlay(ctx, world, sortie.season, w, h, flight.time, flight.windNow.wx);
  drawAtmosphereFinish(ctx, flight, w, h);
}

function drawSkyAndMoon(ctx, world, season, cam, time) {
  const { w, h } = cam;
  const horizonY = cam.cy + Math.tan(cam.pitch) * cam.focal + 18;
  const skyBot = clamp(horizonY + 130, h * 0.45, h);

  // Richer moonlit night sky with luminous horizon band
  const sky = ctx.createLinearGradient(0, 0, 0, skyBot);
  sky.addColorStop(0, season.skyTop);
  sky.addColorStop(0.36, season.skyMid);
  sky.addColorStop(0.76, season.skyHoriz);
  sky.addColorStop(1, '#2b6770');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  // Subtle zenith atmospheric glow band
  const mx = ((world.moonX - cam.yaw * 0.14 + 1) % 1) * w;
  const my = clamp(world.moonY * h - cam.pitch * 85, h * 0.14, h * 0.34);

  // Broad moonlight wash illuminating the upper valley sky
  radialGlow(ctx, mx, my, 18, 290, [
    [0, 'rgba(255, 246, 218, 0.30)'],
    [0.24, 'rgba(224, 214, 178, 0.14)'],
    [0.58, 'rgba(84, 152, 162, 0.08)'],
    [1, 'rgba(26, 71, 80, 0)'],
  ]);

  // Crisp twinkling starfield
  const visScale = clamp(1.15 - season.visFog * 0.8, 0.45, 1.0);
  for (let i = 0; i < world.stars.length; i++) {
    const s = world.stars[i];
    const sx = ((s.x - cam.yaw * 0.18 + 1) % 1) * w;
    const sy = s.y * Math.max(h * 0.62, horizonY + 18);
    if (sy > horizonY - 8) continue;
    const tw = 0.62 + 0.38 * Math.sin(time * 1.8 + s.twinkle);
    const a = s.alpha * tw * visScale;
    ctx.fillStyle = `rgba(250, 240, 214, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
    if (s.sparkle && s.r > 1.4) {
      ctx.strokeStyle = `rgba(255, 248, 224, ${(a * 0.55).toFixed(3)})`;
      ctx.lineWidth = 0.8;
      const arm = s.r * 3.1;
      ctx.beginPath();
      ctx.moveTo(sx - arm, sy); ctx.lineTo(sx + arm, sy);
      ctx.moveTo(sx, sy - arm); ctx.lineTo(sx, sy + arm);
      ctx.stroke();
    }
  }

  // Luminous Moon with corona rings & subtle lunar texture
  radialGlow(ctx, mx, my, 12, 92, [
    [0, 'rgba(255, 248, 226, 0.55)'],
    [0.35, 'rgba(246, 222, 168, 0.22)'],
    [1, 'rgba(38, 92, 102, 0)'],
  ]);
  const moonR = 23;
  ctx.fillStyle = '#fff9e6';
  ctx.beginPath();
  ctx.arc(mx, my, moonR, 0, Math.PI * 2);
  ctx.fill();

  // Subtle lunar maria craters
  ctx.fillStyle = 'rgba(186, 174, 146, 0.28)';
  ctx.beginPath(); ctx.arc(mx - 6, my - 4, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 5, my + 5, 4.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 2, my - 8, 3.0, 0, Math.PI * 2); ctx.fill();

  if (world.moonPhase < 0.92) {
    ctx.fillStyle = season.skyMid;
    ctx.beginPath();
    ctx.arc(mx - 10 * (1 - world.moonPhase), my - 2, moonR - 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wispy silver moonlit cirrus streaks in upper sky
  ctx.fillStyle = 'rgba(164, 214, 218, 0.09)';
  for (let i = 0; i < 5; i++) {
    const cx = ((0.22 + i * 0.16 + Math.sin(time * 0.04 + i) * 0.02 - cam.yaw * 0.12 + 1) % 1) * w;
    const cy = h * (0.17 + (i % 3) * 0.045) - cam.pitch * 60;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 78 + (i % 2) * 34, 8 + (i % 3) * 3, -0.05, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3 layered distant moonlit mountain ranges + horizon mist glow + serrated pine crest
  const ridgeCols = ['#123842', '#10313b', '#0d2933'];
  const ridgeRim = ['rgba(134, 198, 204, 0.22)', 'rgba(116, 182, 188, 0.18)', 'rgba(92, 156, 164, 0.16)'];
  for (let layer = 0; layer < 3; layer++) {
    const baseY = horizonY + (layer === 0 ? -16 : layer === 1 ? 2 : 18);
    ctx.fillStyle = ridgeCols[layer];
    ctx.beginPath();
    ctx.moveTo(0, h);
    const pts = [];
    for (let i = 0; i <= 42; i++) {
      const a = (i / 42) * 9.6 + cam.yaw * (1.4 + layer * 0.85) + layer * 3.7;
      const peak = Math.sin(a) * (30 - layer * 5)
        + Math.sin(a * 2.4 + 1.2) * (15 - layer * 2)
        + Math.cos(a * 4.7) * 6;
      const py = baseY - Math.abs(peak) - (layer === 0 ? 22 : layer === 1 ? 10 : 2);
      const px = (i / 42) * w;
      pts.push([px, py]);
      ctx.lineTo(px, py);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Moonlit rim sheen along mountain silhouettes
    ctx.strokeStyle = ridgeRim[layer];
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
      else ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.stroke();

    // Subtle mist glow pooling between mountain layers
    const mg = ctx.createLinearGradient(0, baseY - 26, 0, baseY + 28);
    mg.addColorStop(0, 'rgba(96, 168, 174, 0)');
    mg.addColorStop(0.55, `rgba(112, 184, 188, ${(0.12 - layer * 0.025).toFixed(3)})`);
    mg.addColorStop(1, 'rgba(30, 72, 80, 0)');
    ctx.fillStyle = mg;
    ctx.fillRect(0, baseY - 26, w, 54);
  }
  ctx.restore();
}

function drawClouds(ctx, world, cam, time) {
  ctx.save();
  for (let i = 0; i < world.clouds.length; i++) {
    const c = world.clouds[i], dz = c.z - cam.z;
    if (dz < 110 || dz > PHYSICS.VIEW_DISTANCE_M) continue;
    const p = projectPoint(c.x + Math.sin(time * 0.08 + i) * 18, c.y, c.z, cam);
    if (!p || p.sx < -240 || p.sx > cam.w + 240) continue;
    const rw = c.w * p.scale, rh = c.h * p.scale;
    const fade = clamp(1 - dz / PHYSICS.VIEW_DISTANCE_M, 0, 1) * clamp((dz - 110) / 160, 0, 1);
    ctx.fillStyle = `rgba(74, 136, 146, ${(c.alpha * fade * 0.85).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, rw * 0.55, rh * 0.42, 0, 0, Math.PI * 2);
    ctx.ellipse(p.sx - rw * 0.28, p.sy + rh * 0.1, rw * 0.36, rh * 0.32, 0, 0, Math.PI * 2);
    ctx.ellipse(p.sx + rw * 0.3, p.sy + rh * 0.08, rw * 0.38, rh * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    // Moonlit upper cloud rim
    ctx.fillStyle = `rgba(218, 232, 224, ${(c.alpha * fade * 0.26).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(p.sx + rw * 0.04, p.sy - rh * 0.14, rw * 0.42, rh * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Rich moonlit terrace palette by elevation band (no harsh checkerboard!)
const TERRACE_BAND_RGB = [
  null,            // 0 = river
  [30, 82, 90],    // 1 = embankment & stone quay
  [36, 98, 102],   // 2 = lower flooded rice paddies (brightest moonlit jade-teal)
  [28, 78, 86],    // 3 = terrace 2 retaining wall + tea step
  [42, 106, 104],  // 4 = mid mulberry/tea bench (luminous sage-teal)
  [31, 84, 92],    // 5 = orchard & village terrace
  [38, 94, 100],   // 6 = upper carved paddy bench
  [26, 70, 84],    // 7 = pine-crested upper foothill
  [20, 56, 72],    // 8 = outer moonlit ridge shoulder
];

function drawTerracedValley(ctx, world, sortie, cam, time) {
  const sliceCount = 44;
  const nearZ = Math.max(16, cam.z + 16);
  const farZ = Math.min(sortie.lengthMeters + 680, cam.z + PHYSICS.VIEW_DISTANCE_M);
  const vW = world.valleyHalfW, rW = world.riverHalfW;

  // 8 distinct lateral bands per side + river = 18 columns (17 quads per slice)
  const latFracs = [
    -(rW + vW * 2.10), -(rW + vW * 1.18), -(rW + vW * 0.90), -(rW + vW * 0.68),
    -(rW + vW * 0.48), -(rW + vW * 0.31), -(rW + vW * 0.17), -(rW + 7), -rW,
    rW, rW + 7, rW + vW * 0.17, rW + vW * 0.31, rW + vW * 0.48,
    rW + vW * 0.68, rW + vW * 0.90, rW + vW * 1.18, rW + vW * 2.10,
  ];
  const cols = latFracs.length;
  const riverLeft = 8;
  const grid = [];

  for (let s = 0; s <= sliceCount; s++) {
    const z = nearZ + (farZ - nearZ) * Math.pow(s / sliceCount, 1.88);
    const cx = sortie.riverXAt(z);
    const baseRiverY = sortie.riverYAt(z);
    const row = [];
    for (let c = 0; c < cols; c++) {
      const wx = cx + latFracs[c];
      let wy = world.terrainHeight(wx, z);
      // Gracefully sculpt the outermost far ridge shoulder visually so the moon & starry valley notch remain framed
      const isOuterShoulder = c === 0 || c === cols - 1 || c === 1 || c === cols - 2;
      if (isOuterShoulder) {
        const capFactor = (c === 0 || c === cols - 1) ? 0.90 : 0.82;
        const ridgeWave = Math.sin(z * 0.0042 + (c < riverLeft ? 1.1 : 3.4)) * 18 + Math.cos(z * 0.009) * 8;
        const visualCap = baseRiverY + world.ridgeH * capFactor + ridgeWave;
        if (wy > visualCap) wy = lerp(wy, visualCap, (c === 0 || c === cols - 1) ? 0.82 : 0.48);
      }
      row.push(projectPoint(wx, wy, z, cam));
    }
    grid.push({ z, row });
  }

  ctx.save();
  const fogBase = sortie.season.visFog;

  for (let s = sliceCount - 1; s >= 0; s--) {
    const far = grid[s + 1], near = grid[s];
    const distFrac = clamp((near.z - cam.z) / PHYSICS.VIEW_DISTANCE_M, 0, 1);
    const fogAlpha = clamp(distFrac * (0.34 + fogBase * 0.62), 0, 0.78);

    // Interleaved atmospheric valley mist veils at far-to-mid depth bands
    if (s === 34 || s === 25 || s === 16) {
      const rL = near.row[riverLeft], rR = near.row[riverLeft + 1];
      const oL = near.row[2], oR = near.row[cols - 3];
      if (rL && rR && oL && oR) {
        const midY = (rL.sy + rR.sy) * 0.5;
        const mistH = clamp((1 - distFrac) * 66 + 24, 22, 74);
        const mg = ctx.createLinearGradient(0, midY - mistH, 0, midY + mistH * 0.45);
        const ma = (0.14 + fogBase * 0.14) * (0.55 + distFrac * 0.45);
        mg.addColorStop(0, 'rgba(110, 178, 184, 0)');
        mg.addColorStop(0.45, `rgba(124, 192, 196, ${ma.toFixed(3)})`);
        mg.addColorStop(1, 'rgba(34, 84, 92, 0)');
        ctx.fillStyle = mg;
        ctx.fillRect(Math.min(oL.sx, 0), midY - mistH, Math.max(cam.w, oR.sx - oL.sx + 200), mistH * 1.45);
      }
    }

    for (let c = 0; c < cols - 1; c++) {
      const p00 = near.row[c], p10 = near.row[c + 1], p11 = far.row[c + 1], p01 = far.row[c];
      if (!p00 || !p10 || !p11 || !p01) continue;
      const isRiver = c === riverLeft;
      const isRightSide = c > riverLeft;
      const band = isRiver ? 0 : (isRightSide ? c - riverLeft : riverLeft - c);

      if (isRiver) {
        const wave = Math.sin(near.z * 0.015 + time * 0.8) * 5;
        const r = Math.round(12 + wave * 0.4);
        const g = Math.round(44 + wave);
        const b = Math.round(58 + wave * 1.2);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
      } else {
        const base = TERRACE_BAND_RGB[clamp(band, 1, 8)];
        // Smooth organic modulation along valley + moonlight facing contrast (no checkerboard!)
        const organic = Math.sin(near.z * 0.0085 + band * 1.65 + (isRightSide ? 0.9 : 0)) * 7;
        const moonSideBoost = isRightSide ? -2 : 6; // left slope catches moon from upper-right
        const lanternBounce = band <= 2 ? 7 : band <= 4 ? 3 : 0;
        const cr = clamp(Math.round(base[0] + organic * 0.6 + lanternBounce * 1.1 + moonSideBoost * 0.5), 10, 120);
        const cg = clamp(Math.round(base[1] + organic + lanternBounce * 0.8 + moonSideBoost), 24, 155);
        const cb = clamp(Math.round(base[2] + organic * 0.9 + moonSideBoost * 0.8), 32, 165);
        ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
      }

      ctx.beginPath();
      ctx.moveTo(p00.sx, p00.sy); ctx.lineTo(p10.sx, p10.sy); ctx.lineTo(p11.sx, p11.sy); ctx.lineTo(p01.sx, p01.sy);
      ctx.closePath();
      ctx.fill();

      if (!isRiver && distFrac < 0.84) {
        const invD = 1 - distFrac;
        // Moonlit paddy water-rim & carved terrace lip along contour edge
        const innerEdgeX0 = isRightSide ? p00.sx : p10.sx;
        const innerEdgeY0 = isRightSide ? p00.sy : p10.sy;
        const innerEdgeX1 = isRightSide ? p01.sx : p11.sx;
        const innerEdgeY1 = isRightSide ? p01.sy : p11.sy;

        if (band <= 6) {
          ctx.strokeStyle = band === 1
            ? `rgba(222, 198, 148, ${(0.34 * invD).toFixed(3)})` // warm lantern-lit stone riverbank lip
            : band % 2 === 0
              ? `rgba(146, 214, 218, ${(0.40 * invD).toFixed(3)})` // pale moonlit water terrace rim
              : `rgba(88, 158, 166, ${(0.30 * invD).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.75, (band === 1 ? 1.8 : 1.45) * invD);
          ctx.beginPath();
          ctx.moveTo(innerEdgeX0, innerEdgeY0);
          ctx.lineTo(innerEdgeX1, innerEdgeY1);
          ctx.stroke();
        }

        // Cross-slope agricultural paddy divider / stone wall texture ribs
        if (band >= 2 && band <= 6 && distFrac < 0.64) {
          const midA0x = lerp(p00.sx, p10.sx, 0.5), midA0y = lerp(p00.sy, p10.sy, 0.5);
          const midA1x = lerp(p01.sx, p11.sx, 0.5), midA1y = lerp(p01.sy, p11.sy, 0.5);
          ctx.strokeStyle = `rgba(128, 198, 200, ${(0.18 * invD).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.6, 1.0 * invD);
          ctx.beginPath();
          ctx.moveTo(midA0x, midA0y);
          ctx.lineTo(midA1x, midA1y);
          ctx.stroke();

          // Subtle transverse retaining-wall step line every 2nd slice
          if (s % 2 === 0) {
            ctx.strokeStyle = `rgba(12, 34, 42, ${(0.36 * invD).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.7, 1.2 * invD);
            ctx.beginPath();
            ctx.moveTo(p00.sx, p00.sy);
            ctx.lineTo(p10.sx, p10.sy);
            ctx.stroke();
          }
        }
      }

      // Shimmering Moonlit & Lantern-Lit River Reflections
      if (isRiver && distFrac < 0.88) {
        const invD = 1 - distFrac;
        const mx = (p00.sx + p10.sx + p11.sx + p01.sx) * 0.25;
        const my = (p00.sy + p10.sy + p11.sy + p01.sy) * 0.25;
        const wp = Math.abs(p10.sx - p00.sx);
        const hStrip = Math.max(1.4, Math.abs(p00.sy - p01.sy) * 0.34);

        // Central silver-cream moonlight reflection shimmer
        const shim = 0.55 + 0.45 * Math.sin(time * 3.1 + s * 1.15);
        const shim2 = 0.55 + 0.45 * Math.cos(time * 2.3 + s * 1.9);
        const moonW = Math.max(5, wp * (0.24 + 0.14 * shim));
        ctx.fillStyle = `rgba(186, 228, 232, ${(0.24 * shim * invD).toFixed(3)})`;
        ctx.fillRect(mx - moonW * 0.5 + Math.sin(s * 0.8 + time) * wp * 0.04, my - hStrip * 0.5, moonW, hStrip);

        // Crisp bright moonlight ripple core
        const coreW = Math.max(3, wp * (0.10 + 0.06 * shim2));
        ctx.fillStyle = `rgba(248, 240, 214, ${(0.28 * shim2 * invD).toFixed(3)})`;
        ctx.fillRect(mx - coreW * 0.5, my, coreW, Math.max(1.2, hStrip * 0.55));

        // Twin warm amber-gold lantern reflection bands mirroring both riverbanks
        const bankW = Math.max(3, wp * 0.15);
        const goldA = (0.28 * (0.65 + 0.35 * shim) * invD).toFixed(3);
        ctx.fillStyle = `rgba(246, 198, 108, ${goldA})`;
        ctx.fillRect(lerp(p00.sx, p10.sx, 0.10), my - 1, bankW, Math.max(1.5, hStrip * 0.7));
        ctx.fillRect(lerp(p00.sx, p10.sx, 0.90) - bankW, my - 1, bankW, Math.max(1.5, hStrip * 0.7));

        // Subtle mid-channel warm lantern sparkle flecks
        ctx.fillStyle = `rgba(255, 224, 152, ${(0.22 * shim2 * invD).toFixed(3)})`;
        ctx.fillRect(lerp(p00.sx, p10.sx, 0.28), my + 1.2, Math.max(2, wp * 0.08), 1.4);
        ctx.fillRect(lerp(p00.sx, p10.sx, 0.72) - wp * 0.08, my + 1.2, Math.max(2, wp * 0.08), 1.4);
      }

      // Soft moonlit atmospheric perspective fog
      if (fogAlpha > 0.04) {
        ctx.fillStyle = `rgba(42, 102, 112, ${(fogAlpha * 0.52).toFixed(3)})`;
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawWorldProps(ctx, flight, cam) {
  const { world, sortie } = flight;
  drawRunway(ctx, world.departureRunway, cam, flight.time, false);
  drawRunway(ctx, world.arrivalRunway, cam, flight.time, true);

  const list = [], maxZ = cam.z + PHYSICS.VIEW_DISTANCE_M, minZ = cam.z + 2;
  const push = (arr, kind, pad = 0) => {
    if (!arr) return;
    for (let i = 0; i < arr.length; i++) {
      if (arr[i].z > minZ - pad && arr[i].z < maxZ) list.push({ z: arr[i].z, kind, obj: arr[i] });
    }
  };
  push(world.mistBands, 'mist', 40);
  push(world.riverLanterns, 'riverLantern');
  push(world.lanternStrings, 'lanternString', 45);
  push(world.trees, 'tree');
  push(world.villages, 'village', 70);
  push(world.lanternPosts, 'lanternPost');
  push(world.hangars, 'hangar');
  push(world.windsocks, 'windsock');
  push(sortie.gates, 'gate');
  push(flight.droppedCrates, 'crate');
  list.sort((a, b) => b.z - a.z);

  const nextGate = sortie.gates.find((g) => !g.passed && !g.missed);
  for (let i = 0; i < list.length; i++) {
    const it = list[i];
    if (it.kind === 'mist') drawMistBand(ctx, it.obj, cam, flight.time);
    else if (it.kind === 'riverLantern') drawRiverLantern(ctx, it.obj, cam, flight.time);
    else if (it.kind === 'lanternString') drawLanternString(ctx, it.obj, cam, flight.time);
    else if (it.kind === 'tree') drawPineTree(ctx, it.obj, cam);
    else if (it.kind === 'village') drawVillage(ctx, it.obj, cam, flight.time);
    else if (it.kind === 'lanternPost') drawLanternPost(ctx, it.obj, cam, flight.time);
    else if (it.kind === 'hangar') drawHangar(ctx, it.obj, cam, flight.time);
    else if (it.kind === 'windsock') drawWindsock(ctx, it.obj, cam, flight.windNow, flight.time);
    else if (it.kind === 'gate') drawLanternGate(ctx, it.obj, cam, flight, nextGate && nextGate.index === it.obj.index);
    else if (it.kind === 'crate') drawFallingCrate(ctx, it.obj, cam);
  }
}

function drawMistBand(ctx, m, cam, time) {
  const dz = m.z - cam.z;
  if (dz < 140 || dz > PHYSICS.VIEW_DISTANCE_M) return;
  const p = projectPoint(m.x + Math.sin(time * 0.22 + m.phase) * 14, m.y, m.z, cam);
  if (!p) return;
  const rw = m.w * p.scale, rh = m.h * p.scale;
  if (rw < 14) return;
  const fade = clamp((dz - 140) / 220, 0, 1) * clamp(1 - dz / PHYSICS.VIEW_DISTANCE_M, 0, 1);
  ctx.save();
  const g = ctx.createRadialGradient(p.sx, p.sy, rw * 0.08, p.sx, p.sy, rw * 0.65);
  g.addColorStop(0, `rgba(148, 210, 214, ${(m.alpha * fade).toFixed(3)})`);
  g.addColorStop(0.55, `rgba(92, 162, 170, ${(m.alpha * fade * 0.5).toFixed(3)})`);
  g.addColorStop(1, 'rgba(34, 82, 92, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(p.sx, p.sy, rw * 0.65, Math.max(6, rh * 0.45), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPineTree(ctx, tr, cam) {
  const base = projectPoint(tr.x, tr.y, tr.z, cam);
  if (!base) return;
  const th = tr.h * base.scale, tw = tr.w * base.scale;
  if (th < 3.2) return;
  const distFrac = clamp((tr.z - cam.z) / PHYSICS.VIEW_DISTANCE_M, 0, 1);
  ctx.save();
  ctx.globalAlpha = clamp(1 - distFrac * 0.72, 0.24, 0.96);

  // Trunk
  ctx.fillStyle = '#142426';
  ctx.fillRect(base.sx - tw * 0.1, base.sy - th * 0.22, Math.max(1, tw * 0.2), th * 0.24);

  // Stacked evergreen conifer tiers
  const darkCol = tr.shade > 1 ? '#0c272e' : '#092028';
  const rimCol = 'rgba(104, 178, 180, 0.42)';
  const tiers = tr.tiers || 3;
  for (let t = 0; t < tiers; t++) {
    const f0 = t / tiers;
    const yBot = base.sy - th * (0.16 + f0 * 0.58);
    const yTop = base.sy - th * (0.50 + f0 * 0.50);
    const halfW = tw * (0.54 - f0 * 0.14);
    const leanX = tr.lean * th * (f0 + 0.3);

    ctx.fillStyle = darkCol;
    ctx.beginPath();
    ctx.moveTo(base.sx + leanX, yTop);
    ctx.lineTo(base.sx - halfW + leanX * 0.4, yBot);
    ctx.lineTo(base.sx + halfW + leanX * 0.4, yBot);
    ctx.closePath();
    ctx.fill();

    // Subtle moonlit highlight edge on right/moon-facing slope
    if (th > 7) {
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = clamp(tw * 0.08, 0.6, 1.6);
      ctx.beginPath();
      ctx.moveTo(base.sx + leanX, yTop);
      ctx.lineTo(base.sx + halfW * 0.85 + leanX * 0.4, yBot - (yBot - yTop) * 0.12);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawLanternString(ctx, ls, cam, time) {
  const p0 = projectPoint(ls.x0, ls.y0, ls.z0, cam);
  const p1 = projectPoint(ls.x1, ls.y1, ls.z1, cam);
  if (!p0 || !p1) return;
  const distFrac = clamp((ls.z - cam.z) / PHYSICS.VIEW_DISTANCE_M, 0, 1);
  if (distFrac > 0.88) return;
  const dx = p1.sx - p0.sx, dy = p1.sy - p0.sy;
  const spanPx = Math.hypot(dx, dy);
  if (spanPx < 4) return;

  const sag = clamp(spanPx * 0.14, 2, 16);
  const mx = (p0.sx + p1.sx) * 0.5;
  const my = (p0.sy + p1.sy) * 0.5 + sag;
  const invD = 1 - distFrac;

  ctx.save();
  // Festoon cable
  ctx.strokeStyle = `rgba(214, 166, 98, ${(0.28 * invD).toFixed(3)})`;
  ctx.lineWidth = clamp(invD * 1.3, 0.5, 1.3);
  ctx.beginPath();
  ctx.moveTo(p0.sx, p0.sy);
  ctx.quadraticCurveTo(mx, my, p1.sx, p1.sy);
  ctx.stroke();

  // 2 warm hanging paper-lantern beads along the catenary curve
  const beadR = clamp(((p0.scale + p1.scale) * 0.5) * (ls.tier === 0 ? 0.85 : 0.68), 1.1, 4.4);
  for (const t of [0.33, 0.67]) {
    const it = 1 - t;
    const bx = it * it * p0.sx + 2 * it * t * mx + t * t * p1.sx;
    const by = it * it * p0.sy + 2 * it * t * my + t * t * p1.sy;
    const flick = 0.82 + 0.18 * Math.sin(time * 3.1 + ls.z * 0.08 + t * 5);
    radialGlow(ctx, bx, by, beadR * 0.15, beadR * 2.8, [
      [0, `rgba(255, 240, 198, ${(0.78 * invD * flick).toFixed(3)})`],
      [0.5, `rgba(238, 178, 86, ${(0.28 * invD * flick).toFixed(3)})`],
      [1, 'rgba(217, 137, 61, 0)'],
    ]);
    ctx.fillStyle = PALETTE.lanternCore;
    ctx.beginPath();
    ctx.arc(bx, by, beadR * 0.52, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRunway(ctx, rw, cam, time, isArrival) {
  if (rw.zEnd < cam.z + 3 || rw.zStart > cam.z + PHYSICS.VIEW_DISTANCE_M) return;
  const z0 = Math.max(rw.zStart, cam.z + 3), z1 = Math.min(rw.zEnd, cam.z + PHYSICS.VIEW_DISTANCE_M);
  const segs = 12, halfW = rw.width * 0.5;

  ctx.save();
  for (let i = segs - 1; i >= 0; i--) {
    const za = lerp(z0, z1, i / segs), zb = lerp(z0, z1, (i + 1) / segs);
    const p00 = projectPoint(rw.x - halfW, rw.y + 0.2, za, cam), p10 = projectPoint(rw.x + halfW, rw.y + 0.2, za, cam);
    const p11 = projectPoint(rw.x + halfW, rw.y + 0.2, zb, cam), p01 = projectPoint(rw.x - halfW, rw.y + 0.2, zb, cam);
    if (!p00 || !p10 || !p11 || !p01) continue;
    ctx.fillStyle = i % 2 === 0 ? '#1b3137' : '#213a41';
    ctx.beginPath(); ctx.moveTo(p00.sx, p00.sy); ctx.lineTo(p10.sx, p10.sy); ctx.lineTo(p11.sx, p11.sy); ctx.lineTo(p01.sx, p01.sy); ctx.closePath(); ctx.fill();

    // Subtle runway edge trim lines
    ctx.strokeStyle = 'rgba(235, 206, 152, 0.34)';
    ctx.lineWidth = clamp(p00.scale * 0.25, 0.8, 2.2);
    ctx.beginPath();
    ctx.moveTo(p00.sx, p00.sy); ctx.lineTo(p01.sx, p01.sy);
    ctx.moveTo(p10.sx, p10.sy); ctx.lineTo(p11.sx, p11.sy);
    ctx.stroke();

    if (i % 2 === 0) {
      const c0 = projectPoint(rw.x, rw.y + 0.35, za + 6, cam), c1 = projectPoint(rw.x, rw.y + 0.35, zb - 6, cam);
      if (c0 && c1) {
        ctx.strokeStyle = 'rgba(246, 228, 186, 0.72)'; ctx.lineWidth = clamp(c0.scale * 0.55, 1.2, 4.5);
        ctx.beginPath(); ctx.moveTo(c0.sx, c0.sy); ctx.lineTo(c1.sx, c1.sy); ctx.stroke();
      }
    }
  }

  if (rw.zStart > cam.z + 5) {
    for (let k = -3; k <= 3; k++) {
      if (k === 0) continue;
      const a = projectPoint(rw.x + k * 4.5, rw.y + 0.4, rw.zStart + 5, cam);
      const b = projectPoint(rw.x + k * 4.5, rw.y + 0.4, rw.zStart + 22, cam);
      if (a && b) {
        ctx.strokeStyle = 'rgba(248, 236, 204, 0.84)'; ctx.lineWidth = clamp(a.scale * 1.4, 1.5, 6);
        ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
      }
    }
  }

  // Painted Target Touchdown Ring with warm lantern sheen
  if (isArrival && rw.targetZ > cam.z + 5) {
    const tc = projectPoint(rw.x, rw.y + 0.45, rw.targetZ, cam);
    if (tc) {
      const rx = Math.max(10, 17.5 * tc.scale), ry = Math.max(3, rx * 0.26);
      radialGlow(ctx, tc.sx, tc.sy, rx * 0.1, rx * 1.45, [[0, 'rgba(246,216,142,0.28)'], [1, 'rgba(246,216,142,0)']]);
      ctx.strokeStyle = PALETTE.lanternGold; ctx.lineWidth = clamp(tc.scale * 0.95, 2.0, 5.4);
      ctx.beginPath(); ctx.ellipse(tc.sx, tc.sy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = PALETTE.lanternCore; ctx.lineWidth = clamp(tc.scale * 0.58, 1.4, 3.6);
      ctx.beginPath(); ctx.ellipse(tc.sx, tc.sy, rx * 0.52, ry * 0.52, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = PALETTE.crimsonBright;
      ctx.beginPath(); ctx.ellipse(tc.sx, tc.sy, rx * 0.18, ry * 0.18, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Runway paper-lantern edge beacons
  for (let lz = rw.zStart; lz <= rw.zEnd; lz += 38) {
    if (lz < cam.z + 4 || lz > cam.z + PHYSICS.VIEW_DISTANCE_M) continue;
    const isThresh = lz <= rw.zStart + 10, isEnd = lz >= rw.zEnd - 44;
    for (const side of [-1, 1]) {
      const lx = rw.x + side * (halfW + 1.8);
      const base = projectPoint(lx, rw.y, lz, cam), top = projectPoint(lx, rw.y + 2.9, lz, cam);
      if (!base || !top) continue;
      ctx.strokeStyle = PALETTE.brassDark; ctx.lineWidth = clamp(top.scale * 0.28, 0.8, 2.6);
      ctx.beginPath(); ctx.moveTo(base.sx, base.sy); ctx.lineTo(top.sx, top.sy); ctx.stroke();
      const r = clamp(top.scale * 1.2, 2.0, 10.0);
      const pulse = 0.88 + 0.12 * Math.sin(time * 3.4 + lz * 0.1);
      const stops = isEnd ? [[0, 'rgba(232,108,86,0.95)'], [1, 'rgba(180,56,44,0)']]
        : (isThresh && isArrival) ? [[0, 'rgba(148,228,186,0.95)'], [1, 'rgba(66,138,106,0)']]
        : [[0, `rgba(255,242,206,${(0.95 * pulse).toFixed(2)})`], [0.4, `rgba(238,182,92,${(0.52 * pulse).toFixed(2)})`], [1, 'rgba(217,137,61,0)']];
      radialGlow(ctx, top.sx, top.sy, r * 0.15, r * 3.6, stops);
      ctx.fillStyle = isEnd ? '#f08b72' : (isThresh && isArrival ? '#c4f0d2' : PALETTE.lanternCore);
      ctx.beginPath(); ctx.arc(top.sx, top.sy, r * 0.56, 0, Math.PI * 2); ctx.fill();
    }
  }

  // PAPI Glideslope Lanterns on Arrival Approach
  if (isArrival && rw.zStart + 58 > cam.z + 10) {
    const glideAng = Math.atan2(cam.y - rw.y, Math.max(20, rw.targetZ - cam.z));
    for (let p = 0; p < 4; p++) {
      const pt = projectPoint(rw.x - halfW - 10 - p * 4.5, rw.y + 1.8, rw.zStart + 58, cam);
      if (!pt) continue;
      ctx.fillStyle = glideAng > 0.045 + p * 0.018 ? PALETTE.lanternCore : PALETTE.crimsonBright;
      ctx.beginPath(); ctx.arc(pt.sx, pt.sy, clamp(pt.scale * 1.15, 2.5, 7.8), 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawLanternGate(ctx, g, cam, flight, isNext) {
  const c = projectPoint(g.x, g.y, g.z, cam);
  if (!c) return;
  const rx = g.radius * c.scale;
  if (rx < 3 || rx > cam.w * 1.4) return;
  const distM = g.z - cam.z, activeBonus = g.isBonus && (flight.pressBonusActive || !flight.decisionTriggered);

  ctx.save();
  ctx.globalAlpha = clamp(1 - distM / (PHYSICS.VIEW_DISTANCE_M * 0.96), 0.16, 1);

  // Twin valley support pylons with cross-ties
  ctx.strokeStyle = 'rgba(154, 108, 60, 0.68)'; ctx.lineWidth = clamp(c.scale * 0.48, 1.0, 4.5);
  for (const s of [-1, 1]) {
    const px = g.x + s * g.radius * 0.94;
    const base = projectPoint(px, flight.world.terrainHeight(px, g.z), g.z, cam);
    if (base) { ctx.beginPath(); ctx.moveTo(c.sx + s * rx * 0.94, c.sy + rx * 0.25); ctx.lineTo(base.sx, base.sy); ctx.stroke(); }
  }

  // Fluttering silk gate banners
  const sway = Math.sin(flight.time * 3.1 + g.index) * rx * 0.08 + flight.windNow.wx * c.scale * 0.08;
  const bw = Math.max(2.8, rx * 0.15), bh = Math.max(8, rx * 0.76);
  ctx.fillStyle = g.passed ? PALETTE.sageOk : g.bannerColor;
  for (const s of [-1, 1]) {
    const bx = c.sx + s * rx * 0.98, by = c.sy + rx * 0.05;
    ctx.beginPath();
    ctx.moveTo(bx - bw * 0.5, by); ctx.lineTo(bx + bw * 0.5, by);
    ctx.lineTo(bx + bw * 0.35 + sway, by + bh); ctx.lineTo(bx + sway * 0.8, by + bh * 0.86); ctx.lineTo(bx - bw * 0.35 + sway, by + bh);
    ctx.closePath(); ctx.fill();
  }

  // Ambient halo + copper hoop + inner warm cream rim
  ctx.strokeStyle = isNext ? 'rgba(255, 232, 168, 0.34)' : activeBonus ? 'rgba(235, 184, 101, 0.28)' : 'rgba(246, 227, 180, 0.22)';
  ctx.lineWidth = clamp(rx * (isNext ? 0.20 : 0.16), 3, 22); ctx.beginPath(); ctx.arc(c.sx, c.sy, rx, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = g.passed ? PALETTE.sageOk : (activeBonus ? '#d28430' : isNext ? PALETTE.brassBright : PALETTE.brassMid);
  ctx.lineWidth = clamp(rx * 0.06, 1.6, 7.2); ctx.beginPath(); ctx.arc(c.sx, c.sy, rx, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = g.passed ? PALETTE.sageLight : (activeBonus ? PALETTE.lanternGold : PALETTE.lanternCore);
  ctx.lineWidth = clamp(rx * 0.026, 0.9, 3.0); ctx.beginPath(); ctx.arc(c.sx, c.sy, rx * 0.91, 0, Math.PI * 2); ctx.stroke();

  // Next-gate clear aiming bullseye & corner target chevrons so first-screen goal is instant!
  if (isNext && !g.passed && !g.missed && rx > 20) {
    const pulse = 0.72 + 0.28 * Math.sin(flight.time * 4.2);
    const br = rx * 1.14, seg = clamp(rx * 0.24, 9, 26);
    ctx.strokeStyle = `rgba(255, 240, 194, ${(0.88 * pulse).toFixed(2)})`;
    ctx.lineWidth = clamp(rx * 0.025, 1.8, 3.0);
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const kx = c.sx + sx * br, ky = c.sy + sy * br;
      ctx.beginPath();
      ctx.moveTo(kx - sx * seg, ky); ctx.lineTo(kx, ky); ctx.lineTo(kx, ky - sy * seg);
      ctx.stroke();
    }
    // Delicate center bullseye diamond
    const dr = clamp(rx * 0.10, 4, 11);
    ctx.strokeStyle = `rgba(255, 238, 186, ${(0.75 * pulse).toFixed(2)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(c.sx, c.sy - dr); ctx.lineTo(c.sx + dr, c.sy);
    ctx.lineTo(c.sx, c.sy + dr); ctx.lineTo(c.sx - dr, c.sy);
    ctx.closePath(); ctx.stroke();
    ctx.fillStyle = `rgba(255, 246, 214, ${(0.85 * pulse).toFixed(2)})`;
    ctx.beginPath(); ctx.arc(c.sx, c.sy, 2.4, 0, Math.PI * 2); ctx.fill();
  }

  // Rim paper lanterns
  const lr = clamp(rx * 0.068, 2.0, 7.8);
  for (let k = 0; k < g.lanternCount; k++) {
    const ang = (k / g.lanternCount) * Math.PI * 2 + flight.time * 0.14;
    const lx = c.sx + Math.cos(ang) * rx, ly = c.sy + Math.sin(ang) * rx;
    radialGlow(ctx, lx, ly, lr * 0.2, lr * 3.0, [
      [0, g.passed ? 'rgba(130,212,170,0.9)' : 'rgba(255,245,212,0.96)'],
      [0.5, activeBonus ? 'rgba(235,165,68,0.48)' : 'rgba(235,196,118,0.38)'],
      [1, 'rgba(217,137,61,0)'],
    ]);
    ctx.fillStyle = PALETTE.lanternCore;
    ctx.beginPath(); ctx.ellipse(lx, ly, lr * 0.56, lr * 0.74, 0, 0, Math.PI * 2); ctx.fill();
  }

  if ((isNext || activeBonus) && rx > 16 && !g.passed && !g.missed) {
    const label = activeBonus
      ? `▸ BONUS ×1.6 · ${Math.round(distM)}m`
      : `▸ GATE ${g.index + 1} · ${Math.round(distM)}m · THREAD RING`;
    const fontSz = clamp(Math.round(rx * 0.16), 11, 14);
    ctx.font = `bold ${fontSz}px "Trebuchet MS", sans-serif`;
    const tw = ctx.measureText(label).width + 18;
    const lx = clamp(c.sx, cam.w * 0.175 + tw * 0.5, cam.w * 0.805 - tw * 0.5);
    const by = clamp(c.sy - rx - 30, 148, cam.h - 140);
    ctx.fillStyle = activeBonus ? 'rgba(157, 50, 40, 0.92)' : 'rgba(24, 52, 58, 0.92)';
    ctx.strokeStyle = PALETTE.lanternGold; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(lx - tw * 0.5, by, tw, 22, 5); ctx.fill(); ctx.stroke();
    // Pointer tick toward hoop
    const ptrX = clamp(c.sx, lx - tw * 0.36, lx + tw * 0.36);
    ctx.fillStyle = PALETTE.lanternGold;
    ctx.beginPath();
    ctx.moveTo(ptrX - 5, by + 22); ctx.lineTo(ptrX + 5, by + 22); ctx.lineTo(ptrX, by + 28);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.lanternCore;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, lx, by + 11);
  }
  ctx.restore();
}

function drawVillage(ctx, village, cam, time) {
  const center = projectPoint(village.x, village.y + 4, village.z, cam);
  const distFrac = clamp((village.z - cam.z) / PHYSICS.VIEW_DISTANCE_M, 0, 1);

  ctx.save();
  // Warm ambient lantern-lit village glow bathing the terrace bench
  if (center && distFrac < 0.92) {
    const gr = clamp(46 * center.scale, 16, 118);
    radialGlow(ctx, center.sx, center.sy - gr * 0.12, gr * 0.08, gr, [
      [0, `rgba(248, 198, 108, ${(0.24 * (1 - distFrac * 0.6)).toFixed(3)})`],
      [0.45, `rgba(218, 146, 66, ${(0.11 * (1 - distFrac * 0.6)).toFixed(3)})`],
      [1, 'rgba(26, 62, 68, 0)'],
    ]);
  }

  for (let i = 0; i < village.houses.length; i++) {
    const h = village.houses[i], base = projectPoint(h.x, h.y, h.z, cam);
    if (!base) continue;
    const bw = h.w * base.scale, bh = h.h * base.scale, rh = h.roofH * base.scale;
    if (bw < 2.2) continue;
    ctx.globalAlpha = clamp(1 - (h.z - cam.z) / PHYSICS.VIEW_DISTANCE_M, 0.22, 1);

    // Timber-and-plaster body with subtle moonlit edge
    ctx.fillStyle = '#142b33';
    ctx.fillRect(base.sx - bw * 0.5, base.sy - bh, bw, bh);
    ctx.fillStyle = 'rgba(130, 186, 192, 0.16)';
    ctx.fillRect(base.sx + bw * 0.18, base.sy - bh, bw * 0.32, bh);

    // Upturned pitched eaves roof
    ctx.fillStyle = '#1f3f48';
    ctx.beginPath();
    ctx.moveTo(base.sx - bw * 0.72, base.sy - bh + 1);
    ctx.quadraticCurveTo(base.sx - bw * 0.32, base.sy - bh - rh * 0.35, base.sx, base.sy - bh - rh);
    ctx.quadraticCurveTo(base.sx + bw * 0.32, base.sy - bh - rh * 0.35, base.sx + bw * 0.72, base.sy - bh + 1);
    ctx.closePath();
    ctx.fill();

    // Moonlit roof ridge highlight
    ctx.strokeStyle = 'rgba(164, 216, 218, 0.35)';
    ctx.lineWidth = Math.max(0.7, bw * 0.04);
    ctx.beginPath();
    ctx.moveTo(base.sx, base.sy - bh - rh);
    ctx.lineTo(base.sx + bw * 0.68, base.sy - bh + 1);
    ctx.stroke();

    // Second pagoda tier & glowing finial beacon
    if (h.isPagoda && bh > 5.5) {
      ctx.fillStyle = '#1a363f';
      ctx.fillRect(base.sx - bw * 0.28, base.sy - bh - rh * 1.15, bw * 0.56, rh * 0.7);
      ctx.fillStyle = '#244852';
      ctx.beginPath();
      ctx.moveTo(base.sx - bw * 0.52, base.sy - bh - rh * 0.85);
      ctx.lineTo(base.sx, base.sy - bh - rh * 1.85);
      ctx.lineTo(base.sx + bw * 0.52, base.sy - bh - rh * 0.85);
      ctx.closePath();
      ctx.fill();
      radialGlow(ctx, base.sx, base.sy - bh - rh * 1.9, 1, Math.max(4, bw * 0.45), [
        [0, 'rgba(255, 240, 194, 0.95)'],
        [1, 'rgba(235, 174, 82, 0)'],
      ]);
      ctx.fillStyle = PALETTE.lanternCore;
      ctx.beginPath();
      ctx.arc(base.sx, base.sy - bh - rh * 1.9, Math.max(1.4, bw * 0.11), 0, Math.PI * 2);
      ctx.fill();
    }

    // Warm lit multi-row windows
    const rows = h.rows || 1;
    const cols = Math.max(2, h.windows);
    const ww = Math.max(1.4, (bw * 0.68) / cols);
    const wh = Math.max(1.4, (bh * (rows === 2 ? 0.22 : 0.30)));
    const flick = 0.84 + 0.16 * Math.sin(time * 2.2 + i * 3.1 + village.z * 0.01);
    for (let r = 0; r < rows; r++) {
      const wy = base.sy - bh * (rows === 2 ? (r === 0 ? 0.72 : 0.38) : 0.56);
      for (let w = 0; w < cols; w++) {
        const wx = base.sx - bw * 0.36 + (w + 0.18) * ((bw * 0.72) / cols);
        const warmTone = (w + i + r) % 3 === 0 ? 'rgba(255, 236, 176,' : 'rgba(246, 198, 108,';
        ctx.fillStyle = `${warmTone} ${(0.92 * h.warmth * flick).toFixed(2)})`;
        ctx.fillRect(wx, wy, ww * 0.68, wh);
      }
    }

    // Doorway street lantern glow
    if (h.hasDoorLantern && bw > 5) {
      const lx = base.sx + bw * 0.42, ly = base.sy - bh * 0.26;
      radialGlow(ctx, lx, ly, 0.8, Math.max(3.5, bw * 0.38), [
        [0, 'rgba(255, 240, 192, 0.85)'],
        [1, 'rgba(235, 168, 72, 0)'],
      ]);
      ctx.fillStyle = PALETTE.lanternCore;
      ctx.beginPath(); ctx.arc(lx, ly, Math.max(1.0, bw * 0.07), 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawHangar(ctx, hg, cam, time) {
  const p = projectPoint(hg.x, hg.y, hg.z, cam);
  if (!p) return;
  const bw = hg.w * p.scale, bh = hg.h * p.scale;
  if (bw < 4) return;
  ctx.save();
  // Warm apron light pool spilling out of hangar doors
  radialGlow(ctx, p.sx, p.sy, bw * 0.12, bw * 0.85, [
    [0, 'rgba(255, 224, 152, 0.26)'],
    [1, 'rgba(217, 137, 61, 0)'],
  ]);
  ctx.fillStyle = '#18323a'; ctx.strokeStyle = PALETTE.brassMid; ctx.lineWidth = Math.max(1, bw * 0.032);
  ctx.fillRect(p.sx - bw * 0.5, p.sy - bh, bw, bh); ctx.strokeRect(p.sx - bw * 0.5, p.sy - bh, bw, bh);
  ctx.fillStyle = '#2e525c'; ctx.beginPath(); ctx.ellipse(p.sx, p.sy - bh, bw * 0.56, bh * 0.38, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(176, 222, 224, 0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
  const g = ctx.createRadialGradient(p.sx, p.sy - bh * 0.32, bw * 0.05, p.sx, p.sy - bh * 0.32, bw * 0.52);
  g.addColorStop(0, 'rgba(255,240,196,0.96)'); g.addColorStop(0.55, 'rgba(235,176,88,0.45)'); g.addColorStop(1, 'rgba(217,137,61,0)');
  ctx.fillStyle = g; ctx.fillRect(p.sx - bw * 0.34, p.sy - bh * 0.64, bw * 0.68, bh * 0.64);
  // Roof beacon lantern
  const pulse = 0.65 + 0.35 * Math.sin(time * 4.2);
  radialGlow(ctx, p.sx, p.sy - bh * 1.42, 1.5, Math.max(8, bw * 0.42), [
    [0, `rgba(255, 238, 184, ${pulse.toFixed(2)})`],
    [1, 'rgba(235, 178, 86, 0)'],
  ]);
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.beginPath(); ctx.arc(p.sx, p.sy - bh * 1.42, Math.max(2, bw * 0.1), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawWindsock(ctx, ws, cam, wind, time) {
  const base = projectPoint(ws.x, ws.y, ws.z, cam), top = projectPoint(ws.x, ws.y + ws.height, ws.z, cam);
  if (!base || !top) return;
  ctx.save();
  ctx.strokeStyle = PALETTE.brassBright; ctx.lineWidth = clamp(top.scale * 0.38, 1.2, 3.6);
  ctx.beginPath(); ctx.moveTo(base.sx, base.sy); ctx.lineTo(top.sx, top.sy); ctx.stroke();

  const windMag = Math.abs(wind.wx), dir = wind.wx >= 0 ? 1 : -1;
  const len = clamp(top.scale * (6.5 + windMag * 0.25), 9, 44);
  const droop = clamp(1 - windMag / 14, 0.12, 0.78) * len * 0.45;
  const flut = Math.sin(time * (6 + windMag * 0.5)) * Math.max(1.5, len * 0.08);
  const sh = Math.max(3, len * 0.24);
  for (let s = 0; s < 4; s++) {
    const t0 = s / 4, t1 = (s + 1) / 4;
    const x0 = top.sx + dir * len * t0, y0 = top.sy + (droop + flut) * t0;
    const x1 = top.sx + dir * len * t1, y1 = top.sy + (droop + flut) * t1;
    const h0 = sh * (1 - t0 * 0.52), h1 = sh * (1 - t1 * 0.52);
    ctx.fillStyle = s % 2 === 0 ? PALETTE.crimsonBright : PALETTE.lanternCore;
    ctx.beginPath(); ctx.moveTo(x0, y0 - h0 * 0.5); ctx.lineTo(x1, y1 - h1 * 0.5); ctx.lineTo(x1, y1 + h1 * 0.5); ctx.lineTo(x0, y0 + h0 * 0.5); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawLanternPost(ctx, lp, cam, time) {
  const p = projectPoint(lp.x, lp.y, lp.z, cam);
  if (!p) return;
  const r = clamp(p.scale * 1.25 * lp.size, 1.5, 7.6);
  const distFade = clamp(1 - (lp.z - cam.z) / PHYSICS.VIEW_DISTANCE_M, 0.18, 1);
  const f = distFade * (0.82 + 0.18 * Math.sin(time * 2.9 + lp.flickerPhase));
  const isAmber = lp.hue === 'amber';

  // Tiny wooden pole for closer riverbank posts
  if (lp.tier === 0 && r > 2.8) {
    ctx.strokeStyle = 'rgba(130, 88, 48, 0.55)';
    ctx.lineWidth = Math.max(0.8, r * 0.2);
    ctx.beginPath(); ctx.moveTo(p.sx, p.sy); ctx.lineTo(p.sx, p.sy + r * 2.8); ctx.stroke();
  }

  radialGlow(ctx, p.sx, p.sy, r * 0.18, r * 3.8, [
    [0, isAmber ? `rgba(255,222,150,${(0.92 * f).toFixed(3)})` : `rgba(255,244,206,${(0.92 * f).toFixed(3)})`],
    [0.42, isAmber ? `rgba(232,146,56,${(0.42 * f).toFixed(3)})` : `rgba(238,186,96,${(0.42 * f).toFixed(3)})`],
    [1, 'rgba(217,137,61,0)'],
  ]);
  ctx.fillStyle = isAmber ? PALETTE.lanternGold : PALETTE.lanternCore;
  ctx.beginPath(); ctx.ellipse(p.sx, p.sy, r * 0.45, r * 0.58, 0, 0, Math.PI * 2); ctx.fill();
}

function drawRiverLantern(ctx, rl, cam, time) {
  const p = projectPoint(rl.x, rl.y, rl.z, cam);
  if (!p) return;
  const r = clamp(p.scale * 1.4 * rl.scale, 1.8, 8.2);
  const bob = Math.sin(time * 2.1 + rl.phase) * 1.4;
  const distFade = clamp(1 - (rl.z - cam.z) / PHYSICS.VIEW_DISTANCE_M, 0.18, 1);

  ctx.save();
  // Shimmering vertical golden water reflection streaks
  const refLen = r * 5.2;
  const g = ctx.createLinearGradient(p.sx, p.sy + bob, p.sx, p.sy + bob + refLen);
  g.addColorStop(0, `rgba(255, 224, 148, ${(0.58 * distFade).toFixed(3)})`);
  g.addColorStop(0.5, `rgba(235, 174, 82, ${(0.28 * distFade).toFixed(3)})`);
  g.addColorStop(1, 'rgba(235, 174, 82, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(p.sx - r * 0.65, p.sy + bob, r * 1.3, refLen);

  // Small dark lantern-boat hull silhouette
  if (rl.isBoat && r > 2.4) {
    ctx.fillStyle = '#0c1c22';
    ctx.beginPath();
    ctx.moveTo(p.sx - r * 2.2, p.sy + bob + r * 0.3);
    ctx.lineTo(p.sx + r * 2.2, p.sy + bob + r * 0.3);
    ctx.lineTo(p.sx + r * 1.4, p.sy + bob + r * 1.1);
    ctx.lineTo(p.sx - r * 1.4, p.sy + bob + r * 1.1);
    ctx.closePath();
    ctx.fill();
  }

  radialGlow(ctx, p.sx, p.sy + bob, r * 0.15, r * 3.0, [
    [0, `rgba(255, 242, 202, ${(0.92 * distFade).toFixed(3)})`],
    [1, 'rgba(235, 174, 82, 0)'],
  ]);
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.beginPath(); ctx.arc(p.sx, p.sy + bob, r * 0.56, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawFallingCrate(ctx, c, cam) {
  const p = projectPoint(c.x, c.y, c.z, cam);
  if (!p) return;
  const sz = clamp(p.scale * 1.9, 5, 30);
  ctx.save();
  ctx.translate(p.sx, p.sy);
  ctx.strokeStyle = 'rgba(246, 232, 198, 0.78)'; ctx.lineWidth = Math.max(1.2, sz * 0.14);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(sz * 0.6, -sz * 1.1, -sz * 0.2, -sz * 2.1); ctx.stroke();
  ctx.rotate(c.rot);
  ctx.fillStyle = c.color; ctx.strokeStyle = PALETTE.woodMahogany; ctx.lineWidth = 1.4;
  ctx.fillRect(-sz * 0.5, -sz * 0.5, sz, sz); ctx.strokeRect(-sz * 0.5, -sz * 0.5, sz, sz);
  ctx.fillStyle = c.bandColor; ctx.fillRect(-sz * 0.5, -sz * 0.14, sz, sz * 0.28);
  ctx.restore();
}

function drawLandingLampBeam(ctx, flight, cam) {
  const { plane, metrics } = flight;
  const o = projectPoint(plane.x, plane.y - 0.5, plane.z + 2.5, cam);
  const len = 105 * metrics.lampRange;
  const f = projectPoint(plane.x + Math.sin(plane.yaw) * len, plane.y + Math.sin(plane.pitch - 0.13) * len, plane.z + Math.cos(plane.yaw) * len, cam);
  if (!o || !f) return;
  ctx.save();
  const sp = clamp(82 * metrics.lampRange * (f.scale / 8), 34, 185);
  const g = ctx.createLinearGradient(o.sx, o.sy, f.sx, f.sy);
  g.addColorStop(0, 'rgba(255,244,210,0.32)'); g.addColorStop(0.55, 'rgba(246,224,165,0.11)'); g.addColorStop(1, 'rgba(246,224,165,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(o.sx - 10, o.sy); ctx.lineTo(o.sx + 10, o.sy); ctx.lineTo(f.sx + sp, f.sy); ctx.lineTo(f.sx - sp, f.sy); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, flight, cam) {
  ctx.save();
  for (let i = 0; i < flight.particles.length; i++) {
    const pt = flight.particles[i], p = projectPoint(pt.x, pt.y, pt.z, cam);
    if (!p) continue;
    const t = pt.age / pt.maxAge, r = clamp(pt.size * p.scale * 0.24 * (1 + t * 1.4), 1.5, 22);
    ctx.fillStyle = pt.kind === 'smoke' ? `${PALETTE.smokeDark}${((1 - t) * 0.52).toFixed(3)})` : `rgba(255,232,168,${((1 - t) * 0.92).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(p.sx, p.sy, pt.kind === 'smoke' ? r : r * 0.65, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ============================================================================
// HERO AIRCRAFT — Larger, richly detailed vintage biplane / courier airframe
// ============================================================================
function drawHeroAircraft(ctx, flight, cam) {
  const { plane, aircraft, bays, metrics } = flight;
  if (!projectPoint(plane.x, plane.y, plane.z, cam)) return;

  const s = clamp(cam.w / 1280, 0.74, 1.28);
  const halfSpan = aircraft.wingSpanPx * s * 0.69; // Larger, unmistakable hero biplane (~272px span on 1280w)
  const ax = cam.w * 0.5 + plane.roll * 26 * s;
  const ay = cam.h * 0.625 + metrics.gearSag * 15 * s + (-plane.pitch * 34 * s + metrics.trimAngleDeg * 1.1) * 0.34;
  const flexDroop = (plane.wingFlex * 21 - (plane.gLoad - 1) * 15) * s;

  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(plane.roll * 0.74 + (plane.damage.rightWing - plane.damage.leftWing) * 0.12);

  // Soft ground shadow on approach/takeoff
  const agl = Math.max(0, plane.y - flight.world.terrainHeight(plane.x, plane.z) - 1.8);
  if (agl < 34) {
    ctx.fillStyle = `rgba(4, 14, 18, ${((1 - agl / 34) * 0.44).toFixed(3)})`;
    ctx.beginPath(); ctx.ellipse(0, 34 + agl * 1.7, halfSpan * 0.74, 13, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Forward spinning prop blur disc (visible behind/around nose and inner wing gap)
  drawPropBlurBackdrop(ctx, aircraft, plane, halfSpan, flexDroop, s);

  // Undercarriage V-struts, axle & spoked rubber tires (when gear DOWN)
  if (plane.gear) {
    const gh = (34 - metrics.gearSag * 7) * s, gx = 34 * s;
    // Diagonal shock struts + cross-axle
    ctx.strokeStyle = PALETTE.brassDark; ctx.lineWidth = 3.8 * s;
    ctx.beginPath();
    ctx.moveTo(-14 * s, 9 * s); ctx.lineTo(-gx, gh);
    ctx.moveTo(14 * s, 9 * s); ctx.lineTo(gx, gh);
    ctx.moveTo(-gx - 3 * s, gh - 2 * s); ctx.lineTo(gx + 3 * s, gh - 2 * s);
    ctx.stroke();
    // Inner cross-bracing cables
    ctx.strokeStyle = 'rgba(226, 187, 124, 0.55)'; ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(-13 * s, 11 * s); ctx.lineTo(gx * 0.85, gh - 2 * s);
    ctx.moveTo(13 * s, 11 * s); ctx.lineTo(-gx * 0.85, gh - 2 * s);
    ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#151c20';
      ctx.beginPath(); ctx.ellipse(side * gx, gh + 4 * s, 8.2 * s, 12.0 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2d3a40'; ctx.lineWidth = 1.4 * s; ctx.stroke();
      ctx.fillStyle = PALETTE.brassMid;
      ctx.beginPath(); ctx.arc(side * gx, gh + 4 * s, 3.8 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.brassBright;
      ctx.beginPath(); ctx.arc(side * gx, gh + 4 * s, 1.5 * s, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Visibly lashed wing & belly crates with leather straps and brass buckles
  drawAircraftMountedCrates(ctx, aircraft, bays, halfSpan, flexDroop, s);

  // Detailed biplane/parasol/monoplane wings with N-struts, cross-bracing wires & flaps
  drawWingsAndFlaps(ctx, aircraft, plane, halfSpan, flexDroop, s);

  // Twin engine nacelles (for twins) or cowling detail + exhaust manifold glow & puffs
  drawEngineCowlingAndExhaust(ctx, aircraft, plane, halfSpan, flexDroop, flight.time, s);

  // Tapered wooden fuselage, open cockpit with pilot scarf, detailed tailplane & rudder
  drawFuselageAndTail(ctx, aircraft, plane, metrics, flight.time, s);

  // Crisp navigation lights (port red, starboard green, warm tail beacon & headlamps)
  if (plane.lamps) {
    const upperTipY = (aircraft.wingStyle === 'biplane' || aircraft.wingStyle === 'parasol' ? -19 : -8) * s + flexDroop;
    drawGlowDot(ctx, -halfSpan + 3 * s, upperTipY, 5.4 * s, '#e25444');
    drawGlowDot(ctx, halfSpan - 3 * s, upperTipY, 5.4 * s, '#5cd097');
    // Warm underwing brass landing headlamps
    drawGlowDot(ctx, -halfSpan * 0.24, 11 * s + flexDroop * 0.06, 4.2 * s, PALETTE.lanternCore);
    drawGlowDot(ctx, halfSpan * 0.24, 11 * s + flexDroop * 0.06, 4.2 * s, PALETTE.lanternCore);
    // White rudder tail beacon
    const tailY = -14 * s - plane.pitch * 22 * s + metrics.trimAngleDeg * 0.85 * s;
    drawGlowDot(ctx, 0, tailY - 26 * s, 3.8 * s, '#fff7e0');
  }
  ctx.restore();
}

function drawPropBlurBackdrop(ctx, aircraft, plane, halfSpan, flexDroop, s) {
  const engines = aircraft.engineCount === 2
    ? [[-halfSpan * 0.34, -4 * s + flexDroop * 0.12], [halfSpan * 0.34, -4 * s + flexDroop * 0.12]]
    : [[0, -4 * s]];
  const pr = (aircraft.engineCount === 2 ? 26 : 34) * s;
  const spinAlpha = clamp(0.22 + plane.throttle * 0.34, 0.2, 0.58);

  engines.forEach(([x, y], i) => {
    const ang = plane.propAngle + i * 1.3;
    ctx.save();
    // Translucent spinning propeller blur disc
    const disc = ctx.createRadialGradient(x, y, pr * 0.18, x, y, pr);
    disc.addColorStop(0, 'rgba(255, 240, 200, 0.04)');
    disc.addColorStop(0.68, `rgba(246, 224, 174, ${(spinAlpha * 0.30).toFixed(3)})`);
    disc.addColorStop(0.92, `rgba(255, 238, 192, ${(spinAlpha * 0.56).toFixed(3)})`);
    disc.addColorStop(1, 'rgba(235, 184, 101, 0)');
    ctx.fillStyle = disc;
    ctx.beginPath(); ctx.arc(x, y, pr, 0, Math.PI * 2); ctx.fill();

    // Sweeping motion-blur blade wedges
    for (let b = 0; b < 2; b++) {
      const a0 = ang + b * Math.PI;
      ctx.fillStyle = `rgba(248, 228, 182, ${(spinAlpha * 0.36).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, pr * 0.96, a0 - 0.22, a0 + 0.22);
      ctx.closePath();
      ctx.fill();
    }

    // Outer tip track ring (brass/cream prop tips)
    ctx.strokeStyle = `rgba(248, 218, 146, ${(spinAlpha * 0.62).toFixed(3)})`;
    ctx.lineWidth = 2.0 * s;
    ctx.beginPath(); ctx.arc(x, y, pr * 0.95, 0, Math.PI * 2); ctx.stroke();

    // Crisp blade streak
    ctx.strokeStyle = `rgba(232, 198, 140, ${(spinAlpha * 0.72).toFixed(3)})`;
    ctx.lineWidth = 3.0 * s;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(ang) * pr * 0.96, y - Math.sin(ang) * pr * 0.96);
    ctx.lineTo(x + Math.cos(ang) * pr * 0.96, y + Math.sin(ang) * pr * 0.96);
    ctx.stroke();
    ctx.restore();
  });
}

function drawAircraftMountedCrates(ctx, aircraft, bays, halfSpan, flexDroop, s) {
  const wingBaseY = aircraft.wingStyle === 'biplane' ? 9 * s
    : aircraft.wingStyle === 'low' ? 6 * s
    : -9 * s;
  const flexMul = aircraft.wingStyle === 'biplane' ? 0.88 : 1.0;
  for (let i = 0; i < bays.length; i++) {
    const b = bays[i];
    const x = b.vx * halfSpan * 1.44;
    const f = Math.abs(x) / Math.max(1, halfSpan);
    const lowerWingY = wingBaseY + flexDroop * flexMul * f * f;
    const y = b.side === 'C' ? (17 + (b.vy - 0.15) * 26) * s : lowerWingY + 13 * s;

    if (!b.crate) {
      // Empty brass cargo rack cradle
      ctx.strokeStyle = 'rgba(214, 166, 98, 0.58)'; ctx.lineWidth = 1.5 * s;
      ctx.strokeRect(x - 9 * s, y - 4 * s, 18 * s, 8 * s);
      ctx.beginPath();
      ctx.moveTo(x - 7 * s, lowerWingY); ctx.lineTo(x - 7 * s, y - 4 * s);
      ctx.moveTo(x + 7 * s, lowerWingY); ctx.lineTo(x + 7 * s, y - 4 * s);
      ctx.stroke();
      continue;
    }

    const c = b.crate;
    const cw = clamp(19 + c.massKg * 0.105, 21, 35) * s;
    const ch = clamp(14 + c.massKg * 0.068, 16, 25) * s;

    // Underwing hanger brackets
    ctx.strokeStyle = PALETTE.brassMid; ctx.lineWidth = 2.0 * s;
    ctx.beginPath();
    ctx.moveTo(x - cw * 0.36, lowerWingY - 2 * s); ctx.lineTo(x - cw * 0.36, y - ch * 0.36);
    ctx.moveTo(x + cw * 0.36, lowerWingY - 2 * s); ctx.lineTo(x + cw * 0.36, y - ch * 0.36);
    ctx.stroke();

    // Crate body with wood bevel & subtle underside shade
    ctx.fillStyle = c.color;
    ctx.strokeStyle = PALETTE.woodMahogany;
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.roundRect(x - cw * 0.5, y - ch * 0.42, cw, ch, 2.4 * s);
    ctx.fill();
    ctx.stroke();

    // Horizontal cargo plank seam & colored manifest band
    ctx.fillStyle = c.bandColor;
    ctx.fillRect(x - cw * 0.48, y - ch * 0.08, cw * 0.96, ch * 0.28);

    // Bold leather lashing straps + brass buckles wrapping visibly around crate!
    ctx.strokeStyle = '#3d2210';
    ctx.lineWidth = 2.3 * s;
    ctx.beginPath();
    ctx.moveTo(x - cw * 0.32, lowerWingY - 1 * s); ctx.lineTo(x - cw * 0.32, y + ch * 0.58);
    ctx.moveTo(x + cw * 0.32, lowerWingY - 1 * s); ctx.lineTo(x + cw * 0.32, y + ch * 0.58);
    ctx.stroke();
    // Brass buckle clasps on straps
    ctx.fillStyle = PALETTE.brassBright;
    ctx.fillRect(x - cw * 0.32 - 2.2 * s, y - ch * 0.24, 4.4 * s, 3.6 * s);
    ctx.fillRect(x + cw * 0.32 - 2.2 * s, y - ch * 0.24, 4.4 * s, 3.6 * s);

    // Crisp cargo stencil code
    ctx.fillStyle = PALETTE.inkDark;
    ctx.font = `bold ${Math.round(8.2 * s)}px "Consolas", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.short, x, y + ch * 0.08);

    if (c.damaged) {
      ctx.strokeStyle = PALETTE.crimsonBright; ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      ctx.moveTo(x - cw * 0.32, y - ch * 0.28); ctx.lineTo(x + cw * 0.32, y + ch * 0.38);
      ctx.moveTo(x + cw * 0.32, y - ch * 0.28); ctx.lineTo(x - cw * 0.32, y + ch * 0.38);
      ctx.stroke();
    }
  }
}

function drawWingsAndFlaps(ctx, aircraft, plane, halfSpan, flexDroop, s) {
  const chord = 20 * s;

  const drawWingSurface = (yOff, mul, col, isUpper) => {
    const hs = halfSpan * mul;
    const tipY = yOff + flexDroop * mul;
    ctx.fillStyle = col;
    ctx.strokeStyle = PALETTE.woodMahogany;
    ctx.lineWidth = 2.0 * s;
    ctx.beginPath();
    ctx.moveTo(0, yOff - chord * 0.48);
    ctx.quadraticCurveTo(-hs * 0.55, yOff - chord * 0.44 + flexDroop * mul * 0.28, -hs, tipY - chord * 0.26);
    ctx.quadraticCurveTo(-hs - 4 * s, tipY, -hs + 3 * s, tipY + chord * 0.30);
    ctx.quadraticCurveTo(-hs * 0.55, yOff + chord * 0.36 + flexDroop * mul * 0.28, 0, yOff + chord * 0.38);
    ctx.quadraticCurveTo(hs * 0.55, yOff + chord * 0.36 + flexDroop * mul * 0.28, hs - 3 * s, tipY + chord * 0.30);
    ctx.quadraticCurveTo(hs + 4 * s, tipY, hs, tipY - chord * 0.26);
    ctx.quadraticCurveTo(hs * 0.55, yOff - chord * 0.44 + flexDroop * mul * 0.28, 0, yOff - chord * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Moonlit top leading-edge highlight strip on upper wing
    if (isUpper) {
      ctx.strokeStyle = 'rgba(255, 248, 224, 0.58)';
      ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      ctx.moveTo(-hs * 0.94, tipY - chord * 0.22);
      ctx.quadraticCurveTo(0, yOff - chord * 0.46, hs * 0.94, tipY - chord * 0.22);
      ctx.stroke();
    }

    // Courier wingtip crimson & brass stripes
    for (const side of [-1, 1]) {
      const sx = side * hs * 0.80;
      const f = Math.abs(sx) / hs;
      const sy = yOff + flexDroop * mul * f * f;
      ctx.fillStyle = PALETTE.crimsonAlert;
      ctx.fillRect(sx - 4.5 * s, sy - chord * 0.34, 9 * s, chord * 0.62);
      ctx.fillStyle = PALETTE.brassBright;
      ctx.fillRect(sx - 1.5 * s, sy - chord * 0.34, 3 * s, chord * 0.62);
    }

    // Stitched canvas wing ribs
    ctx.strokeStyle = 'rgba(92, 52, 29, 0.32)';
    ctx.lineWidth = 1.1 * s;
    for (let r = -8; r <= 8; r++) {
      if (r === 0) continue;
      const rx = (r / 9) * hs;
      const f = Math.abs(rx) / hs;
      const ry = yOff + flexDroop * mul * f * f;
      ctx.beginPath();
      ctx.moveTo(rx, ry - chord * 0.36);
      ctx.lineTo(rx, ry + chord * 0.29);
      ctx.stroke();
    }
  };

  if (aircraft.wingStyle === 'biplane') {
    const lowY = 9 * s, upY = -19 * s;
    // Lower wing
    drawWingSurface(lowY, 0.88, PALETTE.fabricShade, false);

    // Fine steel X-bracing rigging wires between inner & outer bay struts
    const bayPairs = [[-0.66, -0.34], [0.34, 0.66], [-0.34, -0.11], [0.11, 0.34]];
    ctx.strokeStyle = 'rgba(232, 212, 174, 0.42)';
    ctx.lineWidth = 1.0 * s;
    for (const [fA, fB] of bayPairs) {
      const xA = halfSpan * fA, xB = halfSpan * fB;
      const yAL = lowY + flexDroop * 0.88 * fA * fA, yAU = upY + flexDroop * fA * fA;
      const yBL = lowY + flexDroop * 0.88 * fB * fB, yBU = upY + flexDroop * fB * fB;
      ctx.beginPath();
      ctx.moveTo(xA, yAL); ctx.lineTo(xB, yBU);
      ctx.moveTo(xA, yAU); ctx.lineTo(xB, yBL);
      ctx.stroke();
    }

    // Sturdy spruce interplane struts + center cabane N-struts with brass fittings
    ctx.strokeStyle = PALETTE.woodCedar;
    ctx.lineWidth = 3.0 * s;
    for (const f of [-0.66, -0.34, 0.34, 0.66]) {
      const sx = halfSpan * f;
      const dL = flexDroop * 0.88 * f * f;
      const dU = flexDroop * f * f;
      ctx.beginPath(); ctx.moveTo(sx, lowY + dL); ctx.lineTo(sx, upY + dU); ctx.stroke();
      // Brass strut sockets
      ctx.fillStyle = PALETTE.brassBright;
      ctx.fillRect(sx - 2.2 * s, lowY + dL - 3 * s, 4.4 * s, 3.5 * s);
      ctx.fillRect(sx - 2.2 * s, upY + dU, 4.4 * s, 3.5 * s);
    }
    // Center cabane struts from fuselage up to upper wing
    ctx.strokeStyle = PALETTE.brassDark; ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    ctx.moveTo(-11 * s, -4 * s); ctx.lineTo(-16 * s, upY + 2 * s);
    ctx.moveTo(11 * s, -4 * s); ctx.lineTo(16 * s, upY + 2 * s);
    ctx.stroke();

    // Upper wing
    drawWingSurface(upY, 1.0, PALETTE.fabricCream, true);
  } else if (aircraft.wingStyle === 'parasol') {
    ctx.strokeStyle = PALETTE.brassDark; ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(-12 * s, 0); ctx.lineTo(-22 * s, -18 * s);
    ctx.moveTo(12 * s, 0); ctx.lineTo(22 * s, -18 * s);
    ctx.moveTo(-22 * s, 2 * s); ctx.lineTo(-halfSpan * 0.45, -18 * s + flexDroop * 0.2);
    ctx.moveTo(22 * s, 2 * s); ctx.lineTo(halfSpan * 0.45, -18 * s + flexDroop * 0.2);
    ctx.stroke();
    drawWingSurface(-18 * s, 1.0, PALETTE.fabricCream, true);
  } else {
    drawWingSurface((aircraft.wingStyle === 'low' ? 6 : -9) * s, 1.0, PALETTE.fabricCream, true);
  }

  // Deployed flaps with hinge ticks
  if (plane.flaps > 0) {
    const fDrop = (plane.flaps === 2 ? 11 : 6) * s;
    const yBase = (aircraft.wingStyle === 'biplane' || aircraft.wingStyle === 'parasol' ? -12 : -3) * s;
    ctx.fillStyle = PALETTE.brassMid; ctx.strokeStyle = PALETTE.copperDeep; ctx.lineWidth = 1.4 * s;
    for (const side of [-1, 1]) {
      const fx = side > 0 ? 22 * s : -halfSpan * 0.54;
      const fw = halfSpan * 0.54 - 22 * s;
      ctx.fillRect(fx, yBase + 4 * s, fw, fDrop);
      ctx.strokeRect(fx, yBase + 4 * s, fw, fDrop);
    }
  }

  // Torn wing fabric & exposed wooden spars on damaged wing
  for (const [side, dmg] of [[-1, plane.damage.leftWing], [1, plane.damage.rightWing]]) {
    if (dmg < 0.14) continue;
    const dx = side * halfSpan * 0.54;
    const dy = (aircraft.wingStyle === 'biplane' ? -19 : -9) * s + flexDroop * 0.3;
    ctx.fillStyle = '#181c1a';
    ctx.beginPath();
    ctx.moveTo(dx - 13 * s, dy - 5 * s);
    ctx.lineTo(dx + 5 * s, dy - 8 * s);
    ctx.lineTo(dx + 14 * s * dmg, dy + 6 * s);
    ctx.lineTo(dx - 7 * s, dy + 7 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.woodCedar; ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(dx - 10 * s, dy - 2 * s); ctx.lineTo(dx + 10 * s, dy + 1 * s);
    ctx.moveTo(dx - 8 * s, dy + 3 * s); ctx.lineTo(dx + 8 * s, dy + 4 * s);
    ctx.stroke();
  }
}

function drawEngineCowlingAndExhaust(ctx, aircraft, plane, halfSpan, flexDroop, time, s) {
  const engines = aircraft.engineCount === 2
    ? [[-halfSpan * 0.34, -4 * s + flexDroop * 0.12], [halfSpan * 0.34, -4 * s + flexDroop * 0.12]]
    : [[0, -2 * s]];

  engines.forEach(([x, y], idx) => {
    // Translucent exhaust puffs streaming gently aft from twin side manifolds
    if (!plane.crashed && plane.throttle > 0.12) {
      const puffAlphaBase = clamp(0.18 + plane.throttle * 0.24, 0.15, 0.42);
      for (const side of [-1, 1]) {
        // Warm manifold ember tip
        const mx = x + side * 12.5 * s, my = y + 2 * s;
        radialGlow(ctx, mx, my, 0.8, 5.2 * s, [
          [0, 'rgba(255, 194, 108, 0.72)'],
          [1, 'rgba(217, 108, 42, 0)'],
        ]);
        for (let k = 0; k < 4; k++) {
          const phase = ((time * 3.8 + k * 0.25 + idx * 0.5 + (side > 0 ? 0.12 : 0)) % 1);
          const px = mx + side * (5 + phase * 18) * s + Math.sin(phase * 6 + k) * 2.5 * s;
          const py = my + (3 + phase * 16) * s - plane.pitch * 12 * phase * s;
          const pr = (3.4 + phase * 7.8) * s;
          const pa = puffAlphaBase * (1 - phase) * (0.65 + 0.35 * Math.sin(phase * Math.PI));
          ctx.fillStyle = `rgba(214, 224, 220, ${pa.toFixed(3)})`;
          ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // Twin nacelle cowlings for twin-engine craft
    if (aircraft.engineCount === 2) {
      ctx.fillStyle = PALETTE.brassDark; ctx.strokeStyle = PALETTE.brassBright; ctx.lineWidth = 1.6 * s;
      ctx.beginPath(); ctx.arc(x, y, 10 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = PALETTE.brassBright; ctx.beginPath(); ctx.arc(x, y, 3.2 * s, 0, Math.PI * 2); ctx.fill();
    }
  });
}

function drawFuselageAndTail(ctx, aircraft, plane, metrics, time, s) {
  // Fuselage hull (layered mahogany-and-cream rounded rear fuselage)
  const hullGrad = ctx.createLinearGradient(-16 * s, -12 * s, 16 * s, 16 * s);
  hullGrad.addColorStop(0, '#a36538');
  hullGrad.addColorStop(0.55, PALETTE.woodCedar);
  hullGrad.addColorStop(1, '#4d2914');
  ctx.fillStyle = hullGrad;
  ctx.strokeStyle = PALETTE.woodMahogany;
  ctx.lineWidth = 2.0 * s;
  ctx.beginPath();
  ctx.ellipse(0, 2 * s, 16 * s, 17 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Brass cowling ring & dorsal seam lines
  ctx.strokeStyle = PALETTE.brassMid; ctx.lineWidth = 1.6 * s;
  ctx.beginPath(); ctx.arc(0, 2 * s, 13.5 * s, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();

  // Warm-lit open cockpit coaming, leather rim, windscreen & pilot with fluttering scarf
  ctx.fillStyle = '#2c180c';
  ctx.beginPath(); ctx.ellipse(0, -10 * s, 10.5 * s, 7.5 * s, 0, Math.PI, Math.PI * 2); ctx.fill();
  const cg = ctx.createRadialGradient(0, -11 * s, 1, 0, -10 * s, 11 * s);
  cg.addColorStop(0, PALETTE.lanternCore);
  cg.addColorStop(0.6, PALETTE.lanternAmber);
  cg.addColorStop(1, '#4a2912');
  ctx.fillStyle = cg;
  ctx.strokeStyle = PALETTE.brassBright; ctx.lineWidth = 1.4 * s;
  ctx.beginPath(); ctx.arc(0, -9.5 * s, 8.8 * s, Math.PI, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Pilot silhouette & fluttering cream silk courier scarf
  ctx.fillStyle = '#1d2224';
  ctx.beginPath(); ctx.arc(0, -14 * s, 4.2 * s, 0, Math.PI * 2); ctx.fill();
  const scarfWave = Math.sin(time * 12) * 3.2 * s;
  ctx.strokeStyle = PALETTE.lanternCore; ctx.lineWidth = 2.4 * s; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2 * s, -11.5 * s);
  ctx.quadraticCurveTo(10 * s, -13 * s + scarfWave * 0.5, 17 * s, -9 * s + scarfWave);
  ctx.stroke();

  // Tailplane & vertical fin/rudder
  const tailY = -14 * s - plane.pitch * 22 * s + metrics.trimAngleDeg * 0.85 * s;
  if (aircraft.tailStyle === 'twinboom') {
    ctx.fillStyle = PALETTE.fabricShade; ctx.strokeStyle = PALETTE.woodMahogany; ctx.lineWidth = 1.6 * s;
    for (const side of [-1, 1]) {
      ctx.fillRect(side * 42 * s - 3.5 * s, tailY - 17 * s, 7 * s, 24 * s);
      ctx.strokeRect(side * 42 * s - 3.5 * s, tailY - 17 * s, 7 * s, 24 * s);
    }
    ctx.fillStyle = PALETTE.fabricCream;
    ctx.fillRect(-43 * s, tailY - 3.5 * s, 86 * s, 7.5 * s);
    ctx.strokeRect(-43 * s, tailY - 3.5 * s, 86 * s, 7.5 * s);
  } else {
    // Horizontal stabilizer + elevator hinge line
    ctx.fillStyle = PALETTE.fabricCream; ctx.strokeStyle = PALETTE.woodMahogany; ctx.lineWidth = 1.7 * s;
    ctx.beginPath();
    ctx.roundRect(-45 * s, tailY - 4 * s, 90 * s, 8.2 * s, 3 * s);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(92, 52, 29, 0.45)'; ctx.lineWidth = 1.0 * s;
    ctx.beginPath(); ctx.moveTo(-42 * s, tailY + 0.5 * s); ctx.lineTo(42 * s, tailY + 0.5 * s); ctx.stroke();

    // Articulated trim tab reacting to load trim
    ctx.fillStyle = PALETTE.crimsonBright;
    ctx.fillRect(12 * s, tailY + 2.5 * s + clamp(metrics.trimAngleDeg * 0.35, -2.5, 2.5) * s, 17 * s, 3.6 * s);

    // Sculpted vertical fin + rudder with courier stripe
    ctx.fillStyle = PALETTE.fabricCream; ctx.strokeStyle = PALETTE.woodMahogany; ctx.lineWidth = 1.7 * s;
    ctx.beginPath();
    ctx.moveTo(-4.2 * s, tailY + 3 * s);
    ctx.quadraticCurveTo(-4 * s, tailY - 18 * s, 0, tailY - 27 * s);
    ctx.quadraticCurveTo(4 * s, tailY - 18 * s, 4.2 * s, tailY + 3 * s);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Crimson/brass rudder accent stripe
    ctx.fillStyle = PALETTE.crimsonAlert;
    ctx.fillRect(-2.4 * s, tailY - 17 * s, 4.8 * s, 4.2 * s);
    ctx.fillStyle = PALETTE.brassBright;
    ctx.fillRect(-2.4 * s, tailY - 12.8 * s, 4.8 * s, 2.0 * s);
  }

  // Tail skid / rear fuselage brass cap
  ctx.fillStyle = PALETTE.brassMid;
  ctx.beginPath(); ctx.arc(0, 14 * s, 3.4 * s, 0, Math.PI * 2); ctx.fill();

  if (plane.airbrake) {
    ctx.fillStyle = PALETTE.crimsonAlert; ctx.strokeStyle = PALETTE.brassBright; ctx.lineWidth = 1.4 * s;
    ctx.fillRect(-19 * s, -22 * s, 38 * s, 8 * s); ctx.strokeRect(-19 * s, -22 * s, 38 * s, 8 * s);
  }
}

function drawGlowDot(ctx, x, y, r, color) {
  radialGlow(ctx, x, y, r * 0.2, r * 3.1, [[0, color], [1, 'rgba(0,0,0,0)']]);
  ctx.fillStyle = PALETTE.lanternCore; ctx.beginPath(); ctx.arc(x, y, r * 0.46, 0, Math.PI * 2); ctx.fill();
}

function drawWeatherOverlay(ctx, world, season, w, h, time, crosswind) {
  const list = world.weatherParticles, pType = season.precip;
  ctx.save();
  if (pType === 'rain') {
    ctx.strokeStyle = 'rgba(182, 212, 218, 0.28)'; ctx.lineWidth = 1.1; ctx.beginPath();
    for (let i = 0; i < list.length; i++) {
      const p = list[i], x = p.x * w, y = p.y * h;
      ctx.moveTo(x, y); ctx.lineTo(x + crosswind * 0.7 + 4, y + 18 * p.size);
    }
    ctx.stroke();
  } else if (pType === 'snow') {
    ctx.fillStyle = 'rgba(232, 242, 244, 0.55)';
    for (let i = 0; i < list.length; i++) { ctx.beginPath(); ctx.arc(list[i].x * w, list[i].y * h, list[i].size * 1.4, 0, Math.PI * 2); ctx.fill(); }
  } else if (pType === 'embers') {
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      ctx.fillStyle = `rgba(248, 212, 136, ${(0.28 + 0.38 * Math.sin(time * 2.4 + p.phase)).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(p.x * w, p.y * h, p.size * 1.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (pType === 'mist') {
    ctx.fillStyle = 'rgba(148, 198, 202, 0.06)';
    for (let i = 0; i < list.length; i++) { ctx.beginPath(); ctx.ellipse(list[i].x * w, list[i].y * h, 65 * list[i].size, 18 * list[i].size, 0, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}

function drawAtmosphereFinish(ctx, flight, w, h) {
  ctx.save();
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.38, w * 0.5, h * 0.5, Math.max(w, h) * 0.74);
  vig.addColorStop(0, 'rgba(6, 22, 28, 0)'); vig.addColorStop(1, 'rgba(4, 15, 20, 0.34)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, w, h);
  if (flight.damageFlash > 0.02) { ctx.fillStyle = `rgba(157, 50, 40, ${(flight.damageFlash * 0.28).toFixed(3)})`; ctx.fillRect(0, 0, w, h); }
  if (flight.gateFlash > 0.02) { ctx.fillStyle = `rgba(246, 220, 152, ${(flight.gateFlash * 0.12).toFixed(3)})`; ctx.fillRect(0, 0, w, h); }
  ctx.restore();
}
