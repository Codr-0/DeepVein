import { scene, woodMat, darkWoodMat, cliffMat } from '../scene.js';
import { pathCenterX, colliders } from '../geometry.js';
import {
  makeDuskSkyTexture, makeSignTexture,
  grassTex, mudTex, objRockTex, objRockBump,
  oreTex, oreBump, glowTex, shadowTex
} from '../textures.js';

// =========================================================================
// 6. OUTDOOR CLEARING, MUD PATH, GRASS, TREES, CLIFF & DUSK SKY
// =========================================================================
// Enlarged Dusk Sky Dome enclosing the full 16-zone cave down to z = -832
const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(1250, 32, 20),
  new THREE.MeshBasicMaterial({ map: makeDuskSkyTexture(), side: THREE.BackSide, fog: false })
);
skyDome.position.set(0, -10, -260);
scene.add(skyDome);

// Distant Mountain Ridge Silhouettes (70% arc leaving the -Z cave entrance open!)
const ridgeMat = new THREE.MeshBasicMaterial({ color: 0x261d24 });
const arcStart = -Math.PI * 0.20;
const arcEnd   =  Math.PI * 1.20;
const peakCount = 14;
for (let i = 0; i < peakCount; i++) {
  const t = i / (peakCount - 1);
  const ang = arcStart + (arcEnd - arcStart) * t;
  const rad = 68 + Math.random() * 14;
  const h = 18 + Math.random() * 20;
  const peak = new THREE.Mesh(new THREE.ConeGeometry(15 + Math.random() * 9, h, 5), ridgeMat);
  peak.position.set(Math.cos(ang) * rad, h * 0.42 - 2, 22 + Math.sin(ang) * rad);
  peak.rotation.y = Math.random() * 3;
  scene.add(peak);
}

// Outdoor Grass Ground Plane (starts cleanly at z = 8.22 to prevent seam overlap with cave floor)
const grassPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(66, 45.6),
  new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.98, metalness: 0.0 })
);
grassPlane.rotation.x = -Math.PI / 2;
grassPlane.position.set(0, -0.03, 31.02);
scene.add(grassPlane);

// Winding Mud Path from z = 40 to cave floor threshold (z = 8.22 — zero Z-fighting overlap!)
const pVerts = [], pUvs = [], pIdx = [];
const pSteps = 28;
for (let i = 0; i <= pSteps; i++) {
  const t = i / pSteps;
  const z = 40 + (8.22 - 40) * t;
  const cx = pathCenterX(z);
  const pw = 2.6 + (t > 0.85 ? (t - 0.85) * 8 : 0);
  pVerts.push(cx - pw, 0.02, z, cx + pw, 0.02, z);
  pUvs.push(0, t * 4, 1, t * 4);
  if (i < pSteps) {
    const k = i * 2;
    pIdx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  }
}
const pathGeo = new THREE.BufferGeometry();
pathGeo.setAttribute('position', new THREE.Float32BufferAttribute(pVerts, 3));
pathGeo.setAttribute('uv', new THREE.Float32BufferAttribute(pUvs, 2));
pathGeo.setIndex(pIdx);
pathGeo.computeVertexNormals();
scene.add(new THREE.Mesh(pathGeo, new THREE.MeshStandardMaterial({ map: mudTex, roughness: 0.96 })));

// Pebbles / stepping stones along path edges
const pebbleMat = new THREE.MeshStandardMaterial({ color: 0xd0ccd4, map: objRockTex, bumpMap: objRockBump, bumpScale: 0.12, roughness: 0.92, flatShading: true });
for (let z = 36; z > 9; z -= 2.3) {
  const cx = pathCenterX(z);
  for (const s of [-1, 1]) {
    if (Math.random() > 0.3) {
      const peb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + Math.random() * 0.16, 0), pebbleMat);
      peb.scale.set(1.2, 0.45, 1.0);
      peb.position.set(cx + s * (2.55 + Math.random() * 0.45), 0.06, z + (Math.random() - 0.5) * 0.8);
      peb.rotation.y = Math.random() * 3;
      scene.add(peb);
    }
  }
}

// Stylized low-poly grass blade tufts
const tuftMat = new THREE.MeshStandardMaterial({ color: 0x4c6131, roughness: 0.95, flatShading: true });
for (let i = 0; i < 65; i++) {
  const z = 11 + Math.random() * 30;
  const x = (Math.random() - 0.5) * 34;
  if (Math.abs(x - pathCenterX(z)) < 3.0) continue;
  if (x < -3.5 && x > -11.5 && z > 16.5 && z < 24.5) continue;
  const tuft = new THREE.Group();
  for (let b = 0; b < 3; b++) {
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38 + Math.random() * 0.22, 4), tuftMat);
    blade.position.set((Math.random() - 0.5) * 0.22, 0.2, (Math.random() - 0.5) * 0.22);
    blade.rotation.z = (Math.random() - 0.5) * 0.45;
    tuft.add(blade);
  }
  tuft.position.set(x, -0.02, z);
  scene.add(tuft);
}

