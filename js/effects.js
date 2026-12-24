import { ORES, SIZE_MODIFIERS, MUTATIONS } from './data.js';
import { floorY } from './geometry.js';
import { oreTex, oreBump, rustTex, crystalTex, glowTex } from './textures.js';
import { scene, camera } from './scene.js';

// =========================================================================
// 12. PARTICLES, SPARKS, MUTATED ORE DROPS, WALL SHATTERS & DEATH PILES
// =========================================================================
export const particles = [];
export const drops = [];

// Shared particle geometry to eliminate per-burst geometry churn
const UNIT_BOX_GEO = new THREE.BoxGeometry(1, 1, 1);

export function disposeDropMesh(obj) {
  obj.traverse(child => {
    if (child.geometry && child.geometry !== UNIT_BOX_GEO) {
      child.geometry.dispose();
    }
    if (child.material) {
      if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
      else child.material.dispose();
    }
  });
}

function addParticle(pos, color, sx, sy, sz, vx, vy, vz, life) {
  const m = new THREE.Mesh(UNIT_BOX_GEO, new THREE.MeshBasicMaterial({ color }));
  m.scale.set(sx, sy, sz);
  m.position.copy(pos);
  scene.add(m);
  particles.push({ mesh: m, baseSX: sx, baseSY: sy, baseSZ: sz, vx, vy, vz, life, maxLife: life });
}

export function spawnBurst(pos, color, count, power = 1) {
  for (let i = 0; i < count; i++) {
    addParticle(
      pos,
      i % 3 === 0 ? 0x55525a : color,
      0.09, 0.09, 0.09,
      (Math.random() - 0.5) * 4.8 * power,
      (1.5 + Math.random() * 4.0) * power,
      (Math.random() - 0.5) * 4.8 * power,
      0.45 + Math.random() * 0.35
    );
  }
}

export function spawnWallShatterBurst(wall) {
  const origin = new THREE.Vector3(wall.x, wall.y + Math.min(3.5, wall.ch * 0.4), wall.z);
  const tmp = new THREE.Vector3();
  for (let i = 0; i < 42; i++) {
    const isSpark = i % 4 === 0;
    tmp.set(
      origin.x + (Math.random() - 0.5) * wall.hw * 1.1,
      origin.y + (Math.random() - 0.5) * 3.0,
      origin.z + (Math.random() - 0.5) * 1.0
    );
    addParticle(
      tmp,
      isSpark ? 0xffc04d : (i % 2 === 0 ? 0x4b444c : 0x2c272c),
      isSpark ? 0.14 : 0.36,
      isSpark ? 0.14 : 0.32,
      isSpark ? 0.18 : 0.30,
      (Math.random() - 0.5) * 10.5,
      2.2 + Math.random() * 6.5,
      (Math.random() - 0.5) * 11.5,
      0.7 + Math.random() * 0.55
    );
  }
}

export function spawnDeflectSparks(pos) {
  const toCam = camera.position.clone().sub(pos).normalize();
  for (let i = 0; i < 16; i++) {
    addParticle(
      pos,
      i % 2 === 0 ? 0xffffff : 0xffd26b,
      0.055, 0.055, 0.14,
      toCam.x * (2.6 + Math.random() * 2.5) + (Math.random() - 0.5) * 5.2,
      1.6 + Math.random() * 4.2,
      toCam.z * (2.6 + Math.random() * 2.5) + (Math.random() - 0.5) * 5.2,
      0.28 + Math.random() * 0.22
    );
  }
}

function buildDropMesh(oreDef, sizeDef, mutDef, qty = 1) {
  const g = new THREE.Group();
  const isRust = mutDef.id === 'rust';
  const useCrystalMap = mutDef.id === 'crystal';
  const gemMat = new THREE.MeshStandardMaterial({
    color: isRust ? 0x9c5834 : oreDef.color,
    map: isRust ? rustTex : (useCrystalMap ? crystalTex : oreTex),
    bumpMap: oreBump,
    bumpScale: 0.09,
    emissive: isRust ? 0x451f0e : oreDef.color,
    emissiveIntensity: isRust ? 0.22 : (oreDef.emissive * 0.9 + mutDef.emissive * 0.4),
    roughness: isRust ? 0.9 : mutDef.roughness,
    metalness: isRust ? 0.12 : Math.max(0.24, mutDef.metalness),
    flatShading: true
  });

  const sc = sizeDef.dropScale * (qty > 1 ? 1.2 : 1.0);
  const mainCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.18 * sc, 0), gemMat);
  mainCrystal.scale.set(0.85, 1.28, 0.85);
  g.add(mainCrystal);

  if (sizeDef.id === 'large' || mutDef.rank >= 2 || qty > 1) {
    const sMat = mutDef.rank >= 2
      ? new THREE.MeshStandardMaterial({
          color: mutDef.color,
          emissive: mutDef.haloColor,
          emissiveIntensity: mutDef.emissive,
          roughness: mutDef.roughness,
          metalness: mutDef.metalness,
          flatShading: true
        })
      : gemMat;
    const shard1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.12 * sc, 0), sMat);
    shard1.position.set(0.13 * sc, -0.04, 0.07 * sc);
    shard1.rotation.set(0.4, 0.3, -0.5);
    const shard2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.10 * sc, 0), sMat);
    shard2.position.set(-0.11 * sc, -0.04, -0.06 * sc);
    shard2.rotation.set(-0.3, 0.8, 0.45);
    g.add(shard1, shard2);
  }

  if (mutDef.rank >= 2 || sizeDef.id === 'large' || qty > 1) {
    const aura = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex,
      color: mutDef.rank >= 2 ? mutDef.haloColor : oreDef.color,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: mutDef.id === 'crystal' ? 0.8 : (mutDef.rank >= 3 ? 0.68 : 0.48),
      depthWrite: false
    }));
    const aScale = 0.85 + mutDef.rank * 0.14 + (qty > 1 ? 0.35 : 0);
    aura.scale.set(aScale, aScale, 1);
    g.add(aura);
  }
  return g;
}

