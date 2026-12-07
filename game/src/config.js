// Every tuning number, colour and name in one place. The game is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// The pitch sits under a crowd stand at the top and a controls strip at the bottom.

export const VIEW = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The pitch rectangle, inside the stands and the bottom strip. */
export const PITCH = { x: 70, y: 118, width: 1140, height: 520 };
export const GOAL = { depth: 26, mouth: 150 };
export const GOAL_CENTRE_Y = PITCH.y + PITCH.height / 2;

/** Real seconds of play in one half; the clock shows 45 minutes a half. */
export const HALF_SECONDS = 90;
export const CELEBRATION_SECONDS = 2.6;
export const HALFTIME_SECONDS = 3.5;
export const KICKOFF_SECONDS = 1.4;

export const PLAYER = {
  radius: 13,
  speed: 252,
  sprintSpeed: 342,
  acceleration: 1500,
  staminaDrain: 34,
  staminaRegen: 22,
  tackleRange: 24,
  tackleCooldown: 0.9,
};

export const BALL = {
  radius: 8,
  friction: 1.55,
  maxSpeed: 980,
  passSpeed: 560,
  shotSpeed: 820,
  controlSpeed: 430,
};

export const TEAMS = [
  {
    id: 0,
    name: 'Arunika FC',
    short: 'ARU',
    shirt: '#e8533f',
    shorts: '#ffffff',
    socks: '#e8533f',
    trim: '#ffd166',
    attacksRight: true,
    players: ['Bima', 'Raka', 'Dimas', 'Fajar', 'Agus'],
  },
  {
    id: 1,
    name: 'Samudra FC',
    short: 'SAM',
    shirt: '#2f7fe0',
    shorts: '#101820',
    socks: '#2f7fe0',
    trim: '#9fd8ff',
    attacksRight: false,
    players: ['Bayu', 'Tegar', 'Ilham', 'Rizky', 'Dedi'],
  },
];

/** Formation spots as fractions of the pitch, for the team attacking right; mirrored for the other. */
export const FORMATION = [
  { x: 0.04, y: 0.5, role: 'GK' },
  { x: 0.24, y: 0.26, role: 'DF' },
  { x: 0.24, y: 0.74, role: 'DF' },
  { x: 0.48, y: 0.34, role: 'FW' },
  { x: 0.48, y: 0.66, role: 'FW' },
];

export const PALETTE = {
  stand: '#232a3d',
  standRoof: '#161b28',
  grassA: '#3f9e4d',
  grassB: '#379147',
  line: '#f4f7ee',
  goalNet: '#e8eef2',
  post: '#f8fafc',
  panel: '#10141d',
  panelEdge: '#2c3547',
  text: '#f2f5f8',
  muted: '#aab4c2',
  gold: '#ffd166',
  ball: '#f8fafc',
  shadow: 'rgba(0, 0, 0, 0.35)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
