import { state, makeInvKey, getTotalOres, getPackCap, getPick } from './state.js';
import { spineX, floorY, halfWidth, PLAYER_EYE_HEIGHT, resolveMazeCollisions } from './geometry.js';
import { scene, player } from './scene.js';
import { cart, breakSectionWall } from './world/cave.js';
import { damageEnemy } from './world/enemies.js';
import { redrawPackScreen } from './viewmodel.js';
import {
  drops, disposeDropMesh, spawnBurst, spawnWallShatterBurst,
  spawnDeflectSparks, spawnDrops, spawnEnemyDrop
} from './effects.js';
import { playTone, sfxHit, sfxBreak, sfxPickup, sfxFull, sfxDeflect } from './audio.js';
import { showToast, spawnDamageNumber, openShop } from './ui.js';

// =========================================================================
// 16. INTERACTION, MINING, BARRIER SHATTERS, ROCKLINGS & RAYCASTING
// =========================================================================
export const raycaster = new THREE.Raycaster();
export const targeting = {
  targetedOre: null,
  targetedOrePoint: null,
  targetedWall: null,
  targetedWallPoint: null,
  targetedEnemy: null,
  targetedEnemyPoint: null,
  targetedDropIdx: -1,
  nearBram: false,
  hoveringWallet: false,
  hoveringCart: false
};

export function startCartMount() {
  cart.mountState = 'mounting';
  cart.mountT = 0;
  cart.mountStart.set(player.x, player.y, player.z);
  player.vy = 0;
  player.grounded = false;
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
  cart.dismountTarget.set(tx, floorY(cart.z) + PLAYER_EYE_HEIGHT, cart.z);
  resolveMazeCollisions(cart.dismountTarget, 0.55);
}

export function handleInteract() {
  if (state.dead) return;
  if (cart.mountState === 'riding') { startCartDismount(); return; }
  if (cart.mountState === 'mounting' || cart.mountState === 'dismounting') return;

  // Priority 1: Pick up ore drop / death pile stack
  if (targeting.targetedDropIdx >= 0) {
    const cap = getPackCap();
    const space = cap - getTotalOres();
    if (space <= 0) {
      sfxFull();
      showToast('Backpack Full! Sell ores at Bram.', 'error');
      return;
    }
    const d = drops[targeting.targetedDropIdx];
    const qty = d.qty || 1;
    const take = Math.min(qty, space);
    const key = makeInvKey(d.oreId, d.sizeId, d.mutationId);
    state.inv[key] = (state.inv[key] || 0) + take;

    if (take >= qty) {
      disposeDropMesh(d.mesh);
      scene.remove(d.mesh);
      drops.splice(targeting.targetedDropIdx, 1);
      targeting.targetedDropIdx = -1;
    } else {
      d.qty = qty - take;
      showToast(`Pack full! Grabbed ${take}, ${d.qty} left on ground.`, 'error');
    }
    sfxPickup();
    redrawPackScreen();
    return;
  }

  // Priority 2: Hop in cart when not aiming at a mineable target
  if (
    targeting.hoveringCart &&
    !targeting.targetedOre &&
    !targeting.targetedEnemy &&
    !targeting.targetedWall
  ) {
    startCartMount();
    return;
  }

  // Priority 3: Bram / 3D wallet
  if (targeting.nearBram || targeting.hoveringWallet) {
    openShop();
  }
}

function rollPickDamage(pick) {
  const base = pick.minD + Math.random() * (pick.maxD - pick.minD);
  const dmgRoll = base * (0.84 + Math.random() * 0.32);
  const isCrit = Math.random() < pick.crit;
  return {
    isCrit,
    dmg: Math.max(1, Math.round(isCrit ? dmgRoll * pick.mult : dmgRoll))
  };
}

export function shatterWall(wall) {
  if (!wall || wall.broken) return;
  breakSectionWall(wall);
  spawnWallShatterBurst(wall);
  sfxBreak();
  playTone(72, 'sawtooth', 0.48, 0.34, 28, 0.85);
  state.shake = Math.min(0.32, state.shake + 0.22);
  showToast(`${wall.name} shattered!`, 'gold');
}

