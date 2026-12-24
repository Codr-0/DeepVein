import { ORES, ZONES } from '../data.js';
import { spineX, floorY, halfWidth } from '../geometry.js';
import { objRockTex, objRockBump, oreTex, oreBump, glowTex } from '../textures.js';
import { scene } from '../scene.js';

// =========================================================================
// 9. SIMPLIFIED WATERTIGHT ORE NODES (UNIFIED WALL STONE TEXTURES)
// =========================================================================
export const oreNodes = [];
export const oreMeshes = [];

export function createOreNode(oreId, x, y, z) {
  const def = ORES[oreId];
  const group = new THREE.Group();
  group.position.set(x, y + 0.55, z);

  const rockMat = new THREE.MeshStandardMaterial({ color: 0xd8d4dc, map: objRockTex, bumpMap: objRockBump, bumpScale: 0.18, roughness: 0.94, metalness: 0.08, flatShading: true });
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), rockMat);
  rock.scale.set(1.12, 0.85, 1.0);
  group.add(rock);

  const subRock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), rockMat);
  subRock.position.set(0.62, -0.26, 0.35);
  subRock.scale.set(1.1, 0.72, 1.0);
  group.add(subRock);

  const crystalMat = new THREE.MeshStandardMaterial({
    color: def.color, map: oreTex, bumpMap: oreBump, bumpScale: 0.09,
    emissive: def.color, emissiveIntensity: def.emissive,
    roughness: 0.2, metalness: 0.2, flatShading: true
  });
  const crystals = [];
  for (let i = 0; i < 7; i++) {
    const phi = Math.acos(1 - 2 * ((i + 0.5) / 7));
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const chunk = new THREE.Mesh(new THREE.OctahedronGeometry(0.26 + (i % 2) * 0.06, 0), crystalMat);
    chunk.position.set(
      Math.sin(phi) * Math.cos(theta) * 0.76,
      Math.abs(Math.cos(phi)) * 0.62,
      Math.sin(phi) * Math.sin(theta) * 0.72
    );
    chunk.rotation.set(i * 0.7, i * 1.1, i * 0.4);
    chunk.scale.set(0.85, 1.35, 0.85);
    group.add(chunk);
    crystals.push(chunk);
  }

  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: def.color, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.36, depthWrite: false
  }));
  halo.scale.set(2.5, 2.5, 1);
  halo.position.y = 0.2;
  group.add(halo);

  scene.add(group);
  const node = {
    oreId, def, group, rock, rockMat, crystalMat, halo,
    hp: def.hp, maxHp: def.hp, alive: true, respawnTimer: 0,
    wobble: 0, wobbleVel: 0, flashTimer: 0, deflectFlash: 0, baseScale: 1
  };
  rock.userData.oreNode = node;
  subRock.userData.oreNode = node;
  crystals.forEach(c => c.userData.oreNode = node);
  oreNodes.push(node);
  oreMeshes.push(rock, subRock, ...crystals);
}

for (let zi = 1; zi < ZONES.length; zi++) {
  const zn = ZONES[zi];
  const count = 7;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const z = zn.zMax - 3 - t * (zn.zMax - zn.zMin - 6);
    const side = (i % 2 === 0 ? -1 : 1);
    const hw = halfWidth(z);
    const ox = side * (3.2 + Math.random() * Math.max(0.8, hw - 4.8));
    const oreId = zn.ores[i % zn.ores.length];
    createOreNode(oreId, spineX(z) + ox, floorY(z), z);
  }
}
