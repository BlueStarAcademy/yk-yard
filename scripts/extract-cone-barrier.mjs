import sharp from "sharp";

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
  console.log(name, info.width, info.height, "kept", kept);
}

async function cut(name, box, seed, accept) {
  const { data, info } = await sharp("public/images/play/keyart.png").extract(box).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height;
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
  const grown = new Uint8Array(keep);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (!keep[y * w + x]) continue;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) grown[(y + oy) * w + x + ox] = 1;
    }
  }
  for (let idx = 0; idx < w * h; idx++) if (!grown[idx]) data[idx * 4 + 3] = 0;
  await sharp(data, { raw: { width: w, height: h, channels: 4 } }).trim({ threshold: 1 }).png().toFile(`art/props/${name}.png`);
  await preview(name);
}

const cone = (r, g, b) => (r > 170 && g > 50 && g < 200 && b < 130 && r > g + 20) || (r > 205 && g > 200 && b > 180) || (r > 90 && r < 180 && g > 30 && g < 120 && b < 90 && r > g);
const barrier = (r, g, b) => (r > 170 && g > 60 && g < 200 && b < 130 && r > b + 30) || (r > 200 && g > 200 && b > 180) || (r > 55 && r < 170 && g > 28 && g < 125 && b < 90 && r >= g - 10);

await cut("cone", { left: 8, top: 1036, width: 90, height: 120 }, [71, 5], cone);
await cut("barrier", { left: 790, top: 1010, width: 150, height: 130 }, [131, 14], barrier);

// drop tiny cloud islands
for (const name of ["cloud-l", "cloud-r"]) {
  const file = `art/props/${name}.png`;
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height;
  const seen = new Uint8Array(w * h);
  const areas = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const start = y * w + x;
      if (seen[start] || data[start * 4 + 3] < 20) continue;
      const stack = [[x, y]];
      const cells = [];
      seen[start] = 1;
      while (stack.length) {
        const [cx, cy] = stack.pop();
        cells.push(cy * w + cx);
        for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) {
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const ni = ny * w + nx;
          if (seen[ni] || data[ni * 4 + 3] < 20) continue;
          seen[ni] = 1;
          stack.push([nx, ny]);
        }
      }
      areas.push(cells);
    }
  }
  areas.sort((a, b) => b.length - a.length);
  const keep = new Set(areas[0] || []);
  for (let idx = 0; idx < w * h; idx++) if (!keep.has(idx)) data[idx * 4 + 3] = 0;
  await sharp(data, { raw: { width: w, height: h, channels: 4 } }).trim({ threshold: 4 }).png().toFile(file);
  await preview(name);
  console.log(name, "components", areas.map((a) => a.length).slice(0, 5));
}
