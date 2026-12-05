// SAMUDRA — Survey the Star Ocean. All tuning in one place.
// Canvas is a fixed 1280x720 stage; CSS scales it to the window.
// The sector is 3200x2400 world units; the camera follows the ship.
export const STAGE_W = 1280;
export const STAGE_H = 720;
export const WORLD_W = 3200;
export const WORLD_H = 2400;

export const SHIP = {
  radius: 16,
  accel: 260, // world units / s^2 while thrusting
  maxSpeed: 430,
  drag: 0.22, // per second, gentle drift that never fully stops the ship
  turnRate: 4.4, // radians / s
  fuelMax: 100,
  thrustBurn: 5.5, // fuel per second of thrust
  scanBurn: 2, // fuel per scan
  harvestBurn: 3, // fuel per harvest
  hullMax: 100,
};

export const SCAN = {
  range: 170, // world units from a body's edge
  seconds: 2.5,
};

export const HARVEST = {
  range: 150,
  seconds: 3.0,
};

export const DOCK_RANGE = 120;

// One sol is the mission clock's day; time advances with flight and with
// every scan and harvest, so a route is a decision about fuel AND time.
export const TIME = {
  solSeconds: 26, // real seconds of flight per sol
  scanSol: 0.25,
  harvestSol: 0.35,
};

export const ECONOMY = {
  he3: 12, // credits per unit of helium-3
  ferrum: 8, // credits per unit of ferrum ore
  xeno: 20, // credits per unit of xeno samples
  fuelPrice: 1, // credits per 2 fuel (1 credit buys 2 fuel)
  repairPrice: 5, // credits per 10 hull
  rescueFee: 50, // credits when the ship runs dry adrift
  rescueFuel: 40,
};

// Palette: deep-space indigo, warm gold for discoveries, cyan for the ship
// and interface. Every colour is named for the fiction it belongs to.
export const PALETTE = {
  spaceTop: '#070b1e',
  spaceBottom: '#0d1330',
  nebulaTeal: 'rgba(46, 160, 170, 0.16)',
  nebulaRose: 'rgba(214, 120, 130, 0.13)',
  nebulaGold: 'rgba(214, 170, 80, 0.10)',
  panel: 'rgba(8, 14, 34, 0.82)',
  panelEdge: '#2e4a6b',
  ink: '#dce8f5',
  dim: '#8fa6c2',
  cyan: '#5fd4e6',
  gold: '#f2c14e',
  green: '#7ddc8a',
  red: '#ff6b5e',
  amber: '#ffb454',
  shipHull: '#c8d6e2',
  shipAccent: '#f2c14e',
};

// The six survey worlds of the Seroja Reach. Names are invented for this
// game; each world has one resource it is rich in and one story hook the
// log quotes when it is first scanned.
export const PLANETS = [
  {
    id: 'taluna', name: 'TALUNA', kind: 'rock', x: 820, y: 620, r: 74,
    base: '#8a6f5c', band: '#6b5546', resource: 'he3', yield: 26,
    hook: 'Helium-3 vents glow along the equator ridges.',
  },
  {
    id: 'mirasa', name: 'MIRASA', kind: 'ocean', x: 2050, y: 480, r: 88,
    base: '#2e6f8e', band: '#1d4e68', resource: 'xeno', yield: 14,
    hook: 'Something photosynthetic blooms under the ice shelf.',
  },
  {
    id: 'seroja', name: 'SEROJA', kind: 'ringed', x: 1560, y: 1420, r: 104,
    base: '#c98f4e', band: '#a06a35', resource: 'he3', yield: 34,
    hook: 'The rings sing — frozen helium, pure and old.',
    relic: true,
  },
  {
    id: 'bayu', name: 'BAYU', kind: 'storm', x: 2650, y: 1180, r: 82,
    base: '#7a5a8e', band: '#543d68', resource: 'ferrum', yield: 30,
    hook: 'Lightning forges ferrum in the storm bands.',
  },
  {
    id: 'langit', name: 'LANGIT', kind: 'ice', x: 560, y: 1880, r: 66,
    base: '#bcd6e2', band: '#8fb2c4', resource: 'xeno', yield: 12,
    hook: 'Spore frost drifts in the polar caves.',
    relic: true,
  },
  {
    id: 'cakrawala', name: 'CAKRAWALA', kind: 'volcanic', x: 2880, y: 2050, r: 78,
    base: '#5c3a34', band: '#3e2723', resource: 'ferrum', yield: 36,
    hook: 'Ferrum rivers cool on the far dark side.',
    relic: true,
  },
];

export const STAR = { name: 'MENTARI', x: 1600, y: 1200, r: 130 };
export const PORT = { name: 'PELABUHAN CAKRAWALA', x: 480, y: 1080, r: 46 };
export const DERELICT = {
  name: 'BANGKAI KENCANA', x: 2380, y: 1780, r: 40,
  hook: 'A gilded wreck. Her log ends mid-sentence — and names the Beacon.',
};
export const BELT = { cx: 1150, cy: 1050, rx: 420, ry: 260, count: 90 };
export const BEACON = { name: 'SUAR KUNO', x: 3050, y: 260, r: 34 };

export const KEYS = {
  thrust: ['ArrowUp', 'KeyW'],
  brake: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  scan: ['KeyE'],
  harvest: ['KeyH'],
  dock: ['KeyF'],
  cancel: ['Escape'],
  pause: ['KeyP'],
  mute: ['KeyM'],
  restart: ['KeyR'],
  start: ['Enter', 'Space'],
};
