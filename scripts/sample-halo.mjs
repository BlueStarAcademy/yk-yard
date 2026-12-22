import sharp from "sharp";

for (const name of ["voegle", "hamm", "kleemann", "yanmar"]) {
  const { data, info } = await sharp(`art/extracted/${name}-final.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  console.log("==", name, w, h);
  for (let y = Math.floor(h * 0.82); y < h; y += 2) {
    const row = [];
    for (let x = 0; x < w; x += 4) {
      const i = (y * w + x) * 4;
      if (data[i + 3] < 20) continue;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      if (r > 170 && g > 140 && b < 150) row.push(`${x}:${r},${g},${b}`);
    }
    if (row.length) console.log(y, row.join(" "));
  }
}
