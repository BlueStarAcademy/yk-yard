import sharp from "sharp";

const SRC = "public/images/play/expo/play-bg.jpg";
const extract = { left: 0, top: 40, width: 1086, height: 608 };
const { data, info } = await sharp(SRC).extract(extract).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height } = info;

function isBoom(r, g, b) {
  const red = r > 140 && r > g + 35 && r > b + 35;
  const dark = r < 55 && g < 55 && b < 55;
  const metal = r > 70 && r < 130 && g > 70 && g < 130 && b > 70 && b < 140 && Math.abs(r - g) < 18;
  return red || dark || metal;
}

for (let y = height - 36; y < height; y += 1) {
  for (let x = 180; x < 520; x += 1) {
    const i = (y * width + x) * 4;
    if (!isBoom(data[i], data[i + 1], data[i + 2])) continue;
    const srcY = Math.max(0, y - 42);
    const si = (srcY * width + x) * 4;
    data[i] = data[si];
    data[i + 1] = data[si + 1];
    data[i + 2] = data[si + 2];
  }
}

await sharp(data, { raw: { width, height, channels: 4 } }).png().toFile("public/images/yard/horizon-trees.png");
await sharp(data, { raw: { width, height, channels: 4 } })
  .extract({ left: 620, top: 0, width: 466, height })
  .png()
  .toFile("public/images/yard/horizon-site.png");
await sharp("public/images/yard/horizon-trees.png").extract({ left: 0, top: height - 90, width, height: 90 }).png().toFile("art/yard-coc-upgrade/debug/qa-hz-fixed-bottom.png");
console.log("horizon", width, height);
