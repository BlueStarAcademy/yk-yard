import sharp from "sharp";
const { data, info } = await sharp("art/regions/grass-src-cone.png").raw().toBuffer({ resolveWithObject: true });
const whites = [];
const yellows = [];
for (let y = 10; y < info.height; y++) {
  for (let x = 0; x < info.width - 30; x++) {
    const i = (y * info.width + x) * 3;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if (r > 230 && g > 230 && b > 210) whites.push({ x, y });
    if (r > 220 && g > 170 && b < 120) yellows.push({ x, y });
  }
}
function center(list) {
  if (!list.length) return null;
  const x = Math.round(list.reduce((s, p) => s + p.x, 0) / list.length);
  const y = Math.round(list.reduce((s, p) => s + p.y, 0) / list.length);
  return { n: list.length, x, y, sample: list[Math.floor(list.length / 2)] };
}
console.log("white", center(whites));
console.log("yellow", center(yellows));

const cloud = await sharp("art/props/cloud-l.png").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const specks = [];
for (let y = 60; y < cloud.info.height; y++) {
  for (let x = 30; x < 90; x++) {
    const a = cloud.data[(y * cloud.info.width + x) * 4 + 3];
    if (a > 20) specks.push({ x, y, a });
  }
}
console.log("cloud specks", specks.length, specks.slice(0, 12));
