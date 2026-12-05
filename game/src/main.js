// SAMUDRA — Survey the Star Ocean. Game loop, state machine and wiring.
// Title → play → (complete | adrift | wrecked) → restart. The loop runs
// on a fixed step so flight feels the same on every machine, and the
// clock, the survey work and the solar flares all advance from it.
import { STAGE_W, STAGE_H, WORLD_W, WORLD_H, KEYS, TIME, ECONOMY, DOCK_RANGE } from './config.js';
import { createWorld, addLog, showBanner } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { render } from './render.js';
import { stepShip, autopilotControl, stepFlare, flareDamage } from './physics.js';
import { tryScan, tryHarvest, tryDock, stepSurvey, advanceTime, nearestBody, burst, floater } from './scan.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = STAGE_W;
canvas.height = STAGE_H;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261205);

let world = createWorld(seed);
let s = world.state;
const input = createInput(canvas);
const audio = createAudio();

function reset() {
  world = createWorld(seed);
  s = world.state;
}

function cameraOf(state) {
  let x = state.ship.x - STAGE_W / 2;
  let y = state.ship.y - STAGE_H / 2;
  x = Math.max(0, Math.min(WORLD_W - STAGE_W, x));
  y = Math.max(0, Math.min(WORLD_H - STAGE_H, y));
  return { x, y };
}

function screenToWorld(mx, my) {
  const cam = cameraOf(s);
  return { x: mx + cam.x, y: my + cam.y };
}

// A click sets the course: a body nearby gets its name on the route,
// empty space gets a plain waypoint. The route line shows its fuel and
// time price, so the player chooses with open eyes.
function handleClick() {
  const m = input.mouse;
  if (!m.inside) return;
  const w = screenToWorld(m.x, m.y);
  let target = null;
  let label = 'WAYPOINT';
  let bestD = 70;
  const bodies = [...world.planets, world.port, world.derelict];
  if (!world.beacon.hidden) bodies.push(world.beacon);
  for (const b of bodies) {
    const d = Math.hypot(w.x - b.x, w.y - b.y);
    if (d < bestD) { bestD = d; target = b; label = b.name; }
  }
  const point = target ? { x: target.x, y: target.y } : w;
  s.waypoint = { x: point.x, y: point.y, label };
  s.autopilot = true;
  audio.click();
  addLog(s, `Course set: ${label}.`, 'info');
}

function handleSurveyEvents(events) {
  for (const e of events) {
    if (e.type === 'asteroid') audio.alarm();
    else if (e.type === 'burn') {
      audio.alarm();
      addLog(s, 'Too close to Mentari — the hull scorches.', 'warn');
    } else if (e.type === 'dry') {
      audio.alarm();
      addLog(s, 'Fuel exhausted. The ship drifts on momentum alone.', 'warn');
    }
  }
}

function update(dt) {
  s.time += dt;
  advanceTime(s, dt / TIME.solSeconds);

  // Flare: a warning, then damage while it rages (unless near the port).
  const flareEvent = stepFlare(world, dt);
  if (flareEvent && flareEvent.type === 'flareStart') {
    audio.alarm();
    addLog(s, 'Solar flare incoming — shelter near the port!', 'warn');
    showBanner(s, 'SOLAR FLARE', 'Shelter near Pelabuhan Cakrawala', 4);
  }
  if (s.flare) flareDamage(world, dt);

  // Flight: the player's hands, or the autopilot's.
  let steer = 0;
  let thrust = false;
  if (s.autopilot && s.waypoint) {
    const ap = autopilotControl(s);
    steer = ap.steer;
    thrust = ap.thrust;
  } else {
    steer = input.steerAxis(KEYS.left, KEYS.right);
    thrust = input.anyDown(KEYS.thrust);
  }
  const brake = input.anyDown(KEYS.brake);
  const events = stepShip(world, dt, steer, thrust, brake);
  handleSurveyEvents(events);
  audio.thrust(thrust && s.ship.fuel > 0);

  // Survey work in progress.
  const done = stepSurvey(world, dt);
  if (done === 'scanDone') {
    audio.scanDone();
    burst(world, s.ship.x, s.ship.y, '#5fd4e6', 18);
  } else if (done === 'harvestDone') {
    audio.harvest();
    const near = nearestBody(world);
    if (near && near.kind === 'planet') floater(world, near.body.x, near.body.y - near.body.r - 30, `+${near.body.yield}`, '#f2c14e');
  }

  // The Beacon answers when the ship comes close.
  if (s.beaconRevealed && !s.beaconFound) {
    const d = Math.hypot(s.ship.x - world.beacon.x, s.ship.y - world.beacon.y);
    if (d < 220) {
      s.beaconFound = true;
      s.discoveries += 1;
      addLog(s, 'The Ancient Beacon opens its eye. It has waited a long time.', 'discover');
      showBanner(s, 'ANCIENT BEACON LOCATED', 'Its signal names a way home — return to port', 5);
      audio.discovery();
      burst(world, world.beacon.x, world.beacon.y, '#f2c14e', 60);
    }
  }

  // Scan flash, shake, particles and floaters decay.
  for (const p of world.planets) p.scanFlash = Math.max(0, p.scanFlash - dt * 1.4);
  s.shake = Math.max(0, s.shake - dt * 1.6);
  for (const pt of s.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
  }
  s.particles = s.particles.filter((pt) => pt.life > 0);
  for (const f of s.floaters) {
    f.y -= 22 * dt;
    f.life -= dt;
  }
  s.floaters = s.floaters.filter((f) => f.life > 0);
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
  }

  // Out of fuel and barely moving, far from port: adrift.
  const speed = Math.hypot(s.ship.vx, s.ship.vy);
  const dPort = Math.hypot(s.ship.x - world.port.x, s.ship.y - world.port.y);
  if (s.ship.fuel <= 0 && speed < 20 && dPort > DOCK_RANGE + 80) {
    s.dryTimer = (s.dryTimer || 0) + dt;
    if (s.dryTimer > 4) {
      s.mode = 'adrift';
      audio.thrust(false);
    }
  } else {
    s.dryTimer = 0;
  }

  // Hull gone: the mission ends in pieces.
  if (s.ship.hull <= 0 && s.mode === 'play') {
    s.mode = 'wrecked';
    audio.thrust(false);
    audio.alarm();
    burst(world, s.ship.x, s.ship.y, '#ff6b5e', 70);
    s.best = Math.max(s.best, s.discoveries);
  }
}

