// Ballast & Lanterns — Core configuration, palette, physics constants, and UI layout.

export const GAME_TITLE = 'BALLAST & LANTERNS';
export const GAME_SUBTITLE = 'Night Mail & Cargo Flights Over Lantern-Lit Terraced Valleys';

export const TOTALS = Object.freeze({
  ROUTES: 30,
  SEASONS: 6,
  CONTRACTS: 4,
  SORTIES: 30 * 6 * 4, // 720 deterministic sorties
  AIRCRAFT: 8,
  REFIT_SLOTS: 8,
  REFITS_PER_SLOT: 6,
  REFITS: 48,
  CARGO_KINDS: 12,
  FEATS: 60,
});

export const STATES = Object.freeze({
  TITLE: 'TITLE',
  ATLAS: 'ATLAS',
  LOAD: 'LOAD',
  HANGAR: 'HANGAR',
  FEATS: 'FEATS',
  FLY: 'FLY',
  DECISION: 'DECISION',
  DEBRIEF: 'DEBRIEF',
  CRASH: 'CRASH',
  PAUSED: 'PAUSED',
});

// Artisanal palette: deep teal night, warm cream lantern light, copper/brass bezels, rice-paper HUD
export const PALETTE = Object.freeze({
  // Deep teal night sky & valley
  nightDeep: '#06161c',
  nightMid: '#0b242c',
  nightTeal: '#11333c',
  nightHorizon: '#1a4750',
  mistTeal: '#245861',
  ridgeFar: '#0a2027',
  ridgeMid: '#0f2d36',
  terraceTopA: '#13373f',
  terraceTopB: '#18424a',
  terraceWall: '#0b2229',
  terraceEdge: '#235861',
  riverDark: '#071c24',
  riverMid: '#0e303b',
  riverSheen: '#1d4f5c',

  // Warm cream lantern glow
  lanternCore: '#fff6dc',
  lanternCream: '#f6e3b4',
  lanternGold: '#ebb865',
  lanternAmber: '#d9893d',
  lanternDeep: '#a85724',
  lanternGlowRgba: 'rgba(246, 227, 180, ',
  amberGlowRgba: 'rgba(235, 184, 101, ',

  // Copper & brass instrument frames
  brassBright: '#e2bb7c',
  brassMid: '#be8949',
  brassDark: '#7d5024',
  copperDeep: '#4b2d14',
  rivetLight: '#f0cf97',
  rivetShadow: '#3c230f',

  // Rice-paper HUD & dispatch cards
  paperBase: '#efe5cc',
  paperWarm: '#e6d8b8',
  paperShade: '#d5c39c',
  paperBorder: '#9b7748',
  paperStitch: '#7d5d36',
  inkDark: '#1d2320',
  inkMid: '#3a423d',
  inkMuted: '#63685f',

  // Semantic muted artisanal inks (no harsh neon)
  sageOk: '#2e6b54',
  sageLight: '#4e8d73',
  ochreWarn: '#b87424',
  crimsonAlert: '#9d3228',
  crimsonBright: '#be4639',
  slateInfo: '#305766',

  // Airframe tones
  fabricCream: '#dfd2b4',
  fabricShade: '#b8a682',
  woodMahogany: '#5c341d',
  woodCedar: '#854e2b',
  metalGun: '#334046',
  smokeDark: 'rgba(24, 32, 36, ',
  smokePale: 'rgba(180, 195, 192, ',
});

export const FONTS = Object.freeze({
  display: '"Georgia", "Palatino Linotype", "Book Antiqua", serif',
  ui: '"Trebuchet MS", "Segoe UI", system-ui, sans-serif',
  mono: '"Consolas", "Courier New", monospace',
});

