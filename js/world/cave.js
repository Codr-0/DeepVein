import { ZONES, CAVE_START_Z, WORLD_Z_END } from '../data.js';
import { scene, woodMat, darkWoodMat } from '../scene.js';
import {
  spineX, spineDxDz, floorY, floorSlope, halfWidth, ceilHeight,
  getZoneAtZ, mazePillars
} from '../geometry.js';
import {
  rockTex, rockBump, floorRockTex, floorRockBump, objRockTex, objRockBump,
  barrierTex, hazardTex, glowTex, makeSignTexture
} from '../textures.js';

// =========================================================================
// 8. 16-ZONE MAZE CAVE (ZERO Z-FIGHTING), CONTINUOUS RAILS, BARRIER WALLS
// =========================================================================
const caveMat = new THREE.MeshStandardMaterial({
  map: rockTex, bumpMap: rockBump, bumpScale: 0.24,
  roughness: 0.92, metalness: 0.08, side: THREE.DoubleSide
});

const floorMat = new THREE.MeshStandardMaterial({
  map: floorRockTex, bumpMap: floorRockBump, bumpScale: 0.14,
  roughness: 0.97, metalness: 0.04, color: 0x8a827d
});

function buildCaveMesh() {
  const zSteps = 320;
  const ringSegs = 16;
  const zStart = CAVE_START_Z + 0.2;
  const zEnd = WORLD_Z_END;
  const verts = [], uvs = [], indices = [];

  // OPEN ARCH SHELL ONLY: bottom skirts dip cleanly to fy - 0.95 (ZERO coplanar floor overlap!)
  const angStart = -0.10 * Math.PI;
  const angEnd = 1.10 * Math.PI;

  for (let i = 0; i <= zSteps; i++) {
    const t = i / zSteps;
    const z = zStart + (zEnd - zStart) * t;
    const cx = spineX(z), fy = floorY(z), hw = halfWidth(z), ch = ceilHeight(z);

    for (let j = 0; j <= ringSegs; j++) {
      const jt = j / ringSegs;
      const ang = angStart + (angEnd - angStart) * jt;
      let rx = Math.cos(ang) * hw;
      let ry = Math.sin(ang) * (ch * 0.56);

      const n = Math.sin(z * 0.38 + j * 1.7) * 0.22 + Math.cos(z * 0.19 - j * 2.1) * 0.18;
      if (j > 0 && j < ringSegs) {
        rx += Math.cos(ang) * n;
        ry += Math.sin(ang) * n;
      }

      let py;
      if (j === 0 || j === ringSegs) {
        // Tuck wall skirts deeply under the flat floor strip to prevent any seam flicker
        rx = (j === 0 ? 1 : -1) * (hw + 0.18);
        py = fy - 0.95;
      } else {
        py = Math.max(fy + 0.32, fy + ch * 0.44 + ry);
      }

      verts.push(cx + rx, py, z);
      uvs.push(jt, t * 2.5);
    }
  }
  for (let i = 0; i < zSteps; i++) {
    for (let j = 0; j < ringSegs; j++) {
      const a = i * (ringSegs + 1) + j;
      const b = (i + 1) * (ringSegs + 1) + j;
      const c = (i + 1) * (ringSegs + 1) + (j + 1);
      const d = i * (ringSegs + 1) + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  scene.add(new THREE.Mesh(geo, caveMat));

  // Single dedicated flat walkable floor strip at y = fy (zero Z-fighting!)
  const fVerts = [], fUvs = [], fIdx = [];
  for (let i = 0; i <= zSteps; i++) {
    const t = i / zSteps;
    const z = zStart + (zEnd - zStart) * t;
    const cx = spineX(z), fy = floorY(z), hw = halfWidth(z) + 1.35;
    fVerts.push(cx - hw, fy, z, cx + hw, fy, z);
    fUvs.push(0, t * 12, 1, t * 12);
    if (i < zSteps) {
      const k = i * 2;
      fIdx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.Float32BufferAttribute(fVerts, 3));
  fGeo.setAttribute('uv', new THREE.Float32BufferAttribute(fUvs, 2));
  fGeo.setIndex(fIdx);
  fGeo.computeVertexNormals();
  scene.add(new THREE.Mesh(fGeo, floorMat));
}
buildCaveMesh();

// Recessed back wall cap behind final ring (zero overlap)
const endCap = new THREE.Mesh(
  new THREE.SphereGeometry(22, 18, 12),
  new THREE.MeshStandardMaterial({ color: 0xb0a9c0, map: objRockTex, bumpMap: objRockBump, bumpScale: 0.24, roughness: 0.95, side: THREE.BackSide })
);
endCap.scale.set(1.0, 0.72, 0.5);
endCap.position.set(spineX(WORLD_Z_END), floorY(WORLD_Z_END) + 6.5, WORLD_Z_END - 0.5);
scene.add(endCap);

// Continuous tangent-aligned minecart rails (elevated cleanly above floor & sleepers)
const RAIL_Z_START = 6.0;
const RAIL_Z_END = WORLD_Z_END + 14.0;
const railMat = new THREE.MeshStandardMaterial({ color: 0x626872, roughness: 0.42, metalness: 0.80 });

function buildContinuousRail(offsetSide) {
  const steps = 360;
  const halfW = 0.045;
  const botY = 0.085;
  const topY = 0.165;
  const verts = [], idx = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const z = RAIL_Z_START + (RAIL_Z_END - RAIL_Z_START) * t;
    const cx = spineX(z), fy = floorY(z);
    const dxdz = spineDxDz(z);
    const len = Math.hypot(1, dxdz);
    // Perpendicular right vector pointing +X relative to -Z tangent
    const rx = 1 / len;
    const rz = -dxdz / len;
    const rcX = cx + rx * offsetSide;
    const rcZ = z + rz * offsetSide;

    const lx = rcX - rx * halfW, lz = rcZ - rz * halfW;
    const rrx = rcX + rx * halfW, rrz = rcZ + rz * halfW;
    verts.push(
      lx, fy + botY, lz,   // 0 LB
      lx, fy + topY, lz,   // 1 LT
      rrx, fy + topY, rrz, // 2 RT
      rrx, fy + botY, rrz  // 3 RB
    );
    if (i < steps) {
      const a = i * 4, b = (i + 1) * 4;
      // Left face (-X), Top face (+Y), Right face (+X)
      idx.push(a + 0, a + 1, b + 0, a + 1, b + 1, b + 0);
      idx.push(a + 1, a + 2, b + 1, a + 2, b + 2, b + 1);
      idx.push(a + 2, a + 3, b + 2, a + 3, b + 3, b + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  scene.add(new THREE.Mesh(geo, railMat));
}
buildContinuousRail(-0.66);
buildContinuousRail(0.66);

// Elevated wooden sleepers (bottom sits at fy + 0.025, cleanly above floor strip)
for (let z = RAIL_Z_START; z >= RAIL_Z_END; z -= 2.6) {
  const cx = spineX(z), fy = floorY(z);
  const dxdz = spineDxDz(z);
  const yaw = Math.atan(dxdz);
  const sleeper = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.065, 0.24), woodMat);
  sleeper.position.set(cx, fy + 0.058, z);
  sleeper.rotation.order = 'YXZ';
  sleeper.rotation.y = yaw;
  sleeper.rotation.x = -Math.atan(floorSlope(z));
  scene.add(sleeper);
}

// Heavy Wooden & Iron Rail Stoppers (Buffer Stops) at both ends
const ironMat = new THREE.MeshStandardMaterial({ color: 0x2a2c32, roughness: 0.42, metalness: 0.78 });
const hazardMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.65, metalness: 0.15 });
const redCapMat = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2211, emissiveIntensity: 1.4, roughness: 0.2 });

