import sharp from "sharp";

const EXPO = "public/images/play/expo/play-bg.jpg";
const OUT = "public/images/yard/horizon-skyline.png";
const WIDTH = 1086;
const HEIGHT = 624;

const { data, info } = await sharp(EXPO)
  .extract({ left: 0, top: 0, width: WIDTH, height: HEIGHT })
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const w = info.width;
const h = info.height;

function fadeAlpha(t) {
  const u = Math.max(0, Math.min(1, t));
  return Math.round(255 * u * u);
}

for (let y = 0; y < h; y += 1) {
  for (let x = 0; x < w; x += 1) {
    const i = (y * w + x) * 4;
    let a = 255;
    const side = 48;
    const top = 28;
    const bottom = 40;
    if (x < side) a = Math.min(a, fadeAlpha(x / (side - 1)));
    if (x > w - side) a = Math.min(a, fadeAlpha((w - 1 - x) / (side - 1)));
    if (y < top) a = Math.min(a, fadeAlpha(y / (top - 1)));
    if (y > h - bottom) a = Math.min(a, fadeAlpha((h - 1 - y) / (bottom - 1)));
    data[i + 3] = a;
  }
}

await sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toFile(OUT);
await sharp(OUT).png().toFile("public/images/yard/horizon-trees.png");
await sharp(OUT).png().toFile("art/yard-coc-upgrade/debug/qa-horizon-skyline.png");
console.log("wrote", OUT, `${w}x${h}`);
