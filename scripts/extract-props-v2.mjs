import sharp from "sharp";

const key = "public/images/play/keyart.png";

async function flattenPreview(name, file) {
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
  console.log(name, info.width, info.height, "kept", kept);
}

async function cut(name, box, seed, accept, dilate = 1) {
  const { data, info } = await sharp(key).extract(box).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const seen = new Uint8Array(w * h);
  const keep = new Uint8Array(w * h);
  const stack = [seed];
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const idx = y * w + x;
    if (seen[idx]) continue;
    seen[idx] = 1;
    const i = idx * 4;
    if (!accept(data[i], data[i + 1], data[i + 2])) continue;
    keep[idx] = 1;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  if (dilate) {
    const extra = new Uint8Array(keep);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        if (!keep[y * w + x]) continue;
        for (let oy = -dilate; oy <= dilate; oy++) {
          for (let ox = -dilate; ox <= dilate; ox++) extra[(y + oy) * w + (x + ox)] = 1;
        }
      }
    }
    keep.set(extra);
  }
  let kept = 0;
  for (let idx = 0; idx < w * h; idx++) {
    if (keep[idx]) kept++;
    else data[idx * 4 + 3] = 0;
  }
  if (kept < 30) console.log("WARN empty", name, kept);
  const file = `art/props/${name}.png`;
  await sharp(data, { raw: { width: w, height: h, channels: 4 } }).trim({ threshold: 1 }).png().toFile(file);
  await flattenPreview(name, file);
}

const cone = (r, g, b) => (r > 180 && g > 60 && g < 190 && b < 120 && r > g) || (r > 210 && g > 210 && b > 190) || (r > 80 && r < 170 && g > 30 && g < 110 && b < 80 && r > g);
const barrier = (r, g, b) => (r > 180 && g > 70 && g < 190 && b < 120 && r > b + 40) || (r > 205 && g > 205 && b > 190) || (r > 60 && r < 160 && g > 30 && g < 120 && b < 80 && r >= g - 8);
const rock = (r, g, b) => (Math.abs(r - g) < 26 && Math.abs(g - b) < 30 && r > 80 && r < 200) || (r < 75 && g < 75 && b < 75 && r > 30);
const bush = (r, g, b) => g > 80 && g > r + 12 && g > b + 4 && r < 160;
const star = (r, g, b) => r > 210 && g > 160 && b < 150 && r > b + 50;

// crops chosen so the located centers land inside
await cut("cone", { left: 8, top: 1036, width: 90, height: 120 }, [60, 19], cone, 1);
await cut("barrier", { left: 790, top: 1010, width: 150, height: 130 }, [108, 32], barrier, 1);
await cut("rocks", { left: 840, top: 850, width: 100, height: 90 }, [27, 62], rock, 1);
await cut("bush", { left: 0, top: 1010, width: 80, height: 100 }, [25, 51], bush, 1);
await cut("star", { left: 30, top: 1120, width: 80, height: 70 }, [40, 33], star, 1);
await cut("bush-bl", { left: 0, top: 1588, width: 150, height: 84 }, [28, 50], (r, g, b) => bush(r, g, b) || (r > 220 && g > 220 && b > 200), 1);

// soften cloud edges and drop leftover sky rectangles by trimming
async function softenCloud(name) {
  const file = `art/props/${name}.png`;
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const sky = b > 190 && r < 80 && b > r + 80;
    if (sky) data[i + 3] = 0;
  }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).trim({ threshold: 8 }).png().toFile(file);
  await flattenPreview(name, file);
}
await softenCloud("cloud-l");
await softenCloud("cloud-r");
await flattenPreview("trees-l", "art/props/trees-l.png");
await flattenPreview("trees-r", "art/props/trees-r.png");