function buildRailStopper(z, faceDir) {
  const cx = spineX(z), fy = floorY(z);
  const yaw = Math.atan(spineDxDz(z));
  const g = new THREE.Group();
  g.position.set(cx, fy, z);
  g.rotation.order = 'YXZ';
  g.rotation.y = yaw;
  g.rotation.x = -Math.atan(floorSlope(z));

  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 0.28), hazardMat);
  beam.position.set(0, 0.80, 0);
  g.add(beam);

  for (const s of [-0.66, 0.66]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.0, 0.22), darkWoodMat);
    post.position.set(s, 0.52, -faceDir * 0.08);
    post.rotation.x = faceDir * 0.22;
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.08, 0.18), darkWoodMat);
    brace.position.set(s, 0.46, -faceDir * 0.48);
    brace.rotation.x = -faceDir * 0.55;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.46, 0.06), ironMat);
    plate.position.set(s, 0.80, faceDir * 0.16);
    const refCap = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 8), redCapMat);
    refCap.rotation.x = Math.PI * 0.5;
    refCap.position.set(s, 0.80, faceDir * 0.2);
    g.add(post, brace, plate, refCap);
  }
  scene.add(g);
}
buildRailStopper(RAIL_Z_START - 0.2, -1);
buildRailStopper(RAIL_Z_END + 1.5, 1);

