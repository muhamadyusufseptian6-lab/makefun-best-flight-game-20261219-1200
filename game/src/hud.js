// HUD: altitude / speed / heading tapes, mission card, minimap, damage + fuel, recorder.
import { ISLANDS, DAMAGE_PARTS } from './config.js';
import { headingDeg } from './flight.js';

const panel = (ctx, x, y, w, h) => {
  ctx.fillStyle = 'rgba(10,14,24,.72)'; ctx.strokeStyle = 'rgba(255,207,77,.55)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
};

export function drawHud(ctx, p, sortie, course, W, H, refits, opts = {}) {
  ctx.textBaseline = 'alphabetic';
  // Heading tape across the top — heading always readable at a glance.
  panel(ctx, W / 2 - 210, 14, 420, 44);
  const hdg = headingDeg(p);
  ctx.fillStyle = '#ffe9b0'; ctx.font = '900 21px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(`HDG ${String(hdg).padStart(3, '0')}°`, W / 2, 44);
  ctx.font = '700 13px system-ui'; ctx.fillStyle = '#9fd8ff';
  for (let d = -60; d <= 60; d += 15) {
    const v = ((hdg + d) % 360 + 360) % 360, x = W / 2 + d * 2.6;
    if (Math.abs(d) > 24) ctx.fillText(v % 90 === 0 ? 'NESW'[v / 90] : String(Math.round(v / 10)), x, 36);
    ctx.fillRect(x - 1, 48, 2, 7);
  }
  ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.moveTo(W / 2 - 8, 58); ctx.lineTo(W / 2 + 8, 58); ctx.lineTo(W / 2, 66); ctx.closePath(); ctx.fill();

  // Speed tape (left) + altitude tape (right): the two numbers every pilot scans.
  tape(ctx, 18, H * 0.3, 'SPD', Math.round(p.speed), 'kt', p.speed / 170, p.stallWarn ? '#ff5a4d' : '#7ee787');
  tape(ctx, W - 118, H * 0.3, 'ALT', Math.round(p.y), 'ft', p.y / 1600, '#7ec8ff');
  ctx.fillStyle = '#ffe9b0'; ctx.font = '800 15px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(`V/S ${p.vy >= 0 ? '+' : ''}${Math.round(p.vy * 11)} fpm`, W - 68, H * 0.3 + 196);

  // Mission card (top-left): sortie, goal progress, the systems in one glance.
  panel(ctx, 18, 14, 308, 118);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd84d'; ctx.font = '900 18px system-ui';
  ctx.fillText(`SORTIE ${sortie.id}/9 — ${sortie.name.toUpperCase()}`, 32, 40);
  ctx.fillStyle = '#f2ead8'; ctx.font = '600 14.5px system-ui';
  wrap(ctx, sortie.brief, 32, 62, 282, 19);
  const goalText = sortie.goal === 'drop'
    ? (p.dropped ? `DROP ✓ ${p.dropScore} pts — now land her` : 'CARGO ABOARD — X over the red cross')
    : `RINGS ${p.ringsHit}/${sortie.rings}  →  land at ${course.dest.name}`;
  ctx.fillStyle = '#7ee787'; ctx.font = '800 15px system-ui'; ctx.fillText(goalText, 32, 118);

  // Fuel + throttle + 6-part damage (bottom-left; hidden on title/cockpit where panel shows it).
  if (!opts.compact && !opts.cockpit) {
  panel(ctx, 18, H - 148, 252, 132);
  ctx.fillStyle = '#ffe9b0'; ctx.font = '900 14px system-ui'; ctx.fillText('FUEL PLANNER', 32, H - 122);
  bar(ctx, 32, H - 114, 224, 15, p.fuel / 140, p.fuel < 22 ? '#ff5a4d' : '#ffb35c');
  ctx.fillStyle = '#f2ead8'; ctx.font = '700 13px system-ui';
  ctx.fillText(`${Math.round(p.fuel)} gal · burn ${(0.55 + p.throttle ** 2 * 2.5).toFixed(1)}/s · ${p.fuel < 22 ? 'DIVERT OR PUSH?' : 'reserve ok'}`, 32, H - 84);
  ctx.fillText(`THR ${Math.round(p.throttle * 100)}%  ${p.flaps ? 'FLAPS ' : ''}${p.gear ? 'GEAR▼' : 'GEAR▲'}  ${p.engineOn ? '' : 'ENGINE OUT'}`, 32, H - 64);
  DAMAGE_PARTS.forEach((part, i) => {
    const x = 32 + (i % 3) * 78, y = H - 52 + Math.floor(i / 3) * 24, v = p.damage[part];
    ctx.fillStyle = v > 65 ? '#7ee787' : v > 35 ? '#ffd84d' : '#ff5a4d';
    ctx.font = '800 11.5px system-ui'; ctx.fillText(`${part} ${Math.round(v)}`, x, y);
  });

  }
  if (!opts.compact && !opts.cockpit) drawMinimap(ctx, p, course, W, H, refits);
  // Score + recorder strip (bottom-right, above minimap is busy — put top-right).
  panel(ctx, W - 238, 14, 220, 62);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffd84d'; ctx.font = '900 22px system-ui';
  ctx.fillText(`${p.score} PTS`, W - 34, 42);
  ctx.fillStyle = '#9fd8ff'; ctx.font = '700 13px system-ui';
  ctx.fillText(`REC ● ${fmtTime(p.time)} · refits ${refits.length}/18`, W - 34, 64);

  if (p.stallWarn && !p.landed && !p.crashed) banner(ctx, W, '⚠ STALL — nose down, add power', '#ff5a4d');
  else if (p.ashWarn > 0.3) banner(ctx, W, '🌋 ASH PLUME — engine choking, turn away', '#ff9a3d');
  else if (p.gustWarn > 0.78) banner(ctx, W, '🌀 STORM GUST — crab into the wind', '#ffd84d');
  if (p.verdict && !p.landed && !p.crashed) banner(ctx, W, p.verdict, '#ffe9b0', 92);
}

