import { BACKPACKS, formatOreItemName } from './data.js';
import { state, getTotalOres, getPackCap, getPick, getSortedInventoryEntries } from './state.js';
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
pTipL.position.set(0, 0.24, -0.18);
pTipL.rotation.x = -Math.PI * 0.56;
const pTipR = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.26, 6), pickHeadMat);
pTipR.position.set(0, 0.24, 0.14);
pTipR.rotation.x = Math.PI * 0.56;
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
// 11. 3D BACKPACK (Hold F + Mouse Wheel Scroll) WITH LIVE MANIFEST SCREEN
// =========================================================================
const packCanvas = document.createElement('canvas');
packCanvas.width = 512;
packCanvas.height = 384;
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
const bpStrapR = bpStrapL.clone();
bpStrapR.position.x = 0.22;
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

function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 3 && ctx.measureText(out + '…').width > maxWidth) {
    out = out.slice(0, -1);
  }
  return out + '…';
}

const VISIBLE_ROWS = 6;

export function redrawPackScreen() {
  const total = getTotalOres();
  const cap = getPackCap();
  const ratio = Math.min(1, cap > 0 ? total / cap : 0);
  const entries = getSortedInventoryEntries();

  const maxScroll = Math.max(0, entries.length - VISIBLE_ROWS);
  state.packMaxScroll = maxScroll;
  state.packScroll = Math.max(0, Math.min(maxScroll, state.packScroll));

  packCtx.save();
  packCtx.fillStyle = '#121318';
  packCtx.fillRect(0, 0, 512, 384);
  packCtx.strokeStyle = '#e0a84b';
  packCtx.lineWidth = 8;
  packCtx.strokeRect(8, 8, 496, 368);

  // Header
  packCtx.textAlign = 'left';
  packCtx.fillStyle = '#c8beac';
  packCtx.font = 'bold 22px Inter, sans-serif';
  packCtx.fillText('PACK LOAD', 28, 50);

  packCtx.textAlign = 'right';
  packCtx.fillStyle = ratio >= 1 ? '#ff6b6b' : ratio > 0.75 ? '#ffd166' : '#fff3d6';
  packCtx.font = 'bold 36px Inter, sans-serif';
  packCtx.fillText(`${total}/${cap}`, 484, 53);

  // Capacity Bar
  packCtx.fillStyle = '#252730';
  packCtx.fillRect(28, 68, 456, 18);
  packCtx.fillStyle = ratio >= 1 ? '#eb5757' : ratio > 0.72 ? '#f2c94c' : '#35d98a';
  packCtx.fillRect(28, 68, Math.round(456 * ratio), 18);

  packCtx.strokeStyle = 'rgba(224,168,75,0.28)';
  packCtx.lineWidth = 2;
  packCtx.beginPath();
  packCtx.moveTo(28, 102);
  packCtx.lineTo(484, 102);
  packCtx.stroke();

  // Scrollable Manifest
  const rowStartY = 114;
  const rowH = 35;
  const listRight = maxScroll > 0 ? 464 : 484;

  if (entries.length === 0) {
    packCtx.textAlign = 'center';
    packCtx.fillStyle = '#9a9184';
    packCtx.font = '600 24px Inter, sans-serif';
    packCtx.fillText('Empty — go mine!', 256, 224);
  } else {
    const slice = entries.slice(state.packScroll, state.packScroll + VISIBLE_ROWS);
    slice.forEach((e, idx) => {
      const y = rowStartY + idx * rowH;

      // Subtle alternating row stripe
      if (idx % 2 === 0) {
        packCtx.fillStyle = 'rgba(255,255,255,0.04)';
        packCtx.fillRect(24, y, listRight - 24, rowH - 3);
      }

      // Ore color swatch dot
      packCtx.fillStyle = e.ore.hex;
      packCtx.beginPath();
      packCtx.arc(40, y + 16, 6.5, 0, Math.PI * 2);
      packCtx.fill();

      // Count right-aligned
      const countText = `×${e.count}`;
      packCtx.font = 'bold 21px Inter, sans-serif';
      const countW = packCtx.measureText(countText).width;
      packCtx.textAlign = 'right';
      packCtx.fillStyle = '#fff1d0';
      packCtx.fillText(countText, listRight - 8, y + 23);

      // Item name (size + ore + mutation)
      const label = formatOreItemName(e.oreId, e.sizeId, e.mutationId);
      packCtx.textAlign = 'left';
      packCtx.font = '600 19px Inter, sans-serif';
      const maxNameW = Math.max(80, listRight - 64 - countW - 14);
      const clipped = fitText(packCtx, label, maxNameW);

      if (e.mutationId === 'crystal') {
        const g = packCtx.createLinearGradient(56, y, 56 + maxNameW, y);
        g.addColorStop(0, '#ff86f5');
        g.addColorStop(0.5, '#7ef0ff');
        g.addColorStop(1, '#fff299');
        packCtx.fillStyle = g;
      } else if (e.mutationId === 'diamond') {
        packCtx.fillStyle = '#8ef3ff';
      } else if (e.mutationId === 'gold') {
        packCtx.fillStyle = '#ffd966';
      } else if (e.mutationId === 'silver') {
        packCtx.fillStyle = '#e0ebf7';
      } else if (e.mutationId === 'rust') {
        packCtx.fillStyle = '#c8774b';
      } else {
        packCtx.fillStyle = '#ebe4d8';
      }
      packCtx.fillText(clipped, 56, y + 23);
    });

    // Scrollbar when more than VISIBLE_ROWS distinct stacks
    if (maxScroll > 0) {
      const trackX = 474;
      const trackY = rowStartY;
      const trackH = VISIBLE_ROWS * rowH - 3;
      packCtx.fillStyle = 'rgba(255,255,255,0.12)';
      packCtx.fillRect(trackX, trackY, 8, trackH);

      const thumbH = Math.max(26, trackH * (VISIBLE_ROWS / entries.length));
      const thumbY = trackY + (trackH - thumbH) * (state.packScroll / maxScroll);
      packCtx.fillStyle = '#e0a84b';
      packCtx.fillRect(trackX, thumbY, 8, thumbH);
    }
  }

  // Footer
  packCtx.textAlign = 'center';
  packCtx.font = '500 18px Inter, sans-serif';
  packCtx.fillStyle = maxScroll > 0 ? '#e0b86d' : '#a0988a';
  if (maxScroll > 0) {
    const startIdx = state.packScroll + 1;
    const endIdx = Math.min(entries.length, state.packScroll + VISIBLE_ROWS);
    packCtx.fillText(`Wheel to scroll · ${startIdx}–${endIdx} of ${entries.length} · ${BACKPACKS[state.packTier].name}`, 256, 356);
  } else {
    packCtx.fillText(BACKPACKS[state.packTier].name, 256, 356);
  }

  packCtx.restore();
  packScreenTex.needsUpdate = true;
}
updateBackpackVisuals();
