import sharp from "sharp";
const { data, info } = await sharp("public/images/play/keyart.png").removeAlpha().raw().toBuffer({ resolveWithObject: true });
const w = info.width;
const isDirt = (r, g, b) => r > 175 && g > 130 && b > 70 && b < 170 && r > b + 30 && Math.abs(r - g) < 60;
const isGrass = (r, g, b) => g > 120 && g > r + 18 && g > b + 10 && r < 190;

function score(x0, y0, pw, ph, kind) {
  let ok = 0, n = 0;
  for (let y = y0; y < y0 + ph; y += 2) {
    for (let x = x0; x < x0 + pw; x += 2) {
      const i = (y * w + x) * 3;
      const hit = kind(data[i], data[i + 1], data[i + 2]);
      if (hit) ok++;
      n++;
    }
  }
  return ok / n;
}

const dirtHits = [];
for (let y = 680; y < 980; y += 8) {
  for (let x = 80; x < 820; x += 8) {
    const s = score(x, y, 64, 36, isDirt);
    if (s > 0.92) dirtHits.push({ x, y, s: Number(s.toFixed(3)) });
  }
}
dirtHits.sort((a, b) => b.s - a.s);
console.log("dirt", dirtHits.slice(0, 12));

const grassHits = [];
for (let y = 980; y < 1160; y += 8) {
  for (const x of [0, 8, 16, 860, 876, 890]) {
    if (x + 48 > w) continue;
    const s = score(x, y, 48, 40, isGrass);
    if (s > 0.85) grassHits.push({ x, y, s: Number(s.toFixed(3)) });
  }
}
grassHits.sort((a, b) => b.s - a.s);
console.log("grass", grassHits.slice(0, 12));

// also bottom corners
for (const box of [
  [0, 1560, 120, 80],
  [820, 1560, 120, 80],
  [0, 1480, 100, 70],
]) {
  console.log("corner", box, score(box[0], box[1], box[2], box[3], isGrass).toFixed(3));
}
