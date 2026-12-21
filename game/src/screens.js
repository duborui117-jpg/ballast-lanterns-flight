// Ballast & Lanterns — Full-canvas screens: Atlas/Title, Cargo Loading, Hangar (8 craft + 48 refits), Feats (60), Debrief, Crash, Pause.

import { AIRCRAFT, CONTRACTS, FEATS, ROUTES, SEASONS, getAircraftById, getRefitsForSlot } from './catalog.js';
import { autoLoadManifest, computeLoadMetrics, findBestBayForCrate, loadCrateIntoBay, unloadBay } from './cargo.js';
import { FONTS, GAME_SUBTITLE, GAME_TITLE, LANDING_GRADES, PALETTE, REFIT_SLOTS, TOTALS, clamp, formatSilver } from './config.js';
import { buyOrEquipRefit, getCatalogStats, getEquippedForAircraft, unlockOrSelectAircraft } from './missions.js';
import { drawBrassButton, drawPaperPanel, rrect, txt } from './render-hud.js';

export function createScreenState() {
  return { routePage: 0, selectedCrateUid: null, refitSlotIdx: 0, featCategory: 'All', featPage: 0, hangarNotice: '', hangarNoticeTtl: 0 };
}

// 1. TITLE & 720-SORTIE ATLAS SCREEN (Immediately playable via Enter or Click)
export function renderAtlasScreen(ctx, app, w, h) {
  const { profile, sortie, input, ui } = app;
  const stats = getCatalogStats(profile);
  const craft = getAircraftById(profile.selectedAircraftId);

  ctx.save();
  ctx.fillStyle = 'rgba(5, 19, 24, 0.62)';
  ctx.fillRect(0, 0, w, h);

  const pad = 16, headH = 82;
  drawPaperPanel(ctx, pad, pad, w - pad * 2, headH, { radius: 9 });
  txt(ctx, GAME_TITLE, pad + 20, pad + 11, `bold 26px ${FONTS.display}`, PALETTE.inkDark);
  txt(ctx, `${TOTALS.SORTIES} SORTIES · ${TOTALS.AIRCRAFT} AIRCRAFT · ${TOTALS.REFITS} REFITS · ${TOTALS.FEATS} FEATS · ${TOTALS.CARGO_KINDS} CARGO KINDS`, pad + 20, pad + 42, `bold 11.5px ${FONTS.mono}`, PALETTE.brassDark);
  txt(ctx, `${GAME_SUBTITLE}  —  The plane you load is the plane you fly.`, pad + 20, pad + 59, `11px ${FONTS.ui}`, PALETTE.inkMid);

  const navY = pad + 16, btnW = 114;
  drawBrassButton(ctx, input, 'nav_mute', w - pad - 92, navY, 76, 48, profile.muted ? 'MUTED' : 'AUDIO', () => app.handleAction('MUTE'), { sub: '[M]' });
  drawBrassButton(ctx, input, 'nav_feats', w - pad - 92 - btnW - 8, navY, btnW, 48, `FEATS ${stats.featsDone}/${TOTALS.FEATS}`, () => app.openFeats(), { sub: '[B] LEDGER' });
  drawBrassButton(ctx, input, 'nav_hangar', w - pad - 92 - (btnW + 8) * 2, navY, btnW, 48, `HANGAR ${stats.aircraftOwned}/${TOTALS.AIRCRAFT}`, () => app.openHangar(), { sub: '[H] 48 REFITS' });

  const balX = w - pad - 92 - (btnW + 8) * 2 - 142;
  rrect(ctx, balX, navY, 132, 48, 6, '#173036', PALETTE.brassMid, 1.5);
  txt(ctx, 'TREASURY & LOG', balX + 66, navY + 8, `bold 9.5px ${FONTS.mono}`, PALETTE.brassBright, 'center');
  txt(ctx, formatSilver(profile.silver), balX + 66, navY + 21, `bold 14px ${FONTS.mono}`, PALETTE.lanternCore, 'center');
  txt(ctx, `${stats.sortiesDone}/${TOTALS.SORTIES} SORTIES`, balX + 66, navY + 36, `9.5px ${FONTS.mono}`, PALETTE.lanternGold, 'center');

  const bodyY = pad + headH + 12, bodyH = h - bodyY - pad;
  const col1W = clamp(Math.round(w * 0.28), 310, 380);
  const col3W = clamp(Math.round(w * 0.27), 300, 360);
  const col2W = w - pad * 2 - col1W - col3W - 24;

  // COLUMN 1: 30 VALLEY ROUTES
  drawPaperPanel(ctx, pad, bodyY, col1W, bodyH, { radius: 8 });
  txt(ctx, 'VALLEY ROUTES (30)', pad + 16, bodyY + 13, `bold 13px ${FONTS.display}`, PALETTE.inkDark);

  const pageSize = 10, maxPage = Math.ceil(ROUTES.length / pageSize) - 1;
  ui.routePage = clamp(ui.routePage, 0, maxPage);
  for (let p = 0; p <= maxPage; p++) {
    drawBrassButton(ctx, input, `rpage_${p}`, pad + col1W - 14 - (maxPage - p + 1) * 44, bodyY + 10, 40, 22, `${p * 10 + 1}-${(p + 1) * 10}`, () => {
      ui.routePage = p; app.audio.playUiClick();
    }, { active: ui.routePage === p, fontSize: 10 });
  }

  const rowH = Math.floor((bodyH - 54) / pageSize);
  for (let i = 0; i < pageSize; i++) {
    const rIdx = ui.routePage * pageSize + i, r = ROUTES[rIdx];
    if (!r) break;
    const ry = bodyY + 40 + i * rowH, sel = rIdx === profile.selectedRouteIdx;
    const cleared = profile.stats.routesCleared.includes(rIdx), id = `route_${rIdx}`;
    input.addHit(id, pad + 12, ry, col1W - 24, rowH - 4, () => app.selectSortieCombo(rIdx, profile.selectedSeasonIdx, profile.selectedContractIdx));
    rrect(ctx, pad + 12, ry, col1W - 24, rowH - 4, 5, sel ? '#1e424a' : input.isHover(id) ? '#f6ecd6' : PALETTE.paperWarm, sel ? PALETTE.brassBright : PALETTE.paperBorder, sel ? 1.8 : 1);
    txt(ctx, `${r.id}  ${r.name}`, pad + 20, ry + 6, `bold 12px ${FONTS.ui}`, sel ? PALETTE.lanternCore : PALETTE.inkDark);
    txt(ctx, `${r.region} · ${r.distKm}km · ${r.gates} gates · wind ${r.wind}kt`, pad + 20, ry + 23, `10px ${FONTS.mono}`, sel ? PALETTE.lanternCream : PALETTE.inkMuted);
    txt(ctx, '★'.repeat(r.diff) + '☆'.repeat(5 - r.diff), pad + col1W - 20, ry + 6, `10px ${FONTS.mono}`, sel ? PALETTE.lanternGold : PALETTE.brassDark, 'right');
    txt(ctx, cleared ? 'CLEARED' : `${r.pay} Ag`, pad + col1W - 20, ry + 23, `10px ${FONTS.mono}`, cleared ? PALETTE.sageOk : sel ? PALETTE.lanternCream : PALETTE.inkMuted, 'right');
  }

  // COLUMN 2: 6 SEASONS + 4 CONTRACTS
  const col2X = pad + col1W + 12;
  drawPaperPanel(ctx, col2X, bodyY, col2W, bodyH, { radius: 8 });
  txt(ctx, 'SEASON & VALLEY WEATHER (6)', col2X + 16, bodyY + 13, `bold 13px ${FONTS.display}`, PALETTE.inkDark);

  const sColW = Math.floor((col2W - 48) / 3), sRowH = 74;
  for (let s = 0; s < SEASONS.length; s++) {
    const sea = SEASONS[s], sx = col2X + 16 + (s % 3) * (sColW + 8), sy = bodyY + 38 + Math.floor(s / 3) * (sRowH + 8);
    const sel = s === profile.selectedSeasonIdx, id = `season_${s}`;
    input.addHit(id, sx, sy, sColW, sRowH, () => app.selectSortieCombo(profile.selectedRouteIdx, s, profile.selectedContractIdx));
    rrect(ctx, sx, sy, sColW, sRowH, 6, sel ? '#1d4048' : input.isHover(id) ? '#f7eed9' : PALETTE.paperWarm, sel ? PALETTE.brassBright : PALETTE.paperBorder, sel ? 2 : 1);
    ctx.fillStyle = sea.skyHoriz; ctx.fillRect(sx + 6, sy + 6, sColW - 12, 8);
    ctx.fillStyle = sea.lanternTint; ctx.fillRect(sx + 10, sy + 8, 18, 4);
    txt(ctx, sea.name, sx + 8, sy + 20, `bold 12px ${FONTS.ui}`, sel ? PALETTE.lanternCore : PALETTE.inkDark);
    txt(ctx, `ρ ${sea.density.toFixed(2)} · Wind ×${sea.windMult.toFixed(2)}`, sx + 8, sy + 38, `bold 10px ${FONTS.mono}`, sel ? PALETTE.lanternGold : PALETTE.brassDark);
    txt(ctx, `Pay ×${sea.payMult.toFixed(2)} · ${sea.precip.toUpperCase()}`, sx + 8, sy + 54, `10px ${FONTS.mono}`, sel ? PALETTE.lanternCream : PALETTE.inkMid);
  }

  const conTop = bodyY + 212;
  txt(ctx, 'CARGO CONTRACT CHARTER (4)', col2X + 16, conTop, `bold 13px ${FONTS.display}`, PALETTE.inkDark);
  const cH = Math.floor((bodyH - (conTop - bodyY) - 44) / 4);
  for (let c = 0; c < CONTRACTS.length; c++) {
    const con = CONTRACTS[c], cy = conTop + 26 + c * cH, sel = c === profile.selectedContractIdx, id = `contract_${c}`;
    input.addHit(id, col2X + 16, cy, col2W - 32, cH - 8, () => app.selectSortieCombo(profile.selectedRouteIdx, profile.selectedSeasonIdx, c));
    rrect(ctx, col2X + 16, cy, col2W - 32, cH - 8, 6, sel ? '#1e424a' : input.isHover(id) ? '#f7eed9' : PALETTE.paperWarm, sel ? PALETTE.brassBright : PALETTE.paperBorder, sel ? 2 : 1);
    txt(ctx, `${con.id} · ${con.name}`, col2X + 26, cy + 8, `bold 13px ${FONTS.display}`, sel ? PALETTE.lanternCore : PALETTE.inkDark);
    txt(ctx, `PAY ×${con.payMult.toFixed(2)} · ${con.bonusGates} BONUS GATES (×1.6)`, col2X + col2W - 26, cy + 10, `bold 11px ${FONTS.mono}`, sel ? PALETTE.lanternGold : PALETTE.brassDark, 'right');
    txt(ctx, con.desc, col2X + 26, cy + 29, `11px ${FONTS.ui}`, sel ? PALETTE.lanternCream : PALETTE.inkMid);
  }

  // COLUMN 3: SELECTED SORTIE BRIEF & LAUNCH
  const col3X = col2X + col2W + 12;
  drawPaperPanel(ctx, col3X, bodyY, col3W, bodyH, { radius: 8, border: PALETTE.brassBright });
  rrect(ctx, col3X + 14, bodyY + 14, col3W - 28, 62, 6, '#163138');
  txt(ctx, `SORTIE #${sortie.sortieNumber} OF ${TOTALS.SORTIES}  ·  ${sortie.code}`, col3X + col3W * 0.5, bodyY + 23, `bold 10.5px ${FONTS.mono}`, PALETTE.lanternGold, 'center');
  txt(ctx, sortie.route.name, col3X + col3W * 0.5, bodyY + 41, `bold 17px ${FONTS.display}`, PALETTE.lanternCore, 'center');
  const doneThis = profile.completedSorties.includes(sortie.sortieIndex);
  txt(ctx, doneThis ? '✓ LOGGED IN COURIER LEDGER' : `${sortie.season.name} · ${sortie.contract.name}`, col3X + col3W * 0.5, bodyY + 61, `10px ${FONTS.mono}`, doneThis ? PALETTE.sageLight : PALETTE.lanternCream, 'center');

  const rows = [
    ['Landmark', sortie.route.landmark],
    ['Distance', `${sortie.route.distKm.toFixed(1)} km (${sortie.gates.length} Lantern Gates)`],
    ['Crosswind', `${sortie.windBaseX >= 0 ? 'Right' : 'Left'} ${Math.abs(Math.round(sortie.windBaseX))} kt (±${sortie.windGustAmp.toFixed(1)} gust)`],
    ['Air Density', `ρ ${sortie.airDensity.toFixed(2)} (${sortie.airDensity < 0.96 ? 'Thin/High Stall' : sortie.airDensity > 1.04 ? 'Dense/Strong Lift' : 'Standard'})`],
    ['Arrival Strip', `${sortie.runwayLen} m lit strip + Target Ring`],
    ['Contract Base', `${formatSilver(sortie.payBase)} + Cargo Manifest`],
    ['Assigned Craft', `${craft.name} (${craft.bays.length} bays, ${craft.maxLoad}kg)`],
    ['Manifest', `${sortie.manifest.length} crates ready on apron`],
  ];
  let ty = bodyY + 90;
  for (let i = 0; i < rows.length; i++) {
    txt(ctx, rows[i][0].toUpperCase(), col3X + 18, ty, `bold 10.5px ${FONTS.mono}`, PALETTE.brassDark);
    txt(ctx, rows[i][1], col3X + col3W - 18, ty, `11px ${FONTS.ui}`, PALETTE.inkDark, 'right');
    ctx.strokeStyle = 'rgba(155, 119, 72, 0.28)';
    ctx.beginPath(); ctx.moveTo(col3X + 18, ty + 18); ctx.lineTo(col3X + col3W - 18, ty + 18); ctx.stroke();
    ty += 26;
  }

  rrect(ctx, col3X + 16, ty + 8, col3W - 32, 66, 5, '#e7d7b4', PALETTE.brassMid, 1.2);
  txt(ctx, 'THE PLANE YOU LOAD IS THE PLANE YOU FLY', col3X + col3W * 0.5, ty + 18, `bold 11px ${FONTS.mono}`, PALETTE.inkDark, 'center');
  txt(ctx, 'Every crate shifts wing flex, stall speed & climb.', col3X + col3W * 0.5, ty + 36, `10.5px ${FONTS.ui}`, PALETTE.inkMid, 'center');
  txt(ctx, 'Press [X] mid-flight to jettison ballast anytime.', col3X + col3W * 0.5, ty + 52, `10.5px ${FONTS.ui}`, PALETTE.inkMid, 'center');

  const ctaY = bodyY + bodyH - 114;
  drawBrassButton(ctx, input, 'btn_load_fly', col3X + 16, ctaY, col3W - 32, 50, 'LOAD CARGO & FLY', () => app.openLoadScreen(), { primary: true, fontSize: 15, sub: '[Enter] OPEN CARGO BAY APRON' });
  drawBrassButton(ctx, input, 'btn_quick_fly', col3X + 16, ctaY + 58, col3W - 32, 40, 'QUICK LAUNCH (AUTO-BALANCED)', () => app.quickLaunchSortie(), { fontSize: 12, sub: 'Load balanced manifest & take off immediately' });
  ctx.restore();
}