export function spawnDrops(oreNode, brokeOnCrit) {
  const sz = oreNode.sizeDef || SIZE_MODIFIERS.normal;
  const mut = oreNode.mutDef || MUTATIONS.none;
  const range = sz.dropMax - sz.dropMin + 1;
  const count = sz.dropMin + Math.floor(Math.random() * range) + (brokeOnCrit ? 1 : 0);

  const spawnOrigin = oreNode.group.position.clone();
  if (oreNode.isWall && oreNode.wallNormal) {
    spawnOrigin.addScaledVector(oreNode.wallNormal, 0.85);
  }
  const fy = floorY(spawnOrigin.z);

  for (let i = 0; i < count; i++) {
    const g = buildDropMesh(oreNode.def, sz, mut, 1);
    g.position.copy(spawnOrigin);
    scene.add(g);

    const ang = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.5;
    let vx = Math.cos(ang) * (1.1 + Math.random() * 1.25);
    let vz = Math.sin(ang) * (1.1 + Math.random() * 1.25);
    if (oreNode.isWall && oreNode.wallNormal) {
      vx += oreNode.wallNormal.x * 1.35;
      vz += oreNode.wallNormal.z * 1.35;
    }

    drops.push({
      oreId: oreNode.oreId,
      sizeId: sz.id,
      mutationId: mut.id,
      qty: 1,
      isDeathDrop: false,
      mesh: g,
      vx,
      vy: 3.1 + Math.random() * 1.5,
      vz,
      floor: fy + 0.18 * sz.dropScale,
      settled: false,
      phase: Math.random() * 6.28
    });
  }
}

export function spawnEnemyDrop(enemy) {
  const oreDef = ORES[enemy.eyeOreId];
  if (!oreDef) return;
  const sz = enemy.isBig ? SIZE_MODIFIERS.normal : SIZE_MODIFIERS.small;
  const mut = MUTATIONS.none;
  const g = buildDropMesh(oreDef, sz, mut, 1);
  const pos = enemy.group.position;
  g.position.set(pos.x, pos.y + enemy.hitY, pos.z);
  scene.add(g);

  drops.push({
    oreId: enemy.eyeOreId,
    sizeId: sz.id,
    mutationId: mut.id,
    qty: 1,
    isDeathDrop: false,
    mesh: g,
    vx: (Math.random() - 0.5) * 1.6,
    vy: 3.2,
    vz: (Math.random() - 0.5) * 1.6,
    floor: floorY(pos.z) + 0.18 * sz.dropScale,
    settled: false,
    phase: Math.random() * 6.28
  });
}

// Drop every ore in the player's pack at the death spot (grouped per key for smooth performance)
export function spawnDeathOreDrops(invSnapshot, x, y, z) {
  const entries = Object.entries(invSnapshot).filter(([, c]) => c > 0);
  const fy = floorY(z);
  entries.forEach(([key, count], idx) => {
    const [oreId, rawSize = 'normal', mutId = 'none'] = key.split('|');
    const sizeId = rawSize === 'medium' ? 'normal' : rawSize;
    const oreDef = ORES[oreId];
    if (!oreDef) return;
    const sz = SIZE_MODIFIERS[sizeId] || SIZE_MODIFIERS.normal;
    const mut = MUTATIONS[mutId] || MUTATIONS.none;

    const g = buildDropMesh(oreDef, sz, mut, count);
    g.position.set(x, Math.max(y, fy + 0.65), z);
    scene.add(g);

    const ang = (idx / Math.max(1, entries.length)) * Math.PI * 2;
    const spread = Math.min(2.6, 0.75 + entries.length * 0.08);
    drops.push({
      oreId,
      sizeId: sz.id,
      mutationId: mut.id,
      qty: count,
      isDeathDrop: true,
      mesh: g,
      vx: Math.cos(ang) * spread,
      vy: 3.2 + Math.random() * 1.3,
      vz: Math.sin(ang) * spread,
      floor: fy + 0.22 * sz.dropScale,
      settled: false,
      phase: Math.random() * 6.28
    });
  });
}