// Stylized Low-Poly Pine / Conifer Trees
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4f3522, roughness: 0.92, flatShading: true });
const leafMats = [
  new THREE.MeshStandardMaterial({ color: 0x264226, roughness: 0.92, flatShading: true }),
  new THREE.MeshStandardMaterial({ color: 0x314d28, roughness: 0.92, flatShading: true })
];
function addTree(x, z, sc = 1) {
  const g = new THREE.Group();
  g.position.set(x, -0.02, z);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * sc, 0.34 * sc, 2.2 * sc, 6), trunkMat);
  trunk.position.y = 1.1 * sc;
  g.add(trunk);
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry((1.85 - i * 0.42) * sc, (2.2 - i * 0.25) * sc, 7),
      leafMats[i % 2]
    );
    cone.position.y = (2.4 + i * 1.15) * sc;
    cone.rotation.y = Math.random() * 2;
    g.add(cone);
  }
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(3.8 * sc, 3.8 * sc), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.045;
  g.add(sh);
  scene.add(g);
  colliders.push({ x, z, r: 0.72 * sc });
}
const treeCoords = [
  [-12, 14, 1.1], [-15, 22, 1.3], [-13, 31, 1.0], [-10, 38, 1.2], [-17, 36, 1.4],
  [9.5, 13, 1.15], [13.5, 19, 1.35], [10.5, 26, 0.95], [15.5, 31, 1.25], [11.5, 38, 1.15],
  [17.5, 13, 1.3], [-16.5, 10, 1.2], [5.8, 39, 1.05], [-5.5, 39, 0.95], [18, 25, 1.15], [-19, 28, 1.3]
];
treeCoords.forEach(([x, z, s]) => addTree(x, z, s));

// Decorative outdoor boulders
function addBoulder(x, z, s) {
  const b = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), cliffMat);
  b.scale.set(1.25, 0.78, 1.05);
  b.position.set(x, s * 0.42, z);
  b.rotation.set(0.2, Math.random() * 3, 0.1);
  scene.add(b);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(s * 2.8, s * 2.8), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.set(x, 0.015, z);
  scene.add(sh);
  colliders.push({ x, z, r: s * 0.95 });
}
addBoulder(7.2, 17, 1.0);
addBoulder(8.8, 32, 1.2);
addBoulder(-9.2, 28, 0.95);
addBoulder(6.0, 23, 0.65);

// Trail entrance signpost
const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.2, 6), woodMat);
postL.position.set(3.2, 1.6, 13.5);
const trailSign = new THREE.Mesh(
  new THREE.BoxGeometry(2.4, 0.78, 0.12),
  new THREE.MeshBasicMaterial({ map: makeSignTexture('DEEPVEIN', 'MINE ENTRANCE') })
);
trailSign.position.set(3.2, 2.85, 13.6);
trailSign.rotation.y = -0.22;
scene.add(postL, trailSign);

// Rugged Mountainside Cliff Framing the Cave Mouth
const cliffBlocks = [
  [-11.5, 4.5, 9.2, 10, 12, 5.5], [-17.5, 5.5, 11.0, 9, 14, 6.0],
  [11.5, 4.5, 9.2, 10, 12, 5.5],  [17.5, 5.5, 11.0, 9, 14, 6.0],
  [0, 11.6, 8.8, 17, 7.2, 6.2],   [-7.8, 8.8, 9.4, 6.5, 7.5, 5.2], [7.8, 8.8, 9.4, 6.5, 7.5, 5.2]
];
cliffBlocks.forEach(([x, y, z, sx, sy, sz]) => {
  const blk = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), cliffMat);
  blk.scale.set(sx * 0.58, sy * 0.58, sz * 0.58);
  blk.position.set(x, y, z);
  blk.rotation.set(0.15, Math.random() * 0.4, 0.08);
  scene.add(blk);
});

// Volumetric slanted dusk sunbeams at cave mouth
const beamMat = new THREE.MeshBasicMaterial({
  color: 0xffd194, transparent: true, opacity: 0.075,
  blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
});
for (let i = 0; i < 3; i++) {
  const beam = new THREE.Mesh(new THREE.ConeGeometry(3.2 + i * 0.5, 19, 12, 1, true), beamMat);
  beam.position.set(-2.5 + i * 2.8, 6.4, 5.5 - i * 1.8);
  beam.rotation.z = 0.34;
  beam.rotation.x = -0.22;
  scene.add(beam);
}

