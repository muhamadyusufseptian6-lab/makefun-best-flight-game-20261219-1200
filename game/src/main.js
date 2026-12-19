// ASHFALL POST — main loop: title → 9 sorties → refit picks → flight-recorder verdict.
// Systems in one frame: ① 9 sorties ② 18 refits ③ 6-part damage ④ fuel planner
// ⑤ 3 storm fronts + ash plume ⑥ graded landings + 20 feats.
import { SORTIES, REFITS, FEATS, GRADE_BANDS } from './config.js';
import { buildCourse } from './world.js';
import { newPlane, stepFlight, tryDrop } from './flight.js';
import { drawSky, drawWorld, drawPlane, drawCockpit } from './render.js';
import { drawHud, bar, wrap, fmtTime } from './hud.js';
import { makeInput, CONTROLS } from './input.js';
import { startAudio, updateAudio, chime } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = 1280, H = 720;
function resize() { W = canvas.width = innerWidth; H = canvas.height = innerHeight; }
addEventListener('resize', resize); resize();

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

const game = {
  mode: 'title', sortieIdx: 3, refits: [0, 9], seasonScore: 0, feats: new Set(),
  plane: null, course: null, camera: 'chase', paused: false, message: '', msgUntil: 0,
  refitChoices: [], doneSorties: new Set(),
};
function startSortie(idx) {
  game.sortieIdx = idx;
  const sortie = SORTIES[idx];
  game.course = buildCourse(sortie, seed);
  game.plane = newPlane(sortie, game.refits);
  game.mode = 'fly'; game.paused = false;
  say(`SORTIE ${sortie.id}: ${sortie.brief}`);
}
function say(text) { game.message = text; game.msgUntil = performance.now() + 4200; }

const input = makeInput(canvas, {
  onKey(code) {
    startAudio();
    if (code.startsWith('Digit')) { const n = Number(code.slice(5)); if (n >= 1 && n <= 9) startSortie(n - 1); return; }
    if (game.mode === 'title' && (code === 'Enter' || code === 'Space')) { startSortie(game.sortieIdx); return; }
    if (game.mode === 'refit' && ['Digit1', 'Digit2', 'Digit3'].includes(code)) return; // handled above as sortie pick guard
    if (game.mode !== 'fly') { if (code === 'Enter' || code === 'Space' || code === 'KeyR') advance(); return; }
    const p = game.plane;
    if (code === 'KeyC') game.camera = game.camera === 'chase' ? 'cockpit' : 'chase';
    if (code === 'KeyF') { p.flaps = !p.flaps; say(p.flaps ? 'Flaps down — slower stall, more drag' : 'Flaps up'); }
    if (code === 'KeyG') { p.gear = !p.gear; say(p.gear ? 'Gear down' : 'Gear up — floats only for water'); }
    if (code === 'KeyX') { say(tryDrop(p, game.course, game.refits)); chime(p.dropScore > 0); }
    if (code === 'KeyP') game.paused = !game.paused;
    if (code === 'KeyR') startSortie(game.sortieIdx);
    if ((p.landed || p.crashed) && (code === 'Enter' || code === 'Space')) advance();
  },
  onClick(x, y) {
    startAudio();
    if (game.mode === 'title') { startSortie(game.sortieIdx); return; }
    if (game.mode === 'refit') {
      const i = Math.floor((x - 0.14) / 0.24);
      if (i >= 0 && i < 3 && y > 0.42 && y < 0.72) pickRefit(i);
      return;
    }
    if (game.mode === 'end') { game.mode = 'title'; return; }
    const p = game.plane;
    if (p && (p.landed || p.crashed)) advance();
  },
});

function advance() {
  const p = game.plane, sortie = SORTIES[game.sortieIdx];
  if (p.landed) {
    game.doneSorties.add(sortie.id); game.seasonScore += p.score;
    if (p.ringsHit >= 5) game.feats.add('Ring streak x5');
    if (!p.engineOn) game.feats.add('Dead-stick landing');
    if (sortie.night > 0.6) game.feats.add('Night owl');
    if (game.doneSorties.size >= 9) { game.feats.add('Full season'); game.mode = 'end'; return; }
    // Refit draft: 3 unowned refits, pick 1 (system 2).
    const pool = REFITS.map((_, i) => i).filter(i => !game.refits.includes(i));
    game.refitChoices = [pool[game.sortieIdx % pool.length], pool[(game.sortieIdx + 5) % pool.length], pool[(game.sortieIdx + 11) % pool.length]];
    game.mode = 'refit';
  } else startSortie(game.sortieIdx); // crashed: fly it again, recorder remembers
}
function pickRefit(i) {
  game.refits.push(game.refitChoices[i]);
  startSortie(Math.min(8, game.sortieIdx + 1));
}

function checkRings(p) {
  const ring = game.course.rings.find(r => !r.done);
  if (!ring) return;
  if (Math.abs(p.z - ring.z) < 90 && Math.hypot(p.x - ring.x, p.y - ring.y) < ring.r) {
    ring.done = true; p.ringsHit++;
    const centre = Math.hypot(p.x - ring.x, p.y - ring.y) < ring.r * 0.4;
    p.score += centre ? 160 : 100;
    say(centre ? `Ring ${ring.id} — dead centre! +160` : `Ring ${ring.id} threaded +100`);
    chime(true);
  } else if (p.z > ring.z + 260) { ring.done = true; say(`Ring ${ring.id} missed — the post waits for no one`); chime(false); }
}