// =========================================================================
// BREAKABLE SECTION BARRIER WALLS (Zones 3–16: break with pick OR ram cart!)
// =========================================================================
export const sectionWalls = [];
export const sectionWallMeshes = [];

function buildSectionWall(zn) {
  const z = zn.zMax - 1.2;
  const cx = spineX(z);
  const fy = floorY(z);
  const hw = halfWidth(z) + 0.65;
  const ch = ceilHeight(z) + 0.9;
  const yaw = Math.atan(spineDxDz(z));

  const group = new THREE.Group();
  group.position.set(cx, fy, z);
  group.rotation.order = 'YXZ';
  group.rotation.y = yaw;

  const coreMat = new THREE.MeshStandardMaterial({
    map: barrierTex,
    bumpMap: objRockBump,
    bumpScale: 0.28,
    roughness: 0.88,
    metalness: 0.15,
    color: 0xd8c8d4,
    emissive: 0x3b1f0c,
    emissiveIntensity: 0.45
  });

  // Main breakable slab spanning wall-to-wall & floor-to-ceiling
  const mainSlab = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, ch + 0.6, 1.35), coreMat);
  mainSlab.position.set(0, ch * 0.5 - 0.2, 0);
  group.add(mainSlab);

  // Craggy boulders jutting forward for physical depth
  const chunks = [];
  for (let i = 0; i < 6; i++) {
    const sideX = ((i / 5) - 0.5) * (hw * 1.45);
    const chMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 + (i % 2) * 0.35, 0), coreMat);
    chMesh.position.set(sideX, 1.2 + (i % 3) * 1.45, 0.55 + (i % 2) * 0.25);
    chMesh.scale.set(1.25, 1.0, 0.65);
    chMesh.rotation.set(i * 0.7, i * 0.9, 0.2);
    group.add(chMesh);
    chunks.push(chMesh);
  }

  // Timber frame border (stays behind as a scar frame after wall shatters!)
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.65, ch, 1.65), darkWoodMat);
  postL.position.set(-hw + 0.3, ch * 0.5, 0);
  const postR = postL.clone();
  postR.position.x = hw - 0.3;
  const beamT = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 0.8, 0.65, 1.7), darkWoodMat);
  beamT.position.set(0, ch - 0.25, 0);
  group.add(postL, postR, beamT);

  // Warning sign above rail center facing +Z (approach side)
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 1.32, 0.14),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture(
        zn.name.toUpperCase(),
        `BARRIER · BP ${zn.wallHardness} OR RAM CART`,
        '#e88b2e'
      )
    })
  );
  sign.position.set(0, Math.min(ch - 1.3, 4.6), 0.88);
  group.add(sign);

  // Subtle amber warning strip near bottom so players spot it in dark caves
  const warnStrip = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.32, 0.08), hazardMat);
  warnStrip.position.set(0, 1.15, 0.72);
  group.add(warnStrip);

  scene.add(group);

  const wall = {
    zoneId: zn.id,
    name: `${zn.name} Barrier`,
    z,
    x: cx,
    y: fy,
    hw,
    ch,
    group,
    mainSlab,
    chunks,
    warnStrip,
    sign,
    coreMat,
    hp: zn.wallHp,
    maxHp: zn.wallHp,
    hardness: zn.wallHardness,
    minRamSpeed: 5.0,
    broken: false,
    flashTimer: 0,
    deflectFlash: 0,
    wobble: 0,
    wobbleVel: 0
  };
  mainSlab.userData.sectionWall = wall;
  chunks.forEach(c => { c.userData.sectionWall = wall; });
  warnStrip.userData.sectionWall = wall;

  sectionWalls.push(wall);
  sectionWallMeshes.push(mainSlab, ...chunks, warnStrip);
}