// Campfire beside trail near Bram's den
export const firePos = new THREE.Vector3(-2.6, 0, 23.2);
for (let i = 0; i < 7; i++) {
  const a = (i / 7) * Math.PI * 2;
  const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), pebbleMat);
  st.position.set(firePos.x + Math.cos(a) * 0.48, 0.1, firePos.z + Math.sin(a) * 0.48);
  scene.add(st);
}
const log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.72, 6), trunkMat);
log1.position.set(firePos.x, 0.12, firePos.z); log1.rotation.z = Math.PI * 0.46; log1.rotation.y = 0.5;
const log2 = log1.clone(); log2.rotation.y = -0.7;
export const flameSprite = new THREE.Sprite(new THREE.SpriteMaterial({
  map: glowTex, color: 0xff8c2b, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.9, depthWrite: false
}));
flameSprite.position.set(firePos.x, 0.48, firePos.z);
flameSprite.scale.set(1.5, 1.9, 1);
export const fireLight = new THREE.PointLight(0xff9238, 1.8, 14, 1.6);
fireLight.position.set(firePos.x, 0.85, firePos.z);
scene.add(log1, log2, flameSprite, fireLight);

const emberCount = 18;
export const emberMeshes = [];
for (let i = 0; i < emberCount; i++) {
  const em = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0xffbe55 }));
  em.position.set(firePos.x, 0.25 + Math.random() * 2.2, firePos.z);
  scene.add(em);
  emberMeshes.push({ mesh: em, vy: 0.8 + Math.random() * 1.1, phase: Math.random() * 6.28 });
}

// =========================================================================
// 7. BRAM'S DEN (COZY OUTDOOR TIMBER SHACK) + INTERACTIVE 3D WALLET
// =========================================================================
export const bramDenPos = new THREE.Vector3(-6.8, 0, 20.5);
const bramGroup = new THREE.Group();
bramGroup.position.copy(bramDenPos);
bramGroup.rotation.y = 1.05;
scene.add(bramGroup);
colliders.push({ x: bramDenPos.x, z: bramDenPos.z, r: 2.35 });

const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 3.4), darkWoodMat);
deck.position.set(0, 0.08, 0);
bramGroup.add(deck);

for (const px of [-2.05, 2.05]) {
  for (const pz of [-1.55, 1.55]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 0.22), darkWoodMat);
    post.position.set(px, 1.6, pz);
    bramGroup.add(post);
  }
}
const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.0, 0.18), woodMat);
backWall.position.set(0, 1.6, -1.55);
const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.0, 3.1), woodMat);
leftWall.position.set(-2.05, 1.6, 0);
const rightWall = leftWall.clone(); rightWall.position.x = 2.05;
bramGroup.add(backWall, leftWall, rightWall);

const roofL = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.18, 2.75), darkWoodMat);
roofL.position.set(0, 3.55, -0.95); roofL.rotation.x = -0.36;
const roofR = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.18, 2.75), darkWoodMat);
roofR.position.set(0, 3.55, 0.95); roofR.rotation.x = 0.36;
const ridge = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 0.24), darkWoodMat);
ridge.position.set(0, 4.02, 0);
bramGroup.add(roofL, roofR, ridge);

const counter = new THREE.Mesh(new THREE.BoxGeometry(3.85, 1.05, 0.95), woodMat);
counter.position.set(0, 0.62, 1.15);
bramGroup.add(counter);

// Sample glowing ores on left side of counter
[0xff9248, 0x35ff8d, 0x38f2ff].forEach((c, i) => {
  const sample = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.15, 0),
    new THREE.MeshStandardMaterial({ color: c, map: oreTex, bumpMap: oreBump, bumpScale: 0.09, emissive: c, emissiveIntensity: 1.0, roughness: 0.25, flatShading: true })
  );
  sample.position.set(-1.3 + i * 0.42, 1.28, 1.18);
  bramGroup.add(sample);
});

const crate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), woodMat);
crate.position.set(2.8, 0.45, -0.4); crate.rotation.y = 0.2;
const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 1.05, 10), darkWoodMat);
barrel.position.set(-2.8, 0.525, 0.5);
bramGroup.add(crate, barrel);

const wallPickHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.9, 6), darkWoodMat);
wallPickHandle.position.set(1.1, 2.15, -1.42); wallPickHandle.rotation.z = 0.35;
const wallPickHead = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.1, 0.1), new THREE.MeshStandardMaterial({ color: 0xaab4be, metalness: 0.8, roughness: 0.3 }));
wallPickHead.position.set(0.97, 2.48, -1.42); wallPickHead.rotation.z = 0.35;
bramGroup.add(wallPickHandle, wallPickHead);

