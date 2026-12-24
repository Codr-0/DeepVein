import { DROP_SIZES } from './data.js';
import { floorY } from './geometry.js';
import { oreTex, oreBump, glowTex } from './textures.js';
import { scene, camera } from './scene.js';

// =========================================================================
// 12. PARTICLES, METALLIC DEFLECT SPARKS & PURE ORE DROPS
// =========================================================================
export const particles = [];
export const drops = [];

export function spawnBurst(pos, color, count, power = 1) {
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.08, 0.08),
      new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0x55525a : color })
    );
    m.position.copy(pos);
    scene.add(m);
    particles.push({
      mesh: m,
      vx: (Math.random() - 0.5) * 4.5 * power,
      vy: (1.5 + Math.random() * 3.8) * power,
      vz: (Math.random() - 0.5) * 4.5 * power,
      life: 0.45 + Math.random() * 0.35
    });
  }
}

export function spawnDeflectSparks(pos) {
  const toCam = camera.position.clone().sub(pos).normalize();
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.055, 0.14),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffffff : 0xffd26b })
    );
    m.position.copy(pos);
    scene.add(m);
    const vx = toCam.x * (2.6 + Math.random() * 2.5) + (Math.random() - 0.5) * 5.2;
    const vy = 1.6 + Math.random() * 4.2;
    const vz = toCam.z * (2.6 + Math.random() * 2.5) + (Math.random() - 0.5) * 5.2;
    particles.push({
      mesh: m,
      vx, vy, vz,
      life: 0.28 + Math.random() * 0.22
    });
  }
}

export function spawnDrops(oreNode, brokeOnCrit) {
  const count = 3 + Math.floor(Math.random() * 3);
  const fy = floorY(oreNode.group.position.z);
  for (let i = 0; i < count; i++) {
    const roll = Math.random();
    const largeChance = brokeOnCrit ? 0.24 : 0.13;
    const sizeId = roll < largeChance ? 'large' : (roll < largeChance + 0.32 ? 'medium' : 'small');
    const sz = DROP_SIZES[sizeId];

    const g = new THREE.Group();
    const gemMat = new THREE.MeshStandardMaterial({
      color: oreNode.def.color, map: oreTex, bumpMap: oreBump, bumpScale: 0.09,
      emissive: oreNode.def.color,
      emissiveIntensity: sizeId === 'large' ? 1.5 : 1.2,
      roughness: 0.18, metalness: 0.22, flatShading: true
    });
    const mainCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.18 * sz.scale, 0), gemMat);
    mainCrystal.scale.set(0.85, 1.28, 0.85);
    g.add(mainCrystal);

    if (sizeId === 'large') {
      const shard1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.13 * sz.scale, 0), gemMat);
      shard1.position.set(0.14, -0.05, 0.08); shard1.rotation.set(0.4, 0.3, -0.5);
      const shard2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.11 * sz.scale, 0), gemMat);
      shard2.position.set(-0.12, -0.04, -0.07); shard2.rotation.set(-0.3, 0.8, 0.45);
      const aura = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, color: oreNode.def.color, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.55, depthWrite: false
      }));
      aura.scale.set(0.95, 0.95, 1);
      g.add(shard1, shard2, aura);
    }

    g.position.copy(oreNode.group.position);
    scene.add(g);

    const ang = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    drops.push({
      oreId: oreNode.oreId,
      sizeId,
      mesh: g,
      vx: Math.cos(ang) * (1.2 + Math.random() * 1.4),
      vy: 3.3 + Math.random() * 1.6,
      vz: Math.sin(ang) * (1.2 + Math.random() * 1.4),
      floor: fy + 0.16 * sz.scale,
      settled: false,
      phase: Math.random() * 6.28
    });
  }
}
