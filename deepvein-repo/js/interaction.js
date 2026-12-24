import { state, getTotalOres, getPackCap, getPick } from './state.js';
import { spineX, floorY, halfWidth } from './geometry.js';
import { scene, player } from './scene.js';
import { cart } from './world/cave.js';
import { redrawPackScreen } from './viewmodel.js';
import { drops, spawnBurst, spawnDeflectSparks, spawnDrops } from './effects.js';
import { sfxHit, sfxBreak, sfxPickup, sfxFull, sfxDeflect } from './audio.js';
import { showToast, spawnDamageNumber, openShop } from './ui.js';

// =========================================================================
// 16. INTERACTION, MINING, DEFLECTION & RAYCASTING
// =========================================================================
export const raycaster = new THREE.Raycaster();
export const targeting = {
  targetedOre: null,
  targetedOrePoint: null,
  targetedDropIdx: -1,
  nearBram: false,
  hoveringWallet: false,
  hoveringCart: false
};

export function startCartMount() {
  cart.mountState = 'mounting';
  cart.mountT = 0;
  cart.mountStart.set(player.x, player.y, player.z);
  player.vy = 0; player.grounded = false;
}

export function startCartDismount() {
  cart.mountState = 'dismounting';
  cart.mountT = 0;
  cart.mountStart.set(player.x, player.y, player.z);
  const cx = spineX(cart.z);
  const hw = halfWidth(cart.z) - 1.2;
  const lookRightX = Math.cos(player.yaw);
  let side = lookRightX >= 0 ? 1 : -1;
  let tx = cart.x + side * 2.15;
  if (Math.abs(tx - cx) > hw) {
    side = -side;
    tx = Math.max(cx - hw, Math.min(cx + hw, cart.x + side * 2.15));
  }
  cart.dismountTarget.set(tx, floorY(cart.z) + 1.65, cart.z);
}

export function handleInteract() {
  if (cart.mountState === 'riding') { startCartDismount(); return; }
  if (cart.mountState === 'mounting' || cart.mountState === 'dismounting') return;
  if (targeting.hoveringCart && targeting.targetedDropIdx < 0 && !targeting.targetedOre) { startCartMount(); return; }
  if (targeting.nearBram || targeting.hoveringWallet) { openShop(); return; }
  if (targeting.targetedDropIdx >= 0) {
    if (getTotalOres() >= getPackCap()) {
      sfxFull();
      showToast('Backpack Full! Sell ores at Bram.', 'error');
      return;
    }
    const d = drops[targeting.targetedDropIdx];
    const key = `${d.oreId}|${d.sizeId}`;
    state.inv[key] = (state.inv[key] || 0) + 1;
    scene.remove(d.mesh);
    drops.splice(targeting.targetedDropIdx, 1);
    targeting.targetedDropIdx = -1;
    sfxPickup();
    redrawPackScreen();
  }
}

export function performHit(node, hitPoint) {
  if (!node || !node.alive) return;
  const pick = getPick();

  // Hard pickaxe tier check — deflect with loud clang instead of damaging!
  if (pick.id < node.def.reqPick) {
    state.swingAnim = -1;
    state.deflectAnim = 0;
    state.deflectType = state.swingType;
    state.swingCooldown = Math.max(state.swingCooldown, 0.48 / pick.speed);
    node.deflectFlash = 0.14;
    node.wobbleVel += 3.8;
    state.shake = Math.min(0.22, state.shake + 0.095);
    sfxDeflect();
    const impactPos = hitPoint || node.group.position;
    spawnDeflectSparks(impactPos);
    spawnDamageNumber(impactPos, 'CLANG!', 'deflect');
    return;
  }

  const base = pick.minD + Math.random() * (pick.maxD - pick.minD);
  const dmgRoll = base * (0.84 + Math.random() * 0.32);
  const isCrit = Math.random() < pick.crit;
  const dmg = Math.max(1, Math.round(isCrit ? dmgRoll * pick.mult : dmgRoll));

  node.hp -= dmg;
  node.flashTimer = 0.09;
  node.wobbleVel += isCrit ? 18 : 10;
  state.shake = Math.min(0.14, state.shake + (isCrit ? 0.07 : 0.03));

  sfxHit(isCrit);
  spawnBurst(node.group.position, isCrit ? 0xffe066 : node.def.color, isCrit ? 14 : 7, isCrit ? 1.35 : 1);
  spawnDamageNumber(node.group.position, isCrit ? `CRIT! ${dmg}` : `${dmg}`, isCrit);

  if (node.hp <= 0) {
    node.hp = 0;
    node.alive = false;
    node.respawnTimer = 25;
    node.group.visible = false;
    sfxBreak();
    spawnBurst(node.group.position, node.def.color, 20, 1.5);
    spawnDrops(node, isCrit);
  }
}
