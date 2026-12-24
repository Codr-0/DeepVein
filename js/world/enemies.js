import { ORES, ZONES } from '../data.js';
import { spineX, floorY, halfWidth, resolveMazeCollisions } from '../geometry.js';
import { objRockTex, objRockBump, glowTex } from '../textures.js';
import { scene } from '../scene.js';
import { sectionWalls } from './cave.js';

// =========================================================================
// ROCK PET ENEMIES (Tiny arms, tiny legs, ore-circle eyes + Big variant)
// =========================================================================
export const enemies = [];
export const enemyMeshes = [];
const spawnedZones = new Set();

const TIER_STATS = {
  1: { hp: 28,    dmg: 4,  speed: 2.15 },
  2: { hp: 75,    dmg: 5,  speed: 2.25 },
  3: { hp: 170,   dmg: 6,  speed: 2.35 },
  4: { hp: 390,   dmg: 7,  speed: 2.45 },
  5: { hp: 920,   dmg: 8,  speed: 2.55 },
  6: { hp: 2100,  dmg: 9,  speed: 2.65 },
  7: { hp: 5200,  dmg: 11, speed: 2.75 },
  8: { hp: 14000, dmg: 13, speed: 2.85 }
};

function createRockPet(zn, x, z, isBig) {
  const tier = Math.max(1, Math.min(8, zn.enemyTier || 1));
  const stats = TIER_STATS[tier];
  const eyeOreId = zn.ores[isBig && zn.ores.length > 1 ? 1 : 0] || 'coal';
  const eyeDef = ORES[eyeOreId];
  const sc = isBig ? 1.68 : 0.96 + Math.random() * 0.14;

  const group = new THREE.Group();
  const fy = floorY(z);
  group.position.set(x, fy, z);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: isBig ? 0x625a66 : 0x7e7680,
    map: objRockTex,
    bumpMap: objRockBump,
    bumpScale: 0.16,
    roughness: 0.94,
    metalness: 0.08,
    flatShading: true
  });

  // Chunky pet-rock torso
  const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), bodyMat);
  body.position.set(0, 0.56, 0);
  body.scale.set(1.08, 0.95, 0.96);
  group.add(body);

  // Small top pebble crest on big variant so silhouettes read instantly
  if (isBig) {
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), bodyMat);
    crest.position.set(0, 0.96, -0.05);
    crest.scale.set(1.1, 0.9, 0.7);
    group.add(crest);
  }

  // Glowing Ore-Circle Eyes on front (+Z) face
  const eyeMat = new THREE.MeshStandardMaterial({
    color: eyeDef.color,
    emissive: eyeDef.color,
    emissiveIntensity: 1.55,
    roughness: 0.18,
    metalness: 0.25
  });
  const rimMat = new THREE.MeshBasicMaterial({ color: 0x16141a });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const eyeParts = [];
  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.CircleGeometry(0.115, 14), rimMat);
    rim.position.set(side * 0.18, 0.64, 0.415);
    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.092, 14), eyeMat);
    eye.position.set(side * 0.18, 0.64, 0.422);
    const glint = new THREE.Mesh(new THREE.CircleGeometry(0.03, 10), pupilMat);
    glint.position.set(side * 0.18 + 0.025, 0.665, 0.428);
    group.add(rim, eye, glint);
    eyeParts.push(eye);
  }

  // Subtle eye glow sprite so critters stay noticeable in dark shafts
  const eyeGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: eyeDef.color, blending: THREE.AdditiveBlending, transparent: true, opacity: isBig ? 0.55 : 0.36, depthWrite: false
  }));
  eyeGlow.position.set(0, 0.64, 0.5);
  eyeGlow.scale.set(isBig ? 1.05 : 0.78, isBig ? 0.65 : 0.5, 1);
  group.add(eyeGlow);

  // Tiny hinged arms
  const armL = new THREE.Group();
  armL.position.set(-0.46, 0.54, 0.08);
  const armLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.34, 6), bodyMat);
  armLMesh.position.set(-0.08, -0.1, 0.1);
  armLMesh.rotation.set(0.8, 0, 0.55);
  armL.add(armLMesh);

  const armR = new THREE.Group();
  armR.position.set(0.46, 0.54, 0.08);
  const armRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.34, 6), bodyMat);
  armRMesh.position.set(0.08, -0.1, 0.1);
  armRMesh.rotation.set(0.8, 0, -0.55);
  armR.add(armRMesh);
  group.add(armL, armR);

  // Tiny stubby legs
  const legL = new THREE.Group();
  legL.position.set(-0.2, 0.24, 0);
  const legLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.28, 6), bodyMat);
  legLMesh.position.set(0, -0.1, 0);
  legL.add(legLMesh);

  const legR = new THREE.Group();
  legR.position.set(0.2, 0.24, 0);
  const legRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.28, 6), bodyMat);
  legRMesh.position.set(0, -0.1, 0);
  legR.add(legRMesh);
  group.add(legL, legR);

  group.scale.setScalar(sc);
  scene.add(group);

  const maxHp = Math.round(stats.hp * (isBig ? 2.4 : 1));
  const enemy = {
    name: isBig ? `Big ${eyeDef.name} Rockling` : `${eyeDef.name} Rockling`,
    zoneId: zn.id,
    zoneMin: zn.zMin,
    zoneMax: zn.zMax,
    isBig,
    eyeOreId,
    eyeDef,
    group,
    body,
    bodyMat,
    eyeMat,
    armL,
    armR,
    legL,
    legR,
    spawnX: x,
    spawnZ: z,
    radius: (isBig ? 0.85 : 0.52),
    hitY: 0.58 * sc,
    hp: maxHp,
    maxHp,
    damage: Math.round(stats.dmg * (isBig ? 1.65 : 1)),
    speed: stats.speed * (isBig ? 0.84 : 1),
    attackCooldown: isBig ? 1.8 : 1.4,
    attackTimer: 0.4,
    vx: 0,
    vz: 0,
    hopPhase: Math.random() * 6.28,
    flashTimer: 0,
    wobble: 0,
    wobbleVel: 0,
    lungeTimer: 0,
    alive: true,
    respawnTimer: 0
  };

  const hitTargets = [body, armLMesh, armRMesh, legLMesh, legRMesh, ...eyeParts];
  hitTargets.forEach(m => { m.userData.enemy = enemy; });
  enemyMeshes.push(...hitTargets);
  enemies.push(enemy);
  return enemy;
}

