// =========================================================================
// 1. DATA DEFINITIONS (22 Ores, Mutations, Modifiers, 14 Picks, 12 Packs, 17 Zones)
// =========================================================================
export const CAVE_START_Z = 8;

export const ORES = {
  coal:      { id: 'coal',      name: 'Coal',             color: 0xff6b2b, hex: '#ff6b2b', hp: 25,    val: 4,     emissive: 0.72, hardness: 2 },
  copper:    { id: 'copper',    name: 'Copper',           color: 0xff9248, hex: '#ff9248', hp: 42,    val: 7,     emissive: 0.88, hardness: 3 },
  tin:       { id: 'tin',       name: 'Tin',              color: 0xc2ccd6, hex: '#c2ccd6', hp: 62,    val: 11,    emissive: 0.82, hardness: 4 },
  iron:      { id: 'iron',      name: 'Iron',             color: 0x8cc8ff, hex: '#8cc8ff', hp: 115,   val: 17,    emissive: 0.94, hardness: 6 },
  quartz:    { id: 'quartz',    name: 'Quartz',           color: 0xf0f4ff, hex: '#f0f4ff', hp: 145,   val: 24,    emissive: 1.05, hardness: 7 },
  emerald:   { id: 'emerald',   name: 'Emerald',          color: 0x35ff8d, hex: '#35ff8d', hp: 215,   val: 35,    emissive: 1.18, hardness: 9 },
  silver:    { id: 'silver',    name: 'Silver',           color: 0xdce6f2, hex: '#dce6f2', hp: 280,   val: 48,    emissive: 1.12, hardness: 11 },
  sapphire:  { id: 'sapphire',  name: 'Sapphire',         color: 0x2d8cff, hex: '#2d8cff', hp: 420,   val: 68,    emissive: 1.24, hardness: 14 },
  jade:      { id: 'jade',      name: 'Jade',             color: 0x28e69a, hex: '#28e69a', hp: 560,   val: 94,    emissive: 1.22, hardness: 17 },
  cobalt:    { id: 'cobalt',    name: 'Cobalt',           color: 0x38f2ff, hex: '#38f2ff', hp: 820,   val: 130,   emissive: 1.30, hardness: 21 },
  titanium:  { id: 'titanium',  name: 'Titanium',         color: 0x99b3cc, hex: '#99b3cc', hp: 1100,  val: 180,   emissive: 1.18, hardness: 26 },
  amethyst:  { id: 'amethyst',  name: 'Amethyst',         color: 0xc26bff, hex: '#c26bff', hp: 1650,  val: 255,   emissive: 1.35, hardness: 32 },
  topaz:     { id: 'topaz',     name: 'Topaz',            color: 0xffb338, hex: '#ffb338', hp: 2250,  val: 350,   emissive: 1.36, hardness: 38 },
  ruby:      { id: 'ruby',      name: 'Ruby',             color: 0xff3355, hex: '#ff3355', hp: 3200,  val: 480,   emissive: 1.42, hardness: 46 },
  obsidian:  { id: 'obsidian',  name: 'Obsidian',         color: 0x7d5cff, hex: '#7d5cff', hp: 4400,  val: 660,   emissive: 1.32, hardness: 55 },
  gold:      { id: 'gold',      name: 'Gold',             color: 0xffcc33, hex: '#ffcc33', hp: 6400,  val: 920,   emissive: 1.48, hardness: 66 },
  opal:      { id: 'opal',      name: 'Opal',             color: 0x9cf5e6, hex: '#9cf5e6', hp: 8800,  val: 1280,  emissive: 1.52, hardness: 78 },
  mithril:   { id: 'mithril',   name: 'Mithril',          color: 0x7ce8ff, hex: '#7ce8ff', hp: 12500, val: 1780,  emissive: 1.58, hardness: 92 },
  sunstone:  { id: 'sunstone',  name: 'Sunstone Diamond', color: 0xe6fbff, hex: '#e6fbff', hp: 17200, val: 2500,  emissive: 1.75, hardness: 110 },
  aetherite: { id: 'aetherite', name: 'Aetherite',        color: 0xb080ff, hex: '#b080ff', hp: 24000, val: 3500,  emissive: 1.82, hardness: 130 },
  voidstone: { id: 'voidstone', name: 'Voidstone',        color: 0xff5ce1, hex: '#ff5ce1', hp: 42000, val: 5200,  emissive: 1.90, hardness: 155 },
  starcore:  { id: 'starcore',  name: 'Starcore',         color: 0xfff5a8, hex: '#fff5a8', hp: 72000, val: 8000,  emissive: 2.05, hardness: 185 }
};

