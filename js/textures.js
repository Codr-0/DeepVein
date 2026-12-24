// =========================================================================
// 4. UNIFIED PROCEDURAL CANVAS TEXTURES (+ Barrier Wall, Rust & Crystal)
// =========================================================================
export function makeStoneCanvas(baseHex, speckHex, crackHex, bump) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const r = 1 + Math.random() * 6;
    const alpha = 0.06 + Math.random() * 0.18;
    ctx.fillStyle = i % 3 === 0 ? speckHex : (bump ? (Math.random() > 0.5 ? '#ccc' : '#222') : '#0b0b0e');
    ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 0.22; ctx.strokeStyle = crackHex; ctx.lineWidth = 1.2;
  for (let i = 0; i < 24; i++) {
    ctx.beginPath();
    let x = Math.random() * 256, y = Math.random() * 256;
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) { x += (Math.random() - 0.5) * 38; y += (Math.random() - 0.5) * 38; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  return c;
}

export function makeBarrierTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2d282c'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? '#423b40' : '#1b181b';
    ctx.globalAlpha = 0.28;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 14, 3 + Math.random() * 10);
  }
  // Glowing amber fracture lines signaling breakable wall
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = '#ff9c38';
  ctx.lineWidth = 3;
  for (let i = 0; i < 10; i++) {
    ctx.beginPath();
    let x = 20 + Math.random() * 216, y = Math.random() * 256;
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += (Math.random() - 0.5) * 60;
      y += (Math.random() - 0.5) * 52;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = '#09090c';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 248);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  return tex;
}

export function makeRustTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6e371b'; ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 700; i++) {
    const p = Math.random();
    ctx.fillStyle = p < 0.45 ? '#9c4e24' : p < 0.78 ? '#4a2210' : '#c47233';
    ctx.globalAlpha = 0.28 + Math.random() * 0.35;
    ctx.beginPath(); ctx.arc(Math.random() * 128, Math.random() * 128, 1.5 + Math.random() * 6, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function makeCrystalOverlayTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 128, 128);
  g.addColorStop(0.0, '#ffe1ff');
  g.addColorStop(0.35, '#a8f8ff');
  g.addColorStop(0.7, '#d9b0ff');
  g.addColorStop(1.0, '#fff2b8');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 24; i++) {
    ctx.beginPath();
    const x = Math.random() * 128, y = Math.random() * 128;
    ctx.moveTo(x, y); ctx.lineTo(x + 14, y - 6); ctx.lineTo(x + 8, y + 16);
    ctx.closePath(); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function makeHazardTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e0a826'; ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#18181b';
  for (let x = -64; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 64); ctx.lineTo(x + 24, 64);
    ctx.lineTo(x + 56, 0); ctx.lineTo(x + 32, 0);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = '#111'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, 252, 60);
  return new THREE.CanvasTexture(c);
}

export function makeGrassTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3b4a2c'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const pick = Math.random();
    ctx.fillStyle = pick < 0.45 ? '#485932' : pick < 0.8 ? '#2f3d21' : '#5e5633';
    ctx.globalAlpha = 0.35 + Math.random() * 0.35;
    ctx.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

export function makeMudTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5c4330'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    ctx.fillStyle = Math.random() > 0.5 ? '#705139' : '#402c1e';
    ctx.globalAlpha = 0.25 + Math.random() * 0.3;
    ctx.beginPath(); ctx.arc(x, y, 2 + Math.random() * 6, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 6);
  return tex;
}

