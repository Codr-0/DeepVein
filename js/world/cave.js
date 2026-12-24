import { scene, woodMat, darkWoodMat } from '../scene.js';
import { spineX, floorY, halfWidth, ceilHeight, getZoneAtZ } from '../geometry.js';
import {
  rockTex, rockBump, objRockTex, objRockBump,
  hazardTex, glowTex, makeSignTexture
} from '../textures.js';

// =========================================================================
// 8. GRAND WATERTIGHT 8-ZONE CAVE, ALIGNED RAILS, STOPPERS & MINECART
// =========================================================================
const caveMat = new THREE.MeshStandardMaterial({
  map: rockTex, bumpMap: rockBump, bumpScale: 0.24,
  roughness: 0.92, metalness: 0.08, side: THREE.DoubleSide
});

function buildCaveMesh() {
  const zSteps = 150, ringSegs = 18;
  const zStart = 8.2, zEnd = -360;
  const verts = [], uvs = [], indices = [];

  for (let i = 0; i <= zSteps; i++) {
    const t = i / zSteps;
    const z = zStart + (zEnd - zStart) * t;
    const cx = spineX(z), fy = floorY(z), hw = halfWidth(z), ch = ceilHeight(z);

    for (let j = 0; j <= ringSegs; j++) {
      const jw = j % ringSegs;
      const ang = (jw / ringSegs) * Math.PI * 2;
      let rx = Math.cos(ang) * hw;
      let ry = Math.sin(ang) * (ch * 0.58);
      if (Math.sin(ang) < 0) ry = Math.sin(ang) * 0.35;
      const n = Math.sin(z * 0.45 + jw * 1.9) * 0.25 + Math.cos(z * 0.22 - jw * 2.3) * 0.2;
      if (Math.sin(ang) > -0.25) { rx += Math.cos(ang) * n; ry += Math.sin(ang) * n; }
      const py = (Math.sin(ang) < -0.15) ? fy : fy + 0.55 + ry + (Math.sin(ang) >= 0 ? ch * 0.44 : 0);
      verts.push(cx + rx, py, z);
      uvs.push(j / ringSegs, t * 2);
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

  // Solid flat walkable floor strip following spine
  const fVerts = [], fUvs = [], fIdx = [];
  for (let i = 0; i <= zSteps; i++) {
    const t = i / zSteps;
    const z = zStart + (zEnd - zStart) * t;
    const cx = spineX(z), fy = floorY(z), hw = halfWidth(z) + 1.4;
    fVerts.push(cx - hw, fy, z, cx + hw, fy, z);
    fUvs.push(0, t * 6, 1, t * 6);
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
  scene.add(new THREE.Mesh(fGeo, new THREE.MeshStandardMaterial({ map: rockTex, bumpMap: rockBump, bumpScale: 0.16, roughness: 0.96, color: 0x8a827d })));
}
buildCaveMesh();

// Solid textured back wall cap at Obsidian Sanctum end
const endCap = new THREE.Mesh(
  new THREE.CircleGeometry(14, 18),
  new THREE.MeshStandardMaterial({ color: 0xbcb8c2, map: objRockTex, bumpMap: objRockBump, bumpScale: 0.22, roughness: 0.95 })
);
endCap.position.set(spineX(-360), floorY(-360) + 5.0, -359.5);
scene.add(endCap);

// Minecart rails curving along the cave floor spine (strictly parallel & tangent-aligned)
const railMat = new THREE.MeshStandardMaterial({ color: 0x5c6068, roughness: 0.45, metalness: 0.78 });
for (let z = 6; z > -348; z -= 2.5) {
  const cx = spineX(z), fy = floorY(z);
  const ncxW = spineX(z - 2.5);
  const yawS = Math.atan2(cx - ncxW, 2.5);
  const sleeper = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 0.24), woodMat);
  sleeper.position.set(cx, fy + 0.04, z);
  sleeper.rotation.order = 'YXZ';
  sleeper.rotation.y = yawS;
  sleeper.rotation.x = -0.088;
  scene.add(sleeper);
  if ((6 - z) % 5 < 2.5) {
    const ncx = spineX(z - 5), nfy = floorY(z - 5);
    const len = Math.hypot(ncx - cx, nfy - fy, 5);
    const yaw = Math.atan2(cx - ncx, 5);
    const nx = Math.cos(yaw), nz = -Math.sin(yaw);
    for (const side of [-0.66, 0.66]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, len), railMat);
      rail.position.set((cx + ncx) * 0.5 + nx * side, (fy + nfy) * 0.5 + 0.1, (z - 2.5) + nz * side);
      rail.rotation.order = 'YXZ';
      rail.rotation.y = yaw;
      rail.rotation.x = -0.088;
      scene.add(rail);
    }
  }
}

