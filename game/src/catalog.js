// Complete game catalog:
// 30 Valley Routes x 6 Seasons x 4 Contracts = 720 deterministic sorties
// 8 Aircraft, 48 Refits (8 slots x 6), 12 Cargo Kinds, 60 Feats

export const ROUTES = [
  { id: 'R01', name: 'Reedbend Crossing',    region: 'Lower Basin',   distKm: 5.4, gates: 10, valleyW: 250, bendAmp: 65,  ridgeH: 135, wind: 4,  stripLen: 520, pay: 260, diff: 1, landmark: 'Old Ferry Weirs' },
  { id: 'R02', name: 'Willow Lantern Reach', region: 'Lower Basin',   distKm: 5.7, gates: 10, valleyW: 240, bendAmp: 82,  ridgeH: 145, wind: 5,  stripLen: 510, pay: 280, diff: 1, landmark: 'Floating Tea Docks' },
  { id: 'R03', name: 'Lantern Gorge',        region: 'Terrace Steps', distKm: 6.0, gates: 12, valleyW: 215, bendAmp: 105, ridgeH: 175, wind: 7,  stripLen: 480, pay: 320, diff: 2, landmark: 'Seven Stone Pagodas' },
  { id: 'R04', name: 'Mulberry Terraces',    region: 'Terrace Steps', distKm: 6.1, gates: 11, valleyW: 230, bendAmp: 92,  ridgeH: 160, wind: 6,  stripLen: 495, pay: 310, diff: 2, landmark: 'Silk Mill Waterwheels' },
  { id: 'R05', name: 'Copper Mill Bend',     region: 'Foundry Vale',  distKm: 6.3, gates: 12, valleyW: 205, bendAmp: 118, ridgeH: 185, wind: 8,  stripLen: 470, pay: 350, diff: 2, landmark: 'Smelter Chimneys' },
  { id: 'R06', name: 'Saffron Paddy Run',    region: 'Lower Basin',   distKm: 5.8, gates: 11, valleyW: 245, bendAmp: 78,  ridgeH: 140, wind: 5,  stripLen: 505, pay: 295, diff: 1, landmark: 'Flooded Dye Fields' },
  { id: 'R07', name: 'Cinder Kiln Hollow',   region: 'Foundry Vale',  distKm: 6.4, gates: 12, valleyW: 195, bendAmp: 124, ridgeH: 195, wind: 9,  stripLen: 460, pay: 370, diff: 3, landmark: 'Porcelain Dragon Kilns' },
  { id: 'R08', name: 'Misty Cormorant Bend', region: 'River Delta',   distKm: 6.0, gates: 11, valleyW: 235, bendAmp: 98,  ridgeH: 150, wind: 7,  stripLen: 485, pay: 330, diff: 2, landmark: 'Lantern Fishing Boats' },
  { id: 'R09', name: 'Jade Spillway',        region: 'Terrace Steps', distKm: 6.5, gates: 13, valleyW: 190, bendAmp: 130, ridgeH: 210, wind: 10, stripLen: 455, pay: 390, diff: 3, landmark: 'Tiered Sluice Locks' },
  { id: 'R10', name: 'Bell-Tower Narrows',   region: 'High Gorge',    distKm: 6.7, gates: 13, valleyW: 175, bendAmp: 142, ridgeH: 230, wind: 11, stripLen: 440, pay: 420, diff: 3, landmark: 'Watchtower Carillons' },
  { id: 'R11', name: 'Cedar Rafting Flume',  region: 'Timber Reach',  distKm: 6.2, gates: 12, valleyW: 210, bendAmp: 110, ridgeH: 180, wind: 8,  stripLen: 475, pay: 360, diff: 2, landmark: 'Log Booms & Sawmills' },
  { id: 'R12', name: 'Saltpan Causeway',     region: 'Estuary Flat',  distKm: 5.9, gates: 11, valleyW: 260, bendAmp: 70,  ridgeH: 120, wind: 12, stripLen: 490, pay: 345, diff: 2, landmark: 'Brine Evaporation Dikes' },
  { id: 'R13', name: 'Ironfoot Aqueduct',    region: 'Foundry Vale',  distKm: 6.8, gates: 14, valleyW: 180, bendAmp: 138, ridgeH: 220, wind: 11, stripLen: 445, pay: 435, diff: 4, landmark: 'Stone Arch Spans' },
  { id: 'R14', name: 'Crane-Nest Steps',     region: 'Terrace Steps', distKm: 6.4, gates: 12, valleyW: 200, bendAmp: 116, ridgeH: 195, wind: 9,  stripLen: 465, pay: 380, diff: 3, landmark: 'Clifftop Rookeries' },
  { id: 'R15', name: 'Tallow Wharf Passage', region: 'River Delta',   distKm: 6.1, gates: 11, valleyW: 225, bendAmp: 96,  ridgeH: 155, wind: 8,  stripLen: 480, pay: 340, diff: 2, landmark: 'Oil-Press Jetties' },
  { id: 'R16', name: 'Ochre Quarry Cut',     region: 'High Gorge',    distKm: 6.9, gates: 14, valleyW: 170, bendAmp: 148, ridgeH: 240, wind: 12, stripLen: 430, pay: 455, diff: 4, landmark: 'Terraced Red Cliffs' },
  { id: 'R17', name: 'Paper-Mill Cascade',   region: 'Timber Reach',  distKm: 6.3, gates: 12, valleyW: 205, bendAmp: 112, ridgeH: 185, wind: 9,  stripLen: 465, pay: 375, diff: 3, landmark: 'Mulberry Bark Vats' },
  { id: 'R18', name: 'Glassblower Bend',     region: 'Foundry Vale',  distKm: 6.6, gates: 13, valleyW: 188, bendAmp: 132, ridgeH: 205, wind: 10, stripLen: 450, pay: 410, diff: 3, landmark: 'Furnace Riverfront' },
  { id: 'R19', name: 'Moonbridge Shoals',    region: 'Lower Basin',   distKm: 5.9, gates: 11, valleyW: 238, bendAmp: 88,  ridgeH: 148, wind: 6,  stripLen: 500, pay: 315, diff: 2, landmark: 'Arched Footbridges' },
  { id: 'R20', name: 'Cloud-Step Ravine',    region: 'High Gorge',    distKm: 7.2, gates: 15, valleyW: 162, bendAmp: 156, ridgeH: 255, wind: 13, stripLen: 415, pay: 490, diff: 4, landmark: 'Hanging Rope Bridges' },
  { id: 'R21', name: 'Camphor Grove Drift',  region: 'Timber Reach',  distKm: 6.5, gates: 13, valleyW: 196, bendAmp: 122, ridgeH: 198, wind: 9,  stripLen: 460, pay: 395, diff: 3, landmark: 'Aromatic Timber Yards' },
  { id: 'R22', name: 'Bronze-Foundry Gap',   region: 'Foundry Vale',  distKm: 7.0, gates: 14, valleyW: 172, bendAmp: 145, ridgeH: 235, wind: 12, stripLen: 425, pay: 465, diff: 4, landmark: 'Bell-Casting Pits' },
  { id: 'R23', name: 'Tidegate Marsh',       region: 'Estuary Flat',  distKm: 6.2, gates: 12, valleyW: 250, bendAmp: 85,  ridgeH: 125, wind: 13, stripLen: 475, pay: 365, diff: 3, landmark: 'Sluice Beacons' },
  { id: 'R24', name: 'Kestrel Chasm',        region: 'High Gorge',    distKm: 7.4, gates: 15, valleyW: 156, bendAmp: 164, ridgeH: 268, wind: 14, stripLen: 405, pay: 520, diff: 5, landmark: 'Sheer Slate Needles' },
  { id: 'R25', name: 'Tea-Terrace Spiral',   region: 'Terrace Steps', distKm: 6.7, gates: 14, valleyW: 186, bendAmp: 140, ridgeH: 215, wind: 10, stripLen: 445, pay: 430, diff: 4, landmark: 'Stepped Plantation Rings' },
  { id: 'R26', name: 'Dredger Basin',        region: 'River Delta',   distKm: 6.3, gates: 12, valleyW: 222, bendAmp: 102, ridgeH: 162, wind: 9,  stripLen: 470, pay: 370, diff: 3, landmark: 'Chain-Bucket Barges' },
  { id: 'R27', name: 'Sable Ridge Defile',   region: 'High Gorge',    distKm: 7.5, gates: 16, valleyW: 152, bendAmp: 168, ridgeH: 278, wind: 15, stripLen: 400, pay: 545, diff: 5, landmark: 'Signal Fire Crags' },
  { id: 'R28', name: 'Alum-Works Terrace',   region: 'Foundry Vale',  distKm: 6.9, gates: 14, valleyW: 178, bendAmp: 136, ridgeH: 222, wind: 11, stripLen: 435, pay: 445, diff: 4, landmark: 'Crystal Settling Ponds' },
  { id: 'R29', name: 'Windmill Causeway',    region: 'Estuary Flat',  distKm: 6.6, gates: 13, valleyW: 230, bendAmp: 104, ridgeH: 150, wind: 15, stripLen: 450, pay: 425, diff: 4, landmark: 'Canvas Pumping Sails' },
  { id: 'R30', name: 'Imperial Post Summit', region: 'High Gorge',    distKm: 7.8, gates: 16, valleyW: 148, bendAmp: 174, ridgeH: 290, wind: 16, stripLen: 390, pay: 590, diff: 5, landmark: 'High Lantern Citadel' },
];

