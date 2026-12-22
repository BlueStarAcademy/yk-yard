import sharp from "sharp";
const { data, info } = await sharp("public/images/play/keyart.png").removeAlpha().raw().toBuffer({ resolveWithObject: true });
const w = info.width;
function isSky(r, g, b) {
  return b > 175 && g > 115 && b > r + 24;
}
function isCloud(r, g, b) {
  return r > 225 && g > 225 && b > 220;
}
for (const y of [80, 120, 180, 240, 300, 360, 420, 480, 510]) {
  let min = w, max = 0, count = 0;
  for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 3;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if (isSky(r, g, b) || isCloud(r, g, b)) continue;
    count++;
    if (x < min) min = x;
    if (x > max) max = x;
  }
  console.log(y, "content", count, "x", min, max);
}
