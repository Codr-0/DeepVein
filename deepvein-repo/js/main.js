import { ORES, DROP_SIZES } from './data.js';
import { state, getPick, bramState } from './state.js';
import { spineX, floorY, halfWidth, getZoneAtZ, colliders } from './geometry.js';
import { scene, camera, renderer, hemiLight, sunLight, player } from './scene.js';
import {
  firePos, flameSprite, fireLight, emberMeshes,
  bramDenPos, bramBody, bHead, bHelmet, walletHitbox
} from './world/outdoor.js';
import {
  CART_Z_MIN, CART_Z_MAX, cart, cartWheels, cartHitbox,
  syncCartTransform, lanternList, lightPool, dustMat
} from './world/cave.js';
import { oreNodes, oreMeshes } from './world/ores.js';
import { pickPivot, packPivot } from './viewmodel.js';
import { particles, drops, spawnBurst } from './effects.js';
import {
  playFootstep, sfxSwing, sfxCartHop, sfxStopperHit,
  updateAmbientAudio, updateCartRollAudio
} from './audio.js';
import { showToast } from './ui.js';
import { raycaster, targeting, performHit } from './interaction.js';
import { keys } from './input.js';

// =========================================================================
// 17. MAIN GAME LOOP
// =========================================================================
let lastTime = performance.now();
const clock = new THREE.Clock();
let zoneBannerTimer = null;

