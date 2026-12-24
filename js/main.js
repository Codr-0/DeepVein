import {
  ORES, SIZE_MODIFIERS, MUTATIONS, CAVE_START_Z, WORLD_Z_END,
  BRAM_LINES, formatOreItemName
} from './data.js';
import {
  state, getPick, getTotalOres, damagePlayer, healPlayer, resetPlayerHP,
  bramState, pickRandomLine
} from './state.js';
import {
  spineX, floorY, halfWidth, getZoneAtZ, colliders,
  resolveMazeCollisions, PLAYER_EYE_HEIGHT, MINING_REACH
} from './geometry.js';
import { scene, camera, renderer, hemiLight, sunLight, player } from './scene.js';
import {
  firePos, flameSprite, fireLight, emberMeshes,
  bramDenPos, bramBody, bHead, bHelmet, walletHitbox
} from './world/outdoor.js';
import {
  CART_Z_MIN, CART_Z_MAX, cart, cartWheels, cartHitbox, syncCartTransform,
  getBlockingWall, sectionWalls, sectionWallMeshes, lanternList, lightPool, dustMat
} from './world/cave.js';
import { oreNodes, oreMeshes, resetAndRerollNode } from './world/ores.js';
import { enemyMeshes, ensureSectionEnemies, updateEnemies } from './world/enemies.js';
import { pickPivot, packPivot, redrawPackScreen } from './viewmodel.js';
import { particles, drops, spawnBurst, spawnDeathOreDrops } from './effects.js';
import {
  playTone, playFootstep, sfxSwing, sfxCartHop, sfxStopperHit,
  updateAmbientAudio, updateCartRollAudio
} from './audio.js';
import {
  showToast, updatePlayerHPUI, showDeathOverlay, hideDeathOverlay,
  updateDeathTimerUI, setRespawnHandler
} from './ui.js';
import {
  raycaster, targeting, performHit, performWallHit, performEnemyHit, shatterWall
} from './interaction.js';
import { keys } from './input.js';

// =========================================================================
// 17. MAIN GAME LOOP (16 Zones, Maze Collisions, Walls, Rocklings, Death)
// =========================================================================
let lastTime = performance.now();
const clock = new THREE.Clock();
let zoneBannerTimer = null;
let deathTimer = 0;
let sinceHitTimer = 0;
const tmpQuat = new THREE.Quaternion();
const tmpEuler = new THREE.Euler();

function isBlockedByWallBetween(zA, zB) {
  const minZ = Math.min(zA, zB);
  const maxZ = Math.max(zA, zB);
  for (let i = 0; i < sectionWalls.length; i++) {
    const w = sectionWalls[i];
    if (!w.broken && w.z > minZ && w.z < maxZ) return true;
  }
  return false;
}

function triggerPlayerDeath(causeText) {
  state.mouseDown = false;
  state.holdingPack = false;
  state.swingAnim = -1;
  state.deflectAnim = -1;
  cart.mountState = 'free';
  cart.vel = 0;

  const invSnapshot = { ...state.inv };
  const droppedCount = getTotalOres();
  state.inv = {};
  state.packScroll = 0;
  redrawPackScreen();

  if (droppedCount > 0) {
    spawnDeathOreDrops(invSnapshot, player.x, player.y, player.z);
  }

  const lostGold = Math.floor(state.gold * 0.1);
  state.gold = Math.max(0, state.gold - lostGold);

  deathTimer = 3.5;
  updateDeathTimerUI(deathTimer);
  showDeathOverlay(causeText, lostGold, droppedCount);
  playTone(98, 'sawtooth', 0.55, 0.28, 42, 0.5);
}

function respawnPlayer() {
  if (!state.dead) return;
  resetPlayerHP();
  sinceHitTimer = 0;
  hideDeathOverlay();

  // Respawn in Whispering Clearing facing Bram's counter
  player.x = -1.8;
  player.z = 22.4;
  player.y = PLAYER_EYE_HEIGHT;
  player.vy = 0;
  player.grounded = true;
  player.yaw = Math.atan2(5.0, 1.9);
  player.pitch = -0.04;

  // Return minecart to surface trailhead so you can ride back down for your dropped ores
  cart.mountState = 'free';
  cart.vel = 0;
  if (cart.z < -8) {
    cart.z = 1.8;
    syncCartTransform();
  }

  showToast(`Bram: "${pickRandomLine(BRAM_LINES.respawn)}"`, 'gold');
  if (state.started && !state.shopOpen && renderer.domElement.requestPointerLock) {
    try { renderer.domElement.requestPointerLock(); } catch (e) {}
  }
}

setRespawnHandler(respawnPlayer);