function handleKeys() {
  if (input.wasAnyPressed(KEYS.mute)) {
    audio.setMuted(!audio.isMuted());
    s.muted = audio.isMuted();
  }
  if (input.wasAnyPressed(KEYS.restart) && s.mode !== 'title') {
    reset();
    s.mode = 'play';
    addLog(s, 'New mission launched from Pelabuhan Cakrawala.', 'info');
    return;
  }

  if (s.mode === 'title') {
    if (input.wasAnyPressed(KEYS.start) || input.wasClicked()) {
      audio.unlock();
      s.mode = 'play';
      addLog(s, 'Samudra departs Pelabuhan Cakrawala. The Reach is open.', 'info');
      showBanner(s, 'THE REACH IS OPEN', 'Survey six worlds — find the Beacon', 4);
    }
    return;
  }

  if (s.mode === 'paused') {
    if (input.wasAnyPressed(KEYS.pause)) s.mode = 'play';
    return;
  }

  if (s.mode === 'complete' || s.mode === 'wrecked') {
    if (input.wasAnyPressed(KEYS.start) || input.wasClicked()) reset();
    return;
  }

  if (s.mode === 'adrift') {
    if (input.wasAnyPressed(KEYS.start) || input.wasClicked()) {
      const fee = Math.min(ECONOMY.rescueFee, s.credits);
      s.credits -= fee;
      s.ship.fuel = ECONOMY.rescueFuel;
      s.mode = 'play';
      s.dryTimer = 0;
      addLog(s, `Rescue tug refuelled the ship (−${fee} cr, +40 fuel).`, 'info');
      audio.dock();
    }
    return;
  }

  // Playing.
  if (input.wasAnyPressed(KEYS.pause)) {
    s.mode = 'paused';
    audio.thrust(false);
    return;
  }
  if (input.wasClicked()) handleClick();
  if (input.wasAnyPressed(KEYS.scan)) {
    const msg = tryScan(world);
    if (msg) addLog(s, msg, 'info');
    if (s.scan) audio.scanStart();
  }
  if (input.wasAnyPressed(KEYS.harvest)) {
    const msg = tryHarvest(world);
    if (msg) addLog(s, msg, 'info');
  }
  if (input.wasAnyPressed(KEYS.dock)) {
    const msg = tryDock(world);
    if (msg) addLog(s, msg, 'info');
    if (msg && msg.includes('Refuelled')) audio.dock();
  }
  if (input.wasAnyPressed(KEYS.cancel)) {
    s.waypoint = null;
    s.autopilot = false;
  }
}

// Fixed-step loop: the same dt every tick, so flight feels identical.
let last = performance.now();
let acc = 0;
const STEP = 1 / 60;
function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  handleKeys();
  if (s.mode === 'play') {
    acc += elapsed;
    let guard = 0;
    while (acc >= STEP && guard < 5) {
      update(STEP);
      acc -= STEP;
      guard++;
    }
  } else if (s.mode === 'title') {
    s.time += elapsed;
  }
  render(ctx, world);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Shot mode (?shot=...) is driven by shots.js; normal play starts here.
if (!params.has('shot')) {
  // A handle for the play-test: it drives the real game through its own
  // input and survey functions, and reads the real state back.
  window.__game = {
    get state() { return s; },
    get world() { return world; },
    reset,
    scan: () => tryScan(world),
    harvest: () => tryHarvest(world),
    dock: () => tryDock(world),
    teleport(x, y) {
      s.ship.x = x;
      s.ship.y = y;
      s.ship.vx = 0;
      s.ship.vy = 0;
    },
    launch() {
      if (s.mode === 'title') {
        audio.unlock();
        s.mode = 'play';
        addLog(s, 'Samudra departs Pelabuhan Cakrawala. The Reach is open.', 'info');
      }
    },
  };
  requestAnimationFrame(frame);
}
