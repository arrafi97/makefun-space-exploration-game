// SAMUDRA — the sector. createWorld builds the Seroja Reach from a seed:
// the star, six survey worlds, the home port, a derelict wreck, the
// asteroid belt and the hidden Ancient Beacon, plus the starfield and
// nebulae the renderer draws. It also owns the mission state: fuel, hull,
// cargo, credits, the sol clock, the discovery log and the objectives.
import {
  WORLD_W, WORLD_H, SHIP, PLANETS, STAR, PORT, DERELICT, BELT, BEACON,
} from './config.js';
import { mulberry32, range } from './random.js';

export function createWorld(seed) {
  const rng = mulberry32(seed);

  const starfield = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = [150, 90, 45][layer];
    for (let i = 0; i < count; i++) {
      starfield.push({
        x: rng() * WORLD_W,
        y: rng() * WORLD_H,
        layer,
        r: range(rng, 0.6, 1.4 + layer * 0.5),
        tw: range(rng, 0, Math.PI * 2),
        twSpeed: range(rng, 0.4, 1.6),
      });
    }
  }

  const nebulae = [];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: rng() * WORLD_W,
      y: rng() * WORLD_H,
      r: range(rng, 260, 520),
      hue: i % 3,
      drift: range(rng, 0, Math.PI * 2),
    });
  }

  const planets = PLANETS.map((def) => ({
    ...def,
    surveyed: false,
    harvested: false,
    relicTaken: false,
    scanFlash: 0,
    // Craters and bands are drawn from a fixed per-planet seed so every
    // planet keeps its own face.
    marks: Array.from({ length: 9 }, () => ({
      a: rng() * Math.PI * 2,
      d: range(rng, 0.15, 0.8),
      r: range(rng, 0.05, 0.16),
    })),
    spin: range(rng, 0.02, 0.09),
    phase: rng() * Math.PI * 2,
  }));

  const asteroids = [];
  for (let i = 0; i < BELT.count; i++) {
    const a = rng() * Math.PI * 2;
    const rr = range(rng, 0.55, 1);
    asteroids.push({
      x: BELT.cx + Math.cos(a) * BELT.rx * rr,
      y: BELT.cy + Math.sin(a) * BELT.ry * rr,
      r: range(rng, 5, 15),
      rot: rng() * Math.PI * 2,
      spin: range(rng, -0.4, 0.4),
      vx: -Math.sin(a) * range(rng, 6, 14),
      vy: Math.cos(a) * range(rng, 6, 14),
    });
  }

  const state = {
    seed,
    mode: 'title', // title | play | paused | complete | adrift | wrecked
    time: 0, // seconds of flight this session
    sol: 1, // mission day
    solClock: 0, // seconds into the current sol
    ship: {
      x: PORT.x + 120,
      y: PORT.y + 40,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      fuel: SHIP.fuelMax,
      hull: SHIP.hullMax,
      thrusting: false,
      trail: [],
    },
    cargo: { he3: 0, ferrum: 0, xeno: 0, relic: 0 },
    credits: 40, // the survey grant the mission starts with
    surveyed: 0,
    discoveries: 0,
    relics: 0,
    beaconFound: false,
    beaconRevealed: false,
    derelictSalvaged: false,
    scan: null, // { target, progress } while a scan runs
    harvest: null, // { target, progress } while a harvest runs
    waypoint: null, // { x, y, label } set by clicking the map
    autopilot: false,
    log: [],
    banner: null, // { text, sub, until } big centre announcement
    flare: null, // { until } while a solar flare is active
    nextFlare: 95, // seconds until the first solar flare warning
    muted: false,
    best: 0,
    shake: 0,
    particles: [],
    floaters: [], // short floating labels over the world
  };

  return {
    state: state,
    starfield,
    nebulae,
    planets,
    asteroids,
    star: { ...STAR },
    port: { ...PORT, angle: 0 },
    derelict: { ...DERELICT, salvaged: false },
    beacon: { ...BEACON, hidden: true },
  };
}

// The mission log: every entry carries its sol, so the log reads as the
// ship's own diary. The panel keeps the last six.
export function addLog(state, text, kind) {
  state.log.push({ sol: state.sol, text, kind: kind || 'info' });
  if (state.log.length > 6) state.log.shift();
}

// A big centre banner, shown for a few seconds (a discovery landing).
export function showBanner(state, text, sub, seconds) {
  state.banner = { text, sub: sub || '', until: state.time + (seconds || 4) };
}

// One objective line for the HUD, in the order the mission asks them.
export function objectiveLine(state) {
  if (!state.beaconRevealed) {
    if (state.surveyed < 6) return `SURVEY THE REACH  ${state.surveyed}/6 WORLDS`;
    if (state.relics < 3) return `RECOVER RELIC SHARDS  ${state.relics}/3`;
  }
  if (!state.beaconFound) return 'LOCATE THE ANCIENT BEACON';
  return 'RETURN TO PELABUHAN CAKRAWALA';
}
