import {
  ORES, ZONES, MUTATIONS, SIZE_MODIFIERS,
  rollMutation, rollSizeModifier, formatOreItemName
} from '../data.js';
import {
  spineX, floorY, halfWidth, getWallPointAndNormal, mazePillars
} from '../geometry.js';
import {
  objRockTex, objRockBump, oreTex, oreBump, rustTex, crystalTex, glowTex
} from '../textures.js';
import { scene } from '../scene.js';
import { sectionWalls } from './cave.js';

// =========================================================================
// 9. ORE NODES (Floor + Reachable Wall Spawns, Mutations & Size Modifiers)
// =========================================================================
export const oreNodes = [];
export const oreMeshes = [];
const UP_VEC = new THREE.Vector3(0, 1, 0);

function applyNodeVisuals(node) {
  const def = node.def;
  const mut = node.mutDef;
  const sz = node.sizeDef;

  if (mut.id === 'rust') {
    node.rockMat.map = rustTex;
    node.rockMat.color.setHex(0x9a6448);
    node.crystalMat.map = rustTex;
    node.crystalMat.color.setHex(0x9c5530);
    node.crystalMat.emissive.setHex(0x5c2b12);
    node.crystalMat.emissiveIntensity = Math.max(0.18, def.emissive * 0.35);
    node.crystalMat.roughness = 0.92;
    node.crystalMat.metalness = 0.12;
    node.plateMat.visible = false;
    node.halo.material.color.setHex(0x6e3116);
    node.halo.material.opacity = 0.16;
  } else if (mut.id === 'none') {
    node.rockMat.map = objRockTex;
    node.rockMat.color.setHex(0xd8d4dc);
    node.crystalMat.map = oreTex;
    node.crystalMat.color.setHex(def.color);
    node.crystalMat.emissive.setHex(def.color);
    node.crystalMat.emissiveIntensity = def.emissive;
    node.crystalMat.roughness = 0.20;
    node.crystalMat.metalness = 0.22;
    node.plateMat.visible = false;
    node.halo.material.color.setHex(def.color);
    node.halo.material.opacity = 0.34;
  } else {
    node.rockMat.map = mut.id === 'crystal' ? crystalTex : objRockTex;
    node.rockMat.color.setHex(mut.color);
    node.crystalMat.map = mut.id === 'crystal' ? crystalTex : oreTex;
    node.crystalMat.color.setHex(def.color);
    node.crystalMat.emissive.setHex(def.color);
    node.crystalMat.emissiveIntensity = def.emissive + mut.emissive * 0.45;
    node.crystalMat.roughness = mut.roughness;
    node.crystalMat.metalness = mut.metalness;
    node.plateMat.color.setHex(mut.color);
    node.plateMat.emissive.setHex(mut.haloColor);
    node.plateMat.emissiveIntensity = mut.emissive;
    node.plateMat.roughness = mut.roughness;
    node.plateMat.metalness = mut.metalness;
    node.plateMat.visible = true;
    node.halo.material.color.setHex(mut.haloColor);
    node.halo.material.opacity = mut.id === 'crystal' ? 0.65 : (mut.id === 'diamond' ? 0.56 : 0.46);
  }

  node.plates.forEach(p => { p.visible = node.plateMat.visible; });
  node.targetScale = sz.nodeScale;
  node.halo.scale.set(2.4 + (mut.rank * 0.35), 2.4 + (mut.rank * 0.35), 1);
  node.crystalBaseEmissive = node.crystalMat.emissiveIntensity;
  node.plateBaseEmissive = mut.emissive;
}

