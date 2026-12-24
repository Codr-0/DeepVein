bramBody.add(torso, apron, bHead, bHelmet);

const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1c1816 });
const bEyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), eyeMat);
bEyeL.position.set(-0.1, 2.02, 0.23);
const bEyeR = bEyeL.clone();
bEyeR.position.x = 0.1;

const bBeard = new THREE.Mesh(
  new THREE.BoxGeometry(0.42, 0.22, 0.16),
  new THREE.MeshStandardMaterial({ color: 0x6b5a4e, roughness: 0.95 })
);
bBeard.position.set(0, 1.82, 0.2);

const bLamp = new THREE.Mesh(
  new THREE.CylinderGeometry(0.07, 0.07, 0.06, 8),
  new THREE.MeshStandardMaterial({ color: 0xfff0b3, emissive: 0xffc658, emissiveIntensity: 1.5 })
);
bLamp.rotation.x = Math.PI * 0.5;
bLamp.position.set(0, 2.27, 0.31);

const bArmMat = new THREE.MeshStandardMaterial({ color: 0x4f3b28, roughness: 0.9 });
const bArmL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.68, 0.2), bArmMat);
bArmL.position.set(-0.44, 1.24, 0.14);
bArmL.rotation.x = -0.35;
const bArmR = bArmL.clone();
bArmR.position.x = 0.44;
bramBody.add(bEyeL, bEyeR, bBeard, bLamp, bArmL, bArmR);

// Interactive 3D leather wallet sitting on the right side of Bram's counter
const walletGroup = new THREE.Group();
walletGroup.position.set(1.05, 1.15, 1.18);
walletGroup.rotation.y = -0.32;

const leatherMat = new THREE.MeshStandardMaterial({ color: 0x4f2e18, roughness: 0.85, metalness: 0.08 });
const claspMat = new THREE.MeshStandardMaterial({ color: 0xe0a84b, roughness: 0.32, metalness: 0.82 });
const billsMat = new THREE.MeshStandardMaterial({ color: 0x5ca361, emissive: 0x204d25, emissiveIntensity: 0.25, roughness: 0.9 });

const wBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.38), leatherMat);
wBase.position.y = 0.055;
const wBills = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.28), billsMat);
wBills.position.set(0, 0.115, -0.02);
const wFlap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.2), leatherMat);
wFlap.position.set(0, 0.135, 0.08);
const wClasp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.06), claspMat);
wClasp.position.set(0, 0.135, 0.19);

const wGlow = new THREE.Sprite(new THREE.SpriteMaterial({
  map: glowTex, color: 0xffd570, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.42, depthWrite: false
}));
wGlow.position.set(0, 0.2, 0);
wGlow.scale.set(1.05, 1.05, 1);

export const walletHitbox = new THREE.Mesh(
  new THREE.BoxGeometry(0.95, 0.55, 0.82),
  new THREE.MeshBasicMaterial({ visible: false })
);
walletHitbox.position.set(0, 0.22, 0);

walletGroup.add(wBase, wBills, wFlap, wClasp, wGlow, walletHitbox);
bramGroup.add(walletGroup);
