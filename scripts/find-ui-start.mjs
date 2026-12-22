import sharp from "sharp";
const { data, info } = await sharp("public/images/play/keyart.png").removeAlpha().raw().toBuffer({ resolveWithObject: true });
const w = info.width;
for (let y = 960; y < 1160; y += 4) {
  let yellow = 0, white = 0, grass = 0, dirt = 0;
  for (let x = 0; x < w; x += 3) {
    const i = (y * w + x) * 3;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if (r > 220 && g > 140 && g < 220 && b < 80) yellow++;
    else if (r > 230 && g > 230 && b > 220) white++;
    else if (g > 120 && g > r + 20) grass++;
    else if (r > 180 && g > 140 && b < 140) dirt++;
  }
  console.log(y, "yellow", yellow, "white", white, "grass", grass, "dirt", dirt);
}
