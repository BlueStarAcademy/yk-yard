import sharp from "sharp";
const { data, info } = await sharp("art/world/rebuild-full-v6.png").removeAlpha().raw().toBuffer({ resolveWithObject: true });
let white = 0;
for (let y = 180; y < 420; y++) {
  for (let x = 160; x < 780; x++) {
    const i = (y * info.width + x) * 3;
    if (data[i] > 230 && data[i + 1] > 230 && data[i + 2] > 230) white++;
  }
}
console.log("center white", white);
