import sharp from "sharp";

async function mag(src, dest) {
  const img = sharp(src);
  const meta = await img.metadata();
  await sharp({
    create: { width: meta.width, height: meta.height, channels: 4, background: { r: 255, g: 0, b: 255, alpha: 1 } },
  }).composite([{ input: src }]).png().toFile(dest);
}

for (const name of ["cone", "barrier", "pile", "cloud-l"]) {
  await mag(`art/props/${name}.png`, `art/props/${name}-preview.png`);
}
const dirt = await sharp("art/regions/pad-dirt.png").metadata();
console.log("pad-dirt", dirt.width, dirt.height);
await sharp("art/regions/pad-dirt.png").png().toFile("art/regions/pad-dirt-check.png");

const { data, info } = await sharp("public/images/play/keyart.png").raw().toBuffer({ resolveWithObject: true });
const w = info.width;
let best = null;
for (let y = 700; y < 1100; y += 6) {
  for (let x = 200; x < 700; x += 6) {
    let ok = 0, n = 0, sr = 0, sg = 0, sb = 0;
    for (let yy = y; yy < y + 36; yy += 2) {
      for (let xx = x; xx < x + 36; xx += 2) {
        const i = (yy * w + xx) * 3;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        n++;
        sr += r; sg += g; sb += b;
        if (r > 190 && g > 150 && g < 220 && b > 90 && b < 180 && r > g && g > b) ok++;
      }
    }
    const s = ok / n;
    if (!best || s > best.s) best = { x, y, s, r: Math.round(sr / n), g: Math.round(sg / n), b: Math.round(sb / n) };
  }
}
console.log("best dirt", best);
if (best) {
  await sharp("public/images/play/keyart.png").extract({ left: best.x, top: best.y, width: 48, height: 48 }).png().toFile("art/regions/dirt-found.png");
}