export const ORE_IDS = Object.keys(ORES);

// Value rank order: Rust (negative) < None < Silver < Gold < Diamond < Crystal
export const MUTATION_ORDER = ['rust', 'none', 'silver', 'gold', 'diamond', 'crystal'];

export const MUTATIONS = {
  rust: {
    id: 'rust',
    label: 'Rust Plated',
    rank: 0,
    mult: 0.60,
    color: 0x8f4a24,
    hex: '#b06438',
    haloColor: 0x6e3116,
    emissive: 0.25,
    roughness: 0.96,
    metalness: 0.12,
    cssClass: 'mut-rust',
    weight: 10
  },
  none: {
    id: 'none',
    label: '',
    rank: 1,
    mult: 1.00,
    color: 0xffffff,
    hex: '#dcd5c9',
    haloColor: 0x000000,
    emissive: 0,
    roughness: 0.20,
    metalness: 0.22,
    cssClass: 'mut-none',
    weight: 66
  },
  silver: {
    id: 'silver',
    label: 'Silver Plated',
    rank: 2,
    mult: 1.65,
    color: 0xdce4ee,
    hex: '#e4ecf5',
    haloColor: 0xc2d1e5,
    emissive: 0.65,
    roughness: 0.18,
    metalness: 0.88,
    cssClass: 'mut-silver',
    weight: 11.5
  },
  gold: {
    id: 'gold',
    label: 'Gold Plated',
    rank: 3,
    mult: 2.60,
    color: 0xffd24c,
    hex: '#ffd966',
    haloColor: 0xffb833,
    emissive: 0.95,
    roughness: 0.16,
    metalness: 0.92,
    cssClass: 'mut-gold',
    weight: 7.0
  },
  diamond: {
    id: 'diamond',
    label: 'Diamond Plated',
    rank: 4,
    mult: 4.00,
    color: 0xbaf6ff,
    hex: '#9ff4ff',
    haloColor: 0x6be8ff,
    emissive: 1.35,
    roughness: 0.08,
    metalness: 0.62,
    cssClass: 'mut-diamond',
    weight: 3.7
  },
  crystal: {
    id: 'crystal',
    label: 'Crystal Plated',
    rank: 5,
    mult: 6.50,
    color: 0xffa6ff,
    hex: '#f59eff',
    haloColor: 0xca70ff,
    emissive: 1.75,
    roughness: 0.06,
    metalness: 0.45,
    cssClass: 'mut-crystal',
    weight: 1.8
  }
};

// Spawn modifiers: Small (nerfs drops & value), Normal (baseline), Large (drops more & boosts value)
export const SIZE_ORDER = ['small', 'normal', 'large'];

export const SIZE_MODIFIERS = {
  small:  { id: 'small',  label: 'Small',  rank: 0, mult: 0.80, nodeScale: 0.72, dropScale: 0.72, hpMult: 0.75, dropMin: 1, dropMax: 2, cssClass: 'sz-small',  weight: 26 },
  normal: { id: 'normal', label: 'Normal', rank: 1, mult: 1.00, nodeScale: 1.00, dropScale: 1.00, hpMult: 1.00, dropMin: 3, dropMax: 5, cssClass: 'sz-normal', weight: 54 },
  large:  { id: 'large',  label: 'Large',  rank: 2, mult: 1.45, nodeScale: 1.38, dropScale: 1.38, hpMult: 1.45, dropMin: 6, dropMax: 9, cssClass: 'sz-large',  weight: 20 }
};

// Alias kept for convenience across modules
export const DROP_SIZES = SIZE_MODIFIERS;

