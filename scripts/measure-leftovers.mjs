import sharp from "sharp";

function isGrass(r, g, b) {
  return g > 165 && r > 110 && r < 230 && b < 150 && g > r + 4 && g > b + 35;
}
function isDirt(r, g, b) {
  const tan = r > 168 && g > 130 && b > 80 && b < 185 && r > b + 22 && g + 8 >= b && Math.abs(r - g) < 70 && r < 245;
  const soil = r > 85 && r < 175 && g > 55 && g < 140 && b < 115 && r > g + 6 && r - b > 18 && g > b - 8;
  return tan || soil;
}

for (const name of ["yanmar", "johndeere", "manitou", "wirtgen", "voegle", "gehl", "hamm", "kleemann"]) {
  const { data, info } = await sharp(`art/extracted/${name}-clean.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const grass = [];
  const dirt = [];
  const leftBits = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3] < 20) continue;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      if (isGrass(r, g, b)) grass.push([x, y, r, g, b]);
      if (y > h * 0.72 && isDirt(r, g, b)) dirt.push([x, y, r, g, b]);
      if (name === "johndeere" && x < 36 && y < 70) leftBits.push([x, y, r, g, b]);
    }
  }
  const box = (pts) => {
    if (!pts.length) return null;
    return {
      n: pts.length,
      minX: Math.min(...pts.map((p) => p[0])),
      maxX: Math.max(...pts.map((p) => p[0])),
      minY: Math.min(...pts.map((p) => p[1])),
      maxY: Math.max(...pts.map((p) => p[1])),
      sample: pts.filter((_, i) => i % Math.max(1, Math.floor(pts.length / 6)) === 0).slice(0, 6),
    };
  };
  console.log(name, "grass", box(grass), "dirt", box(dirt), name === "johndeere" ? box(leftBits) : "");
}
