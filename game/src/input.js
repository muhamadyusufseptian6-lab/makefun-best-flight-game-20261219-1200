// Input: keyboard + mouse flight controls, one clear job.
export function makeInput(canvas, hooks) {
  const keys = new Set();
  const state = { roll: 0, pitch: 0, throttle: 0, mouseX: 0.5, mouseY: 0.5, mouseFly: false };
  addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) hooks.onKey(e.code);
    keys.add(e.code);
  });
  addEventListener('keyup', e => keys.delete(e.code));
  canvas.addEventListener('pointermove', e => {
    state.mouseX = e.clientX / innerWidth; state.mouseY = e.clientY / innerHeight;
  });
  canvas.addEventListener('pointerdown', e => { state.mouseFly = true; hooks.onClick(e.clientX / innerWidth, e.clientY / innerHeight); });
  addEventListener('pointerup', () => { state.mouseFly = false; });
  addEventListener('wheel', e => { state.throttlePulse = (state.throttlePulse || 0) - Math.sign(e.deltaY) * 0.16; }, { passive: true });

  state.poll = () => {
    const left = keys.has('KeyA') || keys.has('ArrowLeft'), right = keys.has('KeyD') || keys.has('ArrowRight');
    const up = keys.has('ArrowUp'), down = keys.has('ArrowDown');
    state.roll = (right ? 1 : 0) - (left ? 1 : 0);
    state.pitch = (up ? 1 : 0) - (down ? 1 : 0);
    if (state.mouseFly) { // hold mouse to steer: offset from centre = stick
      state.roll = Math.max(-1, Math.min(1, (state.mouseX - 0.5) * 2.6));
      state.pitch = Math.max(-1, Math.min(1, (0.5 - state.mouseY) * 2.2));
    }
    state.throttle = ((keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0)) + (state.throttlePulse || 0) * 3;
    state.throttlePulse = 0;
    return state;
  };
  return state;
}
export const CONTROLS = [
  ['W / S or wheel', 'throttle'], ['← → / A D', 'bank & turn'], ['↑ ↓', 'climb / dive'],
  ['Hold mouse', 'steer with stick'], ['F', 'flaps'], ['G', 'gear'], ['X', 'drop cargo'],
  ['C', 'chase ⇄ cockpit'], ['1–9', 'pick sortie'], ['P', 'pause'], ['R', 'restart sortie'],
];
