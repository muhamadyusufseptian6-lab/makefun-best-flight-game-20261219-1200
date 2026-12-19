// World: deterministic volcano archipelago — islands, rings, strips, ash plume, storm fronts.
import { ISLANDS } from './config.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// Ring course for a sortie: a slalom climbing toward the destination strip.
export function buildCourse(sortie, seed) {
  const rnd = makeRng(seed * 7919 + sortie.id * 104729);
  const rings = [];
  let x = 0, y = 420;
  for (let i = 0; i < sortie.rings; i++) {
    x += (rnd() - 0.5) * 900; x = Math.max(-1300, Math.min(1300, x));
    y += (rnd() - 0.42) * 260; y = Math.max(240, Math.min(1150, y));
    rings.push({ x, y, z: 1500 + i * 1150, r: 95, done: false, id: i + 1 });
  }
  const dest = ISLANDS[sortie.id >= 8 ? 5 : 4]; // destination strip always ahead of the rings
  return { rings, dest, dropZone: { x: ISLANDS[1].x, z: ISLANDS[1].z, r: 260 } };
}

export function terrainHeight(x, z) {
  let h = 0;
  for (const isl of ISLANDS) {
    const d = Math.hypot(x - isl.x, z - isl.z);
    if (d < isl.r) {
      const t = 1 - d / isl.r;
      h = Math.max(h, (isl.volcano ? 780 : 130) * t * t);
    }
  }
  return h;
}

// Gust field: storm fronts are moving bands; returns lateral push + turbulence 0..1.
export function gustAt(sortie, time, z) {
  const front = Math.sin(time * 0.11 + z * 0.00035) * 0.5 + 0.5;
  const strength = sortie.wind * (0.45 + front);
  return { push: Math.sin(time * 0.9 + z * 0.001) * strength, turb: front * Math.min(1, sortie.wind / 18) };
}

export function inAshPlume(sortie, x, y, z) {
  if (!sortie.ash) return 0;
  const v = ISLANDS[3];
  const d = Math.hypot(x - (v.x + 500), z - v.z); // plume drifts east of the cone
  const core = Math.max(0, 1 - d / 900);
  return core * sortie.ash * (y > 500 ? 1 : 0.35);
}
