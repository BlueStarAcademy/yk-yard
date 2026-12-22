import sharp from "sharp";
const { data, info } = await sharp("art/regions/grass-src-cone.png").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const out = Buffer.alloc(data.length);
const seen = new Uint8Array(info.width * info.height);
const stack = [[27, 33]];
let kept = 0;
const accept = (r, g, b) => r > 190 && g > 140 && b < 140 && r > b + 40;
while (stack.length) {
  const [x, y] = stack.pop();
  if (x < 0 || y < 0 || x >= info.width || y >= info.height) continue;
  const idx = y * info.width + x;
  if (seen[idx]) continue;
  seen[idx] = 1;
  const i = idx * 4;
  if (!accept(data[i], data[i + 1], data[i + 2])) continue;
  out[i] = data[i]; out[i + 1] = data[i + 1]; out[i + 2] = data[i + 2]; out[i + 3] = 255;
  kept++;
  stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}
console.log("kept", kept);
await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).trim().png().toFile("art/props/flower-y.png");
const prev = await sharp("art/props/flower-y.png").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const mag = Buffer.alloc(prev.info.width * prev.info.height * 3);
for (let i = 0, p = 0; i < prev.data.length; i += 4, p += 3) {
  const a = prev.data[i + 3] / 255;
  mag[p] = Math.round(prev.data[i] * a + 255 * (1 - a));
  mag[p + 1] = Math.round(prev.data[i + 1] * a);
  mag[p + 2] = Math.round(prev.data[i + 2] * a + 255 * (1 - a));
}
await sharp(mag, { raw: { width: prev.info.width, height: prev.info.height, channels: 3 } }).png().toFile("art/props/flower-y-preview.png");