// 2. CARGO LOADING SCREEN (?shot=load — Live plane sag, wing flex, bay grid, live stall/climb)
export function renderLoadScreen(ctx, app, w, h) {
  const { profile, sortie, loadBays, input, ui } = app;
  const craft = getAircraftById(profile.selectedAircraftId);
  const equipped = getEquippedForAircraft(profile, craft.id);
  const metrics = computeLoadMetrics(craft, equipped, loadBays, null, null, sortie.airDensity, 1);
  const emptyM = computeLoadMetrics(craft, equipped, loadBays.map((b) => ({ ...b, crate: null })), null, null, sortie.airDensity, 1);

  ctx.save();
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#071920'); bg.addColorStop(0.65, '#102e36'); bg.addColorStop(1, '#183e47');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 9; i++) {
    const lx = ((i + 0.5) / 9) * w;
    const g = ctx.createRadialGradient(lx, 26, 2, lx, 26, 56);
    g.addColorStop(0, 'rgba(255, 240, 198, 0.35)'); g.addColorStop(1, 'rgba(255, 240, 198, 0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, 26, 56, 0, Math.PI * 2); ctx.fill();
  }

  const pad = 14, topH = 64;
  drawPaperPanel(ctx, pad, pad, w - pad * 2, topH, { radius: 8 });
  txt(ctx, `CARGO APRON · ${craft.name.toUpperCase()}`, pad + 18, pad + 10, `bold 20px ${FONTS.display}`, PALETTE.inkDark);
  txt(ctx, `SORTIE #${sortie.sortieNumber}/720 (${sortie.code}) · ${sortie.route.name} · ${sortie.season.name} (ρ ${sortie.airDensity.toFixed(2)}) · ${sortie.contract.name}`, pad + 18, pad + 37, `bold 11px ${FONTS.mono}`, PALETTE.brassDark);
  drawBrassButton(ctx, input, 'load_back', w - pad - 116, pad + 13, 102, 38, 'ATLAS', () => app.openAtlas(), { sub: '[Esc]' });
  drawBrassButton(ctx, input, 'load_hangar', w - pad - 232, pad + 13, 108, 38, 'HANGAR', () => app.openHangar(), { sub: '[H] REFITS' });

  const bodyY = pad + topH + 10, bodyH = h - bodyY - pad;
  const col1W = clamp(Math.round(w * 0.30), 330, 400);
  const col3W = clamp(Math.round(w * 0.27), 300, 360);
  const col2W = w - pad * 2 - col1W - col3W - 20;

  // COLUMN 1: LIVE AIRCRAFT SAG & WING-FLEX PREVIEWS
  drawPaperPanel(ctx, pad, bodyY, col1W, bodyH, { radius: 8 });
  txt(ctx, 'LIVE AIRFRAME LOAD PREVIEW', pad + 16, bodyY + 13, `bold 13px ${FONTS.display}`, PALETTE.inkDark);
  const bandCol = { LIGHT: PALETTE.sageOk, BALANCED: '#2f6a64', HEAVY: PALETTE.ochreWarn, OVERLOAD: PALETTE.crimsonAlert }[metrics.safetyBand];
  rrect(ctx, pad + col1W - 108, bodyY + 10, 92, 22, 4, bandCol);
  txt(ctx, metrics.safetyBand, pad + col1W - 62, bodyY + 21, `bold 10.5px ${FONTS.mono}`, PALETTE.lanternCore, 'center', 'middle');

  const prevX = pad + 14, prevW = col1W - 28, frontY = bodyY + 40, frontH = Math.floor((bodyH - 122) * 0.52);
  drawFrontFlexPreview(ctx, prevX, frontY, prevW, frontH, craft, loadBays, metrics);
  drawSideSagPreview(ctx, prevX, frontY + frontH + 10, prevW, Math.floor((bodyH - 122) * 0.48), craft, loadBays, metrics);

  const presetY = bodyY + bodyH - 54, pw = Math.floor((prevW - 18) / 4);
  [['pre_bal', 'BALANCED', 'balanced'], ['pre_hvy', 'MAX PAY', 'heavy'], ['pre_lgt', 'LIGHT', 'light'], ['pre_clr', 'CLEAR', 'clear']].forEach(([id, lbl, mode], i) => {
    drawBrassButton(ctx, input, id, prevX + i * (pw + 6), presetY, pw, 38, lbl, () => {
      if (mode === 'clear') loadBays.forEach((b) => { b.crate = null; });
      else autoLoadManifest(loadBays, sortie.manifest, metrics.maxLoad, mode);
      ui.selectedCrateUid = null; app.audio.playUiClick();
    }, { fontSize: 10.5 });
  });

  // COLUMN 2: BAY GRID + BALANCE BAR + MANIFEST CRATES
  const col2X = pad + col1W + 10;
  drawPaperPanel(ctx, col2X, bodyY, col2W, bodyH, { radius: 8 });
  txt(ctx, `CARGO BAYS (${metrics.loadedCount}/${metrics.capacityCount}) — CLICK BAY TO LOAD/UNLOAD`, col2X + 16, bodyY + 13, `bold 13px ${FONTS.display}`, PALETTE.inkDark);

  const groups = [
    { title: `LEFT WING (${metrics.leftMass}kg)`, list: loadBays.filter((b) => b.side === 'L') },
    { title: `CENTER KEEL (${metrics.centerMass}kg)`, list: loadBays.filter((b) => b.side === 'C') },
    { title: `RIGHT WING (${metrics.rightMass}kg)`, list: loadBays.filter((b) => b.side === 'R') },
  ];
  const maxRows = Math.max(...groups.map((g) => g.list.length), 2);
  const bayTop = bodyY + 38, bayAreaH = clamp(maxRows * 58 + 24, 150, 210), bayColW = Math.floor((col2W - 48) / 3);
  const loadedUids = new Set(loadBays.filter((b) => b.crate).map((b) => b.crate.uid));

  groups.forEach((grp, g) => {
    const gx = col2X + 16 + g * (bayColW + 8);
    txt(ctx, grp.title, gx + bayColW * 0.5, bayTop, `bold 10px ${FONTS.mono}`, PALETTE.brassDark, 'center');
    const slotH = Math.min(54, Math.floor((bayAreaH - 22) / Math.max(1, grp.list.length)));
    grp.list.forEach((b, i) => {
      const by = bayTop + 18 + i * slotH, id = `bay_${b.index}`, hover = input.isHover(id);
      input.addHit(id, gx, by, bayColW, slotH - 6, () => {
        if (b.crate) { unloadBay(loadBays, b.index); app.audio.playUiClick(); }
        else if (ui.selectedCrateUid) {
          const cr = sortie.manifest.find((c) => c.uid === ui.selectedCrateUid && !loadedUids.has(c.uid));
          if (cr && cr.massKg <= b.maxKg) { loadCrateIntoBay(loadBays, b.index, cr); ui.selectedCrateUid = null; app.audio.playUiClick(true); }
        }
      });
      if (b.crate) {
        rrect(ctx, gx, by, bayColW, slotH - 6, 5, b.crate.color, hover ? PALETTE.crimsonAlert : PALETTE.woodMahogany, hover ? 2.2 : 1.5);
        ctx.fillStyle = b.crate.bandColor; ctx.fillRect(gx + 2, by + 2, 7, slotH - 10);
        txt(ctx, `${b.id}: ${b.crate.short} (${b.crate.massKg}kg)`, gx + 14, by + 7, `bold 11px ${FONTS.mono}`, PALETTE.inkDark);
        txt(ctx, `${b.crate.pay} Ag${b.crate.fragility >= 0.5 ? ' · FRAGILE' : ''}`, gx + 14, by + 24, `10px ${FONTS.mono}`, '#242b26');
      } else {
        ctx.setLineDash([4, 3]);
        rrect(ctx, gx, by, bayColW, slotH - 6, 5, hover ? '#f4e7c9' : '#e4d5b2', ui.selectedCrateUid ? PALETTE.sageOk : PALETTE.paperBorder, 1.4);
        ctx.setLineDash([]);
        txt(ctx, `${b.id} · ${b.label}`, gx + bayColW * 0.5, by + 8, `bold 10.5px ${FONTS.mono}`, PALETTE.inkMid, 'center');
        txt(ctx, `Empty (max ${b.maxKg}kg)`, gx + bayColW * 0.5, by + 24, `9.5px ${FONTS.mono}`, PALETTE.inkMuted, 'center');
      }
    });
  });

  const balY = bayTop + bayAreaH + 4;
  drawLoadBalanceBar(ctx, col2X + 16, balY, col2W - 32, 46, metrics);

  const shelfTop = balY + 56;
  txt(ctx, 'MANIFEST CRATES — CLICK TO LOAD INTO BEST BAY', col2X + 16, shelfTop, `bold 12px ${FONTS.display}`, PALETTE.inkDark);
  const cw = Math.floor((col2W - 40) / 2), ch = Math.floor((bodyY + bodyH - (shelfTop + 24) - 12) / 4);

  sortie.manifest.forEach((c, i) => {
    const sx = col2X + 16 + (i % 2) * (cw + 8), sy = shelfTop + 24 + Math.floor(i / 2) * ch;
    const isLoaded = loadedUids.has(c.uid), isSel = ui.selectedCrateUid === c.uid, id = `crate_${i}`;
    if (!isLoaded) {
      input.addHit(id, sx, sy, cw, ch - 6, () => {
        const best = findBestBayForCrate(loadBays, c, metrics.maxLoad);
        if (best !== -1) { loadCrateIntoBay(loadBays, best, c); ui.selectedCrateUid = null; app.audio.playUiClick(true); }
        else { ui.selectedCrateUid = c.uid; app.audio.playUiClick(false); }
      });
    }
    ctx.globalAlpha = isLoaded ? 0.52 : 1;
    rrect(ctx, sx, sy, cw, ch - 6, 5, isLoaded ? '#d9cba9' : isSel ? '#214850' : input.isHover(id) ? '#f7eed8' : PALETTE.paperWarm, isSel ? PALETTE.brassBright : PALETTE.paperBorder, isSel ? 1.8 : 1);
    ctx.fillStyle = c.color; ctx.fillRect(sx + 7, sy + 7, 16, ch - 20);
    ctx.fillStyle = c.bandColor; ctx.fillRect(sx + 7, sy + (ch - 6) * 0.42, 16, 5);
    txt(ctx, c.name, sx + 30, sy + 7, `bold 11px ${FONTS.ui}`, isSel ? PALETTE.lanternCore : PALETTE.inkDark);
    const tag = c.fragility >= 0.6 ? ' · FRAGILE' : c.massKg >= 95 ? ' · HEAVY' : '';
    txt(ctx, `${c.massKg}kg · ${c.pay} Ag${tag}`, sx + 30, sy + 24, `bold 10px ${FONTS.mono}`, isSel ? PALETTE.lanternGold : PALETTE.brassDark);
    if (isLoaded) txt(ctx, 'LOADED', sx + cw - 8, sy + 14, `bold 10px ${FONTS.mono}`, PALETTE.sageOk, 'right');
    ctx.globalAlpha = 1;
  });

  // COLUMN 3: LIVE STALL / CLIMB / TRIM TELEMETRY
  const col3X = col2X + col2W + 10;
  drawPaperPanel(ctx, col3X, bodyY, col3W, bodyH, { radius: 8, border: PALETTE.brassBright });
  txt(ctx, 'LIVE FLIGHT MODEL TELEMETRY', col3X + 16, bodyY + 13, `bold 13px ${FONTS.display}`, PALETTE.inkDark);

  const sDiff = metrics.stallSpeedKt - emptyM.stallSpeedKt, cDiff = metrics.bestClimbFpm - emptyM.bestClimbFpm;
  const gauges = [
    ['CARGO LOAD / CAPACITY', `${metrics.cargoMass} / ${metrics.maxLoad} kg`, `Total ${Math.round(metrics.totalMass)}kg · ${metrics.wingLoading.toFixed(1)} kg/m²`, clamp(metrics.loadRatio, 0, 1.15) / 1.15, metrics.loadRatio > 1 ? PALETTE.crimsonAlert : metrics.loadRatio > 0.75 ? PALETTE.ochreWarn : PALETTE.sageOk],
    ['STALL SPEED (FLAPS 1)', `${metrics.stallSpeedKt.toFixed(1)} kt`, `${sDiff >= 0 ? '+' : ''}${sDiff.toFixed(1)}kt from cargo · Clean ${Math.round(metrics.cleanStallKt)}kt`, clamp((metrics.stallSpeedKt - 26) / 50, 0, 1), metrics.stallSpeedKt > 58 ? PALETTE.crimsonAlert : metrics.stallSpeedKt > 48 ? PALETTE.ochreWarn : PALETTE.sageOk],
    ['BEST CLIMB RATE', `+${metrics.bestClimbFpm} fpm`, `${cDiff >= 0 ? '+' : ''}${cDiff} fpm from cargo · Drops when heavy`, clamp(metrics.bestClimbFpm / 1100, 0, 1), metrics.bestClimbFpm < 380 ? PALETTE.crimsonAlert : metrics.bestClimbFpm < 560 ? PALETTE.ochreWarn : PALETTE.sageOk],
    ['TURN RATE & TRIM', `${Math.round(metrics.turnRateDegS)}°/s · Trim ${metrics.trimAngleDeg >= 0 ? '+' : ''}${metrics.trimAngleDeg.toFixed(1)}°`, `Wing flex ${Math.round(metrics.wingFlex * 100)}% · Gear sag ${Math.round(metrics.gearSag * 100)}%`, clamp(metrics.turnRateDegS / 60, 0, 1), PALETTE.slateInfo],
    ['FUEL BURN & CRUISE', `${metrics.fuelBurnPerMin.toFixed(1)} kg/m · ${Math.round(metrics.maxSpeedKt)} kt`, `Tank ${metrics.fuelCap}kg · Air ρ ${sortie.airDensity.toFixed(2)}`, clamp(metrics.maxSpeedKt / 150, 0, 1), PALETTE.brassDark],
  ];
  const gStep = Math.floor((bodyH - 220) / gauges.length);
  gauges.forEach(([lbl, val, delta, frac, col], i) => {
    const gy = bodyY + 40 + i * gStep, bx = col3X + 22, bw = col3W - 44;
    rrect(ctx, col3X + 14, gy, col3W - 28, gStep - 8, 5, '#15292f', PALETTE.brassMid, 1.2);
    txt(ctx, lbl, bx, gy + 7, `bold 9.5px ${FONTS.mono}`, PALETTE.brassBright);
    txt(ctx, val, col3X + col3W - 22, gy + 6, `bold 13px ${FONTS.mono}`, PALETTE.lanternCore, 'right');
    ctx.fillStyle = '#091519'; ctx.fillRect(bx, gy + 26, bw, 9);
    ctx.fillStyle = col; ctx.fillRect(bx, gy + 26, bw * clamp(frac, 0.04, 1), 9);
    txt(ctx, delta, bx, gy + 40, `9.5px ${FONTS.mono}`, PALETTE.lanternCream);
  });

  const payY = bodyY + bodyH - 166;
  rrect(ctx, col3X + 14, payY, col3W - 28, 76, 6, '#e7d8b6', PALETTE.brassMid, 1.4);
  txt(ctx, 'BASE CONTRACT PAY', col3X + 24, payY + 10, `bold 10.5px ${FONTS.mono}`, PALETTE.inkMid);
  txt(ctx, 'LOADED MANIFEST PAY', col3X + 24, payY + 29, `bold 10.5px ${FONTS.mono}`, PALETTE.inkMid);
  txt(ctx, 'EST. DELIVERY TOTAL', col3X + 24, payY + 51, `bold 12px ${FONTS.mono}`, PALETTE.inkDark);
  txt(ctx, formatSilver(sortie.payBase), col3X + col3W - 24, payY + 10, `bold 11px ${FONTS.mono}`, PALETTE.inkDark, 'right');
  txt(ctx, formatSilver(metrics.manifestPay), col3X + col3W - 24, payY + 29, `bold 11px ${FONTS.mono}`, PALETTE.inkDark, 'right');
  txt(ctx, formatSilver(sortie.payBase + metrics.manifestPay), col3X + col3W - 24, payY + 50, `bold 14px ${FONTS.mono}`, PALETTE.sageOk, 'right');

  drawBrassButton(ctx, input, 'load_launch', col3X + 14, bodyY + bodyH - 78, col3W - 28, 60, 'LAUNCH SORTIE', () => app.launchLoadedSortie(), {
    primary: true, fontSize: 16, sub: `[Enter] FLY WITH ${metrics.cargoMass}kg · STALL ${Math.round(metrics.stallSpeedKt)}kt`,
  });
  ctx.restore();
}

