import { state } from './state.js';

// =========================================================================
// 13. DEPTH-REACTIVE WEB AUDIO + REVERB + COMPRESSOR + CART & CLANG SFX
// =========================================================================
let audioCtx = null, masterGain = null, compressor = null, reverbSend = null;
let windFilter = null, windGain = null, droneGain = null, emberGain = null;
let cartRollFilter = null, cartRollGain = null;
let noiseBuf = null;

function makeImpulseResponse(ctx, duration = 2.8, decay = 2.4) {
  const len = Math.floor(ctx.sampleRate * duration);
  const imp = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = imp.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
  }
  return imp;
}

export function initAudio() {
  if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audioCtx = new AC();

  compressor = audioCtx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-8, audioCtx.currentTime);
  compressor.knee.setValueAtTime(12, audioCtx.currentTime);
  compressor.ratio.setValueAtTime(6, audioCtx.currentTime);
  compressor.connect(audioCtx.destination);

  masterGain = audioCtx.createGain();
  masterGain.gain.value = state.muted ? 0 : 0.65;
  masterGain.connect(compressor);

  const convolver = audioCtx.createConvolver();
  convolver.buffer = makeImpulseResponse(audioCtx, 2.8, 2.4);
  reverbSend = audioCtx.createGain();
  reverbSend.gain.value = 0.08;
  reverbSend.connect(convolver);
  convolver.connect(masterGain);

  const bufSize = audioCtx.sampleRate * 3;
  noiseBuf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < bufSize; i++) {
    const white = Math.random() * 2 - 1;
    data[i] = (last + 0.03 * white) / 1.03;
    last = data[i];
    data[i] *= 2.4;
  }

  const windSrc = audioCtx.createBufferSource();
  windSrc.buffer = noiseBuf; windSrc.loop = true;
  windFilter = audioCtx.createBiquadFilter();
  windFilter.type = 'bandpass'; windFilter.frequency.value = 460; windFilter.Q.value = 1.9;
  windGain = audioCtx.createGain(); windGain.gain.value = 0.30;

  const lfo = audioCtx.createOscillator();
  const lfoGain = audioCtx.createGain();
  lfo.frequency.value = 0.14; lfoGain.gain.value = 75;
  lfo.connect(lfoGain); lfoGain.connect(windFilter.frequency);
  lfo.start();
  windSrc.connect(windFilter); windFilter.connect(windGain);
  windGain.connect(masterGain);
  windGain.connect(reverbSend);
  windSrc.start();

  const droneSrc = audioCtx.createBufferSource();
  droneSrc.buffer = noiseBuf; droneSrc.loop = true;
  const droneLP = audioCtx.createBiquadFilter();
  droneLP.type = 'lowpass'; droneLP.frequency.value = 82;
  const hum = audioCtx.createOscillator(); hum.type = 'sine'; hum.frequency.value = 58;
  const humG = audioCtx.createGain(); humG.gain.value = 0.08;
  droneGain = audioCtx.createGain(); droneGain.gain.value = 0.0;
  droneSrc.connect(droneLP); droneLP.connect(droneGain);
  hum.connect(humG); humG.connect(droneGain);
  droneGain.connect(masterGain);
  droneSrc.start(); hum.start();

  const embSrc = audioCtx.createBufferSource();
  embSrc.buffer = noiseBuf; embSrc.loop = true;
  const embLP = audioCtx.createBiquadFilter(); embLP.type = 'lowpass'; embLP.frequency.value = 110;
  emberGain = audioCtx.createGain(); emberGain.gain.value = 0.0;
  embSrc.connect(embLP); embLP.connect(emberGain); emberGain.connect(masterGain);
  embSrc.start();

  const rollSrc = audioCtx.createBufferSource();
  rollSrc.buffer = noiseBuf; rollSrc.loop = true;
  cartRollFilter = audioCtx.createBiquadFilter();
  cartRollFilter.type = 'bandpass'; cartRollFilter.frequency.value = 120; cartRollFilter.Q.value = 1.6;
  cartRollGain = audioCtx.createGain(); cartRollGain.gain.value = 0.0;
  rollSrc.connect(cartRollFilter); cartRollFilter.connect(cartRollGain);
  cartRollGain.connect(masterGain);
  rollSrc.start();
}

export function setMasterMuted(muted) {
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.65;
}

export function updateCartRollAudio(rolling) {
  if (cartRollGain && audioCtx) {
    cartRollGain.gain.setTargetAtTime(rolling * 0.24, audioCtx.currentTime, 0.08);
    cartRollFilter.frequency.setTargetAtTime(100 + rolling * 260, audioCtx.currentTime, 0.08);
  }
}

export function playTone(freq, type, dur, vol, slideTo, wet = 0.25) {
  if (!audioCtx || state.muted) return;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, audioCtx.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + dur);
  g.gain.setValueAtTime(vol, audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
  o.connect(g); g.connect(masterGain);
  if (reverbSend && wet > 0) {
    const wg = audioCtx.createGain(); wg.gain.value = wet;
    g.connect(wg); wg.connect(reverbSend);
  }
  o.start(); o.stop(audioCtx.currentTime + dur);
}

export function playFootstep(inCave) {
  if (!audioCtx || !noiseBuf || state.muted) return;
  const src = audioCtx.createBufferSource(); src.buffer = noiseBuf;
  const f = audioCtx.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = inCave ? (320 + Math.random() * 140) : (680 + Math.random() * 180);
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(inCave ? 0.09 : 0.06, audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.09);
  src.connect(f); f.connect(g); g.connect(masterGain);
  if (inCave && reverbSend) g.connect(reverbSend);
  src.start(audioCtx.currentTime, Math.random() * 1.5, 0.1);
}