export const SEASONS = [
  {
    id: 'S1', name: 'Early Mist', short: 'Mist',
    density: 1.02, windMult: 0.78, gustAmp: 2.2, visFog: 0.28, precip: 'mist',
    skyTop: '#071b22', skyMid: '#0f3039', skyHoriz: '#20515a', lanternTint: '#f6e3b4',
    payMult: 1.0, desc: 'Cool dense air, gentle crosswind, ribbons of valley fog.',
  },
  {
    id: 'S2', name: 'Autumn Lanterns', short: 'Autumn',
    density: 1.0, windMult: 1.0, gustAmp: 3.4, visFog: 0.16, precip: 'embers',
    skyTop: '#06151c', skyMid: '#0d2832', skyHoriz: '#1e4b52', lanternTint: '#f8da95',
    payMult: 1.12, desc: 'Crisp festival air with drifting paper embers and steady breeze.',
  },
  {
    id: 'S3', name: 'Monsoon Squall', short: 'Monsoon',
    density: 0.96, windMult: 1.38, gustAmp: 6.2, visFog: 0.36, precip: 'rain',
    skyTop: '#051218', skyMid: '#0a222a', skyHoriz: '#163a44', lanternTint: '#edd096',
    payMult: 1.3, desc: 'Warm wet air raises stall speed; slanted rain and valley gusts.',
  },
  {
    id: 'S4', name: 'Frost Moon', short: 'Frost',
    density: 1.1, windMult: 0.92, gustAmp: 2.8, visFog: 0.14, precip: 'snow',
    skyTop: '#05141e', skyMid: '#0c2736', skyHoriz: '#1b4758', lanternTint: '#fff2cf',
    payMult: 1.18, desc: 'Dense cold air boosts lift and climb; light flurries shimmer.',
  },
  {
    id: 'S5', name: 'Dry Thermal', short: 'Thermal',
    density: 0.89, windMult: 1.14, gustAmp: 5.0, visFog: 0.12, precip: 'none',
    skyTop: '#08181d', skyMid: '#132f36', skyHoriz: '#295457', lanternTint: '#f4c77c',
    payMult: 1.24, desc: 'Thin warm night air cuts climb and lifts stall speed sharply.',
  },
  {
    id: 'S6', name: 'Winter Gale', short: 'Gale',
    density: 1.06, windMult: 1.62, gustAmp: 7.5, visFog: 0.3, precip: 'snow',
    skyTop: '#041017', skyMid: '#091f2b', skyHoriz: '#143846', lanternTint: '#f9e5b8',
    payMult: 1.45, desc: 'Roaring cross-valley shear; heavy ballast steadies turbulence.',
  },
];

export const CONTRACTS = [
  {
    id: 'C1', name: 'Post Courier', short: 'Post',
    payMult: 1.0, minCrates: 2, targetMassRatio: 0.45, fragileBias: 0.2,
    heavyBias: 0.15, bonusGates: 3, decisionRatio: 0.56, parSpeedKt: 86,
    desc: 'Light mail sacks and wax ledgers; nimble climb and generous stall margin.',
  },
  {
    id: 'C2', name: 'Merchant Manifest', short: 'Merchant',
    payMult: 1.25, minCrates: 3, targetMassRatio: 0.72, fragileBias: 0.35,
    heavyBias: 0.45, bonusGates: 4, decisionRatio: 0.54, parSpeedKt: 82,
    desc: 'Mixed tea, silk, and oil casks; balanced wing loading pays well.',
  },
  {
    id: 'C3', name: 'Apothecary Rush', short: 'Apothecary',
    payMult: 1.42, minCrates: 3, targetMassRatio: 0.62, fragileBias: 0.82,
    heavyBias: 0.3, bonusGates: 4, decisionRatio: 0.52, parSpeedKt: 90,
    desc: 'Fragile glass vials and kilnware; gentle G-loads and silk touchdown required.',
  },
  {
    id: 'C4', name: 'Heavy Ballast Charter', short: 'Ballast',
    payMult: 1.65, minCrates: 4, targetMassRatio: 0.94, fragileBias: 0.18,
    heavyBias: 0.88, bonusGates: 5, decisionRatio: 0.5, parSpeedKt: 76,
    desc: 'Iron pigs, salt bricks, and press plates; razor-thin climb—drop only if forced.',
  },
];