export function performHit(node, hitPoint) {
  if (!node || !node.alive) return;
  const pick = getPick();
  const impactPos = hitPoint || node.group.position;

  // Break Power check vs ore hardness
  if (pick.breakPower < node.def.hardness) {
    state.swingAnim = -1;
    state.deflectAnim = 0;
    state.deflectType = state.swingType;
    state.swingCooldown = Math.max(state.swingCooldown, 0.48 / pick.speed);
    node.deflectFlash = 0.14;
    node.wobbleVel += 3.8;
    state.shake = Math.min(0.22, state.shake + 0.095);
    sfxDeflect();
    spawnDeflectSparks(impactPos);
    spawnDamageNumber(impactPos, 'CLANG!', 'deflect');
    return;
  }

  const { isCrit, dmg } = rollPickDamage(pick);
  node.hp -= dmg;
  node.flashTimer = 0.09;
  node.wobbleVel += isCrit ? 18 : 10;
  state.shake = Math.min(0.14, state.shake + (isCrit ? 0.07 : 0.03));

  sfxHit(isCrit);
  spawnBurst(impactPos, isCrit ? 0xffe066 : node.def.color, isCrit ? 14 : 7, isCrit ? 1.35 : 1);
  spawnDamageNumber(impactPos, isCrit ? `CRIT! ${dmg}` : `${dmg}`, isCrit);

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

export function performWallHit(wall, hitPoint) {
  if (!wall || wall.broken) return;
  const pick = getPick();
  const impactPos = hitPoint || new THREE.Vector3(wall.x, wall.y + 2.0, wall.z + 0.8);

  if (pick.breakPower < wall.hardness) {
    state.swingAnim = -1;
    state.deflectAnim = 0;
    state.deflectType = state.swingType;
    state.swingCooldown = Math.max(state.swingCooldown, 0.48 / pick.speed);
    wall.deflectFlash = 0.14;
    wall.wobbleVel += 3.2;
    state.shake = Math.min(0.22, state.shake + 0.09);
    sfxDeflect();
    spawnDeflectSparks(impactPos);
    spawnDamageNumber(impactPos, 'CLANG!', 'deflect');
    showToast(`Need BP ${wall.hardness} or ram cart ≥${wall.minRamSpeed} u/s!`, 'error');
    return;
  }

  const { isCrit, dmg } = rollPickDamage(pick);
  wall.hp -= dmg;
  wall.flashTimer = 0.09;
  wall.wobbleVel += isCrit ? 12 : 7;
  state.shake = Math.min(0.16, state.shake + (isCrit ? 0.08 : 0.04));

  sfxHit(isCrit);
  spawnBurst(impactPos, isCrit ? 0xffd266 : 0xe08b36, isCrit ? 14 : 8, isCrit ? 1.3 : 1);
  spawnDamageNumber(impactPos, isCrit ? `CRIT! ${dmg}` : `${dmg}`, isCrit);

  if (wall.hp <= 0) {
    shatterWall(wall);
  }
}

export function performEnemyHit(enemy, hitPoint) {
  if (!enemy || !enemy.alive) return;
  const pick = getPick();
  const ePos = enemy.group.position.clone();
  ePos.y += enemy.hitY;
  const impactPos = hitPoint || ePos;

  const { isCrit, dmg } = rollPickDamage(pick);
  const killed = damageEnemy(enemy, dmg, player.x, player.z);
  state.shake = Math.min(0.14, state.shake + (isCrit ? 0.065 : 0.03));

  sfxHit(isCrit);
  spawnBurst(impactPos, isCrit ? 0xffe066 : enemy.eyeDef.color, isCrit ? 14 : 8, isCrit ? 1.3 : 1);
  spawnDamageNumber(impactPos, isCrit ? `CRIT! ${dmg}` : `${dmg}`, isCrit);

  if (killed) {
    sfxBreak();
    playTone(340, 'triangle', 0.16, 0.2, 620, 0.45);
    spawnBurst(ePos, enemy.eyeDef.color, 22, 1.45);
    spawnEnemyDrop(enemy);
    if (enemy.isBig) showToast(`Defeated ${enemy.name}!`, 'gold');
  }
}
