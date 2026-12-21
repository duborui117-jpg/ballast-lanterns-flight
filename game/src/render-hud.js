// Ballast & Lanterns — Four-edge rice-paper & brass cockpit HUD, shared UI primitives, and mid-route Decision Card.

import { FONTS, HUD_LAYOUT, PALETTE, PHYSICS, TOTALS, clamp, lerp } from './config.js';
import { getCatalogStats } from './missions.js';

export function rrect(ctx, x, y, w, h, r, fill, stroke, lw = 1.4) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

export function txt(ctx, text, x, y, font, color, align = 'left', baseline = 'top', maxW) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (maxW !== undefined) ctx.fillText(text, x, y, maxW);
  else ctx.fillText(text, x, y);
}

export function drawPaperPanel(ctx, x, y, w, h, opts = {}) {
  const { radius = 7, fill = PALETTE.paperBase, border = PALETTE.brassMid, stitch = true, rivets = true, shadow = true } = opts;
  ctx.save();
  if (shadow) rrect(ctx, x + 2, y + 3, w, h, radius, 'rgba(4, 14, 18, 0.42)');
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, fill);
  grad.addColorStop(1, opts.fillBottom || PALETTE.paperWarm);
  rrect(ctx, x, y, w, h, radius, grad, border, 2);

  if (stitch && w > 28 && h > 24) {
    ctx.setLineDash([4, 3]);
    rrect(ctx, x + 4.5, y + 4.5, w - 9, h - 9, Math.max(2, radius - 3), null, 'rgba(125, 93, 54, 0.45)', 1);
    ctx.setLineDash([]);
  }
  if (rivets && w > 36 && h > 30) {
    const o = 8.5;
    for (const [rx, ry] of [[x + o, y + o], [x + w - o, y + o], [x + o, y + h - o], [x + w - o, y + h - o]]) {
      ctx.fillStyle = PALETTE.rivetShadow;
      ctx.beginPath(); ctx.arc(rx + 0.5, ry + 0.6, 2.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.brassBright;
      ctx.beginPath(); ctx.arc(rx, ry, 2.0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawBrassButton(ctx, input, id, x, y, w, h, label, onClick, opts = {}) {
  const { active = false, primary = false, disabled = false, sub = null, fontSize = 13 } = opts;
  const hover = !disabled && input && input.isHover(id);
  if (input && !disabled && onClick) input.addHit(id, x, y, w, h, onClick);

  ctx.save();
  let top = PALETTE.paperWarm, bot = PALETTE.paperShade, col = PALETTE.inkDark, brd = PALETTE.brassMid;
  if (primary) {
    top = hover ? '#cf9854' : '#b87d3a'; bot = hover ? '#9f692b' : '#85531f';
    col = PALETTE.lanternCore; brd = PALETTE.brassBright;
  } else if (active) {
    top = '#29575f'; bot = '#193b42'; col = PALETTE.lanternCore; brd = PALETTE.brassBright;
  } else if (hover) {
    top = '#f7eed8'; bot = '#eadbb7'; brd = PALETTE.brassDark;
  }
  if (disabled) ctx.globalAlpha = 0.5;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, top); grad.addColorStop(1, bot);
  rrect(ctx, x, y, w, h, 5, grad, brd, primary || active ? 2 : 1.4);

  txt(ctx, label, x + w * 0.5, sub ? y + h * 0.37 : y + h * 0.52, `bold ${fontSize}px ${FONTS.ui}`, col, 'center', 'middle');
  if (sub) txt(ctx, sub, x + w * 0.5, y + h * 0.74, `10px ${FONTS.mono}`, primary || active ? PALETTE.lanternCream : PALETTE.inkMuted, 'center', 'middle');
  ctx.restore();
}

export function renderFlightHud(ctx, flight, profile, w, h, input, onAction) {
  const pad = HUD_LAYOUT.PAD;
  const topH = HUD_LAYOUT.TOP_H;
  const botH = HUD_LAYOUT.BOTTOM_H;
  const leftW = clamp(Math.round(w * 0.156), 186, 206);
  const rightW = clamp(Math.round(w * 0.175), 208, 232);
  const sideTop = pad + topH + 8;
  const sideH = h - sideTop - botH - pad - 8;

  drawTopBar(ctx, flight, profile, pad, pad, w - pad * 2, topH);
  drawLeftInstrumentStack(ctx, flight, pad, sideTop, leftW, sideH);
  drawRightCargoAndDamage(ctx, flight, w - pad - rightW, sideTop, rightW, sideH, input, onAction);
  drawBottomStrip(ctx, flight, profile, pad, h - pad - botH, w - pad * 2, botH, input, onAction);
  drawCenterBannersAndToasts(ctx, flight, leftW + pad + 12, sideTop + 6, w - leftW - rightW - pad * 2 - 24);
}

function drawTopBar(ctx, flight, profile, x, y, w, h) {
  drawPaperPanel(ctx, x, y, w, h, { radius: 8 });
  const { sortie } = flight;
  const stats = getCatalogStats(profile);

  ctx.save();
  txt(ctx, sortie.route.name, x + 16, y + 10, `bold 16px ${FONTS.display}`, PALETTE.inkDark);
  txt(ctx, `SORTIE #${sortie.sortieNumber}/720 · ${sortie.code}`, x + 16, y + 31, `bold 11px ${FONTS.mono}`, PALETTE.brassDark);
  txt(ctx, `${sortie.season.name}  ·  ${sortie.contract.name}`, x + 16, y + 48, `11px ${FONTS.ui}`, PALETTE.inkMid);

  const ribX = x + Math.max(245, w * 0.235);
  const ribW = Math.max(260, w * 0.44);
  const ribY = y + 37;
  const totalZ = sortie.runwayZ + sortie.runwayLen * 0.45;
  const planeFrac = clamp(flight.plane.z / Math.max(1, totalZ), 0, 1);

  ctx.strokeStyle = PALETTE.paperBorder; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(ribX, ribY); ctx.lineTo(ribX + ribW, ribY); ctx.stroke();
  ctx.strokeStyle = PALETTE.sageOk; ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.moveTo(ribX, ribY); ctx.lineTo(ribX + ribW * planeFrac, ribY); ctx.stroke();

  // Mid-route decision diamond
  const decX = ribX + ribW * clamp(sortie.decisionZ / totalZ, 0, 1);
  ctx.fillStyle = flight.decisionChoice ? PALETTE.sageOk : PALETTE.ochreWarn;
  ctx.beginPath(); ctx.moveTo(decX, ribY - 7); ctx.lineTo(decX + 6, ribY); ctx.lineTo(decX, ribY + 7); ctx.lineTo(decX - 6, ribY); ctx.closePath(); ctx.fill();

  for (let i = 0; i < sortie.gates.length; i++) {
    const g = sortie.gates[i];
    const gx = ribX + ribW * clamp(g.z / totalZ, 0, 1);
    ctx.fillStyle = g.passed ? PALETTE.sageOk : g.missed ? PALETTE.crimsonAlert : g.isBonus ? PALETTE.ochreWarn : PALETTE.brassMid;
    ctx.beginPath(); ctx.arc(gx, ribY, g.isBonus ? 4.2 : 3.2, 0, Math.PI * 2); ctx.fill();
  }

  ctx.fillStyle = PALETTE.inkDark; ctx.fillRect(ribX + ribW - 8, ribY - 4, 12, 8);
  ctx.fillStyle = PALETTE.lanternGold; ctx.fillRect(ribX + ribW - 6, ribY - 1, 8, 2);

  const px = ribX + ribW * planeFrac;
  ctx.fillStyle = PALETTE.crimsonAlert;
  ctx.beginPath(); ctx.moveTo(px + 7, ribY); ctx.lineTo(px - 5, ribY - 5); ctx.lineTo(px - 3, ribY); ctx.lineTo(px - 5, ribY + 5); ctx.closePath(); ctx.fill();

  const distToStrip = Math.max(0, Math.round(sortie.runwayZ - flight.plane.z));
  txt(ctx, `GATES ${flight.gatesPassed}/${sortie.gates.length}  ·  STREAK ×${flight.streak}`, ribX, y + 12, `bold 11px ${FONTS.mono}`, PALETTE.inkDark);
  txt(ctx, distToStrip > 0 ? `STRIP ${distToStrip}m AHEAD` : 'ON ARRIVAL STRIP', ribX + ribW, y + 12, `bold 11px ${FONTS.mono}`, distToStrip < 700 ? PALETTE.sageOk : PALETTE.inkMid, 'right');
  txt(ctx, `WIND ${flight.windNow.wx >= 0 ? 'R' : 'L'} ${Math.abs(Math.round(flight.windNow.wx))}kt · AIR ρ ${sortie.airDensity.toFixed(2)}`, ribX, y + 51, `10px ${FONTS.mono}`, PALETTE.inkMuted);
  txt(ctx, `SCORE ${flight.score.toLocaleString('en-US')} pts`, ribX + ribW, y + 51, `10px ${FONTS.mono}`, PALETTE.inkMuted, 'right');

  const rx = x + w - 16;
  txt(ctx, `${profile.silver.toLocaleString('en-US')} Ag  ·  ${flight.aircraft.name}`, rx, y + 12, `bold 12px ${FONTS.mono}`, PALETTE.inkDark, 'right');
  txt(ctx, `${stats.sortiesDone}/${TOTALS.SORTIES} SORTIES · ${stats.aircraftOwned}/${TOTALS.AIRCRAFT} CRAFT`, rx, y + 32, `10px ${FONTS.mono}`, PALETTE.inkMid, 'right');
  txt(ctx, `${stats.refitsOwned}/${TOTALS.REFITS} REFITS · ${stats.featsDone}/${TOTALS.FEATS} FEATS`, rx, y + 48, `10px ${FONTS.mono}`, PALETTE.inkMid, 'right');
  ctx.restore();
}

function drawLeftInstrumentStack(ctx, flight, x, y, w, h) {
  drawPaperPanel(ctx, x, y, w, h, { radius: 8 });
  const { plane, metrics } = flight;
  const cx = x + w * 0.5;
  const bx = x + 12, bw = w - 24;
  const dialR = clamp(Math.min(w * 0.29, h * 0.088), 38, 50);

  ctx.save();
  txt(ctx, 'BRASS FLIGHT INSTRUMENTS', cx, y + 10, `bold 9.5px ${FONTS.mono}`, PALETTE.brassDark, 'center');

  const asiY = y + 24 + dialR;
  drawBrassDial(ctx, cx, asiY, dialR, {
    title: 'AIRSPEED', unit: 'KT', value: plane.speedKt, min: 0, max: 160,
    stallKt: metrics.stallSpeedKt, warnKt: metrics.stallSpeedKt + PHYSICS.STALL_MARGIN_WARN_KT,
    maxSafeKt: metrics.maxSpeedKt, step: 20,
  });

  const barY = asiY + dialR + 9;
  const barH = 72;
  drawStallMarginWidget(ctx, bx, barY, bw, barH, plane.speedKt, metrics);

  const pairY = barY + barH + 8;
  const smallR = clamp(Math.min(w * 0.19, h * 0.064), 28, 36);
  drawBrassDial(ctx, x + w * 0.275, pairY + smallR + 2, smallR, {
    title: 'CLIMB', unit: 'FPM', value: plane.vsiFpm, min: -1200, max: 1200, step: 400, compact: true, maxClimbFpm: metrics.bestClimbFpm,
  });
  const aglFt = Math.max(0, Math.round((plane.y - flight.world.terrainHeight(plane.x, plane.z)) * PHYSICS.M_TO_FT));
  drawBrassDial(ctx, x + w * 0.725, pairY + smallR + 2, smallR, {
    title: 'ALT AGL', unit: 'FT', value: aglFt, min: 0, max: 1200, step: 200, compact: true,
  });

  const compY = pairY + smallR * 2 + 10;
  const compH = 68;
  drawCompassAndTrimStrip(ctx, bx, compY, bw, compH, plane, metrics);

  // Fill lower left panel with dense, genuinely useful Wind Rose + Gate Altitude Profile
  const remTop = compY + compH + 7;
  const remH = (y + h - 10) - remTop;
  if (remH >= 156) {
    const windH = Math.round(remH * 0.50);
    drawWindRoseWidget(ctx, bx, remTop, bw, windH, flight);
    const profY = remTop + windH + 7;
    drawGateAltitudeProfile(ctx, bx, profY, bw, (y + h - 10) - profY, flight);
  } else if (remH >= 74) {
    drawWindRoseWidget(ctx, bx, remTop, bw, remH, flight);
  }
  ctx.restore();
}

function drawBrassDial(ctx, cx, cy, r, cfg) {
  ctx.save();
  const bezel = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  bezel.addColorStop(0, PALETTE.brassBright); bezel.addColorStop(0.5, PALETTE.brassMid); bezel.addColorStop(1, PALETTE.copperDeep);
  ctx.fillStyle = bezel; ctx.beginPath(); ctx.arc(cx, cy, r + 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#122227'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();

  const startAng = Math.PI * 0.75, sweep = Math.PI * 1.5;
  const valToAng = (v) => startAng + clamp((v - cfg.min) / (cfg.max - cfg.min), 0, 1) * sweep;

  if (cfg.stallKt !== undefined) {
    const arc = (a, b, col, lw) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(cx, cy, r - 5, a, b); ctx.stroke(); };
    arc(startAng, valToAng(cfg.stallKt), PALETTE.crimsonBright, 5.5);
    arc(valToAng(cfg.stallKt), valToAng(cfg.warnKt), PALETTE.ochreWarn, 4.5);
    arc(valToAng(cfg.warnKt), valToAng(cfg.maxSafeKt), PALETTE.sageOk, 3.8);
  }
  if (cfg.maxClimbFpm !== undefined) {
    ctx.strokeStyle = PALETTE.sageLight; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx, cy, r - 4.5, valToAng(0), valToAng(cfg.maxClimbFpm)); ctx.stroke();
  }

  const count = Math.round((cfg.max - cfg.min) / cfg.step);
  ctx.strokeStyle = PALETTE.lanternCream;
  for (let i = 0; i <= count; i++) {
    const v = cfg.min + i * cfg.step;
    const ang = valToAng(v), cos = Math.cos(ang), sin = Math.sin(ang);
    const tickIn = cfg.compact ? r - 7.5 : r - 10;
    ctx.lineWidth = cfg.compact ? 1.2 : 1.4;
    ctx.beginPath(); ctx.moveTo(cx + cos * tickIn, cy + sin * tickIn); ctx.lineTo(cx + cos * (r - 2.5), cy + sin * (r - 2.5)); ctx.stroke();

    if (!cfg.compact) {
      const lbl = Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${v}`;
      txt(ctx, lbl, cx + cos * (r - 17.5), cy + sin * (r - 17.5), `8.5px ${FONTS.mono}`, PALETTE.lanternCream, 'center', 'middle');
    } else if (sin < 0.15 && (i === 1 || i === Math.floor(count / 2) || i === count - 1)) {
      // Compact dials: only label safe upper arc ticks so bottom digital readout never overlaps!
      const lbl = Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(0)}k` : `${v}`;
      txt(ctx, lbl, cx + cos * (r - 13.5), cy + sin * (r - 13.5), `7px ${FONTS.mono}`, 'rgba(246, 227, 180, 0.78)', 'center', 'middle');
    }
  }

  txt(ctx, cfg.title, cx, cy - r * (cfg.compact ? 0.26 : 0.28), `bold ${cfg.compact ? 7.5 : 8.5}px ${FONTS.mono}`, PALETTE.brassBright, 'center', 'middle');

  const na = valToAng(cfg.value);
  ctx.strokeStyle = PALETTE.lanternCore; ctx.lineWidth = cfg.compact ? 1.8 : 2.2;
  ctx.beginPath(); ctx.moveTo(cx - Math.cos(na) * 5, cy - Math.sin(na) * 5); ctx.lineTo(cx + Math.cos(na) * (r - 8), cy + Math.sin(na) * (r - 8)); ctx.stroke();
  ctx.fillStyle = PALETTE.brassBright; ctx.beginPath(); ctx.arc(cx, cy, cfg.compact ? 3.0 : 3.5, 0, Math.PI * 2); ctx.fill();

  // Crisp recessed digital readout window in lower arc
  const boxW = cfg.compact ? r * 1.12 : r * 0.96;
  const boxH = cfg.compact ? 13 : 16;
  rrect(ctx, cx - boxW * 0.5, cy + r * 0.25, boxW, boxH, 3, 'rgba(8, 19, 24, 0.88)', 'rgba(190, 137, 73, 0.55)', 0.9);
  txt(ctx, `${Math.round(cfg.value)}`, cx, cy + r * 0.25 + boxH * 0.52, `bold ${cfg.compact ? 10 : 12.5}px ${FONTS.mono}`, PALETTE.lanternCore, 'center', 'middle');
  txt(ctx, cfg.unit, cx, cy + r * (cfg.compact ? 0.78 : 0.72), `7.5px ${FONTS.mono}`, PALETTE.lanternGold, 'center', 'middle');
  ctx.restore();
}

function drawStallMarginWidget(ctx, x, y, w, h, speedKt, metrics) {
  ctx.save();
  rrect(ctx, x, y, w, h, 5, '#182b30', PALETTE.brassMid, 1.4);
  const margin = speedKt - metrics.stallSpeedKt;
  const marginCol = margin < 2 ? PALETTE.crimsonBright : margin < 10 ? PALETTE.ochreWarn : PALETTE.sageLight;
  txt(ctx, 'STALL MARGIN', x + 7, y + 6, `bold 9.5px ${FONTS.mono}`, PALETTE.lanternCream);
  txt(ctx, `${margin >= 0 ? '+' : ''}${Math.round(margin)} kt`, x + w - 7, y + 6, `bold 9.5px ${FONTS.mono}`, marginCol, 'right');

  const bx = x + 7, by = y + 22, bw = w - 14, bh = 14;
  const mapX = (kt) => bx + clamp((kt - 20) / 120, 0, 1) * bw;
  const sx = mapX(metrics.stallSpeedKt), wx = mapX(metrics.stallSpeedKt + PHYSICS.STALL_MARGIN_WARN_KT);
  ctx.fillStyle = '#0c1a1f'; ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = PALETTE.crimsonAlert; ctx.fillRect(bx, by, Math.max(2, sx - bx), bh);
  ctx.fillStyle = PALETTE.ochreWarn; ctx.fillRect(sx, by, Math.max(2, wx - sx), bh);
  ctx.fillStyle = PALETTE.sageOk; ctx.fillRect(wx, by, Math.max(2, bx + bw - wx), bh);
  ctx.fillStyle = PALETTE.lanternCore; ctx.fillRect(mapX(speedKt) - 1.5, by - 3, 3, bh + 6);

  txt(ctx, `STALL ${Math.round(metrics.stallSpeedKt)}kt`, x + 7, y + 41, `9.5px ${FONTS.mono}`, PALETTE.lanternGold);
  txt(ctx, `${metrics.wingLoading.toFixed(1)} kg/m²`, x + w - 7, y + 41, `9.5px ${FONTS.mono}`, PALETTE.lanternCream, 'right');
  txt(ctx, `MAX CLIMB +${metrics.bestClimbFpm} fpm`, x + 7, y + 56, `9.5px ${FONTS.mono}`, PALETTE.brassBright);
  ctx.restore();
}

function drawCompassAndTrimStrip(ctx, x, y, w, h, plane, metrics) {
  ctx.save();
  rrect(ctx, x, y, w, h, 5, '#14262b', PALETTE.brassMid, 1.2);
  txt(ctx, `HDG ${String(Math.round(plane.headingDeg)).padStart(3, '0')}°`, x + 7, y + 6, `bold 9.5px ${FONTS.mono}`, PALETTE.brassBright);
  txt(ctx, `BANK ${Math.round((plane.roll * 180) / Math.PI)}°`, x + w - 7, y + 6, `bold 9.5px ${FONTS.mono}`, PALETTE.lanternCream, 'right');

  const ry = y + 23;
  ctx.strokeStyle = PALETTE.brassDark; ctx.beginPath(); ctx.moveTo(x + 9, ry); ctx.lineTo(x + w - 9, ry); ctx.stroke();
  const bankPx = clamp((plane.roll / 0.8) * (w * 0.34), -w * 0.34, w * 0.34);
  ctx.fillStyle = PALETTE.lanternGold;
  ctx.beginPath(); ctx.moveTo(x + w * 0.5 + bankPx, ry - 4); ctx.lineTo(x + w * 0.5 + bankPx - 4, ry + 4); ctx.lineTo(x + w * 0.5 + bankPx + 4, ry + 4); ctx.closePath(); ctx.fill();

  const pullText = Math.abs(metrics.lateralImbalance) < 15 ? 'BALANCED' : metrics.lateralImbalance > 0 ? 'PULL RIGHT' : 'PULL LEFT';
  txt(ctx, `TRIM ${metrics.trimAngleDeg >= 0 ? '+' : ''}${metrics.trimAngleDeg.toFixed(1)}°`, x + 7, y + 34, `9.5px ${FONTS.mono}`, PALETTE.lanternCream);
  txt(ctx, pullText, x + w - 7, y + 34, `9.5px ${FONTS.mono}`, Math.abs(metrics.lateralImbalance) > 65 ? PALETTE.ochreWarn : PALETTE.sageLight, 'right');
  txt(ctx, `FLEX ${Math.round(metrics.wingFlex * 100)}%`, x + 7, y + 50, `9.5px ${FONTS.mono}`, PALETTE.brassBright);
  txt(ctx, `TURN ${Math.round(metrics.turnRateDegS)}°/s`, x + w - 7, y + 50, `9.5px ${FONTS.mono}`, PALETTE.lanternGold, 'right');
  ctx.restore();
}

function drawWindRoseWidget(ctx, x, y, w, h, flight) {
  ctx.save();
  rrect(ctx, x, y, w, h, 5, '#13252b', PALETTE.brassMid, 1.3);
  txt(ctx, 'WIND ROSE & AIR', x + 7, y + 6, `bold 9px ${FONTS.mono}`, PALETTE.brassBright);
  txt(ctx, flight.sortie.season.short.toUpperCase(), x + w - 7, y + 6, `bold 8.5px ${FONTS.mono}`, PALETTE.lanternGold, 'right');

  const r = clamp(Math.min(w * 0.20, (h - 28) * 0.44), 22, 32);
  const rx = x + r + 10, ry = y + 20 + (h - 22) * 0.5;

  // Brass compass rose ring
  ctx.fillStyle = '#0b1a20'; ctx.strokeStyle = PALETTE.brassMid; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(rx, ry, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(226, 187, 124, 0.25)'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.arc(rx, ry, r * 0.55, 0, Math.PI * 2); ctx.stroke();

  // Cardinal ticks & N/E/S/W
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI * 0.5;
    const inner = i % 2 === 0 ? r - 6 : r - 3.5;
    ctx.strokeStyle = i === 0 ? PALETTE.lanternGold : 'rgba(246, 227, 180, 0.52)';
    ctx.beginPath(); ctx.moveTo(rx + Math.cos(a) * inner, ry + Math.sin(a) * inner); ctx.lineTo(rx + Math.cos(a) * r, ry + Math.sin(a) * r); ctx.stroke();
  }
  txt(ctx, 'N', rx, ry - r + 7, `bold 7px ${FONTS.mono}`, PALETTE.lanternGold, 'center', 'middle');
  txt(ctx, 'S', rx, ry + r - 7, `7px ${FONTS.mono}`, PALETTE.inkMuted, 'center', 'middle');
  txt(ctx, 'E', rx + r - 7, ry, `7px ${FONTS.mono}`, PALETTE.inkMuted, 'center', 'middle');
  txt(ctx, 'W', rx - r + 7, ry, `7px ${FONTS.mono}`, PALETTE.inkMuted, 'center', 'middle');

  // Wind drift vector arrow
  const wx = flight.windNow.wx, wz = flight.windNow.wz;
  const wMag = Math.hypot(wx, wz);
  const wAng = Math.atan2(wx, -wz) - Math.PI * 0.5;
  const len = clamp((wMag / 16) * (r - 6), 8, r - 5);
  const ex = rx + Math.cos(wAng) * len, ey = ry + Math.sin(wAng) * len;
  ctx.strokeStyle = PALETTE.lanternAmber; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(rx - Math.cos(wAng) * len * 0.45, ry - Math.sin(wAng) * len * 0.45); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.beginPath();
  ctx.moveTo(ex + Math.cos(wAng) * 4, ey + Math.sin(wAng) * 4);
  ctx.lineTo(ex + Math.cos(wAng + 2.4) * 5, ey + Math.sin(wAng + 2.4) * 5);
  ctx.lineTo(ex + Math.cos(wAng - 2.4) * 5, ey + Math.sin(wAng - 2.4) * 5);
  ctx.closePath(); ctx.fill();

  // Center aircraft dot
  ctx.fillStyle = PALETTE.sageLight;
  ctx.beginPath(); ctx.arc(rx, ry, 2.4, 0, Math.PI * 2); ctx.fill();

  // Right-side atmospheric telemetry rows
  const tx = rx + r + 8;
  const rows = [
    ['CROSS', `${wx >= 0 ? 'R' : 'L'} ${Math.abs(Math.round(wx))}kt`, Math.abs(wx) > 9 ? PALETTE.ochreWarn : PALETTE.lanternCore],
    ['HEAD', `${Math.round(Math.abs(wz))}kt`, PALETTE.lanternCream],
    ['GUST', `±${flight.sortie.windGustAmp.toFixed(1)}`, PALETTE.lanternGold],
    ['AIR ρ', flight.sortie.airDensity.toFixed(2), flight.sortie.airDensity < 0.96 ? PALETTE.ochreWarn : PALETTE.sageLight],
  ];
  const step = Math.min(18, (h - 26) / rows.length);
  for (let i = 0; i < rows.length; i++) {
    const ly = y + 22 + i * step;
    txt(ctx, rows[i][0], tx, ly, `8.5px ${FONTS.mono}`, PALETTE.brassBright);
    txt(ctx, rows[i][1], x + w - 7, ly, `bold 9px ${FONTS.mono}`, rows[i][2], 'right');
  }
  ctx.restore();
}

function drawGateAltitudeProfile(ctx, x, y, w, h, flight) {
  ctx.save();
  rrect(ctx, x, y, w, h, 5, '#102227', PALETTE.brassMid, 1.3);
  const { plane, sortie, world } = flight;
  const nextGate = sortie.gates.find((g) => !g.passed && !g.missed);
  const altTag = nextGate
    ? `Δ${Math.round(nextGate.y - plane.y) >= 0 ? '+' : ''}${Math.round(nextGate.y - plane.y)}m`
    : 'FINAL STRIP';
  txt(ctx, 'GLIDE PROFILE', x + 7, y + 6, `bold 9px ${FONTS.mono}`, PALETTE.brassBright);
  txt(ctx, altTag, x + w - 7, y + 6, `bold 9px ${FONTS.mono}`, nextGate ? PALETTE.lanternGold : PALETTE.sageLight, 'right');

  const gx = x + 7, gy = y + 21, gw = w - 14, gh = h - 34;
  ctx.fillStyle = '#09161b'; ctx.fillRect(gx, gy, gw, gh);
  ctx.strokeStyle = 'rgba(190, 137, 73, 0.25)'; ctx.lineWidth = 0.8;
  ctx.strokeRect(gx, gy, gw, gh);

  const zMin = plane.z - 80, zMax = plane.z + 1150;
  const baseY = sortie.riverYAt(plane.z) - 10;
  const ySpan = 165;
  const mapX = (z) => gx + clamp((z - zMin) / (zMax - zMin), 0, 1) * gw;
  const mapY = (alt) => gy + gh - clamp((alt - baseY) / ySpan, 0.04, 0.95) * gh;

  // Valley floor river contour
  ctx.fillStyle = 'rgba(34, 92, 98, 0.42)';
  ctx.beginPath();
  ctx.moveTo(gx, gy + gh);
  for (let i = 0; i <= 16; i++) {
    const sz = lerp(zMin, zMax, i / 16);
    ctx.lineTo(mapX(sz), mapY(sortie.riverYAt(sz)));
  }
  ctx.lineTo(gx + gw, gy + gh);
  ctx.closePath();
  ctx.fill();

  // Arrival runway highlight bar if in horizon window
  const rw = world.arrivalRunway;
  if (rw.zStart < zMax && rw.zEnd > zMin) {
    const rx0 = mapX(Math.max(rw.zStart, zMin)), rx1 = mapX(Math.min(rw.zEnd, zMax));
    const rwy = mapY(rw.y);
    ctx.strokeStyle = PALETTE.sageLight; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(rx0, rwy); ctx.lineTo(rx1, rwy); ctx.stroke();
  }

  // Upcoming lantern gates plotted at true elevation
  for (let i = 0; i < sortie.gates.length; i++) {
    const g = sortie.gates[i];
    if (g.z < zMin || g.z > zMax) continue;
    const px = mapX(g.z), py = mapY(g.y);
    const isNext = nextGate && nextGate.index === g.index;
    ctx.strokeStyle = g.passed ? PALETTE.sageOk : isNext ? PALETTE.lanternCore : g.isBonus ? PALETTE.ochreWarn : PALETTE.lanternGold;
    ctx.lineWidth = isNext ? 2.2 : 1.4;
    ctx.beginPath(); ctx.ellipse(px, py, isNext ? 3.5 : 2.5, isNext ? 7.5 : 5.5, 0, 0, Math.PI * 2); ctx.stroke();
  }

  // Live aircraft blip & forward glide/climb trajectory vector
  const ax = mapX(plane.z), ay = mapY(plane.y);
  const vySlope = clamp(plane.vy / Math.max(12, plane.vz), -0.3, 0.3);
  const endZ = Math.min(zMax, plane.z + 360);
  const endY = plane.y + vySlope * (endZ - plane.z);
  ctx.setLineDash([3, 2]);
  ctx.strokeStyle = 'rgba(255, 240, 198, 0.72)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(mapX(endZ), mapY(endY)); ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = PALETTE.crimsonBright;
  ctx.beginPath(); ctx.moveTo(ax + 5, ay); ctx.lineTo(ax - 3.5, ay - 3.5); ctx.lineTo(ax - 3.5, ay + 3.5); ctx.closePath(); ctx.fill();

  txt(ctx, 'NOW', gx, y + h - 10, `7.5px ${FONTS.mono}`, PALETTE.inkMuted);
  txt(ctx, '+500m', gx + gw * 0.48, y + h - 10, `7.5px ${FONTS.mono}`, PALETTE.inkMuted, 'center');
  txt(ctx, '+1.1km', gx + gw, y + h - 10, `7.5px ${FONTS.mono}`, PALETTE.inkMuted, 'right');
  ctx.restore();
}

function drawRightCargoAndDamage(ctx, flight, x, y, w, h, input, onAction) {
  drawPaperPanel(ctx, x, y, w, h, { radius: 8 });
  const { bays, metrics, plane } = flight;
  const cx = x + w * 0.5, padX = x + 11, innerW = w - 22;

  ctx.save();
  txt(ctx, 'CARGO BAYS & NAV CHART', cx, y + 10, `bold 9.5px ${FONTS.mono}`, PALETTE.brassDark, 'center');

  const diagY = y + 24, diagH = clamp(Math.round(h * 0.255), 138, 156);
  drawCargoBayDiagram(ctx, padX, diagY, innerW, diagH, bays, metrics);

  const ledY = diagY + diagH + 7, ledH = 104;
  rrect(ctx, padX, ledY, innerW, ledH, 5, '#15282e', PALETTE.brassMid, 1.5);

  const rows = [
    ['LOAD',  `${metrics.cargoMass} / ${metrics.maxLoad} kg`, metrics.safetyBand === 'OVERLOAD' ? PALETTE.crimsonBright : metrics.safetyBand === 'HEAVY' ? PALETTE.ochreWarn : PALETTE.lanternCore],
    ['STALL', `${Math.round(metrics.stallSpeedKt)} kt`, plane.speedKt - metrics.stallSpeedKt < 9 ? PALETTE.crimsonBright : PALETTE.lanternGold],
    ['CLIMB', `+${metrics.bestClimbFpm} fpm`, metrics.bestClimbFpm < 360 ? PALETTE.ochreWarn : PALETTE.sageLight],
    ['PAY',   `${metrics.intactPay} Ag (${metrics.loadedCount}/${metrics.capacityCount})`, PALETTE.lanternCream],
  ];
  for (let i = 0; i < rows.length; i++) {
    const ry = ledY + 8 + i * 18.5;
    txt(ctx, rows[i][0], padX + 8, ry, `bold 10.5px ${FONTS.mono}`, PALETTE.brassBright);
    txt(ctx, rows[i][1], padX + innerW - 8, ry, `bold 10.5px ${FONTS.mono}`, rows[i][2], 'right');
  }

  const nextBay = metrics.heaviestBayIdx >= 0 ? bays[metrics.heaviestBayIdx] : null;
  drawBrassButton(
    ctx, input, 'hud_drop_btn', padX + 6, ledY + ledH - 25, innerW - 12, 20,
    nextBay ? `[X] DROP ${nextBay.crate.short} (-${nextBay.crate.massKg}kg)` : 'CARGO BAYS EMPTY',
    () => onAction && onAction('DROP_CRATE'),
    { primary: !!nextBay, disabled: !nextBay, fontSize: 9.5 },
  );

  // Compact Airframe Integrity box (no excess blank padding below!)
  const dmgY = ledY + ledH + 7, dmgH = 82;
  rrect(ctx, padX, dmgY, innerW, dmgH, 5, PALETTE.paperWarm, PALETTE.paperBorder, 1.2);
  txt(ctx, 'AIRFRAME INTEGRITY', padX + 7, dmgY + 6, `bold 9.5px ${FONTS.mono}`, PALETTE.inkDark);

  const parts = [['L-WING', plane.damage.leftWing], ['R-WING', plane.damage.rightWing], ['ENGINE', plane.damage.engine], ['HULL', plane.damage.hull]];
  for (let i = 0; i < parts.length; i++) {
    const py = dmgY + 21 + i * 14.5;
    const integrity = clamp(1 - parts[i][1], 0, 1);
    txt(ctx, parts[i][0], padX + 7, py + 1, `bold 8.5px ${FONTS.mono}`, PALETTE.inkMid);
    const bx = padX + 52, bw = innerW - 88;
    ctx.fillStyle = '#c9b793'; ctx.fillRect(bx, py + 2, bw, 8);
    ctx.fillStyle = integrity > 0.72 ? PALETTE.sageOk : integrity > 0.4 ? PALETTE.ochreWarn : PALETTE.crimsonAlert;
    ctx.fillRect(bx, py + 2, bw * integrity, 8);
    txt(ctx, `${Math.round(integrity * 100)}%`, padX + innerW - 7, py + 1, `bold 8.5px ${FONTS.mono}`, integrity < 0.75 ? PALETTE.crimsonAlert : PALETTE.inkDark, 'right');
  }

  // Fill lower right panel with Mini Valley Chart + Sortie Ledger
  const lowerY = dmgY + dmgH + 7;
  const lowerH = (y + h - 10) - lowerY;
  if (lowerH >= 158) {
    const mapH = Math.round(lowerH * 0.58);
    drawMiniValleyChart(ctx, padX, lowerY, innerW, mapH, flight);
    const logY = lowerY + mapH + 7;
    drawSortieLedgerWidget(ctx, padX, logY, innerW, (y + h - 10) - logY, flight);
  } else if (lowerH >= 74) {
    drawMiniValleyChart(ctx, padX, lowerY, innerW, lowerH, flight);
  }
  ctx.restore();
}

function drawMiniValleyChart(ctx, x, y, w, h, flight) {
  ctx.save();
  rrect(ctx, x, y, w, h, 5, '#0f2228', PALETTE.brassMid, 1.3);
  const { sortie, plane, world } = flight;
  const distStrip = Math.max(0, Math.round(sortie.runwayZ - plane.z));
  txt(ctx, 'VALLEY CHART', x + 7, y + 6, `bold 9px ${FONTS.mono}`, PALETTE.brassBright);
  txt(ctx, distStrip > 0 ? `STRIP ${distStrip}m` : 'ON STRIP', x + w - 7, y + 6, `bold 8.5px ${FONTS.mono}`, distStrip < 700 ? PALETTE.sageLight : PALETTE.lanternGold, 'right');

  const mx = x + 7, my = y + 20, mw = w - 14, mh = h - 27;
  ctx.fillStyle = '#08161c'; ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = 'rgba(190, 137, 73, 0.25)'; ctx.lineWidth = 0.8;
  ctx.strokeRect(mx, my, mw, mh);

  // Faint cartographic grid
  ctx.strokeStyle = 'rgba(92, 152, 160, 0.14)'; ctx.lineWidth = 0.7;
  for (let g = 1; g <= 3; g++) {
    const gy = my + (mh * g) / 4;
    ctx.beginPath(); ctx.moveTo(mx, gy); ctx.lineTo(mx + mw, gy); ctx.stroke();
  }

  const totalZ = sortie.runwayZ + sortie.runwayLen;
  const xSpan = Math.max(240, sortie.route.bendAmp * 2.9 + world.valleyHalfW * 1.4);
  const toX = (wx) => mx + mw * 0.5 + clamp(wx / xSpan, -0.44, 0.44) * mw;
  const toY = (wz) => my + mh - 5 - clamp(wz / Math.max(1, totalZ), 0, 1) * (mh - 10);

  // Valley wall corridor ribbon
  const samples = 24;
  ctx.fillStyle = 'rgba(26, 72, 80, 0.45)';
  ctx.beginPath();
  for (let i = 0; i <= samples; i++) {
    const sz = (i / samples) * totalZ;
    const rx = sortie.riverXAt(sz);
    const px = toX(rx - world.valleyHalfW * 0.65);
    const py = toY(sz);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  for (let i = samples; i >= 0; i--) {
    const sz = (i / samples) * totalZ;
    const rx = sortie.riverXAt(sz);
    ctx.lineTo(toX(rx + world.valleyHalfW * 0.65), toY(sz));
  }
  ctx.closePath();
  ctx.fill();

  // Winding river line
  ctx.strokeStyle = '#388694'; ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let i = 0; i <= samples; i++) {
    const sz = (i / samples) * totalZ;
    const px = toX(sortie.riverXAt(sz)), py = toY(sz);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Departure & Arrival strips
  const depX = toX(world.departureRunway.x), depY = toY(40);
  ctx.fillStyle = PALETTE.paperShade; ctx.fillRect(depX - 5, depY - 2, 10, 4);
  const arrX = toX(world.arrivalRunway.x), arrY = toY(sortie.runwayZ + sortie.runwayLen * 0.45);
  ctx.fillStyle = PALETTE.lanternGold; ctx.fillRect(arrX - 7, arrY - 3, 14, 6);
  ctx.fillStyle = PALETTE.sageOk; ctx.fillRect(arrX - 5, arrY - 1.5, 10, 3);

  // Mid-route decision diamond
  const decX = toX(sortie.riverXAt(sortie.decisionZ)), decY = toY(sortie.decisionZ);
  ctx.fillStyle = flight.decisionChoice ? PALETTE.sageLight : PALETTE.ochreWarn;
  ctx.beginPath(); ctx.moveTo(decX, decY - 4); ctx.lineTo(decX + 4, decY); ctx.lineTo(decX, decY + 4); ctx.lineTo(decX - 4, decY); ctx.closePath(); ctx.fill();

  // Lantern gates along valley
  const nextGate = sortie.gates.find((g) => !g.passed && !g.missed);
  for (let i = 0; i < sortie.gates.length; i++) {
    const g = sortie.gates[i];
    const gx = toX(g.x), gy = toY(g.z);
    const isNext = nextGate && nextGate.index === g.index;
    ctx.fillStyle = g.passed ? PALETTE.sageLight : g.missed ? PALETTE.crimsonBright : isNext ? PALETTE.lanternCore : g.isBonus ? PALETTE.ochreWarn : PALETTE.lanternGold;
    ctx.beginPath(); ctx.arc(gx, gy, isNext ? 3.5 : 2.1, 0, Math.PI * 2); ctx.fill();
    if (isNext) {
      ctx.strokeStyle = PALETTE.lanternGold; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(gx, gy, 6.2, 0, Math.PI * 2); ctx.stroke();
    }
  }

  // Live aircraft blip & heading wedge
  const px = toX(plane.x), py = toY(plane.z);
  ctx.fillStyle = 'rgba(255, 240, 194, 0.22)';
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 8, py - 18); ctx.lineTo(px + 8, py - 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.crimsonBright; ctx.strokeStyle = PALETTE.lanternCore; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(px, py - 5); ctx.lineTo(px - 4, py + 4); ctx.lineTo(px + 4, py + 4); ctx.closePath(); ctx.fill(); ctx.stroke();

  // Tiny chart legend
  txt(ctx, 'ARRIVAL', mx + 3, my + 2, `7px ${FONTS.mono}`, PALETTE.lanternGold);
  txt(ctx, 'N↑', mx + mw - 3, my + 2, `bold 7.5px ${FONTS.mono}`, PALETTE.brassBright, 'right');
  ctx.restore();
}

function drawSortieLedgerWidget(ctx, x, y, w, h, flight) {
  ctx.save();
  rrect(ctx, x, y, w, h, 5, '#e8dab7', PALETTE.paperBorder, 1.2);
  const { sortie, metrics, plane } = flight;
  const nextGate = sortie.gates.find((g) => !g.passed && !g.missed);

  txt(ctx, 'SORTIE LEDGER', x + 7, y + 5, `bold 9px ${FONTS.mono}`, PALETTE.inkDark);
  txt(ctx, sortie.code, x + w - 7, y + 5, `bold 8.5px ${FONTS.mono}`, PALETTE.brassDark, 'right');

  const lines = [
    ['NEXT', nextGate ? `GATE #${nextGate.index + 1} · ${Math.max(0, Math.round(nextGate.z - plane.z))}m` : `STRIP · ${Math.max(0, Math.round(sortie.runwayZ - plane.z))}m`, PALETTE.inkDark],
    ['GATES', `${flight.gatesPassed}/${sortie.gates.length} · ${flight.bullseyes} BULLSEYE`, PALETTE.sageOk],
    ['PAY', `${sortie.payBase} + ${metrics.intactPay} Ag`, PALETTE.inkDark],
    ['BONUS', flight.pressBonusActive ? 'PRESS ×1.6 ACTIVE' : `STREAK ×${flight.streak} (${flight.score})`, flight.pressBonusActive ? PALETTE.crimsonAlert : PALETTE.brassDark],
  ];
  const step = Math.min(15.5, (h - 21) / lines.length);
  for (let i = 0; i < lines.length; i++) {
    const ly = y + 19 + i * step;
    if (i > 0) {
      ctx.strokeStyle = 'rgba(155, 119, 72, 0.28)'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(x + 6, ly - 2); ctx.lineTo(x + w - 6, ly - 2); ctx.stroke();
    }
    txt(ctx, lines[i][0], x + 7, ly, `bold 8.5px ${FONTS.mono}`, PALETTE.inkMuted);
    txt(ctx, lines[i][1], x + w - 7, ly, `bold 8.5px ${FONTS.mono}`, lines[i][2], 'right');
  }
  ctx.restore();
}

export function drawCargoBayDiagram(ctx, x, y, w, h, bays, metrics) {
  ctx.save();
  rrect(ctx, x, y, w, h, 5, '#122429', PALETTE.brassMid, 1.4);
  const cx = x + w * 0.5, cy = y + h * 0.44, halfSpan = w * 0.43;

  // Blueprint silhouette
  rrect(ctx, cx - halfSpan, cy - 15, halfSpan * 2, 28, 8, 'rgba(223, 210, 180, 0.16)', 'rgba(226, 187, 124, 0.48)', 1.3);
  ctx.fillStyle = 'rgba(223, 210, 180, 0.16)'; ctx.strokeStyle = 'rgba(226, 187, 124, 0.48)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 4, 14, h * 0.32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  rrect(ctx, cx - 24, cy + h * 0.26, 48, 9, 3, 'rgba(223, 210, 180, 0.16)', 'rgba(226, 187, 124, 0.48)', 1.3);

  for (let i = 0; i < bays.length; i++) {
    const b = bays[i];
    const bx = cx + b.vx * halfSpan * 1.36;
    const by = b.side === 'C' ? cy - 15 + (b.vy - 0.12) * h * 1.05 : cy - 1 + (b.vy - 0.06) * 34;
    const bw = 22, bh = 18, next = i === metrics.heaviestBayIdx;
    if (b.crate) {
      rrect(ctx, bx - bw * 0.5, by - bh * 0.5, bw, bh, 3, b.crate.color, next ? PALETTE.lanternCore : PALETTE.brassBright, next ? 2 : 1.2);
      ctx.fillStyle = b.crate.bandColor; ctx.fillRect(bx - bw * 0.46, by - 2.5, bw * 0.92, 4.5);
      txt(ctx, `${b.crate.massKg}`, bx, by + 1, `bold 7.5px ${FONTS.mono}`, PALETTE.inkDark, 'center', 'middle');
    } else {
      ctx.setLineDash([2, 2]);
      rrect(ctx, bx - bw * 0.5, by - bh * 0.5, bw, bh, 2, null, 'rgba(226, 187, 124, 0.36)', 1);
      ctx.setLineDash([]);
      txt(ctx, b.id, bx, by, `7.5px ${FONTS.mono}`, 'rgba(226, 187, 124, 0.48)', 'center', 'middle');
    }
  }

  const balY = y + h - 16, balW = w - 20, balX = x + 10;
  ctx.fillStyle = '#091519'; ctx.fillRect(balX, balY, balW, 7);
  ctx.strokeStyle = PALETTE.brassDark; ctx.strokeRect(balX, balY, balW, 7);
  ctx.fillStyle = PALETTE.sageLight; ctx.fillRect(balX + balW * 0.5 - 1, balY - 2, 2, 11);

  const balNorm = clamp(metrics.lateralImbalance / 180, -1, 1);
  ctx.fillStyle = Math.abs(balNorm) > 0.45 ? PALETTE.ochreWarn : PALETTE.lanternCore;
  ctx.beginPath(); ctx.arc(balX + balW * (0.5 + balNorm * 0.46), balY + 3.5, 4.0, 0, Math.PI * 2); ctx.fill();

  txt(ctx, `L ${metrics.leftMass}kg`, balX, balY - 2, `8px ${FONTS.mono}`, PALETTE.lanternCream, 'left', 'bottom');
  txt(ctx, `C ${metrics.centerMass}kg`, cx, balY - 2, `8px ${FONTS.mono}`, PALETTE.lanternCream, 'center', 'bottom');
  txt(ctx, `R ${metrics.rightMass}kg`, balX + balW, balY - 2, `8px ${FONTS.mono}`, PALETTE.lanternCream, 'right', 'bottom');
  ctx.restore();
}

function drawKeycapHint(ctx, x, y, keyLabel, descLabel, primary) {
  ctx.font = `bold ${primary ? 11.5 : 10}px ${FONTS.mono}`;
  const kw = Math.ceil(ctx.measureText(keyLabel).width) + (primary ? 14 : 10);
  const kh = primary ? 22 : 19;
  const ky = y + (primary ? 0 : 1.5);

  rrect(ctx, x, ky, kw, kh, 4, primary ? '#1b3c44' : '#d6c59f', primary ? PALETTE.brassBright : PALETTE.paperBorder, primary ? 1.5 : 1.1);
  txt(ctx, keyLabel, x + kw * 0.5, ky + kh * 0.52, `bold ${primary ? 11.5 : 10}px ${FONTS.mono}`, primary ? PALETTE.lanternCore : PALETTE.inkDark, 'center', 'middle');

  const dx = x + kw + 6;
  ctx.font = primary ? `bold 12px ${FONTS.ui}` : `10.5px ${FONTS.ui}`;
  const dw = Math.ceil(ctx.measureText(descLabel).width);
  txt(ctx, descLabel, dx, ky + kh * 0.52, primary ? `bold 12px ${FONTS.ui}` : `10.5px ${FONTS.ui}`, primary ? PALETTE.inkDark : PALETTE.inkMid, 'left', 'middle');
  return dx + dw + (primary ? 14 : 10);
}

function drawBottomStrip(ctx, flight, profile, x, y, w, h, input, onAction) {
  drawPaperPanel(ctx, x, y, w, h, { radius: 8 });
  const { plane, metrics } = flight;
  const tx = x + 16, ty = y + 10, tw = 152, fx = tx + tw + 16, fw = 160;
  const fuelPct = clamp(plane.fuelKg / Math.max(1, metrics.fuelCap), 0, 1);

  ctx.save();
  txt(ctx, `THROTTLE ${Math.round(plane.throttle * 100)}%`, tx, ty, `bold 10px ${FONTS.mono}`, PALETTE.inkDark);
  ctx.fillStyle = '#182b30'; ctx.fillRect(tx, ty + 14, tw, 12);
  ctx.fillStyle = plane.throttle > 0.88 ? PALETTE.ochreWarn : PALETTE.brassMid; ctx.fillRect(tx + 1, ty + 15, (tw - 2) * plane.throttle, 10);
  ctx.strokeStyle = PALETTE.brassDark; ctx.strokeRect(tx, ty + 14, tw, 12);

  txt(ctx, `FUEL ${Math.round(plane.fuelKg)}/${metrics.fuelCap}kg (${metrics.fuelBurnPerMin.toFixed(1)}/m)`, fx, ty, `bold 10px ${FONTS.mono}`, fuelPct < 0.2 ? PALETTE.crimsonAlert : PALETTE.inkDark);
  ctx.fillStyle = '#182b30'; ctx.fillRect(fx, ty + 14, fw, 12);
  ctx.fillStyle = fuelPct < 0.2 ? PALETTE.crimsonBright : PALETTE.sageOk; ctx.fillRect(fx + 1, ty + 15, (fw - 2) * fuelPct, 10);
  ctx.strokeStyle = PALETTE.brassDark; ctx.strokeRect(fx, ty + 14, fw, 12);

  const lampsStart = fx + fw + 16;
  const lamps = [
    ['lamp_flaps', `FLAPS ${plane.flaps}`, plane.flaps > 0, 'FLAPS'],
    ['lamp_gear',  plane.gear ? 'GEAR DN' : 'GEAR UP', plane.gear, 'GEAR'],
    ['lamp_brake', 'BRAKE', plane.airbrake, null],
    ['lamp_light', plane.lamps ? 'LAMPS ON' : 'LAMPS OFF', plane.lamps, 'LAMPS'],
    ['lamp_mute',  profile.muted ? 'MUTED' : 'AUDIO ON', !profile.muted, 'MUTE'],
  ];
  const lw = clamp(Math.floor((w - (lampsStart - x) - 22) / lamps.length) - 6, 76, 114);
  for (let i = 0; i < lamps.length; i++) {
    const [id, lbl, on, act] = lamps[i];
    const lx = lampsStart + i * (lw + 6);
    if (input && act && onAction) input.addHit(id, lx, ty + 1, lw, 25, () => onAction(act));
    rrect(ctx, lx, ty + 1, lw, 25, 4, on ? '#20454c' : '#d6c59f', on ? PALETTE.brassBright : PALETTE.paperBorder, 1.4);
    ctx.fillStyle = on ? PALETTE.lanternGold : '#8b7f68';
    ctx.beginPath(); ctx.arc(lx + 11, ty + 13.5, 4, 0, Math.PI * 2); ctx.fill();
    txt(ctx, lbl, lx + 20, ty + 13.5, `bold 10px ${FONTS.mono}`, on ? PALETTE.lanternCore : PALETTE.inkMid, 'left', 'middle');
  }

  // Enlarged, instantly scannable keycap control hints row
  ctx.strokeStyle = 'rgba(155, 119, 72, 0.35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + 14, y + 43); ctx.lineTo(x + w - 14, y + 43); ctx.stroke();

  const ky = y + 49;
  let cx = x + 16;
  cx = drawKeycapHint(ctx, cx, ky, 'W / S', 'PITCH', true);
  cx = drawKeycapHint(ctx, cx, ky, 'A / D', 'BANK', true);
  cx = drawKeycapHint(ctx, cx, ky, 'SHIFT / CTRL', 'THROTTLE', true);
  cx = drawKeycapHint(ctx, cx, ky, 'X', 'DROP CRATE', true);

  // Clean divider before secondary controls
  if (cx + 260 < x + w - 14) {
    ctx.strokeStyle = 'rgba(125, 93, 54, 0.5)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(cx - 4, ky + 2); ctx.lineTo(cx - 4, ky + 20); ctx.stroke();
    cx += 8;
    const sec = [['F', 'Flaps'], ['G', 'Gear'], ['Space', 'Brake'], ['L', 'Lamps'], ['P', 'Pause'], ['R', 'Retry']];
    for (let i = 0; i < sec.length; i++) {
      if (cx + 72 > x + w - 12) break;
      cx = drawKeycapHint(ctx, cx, ky, sec[i][0], sec[i][1], false);
    }
  }
  ctx.restore();
}

function drawCenterBannersAndToasts(ctx, flight, x, y, w) {
  const { plane, sortie, toasts } = flight;
  const cx = x + w * 0.5;
  ctx.save();

  let title = null, sub = null, col = PALETTE.crimsonAlert;
  if (plane.spinning) {
    title = 'SPIN — RECOVER NOW';
    sub = 'Pitch down [S] · Counter-bank [A/D] · Full throttle or [X] Drop Crate';
  } else if (plane.stalled) {
    title = `STALL WARNING (${Math.round(plane.speedKt)}kt < ${Math.round(flight.metrics.stallSpeedKt)}kt)`;
    sub = 'Lower nose [S] · Add throttle [Shift] · Press [X] to lighten wing load';
  } else if (plane.stallWarn) {
    title = 'LOW STALL MARGIN';
    sub = `Airspeed ${Math.round(plane.speedKt)}kt · Stall ${Math.round(flight.metrics.stallSpeedKt)}kt · Drop heavy crate [X] for +climb`;
    col = PALETTE.ochreWarn;
  } else if (!plane.onGround && plane.z > sortie.runwayZ - 760 && plane.z < sortie.runwayZ + 60) {
    const targetDist = Math.max(0, Math.round(flight.world.arrivalRunway.targetZ - plane.z));
    title = plane.gear ? 'FINAL APPROACH — GEAR DOWN' : 'FINAL APPROACH — LOWER GEAR [G]!';
    sub = `Target Ring ${targetDist}m · Flaps ${plane.flaps} · Aim <240 fpm sink`;
    col = plane.gear ? PALETTE.sageOk : PALETTE.crimsonAlert;
  }

  let cy = y + 4;
  if (title) {
    const bw = Math.min(w - 20, 460);
    rrect(ctx, cx - bw * 0.5, cy, bw, 42, 6, col, PALETTE.lanternCream, 1.6);
    txt(ctx, title, cx, cy + 6, `bold 13px ${FONTS.mono}`, PALETTE.lanternCore, 'center');
    txt(ctx, sub, cx, cy + 23, `10.5px ${FONTS.ui}`, PALETTE.lanternCream, 'center');
    cy += 50;
  }

  for (let i = 0; i < Math.min(2, toasts.length); i++) {
    const t = toasts[i], tw = Math.min(w - 24, 490);
    ctx.globalAlpha = clamp(t.ttl / 0.55, 0, 1);
    const toneCol = t.tone === 'alert' ? PALETTE.crimsonAlert : t.tone === 'ok' ? PALETTE.sageOk : PALETTE.brassMid;
    drawPaperPanel(ctx, cx - tw * 0.5, cy, tw, 40, { radius: 5, stitch: false, rivets: false, border: toneCol });
    txt(ctx, t.title, cx, cy + 6, `bold 11.5px ${FONTS.mono}`, t.tone === 'info' ? PALETTE.inkDark : toneCol, 'center');
    txt(ctx, t.detail, cx, cy + 22, `10.5px ${FONTS.ui}`, PALETTE.inkMid, 'center');
    cy += 46;
  }

  // Always show crisp objective pill during cruise when no toast/alert occupies top center
  if (!title && toasts.length === 0 && !plane.onGround && !plane.crashed && !plane.landed) {
    const nextGate = sortie.gates.find((g) => !g.passed && !g.missed);
    if (nextGate) {
      const dist = Math.max(0, Math.round(nextGate.z - plane.z));
      const bw = Math.min(w - 40, 390);
      rrect(ctx, cx - bw * 0.5, cy, bw, 28, 5, 'rgba(20, 44, 50, 0.88)', PALETTE.lanternGold, 1.4);
      txt(ctx, `THREAD THE LANTERN GATES · GATE #${nextGate.index + 1} (${dist}m)`, cx, cy + 14, `bold 11px ${FONTS.mono}`, PALETTE.lanternCore, 'center', 'middle');
    }
  }
  ctx.restore();
}

export function renderDecisionCard(ctx, flight, w, h, input, onChoice) {
  const prev = flight.decisionPreview;
  if (!prev) return;

  ctx.save();
  ctx.fillStyle = 'rgba(5, 18, 23, 0.56)';
  ctx.fillRect(0, 0, w, h);

  const cw = clamp(w * 0.56, 620, 740), ch = 396;
  const cx = (w - cw) * 0.5, cy = (h - ch) * 0.5 - 6;
  drawPaperPanel(ctx, cx, cy, cw, ch, { radius: 10, border: PALETTE.brassBright });

  rrect(ctx, cx + 12, cy + 12, cw - 24, 54, 6, '#18353c');
  txt(ctx, `MID-ROUTE DISPATCH · ${flight.sortie.route.name.toUpperCase()} · ${flight.sortie.season.name.toUpperCase()}`, cx + cw * 0.5, cy + 20, `bold 11px ${FONTS.mono}`, PALETTE.lanternGold, 'center');
  txt(ctx, 'HEADWIND SQUALL & BONUS LANTERN GATES AHEAD', cx + cw * 0.5, cy + 37, `bold 19px ${FONTS.display}`, PALETTE.lanternCore, 'center');

  const marginNow = Math.round(flight.plane.speedKt - prev.before.stallSpeedKt);
  const bonusLeft = flight.sortie.gates.filter((g) => g.isBonus && !g.passed && !g.missed).length;
  txt(
    ctx,
    `CURRENT LOAD ${prev.before.cargoMass}kg · STALL ${Math.round(prev.before.stallSpeedKt)}kt (MARGIN ${marginNow >= 0 ? '+' : ''}${marginNow}kt) · CLIMB +${prev.before.bestClimbFpm} fpm`,
    cx + cw * 0.5, cy + 79, `bold 12px ${FONTS.mono}`, PALETTE.inkDark, 'center',
  );

  const colGap = 18, cardW = (cw - 36 - colGap) * 0.5, cardY = cy + 106, cardH = 224;
  drawDecisionOptionCard(ctx, input, 'dec_opt_1', cx + 18, cardY, cardW, cardH, {
    key: '[1]', title: 'DROP HEAVY CRATES NOW', badge: 'LIGHT & SAFE', badgeCol: PALETTE.sageOk, accent: PALETTE.sageOk,
    lines: [
      `Jettison: ${prev.dropped.map((d) => `${d.crate.short} (${d.crate.massKg}kg)`).join(' + ') || 'Heavy Ballast'}`,
      `Load Shed: -${prev.massDropped} kg (${prev.after.cargoMass} kg remaining)`,
      `Stall Speed: ${Math.round(prev.before.stallSpeedKt)}kt → ${Math.round(prev.after.stallSpeedKt)}kt (${prev.stallDelta.toFixed(1)}kt)`,
      `Best Climb: +${prev.before.bestClimbFpm} → +${prev.after.bestClimbFpm} fpm (+${prev.climbDelta} fpm)`,
      `Delivery Pay Forfeited: -${prev.payLost} Ag`,
    ],
    cta: 'PRESS [1] OR CLICK — DROP & CLIMB',
  }, () => onChoice('DROP'));

  const estBonusPay = Math.round(prev.before.intactPay * 0.25 + bonusLeft * 28);
  drawDecisionOptionCard(ctx, input, 'dec_opt_2', cx + 18 + cardW + colGap, cardY, cardW, cardH, {
    key: '[2]', title: 'PRESS ON HEAVY (×1.6)', badge: 'THIN STALL MARGIN', badgeCol: PALETTE.crimsonAlert, accent: PALETTE.ochreWarn,
    lines: [
      `Keep All ${prev.before.loadedCount} Crates (${prev.before.cargoMass} kg on wings)`,
      `Unlock ${bonusLeft} Golden Bonus Gates at ×1.6 Score`,
      `Stall Speed Stays High: ${Math.round(prev.before.stallSpeedKt)} kt`,
      `Climb Ceiling Stays Heavy: +${prev.before.bestClimbFpm} fpm`,
      `Bonus Payout: +${estBonusPay} Ag + Full ${prev.before.intactPay} Ag`,
    ],
    cta: 'PRESS [2] OR CLICK — KEEP BALLAST',
  }, () => onChoice('PRESS'));

  txt(ctx, 'You may still press [X] at any moment later in flight to jettison individual crates if stall margin collapses.', cx + cw * 0.5, cy + ch - 26, `11px ${FONTS.ui}`, PALETTE.inkMuted, 'center');
  ctx.restore();
}

function drawDecisionOptionCard(ctx, input, id, x, y, w, h, cfg, onClick) {
  const hover = input && input.isHover(id);
  if (input && onClick) input.addHit(id, x, y, w, h, onClick);

  ctx.save();
  rrect(ctx, x, y, w, h, 7, hover ? '#faf2df' : '#f4ebd4', hover ? PALETTE.brassBright : cfg.accent, hover ? 2.6 : 2);
  rrect(ctx, x + 12, y + 12, w - 24, 24, 4, cfg.badgeCol);
  txt(ctx, `${cfg.key}  ${cfg.badge}`, x + 20, y + 24, `bold 11px ${FONTS.mono}`, PALETTE.lanternCore, 'left', 'middle');
  txt(ctx, cfg.title, x + 14, y + 44, `bold 15px ${FONTS.display}`, PALETTE.inkDark);

  for (let i = 0; i < cfg.lines.length; i++) {
    const ly = y + 70 + i * 22;
    const bold = i === 2 || i === 3;
    txt(ctx, '▸', x + 14, ly, `11.5px ${FONTS.ui}`, cfg.accent);
    txt(ctx, cfg.lines[i], x + 26, ly, bold ? `bold 11.5px ${FONTS.mono}` : `11.5px ${FONTS.ui}`, bold ? PALETTE.inkDark : PALETTE.inkMid);
  }

  rrect(ctx, x + 12, y + h - 36, w - 24, 26, 4, hover ? cfg.accent : '#203f46');
  txt(ctx, cfg.cta, x + w * 0.5, y + h - 23, `bold 11px ${FONTS.mono}`, PALETTE.lanternCore, 'center', 'middle');
  ctx.restore();
}