// 12 Cargo Kinds: each modifies mass, pay, fragility, and visible crate appearance on the plane
export const CARGO_KINDS = [
  { id: 'mail',       name: 'Imperial Mail Sacks',  short: 'MAIL',  massKg: 35,  pay: 72,  fragility: 0.05, color: '#c8b48c', bandColor: '#8d2f27', icon: 'envelope', desc: 'Wax-sealed canvas post pouches.' },
  { id: 'silk',       name: 'Mulberry Silk Bolts',  short: 'SILK',  massKg: 48,  pay: 115, fragility: 0.25, color: '#d7c3a3', bandColor: '#4c756c', icon: 'roll',     desc: 'Woven bolts wrapped in oilcloth.' },
  { id: 'tea',        name: 'Pressed Tea Chests',   short: 'TEA',   massKg: 62,  pay: 128, fragility: 0.18, color: '#8f6239', bandColor: '#d9a452', icon: 'chest',    desc: 'Cedar-lined brick tea crates.' },
  { id: 'ledgers',    name: 'Royal Wax Ledgers',    short: 'LDGR',  massKg: 42,  pay: 110, fragility: 0.22, color: '#a84738', bandColor: '#e4c27d', icon: 'book',     desc: 'Sealed tax and harbor registers.' },
  { id: 'vials',      name: 'Apothecary Vials',     short: 'VIAL',  massKg: 52,  pay: 168, fragility: 0.88, color: '#5c8a7a', bandColor: '#f0d89e', icon: 'flask',    desc: 'Straw-packed tinctures; cracks on hard shock.' },
  { id: 'kilnware',   name: 'Porcelain Kilnware',   short: 'KILN',  massKg: 68,  pay: 192, fragility: 0.92, color: '#c9d1cb', bandColor: '#365863', icon: 'vase',     desc: 'Fine celadon vessels in bamboo cages.' },
  { id: 'astrolabe',  name: 'Brass Astrolabes',     short: 'ASTR',  massKg: 58,  pay: 175, fragility: 0.68, color: '#c48f48', bandColor: '#4d3119', icon: 'dial',     desc: 'Precision survey instruments in velvet boxes.' },
  { id: 'oil',        name: 'Lantern Oil Casks',    short: 'OIL',   massKg: 84,  pay: 158, fragility: 0.32, color: '#9c642c', bandColor: '#ebb865', icon: 'barrel',   desc: 'Banded tung-oil drums for valley beacons.' },
  { id: 'timber',     name: 'Cedar Spar Bundles',   short: 'SPAR',  massKg: 96,  pay: 165, fragility: 0.1,  color: '#7a4d2c', bandColor: '#c9a66b', icon: 'planks',   desc: 'Seasoned straight-grain bridge spars.' },
  { id: 'salt',       name: 'Estuary Salt Bricks',  short: 'SALT',  massKg: 108, pay: 185, fragility: 0.14, color: '#d8d2c0', bandColor: '#6d7c78', icon: 'brick',    desc: 'Dense pressed brine blocks in hemp twine.' },
  { id: 'press',      name: 'Clockwork Press Plate',short: 'PRSS',  massKg: 118, pay: 224, fragility: 0.42, color: '#546468', bandColor: '#cf9652', icon: 'gear',     desc: 'Engraved bronze type cylinders.' },
  { id: 'ballast',    name: 'Iron Ballast Pigs',    short: 'IRON',  massKg: 132, pay: 248, fragility: 0.04, color: '#3f494c', bandColor: '#b56e38', icon: 'ingot',    desc: 'Cast foundry ballast bars—huge pay, heavy stall.' },
];