// Heavy Wooden & Iron Rail Stoppers (Buffer Stops) at both ends
const ironMat = new THREE.MeshStandardMaterial({ color: 0x2a2c32, roughness: 0.42, metalness: 0.78 });
const hazardMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.65, metalness: 0.15 });
const redCapMat = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2211, emissiveIntensity: 1.4, roughness: 0.2 });

function buildRailStopper(z, faceDir) {
  const cx = spineX(z), fy = floorY(z);
  const yaw = Math.atan2(spineX(z + 0.5) - spineX(z - 0.5), 1.0);
  const g = new THREE.Group();
  g.position.set(cx, fy, z);
  g.rotation.order = 'YXZ';
  g.rotation.y = yaw;
  g.rotation.x = -0.088;

  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 0.28), hazardMat);
  beam.position.set(0, 0.78, 0);
  g.add(beam);

  for (const s of [-0.66, 0.66]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.0, 0.22), darkWoodMat);
    post.position.set(s, 0.5, -faceDir * 0.08);
    post.rotation.x = faceDir * 0.22;
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.08, 0.18), darkWoodMat);
    brace.position.set(s, 0.44, -faceDir * 0.48);
    brace.rotation.x = -faceDir * 0.55;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.46, 0.06), ironMat);
    plate.position.set(s, 0.78, faceDir * 0.16);
    const refCap = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 8), redCapMat);
    refCap.rotation.x = Math.PI * 0.5;
    refCap.position.set(s, 0.78, faceDir * 0.2);
    g.add(post, brace, plate, refCap);
  }
  scene.add(g);
}
buildRailStopper(5.8, -1);     // Entrance stopper facing -Z
buildRailStopper(-346.5, 1);   // Sanctum stopper facing +Z

// Rideable 3D Minecart parked near cave entrance
export const CART_Z_MIN = -345.25;
export const CART_Z_MAX = 4.55;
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

// 4 flanged iron wheels seated squarely on the rails
export const cartWheels = [];
const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.1, 12);
wheelGeo.rotateZ(Math.PI * 0.5);
const flangeGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.03, 12);
flangeGeo.rotateZ(Math.PI * 0.5);
for (const wx of [-0.66, 0.66]) {
  for (const wz of [-0.62, 0.62]) {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.28, wz);
    const wMain = new THREE.Mesh(wheelGeo, ironMat);
    const wFlange = new THREE.Mesh(flangeGeo, ironMat);
    wFlange.position.x = wx < 0 ? 0.055 : -0.055;
    wg.add(wMain, wFlange);
    cartGroup.add(wg);
    cartWheels.push(wg);
  }
}

// Warm brass marker lamps on front and rear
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
  const yaw = Math.atan2(spineX(cart.z + 0.5) - spineX(cart.z - 0.5), 1.0);
  cartGroup.position.set(cart.x, cart.y, cart.z);
  cartGroup.rotation.order = 'YXZ';
  cartGroup.rotation.y = yaw;
  cartGroup.rotation.x = -0.088;
}
syncCartTransform();
scene.add(cartGroup);