for (const zn of ZONES) {
  if (zn.hasWall) buildSectionWall(zn);
}

export function getBlockingWall(zPos, margin = 1.15) {
  for (let i = 0; i < sectionWalls.length; i++) {
    const w = sectionWalls[i];
    if (!w.broken && zPos < w.z + margin) return w;
  }
  return null;
}

export function breakSectionWall(wall) {
  if (wall.broken) return;
  wall.broken = true;
  wall.hp = 0;
  wall.mainSlab.visible = false;
  wall.warnStrip.visible = false;
  wall.sign.visible = false;
  wall.chunks.forEach(c => { c.visible = false; });
}

// =========================================================================
// INTERNAL MAZE PILLARS & ROCK PARTITIONS (Strictly clear of rails!)
// =========================================================================
const pillarMat = new THREE.MeshStandardMaterial({
  color: 0xa8a3b0, map: objRockTex, bumpMap: objRockBump, bumpScale: 0.22,
  roughness: 0.94, flatShading: true
});

for (let zi = 1; zi < ZONES.length; zi++) {
  const zn = ZONES[zi];
  const zStart = zn.zMax - 9;
  const zEnd = zn.zMin + 9;
  const stepCount = Math.max(2, Math.floor((zStart - zEnd) / 14));
  for (let i = 0; i < stepCount; i++) {
    const z = zStart - (i + 0.45) * ((zStart - zEnd) / stepCount);
    const hw = halfWidth(z);
    if (hw < 8.4) continue; // Only place maze columns where players have side rooms to loop around!
    const side = (i % 2 === 0 ? 1 : -1);
    const r = 1.45 + Math.random() * 0.95;
    const minFromSpine = 3.6 + r;
    const maxFromSpine = hw - 2.35 - r;
    if (maxFromSpine <= minFromSpine) continue;

    const offset = side * (minFromSpine + Math.random() * (maxFromSpine - minFromSpine));
    const x = spineX(z) + offset;
    const fy = floorY(z);
    const ch = ceilHeight(z);

    const pGroup = new THREE.Group();
    const h = ch + 1.2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r * 1.12, h, 7), pillarMat);
    // Embed 0.65 below floor so base never flickers on sloped sections
    col.position.set(x, fy + h * 0.5 - 0.65, z);
    col.rotation.y = Math.random() * Math.PI;
    pGroup.add(col);
    scene.add(pGroup);

    mazePillars.push({ x, z, r: r * 1.02, yBase: fy, height: h });
  }
}

// =========================================================================
// RIDEABLE 3D MINECART (Updated bounds + exact slope pitch)
// =========================================================================
export const CART_Z_MIN = RAIL_Z_END + 2.75;
export const CART_Z_MAX = RAIL_Z_START - 1.45;
export const cart = {
  z: 1.8, x: spineX(1.8), y: floorY(1.8),
  vel: 0, wheelAngle: 0,
  mountState: 'free', // 'free' | 'mounting' | 'riding' | 'dismounting'
  mountT: 0,
  mountStart: new THREE.Vector3(),
  dismountTarget: new THREE.Vector3(),
  seatDip: 0
};

const cartGroup = new THREE.Group();
const cartBodyMat = new THREE.MeshStandardMaterial({ color: 0x383b42, metalness: 0.72, roughness: 0.42 });
const cFloor = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.1, 2.02), woodMat);
cFloor.position.set(0, 0.42, 0);
const cWallL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 2.06), cartBodyMat);
cWallL.position.set(-0.62, 0.78, 0);
const cWallR = cWallL.clone(); cWallR.position.x = 0.62;
const cWallF = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.72, 0.1), cartBodyMat);
cWallF.position.set(0, 0.78, -0.98);
const cWallB = cWallF.clone(); cWallB.position.z = 0.98;
const cLipF = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 0.16), ironMat);
cLipF.position.set(0, 1.15, -0.98);
const cLipB = cLipF.clone(); cLipB.position.z = 0.98;
const cLipL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 2.12), ironMat);
cLipL.position.set(-0.62, 1.15, 0);
const cLipR = cLipL.clone(); cLipR.position.x = 0.62;
cartGroup.add(cFloor, cWallL, cWallR, cWallF, cWallB, cLipF, cLipB, cLipL, cLipR);

