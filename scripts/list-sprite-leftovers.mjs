import sharp from "sharp";

function kind(r, g, b) {
  if (r > 228 && g > 232 && b > 228 && Math.max(r, g, b) - Math.min(r, g, b) < 30) return "cloud";
  if (b > 190 && b > r + 16 && g > 150 && r < 210) return "sky";
  if (r > 170 && g > 200 && b > 215 && b >= g - 10 && g > r) return "pale";
  if (g > r + 16 && g > b + 12 && g > 105 && r > 80 && b < 150) return "foliage";
  if (r > 190 && g > 145 && g < 230 && b > 110 && b < 195 && r > b + 28 && r >= g - 12) return "dirt";
  if (r > 70 && r < 175 && g > 40 && g < 140 && b < 110 && r > g + 8 && r - b > 24) return "soil";
  if (Math.max(r, g, b) - Math.min(r, g, b) < 26 && r > 95 && r < 175) return "rock";
  return "";
}

for (const name of ["yanmar", "johndeere", "manitou", "wirtgen", "voegle", "gehl", "hamm", "kleemann"]) {
  const { data, info } = await sharp(`art/extracted/${name}-clean.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const hits = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3] < 20) continue;
      let fringe = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || data[(ny * w + nx) * 4 + 3] < 20) {
          fringe = true;
          break;
        }
      }
      if (!fringe) continue;
      const k = kind(data[i], data[i + 1], data[i + 2]);
      if (k) hits.push({ x, y, k, rgb: [data[i], data[i + 1], data[i + 2]] });
    }
  }
  const counts = {};
  for (const hit of hits) counts[hit.k] = (counts[hit.k] || 0) + 1;
  console.log(name, `${w}x${h}`, counts, "sample", hits.filter((_, i) => i % Math.max(1, Math.floor(hits.length / 12)) === 0).slice(0, 12));
}
