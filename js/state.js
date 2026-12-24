import { BACKPACKS, PICKAXES, ORES, MUTATIONS, SIZE_MODIFIERS, ORE_IDS } from './data.js';

// =========================================================================
// 2. GAME STATE (3-Part Inventory Keys, Pack Scroll, Player HP & Death)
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
  inv: {}, // key: `${oreId}|${sizeId}|${mutationId}` -> count
  lampOn: false,
  lampHintShown: false,
  muted: false,
  currentZoneId: 0,
  holdingPack: false,
  packLift: 0,
  packScroll: 0,
  packMaxScroll: 0,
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
  stepTimer: 0,
  // Player Health (hidden unless changed, then fades back out)
  hp: 100,
  maxHp: 100,
  hpDisplayTimer: 0,
  hpVisible: false,
  hitFlash: 0,
  invulnTimer: 0,
  dead: false,
  respawnNotice: false
};

export function makeInvKey(oreId, sizeId = 'normal', mutationId = 'none') {
  return `${oreId}|${sizeId}|${mutationId}`;
}

export function parseInvKey(key) {
  const parts = key.split('|');
  const oreId = parts[0];
  let sizeId = parts[1] || 'normal';
  if (sizeId === 'medium') sizeId = 'normal';
  const mutationId = parts[2] || 'none';
  return {
    oreId,
    sizeId: SIZE_MODIFIERS[sizeId] ? sizeId : 'normal',
    mutationId: MUTATIONS[mutationId] ? mutationId : 'none'
  };
}

export function getTotalOres() {
  let sum = 0;
  for (const k in state.inv) sum += state.inv[k] || 0;
  return sum;
}

export function getSortedInventoryEntries() {
  const list = [];
  for (const key in state.inv) {
    const count = state.inv[key];
    if (!count || count <= 0) continue;
    const { oreId, sizeId, mutationId } = parseInvKey(key);
    if (!ORES[oreId]) continue;
    list.push({
      key,
      oreId,
      sizeId,
      mutationId,
      count,
      ore: ORES[oreId],
      size: SIZE_MODIFIERS[sizeId],
      mutation: MUTATIONS[mutationId]
    });
  }
  list.sort((a, b) => {
    const tierDiff = ORE_IDS.indexOf(b.oreId) - ORE_IDS.indexOf(a.oreId);
    if (tierDiff !== 0) return tierDiff;
    const mutDiff = b.mutation.rank - a.mutation.rank;
    if (mutDiff !== 0) return mutDiff;
    return b.size.rank - a.size.rank;
  });
  return list;
}

export function getPackCap() {
  return BACKPACKS[state.packTier].cap;
}

export function getPick() {
  return PICKAXES[state.pickTier];
}

export function damagePlayer(amount) {
  if (state.dead || state.invulnTimer > 0 || amount <= 0) return false;
  state.hp = Math.max(0, state.hp - amount);
  state.hpDisplayTimer = 3.2;
  state.hpVisible = true;
  state.hitFlash = 0.28;
  state.invulnTimer = 0.68;
  state.shake = Math.min(0.24, state.shake + 0.08);
  if (state.hp <= 0) {
    state.dead = true;
    return true;
  }
  return false;
}

export function healPlayer(amount) {
  const prev = state.hp;
  state.hp = Math.min(state.maxHp, state.hp + amount);
  if (state.hp !== prev) {
    state.hpDisplayTimer = 2.6;
    state.hpVisible = true;
  }
}

export function resetPlayerHP() {
  state.hp = state.maxHp;
  state.dead = false;
  state.invulnTimer = 1.4;
  state.hitFlash = 0;
  state.hpDisplayTimer = 2.6;
  state.hpVisible = true;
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
