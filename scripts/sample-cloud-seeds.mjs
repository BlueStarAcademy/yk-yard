import sharp from "sharp";
const { data, info } = await sharp("public/images/play/keyart.png").removeAlpha().raw().toBuffer({ resolveWithObject: true });
const w = info.width;
const pts = [[70, 90], [40, 140], [860, 100], [900, 160], [80, 300], [860, 320], [470, 40], [470, 90], [500, 70]];
for (const [x, y] of pts) {
  const i = (y * w + x) * 3;
  console.log(x, y, data[i], data[i + 1], data[i + 2]);
}
