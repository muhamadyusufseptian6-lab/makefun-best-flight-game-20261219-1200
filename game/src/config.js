// ASHFALL POST — campaign data: 9 sorties, 18 refits, 20 feats, 3 storm fronts.
// One clear job: the numbers that sell the career on the title screen and HUD.

export const GAME_TITLE = 'ASHFALL POST';
export const GAME_SUBTITLE = 'bush-plane medicine runs over the volcano isles';

// System 1 — 9 sorties, each a different goal (rings / drop / medevac / storm / night).
export const SORTIES = [
  { id: 1, name: 'First Light Mail',   goal: 'rings',  rings: 4, wind: 4,  night: 0,   ash: 0,   brief: 'Thread 4 dawn rings, land at Tern Strip' },
  { id: 2, name: 'Clinic Drop',        goal: 'drop',   rings: 2, wind: 6,  night: 0,   ash: 0.2, brief: 'Drop medicine on the clinic cross (X)' },
  { id: 3, name: 'Lighthouse Relief',  goal: 'rings',  rings: 5, wind: 9,  night: 0.3, ash: 0.2, brief: '5 rings round the lighthouse rock' },
  { id: 4, name: 'Ash Plume Run',      goal: 'rings',  rings: 5, wind: 11, night: 0.2, ash: 1,   brief: 'Skirt the ash plume — it eats engines' },
  { id: 5, name: 'Night Medevac',      goal: 'drop',   rings: 3, wind: 8,  night: 1,   ash: 0.3, brief: 'Night drop: follow the lit rings down' },
  { id: 6, name: 'Squall Front',       goal: 'rings',  rings: 6, wind: 16, night: 0.4, ash: 0.4, brief: 'Storm front 1: gusts shove you sideways' },
  { id: 7, name: 'Dead-Stick Dawn',    goal: 'glide',  rings: 3, wind: 7,  night: 0.1, ash: 0.5, brief: 'Engine out at altitude — glide her home' },
  { id: 8, name: 'Typhoon Edge',       goal: 'drop',   rings: 4, wind: 20, night: 0.6, ash: 0.8, brief: 'Storm front 2: drop, then divert or push' },
  { id: 9, name: 'The Last Lantern',   goal: 'rings',  rings: 7, wind: 14, night: 0.8, ash: 1,   brief: 'Storm front 3: 7 rings, one lit strip' },
];

// System 2 — 18 refits: pick 1 of 3 between sorties, they stack for the season.
export const REFITS = [
  'Long-range tank (+40% fuel)', 'Ash filter (plume-proof engine)', 'STOL wing kit (slower stall)',
  'Reinforced floats (hard landings)', 'Turbocharger (+25 kt top speed)', 'Glass panel (gust warning)',
  'Cargo winch (bigger drop zone)', 'De-ice boots (no icing drag)', 'Feathering prop (better glide)',
  'Storm radar (front on minimap)', 'Night landing lights', 'Self-sealing tanks (leak-proof)',
  'Bigger rudder (crosswind bite)', 'Cabin heater (crew morale)', 'Spare magneto (restart odds)',
  'Balloon tires (rough strips)', 'Extra battery (night starts)', 'Lucky lantern (score +10%)',
];

// System 3 — 20 feats (achievements) checked by the flight recorder.
export const FEATS = [
  'Greased it (<60 fpm)', 'Ring streak x5', 'Dead-stick landing', 'Night owl', 'Ash dodger',
  'Crosswind crab', 'Fuel miser', 'Full season', 'No scratch', 'Clinic hero',
  'Lighthouse keeper', 'Storm rider', 'Low pass', 'Perfect drop', 'Three strips, one day',
  'Glide master', 'Tailwind surfer', 'First solo', 'Lantern lighter', 'Postmaster',
];

// System 4 — 6-part damage model (each part fails differently).
export const DAMAGE_PARTS = ['ENGINE', 'WING', 'TAIL', 'FLOATS', 'FUEL', 'RADIO'];

// System 5 — fuel planner: burn by throttle, headwind costs, divert-or-push call.
// System 6 — flight recorder: every sortie graded S/A/B/C with a landing report.
export const GRADE_BANDS = [[900, 'S'], [700, 'A'], [450, 'B'], [0, 'C']];

export const ISLANDS = [
  { name: 'Tern Strip',    x: 0,     z: 900,  r: 340, strip: true,  hue: 96 },
  { name: 'Clinic Cay',    x: -1500, z: 2600, r: 300, strip: false, hue: 130 },
  { name: 'Lighthouse Rock', x: 1400, z: 3400, r: 260, strip: false, hue: 80 },
  { name: 'Krakatau Kecil', x: -600, z: 5200, r: 620, strip: false, hue: 30, volcano: true },
  { name: 'Lantern Field', x: 900,   z: 6800, r: 380, strip: true,  hue: 110 },
  { name: 'Postmaster Atoll', x: -1100, z: 8600, r: 420, strip: true, hue: 140 },
];
