import sharp from "sharp";
const { data, info } = await sharp("art/plan/jpg-5.jpg").removeAlpha().raw().toBuffer({ resolveWithObject: true });
function pix(xp, yp) {
  const x = Math.round(xp * info.width);
  const y = Math.round(yp * info.height);
  const i = (y * info.width + x) * 3;
  console.log(xp, yp, x, y, data[i], data[i + 1], data[i + 2]);
}
for (const p of [[0.5, 0.375], [0.48, 0.37], [0.45, 0.29], [0.69, 0.29], [0.66, 0.2], [0.5, 0.2], [0.18, 0.32], [0.22, 0.33], [0.48, 0.46], [0.5, 0.68], [0.42, 0.72]]) pix(...p);