export const cartWheels = [];
const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.1, 12);
wheelGeo.rotateZ(Math.PI * 0.5);
const flangeGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.03, 12);
flangeGeo.rotateZ(Math.PI * 0.5);
for (const wx of [-0.66, 0.66]) {
  for (const wz of [-0.62, 0.62]) {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.36, wz); // Seated directly on elevated rail top (0.165)
    const wMain = new THREE.Mesh(wheelGeo, ironMat);
    const wFlange = new THREE.Mesh(flangeGeo, ironMat);
    wFlange.position.x = wx < 0 ? 0.055 : -0.055;
    wg.add(wMain, wFlange);
    cartGroup.add(wg);
    cartWheels.push(wg);
  }
}

const lampMarkerMat = new THREE.SpriteMaterial({
  map: glowTex, color: 0xffd27a, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.72, depthWrite: false
});
const cartLampF = new THREE.Sprite(lampMarkerMat);
cartLampF.position.set(0, 0.96, -1.12); cartLampF.scale.set(0.95, 0.95, 1);
const cartLampB = new THREE.Sprite(lampMarkerMat);
cartLampB.position.set(0, 0.96, 1.12); cartLampB.scale.set(0.95, 0.95, 1);
cartGroup.add(cartLampF, cartLampB);

export const cartHitbox = new THREE.Mesh(
  new THREE.BoxGeometry(1.75, 1.35, 2.45),
  new THREE.MeshBasicMaterial({ visible: false })
);
cartHitbox.position.set(0, 0.78, 0);
cartGroup.add(cartHitbox);

export function syncCartTransform() {
  cart.x = spineX(cart.z);
  cart.y = floorY(cart.z);
  const yaw = Math.atan(spineDxDz(cart.z));
  cartGroup.position.set(cart.x, cart.y, cart.z);
  cartGroup.rotation.order = 'YXZ';
  cartGroup.rotation.y = yaw;
  cartGroup.rotation.x = -Math.atan(floorSlope(cart.z));
}
syncCartTransform();
scene.add(cartGroup);

// Timber arches + hanging lanterns + 10-light dynamic pool
export const lanternList = [];
for (let z = 6; z >= WORLD_Z_END + 14; z -= 24) {
  if (sectionWalls.some(w => Math.abs(w.z - z) < 5.5)) continue;
  const cx = spineX(z), fy = floorY(z), hw = halfWidth(z) - 0.65;
  const ch = ceilHeight(z) - 0.85;
  const zn = getZoneAtZ(z - 4);
  const yaw = Math.atan(spineDxDz(z));

  const arch = new THREE.Group();
  arch.position.set(cx, fy, z);
  arch.rotation.y = yaw;

  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.5, ch + 0.5, 0.5), woodMat);
  leftPost.position.set(-hw, ch * 0.5 - 0.25, 0);
  const rightPost = leftPost.clone();
  rightPost.position.x = hw;
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 0.9, 0.5, 0.54), woodMat);
  topBeam.position.set(0, ch - 0.1, 0);
  arch.add(leftPost, rightPost, topBeam);
  scene.add(arch);

  const sideSign = ((Math.abs(Math.round(z)) % 48) < 24) ? -1 : 1;
  const lPos = new THREE.Vector3(sideSign * (hw - 1.2), ch - 1.45, 0.15);
  lPos.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  lPos.add(arch.position);

  const lSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: zn.tint, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.82, depthWrite: false
  }));
  lSprite.position.copy(lPos);
  lSprite.scale.set(3.0, 3.0, 1);
  scene.add(lSprite);
  lanternList.push({ pos: lPos, color: zn.tint, sprite: lSprite, baseOp: 0.78, phase: Math.random() * 6.28 });

  if (z === 6 || ((6 - z) % 48 === 0 && z < 6)) {
    const targetZ = getZoneAtZ(z - 8);
    if (!targetZ.hasWall) {
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 1.25, 0.14),
        new THREE.MeshBasicMaterial({ map: makeSignTexture(targetZ.name.toUpperCase(), targetZ.suggest) })
      );
      sign.position.set(0, ch - 0.95, 0.36);
      arch.add(sign);
    }
  }
}