export function rollMutation(zoneId = 1) {
  const depthBonus = Math.min(1.6, 1 + (zoneId - 1) * 0.045);
  const pool = [
    { id: 'rust',    w: MUTATIONS.rust.weight },
    { id: 'none',    w: Math.max(42, MUTATIONS.none.weight - zoneId * 1.1) },
    { id: 'silver',  w: MUTATIONS.silver.weight * (0.95 + depthBonus * 0.15) },
    { id: 'gold',    w: MUTATIONS.gold.weight * depthBonus },
    { id: 'diamond', w: MUTATIONS.diamond.weight * (depthBonus * 1.1) },
    { id: 'crystal', w: MUTATIONS.crystal.weight * (depthBonus * 1.2) }
  ];
  const total = pool.reduce((s, e) => s + e.w, 0);
  let r = Math.random() * total;
  for (const e of pool) {
    r -= e.w;
    if (r <= 0) return e.id;
  }
  return 'none';
}

export function rollSizeModifier() {
  const total = SIZE_MODIFIERS.small.weight + SIZE_MODIFIERS.normal.weight + SIZE_MODIFIERS.large.weight;
  let r = Math.random() * total;
  for (const id of SIZE_ORDER) {
    r -= SIZE_MODIFIERS[id].weight;
    if (r <= 0) return id;
  }
  return 'normal';
}

export function getOreTotalMultiplier(sizeId = 'normal', mutationId = 'none') {
  const sz = SIZE_MODIFIERS[sizeId] || SIZE_MODIFIERS.normal;
  const mut = MUTATIONS[mutationId] || MUTATIONS.none;
  return sz.mult * mut.mult;
}

export function getOreUnitValue(oreId, sizeId = 'normal', mutationId = 'none') {
  const ore = ORES[oreId];
  if (!ore) return 1;
  return Math.max(1, Math.round(ore.val * getOreTotalMultiplier(sizeId, mutationId)));
}

export function formatOreItemName(oreId, sizeId = 'normal', mutationId = 'none') {
  const ore = ORES[oreId];
  const sz = SIZE_MODIFIERS[sizeId] || SIZE_MODIFIERS.normal;
  const mut = MUTATIONS[mutationId] || MUTATIONS.none;
  const parts = [];
  if (sz.id !== 'normal') parts.push(sz.label);
  parts.push(ore ? ore.name : oreId);
  if (mut.id !== 'none') parts.push(mut.label);
  return parts.join(' ');
}

export function getPickBreakLabel(pick) {
  const bp = typeof pick === 'object' ? pick.breakPower : (PICKAXES[pick]?.breakPower ?? 0);
  return `Break Power: ${bp}`;
}

