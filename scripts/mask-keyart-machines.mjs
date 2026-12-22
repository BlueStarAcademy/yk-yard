import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const src = "public/images/play/keyart.png";
const outDir = "art/extracted";

const machines = {
  yanmar: {
    crop: { left: 8, top: 468, width: 286, height: 240 },
    poly: [
      [10, 176], [16, 138], [22, 108], [30, 96], [56, 94], [80, 114], [104, 78], [142, 38],
      [170, 10], [198, 8], [216, 30], [202, 72], [192, 98], [222, 104], [248, 122], [248, 150],
      [228, 168], [206, 168], [196, 152], [200, 188], [176, 226], [146, 236], [42, 236],
      [16, 214], [8, 192],
    ],
  },
  johndeere: {
    crop: { left: 248, top: 488, width: 252, height: 220 },
    poly: [
      [36, 112], [42, 82], [68, 60], [86, 34], [100, 16], [148, 8], [176, 20], [190, 50],
      [208, 72], [220, 102], [216, 152], [194, 182], [158, 206], [108, 210], [58, 196],
      [36, 170], [30, 140],
    ],
  },
  manitou: {
    crop: { left: 478, top: 468, width: 246, height: 240 },
    poly: [
      [16, 162], [20, 122], [36, 94], [58, 76], [84, 44], [122, 14], [164, 8], [190, 28],
      [186, 68], [206, 90], [222, 108], [216, 134], [176, 138], [158, 154], [168, 196],
      [146, 224], [96, 232], [46, 222], [20, 194],
    ],
  },
  wirtgen: {
    crop: { left: 688, top: 500, width: 250, height: 228 },
    poly: [
      [18, 48], [36, 22], [78, 10], [96, 34], [84, 74], [104, 52], [130, 40], [164, 38],
      [196, 50], [220, 70], [236, 98], [238, 136], [226, 176], [202, 202], [158, 216],
      [100, 218], [52, 206], [26, 188], [14, 158], [12, 116], [20, 82],
    ],
  },
  voegle: {
    crop: { left: 4, top: 718, width: 286, height: 214 },
    poly: [
      [22, 154], [34, 124], [56, 104], [78, 98], [94, 70], [108, 48], [156, 42], [180, 54],
      [190, 84], [206, 100], [224, 118], [230, 148], [212, 180], [176, 198], [116, 206],
      [58, 198], [26, 180], [16, 164],
    ],
  },
  gehl: {
    crop: { left: 268, top: 708, width: 236, height: 230 },
    poly: [
      [18, 158], [24, 114], [42, 84], [60, 62], [76, 40], [104, 28], [146, 24], [166, 44],
      [176, 76], [178, 112], [184, 140], [172, 176], [144, 204], [94, 216], [46, 208],
      [20, 186], [12, 168],
    ],
  },
  hamm: {
    crop: { left: 492, top: 718, width: 236, height: 214 },
    poly: [
      [12, 176], [16, 134], [26, 102], [14, 70], [28, 48], [52, 32], [76, 24], [136, 22],
      [158, 38], [168, 74], [170, 116], [182, 146], [170, 180], [144, 198], [94, 206],
      [46, 198], [18, 182],
    ],
  },
  kleemann: {
    crop: { left: 688, top: 718, width: 250, height: 214 },
    poly: [
      [10, 80], [20, 48], [48, 30], [94, 26], [124, 46], [154, 76], [194, 60], [228, 54],
      [240, 76], [224, 104], [184, 124], [166, 146], [172, 174], [146, 198], [86, 206],
      [38, 198], [16, 172], [8, 132], [12, 102],
    ],
  },
};

function inside(poly, x, y) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 0.0001) + xi;
    if (intersect) hit = !hit;
  }
  return hit;
}

function isBackdrop(r, g, b) {
  const sky = b > 160 && g > 145 && b > r + 22 && b >= g - 6;
  const grass = g > 135 && g > r + 28 && g > b + 12;
  const dirt = r > 158 && r < 228 && g > 122 && g < 198 && b > 74 && b < 158 && r > b + 28 && Math.abs(r - g) < 48;
  const rock = Math.abs(r - g) < 16 && Math.abs(g - b) < 16 && r > 100 && r < 165;
  return sky || grass || dirt || rock;
}

function floodBackdrop(data, width, height) {
  const seen = new Uint8Array(width * height);
  const queue = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = y * width + x;
    if (seen[i]) return;
    seen[i] = 1;
    queue.push(i);
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] === 0) push(x, y);
    }
  }
  while (queue.length) {
    const i = queue.pop();
    const x = i % width;
    const y = (i / width) | 0;
    for (const [nx, ny] of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ]) {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const ni = ny * width + nx;
      if (seen[ni]) continue;
      const p = ni * 4;
      if (data[p + 3] === 0) {
        seen[ni] = 1;
        queue.push(ni);
        continue;
      }
      if (!isBackdrop(data[p], data[p + 1], data[p + 2])) continue;
      data[p + 3] = 0;
      seen[ni] = 1;
      queue.push(ni);
    }
  }
}

async function maskOne(name, spec) {
  const { data, info } = await sharp(src).extract(spec.crop).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const keep = inside(spec.poly, x + 0.5, y + 0.5);
      if (!keep) data[i + 3] = 0;
    }
  }
  floodBackdrop(data, width, height);
  const cut = await sharp(data, { raw: { width, height, channels: 4 } }).trim({ threshold: 8 }).png().toBuffer();
  await sharp(cut).toFile(path.join(outDir, `${name}-mask.png`));
  const meta = await sharp(cut).metadata();
  await sharp({
    create: {
      width: meta.width,
      height: meta.height,
      channels: 4,
      background: { r: 255, g: 0, b: 255, alpha: 1 },
    },
  })
    .composite([{ input: cut }])
    .png()
    .toFile(path.join(outDir, `${name}-mask-preview.png`));
}

await mkdir(outDir, { recursive: true });
for (const [name, spec] of Object.entries(machines)) {
  await maskOne(name, spec);
  console.log("mask", name);
}
