import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  RGBAFormat,
  UnsignedByteType,
} from "three";

let detailTexture: DataTexture | null = null;

/** 모든 계절 맵이 공유하는 이음매 없는 근접 지면 디테일. */
export function yardGroundDetail() {
  if (detailTexture) return detailTexture;

  const size = 512;
  let seed = 19371;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const noise = (cells: number) => {
    const grid = new Float32Array(cells * cells);
    for (let i = 0; i < grid.length; i++) grid[i] = random();
    const out = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * cells;
      const y0 = Math.floor(fy);
      const ty = fy - y0;
      const sy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * cells;
        const x0 = Math.floor(fx);
        const tx = fx - x0;
        const sx = tx * tx * (3 - 2 * tx);
        const x1 = (x0 + 1) % cells;
        const y1 = (y0 + 1) % cells;
        const a = grid[y0 * cells + x0];
        const b = grid[y0 * cells + x1];
        const c = grid[y1 * cells + x0];
        const d = grid[y1 * cells + x1];
        out[y * size + x] = (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
      }
    }
    return out;
  };

  const broad = noise(16);
  const medium = noise(48);
  const fine = noise(128);
  const grain = noise(256);
  const pebbles = new Float32Array(size * size).fill(0.5);
  const blades = new Float32Array(size * size).fill(0.5);

  const put = (target: Float32Array, x: number, y: number, value: number) => {
    const ix = ((x % size) + size) % size;
    const iy = ((y % size) + size) % size;
    target[iy * size + ix] = value;
  };

  for (let i = 0; i < 650; i++) {
    const cx = random() * size;
    const cy = random() * size;
    const rx = 2 + random() * 5.5;
    const ry = rx * (0.55 + random() * 0.4);
    const strength = 0.45 + random() * 0.55;
    for (let y = -Math.ceil(ry + 2); y <= Math.ceil(ry + 3); y++) {
      for (let x = -Math.ceil(rx + 2); x <= Math.ceil(rx + 2); x++) {
        const px = Math.floor(cx) + x;
        const py = Math.floor(cy) + y;
        const dx = (px - cx) / rx;
        const dy = (py - cy) / ry;
        const r = dx * dx + dy * dy;
        const shadow = ((px - cx - 1) / (rx + 1)) ** 2 + ((py - cy - 1.5) / (ry + 1)) ** 2;
        if (r < 1) {
          const edge = Math.min(1, (1 - r) * 4);
          const light = 0.5 + (-dx * 0.12 - dy * 0.18 + 0.12) * strength;
          put(pebbles, px, py, 0.5 + (light - 0.5) * edge);
        } else if (shadow < 1) {
          put(pebbles, px, py, 0.5 - 0.22 * strength * (1 - shadow));
        }
      }
    }
  }

  for (let i = 0; i < 1800; i++) {
    const cx = random() * size;
    const cy = random() * size;
    const angle = -Math.PI / 2 + (random() - 0.5) * 2.2;
    const length = 4 + random() * 10;
    const value = random() > 0.4 ? 0.68 + random() * 0.25 : 0.12 + random() * 0.2;
    const steps = Math.ceil(length);
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      const x = Math.round(cx + Math.cos(angle) * length * t);
      const y = Math.round(cy + Math.sin(angle) * length * t);
      const v = 0.5 + (value - 0.5) * (1 - t * 0.65);
      put(blades, x, y, v);
      if (t < 0.45) put(blades, x + 1, y, 0.5 + (v - 0.5) * 0.55);
    }
  }

  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const n = broad[i] * 0.25 + medium[i] * 0.30 + fine[i] * 0.28 + grain[i] * 0.17;
    data[i * 4] = Math.round(Math.min(1, Math.max(0, n)) * 255);
    data[i * 4 + 1] = Math.round(Math.min(1, Math.max(0, pebbles[i])) * 255);
    data[i * 4 + 2] = Math.round(Math.min(1, Math.max(0, blades[i])) * 255);
    data[i * 4 + 3] = 255;
  }

  const texture = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.colorSpace = NoColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  detailTexture = texture;
  return texture;
}
