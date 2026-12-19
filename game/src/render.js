// Renderer: golden-dusk volcano archipelago, chase plane + lit cockpit, rings, lit strip.
import { ISLANDS } from './config.js';

const F = 620; // focal length of the chase camera
export function project(p, wx, wy, wz, W, H) {
  const dx = wx - p.x, dz = wz - p.z;
  const c = Math.cos(-p.heading), s = Math.sin(-p.heading);
  const rx = dx * c - dz * s, rz = dx * s + dz * c;
  if (rz < 24) return null;
  const horizon = H * 0.44 - p.pitch * H * 0.34;
  return { x: W / 2 + (rx / rz) * F, y: horizon + ((p.y + 26 - wy) / rz) * F, z: rz, s: F / rz };
}

export function drawSky(ctx, W, H, sortie, time) {
  const n = sortie.night;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix('#2b3a6e', '#060a24', n));
  g.addColorStop(0.42, mix('#e2703a', '#1b2450', n));
  g.addColorStop(0.58, mix('#ffb35c', '#3a2b55', n));
  g.addColorStop(0.62, mix('#1d6f7a', '#0a2038', n));
  g.addColorStop(1, mix('#0d3d52', '#04101f', n));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Sun low over the sea (moon at night), with a glitter path.
  const sx = W * 0.68, sy = H * (0.5 - n * 0.24);
  const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 190);
  glow.addColorStop(0, n > 0.6 ? 'rgba(220,232,255,.9)' : 'rgba(255,214,140,.95)');
  glow.addColorStop(0.18, n > 0.6 ? 'rgba(160,190,255,.35)' : 'rgba(255,150,70,.55)');
  glow.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = glow; ctx.fillRect(sx - 200, sy - 200, 400, 400);
  ctx.fillStyle = n > 0.6 ? '#e8f0ff' : '#ffe9b0';
  ctx.beginPath(); ctx.arc(sx, sy, n > 0.6 ? 24 : 34, 0, 7); ctx.fill();
  if (n > 0.25) { ctx.fillStyle = `rgba(255,255,255,${n})`; for (let i = 0; i < 90; i++) { const x = (i * 173) % W, y = (i * 97) % (H * 0.42); ctx.fillRect(x, y, 2, 2); } }
  // Sea glitter + whitecaps scrolling with the flight.
  ctx.strokeStyle = 'rgba(255,190,120,.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = H * 0.63 + i * i * 0.55, w = 30 + i * 9, off = Math.sin(time * 1.4 + i * 2.1) * 26;
    ctx.beginPath(); ctx.moveTo(sx - w / 2 + off, y); ctx.lineTo(sx + w / 2 + off, y); ctx.stroke();
  }
  // Puffy dusk clouds: stacked soft lobes, lit undersides.
  for (let i = 0; i < 9; i++) {
    const cx = ((i * 397 - time * (5 + i)) % (W + 460)) - 230, cy = 46 + (i * 61) % (H * 0.3), cw = 90 + (i % 4) * 46;
    for (let b = 0; b < 6; b++) {
      const bx = cx + (b - 2.5) * cw * 0.3, by = cy + Math.abs(b - 2.5) * 6 - (b % 2) * 8, br = cw * (0.3 - Math.abs(b - 2.5) * 0.045);
      ctx.fillStyle = n > 0.6 ? 'rgba(34,42,88,.72)' : 'rgba(146,84,116,.5)';
      ctx.beginPath(); ctx.ellipse(bx, by, br, br * 0.52, 0, 0, 7); ctx.fill();
      ctx.fillStyle = n > 0.6 ? 'rgba(70,84,140,.5)' : 'rgba(255,176,128,.55)';
      ctx.beginPath(); ctx.ellipse(bx, by + br * 0.3, br * 0.92, br * 0.34, 0, 0, 7); ctx.fill();
    }
  }
  // Distant ridge silhouettes + sea wave texture so the horizon never reads flat.
  ctx.fillStyle = n > 0.6 ? 'rgba(16,24,58,.85)' : 'rgba(94,52,84,.55)';
  ctx.beginPath(); ctx.moveTo(0, H * 0.615);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, H * 0.615 - 14 - Math.abs(Math.sin(x * 0.011 + 2)) * 46);
  ctx.lineTo(W, H * 0.615); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(190,235,255,.16)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 34; i++) {
    const y = H * 0.64 + i * i * 0.34, x = (i * 211 + time * 14) % (W + 120) - 60;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 26, y - 3, x + 54, y); ctx.stroke();
  }
}