export const PICKAXES = [
  { id: 0,  name: 'Rusty Iron Pick',      cost: 0,      breakPower: 4,   minD: 6,     maxD: 9,     crit: 0.10, mult: 2.0, speed: 1.00, head: 0x6b6764, handle: 0x5c3c24, gem: 0x8a7d6d, glow: 0.15 },
  { id: 1,  name: 'Forged Steel Pick',    cost: 45,     breakPower: 7,   minD: 15,    maxD: 21,    crit: 0.13, mult: 2.1, speed: 1.06, head: 0xaab4be, handle: 0x4b321e, gem: 0x8cc8ff, glow: 0.35 },
  { id: 2,  name: 'Copper-Core Pick',     cost: 150,    breakPower: 11,  minD: 32,    maxD: 44,    crit: 0.16, mult: 2.2, speed: 1.12, head: 0xd47d42, handle: 0x3b2a20, gem: 0xff9248, glow: 0.55 },
  { id: 3,  name: 'Silver-Edge Pick',     cost: 420,    breakPower: 17,  minD: 65,    maxD: 88,    crit: 0.19, mult: 2.3, speed: 1.18, head: 0xd4dce6, handle: 0x2c303a, gem: 0x2d8cff, glow: 0.72 },
  { id: 4,  name: 'Cobalt Excavator',     cost: 1150,   breakPower: 26,  minD: 135,   maxD: 180,   crit: 0.22, mult: 2.4, speed: 1.24, head: 0x2c6eb5, handle: 0x262933, gem: 0x38f2ff, glow: 0.90 },
  { id: 5,  name: 'Amethyst Resonator',   cost: 2800,   breakPower: 38,  minD: 270,   maxD: 360,   crit: 0.25, mult: 2.5, speed: 1.30, head: 0x8b46c4, handle: 0x1e1824, gem: 0xd68cff, glow: 1.08 },
  { id: 6,  name: 'Obsidian Breaker',     cost: 6800,   breakPower: 55,  minD: 520,   maxD: 690,   crit: 0.28, mult: 2.6, speed: 1.36, head: 0x23222a, handle: 0x3b1f1c, gem: 0xff5533, glow: 1.25 },
  { id: 7,  name: 'Gilded Trencher',      cost: 15500,  breakPower: 78,  minD: 1020,  maxD: 1360,  crit: 0.31, mult: 2.8, speed: 1.42, head: 0xe6b635, handle: 0x302418, gem: 0xffe46b, glow: 1.38 },
  { id: 8,  name: 'Mithril Sovereign',    cost: 34000,  breakPower: 110, minD: 2000,  maxD: 2650,  crit: 0.34, mult: 2.9, speed: 1.48, head: 0x9cf0ff, handle: 0x243140, gem: 0xe6fbff, glow: 1.50 },
  { id: 9,  name: 'Aether Cleaver',       cost: 72000,  breakPower: 135, minD: 3800,  maxD: 5000,  crit: 0.37, mult: 3.0, speed: 1.54, head: 0x8858e6, handle: 0x1d162e, gem: 0xc299ff, glow: 1.62 },
  { id: 10, name: 'Void-Bite Crusher',    cost: 145000, breakPower: 160, minD: 6800,  maxD: 9000,  crit: 0.40, mult: 3.2, speed: 1.60, head: 0x3a1c42, handle: 0x19121e, gem: 0xff5ce1, glow: 1.75 },
  { id: 11, name: 'Starforged Halberd',   cost: 280000, breakPower: 190, minD: 11800, maxD: 15500, crit: 0.43, mult: 3.4, speed: 1.66, head: 0xfff0b3, handle: 0x2c2433, gem: 0xfff7b8, glow: 1.88 },
  { id: 12, name: 'Nova Seismic Pick',    cost: 520000, breakPower: 215, minD: 20500, maxD: 27000, crit: 0.46, mult: 3.6, speed: 1.74, head: 0x62f2ff, handle: 0x1d2638, gem: 0xffa8f5, glow: 2.00 },
  { id: 13, name: 'Astral Worldbreaker',  cost: 950000, breakPower: 250, minD: 36000, maxD: 48000, crit: 0.50, mult: 4.0, speed: 1.85, head: 0xf7fbff, handle: 0x261f38, gem: 0xffe875, glow: 2.20 }
];

export const BACKPACKS = [
  { id: 0,  name: 'Canvas Satchel',      cost: 0,      cap: 25,   body: 0x6e5a42, trim: 0x3f2d1d, accent: 0xc29b61 },
  { id: 1,  name: "Miner's Rucksack",    cost: 55,     cap: 50,   body: 0x5c4632, trim: 0x2b2119, accent: 0xe0a84b },
  { id: 2,  name: 'Reinforced Pack',     cost: 190,    cap: 100,  body: 0x45505c, trim: 0x24282e, accent: 0x8cc8ff },
  { id: 3,  name: 'Riveted Field Pack',  cost: 540,    cap: 175,  body: 0x3f544e, trim: 0x202c28, accent: 0x35ff8d },
  { id: 4,  name: 'Heavy Alloy Frame',   cost: 1450,   cap: 300,  body: 0x2f4863, trim: 0x1b242e, accent: 0x38f2ff },
  { id: 5,  name: 'Quarrier Rig',        cost: 3600,   cap: 500,  body: 0x4b2f5c, trim: 0x1f1426, accent: 0xc26bff },
  { id: 6,  name: 'Vault Expediter',     cost: 8800,   cap: 850,  body: 0x5c2b35, trim: 0x281217, accent: 0xff4f6d },
  { id: 7,  name: 'Gilded Cargo Hauler', cost: 21000,  cap: 1400, body: 0x594420, trim: 0x2c200e, accent: 0xffd24c },
  { id: 8,  name: 'Mithril Satchel',     cost: 48000,  cap: 2250, body: 0x284d59, trim: 0x14272e, accent: 0x7ce8ff },
  { id: 9,  name: 'Aether Container',    cost: 108000, cap: 3500, body: 0x33224d, trim: 0x191026, accent: 0xb080ff },
  { id: 10, name: 'Void-Weave Pack',     cost: 240000, cap: 5500, body: 0x1c1d24, trim: 0x3d2f18, accent: 0xff5ce1 },
  { id: 11, name: 'Astral Infinite Rig', cost: 520000, cap: 8000, body: 0x1c2138, trim: 0x594722, accent: 0xfff3a1 }
];