const denSign = new THREE.Mesh(
  new THREE.BoxGeometry(2.85, 0.82, 0.12),
  new THREE.MeshBasicMaterial({ map: makeSignTexture("BRAM'S DEN", 'Sell · Values · Gear') })
);
denSign.position.set(0, 3.02, 1.7);
bramGroup.add(denSign);

const denLanternGlow = new THREE.Sprite(new THREE.SpriteMaterial({
  map: glowTex, color: 0xffc66d, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.85, depthWrite: false
}));
denLanternGlow.position.set(0, 2.85, 0.55);
denLanternGlow.scale.set(2.1, 2.1, 1);
const denLight = new THREE.PointLight(0xffbe63, 2.0, 14, 1.5);
denLight.position.set(0, 2.7, 0.8);
bramGroup.add(denLanternGlow, denLight);

// Bram NPC inside den behind counter
export const bramBody = new THREE.Group();
bramBody.position.set(0, 0.16, -0.05);
bramGroup.add(bramBody);
const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.92, 0.42), new THREE.MeshStandardMaterial({ color: 0x4f3b28, roughness: 0.9 }));
torso.position.y = 1.25;
const apron = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.45), new THREE.MeshStandardMaterial({ color: 0x7d5d3b, roughness: 0.95 }));
apron.position.y = 1.12;
export const bHead = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), new THREE.MeshStandardMaterial({ color: 0xd9b38c, roughness: 0.75 }));
bHead.position.y = 1.98;
export const bHelmet = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.24, 10), new THREE.MeshStandardMaterial({ color: 0xc9963b, metalness: 0.5, roughness: 0.4 }));
bHelmet.position.y = 2.25;
bramBody.add(torso, apron, bHead, bHelmet);

// Bram eyes & beard (attached to bHead so they nod together)
const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1a1512 });
for (const side of [-1, 1]) {
  const eye = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.03), eyeMat);
  eye.position.set(side * 0.1, 0.04, 0.235);
  bHead.add(eye);
}
const beard = new THREE.Mesh(
  new THREE.BoxGeometry(0.42, 0.18, 0.12),
  new THREE.MeshStandardMaterial({ color: 0x4b3320, roughness: 0.95 })
);
beard.position.set(0, -0.15, 0.2);
bHead.add(beard);

// Front headlamp bezel on Bram's helmet
const helmetLamp = new THREE.Mesh(
  new THREE.CylinderGeometry(0.075, 0.075, 0.08, 10),
  new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffc24d, emissiveIntensity: 1.5, roughness: 0.2 })
);
helmetLamp.rotation.x = Math.PI * 0.5;
helmetLamp.position.set(0, 0.01, 0.30);
bHelmet.add(helmetLamp);

// Interactive 3D Wallet on the right side of Bram's counter (counter top is y = 1.145)
const walletGroup = new THREE.Group();
walletGroup.position.set(1.05, 1.195, 1.18);
walletGroup.rotation.y = -0.35;
bramGroup.add(walletGroup);

const leatherMat = new THREE.MeshStandardMaterial({ color: 0x5c341d, roughness: 0.78, metalness: 0.08 });
const claspMat = new THREE.MeshStandardMaterial({
  color: 0xe0a84b, emissive: 0x6b460c, emissiveIntensity: 0.45, roughness: 0.32, metalness: 0.85
});

const walletBody = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.10, 0.36), leatherMat);
const walletFlap = new THREE.Mesh(
  new THREE.BoxGeometry(0.50, 0.04, 0.19),
  new THREE.MeshStandardMaterial({ color: 0x704125, roughness: 0.75 })
);
walletFlap.position.set(0, 0.055, 0.07);
const walletClasp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.06), claspMat);
walletClasp.position.set(0, 0.05, 0.175);
walletGroup.add(walletBody, walletFlap, walletClasp);

const coinGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.024, 12);
for (let i = 0; i < 3; i++) {
  const coin = new THREE.Mesh(coinGeo, claspMat);
  coin.position.set(0.32, -0.036 + i * 0.025, 0.08);
  walletGroup.add(coin);
}
const walletGlow = new THREE.Sprite(new THREE.SpriteMaterial({
  map: glowTex, color: 0xffd27a, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.5, depthWrite: false
}));
walletGlow.position.set(0, 0.18, 0);
walletGlow.scale.set(1.05, 1.05, 1);
walletGroup.add(walletGlow);

export const walletHitbox = new THREE.Mesh(
  new THREE.BoxGeometry(0.95, 0.65, 0.75),
  new THREE.MeshBasicMaterial({ visible: false })
);
walletHitbox.position.set(1.08, 1.32, 1.18);
bramGroup.add(walletHitbox);