export const lightPool = [];
for (let i = 0; i < 10; i++) {
  const pl = new THREE.PointLight(0xffb86b, 1.35, 34, 1.5);
  scene.add(pl);
  lightPool.push(pl);
}

// Zone-specific atmospheric accents (strictly clear of rails & lifted above floor!)
const stalMat = new THREE.MeshStandardMaterial({ color: 0xc2bec6, map: objRockTex, bumpMap: objRockBump, bumpScale: 0.16, roughness: 0.95, flatShading: true });
for (let z = -12; z > WORLD_Z_END + 10; z -= 10) {
  const cx = spineX(z), fy = floorY(z), hw = halfWidth(z), ch = ceilHeight(z);
  const stal = new THREE.Mesh(new THREE.ConeGeometry(0.35 + Math.random() * 0.35, 1.6 + Math.random() * 1.4, 5), stalMat);
  stal.rotation.x = Math.PI;
  stal.position.set(cx + (Math.random() - 0.5) * hw * 1.1, fy + ch - 0.5, z);
  scene.add(stal);
}

// Flooded Basalt & Azure Grotto water pools (off-rail + polygonOffset to eliminate Z-fighting)
const waterMat = new THREE.MeshStandardMaterial({
  color: 0x1b5c7d, roughness: 0.15, metalness: 0.5,
  transparent: true, opacity: 0.68, depthWrite: false,
  polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
});
for (const zRange of [[-294, -342], [-400, -448]]) {
  for (let z = zRange[0]; z > zRange[1]; z -= 11) {
    const hw = halfWidth(z);
    if (hw < 6.8) continue;
    for (const s of [-1, 1]) {
      const pw = Math.min(3.2, hw - 4.4);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(pw, 8.8), waterMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(spineX(z) + s * (3.2 + pw * 0.5), floorY(z) + 0.04, z);
      scene.add(pool);
    }
  }
}

// Crystal spires in Amethyst Rift & Astral Core
const spireMat = new THREE.MeshStandardMaterial({ color: 0xc26bff, emissive: 0x7b2cbf, emissiveIntensity: 1.0, flatShading: true });
for (const zRange of [[-504, -550], [-778, -826]]) {
  for (let z = zRange[0]; z > zRange[1]; z -= 11) {
    for (const s of [-1, 1]) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.5 + Math.random(), 5), spireMat);
      sp.position.set(spineX(z) + s * (halfWidth(z) - 1.3), floorY(z) + 0.9, z);
      sp.rotation.z = -s * 0.28;
      scene.add(sp);
    }
  }
}

// Magma cracks in Crimson Caldera & Sovereign Vault (off-rail, lifted cleanly above floor!)
const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff5a1f });
for (const zRange of [[-612, -660], [-670, -714]]) {
  for (let z = zRange[0]; z > zRange[1]; z -= 9) {
    const hw = halfWidth(z);
    if (hw < 6.8) continue;
    for (const s of [-1, 1]) {
      const crack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.03, 3.8), lavaMat);
      crack.position.set(spineX(z) + s * (hw - 2.2), floorY(z) + 0.03, z);
      crack.rotation.y = (Math.random() - 0.5) * 0.45;
      scene.add(crack);
    }
  }
}

// Ambient floating dust motes / fireflies / spores covering entire 840-unit cave
const dustCount = 720;
const dustGeo = new THREE.BufferGeometry();
const dustPos = new Float32Array(dustCount * 3);
const totalSpan = 40 - (WORLD_Z_END + 6);
for (let i = 0; i < dustCount; i++) {
  const z = 40 - Math.random() * totalSpan;
  dustPos[i * 3] = (z > CAVE_START_Z ? (Math.random() - 0.5) * 32 : spineX(z) + (Math.random() - 0.5) * halfWidth(z) * 1.45);
  dustPos[i * 3 + 1] = floorY(z) + 0.65 + Math.random() * 5.6;
  dustPos[i * 3 + 2] = z;
}
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
export const dustMat = new THREE.PointsMaterial({
  color: 0xffdfaa, size: 0.14, transparent: true, opacity: 0.58,
  blending: THREE.AdditiveBlending, depthWrite: false
});
scene.add(new THREE.Points(dustGeo, dustMat));