// 17 Zones: Zone 0 outdoor + 16 cave zones alternating tight mazes & large pillared caverns
export const ZONES = [
  { id: 0,  name: 'Whispering Clearing', zMin: 8,    zMax: 48,   hwMin: 19.5, hwMax: 19.5, ceilExtra: 0.0,  hasWall: false, wallHardness: 0,   wallHp: 0,     oreCount: 0,  hasEnemies: false, enemyTier: 0, enemyCount: 0, fog: 0x3a2a24, fogD: 0.011, suggest: 'Surface Trail & Den',              ores: [],                                  tint: 0xffc685, hemiTop: 0xffcba0, hemiBot: 0x323b26 },
  { id: 1,  name: 'Shallow Slate',       zMin: -36,  zMax: 8,    hwMin: 6.2,  hwMax: 11.5, ceilExtra: 0.0,  hasWall: false, wallHardness: 0,   wallHp: 0,     oreCount: 11, hasEnemies: false, enemyTier: 0, enemyCount: 0, fog: 0x1d1715, fogD: 0.022, suggest: 'Coal · Copper',                    ores: ['coal', 'copper'],                  tint: 0xffa459, hemiTop: 0x997054, hemiBot: 0x1e1a18 },
  { id: 2,  name: 'Shatter Maze',        zMin: -86,  zMax: -36,  hwMin: 5.4,  hwMax: 8.6,  ceilExtra: -0.4, hasWall: false, wallHardness: 0,   wallHp: 0,     oreCount: 12, hasEnemies: true,  enemyTier: 1, enemyCount: 2, fog: 0x1a1617, fogD: 0.024, suggest: 'Coal · Copper · Tin',              ores: ['coal', 'copper', 'tin'],           tint: 0xffb36b, hemiTop: 0x8a6d56, hemiBot: 0x1c181a },
  { id: 3,  name: 'Timber Drift',        zMin: -134, zMax: -86,  hwMin: 7.8,  hwMax: 14.8, ceilExtra: 1.2,  hasWall: true,  wallHardness: 4,   wallHp: 120,   oreCount: 14, hasEnemies: true,  enemyTier: 1, enemyCount: 3, fog: 0x18171a, fogD: 0.024, suggest: 'Copper · Tin · Iron',              ores: ['copper', 'tin', 'iron'],           tint: 0xffc278, hemiTop: 0x8a7052, hemiBot: 0x1a1920 },
  { id: 4,  name: 'Quartz Labyrinth',    zMin: -186, zMax: -134, hwMin: 5.4,  hwMax: 9.4,  ceilExtra: 0.2,  hasWall: true,  wallHardness: 6,   wallHp: 220,   oreCount: 13, hasEnemies: true,  enemyTier: 2, enemyCount: 3, fog: 0x1a1b20, fogD: 0.025, suggest: 'Iron · Quartz',                    ores: ['iron', 'quartz'],                  tint: 0xdbe6ff, hemiTop: 0x7b859c, hemiBot: 0x181a22 },
  { id: 5,  name: 'Lantern Gallery',     zMin: -242, zMax: -186, hwMin: 9.5,  hwMax: 16.5, ceilExtra: 2.2,  hasWall: true,  wallHardness: 9,   wallHp: 360,   oreCount: 15, hasEnemies: true,  enemyTier: 2, enemyCount: 4, fog: 0x111a18, fogD: 0.024, suggest: 'Quartz · Emerald',                 ores: ['quartz', 'emerald'],               tint: 0x56f09e, hemiTop: 0x5ea683, hemiBot: 0x121d1a },
  { id: 6,  name: 'Silver Warrens',      zMin: -290, zMax: -242, hwMin: 5.4,  hwMax: 8.8,  ceilExtra: 0.0,  hasWall: true,  wallHardness: 11,  wallHp: 560,   oreCount: 13, hasEnemies: true,  enemyTier: 3, enemyCount: 3, fog: 0x14171c, fogD: 0.025, suggest: 'Emerald · Silver',                 ores: ['emerald', 'silver'],               tint: 0xc9d7ea, hemiTop: 0x7c8ca3, hemiBot: 0x141820 },
  { id: 7,  name: 'Flooded Basalt',      zMin: -348, zMax: -290, hwMin: 9.2,  hwMax: 16.8, ceilExtra: 2.0,  hasWall: true,  wallHardness: 14,  wallHp: 840,   oreCount: 15, hasEnemies: true,  enemyTier: 3, enemyCount: 4, fog: 0x0f1822, fogD: 0.024, suggest: 'Silver · Sapphire',                ores: ['silver', 'sapphire'],              tint: 0x4cc9ff, hemiTop: 0x4e8eb0, hemiBot: 0x101c28 },
  { id: 8,  name: 'Jade Hollows',        zMin: -394, zMax: -348, hwMin: 5.8,  hwMax: 11.0, ceilExtra: 0.8,  hasWall: true,  wallHardness: 17,  wallHp: 1250,  oreCount: 14, hasEnemies: true,  enemyTier: 4, enemyCount: 3, fog: 0x0d1c17, fogD: 0.025, suggest: 'Sapphire · Jade',                  ores: ['sapphire', 'jade'],                tint: 0x4dff9e, hemiTop: 0x4ca17b, hemiBot: 0x0f1f1a },
  { id: 9,  name: 'Azure Grotto',        zMin: -452, zMax: -394, hwMin: 10.2, hwMax: 17.5, ceilExtra: 2.6,  hasWall: true,  wallHardness: 21,  wallHp: 1850,  oreCount: 16, hasEnemies: true,  enemyTier: 4, enemyCount: 4, fog: 0x0a162b, fogD: 0.024, suggest: 'Jade · Cobalt',                    ores: ['jade', 'cobalt'],                  tint: 0x389eff, hemiTop: 0x417cc4, hemiBot: 0x0c182c },
  { id: 10, name: 'Ironclad Tunnels',    zMin: -498, zMax: -452, hwMin: 5.4,  hwMax: 8.6,  ceilExtra: 0.0,  hasWall: true,  wallHardness: 26,  wallHp: 2650,  oreCount: 13, hasEnemies: true,  enemyTier: 5, enemyCount: 3, fog: 0x12161c, fogD: 0.025, suggest: 'Cobalt · Titanium',                ores: ['cobalt', 'titanium'],              tint: 0x8ea9c9, hemiTop: 0x5c708a, hemiBot: 0x131820 },
  { id: 11, name: 'Amethyst Rift',       zMin: -556, zMax: -498, hwMin: 9.6,  hwMax: 17.0, ceilExtra: 2.4,  hasWall: true,  wallHardness: 32,  wallHp: 3900,  oreCount: 16, hasEnemies: true,  enemyTier: 5, enemyCount: 4, fog: 0x190e29, fogD: 0.024, suggest: 'Titanium · Amethyst',              ores: ['titanium', 'amethyst'],            tint: 0xc26bff, hemiTop: 0x8c56b8, hemiBot: 0x1b0f2c },
  { id: 12, name: 'Gilded Switchbacks',  zMin: -606, zMax: -556, hwMin: 5.6,  hwMax: 9.6,  ceilExtra: 0.4,  hasWall: true,  wallHardness: 38,  wallHp: 5500,  oreCount: 14, hasEnemies: true,  enemyTier: 6, enemyCount: 4, fog: 0x1e160d, fogD: 0.025, suggest: 'Amethyst · Topaz',                 ores: ['amethyst', 'topaz'],               tint: 0xffc84d, hemiTop: 0xa87d32, hemiBot: 0x21180e },
  { id: 13, name: 'Crimson Caldera',     zMin: -664, zMax: -606, hwMin: 10.0, hwMax: 17.6, ceilExtra: 2.5,  hasWall: true,  wallHardness: 46,  wallHp: 7800,  oreCount: 16, hasEnemies: true,  enemyTier: 6, enemyCount: 4, fog: 0x240f12, fogD: 0.023, suggest: 'Ruby · Obsidian',                  ores: ['ruby', 'obsidian'],                tint: 0xff475a, hemiTop: 0xb04856, hemiBot: 0x260f14 },
  { id: 14, name: 'Sovereign Vault',     zMin: -720, zMax: -664, hwMin: 8.8,  hwMax: 16.2, ceilExtra: 2.2,  hasWall: true,  wallHardness: 66,  wallHp: 11200, oreCount: 16, hasEnemies: true,  enemyTier: 7, enemyCount: 4, fog: 0x20150a, fogD: 0.023, suggest: 'Gold · Opal',                      ores: ['gold', 'opal'],                    tint: 0xffcf4f, hemiTop: 0xb88635, hemiBot: 0x24140a },
  { id: 15, name: 'Mithril Catacombs',   zMin: -772, zMax: -720, hwMin: 5.6,  hwMax: 10.4, ceilExtra: 0.8,  hasWall: true,  wallHardness: 92,  wallHp: 16000, oreCount: 15, hasEnemies: true,  enemyTier: 7, enemyCount: 4, fog: 0x0d1b24, fogD: 0.024, suggest: 'Mithril · Sunstone',               ores: ['mithril', 'sunstone'],             tint: 0x8cf4ff, hemiTop: 0x5c9eb8, hemiBot: 0x0e1d26 },
  { id: 16, name: 'Astral Core',         zMin: -832, zMax: -772, hwMin: 11.5, hwMax: 18.8, ceilExtra: 3.2,  hasWall: true,  wallHardness: 130, wallHp: 24000, oreCount: 18, hasEnemies: true,  enemyTier: 8, enemyCount: 5, fog: 0x120922, fogD: 0.021, suggest: 'Aetherite · Voidstone · Starcore', ores: ['aetherite', 'voidstone', 'starcore'], tint: 0xb894ff, hemiTop: 0x7a57c2, hemiBot: 0x130a24 }
];

