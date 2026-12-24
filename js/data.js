// =========================================================================
// 1. DATA DEFINITIONS (Ores, Sizes, Pickaxes, Backpacks, 9 Zones, Bram Chat)
// =========================================================================
export const ORES = {
  coal:     { id: 'coal',     name: 'Coal',             color: 0xff6b2b, hex: '#ff6b2b', hp: 25,   val: 4,   emissive: 0.72, reqPick: 0 },
  copper:   { id: 'copper',   name: 'Copper',           color: 0xff9248, hex: '#ff9248', hp: 42,   val: 7,   emissive: 0.9,  reqPick: 0 },
  iron:     { id: 'iron',     name: 'Iron',             color: 0x8cc8ff, hex: '#8cc8ff', hp: 100,  val: 16,  emissive: 0.95, reqPick: 1 },
  emerald:  { id: 'emerald',  name: 'Emerald',          color: 0x35ff8d, hex: '#35ff8d', hp: 150,  val: 26,  emissive: 1.2,  reqPick: 1 },
  sapphire: { id: 'sapphire', name: 'Sapphire',         color: 0x2d8cff, hex: '#2d8cff', hp: 290,  val: 50,  emissive: 1.25, reqPick: 2 },
  cobalt:   { id: 'cobalt',   name: 'Cobalt',           color: 0x38f2ff, hex: '#38f2ff', hp: 430,  val: 78,  emissive: 1.3,  reqPick: 3 },
  amethyst: { id: 'amethyst', name: 'Amethyst',         color: 0xc26bff, hex: '#c26bff', hp: 780,  val: 145, emissive: 1.35, reqPick: 4 },
  ruby:     { id: 'ruby',     name: 'Ruby',             color: 0xff3355, hex: '#ff3355', hp: 1220, val: 230, emissive: 1.4,  reqPick: 5 },
  gold:     { id: 'gold',     name: 'Gold',             color: 0xffcc33, hex: '#ffcc33', hp: 2300, val: 420, emissive: 1.45, reqPick: 5 },
  sunstone: { id: 'sunstone', name: 'Sunstone Diamond', color: 0xe6fbff, hex: '#e6fbff', hp: 4400, val: 850, emissive: 1.8,  reqPick: 6 }
};

export function getPickBreakLabel(tierId) {
  switch (tierId) {
    case 0: return 'Breaks: Coal, Copper';
    case 1: return 'Breaks: Coal, Copper, Iron, Emerald';
    case 2: return 'Breaks: Up to Sapphire';
    case 3: return 'Breaks: Up to Cobalt';
    case 4: return 'Breaks: Up to Amethyst';
    case 5: return 'Breaks: Up to Gold';
    default: return 'Breaks: All Ores';
  }
}

export const DROP_SIZES = {
  small:  { id: 'small',  label: 'Small',  mult: 0.75, scale: 0.68 },
  medium: { id: 'medium', label: 'Medium', mult: 1.15, scale: 1.05 },
  large:  { id: 'large',  label: 'Large',  mult: 2.0,  scale: 1.45 }
};

export function getOreUnitValue(oreId, sizeId) {
  return Math.max(1, Math.round(ORES[oreId].val * DROP_SIZES[sizeId].mult));
}

export const PICKAXES = [
  { id: 0, name: 'Rusty Iron Pick',    cost: 0,     minD: 6,   maxD: 9,    crit: 0.10, mult: 2.0, speed: 1.0,  head: 0x6b6764, handle: 0x5c3c24, gem: 0x8a7d6d, glow: 0.15 },
  { id: 1, name: 'Forged Steel Pick',  cost: 45,    minD: 14,  maxD: 19,   crit: 0.14, mult: 2.2, speed: 1.1,  head: 0xaab4be, handle: 0x4b321e, gem: 0x8cc8ff, glow: 0.35 },
  { id: 2, name: 'Copper-Core Pick',   cost: 150,   minD: 30,  maxD: 40,   crit: 0.18, mult: 2.4, speed: 1.18, head: 0xd47d42, handle: 0x3b2a20, gem: 0xff9248, glow: 0.65 },
  { id: 3, name: 'Cobalt Excavator',   cost: 480,   minD: 68,  maxD: 90,   crit: 0.22, mult: 2.5, speed: 1.25, head: 0x2c6eb5, handle: 0x262933, gem: 0x38f2ff, glow: 0.9 },
  { id: 4, name: 'Amethyst Resonator', cost: 1450,  minD: 155, maxD: 205,  crit: 0.27, mult: 2.7, speed: 1.35, head: 0x8b46c4, handle: 0x1e1824, gem: 0xd68cff, glow: 1.15 },
  { id: 5, name: 'Obsidian Breaker',   cost: 4200,  minD: 340, maxD: 450,  crit: 0.32, mult: 2.9, speed: 1.45, head: 0x23222a, handle: 0x3b1f1c, gem: 0xff5533, glow: 1.3 },
  { id: 6, name: 'Mythril Sovereign',  cost: 12500, minD: 780, maxD: 1020, crit: 0.38, mult: 3.2, speed: 1.6,  head: 0xdaf7ff, handle: 0x293242, gem: 0xffdf6b, glow: 1.6 }
];

