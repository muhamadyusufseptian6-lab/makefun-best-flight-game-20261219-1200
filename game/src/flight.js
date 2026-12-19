// Flight model: throttle/turn discipline, stall, fuel planner, 6-part damage, graded landings.
import { DAMAGE_PARTS } from './config.js';
import { terrainHeight, gustAt, inAshPlume } from './world.js';

export function newPlane(sortie, refits) {
  return {
    x: 0, y: sortie.goal === 'glide' ? 1250 : 520, z: 0,
    heading: 0, pitch: 0, roll: 0, speed: 92, throttle: sortie.goal === 'glide' ? 0 : 0.62,
    vy: 0, fuel: refits.includes(0) ? 140 : 100, engineOn: sortie.goal !== 'glide',
    flaps: false, gear: true, cargo: sortie.goal === 'drop',
    damage: Object.fromEntries(DAMAGE_PARTS.map(p => [p, 100])),
    score: 0, ringsHit: 0, dropped: false, dropScore: 0, time: 0,
    verdict: '', landed: false, crashed: false, stallWarn: false, gustWarn: 0, ashWarn: 0,
  };
}

export function stepFlight(p, sortie, input, refits, dt) {
  p.time += dt;
  const gust = gustAt(sortie, p.time, p.z);
  p.gustWarn = gust.turb;

  // Throttle discipline: W/S or mouse wheel; dead-stick sortie has no engine to save you.
  if (p.engineOn) p.throttle = clamp(p.throttle + input.throttle * dt * 0.55, 0, 1);
  else p.throttle = 0;
  const topSpeed = refits.includes(4) ? 165 : 138;
  const stallSpeed = (refits.includes(2) ? 44 : 56) - (p.flaps ? 9 : 0);
  const target = p.engineOn ? 34 + p.throttle * (topSpeed - 34) : Math.max(48, p.speed - 6 * dt);
  p.speed += (target - p.speed) * Math.min(1, dt * (p.engineOn ? 0.55 : 0.22));
  p.speed -= Math.max(0, p.pitch) * 16 * dt;              // climbing bleeds speed
  p.speed += Math.max(0, -p.pitch) * 22 * dt;             // diving buys it back
  p.stallWarn = p.speed < stallSpeed + 8;

  // Controls answer at every speed, but mushy when slow / wing damaged.
  const authority = clamp(p.speed / 95, 0.32, 1.15) * (0.45 + p.damage.WING / 180);
  p.roll += ((input.roll * 0.85) - p.roll) * Math.min(1, dt * 3.4 * authority);
  p.pitch += ((input.pitch * 0.42) - p.pitch) * Math.min(1, dt * 2.6 * authority);
  p.heading += p.roll * dt * 0.62 * authority + gust.push * dt * 0.0016;
  p.x += Math.sin(p.heading) * p.speed * dt * 2.1 + gust.push * dt * 1.15;
  p.z += Math.cos(p.heading) * p.speed * dt * 2.1;
  const lift = p.stallWarn ? -260 : 0;
  p.vy = p.pitch * p.speed * 2.35 + lift + (gust.turb - 0.4) * 55;
  p.y += p.vy * dt;

  // Fuel planner: burn climbs with throttle squared; empty tank = forced glide.
  if (p.engineOn) {
    p.fuel -= dt * (0.55 + p.throttle * p.throttle * 2.5) * (p.damage.FUEL < 50 ? 1.9 : 1);
    if (p.fuel <= 0) { p.fuel = 0; p.engineOn = false; p.verdict = 'TANK DRY — glide her in!'; }
  }

  // Ash plume eats the engine unless the filter refit is fitted.
  p.ashWarn = inAshPlume(sortie, p.x, p.y, p.z);
  if (p.ashWarn > 0.25 && !refits.includes(1)) {
    p.damage.ENGINE -= dt * 7 * p.ashWarn;
    if (p.damage.ENGINE < 35 && p.engineOn) { p.engineOn = false; p.verdict = 'ASH CHOKED THE ENGINE!'; }
  }
  if (gust.turb > 0.82) p.damage.TAIL -= dt * 2.2; // storm fronts worry the tail

  // Ground truth: strip landing graded, anything else is a crash or a splash.
  const ground = terrainHeight(p.x, p.z);
  if (p.y <= ground + 6) { p.y = ground + 6; resolveTouchdown(p, sortie, ground); }
  p.x = clamp(p.x, -3400, 3400);
  return p;
}

function resolveTouchdown(p, sortie, ground) {
  if (p.landed || p.crashed) return;
  const onStrip = ground > 8 && ground < 90 && Math.abs(p.x % 900) < 900; // island shelf
  const sinkFpm = Math.abs(Math.min(0, p.vy)) * 11;
  const gentle = sinkFpm < 680 && p.speed < 114 && Math.abs(p.roll) < 0.52;
  if (onStrip && gentle) {
    p.landed = true;
    const grade = sinkFpm < 70 ? 'GREASED IT' : sinkFpm < 200 ? 'SMOOTH' : 'FIRM BUT FAIR';
    p.score += Math.max(60, 320 - Math.round(sinkFpm / 2)) + Math.round(p.fuel * 1.4);
    p.verdict = `${grade} — ${Math.round(sinkFpm)} fpm touchdown`;
    if (!p.engineOn) p.score += 150; // dead-stick bonus
  } else if (ground <= 8 && gentle && p.gear) {
    p.landed = true; p.verdict = 'WATER LANDING on the floats — cargo dry!';
    p.score += 120; p.damage.FLOATS -= 12;
  } else {
    p.crashed = true;
    p.verdict = ground > 300 ? 'Flew into the volcano slope' : sinkFpm >= 680 ? 'Came down too hard — gear folded' : 'Cartwheeled on touchdown';
    p.damage.WING = Math.min(p.damage.WING, 22); p.damage.FLOATS = Math.min(p.damage.FLOATS, 18);
  }
}

export function tryDrop(p, course, refits) {
  if (!p.cargo) return 'No cargo aboard';
  p.cargo = false; p.dropped = true;
  const d = Math.hypot(p.x - course.dropZone.x, p.z - course.dropZone.z);
  const zone = course.dropZone.r * (refits.includes(6) ? 1.6 : 1);
  p.dropScore = d < zone * 0.4 ? 300 : d < zone ? 190 : d < zone * 1.8 ? 70 : 0;
  p.score += p.dropScore;
  return p.dropScore >= 190 ? 'Medicine on the clinic cross!' : p.dropScore ? 'Crate in the shallows — recovered' : 'Crate lost to the reef';
}

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const headingDeg = p => ((Math.round(p.heading * 180 / Math.PI) % 360) + 360) % 360;