export const WORLD_Z_END = ZONES[ZONES.length - 1].zMin; // -832

export const BRAM_LINES = {
  greet: [
    "Door's open, boots clean—what'd you haul up?",
    "Still got all ten fingers? Good. Lay the ore on the counter.",
    "Mind those walking rocks down below—they bite ankles and spill packs.",
    "Check the wallet on the counter if you're wondering what you've got saved.",
    "Heard cartwheels slamming stone walls earlier. Hope that was you!"
  ],
  buyPick: [
    "Solid balance on that one. Treat the edge right.",
    "Higher breaking power means fewer stubborn veins laughing at you.",
    "Built to bite deeper. Go rattle the lower chambers.",
    "Hah, felt the heft? Beats chipping stone with a spoon.",
    "Good buy. Even those barrier walls won't shrug that one off."
  ],
  buyPickHigh: "Whoa—that thing hums just sitting on the counter. Go crack the Core wide open.",
  buyPack: [
    "Tightened the straps myself. Scroll down the manifest with your wheel.",
    "More room means fewer climbs back up the trail. Smart buy.",
    "Double-stitched canvas and honest buckles. Pack it to the brim.",
    "Fill that one full and I'll owe you a bigger scale."
  ],
  buyPackHigh: "Don't ask how it holds that much—I just trade it, I don't weave it.",
  sellSmall: [
    "Fair weight, fair coin. Watch out for rust plating though—eats the value.",
    "Every pebble pays for oil and iron.",
    "Honest haul. Wait till you pull a crystal-plated vein."
  ],
  sellBig: [
    "Whoa now—clear the counter! That's a proper haul.",
    "Look at the sheen on those plated chunks. Coin's in your wallet!",
    "You're cleaning out the mountain faster than I can weigh it."
  ],
  equip: [
    "Switching back? Always trust what feels right in the hand.",
    "Still plenty of life left in that gear."
  ],
  farewellBuy: [
    'Bram: "Watch your footing—and those living pebbles."',
    'Bram: "Good luck—bring the crystal-plated stuff back up."',
    'Bram: "Give the barrier walls a good ram for me."'
  ],
  respawn: [
    "Rough tumble! Your ores stayed down where you fell—go grab 'em quick.",
    "Patched you up best I could. Grab a bandage and your wallet's a bit lighter."
  ]
};
