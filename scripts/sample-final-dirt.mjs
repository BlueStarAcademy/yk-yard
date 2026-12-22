import sharp from "sharp";

for (const name of ["yanmar", "johndeere", "manitou", "wirtgen", "voegle", "gehl", "hamm", "kleemann"]) {
  const { data, info } = await sharp(`art/extracted/${name}-final.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const rows = [];
  for (let y = Math.floor(h * 0.78); y < h; y += 4) {
    const samples = [];
    for (let x = 0; x < w; x += 8) {
      const i = (y * w + x) * 4;
      if (data[i + 3] < 20) continue;
      samples.push(`${x}:${data[i]},${data[i + 1]},${data[i + 2]}`);
    }
    if (samples.length) rows.push(`${y} ${samples.slice(0, 10).join(" ")}`);
  }
  console.log("\n" + name, `${w}x${h}`);
  console.log(rows.join("\n"));
}
