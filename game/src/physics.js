// SAMUDRA — flight physics. The ship has real inertia: thrust adds
// velocity along its nose, drag bleeds it slowly, and the ship keeps
// drifting after the engine cuts — so every burn is a decision about
// fuel. Autopilot steers toward a clicked waypoint and cuts the engine
// when it arrives. Collisions with asteroids cost hull; the star and the
// planets are solid too.
import { SHIP, WORLD_W, WORLD_H, STAR } from './config.js';
import { addLog } from './world.js';

function clampSpeed(ship) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  return speed;
}

function angleTo(from, to) {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

function angleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// One physics step. `steer` is -1..1, `thrust` and `brake` are booleans.
// Returns events for the main loop to sound and log.
export function stepShip(world, dt, steer, thrust, brake) {
  const s = world.state;
  const ship = s.ship;
  const events = [];

  ship.angle += steer * 4.4 * dt;

  if (thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP.accel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.accel * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.thrustBurn * dt);
    ship.thrusting = true;
  } else {
    ship.thrusting = false;
  }

  if (brake) {
    ship.vx *= Math.max(0, 1 - 2.2 * dt);
    ship.vy *= Math.max(0, 1 - 2.2 * dt);
  }

  // Drag: gentle, so the ship drifts on after a burn.
  const dragK = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= dragK;
  ship.vy *= dragK;
  clampSpeed(ship);

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The sector has an edge: the Reach ends, and the ship bounces off it.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_W - 40) { ship.x = WORLD_W - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_H - 40) { ship.y = WORLD_H - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Engine trail: a fading ribbon that makes drift visible.
  ship.trail.push({ x: ship.x, y: ship.y, a: ship.thrusting ? 0.55 : 0.22 });
  if (ship.trail.length > 42) ship.trail.shift();
  for (const p of ship.trail) p.a -= dt * 0.55;
  while (ship.trail.length && ship.trail[0].a <= 0) ship.trail.shift();

  // The star burns: keep clear of it.
  const dStar = Math.hypot(ship.x - STAR.x, ship.y - STAR.y);
  if (dStar < STAR.r + SHIP.radius) {
    const push = Math.atan2(ship.y - STAR.y, ship.x - STAR.x);
    ship.x = STAR.x + Math.cos(push) * (STAR.r + SHIP.radius);
    ship.y = STAR.y + Math.sin(push) * (STAR.r + SHIP.radius);
    ship.vx = Math.cos(push) * 120;
    ship.vy = Math.sin(push) * 120;
    events.push({ type: 'burn' });
  }

  // Planets are solid: a soft bounce, no damage, but the bump is felt.
  for (const p of world.planets) {
    const d = Math.hypot(ship.x - p.x, ship.y - p.y);
    if (d < p.r + SHIP.radius) {
      const push = Math.atan2(ship.y - p.y, ship.x - p.x);
      ship.x = p.x + Math.cos(push) * (p.r + SHIP.radius);
      ship.y = p.y + Math.sin(push) * (p.r + SHIP.radius);
      const along = ship.vx * Math.cos(push) + ship.vy * Math.sin(push);
      if (along < 0) {
        ship.vx -= 1.6 * along * Math.cos(push);
        ship.vy -= 1.6 * along * Math.sin(push);
      }
    }
  }

  // Asteroids hurt: a hit costs hull and knocks the ship away.
  for (const a of world.asteroids) {
    const d = Math.hypot(ship.x - a.x, ship.y - a.y);
    if (d < a.r + SHIP.radius) {
      const push = Math.atan2(ship.y - a.y, ship.x - a.x);
      ship.x = a.x + Math.cos(push) * (a.r + SHIP.radius);
      ship.y = a.y + Math.sin(push) * (a.r + SHIP.radius);
      ship.vx = Math.cos(push) * 180;
      ship.vy = Math.sin(push) * 180;
      if (!s.asteroidCooldown || s.time > s.asteroidCooldown) {
        ship.hull = Math.max(0, ship.hull - 8);
        s.asteroidCooldown = s.time + 1.2;
        s.shake = 0.5;
        events.push({ type: 'asteroid' });
        addLog(s, 'Hull struck an asteroid — minus 8 integrity.', 'warn');
      }
    }
  }

  if (ship.fuel <= 0 && !s.dryLogged) {
    s.dryLogged = true;
    events.push({ type: 'dry' });
  }
  if (ship.fuel > 1) s.dryLogged = false;

  return events;
}

// Autopilot: turn toward the waypoint and burn while the nose is close
// to the line, then coast. Returns { steer, thrust } for stepShip.
export function autopilotControl(state) {
  const ship = state.ship;
  const wp = state.waypoint;
  if (!wp) return { steer: 0, thrust: false };
  const dx = wp.x - ship.x;
  const dy = wp.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (dist < 46 || (dist < 130 && speed < 40)) {
    state.waypoint = null;
    state.autopilot = false;
    return { steer: 0, thrust: false };
  }
  const want = Math.atan2(dy, dx);
  const diff = angleDiff(ship.angle, want);
  const steer = Math.max(-1, Math.min(1, diff * 2.2));
  // Burn only while roughly on course, and ease off close in.
  const thrust = Math.abs(diff) < 0.55 && (dist > 240 || speed < 130);
  return { steer, thrust };
}

// The solar flare timer: a warning, then the flare itself.
export function stepFlare(world, dt) {
  const s = world.state;
  if (s.mode !== 'play') return null;
  if (s.flare) {
    if (s.time > s.flare.until) {
      s.flare = null;
      return { type: 'flareEnd' };
    }
    return null;
  }
  s.nextFlare -= dt;
  if (s.nextFlare <= 0) {
    s.flare = { until: s.time + 8, warned: true };
    s.nextFlare = 110;
    return { type: 'flareStart' };
  }
  return null;
}

// While a flare rages, an undocked ship takes hull damage over time.
export function flareDamage(world, dt) {
  const s = world.state;
  if (!s.flare) return 0;
  const nearPort = Math.hypot(s.ship.x - world.port.x, s.ship.y - world.port.y) < 260;
  if (nearPort) return 0;
  const dmg = 1.6 * dt;
  s.ship.hull = Math.max(0, s.ship.hull - dmg);
  return dmg;
}

export { angleTo, angleDiff };
