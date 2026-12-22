import sharp from "sharp";

const { data, info } = await sharp("public/images/play/keyart.png").raw().toBuffer({ resolveWithObject: true });
const w = info.width;
const h = info.height;
const grass = (r, g, b) => g > 130 && g > r + 18 && g > b + 12 && r < 170 && b < 140;
const hits = [];
for (let y = 860; y < h - 64; y += 8) {
  for (let x = 0; x < w - 64; x += 8) {
    let ok = 0;
    let n = 0;
    for (let yy = y; yy < y + 64; yy += 2) {
      for (let xx = x; xx < x + 64; xx += 2) {
        const i = (yy * w + xx) * 3;
        n++;
        if (grass(data[i], data[i + 1], data[i + 2])) ok++;
      }
    }
    const s = ok / n;
    if (s > 0.88) hits.push({ x, y, s: Number(s.toFixed(3)) });
  }
}
hits.sort((a, b) => b.s - a.s);
console.log(hits.slice(0, 20), "count", hits.length);
