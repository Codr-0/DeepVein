import { ORES, BACKPACKS } from './data.js';
import { state, getTotalOres, getPackCap, getPick } from './state.js';
import { camera } from './scene.js';

// =========================================================================
// 10. FIRST-PERSON FLOATING PICKAXE (NO ARM!)
// =========================================================================
export const pickPivot = new THREE.Group();
pickPivot.position.set(0.46, -0.34, -0.68);
pickPivot.rotation.order = 'YXZ';
camera.add(pickPivot);

const pickHandleMat = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.78 });
const pickHeadMat = new THREE.MeshStandardMaterial({ color: 0x6b6764, roughness: 0.35, metalness: 0.8 });
const pickGemMat = new THREE.MeshStandardMaterial({ color: 0x8a7d6d, emissive: 0x8a7d6d, emissiveIntensity: 0.2, roughness: 0.2 });

const pHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.72, 8), pickHandleMat);
pHandle.position.set(0, -0.1, 0);
const pCollar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), pickHeadMat);
pCollar.position.set(0, 0.24, 0);
const pTipL = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.34, 6), pickHeadMat);
pTipL.position.set(0, 0.24, -0.18); pTipL.rotation.x = -Math.PI * 0.56;
const pTipR = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.26, 6), pickHeadMat);
pTipR.position.set(0, 0.24, 0.14); pTipR.rotation.x = Math.PI * 0.56;
const pGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), pickGemMat);
pGem.position.set(0, 0.24, -0.02);
pickPivot.add(pHandle, pCollar, pTipL, pTipR, pGem);

export function updatePickaxeVisuals() {
  const p = getPick();
  pickHandleMat.color.setHex(p.handle);
  pickHeadMat.color.setHex(p.head);
  pickGemMat.color.setHex(p.gem);
  pickGemMat.emissive.setHex(p.gem);
  pickGemMat.emissiveIntensity = p.glow;
}
updatePickaxeVisuals();

// =========================================================================
// 11. 3D BACKPACK (Hold F) WITH LIVE X/MAX CANVAS TEXTURE
// =========================================================================
const packCanvas = document.createElement('canvas');
packCanvas.width = 512; packCanvas.height = 384;
const packCtx = packCanvas.getContext('2d');
const packScreenTex = new THREE.CanvasTexture(packCanvas);

export const packPivot = new THREE.Group();
packPivot.position.set(0, -1.1, -0.85);
camera.add(packPivot);

const packBodyMat = new THREE.MeshStandardMaterial({ color: 0x6e5a42, roughness: 0.9 });
const packTrimMat = new THREE.MeshStandardMaterial({ color: 0x3f2d1d, roughness: 0.8 });
const packAccentMat = new THREE.MeshStandardMaterial({ color: 0xc29b61, roughness: 0.4, metalness: 0.6 });

const bpBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.28), packBodyMat);
const bpFlap = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.16, 0.31), packTrimMat);
bpFlap.position.set(0, 0.27, 0);
const bpStrapL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.31), packTrimMat);
bpStrapL.position.set(-0.22, 0, 0);
const bpStrapR = bpStrapL.clone(); bpStrapR.position.x = 0.22;
const bpBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.04), packAccentMat);
bpBuckle.position.set(0, 0.18, 0.17);
const bpScreen = new THREE.Mesh(
  new THREE.PlaneGeometry(0.48, 0.36),
  new THREE.MeshBasicMaterial({ map: packScreenTex })
);
bpScreen.position.set(0, -0.05, 0.145);
packPivot.add(bpBody, bpFlap, bpStrapL, bpStrapR, bpBuckle, bpScreen);

export function updateBackpackVisuals() {
  const bp = BACKPACKS[state.packTier];
  packBodyMat.color.setHex(bp.body);
  packTrimMat.color.setHex(bp.trim);
  packAccentMat.color.setHex(bp.accent);
  redrawPackScreen();
}

export function redrawPackScreen() {
  const total = getTotalOres(), cap = getPackCap();
  const ratio = Math.min(1, total / cap);
  packCtx.fillStyle = '#121318'; packCtx.fillRect(0, 0, 512, 384);
  packCtx.strokeStyle = '#e0a84b'; packCtx.lineWidth = 10; packCtx.strokeRect(10, 10, 492, 364);

  packCtx.fillStyle = '#c8beac'; packCtx.font = 'bold 28px Inter, sans-serif';
  packCtx.textAlign = 'center'; packCtx.fillText('PACK LOAD', 256, 62);

  packCtx.fillStyle = ratio >= 1 ? '#ff6b6b' : ratio > 0.75 ? '#ffd166' : '#fff3d6';
  packCtx.font = 'bold 92px Inter, sans-serif';
  packCtx.fillText(`${total}/${cap}`, 256, 168);

  packCtx.fillStyle = '#252730'; packCtx.fillRect(56, 200, 400, 34);
  packCtx.fillStyle = ratio >= 1 ? '#eb5757' : ratio > 0.72 ? '#f2c94c' : '#35d98a';
  packCtx.fillRect(56, 200, 400 * ratio, 34);

  const agg = {};
  for (const key in state.inv) {
    const cnt = state.inv[key];
    if (!cnt) continue;
    const oid = key.split('|')[0];
    agg[oid] = (agg[oid] || 0) + cnt;
  }
  const entries = Object.entries(agg).sort((a, b) => b[1] - a[1]).slice(0, 3);
  packCtx.font = '600 24px Inter, sans-serif'; packCtx.fillStyle = '#dcd5c9';
  if (entries.length === 0) {
    packCtx.fillText('Empty — go mine!', 256, 298);
  } else {
    packCtx.fillText(entries.map(([id, c]) => `${ORES[id].name}: ${c}`).join('  ·  '), 256, 298);
  }
  packCtx.fillStyle = '#a0988a'; packCtx.font = '500 20px Inter, sans-serif';
  packCtx.fillText(BACKPACKS[state.packTier].name, 256, 342);
  packScreenTex.needsUpdate = true;
}
updateBackpackVisuals();