export function ensureSectionEnemies(zoneId) {
  if (spawnedZones.has(zoneId)) return;
  const zn = ZONES[zoneId];
  if (!zn || !zn.hasEnemies || !zn.enemyCount) return;
  spawnedZones.add(zoneId);

  const count = zn.enemyCount;
  const bigIndex = (count >= 2 && (zoneId >= 3 || Math.random() < 0.45))
    ? count - 1
    : (Math.random() < 0.25 ? 0 : -1);

  for (let i = 0; i < count; i++) {
    const isBig = (i === bigIndex);
    const t = (i + 0.5) / count;
    // Keep slightly back from the section entry/wall so enemies never spawn directly inside the player's face
    const z = zn.zMax - 10 - t * (zn.zMax - zn.zMin - 18);
    const hw = halfWidth(z);
    const side = (i % 2 === 0 ? -1 : 1);
    const ox = side * Math.min(hw - 2.0, 2.2 + Math.random() * 2.4);
    createRockPet(zn, spineX(z) + ox, z, isBig);
  }
}

function isBlockedByBarrier(zA, zB) {
  const minZ = Math.min(zA, zB);
  const maxZ = Math.max(zA, zB);
  for (let i = 0; i < sectionWalls.length; i++) {
    const w = sectionWalls[i];
    if (!w.broken && w.z > minZ && w.z < maxZ) return true;
  }
  return false;
}

export function damageEnemy(enemy, dmg, fromX, fromZ) {
  if (!enemy || !enemy.alive) return false;
  enemy.hp -= dmg;
  enemy.flashTimer = 0.12;
  enemy.wobbleVel += 14;
  const dx = enemy.group.position.x - fromX;
  const dz = enemy.group.position.z - fromZ;
  const len = Math.hypot(dx, dz) || 1;
  const kb = enemy.isBig ? 2.6 : 4.4;
  enemy.vx += (dx / len) * kb;
  enemy.vz += (dz / len) * kb;

  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.alive = false;
    enemy.respawnTimer = 42;
    enemy.group.visible = false;
    return true;
  }
  return false;
}