// 8 Distinct Aircraft — each with bespoke flight model, airframe geometry, and cargo bay layout
export const AIRCRAFT = [
  {
    id: 'wren', name: 'Wren-IV Postplane', role: 'Light Biplane Courier',
    cost: 0, unlocked: true,
    emptyMass: 520, maxLoad: 360, wingArea: 19.5, power: 155,
    baseStallKt: 42, maxSpeedKt: 116, turnRate: 46, climbBase: 760,
    fuelCap: 130, burnRate: 14.5, hullMax: 100, dragCd0: 0.032,
    wingSpanPx: 198, fuselageLenPx: 74, engineCount: 1, wingStyle: 'biplane', tailStyle: 'classic',
    desc: 'Agile canvas-and-spruce biplane. Forgiving stall, modest five-bay load.',
    bays: [
      { id: 'L1', label: 'L-Wing', side: 'L', armX: -2.4, armZ: 0.15, maxKg: 95,  vx: -0.52, vy: 0.08 },
      { id: 'L2', label: 'L-Root', side: 'L', armX: -1.1, armZ: -0.1, maxKg: 110, vx: -0.25, vy: 0.04 },
      { id: 'C1', label: 'Belly',  side: 'C', armX: 0.0,  armZ: 0.25, maxKg: 135, vx: 0.0,   vy: 0.22 },
      { id: 'R2', label: 'R-Root', side: 'R', armX: 1.1,  armZ: -0.1, maxKg: 110, vx: 0.25,  vy: 0.04 },
      { id: 'R1', label: 'R-Wing', side: 'R', armX: 2.4,  armZ: 0.15, maxKg: 95,  vx: 0.52,  vy: 0.08 },
    ],
  },
  {
    id: 'heron', name: 'Heron-7 River Skiff', role: 'Parasol Float Courier',
    cost: 650, unlocked: false,
    emptyMass: 580, maxLoad: 440, wingArea: 23.0, power: 175,
    baseStallKt: 39, maxSpeedKt: 112, turnRate: 42, climbBase: 740,
    fuelCap: 155, burnRate: 15.8, hullMax: 115, dragCd0: 0.034,
    wingSpanPx: 214, fuselageLenPx: 78, engineCount: 1, wingStyle: 'parasol', tailStyle: 'high',
    desc: 'Broad parasol wing softens stall margins across misty gorge routes.',
    bays: [
      { id: 'L1', label: 'L-Out',  side: 'L', armX: -2.6, armZ: 0.1,  maxKg: 105, vx: -0.54, vy: 0.06 },
      { id: 'L2', label: 'L-In',   side: 'L', armX: -1.2, armZ: -0.15,maxKg: 120, vx: -0.26, vy: 0.05 },
      { id: 'C1', label: 'Fore',   side: 'C', armX: 0.0,  armZ: 0.45, maxKg: 130, vx: 0.0,   vy: 0.14 },
      { id: 'C2', label: 'Aft',    side: 'C', armX: 0.0,  armZ: -0.45,maxKg: 125, vx: 0.0,   vy: 0.30 },
      { id: 'R2', label: 'R-In',   side: 'R', armX: 1.2,  armZ: -0.15,maxKg: 120, vx: 0.26,  vy: 0.05 },
      { id: 'R1', label: 'R-Out',  side: 'R', armX: 2.6,  armZ: 0.1,  maxKg: 105, vx: 0.54,  vy: 0.06 },
    ],
  },
  {
    id: 'kestrel', name: 'Kestrel-S Night Dart', role: 'Express Monoplane',
    cost: 1150, unlocked: false,
    emptyMass: 540, maxLoad: 380, wingArea: 16.4, power: 210,
    baseStallKt: 49, maxSpeedKt: 142, turnRate: 54, climbBase: 920,
    fuelCap: 145, burnRate: 18.2, hullMax: 95, dragCd0: 0.024,
    wingSpanPx: 184, fuselageLenPx: 82, engineCount: 1, wingStyle: 'low', tailStyle: 'swept',
    desc: 'Sleek fast mail runner. High cruise and climb, but heavy loads bite its stall.',
    bays: [
      { id: 'L1', label: 'L-Pod',  side: 'L', armX: -2.1, armZ: 0.12, maxKg: 100, vx: -0.48, vy: 0.08 },
      { id: 'L2', label: 'L-Sling',side: 'L', armX: -0.9, armZ: -0.08,maxKg: 115, vx: -0.22, vy: 0.10 },
      { id: 'C1', label: 'Keel',   side: 'C', armX: 0.0,  armZ: 0.2,  maxKg: 135, vx: 0.0,   vy: 0.22 },
      { id: 'R2', label: 'R-Sling',side: 'R', armX: 0.9,  armZ: -0.08,maxKg: 115, vx: 0.22,  vy: 0.10 },
      { id: 'R1', label: 'R-Pod',  side: 'R', armX: 2.1,  armZ: 0.12, maxKg: 100, vx: 0.48,  vy: 0.08 },
    ],
  },
  {
    id: 'loom', name: 'Loom-12 Freighter', role: 'Twin-Boom Carrier',
    cost: 1750, unlocked: false,
    emptyMass: 760, maxLoad: 640, wingArea: 28.5, power: 245,
    baseStallKt: 44, maxSpeedKt: 118, turnRate: 36, climbBase: 710,
    fuelCap: 195, burnRate: 21.0, hullMax: 135, dragCd0: 0.036,
    wingSpanPx: 232, fuselageLenPx: 84, engineCount: 2, wingStyle: 'high', tailStyle: 'twinboom',
    desc: 'Broad twin-boom workhorse with eight cargo racks for merchant runs.',
    bays: [
      { id: 'L1', label: 'L-Outer',side: 'L', armX: -3.0, armZ: 0.1,  maxKg: 110, vx: -0.60, vy: 0.06 },
      { id: 'L2', label: 'L-Mid',  side: 'L', armX: -1.9, armZ: 0.0,  maxKg: 125, vx: -0.38, vy: 0.06 },
      { id: 'L3', label: 'L-Root', side: 'L', armX: -0.9, armZ: -0.1, maxKg: 135, vx: -0.19, vy: 0.12 },
      { id: 'C1', label: 'Fore',   side: 'C', armX: 0.0,  armZ: 0.45, maxKg: 140, vx: 0.0,   vy: 0.15 },
      { id: 'C2', label: 'Aft',    side: 'C', armX: 0.0,  armZ: -0.42,maxKg: 140, vx: 0.0,   vy: 0.29 },
      { id: 'R3', label: 'R-Root', side: 'R', armX: 0.9,  armZ: -0.1, maxKg: 135, vx: 0.19,  vy: 0.12 },
      { id: 'R2', label: 'R-Mid',  side: 'R', armX: 1.9,  armZ: 0.0,  maxKg: 125, vx: 0.38,  vy: 0.06 },
      { id: 'R1', label: 'R-Outer',side: 'R', armX: 3.0,  armZ: 0.1,  maxKg: 110, vx: 0.60,  vy: 0.06 },
    ],
  },
  {
    id: 'gannet', name: 'Gannet-5 Seaplane', role: 'Long-Range Hull',
    cost: 2400, unlocked: false,
    emptyMass: 690, maxLoad: 540, wingArea: 25.0, power: 230,
    baseStallKt: 43, maxSpeedKt: 124, turnRate: 40, climbBase: 790,
    fuelCap: 230, burnRate: 18.8, hullMax: 150, dragCd0: 0.031,
    wingSpanPx: 222, fuselageLenPx: 86, engineCount: 1, wingStyle: 'gull', tailStyle: 'high',
    desc: 'Gull-wing flying boat hull built to shrug off monsoon squalls and hard strips.',
    bays: [
      { id: 'L1', label: 'L-Wing', side: 'L', armX: -2.7, armZ: 0.08, maxKg: 115, vx: -0.56, vy: 0.05 },
      { id: 'L2', label: 'L-Hull', side: 'L', armX: -1.3, armZ: -0.1, maxKg: 130, vx: -0.28, vy: 0.09 },
      { id: 'C1', label: 'Bow',    side: 'C', armX: 0.0,  armZ: 0.55, maxKg: 135, vx: 0.0,   vy: 0.12 },
      { id: 'C2', label: 'Mid',    side: 'C', armX: 0.0,  armZ: 0.0,  maxKg: 140, vx: 0.0,   vy: 0.22 },
      { id: 'C3', label: 'Stern',  side: 'C', armX: 0.0,  armZ: -0.52,maxKg: 125, vx: 0.0,   vy: 0.33 },
      { id: 'R2', label: 'R-Hull', side: 'R', armX: 1.3,  armZ: -0.1, maxKg: 130, vx: 0.28,  vy: 0.09 },
      { id: 'R1', label: 'R-Wing', side: 'R', armX: 2.7,  armZ: 0.08, maxKg: 115, vx: 0.56,  vy: 0.05 },
    ],
  },
  {
    id: 'albatross', name: 'Albatross-14 Longwing', role: 'High-Aspect Soarer',
    cost: 3200, unlocked: false,
    emptyMass: 610, maxLoad: 490, wingArea: 30.2, power: 205,
    baseStallKt: 35, maxSpeedKt: 120, turnRate: 44, climbBase: 890,
    fuelCap: 185, burnRate: 14.2, hullMax: 110, dragCd0: 0.022,
    wingSpanPx: 256, fuselageLenPx: 80, engineCount: 1, wingStyle: 'longwing', tailStyle: 't_tail',
    desc: 'Extraordinary span and low drag; climbs effortlessly even in Dry Thermal air.',
    bays: [
      { id: 'L1', label: 'L-Span', side: 'L', armX: -3.2, armZ: 0.05, maxKg: 105, vx: -0.62, vy: 0.05 },
      { id: 'L2', label: 'L-Root', side: 'L', armX: -1.4, armZ: -0.1, maxKg: 125, vx: -0.28, vy: 0.07 },
      { id: 'C1', label: 'Fore',   side: 'C', armX: 0.0,  armZ: 0.35, maxKg: 135, vx: 0.0,   vy: 0.16 },
      { id: 'C2', label: 'Aft',    side: 'C', armX: 0.0,  armZ: -0.35,maxKg: 135, vx: 0.0,   vy: 0.28 },
      { id: 'R2', label: 'R-Root', side: 'R', armX: 1.4,  armZ: -0.1, maxKg: 125, vx: 0.28,  vy: 0.07 },
      { id: 'R1', label: 'R-Span', side: 'R', armX: 3.2,  armZ: 0.05, maxKg: 105, vx: 0.62,  vy: 0.05 },
    ],
  },
  {
    id: 'bargewing', name: 'Bargewing-9 Hauler', role: 'Heavy Ballast Lifter',
    cost: 4200, unlocked: false,
    emptyMass: 940, maxLoad: 860, wingArea: 36.0, power: 310,
    baseStallKt: 41, maxSpeedKt: 110, turnRate: 30, climbBase: 670,
    fuelCap: 250, burnRate: 25.5, hullMax: 165, dragCd0: 0.04,
    wingSpanPx: 254, fuselageLenPx: 92, engineCount: 2, wingStyle: 'biplane', tailStyle: 'twinboom',
    desc: 'Massive twin-prop biplane hauler with nine reinforced ballast racks.',
    bays: [
      { id: 'L1', label: 'L-Tip',  side: 'L', armX: -3.2, armZ: 0.12, maxKg: 125, vx: -0.64, vy: 0.06 },
      { id: 'L2', label: 'L-Mid',  side: 'L', armX: -2.0, armZ: 0.0,  maxKg: 135, vx: -0.42, vy: 0.07 },
      { id: 'L3', label: 'L-In',   side: 'L', armX: -1.0, armZ: -0.12,maxKg: 140, vx: -0.21, vy: 0.11 },
      { id: 'C1', label: 'Bow',    side: 'C', armX: 0.0,  armZ: 0.6,  maxKg: 140, vx: 0.0,   vy: 0.11 },
      { id: 'C2', label: 'Center', side: 'C', armX: 0.0,  armZ: 0.0,  maxKg: 145, vx: 0.0,   vy: 0.22 },
      { id: 'C3', label: 'Aft',    side: 'C', armX: 0.0,  armZ: -0.58,maxKg: 140, vx: 0.0,   vy: 0.33 },
      { id: 'R3', label: 'R-In',   side: 'R', armX: 1.0,  armZ: -0.12,maxKg: 140, vx: 0.21,  vy: 0.11 },
      { id: 'R2', label: 'R-Mid',  side: 'R', armX: 2.0,  armZ: 0.0,  maxKg: 135, vx: 0.42,  vy: 0.07 },
      { id: 'R1', label: 'R-Tip',  side: 'R', armX: 3.2,  armZ: 0.12, maxKg: 125, vx: 0.64,  vy: 0.06 },
    ],
  },
  {
    id: 'ironclad', name: 'Ironclad-18 Twin', role: 'Mountain Express Carrier',
    cost: 5600, unlocked: false,
    emptyMass: 890, maxLoad: 820, wingArea: 32.5, power: 370,
    baseStallKt: 45, maxSpeedKt: 138, turnRate: 39, climbBase: 940,
    fuelCap: 270, burnRate: 26.8, hullMax: 185, dragCd0: 0.029,
    wingSpanPx: 246, fuselageLenPx: 94, engineCount: 2, wingStyle: 'high', tailStyle: 'swept',
    desc: 'Pinnacle twin-engine high-gorge carrier. Commands heavy ballast at express speed.',
    bays: [
      { id: 'L1', label: 'L-Tip',  side: 'L', armX: -3.1, armZ: 0.1,  maxKg: 130, vx: -0.62, vy: 0.06 },
      { id: 'L2', label: 'L-Mid',  side: 'L', armX: -1.9, armZ: 0.0,  maxKg: 140, vx: -0.40, vy: 0.08 },
      { id: 'L3', label: 'L-In',   side: 'L', armX: -0.95,armZ: -0.1, maxKg: 145, vx: -0.20, vy: 0.12 },
      { id: 'C1', label: 'Fore',   side: 'C', armX: 0.0,  armZ: 0.55, maxKg: 145, vx: 0.0,   vy: 0.12 },
      { id: 'C2', label: 'Keel',   side: 'C', armX: 0.0,  armZ: 0.0,  maxKg: 150, vx: 0.0,   vy: 0.22 },
      { id: 'C3', label: 'Aft',    side: 'C', armX: 0.0,  armZ: -0.55,maxKg: 145, vx: 0.0,   vy: 0.32 },
      { id: 'R3', label: 'R-In',   side: 'R', armX: 0.95, armZ: -0.1, maxKg: 145, vx: 0.20,  vy: 0.12 },
      { id: 'R2', label: 'R-Mid',  side: 'R', armX: 1.9,  armZ: 0.0,  maxKg: 140, vx: 0.40,  vy: 0.08 },
      { id: 'R1', label: 'R-Tip',  side: 'R', armX: 3.1,  armZ: 0.1,  maxKg: 130, vx: 0.62,  vy: 0.06 },
    ],
  },
];

