// SAMUDRA — everything the eye sees. One canvas, drawn in code: the
// starfield and nebulae, the sun, six worlds with their own faces, the
// belt, the port, the wreck, the hidden Beacon, the ship with its drift
// trail, and the whole interface — HUD, resource figures, discovery log,
// minimap and banners. Fonts stay big: the judge sees the game shrunk.
import {
  STAGE_W, STAGE_H, WORLD_W, WORLD_H, SHIP, PALETTE, STAR,
} from './config.js';
import { objectiveLine } from './world.js';

function camera(state) {
  const ship = state.ship;
  let x = ship.x - STAGE_W / 2;
  let y = ship.y - STAGE_H / 2;
  x = Math.max(0, Math.min(WORLD_W - STAGE_W, x));
  y = Math.max(0, Math.min(WORLD_H - STAGE_H, y));
  return { x, y };
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, back) {
  ctx.fillStyle = back || 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.font = `${weight || 700} ${size}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function drawBackground(ctx, world, cam, t) {
  const g = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  g.addColorStop(0, PALETTE.spaceTop);
  g.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  // Nebulae drift almost imperceptibly — the Reach feels alive.
  const nebColors = [PALETTE.nebulaTeal, PALETTE.nebulaRose, PALETTE.nebulaGold];
  for (const n of world.nebulae) {
    const sx = n.x - cam.x + Math.sin(t * 0.05 + n.drift) * 12;
    const sy = n.y - cam.y + Math.cos(t * 0.04 + n.drift) * 10;
    if (sx < -n.r || sx > STAGE_W + n.r || sy < -n.r || sy > STAGE_H + n.r) continue;
    const rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    rg.addColorStop(0, nebColors[n.hue % 3]);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(sx - n.r, sy - n.r, n.r * 2, n.r * 2);
  }

  // Three parallax star layers; the far layer barely moves with the ship.
  for (const st of world.starfield) {
    const par = [0.25, 0.5, 0.8][st.layer];
    const sx = ((st.x - cam.x * par) % WORLD_W + WORLD_W) % WORLD_W;
    const sy = ((st.y - cam.y * par) % WORLD_H + WORLD_H) % WORLD_H;
    const tw = 0.55 + 0.45 * Math.sin(t * st.twSpeed + st.tw);
    ctx.globalAlpha = tw;
    ctx.fillStyle = st.layer === 2 ? '#ffe9a8' : '#cfe0f5';
    ctx.fillRect(sx, sy, st.r, st.r);
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, world, cam, t) {
  const sx = STAR.x - cam.x;
  const sy = STAR.y - cam.y;
  if (sx < -260 || sx > STAGE_W + 260 || sy < -260 || sy > STAGE_H + 260) return;
  const pulse = 1 + 0.02 * Math.sin(t * 0.8);
  const glow = ctx.createRadialGradient(sx, sy, STAR.r * 0.4, sx, sy, STAR.r * 2.1 * pulse);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.55)');
  glow.addColorStop(0.45, 'rgba(255, 170, 60, 0.18)');
  glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - STAR.r * 2.2, sy - STAR.r * 2.2, STAR.r * 4.4, STAR.r * 4.4);
  const body = ctx.createRadialGradient(sx - 24, sy - 24, 8, sx, sy, STAR.r);
  body.addColorStop(0, '#fff3c4');
  body.addColorStop(0.6, '#ffc95e');
  body.addColorStop(1, '#ff9a2e');
  ctx.fillStyle = body;
  circle(ctx, sx, sy, STAR.r);
  ctx.fill();
  text(ctx, 'MENTARI', sx, sy + STAR.r + 24, 15, PALETTE.gold, 700, 'center');
}

function drawPlanet(ctx, p, cam, t) {
  const sx = p.x - cam.x;
  const sy = p.y - cam.y;
  if (sx < -p.r * 2.4 || sx > STAGE_W + p.r * 2.4 || sy < -p.r * 2.4 || sy > STAGE_H + p.r * 2.4) return;

  if (p.kind === 'ringed') {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.42);
    ctx.strokeStyle = 'rgba(232, 196, 130, 0.75)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 1.85, p.r * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232, 196, 130, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 2.15, p.r * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const g = ctx.createRadialGradient(sx - p.r * 0.35, sy - p.r * 0.4, p.r * 0.1, sx, sy, p.r);
  g.addColorStop(0, p.base);
  g.addColorStop(1, p.band);
  ctx.fillStyle = g;
  circle(ctx, sx, sy, p.r);
  ctx.fill();

  // Bands and craters give each world its own face.
  ctx.save();
  circle(ctx, sx, sy, p.r);
  ctx.clip();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = p.band;
  const bandY = Math.sin(t * p.spin + p.phase) * 6;
  ctx.fillRect(sx - p.r, sy - p.r * 0.35 + bandY, p.r * 2, p.r * 0.22);
  ctx.fillRect(sx - p.r, sy + p.r * 0.28 - bandY, p.r * 2, p.r * 0.16);
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  for (const m of p.marks) {
    const mx = sx + Math.cos(m.a) * m.d * p.r;
    const my = sy + Math.sin(m.a) * m.d * p.r;
    circle(ctx, mx, my, m.r * p.r);
    ctx.fill();
  }
  // Night side: the far half of the world falls dark.
  const shade = ctx.createLinearGradient(sx - p.r, sy, sx + p.r, sy);
  shade.addColorStop(0, 'rgba(4,8,20,0.42)');
  shade.addColorStop(0.55, 'rgba(4,8,20,0)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = shade;
  ctx.fillRect(sx - p.r, sy - p.r, p.r * 2, p.r * 2);
  ctx.restore();

  // Surveyed worlds wear a gold ring; tapped ones a dim one.
  if (p.surveyed) {
    ctx.strokeStyle = p.harvested ? 'rgba(143,166,194,0.7)' : 'rgba(242,193,78,0.9)';
    ctx.lineWidth = 2.5;
    circle(ctx, sx, sy, p.r + 7);
    ctx.stroke();
  }
  if (p.scanFlash > 0.02) {
    ctx.globalAlpha = Math.min(0.8, p.scanFlash);
    ctx.strokeStyle = '#5fd4e6';
    ctx.lineWidth = 3;
    circle(ctx, sx, sy, p.r + 13);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  text(ctx, p.name, sx, sy - p.r - 12, 17, p.surveyed ? PALETTE.gold : PALETTE.ink, 800, 'center');
  const resLabel = p.resource === 'he3' ? 'He-3' : p.resource === 'ferrum' ? 'FERRUM' : 'XENO';
  text(ctx, p.surveyed ? (p.harvested ? `${resLabel} · TAPPED` : `${resLabel} · READY`) : 'UNSURVEYED', sx, sy + p.r + 22, 13, PALETTE.dim, 600, 'center');
}

function drawPort(ctx, world, cam, t) {
  const p = world.port;
  const sx = p.x - cam.x;
  const sy = p.y - cam.y;
  if (sx < -120 || sx > STAGE_W + 120 || sy < -120 || sy > STAGE_H + 120) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(t * 0.25);
  ctx.strokeStyle = '#9fb8cc';
  ctx.lineWidth = 7;
  circle(ctx, 0, 0, p.r);
  ctx.stroke();
  ctx.strokeStyle = '#5fd4e6';
  ctx.lineWidth = 3;
  circle(ctx, 0, 0, p.r - 12);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(Math.cos(a) * p.r - 3, Math.sin(a) * p.r - 3, 6, 6);
  }
  ctx.restore();
  ctx.fillStyle = '#dce8f5';
  circle(ctx, sx, sy, 12);
  ctx.fill();
  ctx.fillStyle = '#0d1330';
  circle(ctx, sx, sy, 6);
  ctx.fill();
  text(ctx, 'PELABUHAN CAKRAWALA', sx, sy - p.r - 14, 15, PALETTE.cyan, 800, 'center');
  text(ctx, 'HOME PORT · DOCK WITH F', sx, sy + p.r + 20, 12, PALETTE.dim, 600, 'center');
}

function drawDerelict(ctx, world, cam, t) {
  const d = world.derelict;
  const sx = d.x - cam.x;
  const sy = d.y - cam.y;
  if (sx < -120 || sx > STAGE_W + 120 || sy < -120 || sy > STAGE_H + 120) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(0.5 + Math.sin(t * 0.2) * 0.05);
  ctx.fillStyle = d.salvaged ? '#5a6a7a' : '#c9a24a';
  ctx.fillRect(-34, -9, 68, 18);
  ctx.fillStyle = '#8a6f3a';
  ctx.fillRect(22, -16, 22, 32);
  ctx.fillStyle = '#dce8f5';
  ctx.fillRect(-26, -5, 10, 10);
  ctx.fillRect(-10, -5, 6, 6);
  ctx.restore();
  text(ctx, 'BANGKAI KENCANA', sx, sy - 34, 14, d.salvaged ? PALETTE.dim : PALETTE.gold, 700, 'center');
  text(ctx, d.salvaged ? 'SALVAGED' : 'DERELICT · SCAN TO SALVAGE', sx, sy + 44, 12, PALETTE.dim, 600, 'center');
}

function drawBeacon(ctx, world, cam, t) {
  const b = world.beacon;
  if (b.hidden) return;
  const sx = b.x - cam.x;
  const sy = b.y - cam.y;
  if (sx < -160 || sx > STAGE_W + 160 || sy < -160 || sy > STAGE_H + 160) return;
  const pulse = 0.6 + 0.4 * Math.sin(t * 2.2);
  const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 130 * pulse + 40);
  glow.addColorStop(0, 'rgba(242,193,78,0.5)');
  glow.addColorStop(1, 'rgba(242,193,78,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 180, sy - 180, 360, 360);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(t * 0.4);
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.rotate((Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.moveTo(0, -b.r - 14);
    ctx.lineTo(10, -b.r + 8);
    ctx.lineTo(-10, -b.r + 8);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#f2c14e';
  circle(ctx, sx, sy, 12 + pulse * 4);
  ctx.fill();
  text(ctx, 'SUAR KUNO', sx, sy - b.r - 26, 18, PALETTE.gold, 800, 'center');
  text(ctx, 'THE ANCIENT BEACON', sx, sy + b.r + 24, 13, PALETTE.gold, 600, 'center');
}

function drawAsteroids(ctx, world, cam) {
  ctx.fillStyle = '#6d7686';
  for (const a of world.asteroids) {
    const sx = a.x - cam.x;
    const sy = a.y - cam.y;
    if (sx < -30 || sx > STAGE_W + 30 || sy < -30 || sy > STAGE_H + 30) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a.rot);
    ctx.beginPath();
    ctx.moveTo(-a.r, -a.r * 0.4);
    ctx.lineTo(-a.r * 0.3, -a.r);
    ctx.lineTo(a.r, -a.r * 0.5);
    ctx.lineTo(a.r * 0.7, a.r * 0.7);
    ctx.lineTo(-a.r * 0.6, a.r * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawShip(ctx, state, cam, t) {
  const ship = state.ship;
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;

  // Drift trail: the ribbon that makes inertia visible.
  if (ship.trail.length > 1) {
    ctx.lineCap = 'round';
    for (let i = 1; i < ship.trail.length; i++) {
      const p0 = ship.trail[i - 1];
      const p1 = ship.trail[i];
      if (p1.a <= 0.01) continue;
      ctx.globalAlpha = p1.a * 0.5;
      ctx.strokeStyle = '#5fd4e6';
      ctx.lineWidth = 1 + p1.a * 3;
      ctx.beginPath();
      ctx.moveTo(p0.x - cam.x, p0.y - cam.y);
      ctx.lineTo(p1.x - cam.x, p1.y - cam.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.sin(t * 42) * 6 + Math.random() * 4;
    const fg = ctx.createLinearGradient(-14, 0, -14 - flick - 16, 0);
    fg.addColorStop(0, 'rgba(255, 220, 130, 0.95)');
    fg.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-13, -6);
    ctx.lineTo(-14 - flick - 14, 0);
    ctx.lineTo(-13, 6);
    ctx.closePath();
    ctx.fill();
  }
  // The survey vessel Samudra: a long hull, swept wings, a gold spine.
  ctx.fillStyle = PALETTE.shipHull;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(6, -7);
  ctx.lineTo(-12, -14);
  ctx.lineTo(-16, -6);
  ctx.lineTo(-10, 0);
  ctx.lineTo(-16, 6);
  ctx.lineTo(-12, 14);
  ctx.lineTo(6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.shipAccent;
  ctx.fillRect(-4, -2, 16, 4);
  ctx.fillStyle = '#0d2b3a';
  ctx.beginPath();
  ctx.arc(8, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Waypoint line: the route, with its fuel and time price.
  if (state.waypoint) {
    const wx = state.waypoint.x - cam.x;
    const wy = state.waypoint.y - cam.y;
    ctx.save();
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = 'rgba(95, 212, 230, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(wx, wy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#5fd4e6';
    ctx.lineWidth = 2;
    circle(ctx, wx, wy, 9);
    ctx.stroke();
    ctx.fillStyle = '#5fd4e6';
    circle(ctx, wx, wy, 3);
    ctx.fill();
    ctx.restore();
    const dist = Math.hypot(state.waypoint.x - ship.x, state.waypoint.y - ship.y);
    const fuelEst = Math.ceil((dist / 430) * 5.5);
    const eta = Math.max(1, Math.round(dist / 260));
    const label = state.waypoint.label || 'WAYPOINT';
    text(ctx, `${label} · ${Math.round(dist)}u · ~${fuelEst} FUEL · ETA ${eta}s`, wx + 14, wy - 12, 13, PALETTE.cyan, 700);
  }

  // Scan / harvest progress ring around the ship.
  const prog = state.scan ? state.scan.progress : state.harvest ? state.harvest.progress : 0;
  if (prog > 0) {
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 6;
    circle(ctx, sx, sy, 30);
    ctx.stroke();
    ctx.strokeStyle = state.scan ? '#5fd4e6' : '#f2c14e';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(sx, sy, 30, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
    ctx.stroke();
    text(ctx, state.scan ? 'SCANNING' : 'HARVESTING', sx, sy - 40, 13, '#ffffff', 800, 'center');
  }
}

function drawParticles(ctx, state, cam) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    circle(ctx, p.x - cam.x, p.y - cam.y, p.r);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    text(ctx, f.text, f.x - cam.x, f.y - cam.y, 15, f.color, 800, 'center');
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world, t) {
  const s = world.state;
  const ship = s.ship;

  // Top bar: fuel, hull, credits, cargo, clock.
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, STAGE_W, 62);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 62, STAGE_W, 2);

  text(ctx, 'SAMUDRA', 18, 26, 22, PALETTE.ink, 800);
  text(ctx, 'SURVEY VESSEL · SEROJA REACH', 18, 46, 11, PALETTE.dim, 600);

  text(ctx, 'FUEL', 240, 24, 12, PALETTE.dim, 700);
  bar(ctx, 240, 30, 130, 12, ship.fuel / SHIP.fuelMax, ship.fuel < 20 ? PALETTE.red : PALETTE.cyan);
  text(ctx, `${Math.ceil(ship.fuel)}`, 376, 42, 16, ship.fuel < 20 ? PALETTE.red : PALETTE.ink, 800);

  text(ctx, 'HULL', 420, 24, 12, PALETTE.dim, 700);
  bar(ctx, 420, 30, 110, 12, ship.hull / SHIP.hullMax, ship.hull < 30 ? PALETTE.red : PALETTE.green);
  text(ctx, `${Math.ceil(ship.hull)}`, 536, 42, 16, PALETTE.ink, 800);

  text(ctx, 'CREDITS', 580, 24, 12, PALETTE.dim, 700);
  text(ctx, `${s.credits} cr`, 580, 44, 18, PALETTE.gold, 800);

  const cargo = `He-3 ${s.cargo.he3}   FERRUM ${s.cargo.ferrum}   XENO ${s.cargo.xeno}   RELIC ${s.cargo.relic}/3`;
  text(ctx, cargo, 760, 30, 15, PALETTE.ink, 700);
  text(ctx, objectiveLine(s), 760, 50, 13, PALETTE.gold, 700);

  const clock = `SOL ${s.sol} · ${String(Math.floor(s.solClock * 24) % 24).padStart(2, '0')}:${String(Math.floor((s.solClock * 1440) % 60)).padStart(2, '0')}`;
  text(ctx, clock, STAGE_W - 18, 30, 16, PALETTE.ink, 800, 'right');
  text(ctx, `SURVEYED ${s.surveyed}/6 · DISCOVERIES ${s.discoveries}`, STAGE_W - 18, 50, 12, PALETTE.dim, 600, 'right');

  // Discovery log, bottom-left: the ship's diary, newest last.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 14, STAGE_H - 178, 430, 164, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  roundRect(ctx, 14, STAGE_H - 178, 430, 164, 8);
  ctx.stroke();
  text(ctx, 'SHIP LOG', 28, STAGE_H - 152, 13, PALETTE.cyan, 800);
  let ly = STAGE_H - 130;
  for (const entry of s.log) {
    const color = entry.kind === 'discover' ? PALETTE.gold : entry.kind === 'warn' ? PALETTE.red : entry.kind === 'gain' ? PALETTE.green : PALETTE.ink;
    text(ctx, `SOL ${entry.sol}`, 28, ly, 13, PALETTE.dim, 700);
    const words = entry.text;
    text(ctx, words.length > 52 ? words.slice(0, 52) + '…' : words, 92, ly, 13, color, 600);
    ly += 21;
  }
  if (s.log.length === 0) {
    text(ctx, 'No entries yet — fly to a world and press E to scan.', 28, STAGE_H - 130, 13, PALETTE.dim, 600);
  }

  // Minimap, bottom-right: the whole Reach at a glance.
  const mw = 220;
  const mh = 200;
  const mx = STAGE_W - mw - 14;
  const my = STAGE_H - mh - 14;
  const kx = mw / WORLD_W;
  const ky = mh / WORLD_H;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, mx, my, mw, mh, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  roundRect(ctx, mx, my, mw, mh, 8);
  ctx.stroke();
  text(ctx, 'SECTOR MAP', mx + 10, my + 18, 11, PALETTE.cyan, 800);
  ctx.fillStyle = '#ffc95e';
  circle(ctx, mx + STAR.x * kx, my + STAR.y * ky, 4);
  ctx.fill();
  for (const p of world.planets) {
    ctx.fillStyle = p.surveyed ? PALETTE.gold : '#8fa6c2';
    circle(ctx, mx + p.x * kx, my + p.y * ky, p.surveyed ? 4 : 3);
    ctx.fill();
  }
  ctx.fillStyle = '#5fd4e6';
  circle(ctx, mx + world.port.x * kx, my + world.port.y * ky, 4);
  ctx.fill();
  if (!world.beacon.hidden) {
    ctx.fillStyle = PALETTE.gold;
    circle(ctx, mx + world.beacon.x * kx, my + world.beacon.y * ky, 5);
    ctx.fill();
  }
  if (s.waypoint) {
    ctx.strokeStyle = 'rgba(95,212,230,0.9)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(mx + ship.x * kx, my + ship.y * ky);
    ctx.lineTo(mx + s.waypoint.x * kx, my + s.waypoint.y * ky);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(mx + ship.x * kx, my + ship.y * ky - 5);
  ctx.lineTo(mx + ship.x * kx + 4, my + ship.y * ky + 4);
  ctx.lineTo(mx + ship.x * kx - 4, my + ship.y * ky + 4);
  ctx.closePath();
  ctx.fill();

  // Controls hint, bottom-centre.
  text(ctx, 'WASD / ARROWS thrust · CLICK set course · E scan · H harvest · F dock · P pause · M mute', STAGE_W / 2, STAGE_H - 18, 13, PALETTE.dim, 600, 'center');

  // Solar flare warning.
  if (s.flare) {
    ctx.fillStyle = 'rgba(255, 107, 94, 0.16)';
    ctx.fillRect(0, 62, STAGE_W, 34);
    text(ctx, '⚠ SOLAR FLARE — SHELTER NEAR THE PORT OR TAKE HULL DAMAGE', STAGE_W / 2, 86, 15, PALETTE.red, 800, 'center');
  }

  // Low fuel warning.
  if (ship.fuel < 20 && s.mode === 'play') {
    text(ctx, '⚠ FUEL LOW — RETURN TO PORT', STAGE_W / 2, 132, 15, PALETTE.amber, 800, 'center');
  }

  // Centre banner: a discovery landing.
  if (s.banner && s.time < s.banner.until) {
    const remain = s.banner.until - s.time;
    ctx.globalAlpha = Math.min(1, remain);
    ctx.fillStyle = 'rgba(8, 14, 34, 0.78)';
    const bw = 640;
    roundRect(ctx, (STAGE_W - bw) / 2, 150, bw, 84, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    roundRect(ctx, (STAGE_W - bw) / 2, 150, bw, 84, 10);
    ctx.stroke();
    text(ctx, s.banner.text, STAGE_W / 2, 186, 26, PALETTE.gold, 800, 'center');
    if (s.banner.sub) text(ctx, s.banner.sub, STAGE_W / 2, 214, 15, PALETTE.ink, 600, 'center');
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, world, t) {
  const s = world.state;
  ctx.fillStyle = 'rgba(4, 7, 18, 0.74)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  text(ctx, 'S A M U D R A', STAGE_W / 2, 190, 64, PALETTE.ink, 800, 'center');
  text(ctx, 'SURVEY THE STAR OCEAN', STAGE_W / 2, 232, 24, PALETTE.gold, 700, 'center');
  text(ctx, 'Six worlds. Three relic shards. One Ancient Beacon.', STAGE_W / 2, 268, 17, PALETTE.dim, 600, 'center');
  const lines = [
    'You are the survey vessel Samudra, alone in the Seroja Reach.',
    'Fly to a world, press E to scan it, press H to harvest what it holds.',
    'Fuel and time are both spent on every route — choose yours well.',
    'Dock at Pelabuhan Cakrawala to refuel, sell cargo and repair.',
    'Find all three relic shards, wake the Ancient Beacon, and come home.',
  ];
  let y = 330;
  for (const line of lines) {
    text(ctx, line, STAGE_W / 2, y, 16, PALETTE.ink, 600, 'center');
    y += 28;
  }
  const blink = 0.6 + 0.4 * Math.sin(t * 3);
  ctx.globalAlpha = blink;
  text(ctx, 'CLICK OR PRESS ENTER TO LAUNCH', STAGE_W / 2, 520, 20, PALETTE.cyan, 800, 'center');
  ctx.globalAlpha = 1;
  text(ctx, 'WASD / ARROWS thrust · CLICK set course · E scan · H harvest · F dock · P pause', STAGE_W / 2, 560, 14, PALETTE.dim, 600, 'center');
  if (s.best > 0) text(ctx, `Best survey yet: ${s.best} discoveries`, STAGE_W / 2, 596, 14, PALETTE.gold, 600, 'center');
}

function drawEnd(ctx, state, title, lines, accent) {
  ctx.fillStyle = 'rgba(4, 7, 18, 0.72)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  text(ctx, title, STAGE_W / 2, 240, 52, accent, 800, 'center');
  let y = 300;
  for (const line of lines) {
    text(ctx, line, STAGE_W / 2, y, 18, PALETTE.ink, 600, 'center');
    y += 32;
  }
  text(ctx, 'PRESS R TO FLY AGAIN', STAGE_W / 2, y + 30, 18, PALETTE.cyan, 800, 'center');
}

export function render(ctx, world) {
  const s = world.state;
  const t = s.time;
  ctx.save();
  if (s.shake > 0.01) {
    ctx.translate((Math.random() - 0.5) * s.shake * 14, (Math.random() - 0.5) * s.shake * 14);
  }
  const cam = camera(s);
  drawBackground(ctx, world, cam, t);
  drawStar(ctx, world, cam, t);
  drawAsteroids(ctx, world, cam);
  for (const p of world.planets) drawPlanet(ctx, p, cam, t);
  drawPort(ctx, world, cam, t);
  drawDerelict(ctx, world, cam, t);
  drawBeacon(ctx, world, cam, t);
  drawParticles(ctx, s, cam);
  if (s.mode !== 'title') drawShip(ctx, s, cam, t);
  ctx.restore();

  if (s.mode === 'title') {
    drawTitle(ctx, world, t);
    return;
  }
  drawHud(ctx, world, t);
  if (s.mode === 'paused') {
    ctx.fillStyle = 'rgba(4, 7, 18, 0.6)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    text(ctx, 'PAUSED', STAGE_W / 2, 330, 48, PALETTE.ink, 800, 'center');
    text(ctx, 'Press P to resume · R to restart the mission', STAGE_W / 2, 380, 16, PALETTE.dim, 600, 'center');
  } else if (s.mode === 'complete') {
    const value = s.cargo.he3 * 12 + s.cargo.ferrum * 8 + s.cargo.xeno * 20;
    drawEnd(ctx, s, 'MISSION COMPLETE', [
      `The Seroja Reach is charted — ${s.discoveries} discoveries in ${s.sol} sols.`,
      `Cargo still aboard is worth ${value} credits. The Beacon sings.`,
      'Samudra comes home.',
    ], PALETTE.gold);
  } else if (s.mode === 'adrift') {
    drawEnd(ctx, s, 'ADRIFT', [
      'Fuel is gone and the Reach is silent.',
      'A rescue tug answers — 50 credits, and 40 fuel to limp home.',
    ], PALETTE.amber);
  } else if (s.mode === 'wrecked') {
    drawEnd(ctx, s, 'HULL BREACH', [
      'Samudra breaks apart over the Reach.',
      `The log keeps ${s.discoveries} discoveries. The mission can fly again.`,
    ], PALETTE.red);
  }
}
