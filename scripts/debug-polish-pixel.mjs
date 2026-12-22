import sharp from "sharp";

function ground(r, g, b) {
  if (r > 150 && r > g + 45 && g < 140) return false;
  if (r > 185 && g > 115 && b < 95 && r > b + 70) return false;
  if (g > 150 && g > r + 25 && g > b + 20) return false;
  if (b > 140 && b > r + 15) return false;
  if (Math.max(r, g, b) < 48) return false;
  const gray = Math.abs(r - g) < 16 && Math.abs(g - b) < 16;
  if (gray) return false;
  const tan = r > 175 && g > 135 && b > 75 && b < 175 && r >= g - 6 && r > b + 28 && g > b + 8;
  const soil = r > 78 && r < 175 && g > 48 && g < 140 && b < 110 && r > g + 4 && g >= b - 6 && r - b > 22;
  return tan || soil;
}

const { data, info } = await sharp("art/extracted/johndeere-clean.png").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const w = info.width;
const h = info.height;
console.log("clean", w, h, "cutoff", h * 0.62);
let hits = 0;
for (let y = 170; y < h; y++) {
  for (let x = 40; x < 120; x++) {
    const i = (y * w + x) * 4;
    if (data[i + 3] < 20) continue;
    if (ground(data[i], data[i + 1], data[i + 2])) hits++;
  }
}
console.log("ground hits", hits);
const x = 70, y = 200;
const i = (y * w + x) * 4;
console.log("pixel", x, y, [...data.slice(i, i + 4)], "ground", ground(data[i], data[i + 1], data[i + 2]));

const fin = await sharp("art/extracted/johndeere-final.png").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
console.log("final", fin.info.width, fin.info.height);
