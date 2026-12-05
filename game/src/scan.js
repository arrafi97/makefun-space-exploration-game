// SAMUDRA — survey work: scanning, harvesting, docking and the mission
// chain. Scanning a body reveals what it holds and writes the log;
// harvesting takes its resources; docking at the home port refuels, sells
// cargo and repairs the hull. Three relic shards reveal the Ancient
// Beacon; finding it and coming home completes the mission.
import { SCAN, HARVEST, DOCK_RANGE, TIME, ECONOMY, SHIP } from './config.js';
import { addLog, showBanner } from './world.js';

function distToBody(ship, body) {
  return Math.hypot(ship.x - body.x, ship.y - body.y) - body.r;
}

export function nearestBody(world) {
  const s = world.state;
  const ship = s.ship;
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    const d = distToBody(ship, p);
    if (d < bestD) { bestD = d; best = { kind: 'planet', body: p, d }; }
  }
  const dPort = distToBody(ship, world.port);
  if (dPort < bestD) { bestD = dPort; best = { kind: 'port', body: world.port, d: dPort }; }
  const dDer = distToBody(ship, world.derelict);
  if (dDer < bestD) { bestD = dDer; best = { kind: 'derelict', body: world.derelict, d: dDer }; }
  if (!world.beacon.hidden) {
    const dBea = distToBody(ship, world.beacon);
    if (dBea < bestD) { bestD = dBea; best = { kind: 'beacon', body: world.beacon, d: dBea }; }
  }
  return best;
}

// Start a scan of the nearest body in range. Returns a message for the HUD.
export function tryScan(world) {
  const s = world.state;
  if (s.scan || s.harvest) return null;
  const near = nearestBody(world);
  if (!near || near.d > SCAN.range) return 'NO BODY IN SCAN RANGE';
  if (near.kind === 'port') return 'THE PORT NEEDS NO SCAN';
  if (near.kind === 'planet' && near.body.surveyed) return `${near.body.name} ALREADY SURVEYED`;
  if (near.kind === 'derelict' && near.body.salvaged) return 'WRECK ALREADY SALVAGED';
  if (near.kind === 'beacon') return 'THE BEACON SCANS YOU BACK';
  s.scan = { target: near, progress: 0 };
  s.ship.fuel = Math.max(0, s.ship.fuel - SHIP.scanBurn);
  return `SCANNING ${near.body.name}…`;
}

function finishScan(world) {
  const s = world.state;
  const { kind, body } = s.scan.target;
  s.scan = null;
  advanceTime(s, TIME.scanSol);
  if (kind === 'planet') {
    body.surveyed = true;
    s.surveyed += 1;
    s.discoveries += 1;
    addLog(s, `Scanned ${body.name}: ${body.hook}`, 'discover');
    if (body.relic) {
      body.relicTaken = true;
      s.relics += 1;
      s.cargo.relic += 1;
      addLog(s, `Relic shard recovered on ${body.name} (${s.relics}/3).`, 'discover');
      showBanner(s, 'RELIC SHARD RECOVERED', `${body.name} — ${s.relics} of 3 shards`, 4);
      if (s.relics >= 3 && !s.beaconRevealed) {
        s.beaconRevealed = true;
        world.beacon.hidden = false;
        addLog(s, 'Three shards align — the Ancient Beacon wakes at the far edge.', 'discover');
        showBanner(s, 'THE ANCIENT BEACON WAKES', 'A signal burns at the far edge of the Reach', 5);
      }
    } else {
      showBanner(s, `${body.name} SURVEYED`, body.hook, 3);
    }
  } else if (kind === 'derelict') {
    body.salvaged = true;
    s.derelictSalvaged = true;
    s.discoveries += 1;
    s.credits += 60;
    addLog(s, `Salvaged Bangkai Kencana: +60 credits. ${body.hook}`, 'discover');
    showBanner(s, 'WRECK SALVAGED', '+60 credits — her log names the Beacon', 4);
  }
}

// Start a harvest of the nearest surveyed body in range.
export function tryHarvest(world) {
  const s = world.state;
  if (s.scan || s.harvest) return null;
  const near = nearestBody(world);
  if (!near || near.d > HARVEST.range) return 'NO BODY IN HARVEST RANGE';
  if (near.kind !== 'planet') return 'NOTHING TO HARVEST HERE';
  if (!near.body.surveyed) return 'SURVEY IT FIRST — PRESS E';
  if (near.body.harvested) return `${near.body.name} ALREADY TAPPED`;
  s.harvest = { target: near, progress: 0 };
  s.ship.fuel = Math.max(0, s.ship.fuel - SHIP.harvestBurn);
  return `HARVESTING ${near.body.name}…`;
}

