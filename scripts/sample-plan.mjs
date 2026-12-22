import sharp from "sharp";

const { data, info } = await sharp("art/plan/jpg-3.jpg").removeAlpha().raw().toBuffer({ resolveWithObject: true });
const w = info.width;
const h = info.height;
function pix(x, y) {
  const i = (y * w + x) * 3;
  return [data[i], data[i + 1], data[i + 2]];
}
function pale(x, y) {
  const [r, g, b] = pix(x, y);
  return r > 190 && g > 190 && b > 180;
}

// vertical dash columns inside board
const colScore = [];
for (let x = 20; x < w - 20; x++) {
  let hits = 0;
  for (let y = Math.floor(h * 0.34); y < Math.floor(h * 0.74); y++) if (pale(x, y)) hits++;
  if (hits > 18) colScore.push({ x, xPct: +(x / w * 100).toFixed(1), hits });
}
const cols = [];
for (const item of colScore) {
  const last = cols[cols.length - 1];
  if (!last || item.x - last.x > 8) cols.push({ ...item });
  else if (item.hits > last.hits) cols[cols.length - 1] = item;
}
console.log("dash cols", cols);

const rowScore = [];
for (let y = Math.floor(h * 0.32); y < Math.floor(h * 0.76); y++) {
  let hits = 0;
  for (let x = Math.floor(w * 0.08); x < Math.floor(w * 0.78); x++) if (pale(x, y)) hits++;
  if (hits > 16) rowScore.push({ y, yPct: +(y / h * 100).toFixed(1), hits });
}
const rows = [];
for (const item of rowScore) {
  const last = rows[rows.length - 1];
  if (!last || item.y - last.y > 8) rows.push({ ...item });
  else if (item.hits > last.hits) rows[rows.length - 1] = item;
}
console.log("dash rows", rows);

// board outer pale border
let minX = w, maxX = 0, minY = h, maxY = 0;
for (let y = Math.floor(h * 0.3); y < Math.floor(h * 0.78); y++) {
  for (let x = 0; x < Math.floor(w * 0.9); x++) {
    if (!pale(x, y)) continue;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
}
console.log("pale bbox", { minX, maxX, minY, maxY, x: minX / w, x2: maxX / w, y: minY / h, y2: maxY / h });
