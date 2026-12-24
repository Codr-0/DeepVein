import { BACKPACKS, PICKAXES } from './data.js';

// =========================================================================
// 2. GAME STATE
// =========================================================================
export const state = {
  started: false,
  shopOpen: false,
  boughtThisVisit: false,
  gold: 0,
  pickTier: 0,
  ownedPicks: new Set([0]),
  packTier: 0,
  ownedPacks: new Set([0]),
  inv: {}, // key: `${oreId}|${sizeId}` -> count
  lampOn: false,
  lampHintShown: false,
  muted: false,
  currentZoneId: 0,
  holdingPack: false,
  packLift: 0,
  mouseDown: false,
  swingCooldown: 0,
  swingAnim: -1,
  swingType: 0,
  lastSwingType: -1,
  swingHitDone: false,
  deflectAnim: -1,
  deflectType: 0,
  shake: 0,
  bobPhase: 0,
  stepTimer: 0
};

export function getTotalOres() {
  let sum = 0;
  for (const k in state.inv) sum += state.inv[k] || 0;
  return sum;
}

export function getPackCap() {
  return BACKPACKS[state.packTier].cap;
}

export function getPick() {
  return PICKAXES[state.pickTier];
}

export const bramState = {
  lastBramLine: '',
  nodTimer: 0
};

export function pickRandomLine(pool) {
  if (!Array.isArray(pool)) return pool;
  if (pool.length === 1) return pool[0];
  let choice = pool[Math.floor(Math.random() * pool.length)];
  if (choice === bramState.lastBramLine) {
    choice = pool[(pool.indexOf(choice) + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length];
  }
  bramState.lastBramLine = choice;
  return choice;
}

export function sayBram(textOrPool) {
  const line = pickRandomLine(textOrPool);
  const el = document.getElementById('bram-line');
  const wrap = document.getElementById('bram-chat');
  if (el && wrap) {
    el.textContent = `"${line}"`;
    wrap.classList.remove('pulse');
    void wrap.offsetWidth;
    wrap.classList.add('pulse');
  }
}