function drawBlueprintGrid(ctx, x, y, w, h, cx) {
  // Subtle blueprint drafting grid + warm overhead hangar lantern wash
  const lamp = ctx.createRadialGradient(cx, y + 26, 6, cx, y + 40, Math.max(w, h) * 0.72);
  lamp.addColorStop(0, 'rgba(255, 232, 174, 0.16)');
  lamp.addColorStop(0.5, 'rgba(72, 138, 144, 0.08)');
  lamp.addColorStop(1, 'rgba(15, 36, 42, 0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);

  ctx.strokeStyle = 'rgba(130, 194, 198, 0.10)';
  ctx.lineWidth = 0.8;
  for (let gx = x + 24; gx < x + w - 8; gx += 24) {
    ctx.beginPath(); ctx.moveTo(gx, y + 24); ctx.lineTo(gx, y + h - 18); ctx.stroke();
  }
  for (let gy = y + 32; gy < y + h - 16; gy += 24) {
    ctx.beginPath(); ctx.moveTo(x + 10, gy); ctx.lineTo(x + w - 10, gy); ctx.stroke();
  }
  // Center datum axis
  ctx.strokeStyle = 'rgba(226, 187, 124, 0.22)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(cx, y + 26); ctx.lineTo(cx, y + h - 18); ctx.stroke();
  ctx.setLineDash([]);
}

function drawFrontFlexPreview(ctx, x, y, w, h, craft, bays, metrics) {
  ctx.save();
  rrect(ctx, x, y, w, h, 6, '#0f242a', PALETTE.brassMid, 1.4);
  const cx = x + w * 0.5;
  drawBlueprintGrid(ctx, x, y, w, h, cx);

  const apronY = y + h - 28;
  const sag = metrics.gearSag * 16;
  const flex = metrics.wingFlex * 22;
  const planeY = y + h * 0.50 + sag * 0.65;
  const halfSpan = Math.min(w * 0.44, craft.wingSpanPx * 0.72);

  // Apron tarmac & center tick
  ctx.fillStyle = '#0a181d';
  ctx.fillRect(x + 6, apronY, w - 12, y + h - apronY - 6);
  ctx.strokeStyle = PALETTE.brassMid; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 10, apronY); ctx.lineTo(x + w - 10, apronY); ctx.stroke();

  // Unloaded wing datum line
  ctx.strokeStyle = 'rgba(246, 227, 180, 0.32)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.moveTo(cx - halfSpan, planeY - 12); ctx.lineTo(cx + halfSpan, planeY - 12); ctx.stroke();
  ctx.setLineDash([]);

  // Translucent prop blur disc
  ctx.fillStyle = 'rgba(246, 224, 174, 0.14)';
  ctx.strokeStyle = 'rgba(246, 224, 174, 0.42)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(cx, planeY - 2, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Undercarriage V-struts, cross-axle & brass-hub wheels
  const gx = 32;
  ctx.strokeStyle = PALETTE.brassMid; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 12, planeY + 9); ctx.lineTo(cx - gx, apronY - 8);
  ctx.moveTo(cx + 12, planeY + 9); ctx.lineTo(cx + gx, apronY - 8);
  ctx.moveTo(cx - gx, apronY - 8); ctx.lineTo(cx + gx, apronY - 8);
  ctx.stroke();
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#151d21';
    ctx.beginPath(); ctx.ellipse(cx + s * gx, apronY - 7, 7, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.brassBright;
    ctx.beginPath(); ctx.arc(cx + s * gx, apronY - 7, 3, 0, Math.PI * 2); ctx.fill();
  }

  // Lashed cargo crates on racks with straps & codes
  for (let i = 0; i < bays.length; i++) {
    const b = bays[i], bx = cx + b.vx * halfSpan * 1.44, f = Math.abs(bx - cx) / Math.max(1, halfSpan);
    const wingY = (craft.wingStyle === 'biplane' ? planeY + 8 : planeY - 6) + flex * f * f;
    const by = b.side === 'C' ? planeY + 18 : wingY + 11;
    if (b.crate) {
      const cw = clamp(18 + b.crate.massKg * 0.09, 19, 30), ch = clamp(14 + b.crate.massKg * 0.06, 14, 22);
      ctx.strokeStyle = '#3d2210'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx - cw * 0.32, wingY); ctx.lineTo(bx - cw * 0.32, by + ch);
      ctx.moveTo(bx + cw * 0.32, wingY); ctx.lineTo(bx + cw * 0.32, by + ch);
      ctx.stroke();
      rrect(ctx, bx - cw * 0.5, by, cw, ch, 2.5, b.crate.color, PALETTE.brassBright, 1.3);
      ctx.fillStyle = b.crate.bandColor; ctx.fillRect(bx - cw * 0.46, by + ch * 0.36, cw * 0.92, 4);
      txt(ctx, b.crate.short, bx, by + ch * 0.56, `bold 7.5px ${FONTS.mono}`, PALETTE.inkDark, 'center', 'middle');
    } else {
      ctx.strokeStyle = 'rgba(226, 187, 124, 0.42)'; ctx.lineWidth = 1.2;
      ctx.strokeRect(bx - 8, by + 2, 16, 8);
    }
  }

  // Wings + interplane struts / parasol struts
  const drawW = (yo, sm, col, lw) => {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - halfSpan * sm, planeY + yo + flex * sm);
    ctx.quadraticCurveTo(cx, planeY + yo - 4, cx + halfSpan * sm, planeY + yo + flex * sm); ctx.stroke();
  };
  if (craft.wingStyle === 'biplane') {
    drawW(8, 0.88, PALETTE.fabricShade, 7);
    ctx.strokeStyle = PALETTE.woodCedar; ctx.lineWidth = 2.4;
    for (const f of [-0.62, -0.32, 0.32, 0.62]) {
      const sx = cx + halfSpan * f, d = flex * f * f;
      ctx.beginPath(); ctx.moveTo(sx, planeY + 8 + d * 0.88); ctx.lineTo(sx, planeY - 14 + d); ctx.stroke();
    }
    drawW(-14, 1.0, PALETTE.fabricCream, 8);
  } else if (craft.wingStyle === 'parasol') {
    ctx.strokeStyle = PALETTE.brassMid; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 12, planeY + 2); ctx.lineTo(cx - 24, planeY - 16);
    ctx.moveTo(cx + 12, planeY + 2); ctx.lineTo(cx + 24, planeY - 16);
    ctx.moveTo(cx - 22, planeY + 4); ctx.lineTo(cx - halfSpan * 0.48, planeY - 15 + flex * 0.22);
    ctx.moveTo(cx + 22, planeY + 4); ctx.lineTo(cx + halfSpan * 0.48, planeY - 15 + flex * 0.22);
    ctx.stroke();
    drawW(-16, 1.0, PALETTE.fabricCream, 8.5);
  } else {
    drawW(-6, 1.0, PALETTE.fabricCream, 8.5);
  }

  // Fuselage, cowling & tail fin silhouette
  ctx.fillStyle = PALETTE.fabricShade;
  ctx.beginPath(); ctx.moveTo(cx - 3.5, planeY - 8); ctx.lineTo(cx, planeY - 34); ctx.lineTo(cx + 3.5, planeY - 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.woodCedar; ctx.strokeStyle = PALETTE.brassMid; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(cx, planeY + 1, 13.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PALETTE.lanternGold; ctx.beginPath(); ctx.arc(cx, planeY - 9, 6.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.brassBright; ctx.beginPath(); ctx.arc(cx, planeY + 1, 4.2, 0, Math.PI * 2); ctx.fill();

  // Wingtip nav dots
  ctx.fillStyle = '#e05848'; ctx.beginPath(); ctx.arc(cx - halfSpan, planeY + (craft.wingStyle === 'biplane' ? -14 : -16) + flex, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5cd097'; ctx.beginPath(); ctx.arc(cx + halfSpan, planeY + (craft.wingStyle === 'biplane' ? -14 : -16) + flex, 3.2, 0, Math.PI * 2); ctx.fill();

  txt(ctx, 'FRONT ELEVATION · WING FLEX & RACKS', x + 10, y + 8, `bold 9.5px ${FONTS.mono}`, PALETTE.lanternCream);
  txt(ctx, `FLEX ${Math.round(metrics.wingFlex * 100)}%`, x + w - 10, y + 8, `bold 9.5px ${FONTS.mono}`, PALETTE.lanternGold, 'right');
  txt(ctx, `SPAN ${(craft.wingSpanPx * 0.062).toFixed(1)}m · ${craft.wingStyle.toUpperCase()}`, x + 10, y + h - 18, `8.5px ${FONTS.mono}`, PALETTE.brassBright);
  txt(ctx, `RACKS ${metrics.loadedCount}/${metrics.capacityCount}`, x + w - 10, y + h - 18, `8.5px ${FONTS.mono}`, PALETTE.lanternCream, 'right');
  ctx.restore();
}

function drawSideSagPreview(ctx, x, y, w, h, craft, bays, metrics) {
  ctx.save();
  rrect(ctx, x, y, w, h, 6, '#0f242a', PALETTE.brassMid, 1.4);
  const cx = x + w * 0.52;
  drawBlueprintGrid(ctx, x, y, w, h, cx);

  const apronY = y + h - 26;
  const cy = y + h * 0.54 + metrics.gearSag * 10;

  ctx.fillStyle = '#0a181d';
  ctx.fillRect(x + 6, apronY, w - 12, y + h - apronY - 6);
  ctx.strokeStyle = PALETTE.brassMid; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 10, apronY); ctx.lineTo(x + w - 10, apronY); ctx.stroke();

  // Level pitch datum reference
  ctx.strokeStyle = 'rgba(246, 227, 180, 0.28)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + 18, cy); ctx.lineTo(x + w - 18, cy); ctx.stroke();
  ctx.setLineDash([]);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-metrics.trimAngleDeg * Math.PI) / 180);
  const sc = clamp(w / 285, 0.92, 1.24);
  ctx.scale(sc, sc);

  // Upper wing & struts in side profile for biplane/parasol
  if (craft.wingStyle === 'biplane' || craft.wingStyle === 'parasol') {
    ctx.strokeStyle = PALETTE.woodCedar; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(6, -10); ctx.lineTo(10, -28); ctx.moveTo(28, -9); ctx.lineTo(30, -28); ctx.stroke();
    ctx.fillStyle = PALETTE.fabricCream; ctx.strokeStyle = PALETTE.woodMahogany; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(-2, -33, 44, 7, 3); ctx.fill(); ctx.stroke();
  }

  // Sculpted fuselage & tall courier rudder
  ctx.fillStyle = PALETTE.fabricCream; ctx.strokeStyle = PALETTE.woodMahogany; ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(74, -6); ctx.lineTo(32, -14); ctx.lineTo(-78, -7);
  ctx.lineTo(-88, -32); ctx.lineTo(-70, -32); ctx.lineTo(-58, -8);
  ctx.lineTo(-78, 5); ctx.lineTo(30, 14); ctx.lineTo(74, 7);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Crimson fuselage courier stripe & rudder emblem
  ctx.fillStyle = PALETTE.crimsonAlert;
  ctx.fillRect(-62, -2, 92, 4);
  ctx.fillRect(-83, -24, 13, 5);

  // Cockpit windscreen & glowing instrument coaming
  ctx.fillStyle = PALETTE.lanternGold; ctx.strokeStyle = PALETTE.copperDeep; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.arc(12, -13, 8.5, Math.PI, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Brass radial cowling, exhaust stack & spinning propeller profile
  ctx.fillStyle = PALETTE.brassMid; ctx.strokeStyle = PALETTE.copperDeep;
  ctx.beginPath(); ctx.roundRect(68, -10, 11, 20, 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PALETTE.brassBright;
  ctx.beginPath(); ctx.arc(81, 0, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(248, 232, 190, 0.85)'; ctx.lineWidth = 2.8;
  ctx.beginPath(); ctx.moveTo(83, -30); ctx.lineTo(83, 30); ctx.stroke();

  // Belly crates visibly lashed beneath fuselage
  bays.filter((b) => b.side === 'C' && b.crate).forEach((b) => {
    const bx = b.armZ * 48 - 13;
    rrect(ctx, bx, 10, 26, 15, 2, b.crate.color, PALETTE.woodMahogany, 1.3);
    ctx.fillStyle = b.crate.bandColor; ctx.fillRect(bx + 1, 15, 24, 4);
    ctx.strokeStyle = '#3d2210'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(bx + 6, 8); ctx.lineTo(bx + 6, 25); ctx.moveTo(bx + 20, 8); ctx.lineTo(bx + 20, 25); ctx.stroke();
  });

  // Tail wheel
  ctx.fillStyle = '#182226';
  ctx.beginPath(); ctx.arc(-72, 10, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Main landing gear strut & wheel meeting apron
  ctx.strokeStyle = PALETTE.brassBright; ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(cx + 22, cy + 10); ctx.lineTo(cx + 30, apronY - 8);
  ctx.moveTo(cx + 40, cy + 9); ctx.lineTo(cx + 30, apronY - 8);
  ctx.stroke();
  ctx.fillStyle = '#161e22';
  ctx.beginPath(); ctx.arc(cx + 30, apronY - 8, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.brassMid;
  ctx.beginPath(); ctx.arc(cx + 30, apronY - 8, 3.6, 0, Math.PI * 2); ctx.fill();

  txt(ctx, 'SIDE ELEVATION · GEAR SAG & NOSE TRIM', x + 10, y + 8, `bold 9.5px ${FONTS.mono}`, PALETTE.lanternCream);
  txt(ctx, `TRIM ${metrics.trimAngleDeg >= 0 ? '+' : ''}${metrics.trimAngleDeg.toFixed(1)}°`, x + w - 10, y + 8, `bold 9.5px ${FONTS.mono}`, PALETTE.lanternGold, 'right');
  txt(ctx, `GEAR SAG ${Math.round(metrics.gearSag * 100)}%`, x + 10, y + h - 18, `8.5px ${FONTS.mono}`, PALETTE.brassBright);
  txt(ctx, `TOTAL ${Math.round(metrics.totalMass)} kg`, x + w - 10, y + h - 18, `8.5px ${FONTS.mono}`, PALETTE.lanternCream, 'right');
  ctx.restore();
}

function drawLoadBalanceBar(ctx, x, y, w, h, metrics) {
  ctx.save();
  rrect(ctx, x, y, w, h, 5, '#15282e', PALETTE.brassMid, 1.2);
  const balNorm = clamp(metrics.lateralImbalance / 180, -1, 1);
  const status = Math.abs(metrics.lateralImbalance) <= 22 ? 'BALANCED TRIM'
    : metrics.lateralImbalance > 0 ? `RIGHT HEAVY (+${Math.round(metrics.lateralImbalance)} kg·m)` : `LEFT HEAVY (${Math.round(metrics.lateralImbalance)} kg·m)`;
  txt(ctx, 'LATERAL CG BALANCE', x + 10, y + 7, `bold 10px ${FONTS.mono}`, PALETTE.brassBright);
  txt(ctx, status, x + w - 10, y + 7, `bold 10px ${FONTS.mono}`, Math.abs(balNorm) > 0.45 ? PALETTE.ochreWarn : PALETTE.sageLight, 'right');

  const bx = x + 12, bw = w - 24, by = y + 25;
  ctx.fillStyle = '#091519'; ctx.fillRect(bx, by, bw, 10);
  ctx.fillStyle = 'rgba(46, 107, 84, 0.45)'; ctx.fillRect(bx + bw * 0.38, by, bw * 0.24, 10);
  ctx.fillStyle = PALETTE.sageLight; ctx.fillRect(bx + bw * 0.5 - 1, by - 2, 2, 14);
  ctx.fillStyle = PALETTE.lanternCore; ctx.beginPath(); ctx.arc(bx + bw * (0.5 + balNorm * 0.46), by + 5, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// 3. HANGAR & 48 REFITS SCREEN ([H])
export function renderHangarScreen(ctx, app, w, h) {
  const { profile, input, ui } = app;
  const craft = getAircraftById(profile.selectedAircraftId);
  const equipped = getEquippedForAircraft(profile, craft.id);
  const emptyBays = craft.bays.map((b) => ({ ...b, crate: null }));
  const baseM = computeLoadMetrics(craft, {}, emptyBays, null, null, 1.0, 0);
  const modM = computeLoadMetrics(craft, equipped, emptyBays, null, null, 1.0, 0);

  ctx.save();
  ctx.fillStyle = '#081b21'; ctx.fillRect(0, 0, w, h);

  const pad = 14, topH = 64;
  drawPaperPanel(ctx, pad, pad, w - pad * 2, topH, { radius: 8 });
  txt(ctx, 'AIRSHIP WORKSHOP · 8 AIRCRAFT & 48 REFITS', pad + 18, pad + 11, `bold 20px ${FONTS.display}`, PALETTE.inkDark);
  txt(ctx, `TREASURY: ${formatSilver(profile.silver)}  ·  OWNED CRAFT: ${profile.unlockedAircraft.length}/${TOTALS.AIRCRAFT}  ·  OWNED REFITS: ${profile.ownedRefits.length}/${TOTALS.REFITS}`, pad + 18, pad + 38, `bold 11px ${FONTS.mono}`, PALETTE.brassDark);
  drawBrassButton(ctx, input, 'hng_load', w - pad - 242, pad + 13, 122, 38, 'LOAD & FLY', () => app.openLoadScreen(), { primary: true, sub: '[Enter]' });
  drawBrassButton(ctx, input, 'hng_back', w - pad - 112, pad + 13, 98, 38, 'ATLAS', () => app.openAtlas(), { sub: '[Esc]' });

  const bodyY = pad + topH + 10, bodyH = h - bodyY - pad;
  const col1W = clamp(Math.round(w * 0.30), 320, 390), col3W = clamp(Math.round(w * 0.26), 285, 340);
  const col2W = w - pad * 2 - col1W - col3W - 20;

  // 8 Aircraft
  drawPaperPanel(ctx, pad, bodyY, col1W, bodyH, { radius: 8 });
  txt(ctx, 'FLEET AIRFRAMES (8)', pad + 16, bodyY + 13, `bold 13px ${FONTS.display}`, PALETTE.inkDark);
  const rowH = Math.floor((bodyH - 50) / AIRCRAFT.length);
  AIRCRAFT.forEach((a, i) => {
    const ry = bodyY + 38 + i * rowH, owned = profile.unlockedAircraft.includes(a.id), active = profile.selectedAircraftId === a.id, id = `craft_${a.id}`;
    input.addHit(id, pad + 12, ry, col1W - 24, rowH - 5, () => {
      const res = unlockOrSelectAircraft(profile, a.id);
      ui.hangarNotice = res.msg; ui.hangarNoticeTtl = 3.0;
      if (res.ok) app.rebuildLoadBays();
      app.audio.playUiClick(res.ok);
    });
    rrect(ctx, pad + 12, ry, col1W - 24, rowH - 5, 5, active ? '#1e424a' : input.isHover(id) ? '#f7eed9' : PALETTE.paperWarm, active ? PALETTE.brassBright : PALETTE.paperBorder, active ? 2 : 1);
    txt(ctx, a.name, pad + 20, ry + 7, `bold 12px ${FONTS.display}`, active ? PALETTE.lanternCore : PALETTE.inkDark);
    txt(ctx, `${a.role} · ${a.bays.length} bays · ${a.maxLoad}kg · Stall ${a.baseStallKt}kt`, pad + 20, ry + 25, `10px ${FONTS.mono}`, active ? PALETTE.lanternCream : PALETTE.inkMuted);
    const badge = active ? ['ACTIVE', PALETTE.lanternGold] : owned ? ['OWNED', PALETTE.sageOk] : [`BUY ${formatSilver(a.cost)}`, profile.silver >= a.cost ? PALETTE.ochreWarn : PALETTE.crimsonAlert];
    txt(ctx, badge[0], pad + col1W - 20, ry + 10, `bold 10.5px ${FONTS.mono}`, badge[1], 'right');
  });

  // 8 Refit Slots x 6 Refits = 48 Refits
  const col2X = pad + col1W + 10;
  drawPaperPanel(ctx, col2X, bodyY, col2W, bodyH, { radius: 8 });
  txt(ctx, `REFIT BAYS FOR ${craft.name.toUpperCase()} (8 SLOTS × 6 = 48)`, col2X + 16, bodyY + 13, `bold 13px ${FONTS.display}`, PALETTE.inkDark);
  const tabW = Math.floor((col2W - 50) / 4);
  REFIT_SLOTS.forEach((slot, s) => {
    drawBrassButton(ctx, input, `rslot_${s}`, col2X + 16 + (s % 4) * (tabW + 6), bodyY + 38 + Math.floor(s / 4) * 36, tabW, 30, equipped[slot.id] ? `${slot.short} ✓` : slot.label, () => {
      ui.refitSlotIdx = s; app.audio.playUiClick();
    }, { active: ui.refitSlotIdx === s, fontSize: 10.5 });
  });

  const slotRefits = getRefitsForSlot((REFIT_SLOTS[ui.refitSlotIdx] || REFIT_SLOTS[0]).id);
  const rStep = Math.floor((bodyH - 134) / 6);
  slotRefits.forEach((rf, i) => {
    const ry = bodyY + 118 + i * rStep, owned = profile.ownedRefits.includes(rf.id), fitted = equipped[rf.slot] === rf.id, id = `refit_${rf.id}`;
    input.addHit(id, col2X + 16, ry, col2W - 32, rStep - 8, () => {
      const res = buyOrEquipRefit(profile, craft.id, rf.id);
      ui.hangarNotice = res.msg; ui.hangarNoticeTtl = 3.0; app.audio.playUiClick(res.ok);
    });
    rrect(ctx, col2X + 16, ry, col2W - 32, rStep - 8, 6, fitted ? '#1e424a' : input.isHover(id) ? '#f7eed8' : PALETTE.paperWarm, fitted ? PALETTE.brassBright : PALETTE.paperBorder, fitted ? 2 : 1);
    txt(ctx, `Tier ${rf.tier} · ${rf.name}`, col2X + 26, ry + 9, `bold 12.5px ${FONTS.ui}`, fitted ? PALETTE.lanternCore : PALETTE.inkDark);
    txt(ctx, rf.desc, col2X + 26, ry + 29, `11px ${FONTS.mono}`, fitted ? PALETTE.lanternCream : PALETTE.inkMid);
    const lbl = fitted ? ['FITTED (REMOVE)', PALETTE.lanternGold] : owned ? ['OWNED — FIT', PALETTE.sageOk] : [`BUY ${formatSilver(rf.cost)}`, profile.silver >= rf.cost ? PALETTE.ochreWarn : PALETTE.crimsonAlert];
    txt(ctx, lbl[0], col2X + col2W - 26, ry + 18, `bold 11px ${FONTS.mono}`, lbl[1], 'right');
  });

  // Airframe Performance Diff
  const col3X = col2X + col2W + 10;
  drawPaperPanel(ctx, col3X, bodyY, col3W, bodyH, { radius: 8, border: PALETTE.brassBright });
  txt(ctx, 'AIRFRAME PERFORMANCE', col3X + 16, bodyY + 13, `bold 13px ${FONTS.display}`, PALETTE.inkDark);
  txt(ctx, craft.desc, col3X + 16, bodyY + 34, `11px ${FONTS.ui}`, PALETTE.inkMid, 'left', 'top', col3W - 32);

  const compRows = [
    ['Empty Mass', `${Math.round(modM.emptyMass)} kg`, modM.emptyMass - baseM.emptyMass, true],
    ['Max Cargo Load', `${modM.maxLoad} kg`, modM.maxLoad - baseM.maxLoad, false],
    ['Wing Area', `${modM.effectiveWingArea.toFixed(1)} m²`, modM.effectiveWingArea - baseM.effectiveWingArea, false],
    ['Engine Power', `${Math.round(modM.effectivePower)} hp`, modM.effectivePower - baseM.effectivePower, false],
    ['Base Stall Speed', `${modM.cleanStallKt.toFixed(1)} kt`, modM.cleanStallKt - baseM.cleanStallKt, true],
    ['Best Climb (Empty)', `+${modM.bestClimbFpm} fpm`, modM.bestClimbFpm - baseM.bestClimbFpm, false],
    ['Max Cruise Speed', `${Math.round(modM.maxSpeedKt)} kt`, modM.maxSpeedKt - baseM.maxSpeedKt, false],
    ['Turn Rate', `${Math.round(modM.turnRateDegS)}°/s`, modM.turnRateDegS - baseM.turnRateDegS, false],
    ['Fuel Tank / Burn', `${modM.fuelCap}kg (${modM.fuelBurnPerMin.toFixed(1)}/m)`, modM.fuelCap - baseM.fuelCap, false],
    ['Hull Integrity', `${Math.round(modM.hullMax)} pts`, modM.hullMax - baseM.hullMax, false],
    ['Trim Relief', `${Math.round(modM.trimAuthority * 100)}%`, modM.trimAuthority * 100, false],
    ['Lamp Reach', `${Math.round(modM.lampRange * 100)}%`, (modM.lampRange - 1) * 100, false],
  ];
  compRows.forEach(([lbl, val, delta, lowBetter], i) => {
    const cy = bodyY + 68 + i * 25;
    const good = lowBetter ? delta < -0.05 : delta > 0.05;
    const bad = lowBetter ? delta > 0.05 : delta < -0.05;
    txt(ctx, lbl.toUpperCase(), col3X + 16, cy, `bold 10.5px ${FONTS.mono}`, PALETTE.brassDark);
    txt(ctx, val, col3X + col3W - 16, cy, `bold 10.5px ${FONTS.mono}`, good ? PALETTE.sageOk : bad ? PALETTE.crimsonAlert : PALETTE.inkDark, 'right');
    ctx.strokeStyle = 'rgba(155, 119, 72, 0.22)';
    ctx.beginPath(); ctx.moveTo(col3X + 16, cy + 17); ctx.lineTo(col3X + col3W - 16, cy + 17); ctx.stroke();
  });

  if (ui.hangarNotice && ui.hangarNoticeTtl > 0) {
    rrect(ctx, col3X + 14, bodyY + bodyH - 52, col3W - 28, 36, 5, '#18363e');
    txt(ctx, ui.hangarNotice, col3X + col3W * 0.5, bodyY + bodyH - 34, `bold 11px ${FONTS.mono}`, PALETTE.lanternGold, 'center', 'middle');
  }
  ctx.restore();
}

// 4. 60-FEATS LEDGER SCREEN ([B])
export function renderFeatsScreen(ctx, app, w, h) {
  const { profile, input, ui } = app;
  const cats = ['All', 'Sorties', 'Ballast', 'Gates', 'Airmanship', 'Seasons', 'Fleet'];

  ctx.save();
  ctx.fillStyle = '#081b21'; ctx.fillRect(0, 0, w, h);

  const pad = 14, topH = 64;
  drawPaperPanel(ctx, pad, pad, w - pad * 2, topH, { radius: 8 });
  txt(ctx, `COURIER FEATS LEDGER · ${profile.unlockedFeats.length} / ${TOTALS.FEATS} EARNED`, pad + 18, pad + 11, `bold 20px ${FONTS.display}`, PALETTE.inkDark);
  txt(ctx, `COMPLETED SORTIES: ${profile.stats.completedCount} · GATES: ${profile.stats.totalGates} · BEST STREAK: ×${profile.stats.bestStreak} · DISTANCE: ${profile.stats.distanceKm.toFixed(1)} km`, pad + 18, pad + 38, `bold 11px ${FONTS.mono}`, PALETTE.brassDark);
  drawBrassButton(ctx, input, 'feats_back', w - pad - 114, pad + 13, 100, 38, 'BACK', () => app.openAtlas(), { sub: '[Esc]' });

  const bodyY = pad + topH + 10, bodyH = h - bodyY - pad;
  drawPaperPanel(ctx, pad, bodyY, w - pad * 2, bodyH, { radius: 8 });

  cats.forEach((cat, i) => {
    drawBrassButton(ctx, input, `fcat_${cat}`, pad + 16 + i * 116, bodyY + 14, 108, 28, cat, () => {
      ui.featCategory = cat; ui.featPage = 0; app.audio.playUiClick();
    }, { active: ui.featCategory === cat, fontSize: 11 });
  });

  const filtered = ui.featCategory === 'All' ? FEATS : FEATS.filter((f) => f.cat === ui.featCategory);
  const perPage = 15, maxPage = Math.max(0, Math.ceil(filtered.length / perPage) - 1);
  ui.featPage = clamp(ui.featPage, 0, maxPage);
  for (let p = 0; p <= maxPage; p++) {
    drawBrassButton(ctx, input, `fpage_${p}`, w - pad - 16 - (maxPage - p + 1) * 44, bodyY + 14, 38, 28, `${p + 1}/${maxPage + 1}`, () => {
      ui.featPage = p; app.audio.playUiClick();
    }, { active: ui.featPage === p, fontSize: 10.5 });
  }

  const gw = (w - pad * 2 - 52) / 3, gh = (bodyH - 70) / 5;
  for (let i = 0; i < perPage; i++) {
    const feat = filtered[ui.featPage * perPage + i];
    if (!feat) break;
    const fx = pad + 16 + (i % 3) * (gw + 10), fy = bodyY + 54 + Math.floor(i / 3) * gh;
    const done = profile.unlockedFeats.includes(feat.id);
    rrect(ctx, fx, fy, gw, gh - 10, 6, done ? '#1d4048' : PALETTE.paperWarm, done ? PALETTE.brassBright : PALETTE.paperBorder, done ? 1.8 : 1);
    ctx.fillStyle = done ? PALETTE.sageOk : '#cbb892';
    ctx.beginPath(); ctx.arc(fx + 22, fy + (gh - 10) * 0.5, 13, 0, Math.PI * 2); ctx.fill();
    txt(ctx, done ? '✓' : feat.id, fx + 22, fy + (gh - 10) * 0.5, `bold 10px ${FONTS.mono}`, done ? PALETTE.lanternCore : PALETTE.inkMuted, 'center', 'middle');
    txt(ctx, feat.name, fx + 44, fy + 10, `bold 12px ${FONTS.display}`, done ? PALETTE.lanternCore : PALETTE.inkDark);
    txt(ctx, feat.desc, fx + 44, fy + 29, `10.5px ${FONTS.ui}`, done ? PALETTE.lanternCream : PALETTE.inkMid, 'left', 'top', gw - 54);
    txt(ctx, `${feat.cat.toUpperCase()} · REWARD +${formatSilver(feat.reward)}`, fx + 44, fy + gh - 30, `bold 10px ${FONTS.mono}`, done ? PALETTE.lanternGold : PALETTE.brassDark);
  }
  ctx.restore();
}

// 5. DEBRIEF LEDGER & CRASH REPORT
export function renderDebriefScreen(ctx, app, w, h, isCrash = false) {
  const { flight, lastNewFeats, input } = app;
  const s = flight && flight.summary;
  if (!s) return;

  ctx.save();
  ctx.fillStyle = 'rgba(5, 18, 23, 0.72)'; ctx.fillRect(0, 0, w, h);

  const cw = clamp(w * 0.68, 720, 880), ch = clamp(h * 0.78, 540, 620);
  const cx = (w - cw) * 0.5, cy = (h - ch) * 0.5;
  drawPaperPanel(ctx, cx, cy, cw, ch, { radius: 10, border: isCrash ? PALETTE.crimsonAlert : PALETTE.brassBright });
  rrect(ctx, cx + 14, cy + 14, cw - 28, 66, 6, isCrash ? '#4a1f1b' : '#17343b');
  txt(ctx, `SORTIE #${flight.sortie.sortieNumber}/720 · ${flight.sortie.route.name.toUpperCase()} · ${flight.sortie.season.name.toUpperCase()}`, cx + 28, cy + 23, `bold 11px ${FONTS.mono}`, PALETTE.lanternGold);
  txt(ctx, isCrash ? 'SORTIE LOST — AIRFRAME DOWN' : `SORTIE COMPLETE — ${s.gradeLabel.toUpperCase()}`, cx + 28, cy + 41, `bold 24px ${FONTS.display}`, PALETTE.lanternCore);

  const sealX = cx + cw - 62, sealY = cy + 47;
  ctx.fillStyle = isCrash ? PALETTE.crimsonAlert : (s.grade === 'S' || s.grade === 'A' ? PALETTE.sageOk : PALETTE.ochreWarn);
  ctx.beginPath(); ctx.arc(sealX, sealY, 27, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.lanternGold; ctx.lineWidth = 2; ctx.stroke();
  txt(ctx, isCrash ? '✕' : s.grade, sealX, sealY, `bold 24px ${FONTS.display}`, PALETTE.lanternCore, 'center', 'middle');

  const colW = (cw - 48) * 0.5, leftX = cx + 18, rightX = leftX + colW + 12, bodyY = cy + 94;
  txt(ctx, isCrash ? 'ACCIDENT INQUIRY' : `TOUCHDOWN GRADE (${s.gradePts} / 100)`, leftX, bodyY, `bold 13px ${FONTS.display}`, PALETTE.inkDark);

  if (isCrash) {
    txt(ctx, s.crashReason || 'Airframe lost in valley.', leftX, bodyY + 26, `bold 13px ${FONTS.ui}`, PALETTE.crimsonAlert, 'left', 'top', colW);
    txt(ctx, 'Tip: Drop heavy crates [X] early if stall margin narrows,', leftX, bodyY + 56, `11.5px ${FONTS.ui}`, PALETTE.inkMid);
    txt(ctx, 'and lower gear [G] + Flaps 2 [F] before arrival strip.', leftX, bodyY + 74, `11.5px ${FONTS.ui}`, PALETTE.inkMid);
  } else {
    const W = LANDING_GRADES.WEIGHTS;
    const bars = [
      ['Sink Rate', `${s.touchdownSinkFpm} fpm`, s.gradeBreakdown.sink, W.sink],
      ['Wing Alignment', `${s.touchdownBankDeg}° bank`, s.gradeBreakdown.alignment, W.alignment],
      ['Gear & Flaps', `${s.gearOnTouchdown ? 'Gear DN' : 'BELLY!'} · Flaps ${s.flapsOnTouchdown}`, s.gradeBreakdown.gear, W.gear],
      ['Centerline & Ring', `${s.centerlineErrM}m off · ${s.targetErrM}m ring`, s.gradeBreakdown.centerline, W.centerline],
      ['Cargo Intact', `${s.endLoadedCount}/${s.capacityCount} (${s.fragileBroken} broken)`, s.gradeBreakdown.cargo, W.cargo],
    ];
    bars.forEach(([lbl, detail, val, max], i) => {
      const by = bodyY + 26 + i * 36;
      txt(ctx, `${lbl} (${detail})`, leftX, by, `bold 10.5px ${FONTS.mono}`, PALETTE.inkDark);
      txt(ctx, `${val}/${max}`, leftX + colW, by, `bold 10.5px ${FONTS.mono}`, PALETTE.brassDark, 'right');
      ctx.fillStyle = '#d3c19b'; ctx.fillRect(leftX, by + 16, colW, 9);
      ctx.fillStyle = val / max >= 0.8 ? PALETTE.sageOk : val / max >= 0.5 ? PALETTE.ochreWarn : PALETTE.crimsonAlert;
      ctx.fillRect(leftX, by + 16, colW * clamp(val / max, 0, 1), 9);
    });
  }

  rrect(ctx, leftX, bodyY + 216, colW, 118, 6, '#e7d8b5', PALETTE.paperBorder, 1.2);
  [
    `Gates Threaded: ${s.gatesPassed}/${s.gatesTotal} (Bullseyes: ${s.bullseyes}, Streak ×${s.bestStreak})`,
    `Mid-Route Choice: ${s.decisionChoice === 'PRESS' ? 'PRESSED ON HEAVY (×1.6)' : s.decisionChoice === 'DROP' ? 'DROPPED HEAVY CRATES' : 'No Decision'}`,
    `Cargo Mass: ${s.startCargoMass}kg start → ${s.endCargoMass}kg landed (${s.cratesDropped} dropped)`,
    `Score: ${s.score.toLocaleString('en-US')} pts · Time: ${s.durationSec}s · Fuel left: ${Math.round(s.endFuelRatio * 100)}%`,
  ].forEach((line, i) => txt(ctx, line, leftX + 10, bodyY + 228 + i * 25, `11px ${FONTS.mono}`, PALETTE.inkDark, 'left', 'top', colW - 20));

  txt(ctx, 'COURIER PAY LEDGER', rightX, bodyY, `bold 13px ${FONTS.display}`, PALETTE.inkDark);
  const ledger = isCrash
    ? [['Contract Delivery', formatSilver(0), PALETTE.crimsonAlert], ['Gate Salvage Stipend', `+${formatSilver(s.salvagePay)}`, PALETTE.inkDark], ['Airframe Loss', 'Insured Replacement', PALETTE.inkMid]]
    : [
      ['Base Contract (Graded)', `+${formatSilver(s.contractBasePay)}`, PALETTE.inkDark],
      ['Delivered Cargo Manifest', `+${formatSilver(s.cargoDeliveredPay)}`, PALETTE.inkDark],
      ['Lantern Gate Streak Bonus', `+${formatSilver(s.gateBonusPay)}`, PALETTE.inkDark],
      ['Heavy Press-On Bonus (×1.6)', `+${formatSilver(s.pressBonusPay)}`, s.pressBonusPay > 0 ? PALETTE.sageOk : PALETTE.inkMuted],
      ['Dropped Cargo Forfeited', `-${formatSilver(s.droppedPayLost)} (unpaid)`, PALETTE.inkMuted],
      ['Airframe Repair Deduction', `-${formatSilver(s.repairCost)}`, s.repairCost > 0 ? PALETTE.crimsonAlert : PALETTE.inkMuted],
    ];
  let ly = bodyY + 26;
  ledger.forEach(([l, v, col]) => {
    txt(ctx, l, rightX, ly, `11.5px ${FONTS.ui}`, PALETTE.inkMid);
    txt(ctx, v, rightX + colW, ly, `bold 12px ${FONTS.mono}`, col, 'right');
    ly += 25;
  });

  rrect(ctx, rightX, ly + 4, colW, 38, 5, '#17343b');
  txt(ctx, 'NET SILVER EARNED', rightX + 12, ly + 17, `bold 12px ${FONTS.mono}`, PALETTE.lanternGold);
  txt(ctx, `+${formatSilver(isCrash ? s.salvagePay : s.netPay)}`, rightX + colW - 12, ly + 15, `bold 16px ${FONTS.mono}`, PALETTE.lanternCore, 'right');

  txt(ctx, `NEWLY EARNED FEATS (${lastNewFeats.length})`, rightX, ly + 54, `bold 12px ${FONTS.display}`, PALETTE.inkDark);
  if (lastNewFeats.length === 0) {
    txt(ctx, 'Check [B] Feats Ledger for 60 career challenges.', rightX, ly + 76, `11px ${FONTS.ui}`, PALETTE.inkMuted);
  } else {
    lastNewFeats.slice(0, 3).forEach((f, i) => txt(ctx, `✓ ${f.name} (+${formatSilver(f.reward)})`, rightX, ly + 76 + i * 21, `bold 11px ${FONTS.mono}`, PALETTE.sageOk));
  }

  const btnY = cy + ch - 62, bw = Math.floor((cw - 56) / 4);
  drawBrassButton(ctx, input, 'deb_next', cx + 18, btnY, bw, 46, isCrash ? 'RETRY SORTIE' : 'NEXT SORTIE', () => (isCrash ? app.retrySortie() : app.advanceToNextSortie()), { primary: true, sub: '[Enter]' });
  drawBrassButton(ctx, input, 'deb_reload', cx + 18 + (bw + 6), btnY, bw, 46, 'RELOAD CARGO', () => app.openLoadScreen(), { sub: 'Adjust bays' });
  drawBrassButton(ctx, input, 'deb_hangar', cx + 18 + (bw + 6) * 2, btnY, bw, 46, 'HANGAR', () => app.openHangar(), { sub: '[H] Refits' });
  drawBrassButton(ctx, input, 'deb_atlas', cx + 18 + (bw + 6) * 3, btnY, bw, 46, '720 ATLAS', () => app.openAtlas(), { sub: '[Esc]' });
  ctx.restore();
}

// 6. PAUSE OVERLAY ([P])
export function renderPauseOverlay(ctx, app, w, h) {
  const { input, profile } = app;
  ctx.save();
  ctx.fillStyle = 'rgba(5, 18, 23, 0.58)'; ctx.fillRect(0, 0, w, h);
  const cw = 360, ch = 286, cx = (w - cw) * 0.5, cy = (h - ch) * 0.5;
  drawPaperPanel(ctx, cx, cy, cw, ch, { radius: 10, border: PALETTE.brassBright });
  txt(ctx, 'FLIGHT PAUSED', cx + cw * 0.5, cy + 20, `bold 22px ${FONTS.display}`, PALETTE.inkDark, 'center');
  const bx = cx + 26, bw = cw - 52;
  drawBrassButton(ctx, input, 'p_resume', bx, cy + 66, bw, 40, 'RESUME FLIGHT [P]', () => app.handleAction('PAUSE'), { primary: true });
  drawBrassButton(ctx, input, 'p_retry', bx, cy + 114, bw, 36, 'RETRY SORTIE [R]', () => app.retrySortie());
  drawBrassButton(ctx, input, 'p_mute', bx, cy + 158, bw, 36, profile.muted ? 'UNMUTE AUDIO [M]' : 'MUTE AUDIO [M]', () => app.handleAction('MUTE'));
  drawBrassButton(ctx, input, 'p_atlas', bx, cy + 202, bw, 36, 'RETURN TO 720-SORTIE ATLAS [Esc]', () => app.openAtlas());
  ctx.restore();
}