// 48 Refits (8 slots x 6 each) genuinely modifying the flight model & plane behavior
export const REFITS = [
  // WING (6)
  { id: 'W1', slot: 'WING', tier: 1, name: 'Spruce Wingtips',     cost: 180, desc: '+6% wing area, -2kt stall.',           mods: { wingAreaPct: 0.06, stallDelta: -2.0, massDelta: 8 } },
  { id: 'W2', slot: 'WING', tier: 2, name: 'Cambered Linen Ribs', cost: 340, desc: '+11% wing area, +4% drag, -3.5kt stall.',mods: { wingAreaPct: 0.11, dragPct: 0.04, stallDelta: -3.5, massDelta: 14 } },
  { id: 'W3', slot: 'WING', tier: 3, name: 'Leading-Edge Slats',  cost: 520, desc: '+9% area, -5kt stall, softer spin.',   mods: { wingAreaPct: 0.09, stallDelta: -5.0, turnPct: 0.05, massDelta: 16 } },
  { id: 'W4', slot: 'WING', tier: 4, name: 'Varnished Racing Skin',cost: 680, desc: '-12% drag, +8% turn, +1.5kt stall.',  mods: { dragPct: -0.12, turnPct: 0.08, stallDelta: 1.5, massDelta: -10 } },
  { id: 'W5', slot: 'WING', tier: 5, name: 'Broad Span Extension',cost: 920, desc: '+18% wing area, -6kt stall, -4% roll.',mods: { wingAreaPct: 0.18, stallDelta: -6.0, turnPct: -0.04, massDelta: 24 } },
  { id: 'W6', slot: 'WING', tier: 6, name: 'Laminated Crane Foil',cost: 1280,desc: '+16% area, -9% drag, -5.5kt stall.',   mods: { wingAreaPct: 0.16, dragPct: -0.09, stallDelta: -5.5, massDelta: 12 } },

  // FRAME (6)
  { id: 'F1', slot: 'FRAME', tier: 1, name: 'Hollow Bamboo Stringers', cost: 190, desc: '-28kg empty mass, -5 hull.',     mods: { massDelta: -28, hullDelta: -5 } },
  { id: 'F2', slot: 'FRAME', tier: 2, name: 'Copper Gusset Bracing',   cost: 320, desc: '+28 hull, +18kg mass.',          mods: { massDelta: 18, hullDelta: 28 } },
  { id: 'F3', slot: 'FRAME', tier: 3, name: 'Ash Monocoque Shell',     cost: 540, desc: '-42kg mass, -5% drag, +10 hull.',mods: { massDelta: -42, dragPct: -0.05, hullDelta: 10 } },
  { id: 'F4', slot: 'FRAME', tier: 4, name: 'Armored Rib Bulkheads',   cost: 710, desc: '+52 hull, +26kg, high gate resilience.', mods: { massDelta: 26, hullDelta: 52 } },
  { id: 'F5', slot: 'FRAME', tier: 5, name: 'Feather-Spruce Skeleton', cost: 960, desc: '-72kg mass, +6% turn rate.',     mods: { massDelta: -72, turnPct: 0.06, hullDelta: -6 } },
  { id: 'F6', slot: 'FRAME', tier: 6, name: 'Brass-Bound Aero Truss',  cost: 1340,desc: '-55kg mass, +40 hull, -7% drag.',mods: { massDelta: -55, hullDelta: 40, dragPct: -0.07 } },

  // ENGINE (6)
  { id: 'E1', slot: 'ENGINE', tier: 1, name: 'Tuned Brass Carburetor', cost: 210, desc: '+8% power, -4% burn.',          mods: { powerPct: 0.08, burnPct: -0.04 } },
  { id: 'E2', slot: 'ENGINE', tier: 2, name: 'Broad-Blade Cedar Prop', cost: 380, desc: '+14% power, +12kg mass.',       mods: { powerPct: 0.14, massDelta: 12, burnPct: 0.05 } },
  { id: 'E3', slot: 'ENGINE', tier: 3, name: 'Twin-Spark Magneto',     cost: 560, desc: '+18% power, -6% burn.',         mods: { powerPct: 0.18, burnPct: -0.06, massDelta: 8 } },
  { id: 'E4', slot: 'ENGINE', tier: 4, name: 'High-Altitude Blower',   cost: 790, desc: '+24% power, +14% burn, +18kg.', mods: { powerPct: 0.24, burnPct: 0.14, massDelta: 18 } },
  { id: 'E5', slot: 'ENGINE', tier: 5, name: 'Variable-Pitch Hub',     cost: 1040,desc: '+26% power, -5% drag, +14kg.',  mods: { powerPct: 0.26, dragPct: -0.05, massDelta: 14 } },
  { id: 'E6', slot: 'ENGINE', tier: 6, name: 'Imperial Radial Nine',   cost: 1420,desc: '+34% power, +10% burn, +22kg.', mods: { powerPct: 0.34, burnPct: 0.10, massDelta: 22 } },

  // TRIM (6)
  { id: 'T1', slot: 'TRIM', tier: 1, name: 'Copper Trim Tabs',       cost: 170, desc: '35% less trim pull from load.',   mods: { trimAuthority: 0.35 } },
  { id: 'T2', slot: 'TRIM', tier: 2, name: 'Balanced Horn Elevators',cost: 330, desc: '+10% turn, 45% trim relief.',     mods: { turnPct: 0.10, trimAuthority: 0.45 } },
  { id: 'T3', slot: 'TRIM', tier: 3, name: 'Geared Aileron Pulleys', cost: 500, desc: '+16% roll/turn, 55% trim relief.',mods: { turnPct: 0.16, trimAuthority: 0.55 } },
  { id: 'T4', slot: 'TRIM', tier: 4, name: 'Split-Flap Spoiling Bar',cost: 690, desc: '+30% airbrake, -2.5kt stall.',    mods: { brakePower: 0.30, stallDelta: -2.5, trimAuthority: 0.40 } },
  { id: 'T5', slot: 'TRIM', tier: 5, name: 'Counterweight Stabilizer',cost: 910,desc: '72% load trim relief, +12% turn.',mods: { trimAuthority: 0.72, turnPct: 0.12, massDelta: 6 } },
  { id: 'T6', slot: 'TRIM', tier: 6, name: 'Clockwork Auto-Trim',    cost: 1260,desc: '88% load trim relief, +18% turn.',mods: { trimAuthority: 0.88, turnPct: 0.18, brakePower: 0.2 } },

  // TANK (6)
  { id: 'K1', slot: 'TANK', tier: 1, name: 'Wing-Root Reserve',      cost: 160, desc: '+30kg fuel cap, +6kg dry.',       mods: { fuelCapDelta: 30, massDelta: 6 } },
  { id: 'K2', slot: 'TANK', tier: 2, name: 'Lean Mixture Valve',     cost: 310, desc: '-14% fuel burn rate.',            mods: { burnPct: -0.14 } },
  { id: 'K3', slot: 'TANK', tier: 3, name: 'Copper Belly Tank',      cost: 490, desc: '+65kg fuel cap, +12kg dry.',      mods: { fuelCapDelta: 65, massDelta: 12 } },
  { id: 'K4', slot: 'TANK', tier: 4, name: 'Gravity Feed Manifold',  cost: 660, desc: '+45kg cap, -18% burn.',           mods: { fuelCapDelta: 45, burnPct: -0.18, massDelta: 6 } },
  { id: 'K5', slot: 'TANK', tier: 5, name: 'Long-Haul Twin Cells',   cost: 880, desc: '+105kg cap, -12% burn, +16kg.',   mods: { fuelCapDelta: 105, burnPct: -0.12, massDelta: 16 } },
  { id: 'K6', slot: 'TANK', tier: 6, name: 'Featherweight Bladder',  cost: 1210,desc: '+95kg cap, -24% burn, -8kg dry.', mods: { fuelCapDelta: 95, burnPct: -0.24, massDelta: -8 } },

  // GEAR (6)
  { id: 'G1', slot: 'GEAR', tier: 1, name: 'Oiled Bungee Struts',    cost: 175, desc: '+20% gear absorption, +15% brake.',mods: { gearStrength: 0.20, brakePower: 0.15 } },
  { id: 'G2', slot: 'GEAR', tier: 2, name: 'Wide Tundra Tires',      cost: 340, desc: '+35% gear strength, +25% brake.', mods: { gearStrength: 0.35, brakePower: 0.25, dragPct: 0.02 } },
  { id: 'G3', slot: 'GEAR', tier: 3, name: 'Streamlined Wheel Spats',cost: 510, desc: '-8% drag, +20% gear strength.',   mods: { dragPct: -0.08, gearStrength: 0.20 } },
  { id: 'G4', slot: 'GEAR', tier: 4, name: 'Hydraulic Oleo Legs',    cost: 720, desc: '+55% gear strength, +35% brake.', mods: { gearStrength: 0.55, brakePower: 0.35, massDelta: 10 } },
  { id: 'G5', slot: 'GEAR', tier: 5, name: 'Retractable Crank Wells',cost: 980, desc: '-12% drag, +30% gear strength.',  mods: { dragPct: -0.12, gearStrength: 0.30, massDelta: 8 } },
  { id: 'G6', slot: 'GEAR', tier: 6, name: 'Silk-Damped Skid Bogie', cost: 1300,desc: '+75% gear strength, +45% brake.', mods: { gearStrength: 0.75, brakePower: 0.45, fragDamp: 0.25 } },

  // LAMP (6)
  { id: 'L1', slot: 'LAMP', tier: 1, name: 'Polished Brass Reflector',cost: 150,desc: '+22% landing lamp beam range.',   mods: { lampRange: 0.22 } },
  { id: 'L2', slot: 'LAMP', tier: 2, name: 'Twin Wing-Edge Lanterns', cost: 290,desc: '+40% lamp beam & runway glare.',  mods: { lampRange: 0.40 } },
  { id: 'L3', slot: 'LAMP', tier: 3, name: 'Amber Fog-Cut Lens',      cost: 460,desc: '+55% lamp reach in mist/rain.',   mods: { lampRange: 0.55, dragPct: -0.02 } },
  { id: 'L4', slot: 'LAMP', tier: 4, name: 'Swivel Approach Beacon',  cost: 640,desc: '+72% lamp beam, glideslope aid.', mods: { lampRange: 0.72 } },
  { id: 'L5', slot: 'LAMP', tier: 5, name: 'Mantle Arc Headlamp',     cost: 860,desc: '+95% beam reach, illuminates strip.',mods: { lampRange: 0.95 } },
  { id: 'L6', slot: 'LAMP', tier: 6, name: 'Citadel Fresnel Array',   cost: 1180,desc: '+125% beam, -3% drag cowl.',     mods: { lampRange: 1.25, dragPct: -0.03 } },

  // RIGGING (6)
  { id: 'R1', slot: 'RIGGING', tier: 1, name: 'Hemp Quick-Release',   cost: 185,desc: '-10kg rack tare, cleaner drop.',  mods: { massDelta: -10, fragDamp: 0.12 } },
  { id: 'R2', slot: 'RIGGING', tier: 2, name: 'Straw-Quilt Cradles',  cost: 350,desc: '30% less fragile cargo breakage.',mods: { fragDamp: 0.30, massDelta: 6 } },
  { id: 'R3', slot: 'RIGGING', tier: 3, name: 'Fairing Belly Shroud', cost: 530,desc: '-9% drag with loaded crates.',    mods: { dragPct: -0.09, fragDamp: 0.22 } },
  { id: 'R4', slot: 'RIGGING', tier: 4, name: 'Reinforced Underwing Bars',cost: 740,desc: '+12% max load, +15 hull.',   mods: { maxLoadPct: 0.12, hullDelta: 15, massDelta: 12 } },
  { id: 'R5', slot: 'RIGGING', tier: 5, name: 'Spring-Suspended Slings',cost: 970,desc: '55% fragile protection, +10% load.',mods: { fragDamp: 0.55, maxLoadPct: 0.10 } },
  { id: 'R6', slot: 'RIGGING', tier: 6, name: 'Imperial Ballast Rack',cost: 1360,desc: '+20% load, 65% fragile damp, -6% drag.',mods: { maxLoadPct: 0.20, fragDamp: 0.65, dragPct: -0.06 } },
];