// ---- Screens ----
function drawTitle(time) {
  const sortie = SORTIES[3]; // Ash Plume Run sells the cover
  const p = { x: -210, y: 560, z: 2850, heading: 0.1, pitch: 0.03, roll: -0.2, speed: 108, throttle: 0.72, fuel: 96, engineOn: true, flaps: false, gear: true, damage: { ENGINE: 94, WING: 100, TAIL: 98, FLOATS: 100, FUEL: 100, RADIO: 100 }, score: 1240, ringsHit: 2, time: 154, vy: 38, stallWarn: false, gustWarn: 0.4, ashWarn: 0.1, cargo: true, dropped: false };
  const course = buildCourse(sortie, seed); course.rings[0].done = course.rings[1].done = true;
  drawSky(ctx, W, H, sortie, time); drawWorld(ctx, p, course, sortie, W, H, time);
  drawPlane(ctx, p, W, H, time); drawHud(ctx, p, sortie, course, W, H, game.refits, { compact: true });
  // Title block top-centre, systems strip bottom — the whole career in one frame.
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(8,10,20,.55)'; ctx.beginPath(); ctx.roundRect(W / 2 - 430, 66, 860, 132, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,207,77,.7)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffd84d'; ctx.font = '900 64px system-ui';
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 12;
  ctx.fillText('✈ ASHFALL POST', W / 2, 128); ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff4dc'; ctx.font = '700 21px system-ui';
  ctx.fillText('9 sorties · 3 volcano isles · 18 refits · 6-part damage · 3 storm fronts · 20 feats', W / 2, 162);
  ctx.fillStyle = '#9fd8ff'; ctx.font = '600 17px system-ui';
  ctx.fillText('Fly medicine & mail between island strips before the ash closes the sky', W / 2, 188);
  ctx.fillStyle = 'rgba(8,10,20,.62)'; ctx.beginPath(); ctx.roundRect(W / 2 - 470, H - 92, 940, 76, 14); ctx.fill();
  ctx.fillStyle = '#ffe9b0'; ctx.font = '900 20px system-ui';
  ctx.fillText('▶ CLICK or ENTER to fly · 1–9 pick sortie · W/S throttle · ←→ bank · ↑↓ climb · X drop · C cockpit', W / 2, H - 58);
  ctx.fillStyle = '#c8d4e8'; ctx.font = '600 14.5px system-ui';
  ctx.fillText('1 First Light · 2 Clinic Drop · 3 Lighthouse · 4 Ash Plume · 5 Night Medevac · 6 Squall · 7 Dead-Stick · 8 Typhoon · 9 Last Lantern', W / 2, H - 32);
}

function drawRefit(time) {
  drawSky(ctx, W, H, SORTIES[game.sortieIdx], time);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd84d'; ctx.font = '900 44px system-ui';
  ctx.fillText('🔧 TURNAROUND — PICK 1 REFIT', W / 2, H * 0.24);
  ctx.fillStyle = '#fff4dc'; ctx.font = '700 19px system-ui';
  ctx.fillText(`Season score ${game.seasonScore} · sorties done ${game.doneSorties.size}/9 · refits fitted ${game.refits.length}/18 · feats ${game.feats.size}/20`, W / 2, H * 0.3);
  game.refitChoices.forEach((ri, i) => {
    const x = W * (0.14 + i * 0.24), y = H * 0.42, w = W * 0.21, h = H * 0.3;
    ctx.fillStyle = 'rgba(12,16,28,.88)'; ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd84d'; ctx.font = '900 30px system-ui'; ctx.fillText(`[${i + 1}]`, x + w / 2, y + 48);
    ctx.fillStyle = '#fff'; ctx.font = '800 19px system-ui'; ctx.textAlign = 'center';
    wrap(ctx, REFITS[ri], x + 18, y + 92, w - 36, 25);
    ctx.textAlign = 'center';
  });
  ctx.fillStyle = '#9fd8ff'; ctx.font = '600 16px system-ui';
  ctx.fillText('Click a card — it stays fitted for the whole season', W / 2, H * 0.8);
}

function drawEnd(time) {
  drawSky(ctx, W, H, SORTIES[8], time);
  const grade = GRADE_BANDS.find(([min]) => game.seasonScore >= min)[1];
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd84d'; ctx.font = '900 56px system-ui'; ctx.fillText('🏮 THE LAST LANTERN IS LIT', W / 2, H * 0.26);
  ctx.fillStyle = '#fff'; ctx.font = '900 34px system-ui';
  ctx.fillText(`Season ${game.seasonScore} pts — Postmaster grade ${grade}`, W / 2, H * 0.38);
  ctx.font = '700 20px system-ui'; ctx.fillStyle = '#ffe9b0';
  ctx.fillText(`9/9 sorties · ${game.refits.length}/18 refits · feats ${game.feats.size}/20: ${[...game.feats].join(', ') || '—'}`, W / 2, H * 0.46);
  ctx.fillStyle = '#9fd8ff'; ctx.font = '600 18px system-ui';
  ctx.fillText('Click to return to the title — the ash never really clears', W / 2, H * 0.58);
}

