import sharp from "sharp";

const { data, info } = await sharp("public/images/play/keyart.png").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const w = info.width;
const h = info.height;

function px(x, y) {
  const i = (y * w + x) * 4;
  return [data[i], data[i + 1], data[i + 2]];
}

function score(x0, y0, size, pred) {
  let ok = 0;
  let n = 0;
  for (let y = y0; y < y0 + size; y += 2) {
    for (let x = x0; x < x0 + size; x += 2) {
      const [r, g, b] = px(x, y);
      n++;
      if (pred(r, g, b)) ok++;
    }
  }
  return ok / n;
}

const sky = (r, g, b) => b > 170 && b > r + 20 && g > 120 && r < 160;
const grass = (r, g, b) => g > 120 && g > r + 20 && g > b + 15 && b < 140 && r < 160;
const dirt = (r, g, b) => r > 190 && g > 150 && g < 230 && b > 90 && b < 180 && r > b + 30;

const kinds = { sky, grass, dirt };
for (const [name, pred] of Object.entries(kinds)) {
  const hits = [];
  for (let y = 0; y < h - 48; y += 16) {
    for (let x = 0; x < w - 48; x += 16) {
      const s = score(x, y, 48, pred);
      if (s > 0.92) hits.push({ x, y, s: Number(s.toFixed(3)) });
    }
  }
  console.log(name, hits.slice(0, 18), "count", hits.length);
}
