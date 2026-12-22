import sharp from "sharp";

function dist(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

async function preview(name) {
  const file = `art/props/${name}.png`;
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const mag = Buffer.alloc(info.width * info.height * 3);
  let kept = 0;
  for (let i = 0, p = 0; i < data.length; i += 4, p += 3) {
    const a = data[i + 3] / 255;
    if (a > 0.2) kept++;
    mag[p] = Math.round(data[i] * a + 255 * (1 - a));
    mag[p + 1] = Math.round(data[i + 1] * a);
    mag[p + 2] = Math.round(data[i + 2] * a + 255 * (1 - a));
  }
  await sharp(mag, { raw: { width: info.width, height: info.height, channels: 3 } }).png().toFile(`art/props/${name}-preview.png`);
  console.log(name, `${info.width}x${info.height}`, "kept", kept);
}

function isGrass(r, g, b) {
  return g > 95 && g > r + 14 && g > b + 6;
}
function isSky(r, g, b) {
  return b > 170 && b > r + 35 && g > 120 && r < 160;
}
function isDirt(r, g, b) {
  return r > 170 && g > 120 && g < 190 && b < 120 && r > b + 50 && g > b + 20;
}

async function grow(name, box, seed, palette) {
  const { data, info } = await sharp("public/images/play/keyart.png").extract(box).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const keep = new Uint8Array(w * h);
  const seen = new Uint8Array(w * h);
  const stack = [seed];
  const seedColor = (() => {
    const i = (seed[1] * w + seed[0]) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  })();
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const idx = y * w + x;
    if (seen[idx]) continue;
    seen[idx] = 1;
    const i = idx * 4;
    const rgb = [data[i], data[i + 1], data[i + 2]];
    if (isGrass(...rgb) || isSky(...rgb)) continue;
    const nearSeed = dist(rgb, seedColor) < 78;
    const nearPalette = palette.some((color) => dist(rgb, color) < 72);
    if (!nearSeed && !nearPalette) continue;
    keep[idx] = 1;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  // second pass: grow by local similarity so shaded edges stay attached
  let changed = true;
  while (changed) {
    changed = false;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (keep[idx]) continue;
        const i = idx * 4;
        const rgb = [data[i], data[i + 1], data[i + 2]];
        if (isGrass(...rgb) || isSky(...rgb) || isDirt(...rgb)) continue;
        for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
          if (!keep[ny * w + nx]) continue;
          const j = (ny * w + nx) * 4;
          if (dist(rgb, [data[j], data[j + 1], data[j + 2]]) < 42) {
            keep[idx] = 1;
            changed = true;
            break;
          }
        }
      }
    }
  }
  for (let idx = 0; idx < w * h; idx++) if (!keep[idx]) data[idx * 4 + 3] = 0;
  await sharp(data, { raw: { width: w, height: h, channels: 4 } }).trim({ threshold: 1 }).png().toFile(`art/props/${name}.png`);
  await preview(name);
}

await grow("cone", { left: 8, top: 1036, width: 100, height: 130 }, [71, 8], [[230, 110, 40], [245, 245, 240], [160, 70, 30]]);
await grow("barrier", { left: 790, top: 1000, width: 150, height: 140 }, [131, 24], [[230, 110, 40], [245, 245, 240], [120, 75, 40]]);
await grow("rocks", { left: 840, top: 850, width: 100, height: 100 }, [27, 62], [[160, 155, 145], [110, 105, 98], [190, 185, 175]]);
