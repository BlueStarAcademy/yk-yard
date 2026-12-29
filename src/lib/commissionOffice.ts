export const COMMISSION_YAW = -Math.PI / 7;
export const COMMISSION_OFFICE = { x: 6.15, z: 10.25 };
export const COMMISSION_WIDTH = 4.05;
export const COMMISSION_DEPTH = 3.1;
export const COMMISSION_PARK = { x: 0.98, z: 0.30 };
export const COMMISSION_PARK_HEIGHT = 0.06;

export function commissionToWorld(x: number, z: number) {
  const c = Math.cos(COMMISSION_YAW);
  const s = Math.sin(COMMISSION_YAW);
  return {
    x: COMMISSION_OFFICE.x + c * x + s * z,
    z: COMMISSION_OFFICE.z - s * x + c * z,
  };
}

export function commissionToLocal(x: number, z: number) {
  const c = Math.cos(COMMISSION_YAW);
  const s = Math.sin(COMMISSION_YAW);
  const dx = x - COMMISSION_OFFICE.x;
  const dz = z - COMMISSION_OFFICE.z;
  return { x: c * dx - s * dz, z: s * dx + c * dz };
}

export const COMMISSION_BLOCKS = [
  { ...commissionToWorld(-1.0, -0.35), r: 1.25 },
  { ...commissionToWorld(-1.0, 0.85), r: 0.85 },
  { ...commissionToWorld(0.98, -0.75), r: 0.95 },
  { ...commissionToWorld(0.98, 0.65), r: 0.95 },
];