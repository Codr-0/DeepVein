import { ZONES, CAVE_START_Z, WORLD_Z_END } from './data.js';

// =========================================================================
// 3. ANALYTIC MAZE CAVE & TRAIL GEOMETRY (Smooth Descent, Variable Widths)
// =========================================================================
export const CAVE_SLOPE = 0.068;      // Slight steady descent deeper underground
export const PLAYER_EYE_HEIGHT = 1.65;
export const MINING_REACH = 4.8;

function smoothstep(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export function pathCenterX(z) {
  if (z <= CAVE_START_Z) return 0;
  const t = Math.min(1, (z - CAVE_START_Z) / 28);
  return Math.sin(t * Math.PI * 1.15) * 1.45;
}

// Smooth multi-harmonic meandering maze spine (verified max |dx/dz| <= 0.54 / ~28 deg)
export function spineX(z) {
  if (z > CAVE_START_Z) return pathCenterX(z);
  if (z > -6) return 0;
  const d = -(z + 6);
  const fade = smoothstep(d / 40);
  const w1 = Math.sin(d * 0.032) * 8.6;
  const w2 = Math.sin(d * 0.015) * 6.0;
  const w3 = Math.sin(d * 0.062) * 1.5;
  return fade * (w1 + w2 + w3);
}

export function spineDxDz(z) {
  const eps = 0.25;
  return (spineX(z + eps) - spineX(z - eps)) / (eps * 2);
}

export function floorY(z) {
  if (z >= CAVE_START_Z) return 0;
  return (z - CAVE_START_Z) * CAVE_SLOPE;
}

export function floorSlope(z) {
  if (z > CAVE_START_Z) return 0;
  return CAVE_SLOPE;
}

export function getZoneAtZ(z) {
  for (const zn of ZONES) {
    if (z <= zn.zMax && z > zn.zMin) return zn;
  }
  return z > 48 ? ZONES[0] : ZONES[ZONES.length - 1];
}

function zoneBaseHalfWidth(zn, z) {
  if (zn.id === 0) return 19.5;
  const len = zn.zMax - zn.zMin;
  const localT = Math.max(0, Math.min(1, (zn.zMax - z) / len));
  // Smooth organic bulge: narrows at section throats (good for barrier walls!), opens in middle
  const chamber = Math.sin(localT * Math.PI);
  const ripple = Math.sin(localT * Math.PI * 3.0) * 0.14;
  const shape = Math.max(0, Math.min(1, Math.pow(chamber, 0.72) + ripple * chamber));
  return zn.hwMin + (zn.hwMax - zn.hwMin) * shape;
}

export function halfWidth(z) {
  if (z > CAVE_START_Z) return 19.5;
  if (z < WORLD_Z_END) return ZONES[ZONES.length - 1].hwMin;
  const zn = getZoneAtZ(z);
  let hw = zoneBaseHalfWidth(zn, z);
  // Smoothly blend across zone seams so transitions never step or tear
  const blendDist = 6.0;
  const dMax = zn.zMax - z;
  const dMin = z - zn.zMin;
  if (dMax < blendDist && zn.id > 1) {
    const prev = ZONES[zn.id - 1];
    const w = 0.5 * (1 - dMax / blendDist);
    hw = hw * (1 - w) + zoneBaseHalfWidth(prev, z) * w;
  } else if (dMin < blendDist && zn.id < ZONES.length - 1) {
    const next = ZONES[zn.id + 1];
    const w = 0.5 * (1 - dMin / blendDist);
    hw = hw * (1 - w) + zoneBaseHalfWidth(next, z) * w;
  }
  return hw;
}

export function ceilHeight(z) {
  if (z > CAVE_START_Z) return 22.0;
  const zn = getZoneAtZ(z);
  const hw = halfWidth(z);
  return 7.1 + (hw - 5.4) * 0.56 + (zn.ceilExtra || 0);
}

// Compute inner wall attachment point + inward-facing horizontal normal for wall-spawned ores
export function getWallPointAndNormal(z, side, heightOffset = 1.6) {
  const cx = spineX(z);
  const hw = halfWidth(z);
  const fy = floorY(z);
  const dxdz = spineDxDz(z);
  // Tangent points deeper (-Z), normal points horizontally into the cave center
  const len = Math.hypot(1, dxdz);
  const nx = -side / len;
  const nz = (side * dxdz) / len;
  // Slightly match wall contour ripple and embed slightly (-0.18) into rock so ore never floats
  const embedX = cx + side * (hw - 0.16);
  // Strictly clamp height so player eye (fy + 1.65) can always easily reach it
  const safeH = Math.max(1.05, Math.min(2.22, heightOffset));
  return {
    pos: new THREE.Vector3(embedX, fy + safeH, z),
    normal: new THREE.Vector3(nx, 0.08, nz).normalize(),
    hw
  };
}

export const colliders = [];    // Outdoor tree/boulder/den colliders
export const mazePillars = [];  // Internal cave maze pillar colliders

export function resolveMazeCollisions(pos, radius = 0.52) {
  for (let i = 0; i < mazePillars.length; i++) {
    const p = mazePillars[i];
    if (Math.abs(pos.z - p.z) > p.r + radius + 0.5) continue;
    const dx = pos.x - p.x;
    const dz = pos.z - p.z;
    const dist = Math.hypot(dx, dz);
    const minR = p.r + radius;
    if (dist < minR && dist > 0.0001) {
      pos.x = p.x + (dx / dist) * minR;
      pos.z = p.z + (dz / dist) * minR;
    }
  }
}