export function drawWorld(ctx, p, course, sortie, W, H, time) {
  const items = [];
  for (const isl of ISLANDS) items.push({ z: isl.z, draw: () => drawIsland(ctx, p, isl, W, H, sortie, time) });
  for (const ring of course.rings) if (!ring.done) items.push({ z: ring.z, draw: () => drawRing(ctx, p, ring, W, H, time, ring === course.rings.find(r => !r.done)) });
  items.sort((a, b) => Math.hypot(b.z - p.z) - Math.hypot(a.z - p.z)).forEach(i => i.draw());
  drawSeaDetails(ctx, p, W, H, time);
  drawStrip(ctx, p, course.dest, W, H, sortie);
  if (sortie.goal === 'drop' && p.cargo) drawDropCross(ctx, p, course.dropZone, W, H, time);
}

// Buoys, reef patches and a mail boat give the sea scale and speed.
function drawSeaDetails(ctx, p, W, H, time) {
  for (let i = 0; i < 14; i++) {
    const wx = ((i * 613) % 2600) - 1300, wz = 700 + i * 620;
    const c = project(p, wx, 0, wz, W, H); if (!c || c.z > 7000) continue;
    ctx.fillStyle = 'rgba(64,190,190,.28)';
    ctx.beginPath(); ctx.ellipse(c.x, c.y, Math.max(6, 130 * c.s), Math.max(2, 26 * c.s), 0, 0, 7); ctx.fill();
    if (i % 3 === 0) {
      const blink = Math.sin(time * 2.4 + i * 1.7) > 0.2;
      ctx.fillStyle = '#e8e2d2'; ctx.fillRect(c.x - 2, c.y - Math.max(4, 26 * c.s), 4, Math.max(4, 26 * c.s));
      ctx.fillStyle = blink ? '#ffd84d' : '#8a7a4a'; ctx.shadowColor = '#ffd84d'; ctx.shadowBlur = blink ? 12 : 0;
      ctx.beginPath(); ctx.arc(c.x, c.y - Math.max(6, 32 * c.s), Math.max(2, 6 * c.s), 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    }
  }
  const boat = project(p, 520, 0, 4300, W, H);
  if (boat && boat.z < 7000) {
    const s = boat.s;
    ctx.fillStyle = '#5a3428'; ctx.beginPath();
    ctx.moveTo(boat.x - 60 * s, boat.y); ctx.lineTo(boat.x + 60 * s, boat.y); ctx.lineTo(boat.x + 38 * s, boat.y + 16 * s); ctx.lineTo(boat.x - 38 * s, boat.y + 16 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f6e7c8'; ctx.beginPath();
    ctx.moveTo(boat.x, boat.y - 95 * s); ctx.lineTo(boat.x, boat.y - 4 * s); ctx.lineTo(boat.x + 46 * s, boat.y - 4 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8b04b'; ctx.beginPath();
    ctx.moveTo(boat.x - 4 * s, boat.y - 82 * s); ctx.lineTo(boat.x - 4 * s, boat.y - 4 * s); ctx.lineTo(boat.x - 38 * s, boat.y - 4 * s); ctx.closePath(); ctx.fill();
  }
}

function drawIsland(ctx, p, isl, W, H, sortie, time) {
  const base = project(p, isl.x, 0, isl.z, W, H); if (!base || base.z > 11000) return;
  const w = isl.r * base.s * 1.7, peakH = (isl.volcano ? 780 : 150) * base.s;
  const peak = { x: base.x, y: base.y - peakH };
  // Cone with lit west face / shadow east face.
  ctx.fillStyle = isl.volcano ? '#4a2c33' : `hsl(${isl.hue} 42% 26%)`;
  ctx.beginPath(); ctx.moveTo(base.x - w, base.y); ctx.lineTo(peak.x, peak.y); ctx.lineTo(base.x, base.y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = isl.volcano ? '#6e3b34' : `hsl(${isl.hue} 48% 36%)`;
  ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(peak.x, peak.y); ctx.lineTo(base.x + w, base.y); ctx.closePath(); ctx.fill();
  // Sand rim + palm silhouettes.
  ctx.fillStyle = 'rgba(232,201,138,.9)'; ctx.beginPath(); ctx.ellipse(base.x, base.y, w * 1.03, Math.max(2, Math.min(14, w * 0.055)), 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(16,46,32,.9)'; ctx.lineWidth = Math.max(1, base.s * 3);
  for (let i = 0; i < 7; i++) {
    const px = base.x - w * 0.7 + i * w * 0.22, py = base.y - peakH * (0.24 + (i % 3) * 0.13), ph = Math.max(4, base.s * 34);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + ph * 0.2, py - ph * 0.7, px + ph * 0.45, py - ph); ctx.stroke();
    for (let f = -2; f <= 2; f++) { ctx.beginPath(); ctx.moveTo(px + ph * 0.45, py - ph); ctx.lineTo(px + ph * 0.45 + f * ph * 0.34, py - ph - ph * 0.22 + Math.abs(f) * 2); ctx.stroke(); }
  }
  if (isl.volcano) {
    // Lava glow + drifting ash plume (the engine-eater).
    ctx.fillStyle = '#ff6a2a'; ctx.beginPath(); ctx.ellipse(peak.x, peak.y + 3, Math.max(3, base.s * 42), Math.max(2, base.s * 12), 0, 0, 7); ctx.fill();
    for (let i = 0; i < 16; i++) {
      const t = i / 16, px = peak.x + t * w * 1.15 + Math.sin(time * 0.7 + i) * 9, py = peak.y - t * peakH * 0.52;
      ctx.fillStyle = `rgba(88,72,84,${0.42 - t * 0.24})`;
      ctx.beginPath(); ctx.ellipse(px, py, base.s * (60 + t * 260), base.s * (30 + t * 84), -0.18, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,120,50,.8)';
    for (let i = 0; i < 22; i++) ctx.fillRect(peak.x + Math.sin(i * 7.3 + time * 2) * base.s * 60, peak.y - (i * 37 + time * 46) % Math.max(30, peakH * 0.5), 2.4, 2.4);
  }
  if (isl.name === 'Lighthouse Rock') {
    const lx = base.x + w * 0.3, ly = base.y - peakH * 0.72, lh = Math.max(10, base.s * 130);
    ctx.fillStyle = '#f2ead8'; ctx.fillRect(lx - lh * 0.09, ly - lh, lh * 0.18, lh);
    ctx.fillStyle = '#c33d2e'; ctx.fillRect(lx - lh * 0.09, ly - lh * 0.72, lh * 0.18, lh * 0.2); ctx.fillRect(lx - lh * 0.09, ly - lh * 0.34, lh * 0.18, lh * 0.2);
    const beam = ctx.createRadialGradient(lx, ly - lh, 2, lx, ly - lh, lh * 2.6);
    beam.addColorStop(0, 'rgba(255,240,180,.95)'); beam.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = beam; ctx.fillRect(lx - lh * 2.6, ly - lh * 3.4, lh * 5.2, lh * 5.2);
  }
  if (base.z < 5200) { ctx.fillStyle = 'rgba(255,244,220,.92)'; ctx.font = `700 ${Math.max(11, Math.min(17, base.s * 30))}px system-ui`; ctx.textAlign = 'center'; ctx.fillText(isl.name.toUpperCase(), base.x, base.y + 20); }
}

function drawRing(ctx, p, ring, W, H, time, isNext) {
  const c = project(p, ring.x, ring.y, ring.z, W, H); if (!c || c.z > 8000) return;
  const r = Math.max(7, ring.r * c.s), pulse = 1 + Math.sin(time * 4) * 0.035;
  ctx.lineWidth = Math.max(3, r * 0.13);
  ctx.strokeStyle = isNext ? '#ffd84d' : 'rgba(120,230,255,.75)';
  ctx.shadowColor = isNext ? '#ffb300' : '#37c8ff'; ctx.shadowBlur = isNext ? 26 : 12;
  ctx.beginPath(); ctx.arc(c.x, c.y, r * pulse, 0, 7); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = isNext ? '#fff3b0' : '#bdefff';
  ctx.font = `900 ${Math.max(12, r * 0.5)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(ring.id), c.x, c.y);
  // Beacon pillar so the next ring reads from anywhere.
  if (isNext) { ctx.fillStyle = 'rgba(255,216,77,.16)'; ctx.fillRect(c.x - 3, c.y - r * 3.4, 6, r * 3.4); }
}

function drawStrip(ctx, p, dest, W, H, sortie) {
  const near = project(p, dest.x, 34, dest.z - 420, W, H), far = project(p, dest.x, 34, dest.z + 420, W, H);
  if (!near || !far) return;
  const nw = 135 * near.s, fw = 135 * far.s;
  ctx.fillStyle = '#2e3138';
  ctx.beginPath(); ctx.moveTo(near.x - nw, near.y); ctx.lineTo(near.x + nw, near.y); ctx.lineTo(far.x + fw, far.y); ctx.lineTo(far.x - fw, far.y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f5f2e4'; ctx.lineWidth = Math.max(1.5, near.s * 4); ctx.setLineDash([16, 14]);
  ctx.beginPath(); ctx.moveTo(near.x, near.y); ctx.lineTo(far.x, far.y); ctx.stroke(); ctx.setLineDash([]);
  // Threshold + edge lights, lit harder at night.
  for (let i = 0; i <= 8; i++) {
    const t = i / 8, x = near.x + (far.x - near.x) * t, y = near.y + (far.y - near.y) * t, w = nw + (fw - nw) * t;
    for (const side of [-1, 1]) {
      ctx.fillStyle = sortie.night > 0.4 ? '#ffe27a' : '#fff6cf';
      ctx.shadowColor = '#ffcf4d'; ctx.shadowBlur = 9 + sortie.night * 14;
      ctx.beginPath(); ctx.arc(x + side * w, y, Math.max(2, near.s * 5), 0, 7); ctx.fill();
    }
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.max(12, near.s * 34)}px system-ui`; ctx.textAlign = 'center';
  ctx.fillText('09', near.x, near.y - 6);
}

function drawDropCross(ctx, p, zone, W, H, time) {
  const c = project(p, zone.x, 46, zone.z, W, H); if (!c) return;
  const r = Math.max(10, zone.r * c.s * 0.8);
  ctx.strokeStyle = '#ff5a4d'; ctx.lineWidth = Math.max(3, r * 0.1); ctx.shadowColor = '#ff3b30'; ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.ellipse(c.x, c.y, r, r * 0.34, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = '#fff'; const a = r * 0.34;
  ctx.fillRect(c.x - a * 0.32, c.y - a, a * 0.64, a * 2); ctx.fillRect(c.x - a, c.y - a * 0.32, a * 2, a * 0.64);
  ctx.shadowBlur = 0;
}

// The hero: a built-looking bush plane on floats, banking with the pilot.
export function drawPlane(ctx, p, W, H, time) {
  const cx = W / 2, cy = H * 0.66 + Math.sin(time * 2.2) * 4, S = Math.min(W, H) / 560;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(p.roll * 0.82); ctx.scale(S, S);
  // Floats + struts
  ctx.strokeStyle = '#3a2e28'; ctx.lineWidth = 5;
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(side * 26, 22); ctx.lineTo(side * 44, 62); ctx.moveTo(side * 8, 26); ctx.lineTo(side * 44, 62); ctx.stroke(); }
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#c9452f'; ctx.beginPath(); ctx.ellipse(side * 44, 70, 12, 46, side * 0.06, 0, 7); ctx.fill();
    ctx.fillStyle = '#f4e3c2'; ctx.beginPath(); ctx.ellipse(side * 44, 48, 10, 16, side * 0.06, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(side * 48, 84, 7, 28, side * 0.06, 0, 7); ctx.fill();
  }
  // Wings (high wing, cream over ember red) with lantern tips
  ctx.fillStyle = '#b83a28'; ctx.beginPath(); ctx.moveTo(-172, -34); ctx.lineTo(172, -34); ctx.lineTo(150, -12); ctx.lineTo(-150, -12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f6e7c8'; ctx.beginPath(); ctx.moveTo(-172, -34); ctx.lineTo(172, -34); ctx.lineTo(164, -24); ctx.lineTo(-164, -24); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8c2b1e'; for (let i = -6; i <= 6; i++) if (i) ctx.fillRect(i * 24 - 2, -33, 4, 20);
  for (const [x, col] of [[-172, '#ff4d4d'], [172, '#4dff88']]) { ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.beginPath(); ctx.arc(x, -26, 6, 0, 7); ctx.fill(); }
  ctx.shadowBlur = 0;
  // Fuselage, canopy, tail
  const body = ctx.createLinearGradient(-34, 0, 34, 0);
  body.addColorStop(0, '#9c3222'); body.addColorStop(0.5, '#e85d3d'); body.addColorStop(1, '#8c2b1e');
  ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(0, 8, 36, 58, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#f6e7c8'; ctx.beginPath(); ctx.ellipse(0, 30, 30, 34, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#17384a'; ctx.beginPath(); ctx.ellipse(0, -16, 24, 30, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(170,225,255,.75)'; ctx.beginPath(); ctx.ellipse(-8, -26, 10, 18, -0.3, 0, 7); ctx.fill();
  ctx.fillStyle = '#f2c14e'; ctx.font = '900 17px system-ui'; ctx.textAlign = 'center'; ctx.fillText('POST', 0, 40);
  ctx.fillStyle = '#b83a28'; ctx.beginPath(); ctx.moveTo(-64, 58); ctx.lineTo(64, 58); ctx.lineTo(46, 74); ctx.lineTo(-46, 74); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e85d3d'; ctx.beginPath(); ctx.moveTo(-7, 44); ctx.lineTo(7, 44); ctx.lineTo(11, 86); ctx.lineTo(-11, 86); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f6e7c8'; ctx.font = '900 15px system-ui'; ctx.fillText('9', 0, 72);
  // Prop blur disc at the nose (top of frame in chase view)
  if (p.engineOn) {
    ctx.strokeStyle = 'rgba(240,240,240,.4)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(0, -52, 58, 13, Math.sin(time * 31) * 0.2, 0, 7); ctx.stroke();
  }
  ctx.restore();
}

// Cockpit view: lit panel, six gauges, yoke — instruments that look flown.
export function drawCockpit(ctx, p, W, H, time) {
  const panelY = H * 0.66;
  ctx.fillStyle = '#1c1a20'; ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, panelY + 40); ctx.quadraticCurveTo(W / 2, panelY - 66, W, panelY + 40); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#4a3a2c'; ctx.lineWidth = 6; ctx.stroke();
  const gauges = [
    ['ALT', p.y / 1600, `${Math.round(p.y)}`], ['SPD', p.speed / 170, `${Math.round(p.speed)}`],
    ['HDG', ((p.heading * 180 / Math.PI) % 360 + 360) % 360 / 360, ''], ['FUEL', p.fuel / 140, `${Math.round(p.fuel)}`],
    ['RPM', p.throttle, ''], ['V/S', 0.5 + p.vy / 900, ''],
  ];
  gauges.forEach(([label, frac, val], i) => {
    const gx = W * (0.2 + i * 0.12), gy = H * 0.82, gr = Math.min(W, H) * 0.062;
    ctx.fillStyle = '#0b0e14'; ctx.beginPath(); ctx.arc(gx, gy, gr, 0, 7); ctx.fill();
    ctx.strokeStyle = '#c8a86a'; ctx.lineWidth = 3; ctx.stroke();
    for (let t = 0; t <= 10; t++) { const a = Math.PI * 0.75 + t * Math.PI * 1.5 / 10; ctx.strokeStyle = '#e8ddc0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx + Math.cos(a) * gr * 0.78, gy + Math.sin(a) * gr * 0.78); ctx.lineTo(gx + Math.cos(a) * gr * 0.92, gy + Math.sin(a) * gr * 0.92); ctx.stroke(); }
    const a = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
    ctx.strokeStyle = '#ffcf4d'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(a) * gr * 0.8, gy + Math.sin(a) * gr * 0.8); ctx.stroke();
    ctx.fillStyle = '#ffe9b0'; ctx.font = `800 ${gr * 0.34}px system-ui`; ctx.textAlign = 'center';
    ctx.fillText(label, gx, gy + gr * 0.62); if (val) ctx.fillText(val, gx, gy - gr * 0.34);
  });
  // Warning lamps
  const lamps = [['STALL', p.stallWarn, '#ff4d4d'], ['ASH', p.ashWarn > 0.25, '#ff9a3d'], ['GUST', p.gustWarn > 0.7, '#ffd84d'], ['GEAR', p.gear, '#4dff88']];
  lamps.forEach(([label, on, col], i) => {
    const lx = W * 0.42 + i * W * 0.055, ly = H * 0.7;
    ctx.fillStyle = on ? col : '#2c2c34'; if (on) { ctx.shadowColor = col; ctx.shadowBlur = 15; }
    ctx.beginPath(); ctx.arc(lx, ly, 11, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#e8ddc0'; ctx.font = '700 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText(label, lx, ly + 26);
  });
  // Yoke turning with roll
  ctx.save(); ctx.translate(W / 2, H * 1.04); ctx.rotate(p.roll * 0.7);
  ctx.strokeStyle = '#111'; ctx.lineWidth = 13; ctx.beginPath(); ctx.arc(0, 0, W * 0.062, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.restore();
}

function mix(a, b, t) {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}