export function createOreNode(oreId, pos, normalVec, zoneId, isWall) {
  const def = ORES[oreId];
  const mutationId = rollMutation(zoneId);
  const sizeId = rollSizeModifier();
  const mutDef = MUTATIONS[mutationId];
  const sizeDef = SIZE_MODIFIERS[sizeId];

  const group = new THREE.Group();
  group.position.copy(pos);
  if (isWall && normalVec) {
    group.quaternion.setFromUnitVectors(UP_VEC, normalVec);
  }

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0xd8d4dc, map: objRockTex, bumpMap: objRockBump, bumpScale: 0.18,
    roughness: 0.94, metalness: 0.08, flatShading: true
  });
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.92, 0), rockMat);
  rock.scale.set(1.12, isWall ? 0.66 : 0.85, 1.0);
  group.add(rock);

  const subRock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.52, 0), rockMat);
  subRock.position.set(0.58, -0.22, 0.32);
  subRock.scale.set(1.08, 0.72, 1.0);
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
      Math.sin(phi) * Math.cos(theta) * 0.72,
      Math.abs(Math.cos(phi)) * 0.58,
      Math.sin(phi) * Math.sin(theta) * 0.68
    );
    chunk.rotation.set(i * 0.7, i * 1.1, i * 0.4);
    chunk.scale.set(0.85, 1.35, 0.85);
    group.add(chunk);
    crystals.push(chunk);
  }

  // Mutation plating shards (shown for Silver/Gold/Diamond/Crystal Plated!)
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.6,
    roughness: 0.14, metalness: 0.85, flatShading: true
  });
  const plates = [];
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const pShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), plateMat);
    pShard.position.set(Math.cos(ang) * 0.82, 0.16 + (i % 2) * 0.24, Math.sin(ang) * 0.78);
    pShard.rotation.set(i * 0.5, ang, 0.4);
    pShard.scale.set(0.65, 1.45, 0.42);
    group.add(pShard);
    plates.push(pShard);
  }

  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: def.color, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.36, depthWrite: false
  }));
  halo.scale.set(2.4, 2.4, 1);
  halo.position.y = 0.25;
  group.add(halo);

  const maxHp = Math.max(10, Math.round(def.hp * sizeDef.hpMult));
  const node = {
    oreId,
    zoneId,
    def,
    isWall,
    wallNormal: normalVec ? normalVec.clone() : new THREE.Vector3(0, 1, 0),
    baseQuat: group.quaternion.clone(),
    mutationId,
    mutDef,
    sizeId,
    sizeDef,
    displayName: formatOreItemName(oreId, sizeId, mutationId),
    group,
    rock,
    rockMat,
    crystalMat,
    plateMat,
    plates,
    halo,
    crystalBaseEmissive: def.emissive,
    plateBaseEmissive: mutDef.emissive,
    hp: maxHp,
    maxHp,
    alive: true,
    respawnTimer: 0,
    wobble: 0,
    wobbleVel: 0,
    flashTimer: 0,
    deflectFlash: 0,
    baseScale: sizeDef.nodeScale,
    targetScale: sizeDef.nodeScale
  };

  applyNodeVisuals(node);
  group.scale.setScalar(node.targetScale);
  scene.add(group);

  rock.userData.oreNode = node;
  subRock.userData.oreNode = node;
  crystals.forEach(c => { c.userData.oreNode = node; });
  plates.forEach(p => { p.userData.oreNode = node; });
  oreNodes.push(node);
  oreMeshes.push(rock, subRock, ...crystals, ...plates);
  return node;
}

export function resetAndRerollNode(node) {
  node.mutationId = rollMutation(node.zoneId);
  node.sizeId = rollSizeModifier();
  node.mutDef = MUTATIONS[node.mutationId];
  node.sizeDef = SIZE_MODIFIERS[node.sizeId];
  node.displayName = formatOreItemName(node.oreId, node.sizeId, node.mutationId);
  node.maxHp = Math.max(10, Math.round(node.def.hp * node.sizeDef.hpMult));
  node.hp = node.maxHp;
  node.alive = true;
  node.baseScale = 0.05;
  node.targetScale = node.sizeDef.nodeScale;
  node.flashTimer = 0;
  node.deflectFlash = 0;
  node.wobble = 0;
  node.wobbleVel = 0;
  applyNodeVisuals(node);
  node.group.visible = true;
}

function hitsObstacle(x, z, pad = 1.6) {
  if (sectionWalls.some(w => Math.abs(z - w.z) < 3.4)) return true;
  for (let i = 0; i < mazePillars.length; i++) {
    const p = mazePillars[i];
    if (Math.hypot(x - p.x, z - p.z) < p.r + pad) return true;
  }
  return false;
}

// Spawn generous veins across all 16 cave zones (~65% floor, ~35% reachable wall ores)
for (let zi = 1; zi < ZONES.length; zi++) {
  const zn = ZONES[zi];
  const count = zn.oreCount || 12;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    let z = zn.zMax - 4.2 - t * (zn.zMax - zn.zMin - 8.4);
    const side = (i % 2 === 0 ? -1 : 1);
    const oreId = zn.ores[i % zn.ores.length];
    const isWall = (i % 3 === 1);

    if (isWall) {
      if (sectionWalls.some(w => Math.abs(z - w.z) < 4.0)) z -= 4.2;
      const hOff = 1.25 + Math.random() * 0.85; // 1.25–2.10 (eye is 1.65, reach 4.8)
      const wp = getWallPointAndNormal(z, side, hOff);
      createOreNode(oreId, wp.pos, wp.normal, zn.id, true);
    } else {
      const hw = halfWidth(z);
      let placed = false;
      for (let attempt = 0; attempt < 5; attempt++) {
        const candZ = z + (Math.random() - 0.5) * 3.0;
        const maxOff = Math.max(3.6, hw - 1.9);
        const ox = side * (3.15 + Math.random() * Math.max(0.5, maxOff - 3.15));
        const x = spineX(candZ) + ox;
        if (!hitsObstacle(x, candZ, 1.5)) {
          createOreNode(oreId, new THREE.Vector3(x, floorY(candZ) + 0.52, candZ), null, zn.id, false);
          placed = true;
          break;
        }
      }
      if (!placed) {
        const wp = getWallPointAndNormal(z, side, 1.55);
        createOreNode(oreId, wp.pos, wp.normal, zn.id, true);
      }
    }
  }
}