export function makeWoodTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5c3c22'; ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const shade = Math.sin(y * 0.12) * 18 + (Math.random() - 0.5) * 16;
    ctx.fillStyle = `rgb(${88 + shade}, ${56 + shade * 0.7}, ${30 + shade * 0.4})`;
    ctx.fillRect(0, y, 256, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function makeDuskSkyTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0,  '#10142b');
  g.addColorStop(0.28, '#28264a');
  g.addColorStop(0.48, '#6e3d4f');
  g.addColorStop(0.62, '#cc6b49');
  g.addColorStop(0.72, '#f5ab60');
  g.addColorStop(0.84, '#5a3b30');
  g.addColorStop(1.0,  '#241a18');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 256);
  ctx.globalAlpha = 0.16; ctx.fillStyle = '#ffd6a8';
  for (let i = 0; i < 24; i++) {
    ctx.beginPath();
    ctx.ellipse(Math.random() * 512, 100 + Math.random() * 60, 28 + Math.random() * 50, 4 + Math.random() * 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const sg = ctx.createRadialGradient(170, 165, 6, 170, 165, 58);
  sg.addColorStop(0, 'rgba(255,250,220,0.95)');
  sg.addColorStop(0.25, 'rgba(255,205,120,0.65)');
  sg.addColorStop(1, 'rgba(255,130,70,0)');
  ctx.fillStyle = sg; ctx.fillRect(0, 0, 512, 256);
  return new THREE.CanvasTexture(c);
}

export function makeGlowSpriteTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.28, 'rgba(255,245,215,0.55)');
  g.addColorStop(0.65, 'rgba(255,220,160,0.14)');
  g.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function makeShadowTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(0,0,0,0.5)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function makeSignTexture(title, sub, borderHex = '#9c722c') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3d2716'; ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = borderHex; ctx.lineWidth = 8; ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = '#f5e1b8'; ctx.font = 'bold 40px Cinzel, serif';
  ctx.textAlign = 'center'; ctx.fillText(title, 256, 74);
  ctx.fillStyle = '#e0b86d'; ctx.font = '600 22px Inter, sans-serif';
  ctx.fillText(sub, 256, 122);
  return new THREE.CanvasTexture(c);
}

export const wallStoneCanvas = makeStoneCanvas('#323136', '#4a474f', '#08080a', false);
export const wallBumpCanvas  = makeStoneCanvas('#808080', '#b0b0b0', '#111111', true);
export const oreStoneCanvas  = makeStoneCanvas('#dcd8e2', '#f7f5fc', '#726d78', false);

export const rockTex = new THREE.CanvasTexture(wallStoneCanvas);
rockTex.wrapS = rockTex.wrapT = THREE.RepeatWrapping; rockTex.repeat.set(8, 52);
export const rockBump = new THREE.CanvasTexture(wallBumpCanvas);
rockBump.wrapS = rockBump.wrapT = THREE.RepeatWrapping; rockBump.repeat.set(8, 52);

export const floorRockTex = new THREE.CanvasTexture(wallStoneCanvas);
floorRockTex.wrapS = floorRockTex.wrapT = THREE.RepeatWrapping; floorRockTex.repeat.set(4, 62);
export const floorRockBump = new THREE.CanvasTexture(wallBumpCanvas);
floorRockBump.wrapS = floorRockBump.wrapT = THREE.RepeatWrapping; floorRockBump.repeat.set(4, 62);

export const objRockTex = new THREE.CanvasTexture(wallStoneCanvas);
objRockTex.wrapS = objRockTex.wrapT = THREE.RepeatWrapping; objRockTex.repeat.set(1.5, 1.5);
export const objRockBump = new THREE.CanvasTexture(wallBumpCanvas);
objRockBump.wrapS = objRockBump.wrapT = THREE.RepeatWrapping; objRockBump.repeat.set(1.5, 1.5);

export const oreTex = new THREE.CanvasTexture(oreStoneCanvas);
oreTex.wrapS = oreTex.wrapT = THREE.RepeatWrapping; oreTex.repeat.set(1, 1);
export const oreBump = new THREE.CanvasTexture(wallBumpCanvas);
oreBump.wrapS = oreBump.wrapT = THREE.RepeatWrapping; oreBump.repeat.set(1, 1);

export const barrierTex = makeBarrierTexture();
export const rustTex = makeRustTexture();
export const crystalTex = makeCrystalOverlayTexture();
export const hazardTex = makeHazardTexture();
export const grassTex = makeGrassTexture();
export const mudTex = makeMudTexture();
export const woodTex = makeWoodTexture();
export const glowTex = makeGlowSpriteTexture();
export const shadowTex = makeShadowTexture();
