// Audio: synthesized engine, wind, ring chime and landing thump — no audio files.
let ctx = null, engineOsc = null, engineGain = null, windGain = null;

export function startAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 62;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0.0;
    engineOsc.connect(lp).connect(engineGain).connect(ctx.destination); engineOsc.start();
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buf.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const wind = ctx.createBufferSource(); wind.buffer = buf; wind.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700;
    windGain = ctx.createGain(); windGain.gain.value = 0.0;
    wind.connect(bp).connect(windGain).connect(ctx.destination); wind.start();
  } catch { ctx = null; }
}

export function updateAudio(p, flying) {
  if (!ctx) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(p.engineOn ? 52 + p.throttle * 74 : 30, t, 0.12);
  engineGain.gain.setTargetAtTime(flying && p.engineOn ? 0.028 + p.throttle * 0.05 : 0.0, t, 0.15);
  windGain.gain.setTargetAtTime(flying ? Math.min(0.09, p.speed / 2400) : 0.0, t, 0.2);
}

export function chime(good = true) {
  if (!ctx) return;
  const t = ctx.currentTime;
  [good ? 880 : 220, good ? 1318 : 174].forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.12, t + i * 0.11); g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.11 + 0.34);
    o.connect(g).connect(ctx.destination); o.start(t + i * 0.11); o.stop(t + i * 0.11 + 0.36);
  });
}