// Flight physics tuning constants
export const PHYSICS = Object.freeze({
  FIXED_DT: 1 / 60,
  GRAVITY_MS2: 9.81,
  KT_TO_MS: 0.514444,
  MS_TO_KT: 1.943844,
  MS_TO_FPM: 196.8504,
  FPM_TO_MS: 0.00508,
  M_TO_FT: 3.28084,

  // Flap stages: [retracted, takeoff/approach, full landing]
  FLAP_LIFT_BONUS: [0, 0.14, 0.26],
  FLAP_DRAG_PENALTY: [0, 0.024, 0.058],
  FLAP_STALL_REDUCTION_KT: [0, 5.5, 10.5],

  // Landing gear & airbrake modifiers
  GEAR_DRAG: 0.022,
  AIRBRAKE_DRAG: 0.085,
  AIRBRAKE_LIFT_SPOIL: 0.14,
  WHEEL_BRAKE_DECEL: 14.5,
  ROLLING_FRICTION: 1.6,

  // Ground effect altitude window (meters above runway)
  GROUND_EFFECT_M: 12,
  GROUND_EFFECT_LIFT: 0.16,

  // Control response & damping
  PITCH_MAX_RAD: 0.54,
  PITCH_MIN_RAD: -0.58,
  ROLL_MAX_RAD: 1.05,
  PITCH_DAMP: 3.6,
  ROLL_DAMP: 4.1,
  YAW_TURN_FACTOR: 0.56,

  // Stall & spin mechanics
  STALL_MARGIN_WARN_KT: 9,
  SPIN_TRIGGER_SEC: 1.35,
  SPIN_ROLL_RATE: 1.85,
  SPIN_NOSE_DROP: -0.42,
  SPIN_RECOVERY_SPEED_MARGIN: 6,

  // Damage thresholds & impacts
  WING_DAMAGE_ROLL_TORQUE: 0.42,
  WING_DAMAGE_STALL_ADD_KT: 11,
  ENGINE_DAMAGE_THRUST_LOSS: 0.52,
  HARD_TOUCHDOWN_FPM: 460,
  CRASH_TOUCHDOWN_FPM: 920,
  OVERSPEED_RATIO: 1.24,

  // Cargo & trim coupling
  LATERAL_TRIM_SCALE: 0.00145,
  PITCH_TRIM_SCALE: 0.00055,
  WING_FLEX_SPRING: 16,
  WING_FLEX_DAMP: 5.5,

  // Camera
  FOV_DEG: 62,
  CAM_BACK_M: 15.5,
  CAM_UP_M: 4.3,
  CAM_LOOK_AHEAD_M: 68,
  VIEW_DISTANCE_M: 1650,
});

// Touchdown grading weights & thresholds (sum = 100)
export const LANDING_GRADES = Object.freeze({
  WEIGHTS: {
    sink: 25,
    alignment: 20,
    gear: 15,
    centerline: 20,
    cargo: 20,
  },
  SINK_IDEAL_FPM: 160,
  SINK_GOOD_FPM: 320,
  SINK_MAX_FPM: 620,
  BANK_IDEAL_DEG: 3.5,
  BANK_MAX_DEG: 16,
  CENTER_IDEAL_M: 4,
  CENTER_MAX_M: 22,
  BANDS: [
    { min: 92, grade: 'S', label: 'Silk Touchdown', payMult: 1.25 },
    { min: 80, grade: 'A', label: 'Lamp-Lit Precision', payMult: 1.12 },
    { min: 65, grade: 'B', label: 'Steady Courier', payMult: 1.0 },
    { min: 48, grade: 'C', label: 'Rough Settle', payMult: 0.85 },
    { min: 0,  grade: 'D', label: 'Bent Undercarriage', payMult: 0.68 },
  ],
});

// Gate threading precision thresholds (fraction of gate radius)
export const GATE_SCORING = Object.freeze({
  BULLSEYE_RATIO: 0.34,
  CLEAN_RATIO: 0.78,
  CLIP_RATIO: 1.06,
  BULLSEYE_PTS: 250,
  CLEAN_PTS: 150,
  CLIP_PTS: 60,
  PRESS_ON_BONUS_MULT: 1.6,
});

// HUD edge margins (computed proportionally around 1280x800 reference)
export const HUD_LAYOUT = Object.freeze({
  REF_W: 1280,
  REF_H: 800,
  TOP_H: 74,
  BOTTOM_H: 84,
  LEFT_W: 200,
  RIGHT_W: 224,
  PAD: 12,
});

export const REFIT_SLOTS = Object.freeze([
  { id: 'WING', label: 'Wings', short: 'WNG' },
  { id: 'FRAME', label: 'Airframe', short: 'FRM' },
  { id: 'ENGINE', label: 'Engine', short: 'ENG' },
  { id: 'TRIM', label: 'Trim & Control', short: 'TRM' },
  { id: 'TANK', label: 'Fuel System', short: 'TNK' },
  { id: 'GEAR', label: 'Undercarriage', short: 'GER' },
  { id: 'LAMP', label: 'Lantern Rig', short: 'LMP' },
  { id: 'RIGGING', label: 'Cargo Rigging', short: 'RIG' },
]);

export const STORAGE_KEY = 'ballast_lanterns_profile_v1';

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}

export function degToRad(d) {
  return (d * Math.PI) / 180;
}

export function radToDeg(r) {
  return (r * 180) / Math.PI;
}

export function formatSilver(amount) {
  return `${Math.round(amount).toLocaleString('en-US')} Ag`;
}
