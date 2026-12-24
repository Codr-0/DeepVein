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

  // Open arch shell only: bottom skirts dip cleanly to fy - 0.95 (no coplanar floor overlap)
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

// Continuous tangent-aligned minecart rails (botY sits cleanly above sleeper top)
const RAIL_Z_START = 6.0;
const RAIL_Z_END = WORLD_Z_END + 14.0;
const railMat = new THREE.MeshStandardMaterial({ color: 0x626872, roughness: 0.42, metalness: 0.80 });

function buildContinuousRail(offsetSide) {
  const steps = 360;
  const halfW = 0.045;
  const botY = 0.092;
  const topY = 0.165;
  const verts = [], idx = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const z = RAIL_Z_START + (RAIL_Z_END - RAIL_Z_START) * t;
    const cx = spineX(z), fy = floorY(z);
    const dxdz = spineDxDz(z);
    const len = Math.hypot(1, dxdz);
    const rx = 1 / len;
    const rz = -dxdz / len;
    const rcX = cx + rx * offsetSide;
    const rcZ = z + rz * offsetSide;

    const lx = rcX - rx * halfW, lz = rcZ - rz * halfW;
    const rrx = rcX + rx * halfW, rrz = rcZ + rz * halfW;
    verts.push(
      lx, fy + botY, lz,
      lx, fy + topY, lz,
      rrx, fy + topY, rrz,
      rrx, fy + botY, rrz
    );
    if (i < steps) {
      const a = i * 4, b = (i + 1) * 4;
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

// Elevated wooden sleepers (XYZ order aligns strictly to world Z slope even on tight curves!)
for (let z = RAIL_Z_START; z >= RAIL_Z_END; z -= 2.6) {
  const cx = spineX(z), fy = floorY(z);
  const yaw = Math.atan(spineDxDz(z));
  const sleeper = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.065, 0.24), woodMat);
  sleeper.position.set(cx, fy + 0.058, z);
  sleeper.rotation.order = 'XYZ';
  sleeper.rotation.set(-Math.atan(floorSlope(z)), yaw, 0);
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
  g.rotation.order = 'XYZ';
  g.rotation.set(-Math.atan(floorSlope(z)), yaw, 0);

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

  const mainSlab = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, ch + 0.6, 1.35), coreMat);
  mainSlab.position.set(0, ch * 0.5 - 0.2, 0);
  group.add(mainSlab);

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

  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.65, ch, 1.65), darkWoodMat);
  postL.position.set(-hw + 0.3, ch * 0.5, 0);
  const postR = postL.clone();
  postR.position.x = hw - 0.3;
  const beamT = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 0.8, 0.65, 1.7), darkWoodMat);
  beamT.position.set(0, ch - 0.25, 0);
  group.add(postL, postR, beamT);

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
    hw