function finishHarvest(world) {
  const s = world.state;
  const { body } = s.harvest.target;
  s.harvest = null;
  advanceTime(s, TIME.harvestSol);
  body.harvested = true;
  const amount = body.yield;
  s.cargo[body.resource] += amount;
  s.discoveries += 1;
  const label = body.resource === 'he3' ? 'Helium-3' : body.resource === 'ferrum' ? 'Ferrum ore' : 'Xeno samples';
  addLog(s, `Harvested ${body.name}: +${amount} ${label}.`, 'gain');
  showBanner(s, `+${amount} ${label.toUpperCase()}`, `${body.name} tapped`, 3);
  burst(world, body.x, body.y, '#f2c14e', 26);
}

// Dock at the home port: refuel, sell cargo, repair — all for credits.
export function tryDock(world) {
  const s = world.state;
  const near = nearestBody(world);
  if (!near || near.kind !== 'port' || near.d > DOCK_RANGE) return 'DOCK AT PELABUHAN CAKRAWALA';
  const ship = s.ship;
  const lines = [];
  const fuelNeed = Math.ceil(SHIP.fuelMax - ship.fuel);
  const fuelCost = Math.ceil(fuelNeed / 2) * ECONOMY.fuelPrice;
  if (fuelNeed > 0 && s.credits >= fuelCost) {
    s.credits -= fuelCost;
    ship.fuel = SHIP.fuelMax;
    lines.push(`Refuelled ${fuelNeed} (−${fuelCost} cr)`);
  } else if (fuelNeed > 0) {
    lines.push('Not enough credits to refuel');
  }
  const sale = s.cargo.he3 * ECONOMY.he3 + s.cargo.ferrum * ECONOMY.ferrum + s.cargo.xeno * ECONOMY.xeno;
  if (sale > 0) {
    s.credits += sale;
    lines.push(`Sold cargo +${sale} cr`);
    s.cargo.he3 = 0;
    s.cargo.ferrum = 0;
    s.cargo.xeno = 0;
  }
  const hullNeed = Math.ceil(SHIP.hullMax - ship.hull);
  const repairCost = Math.ceil(hullNeed / 10) * ECONOMY.repairPrice;
  if (hullNeed > 0 && s.credits >= repairCost) {
    s.credits -= repairCost;
    ship.hull = SHIP.hullMax;
    lines.push(`Hull repaired (−${repairCost} cr)`);
  }
  if (lines.length === 0) lines.push('Tanks full, hull sound, hold empty.');
  for (const line of lines) addLog(s, `Docked: ${line}.`, 'info');
  if (s.beaconFound && s.mode === 'play') {
    s.mode = 'complete';
    showBanner(s, 'MISSION COMPLETE', 'The Reach is charted. Samudra comes home.', 6);
  }
  return lines.join(' · ');
}

// Step an in-progress scan or harvest. Returns 'scanDone' / 'harvestDone'
// when one finishes, so the main loop can play its sound.
export function stepSurvey(world, dt) {
  const s = world.state;
  if (s.scan) {
    s.scan.progress += dt / SCAN.seconds;
    const { body } = s.scan.target;
    body.scanFlash = 1;
    if (s.scan.progress >= 1) {
      finishScan(world);
      return 'scanDone';
    }
  }
  if (s.harvest) {
    s.harvest.progress += dt / HARVEST.seconds;
    if (s.harvest.progress >= 1) {
      finishHarvest(world);
      return 'harvestDone';
    }
  }
  return null;
}

// The mission clock: flight time plus the cost of survey work.
export function advanceTime(state, sols) {
  state.solClock += sols;
  while (state.solClock >= 1) {
    state.solClock -= 1;
    state.sol += 1;
  }
}

// A burst of drifting particles at a world point (discoveries landing).
export function burst(world, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 160;
    world.state.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.9 + Math.random() * 0.7,
      max: 1.6,
      r: 1.5 + Math.random() * 2.5,
      color,
    });
  }
}

// A short floating label over the world ("+26 HELIUM-3").
export function floater(world, x, y, text, color) {
  world.state.floaters.push({ x, y, text, color: color || '#f2c14e', life: 2.2 });
}
