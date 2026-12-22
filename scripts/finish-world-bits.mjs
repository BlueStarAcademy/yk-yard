import sharp from "sharp";

async function preview(name, file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const mag = Buffer.alloc(info.width * info.height * 3);
  for (let i = 0, p = 0; i < data.length; i += 4, p += 3) {
    const a = data[i + 3] / 255;
    mag[p] = Math.round(data[i] * a + 255 * (1 - a));
    mag[p + 1] = Math.round(data[i + 1] * a);
    mag[p + 2] = Math.round(data[i + 2] * a + 255 * (1 - a));
  }
  await sharp(mag, { raw: { width: info.width, height: info.height, channels: 3 } }).png().toFile(`art/props/${name}-preview.png`);
}

const treeBuf = await sharp("art/props/trees-l.png").extract({ left: 0, top: 0, width: 44, height: 200 }).png().toBuffer();
await sharp(treeBuf).toFile("art/props/trees-l.png");
await preview("trees-l", "art/props/trees-l.png");
await preview("cloud-l", "art/props/cloud-l.png");

const src = "art/regions/grass-src-cone.png";
const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
function extractSeed(name, sx, sy, accept) {
  const out = Buffer.from(data);
  const seen = new Uint8Array(info.width * info.height);
  const keep = new Uint8Array(info.width * info.height);
  const stack = [[sx, sy]];
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= info.width || y >= info.height) continue;
    const idx = y * info.width + x;
    if (seen[idx]) continue;
    seen[idx] = 1;
    const i = idx * 4;
    if (!accept(out[i], out[i + 1], out[i + 2])) continue;
    keep[idx] = 1;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1], [x + 1, y + 1], [x - 1, y - 1]);
  }
  let kept = 0;
  for (let idx = 0; idx < keep.length; idx++) {
    if (keep[idx]) kept++;
    else out[idx * 4 + 3] = 0;
  }
  return { out, kept };
}
const white = (r, g, b) => r > 210 && g > 210 && b > 190;
const yellow = (r, g, b) => r > 200 && g > 160 && b < 140 && r > b + 60;
const flowerW = extractSeed("flower-w", 48, 22, white);
const flowerY = extractSeed("flower-y", 28, 48, yellow);
console.log("flower counts", flowerW.kept, flowerY.kept);
await sharp(flowerW.out, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toFile("art/props/flower-w.png");
await sharp(flowerY.out, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toFile("art/props/flower-y.png");
await preview("flower-w", "art/props/flower-w.png");
await preview("flower-y", "art/props/flower-y.png");