// 60 Feats — every single feat checked concretely against player profile & flight summary
export const FEATS = [
  // Sortie Milestones (10)
  { id: 'F01', cat: 'Sorties', name: 'First Lantern Night',   reward: 120, desc: 'Complete your first sortie.',                         check: (p) => p.stats.completedCount >= 1 },
  { id: 'F02', cat: 'Sorties', name: 'Five Valley Runs',      reward: 180, desc: 'Complete 5 sorties.',                                 check: (p) => p.stats.completedCount >= 5 },
  { id: 'F03', cat: 'Sorties', name: 'Twelve-Post Courier',   reward: 260, desc: 'Complete 12 sorties.',                                check: (p) => p.stats.completedCount >= 12 },
  { id: 'F04', cat: 'Sorties', name: 'Quarter-Hundred Runs',  reward: 400, desc: 'Complete 25 sorties.',                                check: (p) => p.stats.completedCount >= 25 },
  { id: 'F05', cat: 'Sorties', name: 'Fifty Lanterns Logged', reward: 650, desc: 'Complete 50 sorties.',                                check: (p) => p.stats.completedCount >= 50 },
  { id: 'F06', cat: 'Sorties', name: 'Route Cartographer',    reward: 300, desc: 'Fly 5 distinct valley routes.',                       check: (p) => p.stats.uniqueRoutes >= 5 },
  { id: 'F07', cat: 'Sorties', name: 'Gorge Navigator',       reward: 500, desc: 'Fly 12 distinct valley routes.',                      check: (p) => p.stats.uniqueRoutes >= 12 },
  { id: 'F08', cat: 'Sorties', name: 'All-Valley Master',     reward: 900, desc: 'Complete all 30 valley routes.',                      check: (p) => p.stats.uniqueRoutes >= 30 },
  { id: 'F09', cat: 'Sorties', name: 'Hundred-Kilometer Log', reward: 240, desc: 'Fly 100 km cumulative distance.',                     check: (p) => p.stats.distanceKm >= 100 },
  { id: 'F10', cat: 'Sorties', name: 'Five-Hundred-Km Log',   reward: 550, desc: 'Fly 500 km cumulative distance.',                     check: (p) => p.stats.distanceKm >= 500 },

  // Cargo & Ballast (12)
  { id: 'F11', cat: 'Ballast', name: 'Balanced Trim',         reward: 140, desc: 'Complete a sortie with near-zero lateral imbalance.', check: (p, f) => !!(f && f.landed && Math.abs(f.startImbalance) <= 18 && f.startCargoMass >= 100) },
  { id: 'F12', cat: 'Ballast', name: 'Heavy Wing Loading',    reward: 220, desc: 'Land safely carrying over 80% of max cargo load.',    check: (p, f) => !!(f && f.landed && f.endLoadRatio >= 0.80) },
  { id: 'F13', cat: 'Ballast', name: 'Full-Bays Manifest',    reward: 260, desc: 'Finish a sortie with every cargo bay occupied.',      check: (p, f) => !!(f && f.landed && f.endLoadedCount === f.capacityCount && f.capacityCount >= 5) },
  { id: 'F14', cat: 'Ballast', name: 'Iron-Ballast Nerve',    reward: 320, desc: 'Deliver 300+ kg of cargo without dropping a crate.',  check: (p, f) => !!(f && f.landed && f.endCargoMass >= 300 && f.cratesDropped === 0) },
  { id: 'F15', cat: 'Ballast', name: 'Half-Ton Carrier',      reward: 480, desc: 'Deliver 500+ kg of cargo in a single landing.',       check: (p, f) => !!(f && f.landed && f.endCargoMass >= 500) },
  { id: 'F16', cat: 'Ballast', name: 'Ballast Shedder',       reward: 130, desc: 'Drop a crate mid-flight (X) and still land safely.',  check: (p, f) => !!(f && f.landed && f.cratesDropped >= 1) },
  { id: 'F17', cat: 'Ballast', name: 'Emergency Lightening',  reward: 200, desc: 'Drop cargo while within 8kt of stall and recover.',   check: (p, f) => !!(f && f.landed && f.emergencyDropUsed) },
  { id: 'F18', cat: 'Ballast', name: 'Clean Drop Ledger',     reward: 240, desc: 'Drop 10 crates across your career.',                  check: (p) => p.stats.totalDrops >= 10 },
  { id: 'F19', cat: 'Ballast', name: 'Porcelain Hands',       reward: 260, desc: 'Deliver 2+ fragile crates with zero breakage.',       check: (p, f) => !!(f && f.landed && f.fragileDelivered >= 2 && f.fragileBroken === 0) },
  { id: 'F20', cat: 'Ballast', name: 'Merchant Tycoon',       reward: 300, desc: 'Earn 650+ Ag on a single sortie.',                    check: (p, f) => !!(f && f.landed && f.netPay >= 650) },
  { id: 'F21', cat: 'Ballast', name: 'Imperial Treasury',     reward: 500, desc: 'Earn 1,200+ Ag on a single sortie.',                  check: (p, f) => !!(f && f.landed && f.netPay >= 1200) },
  { id: 'F22', cat: 'Ballast', name: 'Lopsided Survivor',     reward: 210, desc: 'Land with asymmetric cargo imbalance over 85 kg-m.',  check: (p, f) => !!(f && f.landed && Math.abs(f.endImbalance) >= 85) },

  // Decision & Gates (10)
  { id: 'F23', cat: 'Gates',   name: 'Lantern Threader',      reward: 140, desc: 'Thread 5 lantern gates in a single streak.',          check: (p, f) => !!(f && f.bestStreak >= 5) },
  { id: 'F24', cat: 'Gates',   name: 'Unbroken String',       reward: 260, desc: 'Thread every gate in a sortie without a miss.',       check: (p, f) => !!(f && f.landed && f.gatesPassed === f.gatesTotal && f.gatesTotal >= 10) },
  { id: 'F25', cat: 'Gates',   name: 'Center-Ring Eye',       reward: 220, desc: 'Score 4 Bullseye gate passes in one sortie.',         check: (p, f) => !!(f && f.bullseyes >= 4) },
  { id: 'F26', cat: 'Gates',   name: 'Hundred Lanterns',      reward: 280, desc: 'Thread 100 lantern gates across your career.',        check: (p) => p.stats.totalGates >= 100 },
  { id: 'F27', cat: 'Gates',   name: 'Five-Hundred Lanterns', reward: 600, desc: 'Thread 500 lantern gates across your career.',        check: (p) => p.stats.totalGates >= 500 },
  { id: 'F28', cat: 'Gates',   name: 'Prudent Pilot',         reward: 150, desc: 'Choose Option 1 (Drop Heavy) at mid-route and land.', check: (p, f) => !!(f && f.landed && f.decisionChoice === 'DROP') },
  { id: 'F29', cat: 'Gates',   name: 'Press On Heavy',        reward: 250, desc: 'Choose Option 2 (Press On x1.6) and land intact.',    check: (p, f) => !!(f && f.landed && f.decisionChoice === 'PRESS') },
  { id: 'F30', cat: 'Gates',   name: 'Golden Gauntlet',       reward: 340, desc: 'Press On Heavy and thread all remaining bonus gates.',check: (p, f) => !!(f && f.landed && f.decisionChoice === 'PRESS' && f.bonusGatesPassed >= 3 && f.bonusGatesMissed === 0) },
  { id: 'F31', cat: 'Gates',   name: 'Bold Five',             reward: 420, desc: 'Choose Press On Heavy and survive 5 times.',          check: (p) => p.stats.totalPressOns >= 5 },
  { id: 'F32', cat: 'Gates',   name: 'Razor-Thin Margin',     reward: 360, desc: 'Fly through a bonus gate within 6kt of stall speed.', check: (p, f) => !!(f && f.landed && f.thinMarginGate) },

  // Touchdown & Airmanship (10)
  { id: 'F33', cat: 'Airmanship', name: 'Silk Touchdown',     reward: 260, desc: 'Achieve an S-grade landing.',                         check: (p, f) => !!(f && f.landed && f.grade === 'S') },
  { id: 'F34', cat: 'Airmanship', name: 'Feather Sink',       reward: 180, desc: 'Touch down at under 140 fpm vertical sink rate.',     check: (p, f) => !!(f && f.landed && f.touchdownSinkFpm <= 140) },
  { id: 'F35', cat: 'Airmanship', name: 'Painted Bullseye',   reward: 220, desc: 'Set wheels within 3m of runway centerline.',          check: (p, f) => !!(f && f.landed && f.centerlineErrM <= 3.0) },
  { id: 'F36', cat: 'Airmanship', name: 'Wings Level',        reward: 160, desc: 'Touch down with under 2.5 degrees of bank.',          check: (p, f) => !!(f && f.landed && f.touchdownBankDeg <= 2.5) },
  { id: 'F37', cat: 'Airmanship', name: 'Spin Master',        reward: 280, desc: 'Recover from an aerodynamic spin and land safely.',   check: (p, f) => !!(f && f.landed && f.recoveredSpin) },
  { id: 'F38', cat: 'Airmanship', name: 'Limping Home',       reward: 300, desc: 'Land safely with damaged wing or engine (>25%).',     check: (p, f) => !!(f && f.landed && f.maxPartDamage >= 0.25) },
  { id: 'F39', cat: 'Airmanship', name: 'Fumes & Prayers',    reward: 240, desc: 'Roll onto the strip with under 15% fuel left.',       check: (p, f) => !!(f && f.landed && f.endFuelRatio <= 0.15) },
  { id: 'F40', cat: 'Airmanship', name: 'Dark-Lamp Approach', reward: 220, desc: 'Land cleanly with landing lamps switched off (L).',   check: (p, f) => !!(f && f.landed && !f.lampsOnTouchdown) },
  { id: 'F41', cat: 'Airmanship', name: 'Full-Flap Settler',  reward: 150, desc: 'Land cleanly with Flaps 2 and Gear Down.',            check: (p, f) => !!(f && f.landed && f.flapsOnTouchdown === 2 && f.gearOnTouchdown) },
  { id: 'F42', cat: 'Airmanship', name: 'Five Silk Landings', reward: 520, desc: 'Earn 5 S-grade landings across your career.',         check: (p) => p.stats.sGrades >= 5 },

  // Seasons & Contracts (10)
  { id: 'F43', cat: 'Seasons', name: 'Mist Walker',           reward: 150, desc: 'Complete a sortie in Early Mist.',                    check: (p) => p.stats.seasonsCleared.includes(0) },
  { id: 'F44', cat: 'Seasons', name: 'Festival Courier',      reward: 170, desc: 'Complete a sortie in Autumn Lanterns.',               check: (p) => p.stats.seasonsCleared.includes(1) },
  { id: 'F45', cat: 'Seasons', name: 'Monsoon Breaker',       reward: 240, desc: 'Complete a sortie in Monsoon Squall.',                check: (p) => p.stats.seasonsCleared.includes(2) },
  { id: 'F46', cat: 'Seasons', name: 'Frost-Moon Wing',       reward: 210, desc: 'Complete a sortie in Frost Moon.',                    check: (p) => p.stats.seasonsCleared.includes(3) },
  { id: 'F47', cat: 'Seasons', name: 'Thin-Air Climber',      reward: 260, desc: 'Complete a sortie in Dry Thermal.',                   check: (p) => p.stats.seasonsCleared.includes(4) },
  { id: 'F48', cat: 'Seasons', name: 'Gale Rider',            reward: 320, desc: 'Complete a sortie in Winter Gale.',                   check: (p) => p.stats.seasonsCleared.includes(5) },
  { id: 'F49', cat: 'Seasons', name: 'All Six Seasons',       reward: 500, desc: 'Complete sorties across all 6 seasons.',              check: (p) => p.stats.seasonsCleared.length >= 6 },
  { id: 'F50', cat: 'Seasons', name: 'Apothecary Seal',       reward: 240, desc: 'Complete an Apothecary Rush with 0 broken crates.',   check: (p, f) => !!(f && f.landed && f.contractIdx === 2 && f.fragileBroken === 0) },
  { id: 'F51', cat: 'Seasons', name: 'Heavy Charter Seal',    reward: 320, desc: 'Complete a Heavy Ballast Charter without dropping.',  check: (p, f) => !!(f && f.landed && f.contractIdx === 3 && f.cratesDropped === 0) },
  { id: 'F52', cat: 'Seasons', name: 'Four-Charter License',  reward: 420, desc: 'Complete all 4 contract types.',                      check: (p) => p.stats.contractsCleared.length >= 4 },

  // Hangar & Fleet (8)
  { id: 'F53', cat: 'Fleet',   name: 'First Workshop Refit',  reward: 140, desc: 'Purchase and fit your first refit.',                  check: (p) => p.ownedRefits.length >= 1 },
  { id: 'F54', cat: 'Fleet',   name: 'Tuned Airframe',        reward: 260, desc: 'Own 6 different refits.',                             check: (p) => p.ownedRefits.length >= 6 },
  { id: 'F55', cat: 'Fleet',   name: 'Master Rigger',         reward: 460, desc: 'Own 16 refits across your hangar.',                   check: (p) => p.ownedRefits.length >= 16 },
  { id: 'F56', cat: 'Fleet',   name: 'Full-Slot Outfitted',   reward: 380, desc: 'Equip refits in all 8 slots on one aircraft.',        check: (p) => Object.values(p.equippedRefits).some((m) => Object.keys(m || {}).length >= 8) },
  { id: 'F57', cat: 'Fleet',   name: 'Second Wings',          reward: 220, desc: 'Unlock a second aircraft in the hangar.',             check: (p) => p.unlockedAircraft.length >= 2 },
  { id: 'F58', cat: 'Fleet',   name: 'Squadron Quartermaster',reward: 500, desc: 'Unlock 4 distinct aircraft.',                         check: (p) => p.unlockedAircraft.length >= 4 },
  { id: 'F59', cat: 'Fleet',   name: 'Full Fleet Admiral',    reward: 950, desc: 'Unlock all 8 aircraft.',                              check: (p) => p.unlockedAircraft.length >= 8 },
  { id: 'F60', cat: 'Fleet',   name: 'Summit Champion',       reward: 750, desc: 'Complete Route R30 Imperial Post Summit.',            check: (p, f) => !!(f && f.landed && f.routeIdx === 29) },
];

export function getAircraftById(id) {
  return AIRCRAFT.find((a) => a.id === id) || AIRCRAFT[0];
}

export function getCargoById(id) {
  return CARGO_KINDS.find((c) => c.id === id) || CARGO_KINDS[0];
}

export function getRefitById(id) {
  return REFITS.find((r) => r.id === id) || null;
}

export function getRefitsForSlot(slotId) {
  return REFITS.filter((r) => r.slot === slotId);
}