function animate() {
  requestAnimationFrame(animate);
  const now = performance.now();
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const elapsed = clock.getElapsedTime();

  // Animate Bram idle sway & friendly nod when buying/selling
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

  // Flicker lanterns & assign 8 closest PointLights from pool
  lanternList.forEach(l => {
    l.sprite.material.opacity = l.baseOp + Math.sin(elapsed * 4.5 + l.phase) * 0.12;
  });
  const sortedLanterns = lanternList.slice().sort((a, b) => a.pos.distanceToSquared(camera.position) - b.pos.distanceToSquared(camera.position));
  for (let i = 0; i < lightPool.length; i++) {
    const l = sortedLanterns[i];
    if (l) {
      lightPool[i].position.copy(l.pos);
      lightPool[i].color.setHex(l.color);
      lightPool[i].intensity = 1.3 + Math.sin(elapsed * 4.8 + l.phase) * 0.16;
    }
  }

  if (state.started && !state.shopOpen) {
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
      if (keys['KeyW'] || keys['ArrowUp'])   input += 1;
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

      if (cart.z > CART_Z_MAX) {
        const impactSpeed = Math.abs(cart.vel);
        cart.z = CART_Z_MAX;
        if (impactSpeed > 0.35) {
          sfxStopperHit(impactSpeed);
          state.shake = Math.min(0.28, state.shake + impactSpeed * 0.014);
          if (impactSpeed > 7) spawnBurst(new THREE.Vector3(cart.x, cart.y + 0.72, 5.55), 0xffb833, 14, 1.35);
        }
        cart.vel = -cart.vel * (impactSpeed > 6 ? 0.36 : 0.18);
        if (Math.abs(cart.vel) < 0.25) cart.vel = 0;
      } else if (cart.z < CART_Z_MIN) {
        const impactSpeed = Math.abs(cart.vel);
        cart.z = CART_Z_MIN;
        if (impactSpeed > 0.35) {
          sfxStopperHit(impactSpeed);
          state.shake = Math.min(0.28, state.shake + impactSpeed * 0.014);
          if (impactSpeed > 7) spawnBurst(new THREE.Vector3(cart.x, cart.y + 0.72, -346.2), 0xffb833, 14, 1.35);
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
      if (keys['KeyW'] || keys['ArrowUp'])    { mx += fwd.x; mz += fwd.z; }
      if (keys['KeyS'] || keys['ArrowDown'])  { mx -= fwd.x; mz -= fwd.z; }
      if (keys['KeyA'] || keys['ArrowLeft'])  { mx -= right.x; mz -= right.z; }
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
          playFootstep(player.z < 8);
        }
      }

      player.z = Math.max(-355, Math.min(41.5, player.z));
      if (player.z > 8) {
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
        const cx = spineX(player.z);
        const hw = halfWidth(player.z) - 1.0;
        player.x = Math.max(cx - hw, Math.min(cx + hw, player.x));
      }

      const targetFloor = floorY(player.z) + 1.65;
      player.vy -= 14.5 * dt;
      player.y += player.vy * dt;
      if (player.y <= targetFloor) { player.y = targetFloor; player.vy = 0; player.grounded = true; }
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

    // Zone detection & smooth visual/audio transitions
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
        document.getElementById('banner-title').textContent = zn.name;
        document.getElementById('banner-sub').textContent = zn.ores.map(id => ORES[id].name).join(' · ');
        const banner = document.getElementById('zone-banner');
        banner.classList.add('show');
        clearTimeout(zoneBannerTimer);
        zoneBannerTimer = setTimeout(() => banner.classList.remove('show'), 3200);
      }
      if (zn.id === 1 && !state.lampHintShown && !state.lampOn) {
        state.lampHintShown = true;
        showToast('Tip: Press [H] to toggle your helmet flashlight!', 'gold');
      }
    }

    // Camera shake & walk bob
    state.shake = Math.max(0, state.shake - dt * 0.45);
    const sx = (Math.random() - 0.5) * state.shake;
    const sy = (Math.random() - 0.5) * state.shake;
    const bobY = (cart.mountState === 'free' && moveLen > 0 && player.grounded) ? Math.sin(state.bobPhase) * 0.055 : Math.sin(elapsed * 1.8) * 0.01;
    camera.position.set(player.x + sx, player.y + bobY + sy, player.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;

    // Mining swing logic (3 varied animations avoiding immediate repeat)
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
        if (targeting.targetedOre) performHit(targeting.targetedOre, targeting.targetedOrePoint);
      }
      if (state.swingAnim >= 1) state.swingAnim = -1;
    }

    // Animate Pickaxe (floating, NO arm — 3-stage swing OR snappy deflection recoil)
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
          ox = 0.06 * kick;
          oy = 0.24 * kick;
          oz = 0.22 * kick;
          rx = 1.05 * kick + vib;
        } else if (state.deflectType === 1) {
          ox = 0.26 * kick;
          oy = 0.14 * kick;
          oz = 0.20 * kick;
          rx = 0.35 * kick;
          ry = 0.25 - 0.55 * kick;
          rz = -0.82 * kick + vib;
        } else {
          ox = -0.26 * kick;
          oy = 0.14 * kick;
          oz = 0.20 * kick;
          rx = 0.35 * kick;
          ry = 0.25 + 0.55 * kick;
          rz = 0.82 * kick - vib;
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
        ox = -0.14 * s;
        oy = 0.26 * w - 0.22 * s;
        oz = -0.20 * s;
        rx = 0.85 * w - 1.48 * s;
      } else if (state.swingType === 1) {
        ox = 0.24 * w - 0.58 * s;
        oy = 0.10 * w - 0.06 * s;
        oz = -0.18 * s;
        rx = 0.18 * w - 0.55 * s;
        ry = 0.25 - 0.45 * w + 0.85 * s;
        rz = -0.95 * w + 0.92 * s;
      } else {
        ox = -0.50 * w + 0.28 * s;
        oy = 0.08 * w - 0.05 * s;
        oz = -0.18 * s;
        rx = 0.22 * w - 0.52 * s;
        ry = 0.25 + 0.72 * w - 0.68 * s;
        rz = 1.10 * w - 1.05 * s;
      }
    }
    pickPivot.position.set(0.46 + ox + tuck, -0.34 + oy - tuck * 0.6, -0.68 + oz);
    pickPivot.rotation.set(rx, ry, rz);

    // Animate Hold-F 3D Backpack
    state.packLift += ((state.holdingPack ? 1 : 0) - state.packLift) * Math.min(1, dt * 10);
    packPivot.position.set(0, -1.05 + state.packLift * 0.98, -0.82);
    packPivot.rotation.x = -0.18 + state.packLift * 0.18;

    // Raycast for wallet, cart & ores
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const wHits = raycaster.intersectObject(walletHitbox, false);
    targeting.hoveringWallet = (wHits.length > 0 && wHits[0].distance <= 6.5);

    const cHits = raycaster.intersectObject(cartHitbox, false);
    const distToCart = Math.hypot(player.x - cart.x, player.z - cart.z);
    targeting.hoveringCart = (cart.mountState === 'free') && ((cHits.length > 0 && cHits[0].distance <= 4.6) || distToCart < 3.6);

    const hits = raycaster.intersectObjects(oreMeshes, false);
    targeting.targetedOre = null;
    targeting.targetedOrePoint = null;
    if (hits.length > 0 && hits[0].distance <= 4.5) {
      const n = hits[0].object.userData.oreNode;
      if (n && n.alive) {
        targeting.targetedOre = n;
        targeting.targetedOrePoint = hits[0].point.clone();
      }
    }

    targeting.nearBram = Math.hypot(player.x - bramDenPos.x, player.z - bramDenPos.z) < 5.6;

    targeting.targetedDropIdx = -1;
    let bestScore = 999;
    drops.forEach((d, idx) => {
      const dist = camera.position.distanceTo(d.mesh.position);
      if (dist < 4.9) {
        const toDrop = d.mesh.position.clone().sub(camera.position).normalize();
        const look = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        const dot = toDrop.dot(look);
        if (dot > 0.78 && dist < bestScore) { bestScore = dist; targeting.targetedDropIdx = idx; }
      }
    });

    const ret = document.getElementById('reticle');
    const tHud = document.getElementById('target-hud');
    const prompt = document.getElementById('prompt-pill');
    const wHover = document.getElementById('wallet-hover');

    if (targeting.hoveringWallet) {
      ret.classList.add('hot');
      tHud.classList.remove('visible', 'hard', 'deflected');
      prompt.classList.remove('visible');
      document.getElementById('wallet-amount').textContent = `Wallet: $${state.gold.toLocaleString()}`;
      wHover.classList.add('visible');
    } else if (targeting.targetedDropIdx >= 0) {
      const d = drops[targeting.targetedDropIdx];
      const ore = ORES[d.oreId];
      const sz = DROP_SIZES[d.sizeId];
      ret.classList.add('hot');
      wHover.classList.remove('visible');
      tHud.classList.remove('visible', 'hard', 'deflected');
      prompt.innerHTML = `[E] Pick up <span style="color:${ore.hex}">${sz.label} ${ore.name}</span>`;
      prompt.classList.add('visible');
    } else if (targeting.hoveringCart && !targeting.targetedOre) {
      ret.classList.add('hot');
      wHover.classList.remove('visible');
      tHud.classList.remove('visible', 'hard', 'deflected');
      prompt.textContent = '[E] Hop in Cart';
      prompt.classList.add('visible');
    } else if (targeting.nearBram && !targeting.targetedOre) {
      ret.classList.add('hot');
      wHover.classList.remove('visible');
      tHud.classList.remove('visible', 'hard', 'deflected');
      prompt.textContent = '[E] Shop (Bram)';
      prompt.classList.add('visible');
    } else if (targeting.targetedOre) {
      ret.classList.add('hot');
      wHover.classList.remove('visible');
      prompt.classList.remove('visible');
      tHud.classList.add('visible');
      document.getElementById('target-name').textContent = targeting.targetedOre.def.name;
      const tooHard = getPick().id < targeting.targetedOre.def.reqPick;
      if (tooHard) {
        tHud.classList.add('hard');
        tHud.classList.toggle('deflected', targeting.targetedOre.deflectFlash > 0);
        document.getElementById('target-hp-fill').style.width = '100%';
        document.getElementById('target-sub').textContent = 'Too hard — cannot break';
      } else {
        tHud.classList.remove('hard', 'deflected');
        document.getElementById('target-hp-fill').style.width = `${(targeting.targetedOre.hp / targeting.targetedOre.maxHp) * 100}%`;
        document.getElementById('target-sub').textContent = `${Math.ceil(targeting.targetedOre.hp)} / ${targeting.targetedOre.maxHp} HP`;
      }
    } else {
      ret.classList.remove('hot');
      wHover.classList.remove('visible');
      tHud.classList.remove('visible', 'hard', 'deflected');
      prompt.classList.remove('visible');
    }
  } else if (!state.started) {
    camera.position.set(Math.sin(elapsed * 0.25) * 1.4, 2.25, 31.5);
    camera.lookAt(-1.2, 1.8, 12);
  }

  // Update Ore Wobble, Flash, Deflect Flash & Respawn
  oreNodes.forEach(n => {
    if (!n.alive) {
      n.respawnTimer -= dt;
      if (n.respawnTimer <= 0) {
        n.alive = true; n.hp = n.maxHp; n.group.visible = true; n.baseScale = 0.05;
      }
      return;
    }
    if (n.baseScale < 1) n.baseScale = Math.min(1, n.baseScale + dt * 2.5);
    const force = -160 * n.wobble - 12 * n.wobbleVel;
    n.wobbleVel += force * dt;
    n.wobble += n.wobbleVel * dt;
    n.group.rotation.z = n.wobble * 0.06;
    n.group.rotation.x = n.wobble * 0.04;
    const sq = 1 + Math.abs(n.wobble) * 0.04;
    n.group.scale.set(n.baseScale * sq, n.baseScale / sq, n.baseScale * sq);

    if (n.deflectFlash > 0) {
      n.deflectFlash -= dt;
      n.rockMat.emissive.setHex(0xffe0a0);
      n.rockMat.emissiveIntensity = 0.9;
      n.crystalMat.emissiveIntensity = 3.8;
    } else if (n.flashTimer > 0) {
      n.flashTimer -= dt;
      n.rockMat.emissive.setHex(0xffffff);
      n.rockMat.emissiveIntensity = 0.65;
      n.crystalMat.emissiveIntensity = 3.2;
    } else {
      n.rockMat.emissive.setHex(0x000000);
      n.rockMat.emissiveIntensity = 0;
      n.crystalMat.emissiveIntensity = n.def.emissive;
    }
  });

  // Update particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { scene.remove(p.mesh); particles.splice(i, 1); continue; }
    p.vy -= 12 * dt;
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.y += p.vy * dt;
    p.mesh.position.z += p.vz * dt;
    p.mesh.rotation.x += dt * 6;
    p.mesh.scale.setScalar(Math.max(0.01, p.life * 1.4));
  }

  // Update dropped pure ore crystals
  drops.forEach(d => {
    if (!d.settled) {
      d.vy -= 11 * dt;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;
      if (d.mesh.position.y <= d.floor) {
        d.mesh.position.y = d.floor;
        if (Math.abs(d.vy) > 1.2) { d.vy *= -0.35; d.vx *= 0.6; d.vz *= 0.6; }
        else { d.settled = true; }
      }
    } else {
      d.mesh.rotation.y += dt * 1.6;
      d.mesh.position.y = d.floor + 0.08 + Math.sin(elapsed * 3.2 + d.phase) * 0.06;
    }
  });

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
