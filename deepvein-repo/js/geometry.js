import { ZONES } from './data.js';

// =========================================================================
// 3. ANALYTIC CAVE & TRAIL GEOMETRY FUNCTIONS
// =========================================================================
export function pathCenterX(z) {
  if (z <= 8) return 0;
  const t = Math.min(1, (z - 8) / 28);
  return Math.sin(t * Math.PI * 1.15) * 1.45;
}

export function spineX(z) {
  if (z > 8) return pathCenterX(z);
  if (z > -6) return 0;
  return Math.sin((z + 6) * 0.028) * 5.5 + Math.sin((z + 6) * 0.011) * 2.4;
}

export function floorY(z) {
  if (z >= 8) return 0;
  return (z - 8) * 0.088;
}

export function halfWidth(z) {
  if (z > 8) return 19.5;
  const chamber = Math.abs(Math.sin((z - 8) * (Math.PI / 46)));
  return 6.4 + chamber * 5.8;
}

export function ceilHeight(z) {
  if (z > 8) return 22.0;
  const hw = halfWidth(z);
  return 7.2 + (hw - 6.4) * 0.68;
}

export function getZoneAtZ(z) {
  for (const zn of ZONES) if (z <= zn.zMax && z > zn.zMin) return zn;
  return z > 48 ? ZONES[0] : ZONES[ZONES.length - 1];
}

export const colliders = [];