export const sfxSwing = (swingType = 0) => {
  const f0 = swingType === 0 ? 190 : (swingType === 1 ? 220 : 175);
  playTone(f0, 'triangle', 0.11, 0.09, 68, 0.22);
};
export const sfxHit    = (crit) => { playTone(crit ? 520 : 190, crit ? 'triangle' : 'square', crit ? 0.18 : 0.07, crit ? 0.22 : 0.09, crit ? 880 : 65, 0.45); if (crit) playTone(1040, 'sine', 0.28, 0.16, 1320, 0.55); };
export const sfxBreak  = () => { playTone(120, 'sawtooth', 0.26, 0.2, 38, 0.65); playTone(260, 'triangle', 0.18, 0.12, 90, 0.55); };
export const sfxPickup = () => playTone(620, 'sine', 0.11, 0.15, 980, 0.35);
export const sfxClick  = () => playTone(820, 'square', 0.04, 0.08, 300, 0.1);
export const sfxCoin   = () => { playTone(920, 'sine', 0.12, 0.16, 1380, 0.2); setTimeout(() => playTone(1380, 'sine', 0.16, 0.14, 1760, 0.2), 65); };
export const sfxFull   = () => playTone(160, 'sawtooth', 0.15, 0.14, 95, 0.2);
export const sfxCartHop = () => playTone(140, 'triangle', 0.12, 0.14, 72, 0.28);

// Loud layered metallic CLANG! when pickaxe deflects off an unbreakable ore
export function sfxDeflect() {
  if (!audioCtx || state.muted) return;
  // 1. Sharp high-frequency impact noise transient
  if (noiseBuf) {
    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2600;
    bp.Q.value = 1.8;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.42, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.07);
    src.connect(bp); bp.connect(g); g.connect(masterGain);
    if (reverbSend) {
      const wg = audioCtx.createGain(); wg.gain.value = 0.9;
      g.connect(wg); wg.connect(reverbSend);
    }
    src.start(audioCtx.currentTime, 0, 0.09);
  }

  // 2. Punchy mid-body metallic smack
  playTone(460, 'triangle', 0.18, 0.32, 310, 0.75);

  // 3. Five bright inharmonic ringing steel partials with full cavern echo
  const partials = [
    { freq: 840,  type: 'triangle', dur: 0.95, vol: 0.24 },
    { freq: 1345, type: 'sawtooth', dur: 0.80, vol: 0.18 },
    { freq: 2065, type: 'sine',     dur: 0.68, vol: 0.13 },
    { freq: 2890, type: 'triangle', dur: 0.54, vol: 0.09 },
    { freq: 3610, type: 'sine',     dur: 0.42, vol: 0.06 }
  ];
  partials.forEach(p => {
    playTone(p.freq, p.type, p.dur, p.vol, p.freq * 0.985, 1.0);
  });

  // 4. Quick secondary recoil ring ~65ms later
  setTimeout(() => {
    if (!audioCtx || state.muted) return;
    playTone(1420, 'sine', 0.24, 0.08, 1390, 0.8);
    playTone(2180, 'sine', 0.24, 0.05, 2140, 0.8);
  }, 65);
}

export function sfxStopperHit(speed) {
  if (!audioCtx || state.muted || speed <= 0.35) return;
  if (speed < 5) {
    playTone(150, 'triangle', 0.09, 0.10, 85, 0.18);
    playTone(680, 'square', 0.03, 0.04, 420, 0.1);
  } else if (speed < 12) {
    playTone(110, 'triangle', 0.16, 0.22, 42, 0.45);
    playTone(290, 'sawtooth', 0.24, 0.12, 240, 0.55);
    playTone(510, 'triangle', 0.22, 0.10, 440, 0.55);
  } else {
    const k = Math.min(1.3, 0.75 + speed / 35);
    playTone(92, 'sine', 0.36, 0.34 * k, 32, 0.85);
    [420, 690, 1090, 1480].forEach((freq, i) => {
      playTone(freq, i % 2 === 0 ? 'triangle' : 'sawtooth', 0.85, (0.14 / (i * 0.45 + 1)) * k, freq * 0.96, 1.0);
    });
    if (noiseBuf) {
      const src = audioCtx.createBufferSource(); src.buffer = noiseBuf;
      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 1150; bp.Q.value = 2.4;
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.28 * k, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.16);
      src.connect(bp); bp.connect(g); g.connect(masterGain);
      if (reverbSend) g.connect(reverbSend);
      src.start(audioCtx.currentTime, 0, 0.18);
    }
  }
}

let ambientTimer = 2.5;
export function updateAmbientAudio(dt, z) {
  if (!audioCtx || state.muted || !windFilter) return;
  const depth = Math.max(0, Math.min(1, (8 - z) / 368));
  windFilter.frequency.setTargetAtTime(460 - depth * 375, audioCtx.currentTime, 0.25);
  windGain.gain.setTargetAtTime(0.30 * (1 - depth * 0.72), audioCtx.currentTime, 0.25);
  droneGain.gain.setTargetAtTime(depth * 0.52, audioCtx.currentTime, 0.3);
  reverbSend.gain.setTargetAtTime(0.06 + depth * 0.85, audioCtx.currentTime, 0.3);
  const magma = Math.max(0, Math.min(1, (-260 - z) / 60));
  emberGain.gain.setTargetAtTime(magma * 0.32, audioCtx.currentTime, 0.4);

  ambientTimer -= dt;
  if (ambientTimer <= 0) {
    ambientTimer = 2.2 + Math.random() * 4.0;
    if (z < 6) {
      const f = 920 + Math.random() * 680;
      playTone(f, 'sine', 0.08, 0.045, f * 0.55, 0.95);
    } else {
      playTone(1850 + Math.random() * 400, 'sine', 0.09, 0.02, 2350, 0.1);
    }
  }
}
