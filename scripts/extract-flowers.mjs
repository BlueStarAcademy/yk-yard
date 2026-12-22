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

const { data, info } = await sharp("art/regions/grass-src-cone.png").ensureAlpha().raw().toBuffer({ resolveWithObject: true });

function flood(sx, sy, accept) {
  const out = Buffer.alloc(data.length);
  const seen = new Uint8Array(info.width * info.height);
  const stack = [[sx, sy]];
  let kept = 0;
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= info.width || y >= info.height) continue;
    const idx = y * info.width + x;
    if (seen[idx]) continue;
    seen[idx] = 1;
    const i = idx * 4;
    if (!accept(data[i], data[i + 1], data[i + 2])) continue;
    out[i] = data[i];
    out[i + 1] = data[i + 1];
    out[i + 2] = data[i + 2];
    out[i + 3] = 255;
    kept++;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return { out, kept };
}

const white = flood(74, 53, (r, g, b) => r > 200 && g > 200 && b > 180 && !(g > r + 8));
const yellow = flood(40, 40, (r, g, b) => r > 210 && g > 160 && b < 130);
console.log("kept", white.kept, yellow.kept);

// find a small yellow flower seed
const yellows = [];
for (let y = 20; y < 70; y++) {
  for (let x = 10; x < 90; x++) {
    const i = (y * info.width + x) * 4;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if (r > 230 && g > 180 && b < 110) yellows.push([x, y]);
  }
}
console.log("yellow seeds", yellows.slice(0, 10), "count", yellows.length);

await sharp(white.out, { raw: { width: info.width, height: info.height, channels: 4 } }).trim().png().toFile("art/props/flower-w.png");
await preview("flower-w", "art/props/flower-w.png");

const tree = await sharp("art/props/trees-l.png").extract({ left: 0, top: 0, width: 40, height: 200 }).png().toBuffer();
await sharp(tree).toFile("art/props/trees-l.png");
await preview("trees-l", "art/props/trees-l.png");