function tape(ctx, x, y, label, value, unit, frac, color) {
  panel(ctx, x, y, 100, 168);
  ctx.textAlign = 'center'; ctx.fillStyle = '#9fd8ff'; ctx.font = '900 14px system-ui';
  ctx.fillText(label, x + 50, y + 24);
  ctx.fillStyle = '#fff'; ctx.font = '900 34px system-ui'; ctx.fillText(String(value), x + 50, y + 62);
  ctx.fillStyle = '#c8d4e8'; ctx.font = '700 13px system-ui'; ctx.fillText(unit, x + 50, y + 80);
  bar(ctx, x + 14, y + 96, 72, 12, Math.max(0, Math.min(1, frac)), color);
  for (let i = 0; i < 5; i++) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x + 14 + i * 18, y + 118, 2, 10); }
}

export function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 5); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, Math.max(4, w * Math.max(0, Math.min(1, frac))), h, 5); ctx.fill();
}

function drawMinimap(ctx, p, course, W, H, refits) {
  const mx = W - 196, my = H - 196, mw = 178, mh = 178;
  panel(ctx, mx, my, mw, mh);
  ctx.fillStyle = '#0d2f42'; ctx.beginPath(); ctx.roundRect(mx + 6, my + 6, mw - 12, mh - 12, 8); ctx.fill();
  const px = wx => mx + mw / 2 + wx * 0.021, pz = wz => my + mh - 14 - wz * 0.0175;
  for (const isl of ISLANDS) {
    ctx.fillStyle = isl.volcano ? '#8c4a34' : '#3f7d4e';
    ctx.beginPath(); ctx.ellipse(px(isl.x), pz(isl.z), isl.r * 0.021, isl.r * 0.0175, 0, 0, 7); ctx.fill();
    if (isl.strip) { ctx.fillStyle = '#ffe27a'; ctx.fillRect(px(isl.x) - 7, pz(isl.z) - 2, 14, 4); }
  }
  ctx.strokeStyle = 'rgba(255,216,77,.8)'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(px(p.x), pz(p.z));
  for (const r of course.rings) if (!r.done) ctx.lineTo(px(r.x), pz(r.z));
  ctx.lineTo(px(course.dest.x), pz(course.dest.z)); ctx.stroke(); ctx.setLineDash([]);
  for (const r of course.rings) { ctx.fillStyle = r.done ? '#4dff88' : '#ffd84d'; ctx.beginPath(); ctx.arc(px(r.x), pz(r.z), 4.5, 0, 7); ctx.fill(); }
  if (refits.includes(9)) { ctx.fillStyle = 'rgba(140,120,255,.35)'; ctx.beginPath(); ctx.ellipse(mx + mw / 2, my + 44, 70, 22, 0.2, 0, 7); ctx.fill(); }
  // Plane arrow
  ctx.save(); ctx.translate(px(p.x), pz(p.z)); ctx.rotate(p.heading);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffe9b0'; ctx.font = '800 11px system-ui'; ctx.textAlign = 'left'; ctx.fillText('CHART', mx + 12, my + 20);
}

export function banner(ctx, W, text, color, y = 84) {
  ctx.font = '900 20px system-ui'; const w = ctx.measureText(text).width + 44;
  panel(ctx, W / 2 - w / 2, y, w, 38);
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.fillText(text, W / 2, y + 26);
}

export function wrap(ctx, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, x, yy); yy += lh; line = ''; }
    line += word + ' ';
  }
  ctx.fillText(line, x, yy); return yy;
}
export const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
