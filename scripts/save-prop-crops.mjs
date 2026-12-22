import sharp from "sharp";
await sharp("public/images/play/keyart.png").extract({ left: 0, top: 1010, width: 140, height: 160 }).png().toFile("art/regions/cone-crop.png");
await sharp("public/images/play/keyart.png").extract({ left: 760, top: 980, width: 181, height: 180 }).png().toFile("art/regions/barrier-crop.png");
await sharp("public/images/play/keyart.png").extract({ left: 820, top: 820, width: 121, height: 130 }).png().toFile("art/regions/rocks-crop.png");
const { data } = await sharp("art/regions/cone-crop.png").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
// print a coarse color map 14x16 of cone-crop
const w = 140, h = 160;
for (let y = 0; y < h; y += 10) {
  let row = "";
  for (let x = 0; x < w; x += 10) {
    const i = (y * w + x) * 4;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const ch = r > 180 && g < 160 && b < 120 ? "O" : g > r + 12 && g > b ? "." : r > 180 && g > 160 ? "W" : "#";
    row += ch;
  }
  console.log(String(y).padStart(3), row);
}