export function updateEnemies(dt, elapsed, player, cart, paused, onHitPlayer) {
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (!e.alive) {
      if (!paused) {
        e.respawnTimer -= dt;
        const distFromSpawn = Math.hypot(player.x - e.spawnX, player.z - e.spawnZ);
        if (e.respawnTimer <= 0 && distFromSpawn > 14) {
          e.alive = true;
          e.hp = e.maxHp;
          e.vx = 0; e.vz = 0;
          e.group.position.set(e.spawnX, floorY(e.spawnZ), e.spawnZ);
          e.group.visible = true;
        }
      }
      continue;
    }

    // Flash & spring wobble decay
    if (e.flashTimer > 0) {
      e.flashTimer -= dt;
      e.bodyMat.emissive.setHex(0xffffff);
      e.bodyMat.emissiveIntensity = 0.72;
      e.eyeMat.emissiveIntensity = 3.2;
    } else {
      e.bodyMat.emissive.setHex(0x000000);
      e.bodyMat.emissiveIntensity = 0;
      e.eyeMat.emissiveIntensity = 1.55 + Math.sin(elapsed * 3.5 + e.hopPhase) * 0.2;
    }

    const force = -150 * e.wobble - 12 * e.wobbleVel;
    e.wobbleVel += force * dt;
    e.wobble += e.wobbleVel * dt;
    e.body.rotation.z = e.wobble * 0.08;

    if (paused) continue;

    e.attackTimer = Math.max(0, e.attackTimer - dt);
    e.lungeTimer = Math.max(0, e.lungeTimer - dt);

    // Apply knockback decay
    e.group.position.x += e.vx * dt;
    e.group.position.z += e.vz * dt;
    e.vx *= Math.max(0, 1 - dt * 6.5);
    e.vz *= Math.max(0, 1 - dt * 6.5);

    const dx = player.x - e.group.position.x;
    const dz = player.z - e.group.position.z;
    const dist = Math.hypot(dx, dz);
    const sameSideOfWall = !isBlockedByBarrier(e.group.position.z, player.z);
    const chasing = sameSideOfWall && player.z < 7.2 && dist < 24;

    if (chasing && dist > 0.05) {
      const targetYaw = Math.atan2(dx, dz);
      e.group.rotation.y = targetYaw;

      const stopDist = e.radius + 1.15;
      if (dist > stopDist) {
        const move = e.speed * dt;
        e.group.position.x += (dx / dist) * move;
        e.group.position.z += (dz / dist) * move;
        e.hopPhase += dt * (e.isBig ? 7.2 : 10.2);

        // Cute waddle animation
        const swing = Math.sin(e.hopPhase);
        e.legL.rotation.x = swing * 0.72;
        e.legR.rotation.x = -swing * 0.72;
        e.armL.rotation.x = -swing * 0.55;
        e.armR.rotation.x = swing * 0.55;
        e.body.position.y = 0.56 + Math.abs(swing) * 0.07;
      } else {
        e.legL.rotation.x *= 0.85;
        e.legR.rotation.x *= 0.85;
        // Nibble attack!
        if (e.attackTimer <= 0) {
          e.attackTimer = e.attackCooldown;
          e.lungeTimer = 0.25;
          onHitPlayer(e.damage, e);
        }
      }

      if (e.lungeTimer > 0) {
        const lk = Math.sin((e.lungeTimer / 0.25) * Math.PI);
        e.armL.rotation.x = -1.25 * lk;
        e.armR.rotation.x = -1.25 * lk;
        e.body.rotation.x = 0.28 * lk;
      } else {
        e.body.rotation.x *= 0.85;
      }
    } else {
      // Gentle idle breathing
      e.hopPhase += dt * 2.2;
      e.body.position.y = 0.56 + Math.sin(e.hopPhase) * 0.025;
      e.armL.rotation.x = Math.sin(e.hopPhase) * 0.08;
      e.armR.rotation.x = -Math.sin(e.hopPhase) * 0.08;
      e.legL.rotation.x = 0;
      e.legR.rotation.x = 0;
    }

    // Fast-moving minecart bumps enemies sideways!
    if (cart.mountState === 'riding' && Math.abs(cart.vel) > 4.5) {
      const cdx = e.group.position.x - cart.x;
      const cdz = e.group.position.z - cart.z;
      const cdist = Math.hypot(cdx, cdz);
      if (cdist < e.radius + 1.25) {
        const pushDir = cdx >= 0 ? 1 : -1;
        e.vx += pushDir * 8.5;
        e.vz += -Math.sign(cart.vel) * 4.5;
        e.wobbleVel += 18;
        e.flashTimer = 0.1;
      }
    }

    // Keep rock pets cleanly inside their cave corridor & off the surface
    e.group.position.z = Math.max(e.zoneMin + 1.8, Math.min(Math.min(6.5, e.zoneMax - 1.8), e.group.position.z));
    const cx = spineX(e.group.position.z);
    const hw = halfWidth(e.group.position.z) - e.radius - 0.65;
    e.group.position.x = Math.max(cx - hw, Math.min(cx + hw, e.group.position.x));
    resolveMazeCollisions(e.group.position, e.radius);
    e.group.position.y = floorY(e.group.position.z);
  }
}
