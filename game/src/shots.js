// SAMUDRA — deterministic screenshot driver: ?shot=start|cover|discovery|
// farreach&seed=N builds one fixed, busy frame per mode, then raises
// window.__shotReady for the camera. No audio, no input, no wall-clock
// dependence: the same seed always renders the same pixels.
import { STAGE_W, STAGE_H } from './config.js';
import { createWorld, addLog, showBanner } from './world.js';
import { render } from './render.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot') || 'cover';
const seed = Number(params.get('seed') || 20261205);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = STAGE_W;
canvas.height = STAGE_H;

const world = createWorld(seed);
const s = world.state;
const byId = (id) => world.planets.find((p) => p.id === id);

// Every staged frame uses one fixed clock so twinkle, nebulae and the
// banner are identical on every run.
function setClock(sol, frac) {
  s.time = 42.0;
  s.sol = sol;
  s.solClock = frac;
}

function logAs(sol, text, kind) {
  s.sol = sol;
  addLog(s, text, kind);
}

function stageStart() {
  s.mode = 'title';
  setClock(1, 0.1);
  s.ship.x = world.port.x + 120;
  s.ship.y = world.port.y + 40;
}

function stageCover() {
  // Mid-mission, the money shot: the ship scans ringed Seroja while the
  // log, the cargo and the sector map all show a survey under way.
  s.mode = 'play';
  setClock(9, 0.42);
  const seroja = byId('seroja');
  const taluna = byId('taluna');
  const mirasa = byId('mirasa');
  const bayu = byId('bayu');
  taluna.surveyed = true;
  taluna.harvested = true;
  mirasa.surveyed = true;
  bayu.surveyed = true;
  s.surveyed = 3;
  s.discoveries = 5;
  s.relics = 1;
  s.cargo = { he3: 42, ferrum: 18, xeno: 6, relic: 1 };
  s.credits = 96;
  s.ship.x = seroja.x - seroja.r - 150;
  s.ship.y = seroja.y - 60;
  s.ship.angle = 0.35;
  s.ship.vx = 60;
  s.ship.vy = 18;
  s.ship.fuel = 64;
  s.ship.hull = 88;
  s.ship.thrusting = false;
  s.ship.trail = [
    { x: s.ship.x - 90, y: s.ship.y - 26, a: 0.3 },
    { x: s.ship.x - 60, y: s.ship.y - 18, a: 0.42 },
    { x: s.ship.x - 30, y: s.ship.y - 9, a: 0.5 },
  ];
  s.scan = { target: { kind: 'planet', body: seroja }, progress: 0.62 };
  seroja.scanFlash = 0.8;
  logAs(7, 'Scanned TALUNA: He-3 vents glow on the equator.', 'discover');
  logAs(8, 'Harvested TALUNA: +26 Helium-3.', 'gain');
  logAs(8, 'Scanned MIRASA: life blooms under the ice shelf.', 'discover');
  logAs(9, 'Relic shard recovered on BAYU (1/3).', 'discover');
  showBanner(s, 'SCANNING SEROJA…', 'The rings sing — frozen helium, pure and old', 4);
}

function stageDiscovery() {
  // The moment the Beacon wakes: gold light, three shards, the log
  // recording the find that changes the whole mission.
  s.mode = 'play';
  setClock(14, 0.7);
  for (const p of world.planets) p.surveyed = true;
  byId('taluna').harvested = true;
  byId('mirasa').harvested = true;
  byId('seroja').harvested = true;
  s.surveyed = 6;
  s.discoveries = 11;
  s.relics = 3;
  s.beaconRevealed = true;
  s.beaconFound = true;
  world.beacon.hidden = false;
  s.cargo = { he3: 88, ferrum: 46, xeno: 22, relic: 3 };
  s.credits = 214;
  s.ship.x = world.beacon.x - 190;
  s.ship.y = world.beacon.y + 220;
  s.ship.angle = -0.5;
  s.ship.vx = 40;
  s.ship.vy = -12;
  s.ship.fuel = 57;
  s.ship.hull = 81;
  s.ship.thrusting = false;
  s.ship.trail = [
    { x: s.ship.x - 80, y: s.ship.y + 44, a: 0.3 },
    { x: s.ship.x - 48, y: s.ship.y + 26, a: 0.45 },
    { x: s.ship.x - 20, y: s.ship.y + 10, a: 0.5 },
  ];
  s.particles = [
    { x: world.beacon.x - 30, y: world.beacon.y - 20, vx: 0, vy: 0, life: 1.2, max: 1.6, r: 3, color: '#f2c14e' },
    { x: world.beacon.x + 40, y: world.beacon.y + 10, vx: 0, vy: 0, life: 1.0, max: 1.6, r: 2.5, color: '#f2c14e' },
    { x: world.beacon.x + 10, y: world.beacon.y - 44, vx: 0, vy: 0, life: 1.4, max: 1.6, r: 2, color: '#5fd4e6' },
    { x: world.beacon.x - 52, y: world.beacon.y + 34, vx: 0, vy: 0, life: 0.9, max: 1.6, r: 2.5, color: '#f2c14e' },
  ];
  logAs(12, 'Relic shard recovered on LANGIT (3/3).', 'discover');
  logAs(13, 'Three shards align — the Ancient Beacon wakes.', 'discover');
  logAs(14, 'The Ancient Beacon opens its eye. It waited.', 'discover');
  showBanner(s, 'ANCIENT BEACON LOCATED', 'Its signal names a way home — return to port', 5);
}

function stageFarReach() {
  // Late game at the far world: fuel in the amber, a long route home
  // drawn on the map, and the price of that route printed on it.
  s.mode = 'play';
  setClock(17, 0.25);
  for (const p of world.planets) p.surveyed = true;
  byId('taluna').harvested = true;
  byId('mirasa').harvested = true;
  byId('seroja').harvested = true;
  byId('bayu').harvested = true;
  s.surveyed = 6;
  s.discoveries = 12;
  s.relics = 3;
  s.beaconRevealed = true;
  s.beaconFound = true;
  world.beacon.hidden = false;
  s.cargo = { he3: 96, ferrum: 66, xeno: 26, relic: 3 };
  s.credits = 188;
  const cak = byId('cakrawala');
  s.ship.x = cak.x - cak.r - 170;
  s.ship.y = cak.y - 40;
  s.ship.angle = Math.PI;
  s.ship.vx = -30;
  s.ship.vy = 8;
  s.ship.fuel = 18;
  s.ship.hull = 74;
  s.ship.thrusting = false;
  s.ship.trail = [
    { x: s.ship.x + 90, y: s.ship.y - 12, a: 0.3 },
    { x: s.ship.x + 55, y: s.ship.y - 7, a: 0.42 },
    { x: s.ship.x + 24, y: s.ship.y - 3, a: 0.5 },
  ];
  s.waypoint = { x: world.port.x, y: world.port.y, label: 'PELABUHAN CAKRAWALA' };
  s.autopilot = true;
  logAs(15, 'Harvested CAKRAWALA: +36 Ferrum ore.', 'gain');
  logAs(16, 'Surveyed CAKRAWALA: ferrum rivers, dark side.', 'discover');
  logAs(17, 'Course set: PELABUHAN CAKRAWALA.', 'info');
  logAs(17, 'Fuel exhausted soon — the long way home begins.', 'warn');
}

if (shot === 'start') stageStart();
else if (shot === 'discovery') stageDiscovery();
else if (shot === 'farreach') stageFarReach();
else stageCover();

render(ctx, world);
window.__shotReady = true;
