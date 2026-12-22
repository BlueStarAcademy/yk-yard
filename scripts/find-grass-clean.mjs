import sharp from "sharp";

const { data, info } = await sharp("public/images/play/keyart.png").raw().toBuffer({ resolveWithObject: true });
const w = info.width;
const h = info.height;
const grass = (r, g, b) => g > 110 && g > r + 12 && g > b + 8 && r < 190 && b < 150;
const hits = [];
for (let y = 640; y < h - 48; y += 4) {
  for (let x = 0; x < w - 48; x += 4) {
    let ok = 0, n = 0;
    for (let yy = y; yy < y + 48; yy += 2) {
      for (let xx = x; xx < x + 48; xx += 2) {
        const i = (yy * w + xx) * 3;
        n++;
        if (grass(data[i], data[i + 1], data[i + 2])) ok++;
      }
    }
    const s = ok / n;
    if (s > 0.92) hits.push({ x, y, s: Number(s.toFixed(3)) });
  }
}
hits.sort((a, b) => b.s - a.s || a.y - b.y);
console.log("count", hits.length);
console.log(hits.slice(0, 15));
if (hits[0]) {
  await sharp("public/images/play/keyart.png").extract({ left: hits[0].x, top: hits[0].y, width: 48, height: 48 }).png().toFile("art/regions/grass-found.png");
}
