import { state } from './state.js';
import { renderer, headlamp, player } from './scene.js';
import { cart } from './world/cave.js';
import { initAudio, setMasterMuted, playTone, sfxClick } from './audio.js';
import { closeShop } from './ui.js';
import { handleInteract, startCartDismount } from './interaction.js';
import { redrawPackScreen } from './viewmodel.js';

// =========================================================================
// 15. INPUT HANDLING (Pointer Lock + Drag Fallback + Pack Wheel Scroll)
// =========================================================================
export const keys = {};
let dragging = false, lastMX = 0, lastMY = 0;

document.getElementById('enter-btn').addEventListener('click', () => {
  state.started = true;
  initAudio();
  document.getElementById('start-screen').classList.add('hidden');
  if (renderer.domElement.requestPointerLock) {
    try { renderer.domElement.requestPointerLock(); } catch (e) {}
  }
});

window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyF'].includes(e.code)) {
    if (state.started && !state.shopOpen && !state.dead) e.preventDefault();
  }
  if (e.code === 'Escape' && state.shopOpen) { closeShop(); return; }
  keys[e.code] = true;
  if (!state.started || state.shopOpen || state.dead) return;

  if (e.code === 'KeyF') {
    if (!state.holdingPack) {
      state.holdingPack = true;
      redrawPackScreen();
    }
  }
  if (e.code === 'KeyH') {
    state.lampOn = !state.lampOn;
    headlamp.intensity = state.lampOn ? 2.8 : 0;
    const b = document.getElementById('lamp-badge');
    b.classList.toggle('active', state.lampOn);
    b.innerHTML = `<span class="badge-dot"></span>[H] LAMP ${state.lampOn ? 'ON' : 'OFF'}`;
    sfxClick();
  }
  if (e.code === 'KeyM') {
    state.muted = !state.muted;
    setMasterMuted(state.muted);
    const b = document.getElementById('audio-badge');
    b.classList.toggle('active', !state.muted);
    b.innerHTML = `<span class="badge-dot"></span>[M] ${state.muted ? 'MUTED' : 'AUDIO'}`;
  }
  if (e.code === 'KeyE') handleInteract();
  if (e.code === 'Space') {
    if (cart.mountState === 'riding') { startCartDismount(); }
    else if (cart.mountState === 'free' && player.grounded) {
      player.vy = 5.4;
      player.grounded = false;
    }
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
  if (e.code === 'KeyF') state.holdingPack = false;
});

window.addEventListener('wheel', (e) => {
  if (!state.started || state.shopOpen || state.dead || !state.holdingPack) return;
  e.preventDefault();
  const dir = Math.sign(e.deltaY);
  if (dir !== 0 && state.packMaxScroll > 0) {
    const next = Math.max(0, Math.min(state.packMaxScroll, state.packScroll + dir));
    if (next !== state.packScroll) {
      state.packScroll = next;
      redrawPackScreen();
      playTone(540 - dir * 50, 'sine', 0.03, 0.04, 420, 0);
    }
  }
}, { passive: false });

renderer.domElement.addEventListener('mousedown', (e) => {
  if (!state.started || state.shopOpen || state.dead) return;
  initAudio();
  if (e.button === 0) {
    state.mouseDown = true;
    if (!document.pointerLockElement) {
      dragging = true;
      lastMX = e.clientX;
      lastMY = e.clientY;
      try { renderer.domElement.requestPointerLock(); } catch (err) {}
    }
  }
});

window.addEventListener('mouseup', () => {
  state.mouseDown = false;
  dragging = false;
});

window.addEventListener('mousemove', (e) => {
  if (!state.started || state.shopOpen || state.dead) return;
  if (document.pointerLockElement === renderer.domElement) {
    player.yaw -= e.movementX * 0.0022;
    player.pitch = Math.max(-1.35, Math.min(1.25, player.pitch - e.movementY * 0.0022));
  } else if (dragging) {
    player.yaw -= (e.clientX - lastMX) * 0.004;
    player.pitch = Math.max(-1.35, Math.min(1.25, player.pitch - (e.clientY - lastMY) * 0.004));
    lastMX = e.clientX;
    lastMY = e.clientY;
  }
});

window.addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  state.mouseDown = false;
  state.holdingPack = false;
  dragging = false;
});