// Timber arches every ~23 units + hanging lantern sprites + Dynamic 8-Light Pool
export const lanternList = [];
for (let z = 7; z >= -345; z -= 23) {
  const cx = spineX(z), fy = floorY(z), hw = halfWidth(z) - 0.55;
  const ch = ceilHeight(z) - 0.85;
  const zn = getZoneAtZ(z - 4);

  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.5, ch, 0.5), woodMat);
  leftPost.position.set(cx - hw, fy + ch * 0.5, z);
  const rightPost = leftPost.clone();
  rightPost.position.set(cx + hw, fy + ch * 0.5, z);
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 0.9, 0.5, 0.54), woodMat);
  topBeam.position.set(cx, fy + ch, z);
  scene.add(leftPost, rightPost, topBeam);

  const lx = cx + ((Math.abs(z) % 46 < 23) ? -hw + 1.2 : hw - 1.2);
  const ly = fy + ch - 1.4;
  const lSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: zn.tint, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.82, depthWrite: false
  }));
  lSprite.position.set(lx, ly, z + 0.15);
  lSprite.scale.set(2.9, 2.9, 1);
  scene.add(lSprite);
  lanternList.push({ pos: lSprite.position.clone(), color: zn.tint, sprite: lSprite, baseOp: 0.78, phase: Math.random() * 6.28 });

  if (z === 7 || ((7 - z) % 46 === 0 && z < 7)) {
    const targetZ = getZoneAtZ(z - 8);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 1.25, 0.14),
      new THREE.MeshBasicMaterial({ map: makeSignTexture(targetZ.name.toUpperCase(), targetZ.suggest) })
    );
    sign.position.set(cx, fy + ch - 0.9, z + 0.34);
    scene.add(sign);
  }
}

// Dynamic pool of 8 PointLights following the 8 closest lanterns around the player
export const lightPool = [];
for (let i = 0; i < 8; i++) {
  const pl = new THREE.PointLight(0xffb86b, 1.3, 30, 1.5);
  scene.add(pl);
  lightPool.push(pl);
}

// Zone-specific atmospheric accents (textured stalactites, water pools, crystal spires, lava cracks)
const stalMat = new THREE.MeshStandardMaterial({ color: 0xc2bec6, map: objRockTex, bumpMap: objRockBump, bumpScale: 0.16, roughness: 0.95, flatShading: true });
for (let z = -12; z > -350; z -= 9) {
  const cx = spineX(z), fy = floorY(z), hw = halfWidth(z), ch = ceilHeight(z);
  const stal = new THREE.Mesh(new THREE.ConeGeometry(0.35 + Math.random() * 0.35, 1.6 + Math.random() * 1.4, 5), stalMat);
  stal.rotation.x = Math.PI;
  stal.position.set(cx + (Math.random() - 0.5) * hw * 1.1, fy + ch - 0.5, z);
  scene.add(stal);
}
const waterMat = new THREE.MeshStandardMaterial({ color: 0x1b5c7d, roughness: 0.15, metalness: 0.5, transparent: true, opacity: 0.72 });
for (let z = -134; z > -174; z -= 10) {
  for (const s of [-1, 1]) {
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 9.2), waterMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(spineX(z) + s * (halfWidth(z) - 2.2), floorY(z) + 0.05, z);
    scene.add(pool);
  }
}
const spireMat = new THREE.MeshStandardMaterial({ color: 0xc26bff, emissive: 0x7b2cbf, emissiveIntensity: 1.0, flatShading: true });
for (let z = -226; z > -264; z -= 11) {
  for (const s of [-1, 1]) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.6 + Math.random(), 5), spireMat);
    sp.position.set(spineX(z) + s * (halfWidth(z) - 1.2), floorY(z) + 1.1, z);
    sp.rotation.z = -s * 0.28;
    scene.add(sp);
  }
}
const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff5a1f });
for (let z = -272; z > -354; z -= 8) {
  for (const s of [-1, 1]) {
    const crack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 4.2), lavaMat);
    crack.position.set(spineX(z) + s * (halfWidth(z) - 2.1), floorY(z) + 0.02, z);
    crack.rotation.y = (Math.random() - 0.5) * 0.5;
    scene.add(crack);
  }
}

// Ambient floating dust motes / fireflies / spores
const dustCount = 420;
const dustGeo = new THREE.BufferGeometry();
const dustPos = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i++) {
  const z = 40 - Math.random() * 396;
  dustPos[i * 3] = (z > 8 ? (Math.random() - 0.5) * 32 : spineX(z) + (Math.random() - 0.5) * halfWidth(z) * 1.5);
  dustPos[i * 3 + 1] = floorY(z) + 0.6 + Math.random() * 5.8;
  dustPos[i * 3 + 2] = z;
}
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
export const dustMat = new THREE.PointsMaterial({
  color: 0xffdfaa, size: 0.14, transparent: true, opacity: 0.58,
  blending: THREE.AdditiveBlending, depthWrite: false
});
scene.add(new THREE.Points(dustGeo, dustMat));