function drawRecorder(p, sortie) {
  // Landing report card: what happened, graded, in one readable panel.
  const w = 500, h = 262, x = W / 2 - w / 2, y = H * 0.2;
  ctx.fillStyle = 'rgba(8,12,22,.9)'; ctx.strokeStyle = p.landed ? '#7ee787' : '#ff5a4d'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = p.landed ? '#7ee787' : '#ff8a7a'; ctx.font = '900 34px system-ui';
  ctx.fillText(p.landed ? '🛬 SORTIE COMPLETE' : '💥 SORTIE LOST', W / 2, y + 52);
  ctx.fillStyle = '#fff4dc'; ctx.font = '800 18px system-ui'; ctx.fillText(p.verdict, W / 2, y + 88);
  ctx.font = '600 17px system-ui'; ctx.fillStyle = '#c8d4e8';
  const rows = [
    `Rings ${p.ringsHit}/${sortie.rings}   ·   ${sortie.goal === 'drop' ? `Drop ${p.dropScore} pts   ·   ` : ''}Fuel left ${Math.round(p.fuel)} gal`,
    `Time ${fmtTime(p.time)}   ·   Airframe ${Math.round(Object.values(p.damage).reduce((a, b) => a + b, 0) / 6)}%   ·   Score ${p.score} pts`,
    p.landed ? 'ENTER / click → turnaround refit draft' : 'ENTER / click → fly the sortie again',
  ];
  rows.forEach((r, i) => ctx.fillText(r, W / 2, y + 132 + i * 34));
  bar(ctx, x + 60, y + h - 52, w - 120, 16, Math.min(1, p.score / 1000), '#ffd84d');
}

// ---- Screenshot poses: real renders of this code, deterministic per seed ----
function poseShot() {
  if (shot === 'cover' || shot === 'title') { game.mode = 'title'; return; }
  if (shot === 'cockpit') { startSortie(4); Object.assign(game.plane, { x: -60, y: 520, z: 1650, heading: 0.04, roll: 0.14, pitch: 0.02, speed: 104, score: 860, ringsHit: 1, time: 132, fuel: 92 }); game.course.rings[0].done = true; game.camera = 'cockpit'; return; }
  if (shot === 'end') {
    startSortie(8);
    Object.assign(game.plane, { x: -1050, y: 240, z: 7900, heading: 0.03, roll: 0.04, pitch: -0.03, speed: 71, score: 1480, ringsHit: 7, fuel: 38, time: 286, landed: true, verdict: 'GREASED IT — 54 fpm touchdown, Postmaster Atoll' });
    game.course.rings.forEach(r => { r.done = true; });
    return;
  }
  // play: mid-sortie chase, ring ahead, volcano + strip in frame
  startSortie(3);
  Object.assign(game.plane, { x: -140, y: 540, z: 2950, heading: 0.09, roll: -0.28, pitch: 0.05, speed: 112, score: 640, ringsHit: 2, time: 118, fuel: 88 });
  game.course.rings[0].done = game.course.rings[1].done = true;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const time = now / 1000;
  if (game.mode === 'title') drawTitle(time);
  else if (game.mode === 'refit') drawRefit(time);
  else if (game.mode === 'end') drawEnd(time);
  else {
    const sortie = SORTIES[game.sortieIdx], p = game.plane;
    if (!game.paused && !shot && !p.landed && !p.crashed) { stepFlight(p, sortie, input.poll(), game.refits, dt); checkRings(p); }
    drawSky(ctx, W, H, sortie, time);
    drawWorld(ctx, p, game.course, sortie, W, H, time);
    if (game.camera === 'cockpit') drawCockpit(ctx, p, W, H, time); else drawPlane(ctx, p, W, H, time);
    drawHud(ctx, p, sortie, game.course, W, H, game.refits, { cockpit: game.camera === 'cockpit' });
    if (game.message && now < game.msgUntil) {
      ctx.font = '800 19px system-ui'; const w = ctx.measureText(game.message).width + 40;
      ctx.fillStyle = 'rgba(8,12,22,.78)'; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, H - 64, w, 38, 10); ctx.fill();
      ctx.fillStyle = '#ffe9b0'; ctx.textAlign = 'center'; ctx.fillText(game.message, W / 2, H - 39);
    }
    if (game.paused) { ctx.fillStyle = '#fff'; ctx.font = '900 40px system-ui'; ctx.textAlign = 'center'; ctx.fillText('⏸ PAUSED — P to resume', W / 2, H / 2); }
    if (p.landed || p.crashed) drawRecorder(p, sortie);
    updateAudio(p, !p.landed && !p.crashed);
  }
  requestAnimationFrame(frame);
}
if (shot) poseShot();
document.getElementById('status').textContent = 'Ashfall Post loaded. Press Enter to fly.';
requestAnimationFrame(frame);