export const BACKPACKS = [
  { id: 0, name: 'Canvas Satchel',    cost: 0,    cap: 25,   body: 0x6e5a42, trim: 0x3f2d1d, accent: 0xc29b61 },
  { id: 1, name: "Miner's Rucksack",  cost: 60,   cap: 50,   body: 0x5c4632, trim: 0x2b2119, accent: 0xe0a84b },
  { id: 2, name: 'Reinforced Pack',   cost: 220,  cap: 100,  body: 0x45505c, trim: 0x24282e, accent: 0x8cc8ff },
  { id: 3, name: 'Heavy Alloy Frame', cost: 750,  cap: 220,  body: 0x2f4863, trim: 0x1b242e, accent: 0x38f2ff },
  { id: 4, name: 'Vault Expediter',   cost: 2400, cap: 500,  body: 0x4b2f5c, trim: 0x1f1426, accent: 0xc26bff },
  { id: 5, name: 'Void-Weave Pack',   cost: 8000, cap: 1200, body: 0x1c1d24, trim: 0x3d2f18, accent: 0xffd36b }
];

export const ZONES = [
  { id: 0, name: 'Whispering Clearing', zMin: 8,    zMax: 48,   fog: 0x3a2a24, fogD: 0.011, suggest: 'Surface Trail & Den', ores: [],                      tint: 0xffc685, hemiTop: 0xffcba0, hemiBot: 0x323b26 },
  { id: 1, name: 'Shallow Slate',       zMin: -38,  zMax: 8,    fog: 0x1d1715, fogD: 0.022, suggest: 'Coal · Copper',       ores: ['coal', 'copper'],      tint: 0xffa459, hemiTop: 0x997054, hemiBot: 0x1e1a18 },
  { id: 2, name: 'Timber Drift',        zMin: -84,  zMax: -38,  fog: 0x18171a, fogD: 0.025, suggest: 'Copper · Iron',       ores: ['copper', 'iron'],      tint: 0xffb86b, hemiTop: 0x8a7052, hemiBot: 0x1a1920 },
  { id: 3, name: 'Lantern Gallery',     zMin: -130, zMax: -84,  fog: 0x111a18, fogD: 0.026, suggest: 'Iron · Emerald',      ores: ['iron', 'emerald'],     tint: 0x56f09e, hemiTop: 0x5ea683, hemiBot: 0x121d1a },
  { id: 4, name: 'Flooded Basalt',      zMin: -176, zMax: -130, fog: 0x0f1822, fogD: 0.026, suggest: 'Emerald · Sapphire',  ores: ['emerald', 'sapphire'], tint: 0x4cc9ff, hemiTop: 0x4e8eb0, hemiBot: 0x101c28 },
  { id: 5, name: 'Azure Grotto',        zMin: -222, zMax: -176, fog: 0x0a162b, fogD: 0.027, suggest: 'Sapphire · Cobalt',   ores: ['sapphire', 'cobalt'],  tint: 0x389eff, hemiTop: 0x417cc4, hemiBot: 0x0c182c },
  { id: 6, name: 'Amethyst Rift',       zMin: -268, zMax: -222, fog: 0x190e29, fogD: 0.027, suggest: 'Cobalt · Amethyst',   ores: ['cobalt', 'amethyst'],  tint: 0xc26bff, hemiTop: 0x8c56b8, hemiBot: 0x1b0f2c },
  { id: 7, name: 'Crimson Caldera',     zMin: -314, zMax: -268, fog: 0x240f12, fogD: 0.026, suggest: 'Amethyst · Ruby',     ores: ['amethyst', 'ruby'],    tint: 0xff475a, hemiTop: 0xb04856, hemiBot: 0x260f14 },
  { id: 8, name: 'Obsidian Sanctum',    zMin: -360, zMax: -314, fog: 0x1e0d08, fogD: 0.023, suggest: 'Gold · Sunstone',     ores: ['gold', 'sunstone'],    tint: 0xffaa33, hemiTop: 0xb87635, hemiBot: 0x241008 }
];

export const BRAM_LINES = {
  greet: [
    "Door's open, boots clean—what'd you haul up?",
    "Still got all ten fingers? Good. Lay the ore on the counter.",
    "Heard hammering from down the drift. Let's see what cracked.",
    "Lantern's warm, scale's zeroed. Take a look around."
  ],
  buyPick: [
    "Solid balance on that one. Treat the edge right.",
    "Now you're swinging real steel. Don't go waving it at my beams.",
    "Built to bite deeper. Go rattle the lower chambers.",
    "Hah, felt the heft? Beats chipping stone with a spoon.",
    "Good buy. Harder veins won't shrug that one off."
  ],
  buyPick5: "Hot forge work, that. Watch where you set it—scorches oak.",
  buyPick6: "Never thought I'd part with the Sovereign. Give the Sanctum hell.",
  buyPack: [
    "Tightened the straps myself. Should stop your shoulders groaning.",
    "More room means fewer climbs back up the trail. Smart buy.",
    "Double-stitched canvas and honest buckles. Pack it to the brim.",
    "Fill that one full and I'll owe you a bigger scale."
  ],
  buyPack5: "Don't ask how it holds that much—I just trade it, I don't weave it.",
  sellSmall: [
    "Fair weight, fair coin. Keep digging.",
    "Every pebble pays for oil and iron.",
    "Honest haul. The deeper seams pay sweeter, mind."
  ],
  sellBig: [
    "Whoa now—clear the counter! That's a proper haul.",
    "Look at the sheen on those. Coin's yours, well earned.",
    "You're cleaning out the mountain faster than I can count."
  ],
  equip: [
    "Switching back? Always trust what feels right in the hand.",
    "Still plenty of life left in that gear."
  ],
  farewellBuy: [
    'Bram: "Watch your footing down there."',
    'Bram: "Good luck—bring the good stuff back up."',
    'Bram: "Give the rock a knock for me."'
  ]
};
