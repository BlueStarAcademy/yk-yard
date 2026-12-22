import sharp from "sharp";

const { data, info } = await sharp("art/plan/jpg-3.jpg").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const width = info.width;
function rgb(x, y) {
  const i = (y * width + x) * 4;
  return [data[i], data[i + 1], data[i + 2]];
}

for (const x of [80, 180, 300, 400, 420]) {
  const hits = [];
  for (let y = 270; y < 750; y++) {
    const [r, g, b] = rgb(x, y);
    if (r > 210 && g > 215 && b > 220) hits.push(y);
  }
  const groups = [];
  for (const y of hits) {
    if (!groups.length || y - groups[groups.length - 1][1] > 3) groups.push([y, y]);
    else groups[groups.length - 1][1] = y;
  }
  console.log("x", x, groups);
}

// board outer cream extents
let top = 999, bottom = 0, left = 999, right = 0;
for (let y = 270; y < 750; y++) {
  for (let x = 0; x < width; x++) {
    const [r, g, b] = rgb(x, y);
    if (r > 225 && g > 210 && b > 175 && r > b + 8) {
      if (x < 480) {
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
        left = Math.min(left, x);
        right = Math.max(right, x);
      }
    }
  }
}
console.log({ top, bottom, left, right });
