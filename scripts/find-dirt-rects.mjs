import sharp from "sharp";

const src = "public/images/play/keyart.png";
const { data, info } = await sharp(src).raw().toBuffer({ resolveWithObject: true });
const { width, height, channels } = info;

function px(x, y) {
  const i = (y * width + x) * channels;
  return [data[i], data[i + 1], data[i + 2]];
}

function isDirt(r, g, b) {
  return r > 185 && g > 150 && g < 215 && b > 95 && b < 170 && r >= g && g > b && r - b > 35 && r - g < 50;
}

const mask = new Uint8Array(width * height);
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const [r, g, b] = px(x, y);
    mask[y * width + x] = isDirt(r, g, b) ? 1 : 0;
  }
}

const found = [];
for (let h = 36; h >= 18; h -= 6) {
  for (let w = 70; w >= 28; w -= 8) {
    for (let y = 640; y < 960; y += 4) {
      for (let x = 40; x < width - w - 40; x += 4) {
        let ok = 0;
        let total = 0;
        for (let yy = 0; yy < h; yy += 2) {
          for (let xx = 0; xx < w; xx += 2) {
            total++;
            ok += mask[(y + yy) * width + (x + xx)];
          }
        }
        if (ok / total > 0.92) found.push({ x, y, w, h, score: (ok / total) * w * h });
      }
    }
  }
}
found.sort((a, b) => b.score - a.score);
const picked = [];
for (const rect of found) {
  if (picked.some((p) => Math.abs(p.x - rect.x) < 24 && Math.abs(p.y - rect.y) < 16)) continue;
  picked.push(rect);
  if (picked.length >= 12) break;
}
console.log(picked);

for (const [i, rect] of picked.entries()) {
  await sharp(src).extract({ left: rect.x, top: rect.y, width: rect.w, height: rect.h }).png().toFile(`art/world/crops/dirt-${i}.png`);
}

await sharp(src).extract({ left: 180, top: 880, width: 560, height: 100 }).png().toFile("art/world/crops/pad-rim.png");
await sharp(src).extract({ left: 0, top: 470, width: 941, height: 90 }).png().toFile("art/world/crops/horizon-full.png");
await sharp(src).extract({ left: 300, top: 680, width: 200, height: 70 }).png().toFile("art/world/crops/mid-gap.png");
