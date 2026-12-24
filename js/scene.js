import { woodTex, objRockTex, objRockBump } from './textures.js';

// =========================================================================
// 5. THREE.JS SCENE, RENDERER, CAMERA & LIGHTING
// =========================================================================
export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x3a2a24);
scene.fog = new THREE.FogExp2(0x3a2a24, 0.011);

// Tighter near/far ratio (0.15 / 1850) roughly doubles floor Z-buffer precision
export const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.15, 1850);
export const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
if (THREE.ACESFilmicToneMapping) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
}
document.body.appendChild(renderer.domElement);

export const hemiLight = new THREE.HemisphereLight(0xffcba0, 0x323b26, 0.9);
scene.add(hemiLight);

export const sunLight = new THREE.DirectionalLight(0xffb468, 1.35);
sunLight.position.set(-14, 18, 24);
scene.add(sunLight);

// Player Helmet Flashlight (mounted on camera)
export const headlamp = new THREE.SpotLight(0xfff1d6, 0, 44, Math.PI * 0.25, 0.55, 1.1);
headlamp.position.set(0, 0.12, 0.05);
headlamp.target.position.set(0, -0.05, -10);
camera.add(headlamp);
camera.add(headlamp.target);
scene.add(camera);

// Spawn outdoors facing -Z along the mud path toward Bram's den & cave entrance
export const player = {
  x: 0, z: 31, y: 1.65, vy: 0, grounded: true,
  yaw: 0, pitch: -0.04
};

export const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.86, metalness: 0.05 });
export const darkWoodMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x6b5039, roughness: 0.9 });
export const cliffMat = new THREE.MeshStandardMaterial({ color: 0xcbc7cf, map: objRockTex, bumpMap: objRockBump, bumpScale: 0.18, roughness: 0.95, flatShading: true });
