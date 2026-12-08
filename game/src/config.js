// Lantern Cup — every tuning number, colour and team in one place.
// The pitch is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const VIEW = { width: 1280, height: 720 };

// The pitch rectangle on the canvas. Stands sit above and below it.
export const PITCH = { x: 96, y: 118, width: 1088, height: 484 };

// Goals sit on the pitch's left and right edges. The mouth is the opening
// the ball must cross; the depth is drawn outside the pitch line.
export const GOAL = { mouthTop: 312, mouthBottom: 408, depth: 34 };

export const MATCH_SECONDS = 120;
export const STEP = 1 / 60;

export const BALL = { radius: 9, friction: 0.42, maxSpeed: 780, passSpeed: 540, shotSpeed: 660, shotRise: 260 };

export const PLAYER = {
  radius: 15,
  walkSpeed: 205,
  sprintSpeed: 305,
  accel: 1500,
  staminaDrain: 24,
  staminaRegen: 13,
  minSpeedFactor: 0.72,
  tackleRange: 30,
  tackleHold: 0.55,
};

// Formation spots, as fractions of the pitch (x from own goal to enemy goal,
// y from top to bottom). Five a side: one keeper, two backs, one mid, one forward.
export const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.5 },
  { role: 'DF', x: 0.24, y: 0.28 },
  { role: 'DF', x: 0.24, y: 0.72 },
  { role: 'MF', x: 0.48, y: 0.5 },
  { role: 'FW', x: 0.68, y: 0.5 },
];

export const TEAMS = [
  {
    key: 'fox',
    name: 'Ember Foxes',
    short: 'FOX',
    shirt: '#ff7a1a',
    trim: '#fff3e0',
    shorts: '#7a2d00',
    socks: '#ff7a1a',
    skin: '#f2c89b',
    attackRight: true,
  },
  {
    key: 'rov',
    name: 'Rain Rovers',
    short: 'ROV',
    shirt: '#2f7fe0',
    trim: '#dbeafe',
    shorts: '#0d2f66',
    socks: '#2f7fe0',
    skin: '#8a5a3b',
    attackRight: false,
  },
];

export const PALETTE = {
  night: '#0a1226',
  stand: '#131c33',
  standEdge: '#1e2a4a',
  grassA: '#2e8b3a',
  grassB: '#2a7d33',
  line: 'rgba(255,255,255,0.92)',
  lineSoft: 'rgba(255,255,255,0.55)',
  board: '#101827',
  boardEdge: '#2b3a55',
  text: '#f4f6fb',
  muted: '#aab4c8',
  gold: '#f2c94c',
  ball: '#f8fafc',
  ballPatch: '#1f2937',
  shadow: 'rgba(0,0,0,0.35)',
  banner: '#f2c94c',
  bannerText: '#1a1200',
  ring: '#ffffff',
  stamina: '#7ee787',
  staminaLow: '#f47067',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