function animate() {
  requestAnimationFrame(animate);
  const now = performance.now();
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const elapsed = clock.getElapsedTime();

  // Bram idle sway & nod
  bramBody.position.y = Math.sin(elapsed * 2.2) * 0.035;
  if (bramState.nodTimer > 0) {
    bramState.nodTimer = Math.max(0, bramState.nodTimer - dt);
    bHead.rotation.x = Math.sin(bramState.nodTimer * 18) * 0.22;
    bHelmet.rotation.x = bHead.rotation.x;
  } else {
    bHead.rotation.x = 0;
    bHelmet.rotation.x = 0;
  }

  // Campfire flicker
  flameSprite.scale.set(1.45 + Math.sin(elapsed * 9) * 0.14, 1.85 + Math.cos(elapsed * 11) * 0.18, 1);
  fireLight.intensity = 1.65 + Math.sin(elapsed * 8.5) * 0.28;
  emberMeshes.forEach(e => {
    e.mesh.position.y += e.vy * dt;
    e.mesh.position.x = firePos.x + Math.sin(elapsed * 2.5 + e.phase) * 0.22;
    if (e.mesh.position.y > 2.8) e.mesh.position.y = 0.22;
  });

  // Lantern flicker & closest 10 PointLights from pool
  lanternList.forEach(l => {
    l.sprite.material.opacity = l.baseOp + Math.sin(elapsed * 4.5 + l.phase) * 0.12;
  });
  const sortedLanterns = lanternList.slice().sort(
    (a, b) => a.pos.distanceToSquared(camera.position) - b.pos.distanceToSquared(camera.position)
  );
  for (let i = 0; i < lightPool.length; i++) {
    const l = sortedLanterns[i];
    if (l) {
      lightPool[i].position.copy(l.pos);
      lightPool[i].color.setHex(l.color);
      lightPool[i].intensity = 1.3 + Math.sin(elapsed * 4.8 + l.phase) * 0.16;
    }
  }

  if (state.started) {
    sinceHitTimer += dt;

    // Gentle recovery: fast on surface clearing, slow out-of-combat trickle underground
    if (!state.dead && state.hp < state.maxHp) {
      if (player.z > CAVE_START_Z) {
        healPlayer(22 * dt);
      } else if (sinceHitTimer > 6.5) {
        state.hp = Math.min(state.maxHp, state.hp + 3.5 * dt);
      }
    }
    updatePlayerHPUI(dt);
  }

  if (state.started && state.dead) {
    updateCartRollAudio(0);
    deathTimer -= dt;
    updateDeathTimerUI(deathTimer);
    camera.position.set(player.x, Math.max(floorY(player.z) + 0.55, player.y - 0.9), player.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = player.yaw;
    camera.rotation.x = Math.min(-0.18, player.pitch);
    camera.rotation.z = 0.22;
    if (deathTimer <= 0) respawnPlayer();
  } else if (state.started && !state.shopOpen) {
    let moveLen = 0;
    const sprinting = keys['ShiftLeft'] || keys['ShiftRight'];

    if (cart.mountState === 'mounting') {
      cart.mountT = Math.min(1, cart.mountT + dt / 0.36);
      const s = cart.mountT * cart.mountT * (3 - 2 * cart.mountT);
      const seatY = cart.y + 1.76;
      player.x = cart.mountStart.x + (cart.x - cart.mountStart.x) * s;
      player.z = cart.mountStart.z + (cart.z - cart.mountStart.z) * s;
      player.y = cart.mountStart.y + (seatY - cart.mountStart.y) * s + Math.sin(cart.mountT * Math.PI) * 0.72;
      if (cart.mountT >= 1) {
        cart.mountState = 'riding';
        cart.seatDip = 0.14;
        sfxCartHop();
      }
    } else if (cart.mountState === 'dismounting') {
      cart.mountT = Math.min(1, cart.mountT + dt / 0.34);
      const s = cart.mountT * cart.mountT * (3 - 2 * cart.mountT);
      player.x = cart.mountStart.x + (cart.dismountTarget.x - cart.mountStart.x) * s;
      player.z = cart.mountStart.z + (cart.dismountTarget.z - cart.mountStart.z) * s;
      player.y = cart.mountStart.y + (cart.dismountTarget.y - cart.mountStart.y) * s + Math.sin(cart.mountT * Math.PI) * 0.65;
      if (cart.mountT >= 1) {
        cart.mountState = 'free';
        player.grounded = true;
        sfxCartHop();
      }
    } else if (cart.mountState === 'riding') {
      const txRaw = spineX(cart.z - 0.5) - spineX(cart.z + 0.5);
      const tzRaw = -1.0;
      const tLen = Math.hypot(txRaw, tzRaw);
      const tx = txRaw / tLen, tz = tzRaw / tLen;
      const lx = -Math.sin(player.yaw), lz = -Math.cos(player.yaw);
      const aimDot = lx * tx + lz * tz;
      const aimFactor = Math.abs(aimDot) < 0.08 ? 0 : Math.max(-1, Math.min(1, aimDot * 1.35));

      let input = 0;
      if (keys['KeyW'] || keys['ArrowUp']) input += 1;
      if (keys['KeyS'] || keys['ArrowDown']) input -= 1;
      const thrust = input * aimFactor;

      if (thrust !== 0) {
        const braking = (thrust * cart.vel) < 0;
        cart.vel += thrust * 17.5 * (braking ? 1.8 : 1.0) * dt;
      }
      cart.vel += 0.45 * dt;
      cart.vel -= cart.vel * 0.58 * dt;
      cart.vel = Math.max(-25, Math.min(25, cart.vel));
      if (thrust === 0 && Math.abs(cart.vel) < 0.04) cart.vel = 0;

      const prevZ = cart.z;
      cart.z -= cart.vel * dt;

      // Ram or bounce off unbroken barrier walls
      const wallHit = getBlockingWall(cart.z, 1.85);
      if (wallHit) {
        const impactSpeed = Math.abs(cart.vel);
        if (cart.vel > 0 && impactSpeed >= wallHit.minRamSpeed) {
          shatterWall(wallHit);
          cart.vel *= 0.42;
        } else {
          cart.z = wallHit.z + 1.85;
          if (impactSpeed > 0.35) {
            sfxStopperHit(impactSpeed);
            state.shake = Math.min(0.24, state.shake + impactSpeed * 0.012);
            if (impactSpeed > 2.2) {
              spawnBurst(new THREE.Vector3(cart.x, cart.y + 0.9, wallHit.z + 0.9), 0xffb833, 10, 1.15);
              showToast(`Ram faster (≥${wallHit.minRamSpeed} u/s) or break with BP ${wallHit.hardness}!`, 'error');
            }
          }
          cart.vel = -Math.abs(cart.vel) * 0.28;
          if (Math.abs(cart.vel) < 0.25) cart.vel = 0;
        }
      }

      if (cart.z > CART_Z_MAX) {
        const impactSpeed = Math.abs(cart.vel);
        cart.z = CART_Z_MAX;
        if (impactSpeed > 0.35) {
          sfxStopperHit(impactSpeed);
          state.shake = Math.min(0.28, state.shake + impactSpeed * 0.014);
          if (impactSpeed > 7) spawnBurst(new THREE.Vector3(cart.x, cart.y + 0.72, CART_Z_MAX + 1.0), 0xffb833, 14, 1.35);
        }
        cart.vel = -cart.vel * (impactSpeed > 6 ? 0.36 : 0.18);
        if (Math.abs(cart.vel) < 0.25) cart.vel = 0;
      } else if (cart.z < CART_Z_MIN) {
        const impactSpeed = Math.abs(cart.vel);
        cart.z = CART_Z_MIN;
        if (impactSpeed > 0.35) {
          sfxStopperHit(impactSpeed);
          state.shake = Math.min(0.28, state.shake + impactSpeed * 0.014);
          if (impactSpeed > 7) spawnBurst(new THREE.Vector3(cart.x, cart.y + 0.72, CART_Z_MIN - 1.0), 0xffb833, 14, 1.35);
        }
        cart.vel = -cart.vel * (impactSpeed > 6 ? 0.36 : 0.18);
        if (Math.abs(cart.vel) < 0.25) cart.vel = 0;
      }

      const dz = cart.z - prevZ;
      cart.wheelAngle -= dz / 0.22;
      cartWheels.forEach(w => { w.rotation.x = cart.wheelAngle; });
      syncCartTransform();

      cart.seatDip = Math.max(0, cart.seatDip - dt * 0.85);
      player.x = cart.x;
      player.z = cart.z;
      player.y = cart.y + 1.76 - cart.seatDip;
    } else {
      const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
      const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
      let mx = 0, mz = 0;
      if (keys['KeyW'] || keys['ArrowUp']) { mx += fwd.x; mz += fwd.z; }
      if (keys['KeyS'] || keys['ArrowDown']) { mx -= fwd.x; mz -= fwd.z; }
      if (keys['KeyA'] || keys['ArrowLeft']) { mx -= right.x; mz -= right.z; }
      if (keys['KeyD'] || keys['ArrowRight']) { mx += right.x; mz += right.z; }
      moveLen = Math.hypot(mx, mz);
      const speed = sprinting ? 9.0 : 5.4;
      if (moveLen > 0) {
        player.x += (mx / moveLen) * speed * dt;
        player.z += (mz / moveLen) * speed * dt;
        state.bobPhase += dt * (sprinting ? 13 : 9);
        state.stepTimer -= dt;
        if (state.stepTimer <= 0 && player.grounded) {
          state.stepTimer = sprinting ? 0.3 : 0.45;
          playFootstep(player.z < CAVE_START_Z);
        }
      }

      player.z = Math.max(WORLD_Z_END + 2.5, Math.min(41.5, player.z));
      if (player.z > CAVE_START_Z) {
        player.x = Math.max(-19.5, Math.min(19.5, player.x));
        for (const col of colliders) {
          const dx = player.x - col.x, dz = player.z - col.z;
          const dist = Math.hypot(dx, dz);
          const minR = col.r + 0.5;
          if (dist < minR && dist > 0.001) {
            player.x = col.x + (dx / dist) * minR;
            player.z = col.z + (dz / dist) * minR;
          }
        }
      } else {
        const bw = getBlockingWall(player.z, 1.35);
        if (bw) player.z = bw.z + 1.35;
        const cx = spineX(player.z);
        const hw = halfWidth(player.z) - 1.0;
        player.x = Math.max(cx - hw, Math.min(cx + hw, player.x));
        resolveMazeCollisions(player, 0.52);
      }

      const targetFloor = floorY(player.z) + PLAYER_EYE_HEIGHT;
      player.vy -= 14.5 * dt;
      player.y += player.vy * dt;
      if (player.y <= targetFloor) {
        player.y = targetFloor;
        player.vy = 0;
        player.grounded = true;
      }
    }

    const rolling = cart.mountState === 'riding' ? Math.min(1, Math.abs(cart.vel) / 20) : 0;
    updateCartRollAudio(rolling);

    const cartBadge = document.getElementById('cart-badge');
    if (cart.mountState === 'riding') {
      cartBadge.style.display = 'flex';
      cartBadge.classList.add('active');
      cartBadge.innerHTML = `<span class="badge-dot"></span>CART ${Math.abs(cart.vel).toFixed(1)} u/s · [E/Space] Exit`;
    } else {
      cartBadge.style.display = 'none';
    }

    // Zone detection, visuals, audio & enemy spawning
    const zn = getZoneAtZ(player.z);
    scene.fog.color.lerp(new THREE.Color(zn.fog), dt * 2.0);
    scene.background.lerp(new THREE.Color(zn.fog), dt * 2.0);
    scene.fog.density += (zn.fogD - scene.fog.density) * dt * 2.0;
    hemiLight.color.lerp(new THREE.Color(zn.hemiTop), dt * 1.8);
    hemiLight.groundColor.lerp(new THREE.Color(zn.hemiBot), dt * 1.8);
    const outFactor = Math.max(0, Math.min(1, (player.z + 6) / 16));
    sunLight.intensity = 1.35 * outFactor;
    dustMat.color.lerp(new THREE.Color(zn.tint), dt * 1.5);
    updateAmbientAudio(dt, player.z);

    if (zn.id !== state.currentZoneId) {
      state.currentZoneId = zn.id;
      document.getElementById('zone-label').textContent = zn.name;
      if (zn.id > 0) {
        ensureSectionEnemies(zn.id);
        document.getElementById('banner-title').textContent = zn.name;
        document.getElementById('banner-sub').textContent = zn.ores.map(id => ORES[id]?.name || id).join(' · ');
        const banner = document.getElementById('zone-banner');
        banner.classList.add('show');
        clearTimeout(zoneBannerTimer);
        zoneBannerTimer = setTimeout(() => banner.classList.remove('show'), 3200);
      }
      if (zn.id === 1) {
        ensureSectionEnemies(2);
        if (!state.lampHintShown && !state.lampOn) {
          state.lampHintShown = true;
          showToast('Tip: Press [H] to toggle your helmet flashlight!', 'gold');
        }
      }
    }

    // Camera shake & walk bob
    state.shake = Math.max(0, state.shake - dt * 0.45);
    const sx = (Math.random() - 0.5) * state.shake;
    const sy = (Math.random() - 0.5) * state.shake;
    const bobY = (cart.mountState === 'free' && moveLen > 0 && player.grounded)
      ? Math.sin(state.bobPhase) * 0.055
      : Math.sin(elapsed * 1.8) * 0.01;
    camera.position.set(player.x + sx, player.y + bobY + sy, player.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;
    camera.rotation.z = 0;

    // Mining / combat swing logic
    state.swingCooldown = Math.max(0, state.swingCooldown - dt);
    if (state.mouseDown && state.swingCooldown <= 0 && !state.holdingPack && state.deflectAnim < 0) {
      const spd = getPick().speed;
      state.swingCooldown = 0.56 / spd;
      state.swingAnim = 0;
      state.swingHitDone = false;
      let nextType = Math.floor(Math.random() * 3);
      if (nextType === state.lastSwingType) nextType = (nextType + 1 + Math.floor(Math.random() * 2)) % 3;
      state.swingType = nextType;
      state.lastSwingType = nextType;
      sfxSwing(state.swingType);
    }
    if (state.swingAnim >= 0) {
      state.swingAnim += dt * 2.15 * getPick().speed;
      if (state.swingAnim >= 0.46 && !state.swingHitDone) {
        state.swingHitDone = true;
        if (targeting.targetedEnemy) performEnemyHit(targeting.targetedEnemy, targeting.targetedEnemyPoint);
        else if (targeting.targetedWall) performWallHit(targeting.targetedWall, targeting.targetedWallPoint);
        else if (targeting.targetedOre) performHit(targeting.targetedOre, targeting.targetedOrePoint);
      }
      if (state.swingAnim >= 1) state.swingAnim = -1;
    }

    // Animate Pickaxe (floating, NO arm)
    const tuck = state.packLift * 0.45;
    let ox = 0, oy = 0, oz = 0, rx = 0, ry = 0.25, rz = 0;
    if (state.deflectAnim >= 0) {
      state.deflectAnim += dt * 3.4;
      if (state.deflectAnim >= 1) {
        state.deflectAnim = -1;
      } else {
        const d = state.deflectAnim;
        const kick = Math.sin(Math.min(1, d * 2.5) * Math.PI * 0.5) * (1 - d);
        const vib = Math.sin(d * 48) * 0.08 * (1 - d);
        if (state.deflectType === 0) {
          ox = 0.06 * kick; oy = 0.24 * kick; oz = 0.22 * kick; rx = 1.05 * kick + vib;
        } else if (state.deflectType === 1) {
          ox = 0.26 * kick; oy = 0.14 * kick; oz = 0.20 * kick; rx = 0.35 * kick; ry = 0.25 - 0.55 * kick; rz = -0.82 * kick + vib;
        } else {
          ox = -0.26 * kick; oy = 0.14 * kick; oz = 0.20 * kick; rx = 0.35 * kick; ry = 0.25 + 0.55 * kick; rz = 0.82 * kick - vib;
        }
      }
    } else if (state.swingAnim >= 0) {
      const t = state.swingAnim;
      let w = 0, s = 0;
      if (t < 0.30) {
        w = Math.sin((t / 0.30) * Math.PI * 0.5);
      } else if (t < 0.56) {
        const k = (t - 0.30) / 0.26;
        w = 1 - k;
        s = k * k;
      } else {
        const k = (t - 0.56) / 0.44;
        s = 1 - (k * (2 - k));
      }
      if (state.swingType === 0) {
        ox = -0.14 * s; oy = 0.26 * w - 0.22 * s; oz = -0.20 * s; rx = 0.85 * w - 1.48 * s;
      } else if (state.swingType === 1) {
        ox = 0.24 * w - 0.58 * s; oy = 0.10 * w - 0.06 * s; oz = -0.18 * s; rx = 0.18 * w - 0.55 * s; ry = 0.25 - 0.45 * w + 0.85 * s; rz = -0.95 * w + 0.92 * s;
      } else {
        ox = -0.50 * w + 0.28 * s; oy = 0.08 * w - 0.05 * s; oz = -0.18 * s; rx = 0.22 * w - 0.52 * s; ry = 0.25 + 0.72 * w - 0.68 * s; rz = 1.10 * w - 1.05 * s;
      }
    }
    pickPivot.position.set(0.46 + ox + tuck, -0.34 + oy - tuck * 0.6, -0.68 + oz);
    pickPivot.rotation.set(rx, ry, rz);

    // Animate Hold-F 3D Backpack
    state.packLift += ((state.holdingPack ? 1 : 0) - state.packLift) * Math.min(1, dt * 10);
    packPivot.position.set(0, -1.05 + state.packLift * 0.98, -0.82);
    packPivot.rotation.x = -0.18 + state.packLift * 0.18;

    // Raycast for wallet, cart, and closest mineable/attackable target
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);

    const wHits = raycaster.intersectObject(walletHitbox, false);
    targeting.hoveringWallet = (wHits.length > 0 && wHits[0].distance <= 6.5);

    const cHits = raycaster.intersectObject(cartHitbox, false);
    const distToCart = Math.hypot(player.x - cart.x, player.z - cart.z);
    targeting.hoveringCart = (cart.mountState === 'free') && ((cHits.length > 0 && cHits[0].distance <= 4.6) || distToCart < 3.6);

    targeting.targetedOre = null;
    targeting.targetedOrePoint = null;
    targeting.targetedWall = null;
    targeting.targetedWallPoint = null;
    targeting.targetedEnemy = null;
    targeting.targetedEnemyPoint = null;
    let bestHitDist = MINING_REACH;

    const eHits = raycaster.intersectObjects(enemyMeshes, false);
    for (let i = 0; i < eHits.length; i++) {
      const h = eHits[i];
      if (h.distance > bestHitDist) break;
      const en = h.object.userData.enemy;
      if (en && en.alive) {
        bestHitDist = h.distance;
        targeting.targetedEnemy = en;
        targeting.targetedEnemyPoint = h.point.clone();
        break;
      }
    }

    const wallHits = raycaster.intersectObjects(sectionWallMeshes, false);
    for (let i = 0; i < wallHits.length; i++) {
      const h = wallHits[i];
      if (h.distance >= bestHitDist) break;
      const w = h.object.userData.sectionWall;
      if (w && !w.broken) {
        bestHitDist = h.distance;
        targeting.targetedEnemy = null;
        targeting.targetedEnemyPoint = null;
        targeting.targetedWall = w;
        targeting.targetedWallPoint = h.point.clone();
        break;
      }
    }

    const oHits = raycaster.intersectObjects(oreMeshes, false);
    for (let i = 0; i < oHits.length; i++) {
      const h = oHits[i];
      if (h.distance >= bestHitDist) break;
      const n = h.object.userData.oreNode;
      if (n && n.alive) {
        bestHitDist = h.distance;
        targeting.targetedEnemy = null;
        targeting.targetedEnemyPoint = null;
        targeting.targetedWall = null;
        targeting.targetedWallPoint = null;
        targeting.targetedOre = n;
        targeting.targetedOrePoint = h.point.clone();
        break;
      }
    }

    targeting.nearBram = Math.hypot(player.x - bramDenPos.x, player.z - bramDenPos.z) < 5.6;

    targeting.targetedDropIdx = -1;
    let bestScore = 999;
    const lookVec = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    drops.forEach((d, idx) => {
      if (isBlockedByWallBetween(player.z, d.mesh.position.z)) return;
      const dist = camera.position.distanceTo(d.mesh.position);
      if (dist < 4.9) {
        const toDrop = d.mesh.position.clone().sub(camera.position).normalize();
        if (toDrop.dot(lookVec) > 0.78 && dist < bestScore) {
          bestScore = dist;
          targeting.targetedDropIdx = idx;
        }
      }
    });

    // Update Reticle, Prompts & Target HUD
    const ret = document.getElementById('reticle');
    const tHud = document.getElementById('target-hud');
    const tName = document.getElementById('target-name');
    const tFill = document.getElementById('target-hp-fill');
    const tSub = document.getElementById('target-sub');
    const prompt = document.getElementById('prompt-pill');
    const wHover = document.getElementById('wallet-hover');
    const hasActiveTarget = Boolean(targeting.targetedEnemy || targeting.targetedWall || targeting.targetedOre);

    if (targeting.hoveringWallet) {
      ret.classList.add('hot');
      tHud.classList.remove('visible', 'enemy', 'wall', 'hard', 'deflected');
      prompt.classList.remove('visible');
      document.getElementById('wallet-amount').textContent = `Wallet: $${state.gold.toLocaleString()}`;
      wHover.classList.add('visible');
    } else if (targeting.targetedDropIdx >= 0) {
      const d = drops[targeting.targetedDropIdx];
      const sz = SIZE_MODIFIERS[d.sizeId] || SIZE_MODIFIERS.normal;
      const mut = MUTATIONS[d.mutationId] || MUTATIONS.none;
      const sizeBadge = sz.id !== 'normal' ? `<span class="sz-pill ${sz.cssClass}">${sz.label}</span>` : '';
      const qtyTag = (d.qty || 1) > 1 ? ` ×${d.qty}` : '';
      const label = formatOreItemName(d.oreId, 'normal', d.mutationId);
      ret.classList.add('hot');
      wHover.classList.remove('visible');
      tHud.classList.remove('visible', 'enemy', 'wall', 'hard', 'deflected');
      prompt.innerHTML = `[E] Pick up ${sizeBadge}<span class="${mut.cssClass}">${label}</span>${qtyTag}`;
      prompt.classList.add('visible');
    } else if (targeting.hoveringCart && !hasActiveTarget) {
      ret.classList.add('hot');
      wHover.classList.remove('visible');
      tHud.classList.remove('visible', 'enemy', 'wall', 'hard', 'deflected');
      prompt.textContent = '[E] Hop in Cart';
      prompt.classList.add('visible');
    } else if (targeting.nearBram && !hasActiveTarget) {
      ret.classList.add('hot');
      wHover.classList.remove('visible');
      tHud.classList.remove('visible', 'enemy', 'wall', 'hard', 'deflected');
      prompt.textContent = '[E] Shop (Bram)';
      prompt.classList.add('visible');
    } else if (targeting.targetedEnemy) {
      const en = targeting.targetedEnemy;
      ret.classList.add('hot');
      wHover.classList.remove('visible');
      prompt.classList.remove('visible');
      tHud.classList.remove('wall', 'hard', 'deflected');
      tHud.classList.add('visible', 'enemy');
      tName.innerHTML = `<span style="color:${en.eyeDef.hex}">${en.name}</span>`;
      tFill.style.width = `${Math.max(0, (en.hp / en.maxHp) * 100)}%`;
      tSub.textContent = `${Math.ceil(en.hp)} / ${en.maxHp} HP · Dmg ${en.damage}`;
    } else if (targeting.targetedWall) {
      const w = targeting.targetedWall;
      const pick = getPick();
      const tooHard = pick.breakPower < w.hardness;
      ret.classList.add('hot');
      wHover.classList.remove('visible');
      prompt.classList.remove('visible');
      tHud.classList.remove('enemy', 'hard', 'deflected');
      tHud.classList.add('visible', 'wall');
      tName.textContent = w.name;
      if (tooHard) {
        tHud.classList.add('hard');
        tHud.classList.toggle('deflected', w.deflectFlash > 0);
        tFill.style.width = `${Math.max(0, (w.hp / w.maxHp) * 100)}%`;
        tSub.textContent = `Need BP ${w.hardness} or Ram Cart ≥${w.minRamSpeed} u/s`;
      } else {
        tFill.style.width = `${Math.max(0, (w.hp / w.maxHp) * 100)}%`;
        tSub.textContent = `${Math.ceil(w.hp)} / ${w.maxHp} HP · Pick or Ram Cart`;
      }
    } else if (targeting.targetedOre) {
      const n = targeting.targetedOre;
      const pick = getPick();
      const tooHard = pick.breakPower < n.def.hardness;
      const sizeBadge = n.sizeDef.id !== 'normal'
        ? `<span class="sz-pill ${n.sizeDef.cssClass}">${n.sizeDef.label}</span>`
        : '';
      const label = formatOreItemName(n.oreId, 'normal', n.mutationId);
      ret.classList.add('hot');
      wHover.classList.remove('visible');
      prompt.classList.remove('visible');
      tHud.classList.remove('enemy', 'wall', 'hard', 'deflected');
      tHud.classList.add('visible');
      tName.innerHTML = `${sizeBadge}<span class="${n.mutDef.cssClass}">${label}</span>`;
      if (tooHard) {
        tHud.classList.add('hard');
        tHud.classList.toggle('deflected', n.deflectFlash > 0);
        tFill.style.width = '100%';
        tSub.textContent = `Need BP ${n.def.hardness} (You have ${pick.breakPower})`;
      } else {
        tFill.style.width = `${Math.max(0, (n.hp / n.maxHp) * 100)}%`;
        tSub.textContent = `${Math.ceil(n.hp)} / ${n.maxHp} HP · BP ${n.def.hardness}`;
      }
    } else {
      ret.classList.remove('hot');
      wHover.classList.remove('visible');
      tHud.classList.remove('visible', 'enemy', 'wall', 'hard', 'deflected');
      prompt.classList.remove('visible');
    }
  } else if (!state.started) {
    camera.position.set(Math.sin(elapsed * 0.25) * 1.4, 2.25, 31.5);
    camera.rotation.z = 0;
    camera.lookAt(-1.2, 1.8, 12);
  }

  // Update Rockling enemies
  updateEnemies(
    dt,
    elapsed,
    player,
    cart,
    !state.started || state.shopOpen || state.dead,
    (dmg, enemy) => {
      const died = damagePlayer(dmg);
      sinceHitTimer = 0;
      playTone(135, 'sawtooth', 0.16, 0.24, 58, 0.25);
      if (died) {
        triggerPlayerDeath(enemy ? `Overwhelmed by a ${enemy.name}.` : 'Collapsed in the mine.');
      }
    }
  );

  // Update barrier walls wobble & flash
  for (let i = 0; i < sectionWalls.length; i++) {
    const w = sectionWalls[i];
    if (w.broken) continue;
    const force = -150 * w.wobble - 12 * w.wobbleVel;
    w.wobbleVel += force * dt;
    w.wobble += w.wobbleVel * dt;
    w.group.rotation.x = w.wobble * 0.012;

    if (w.deflectFlash > 0) {
      w.deflectFlash -= dt;
      w.coreMat.emissive.setHex(0xffe0a0);
      w.coreMat.emissiveIntensity = 0.95;
    } else if (w.flashTimer > 0) {
      w.flashTimer -= dt;
      w.coreMat.emissive.setHex(0xffffff);
      w.coreMat.emissiveIntensity = 0.65;
    } else {
      w.coreMat.emissive.setHex(0x3b1f0c);
      w.coreMat.emissiveIntensity = 0.45;
    }
  }

  // Update Ore Nodes (reroll mutation/size on respawn, keep wall quaternion orientation)
  for (let i = 0; i < oreNodes.length; i++) {
    const n = oreNodes[i];
    if (!n.alive) {
      n.respawnTimer -= dt;
      if (n.respawnTimer <= 0) {
        resetAndRerollNode(n);
      }
      continue;
    }
    if (n.baseScale < n.targetScale) {
      n.baseScale = Math.min(n.targetScale, n.baseScale + dt * 2.5);
    }
    const force = -160 * n.wobble - 12 * n.wobbleVel;
    n.wobbleVel += force * dt;
    n.wobble += n.wobbleVel * dt;
    tmpEuler.set(n.wobble * 0.04, 0, n.wobble * 0.06);
    tmpQuat.setFromEuler(tmpEuler);
    n.group.quaternion.copy(n.baseQuat).multiply(tmpQuat);

    const sq = 1 + Math.abs(n.wobble) * 0.04;
    n.group.scale.set(n.baseScale * sq, n.baseScale / sq, n.baseScale * sq);

    if (n.deflectFlash > 0) {
      n.deflectFlash -= dt;
      n.rockMat.emissive.setHex(0xffe0a0);
      n.rockMat.emissiveIntensity = 0.9;
      n.crystalMat.emissiveIntensity = Math.max(3.6, n.crystalBaseEmissive + 1.8);
      if (n.plateMat.visible) n.plateMat.emissiveIntensity = Math.max(2.6, n.plateBaseEmissive + 1.2);
    } else if (n.flashTimer > 0) {
      n.flashTimer -= dt;
      n.rockMat.emissive.setHex(0xffffff);
      n.rockMat.emissiveIntensity = 0.65;
      n.crystalMat.emissiveIntensity = Math.max(3.2, n.crystalBaseEmissive + 1.4);
      if (n.plateMat.visible) n.plateMat.emissiveIntensity = Math.max(2.2, n.plateBaseEmissive + 1.0);
    } else {
      n.rockMat.emissive.setHex(0x000000);
      n.rockMat.emissiveIntensity = 0;
      const pulse = n.mutDef.rank >= 4 ? Math.sin(elapsed * 3.8 + n.group.position.z) * 0.22 : 0;
      n.crystalMat.emissiveIntensity = n.crystalBaseEmissive + pulse;
      if (n.plateMat.visible) n.plateMat.emissiveIntensity = n.plateBaseEmissive + pulse;
    }
  }

  // Update particles (preserve per-particle elongation + dispose materials cleanly)
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      if (p.mesh.material) p.mesh.material.dispose();
      scene.remove(p.mesh);
      particles.splice(i, 1);
      continue;
    }
    p.vy -= 12 * dt;
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.y += p.vy * dt;
    p.mesh.position.z += p.vz * dt;
    p.mesh.rotation.x += dt * 6;
    const k = Math.max(0.01, p.life / p.maxLife);
    p.mesh.scale.set(p.baseSX * k, p.baseSY * k, p.baseSZ * k);
  }

  // Update dropped ore crystals & death piles
  for (let i = 0; i < drops.length; i++) {
    const d = drops[i];
    if (!d.settled) {
      d.vy -= 11 * dt;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;

      if (d.mesh.position.z <= CAVE_START_Z) {
        const cx = spineX(d.mesh.position.z);
        const hw = Math.max(1.2, halfWidth(d.mesh.position.z) - 0.8);
        d.mesh.position.x = Math.max(cx - hw, Math.min(cx + hw, d.mesh.position.x));
      }

      const sz = SIZE_MODIFIERS[d.sizeId] || SIZE_MODIFIERS.normal;
      d.floor = floorY(d.mesh.position.z) + (d.isDeathDrop ? 0.22 : 0.18) * sz.dropScale;

      if (d.mesh.position.y <= d.floor) {
        d.mesh.position.y = d.floor;
        if (Math.abs(d.vy) > 1.2) {
          d.vy *= -0.35;
          d.vx *= 0.6;
          d.vz *= 0.6;
        } else {
          d.settled = true;
        }
      }
    } else {
      d.mesh.rotation.y += dt * 1.6;
      d.mesh.position.y = d.floor + 0.08 + Math.sin(elapsed * 3.2 + d.phase) * 0.06;
    }
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

if (document.readyState === 'complete') {
  animate();
} else {
  window.addEventListener('load', () => animate());
}
