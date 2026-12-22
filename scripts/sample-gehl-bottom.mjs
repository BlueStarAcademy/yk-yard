import sharp from "sharp";
const { data, info } = await sharp("art/extracted/gehl-final.png").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const w = info.width;
const h = info.height;
for (let y = h - 36; y < h; y += 3) {
  const row = [];
  for (let x = 0; x < w; x += 6) {
    const i = (y * w + x) * 4;
    if (data[i + 3] < 20) continue;
    row.push(`${x}:${data[i]},${data[i + 1]},${data[i + 2]}`);
  }
  console.log(y, row.join(" "));
}
