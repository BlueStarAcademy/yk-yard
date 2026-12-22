import sharp from "sharp";

const crop = { left: 0, top: 450, width: 280, height: 280 };
const { data, info } = await sharp("public/images/play/keyart.png").extract(crop).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
console.log(info, data.length);

function isSky(r, g, b) {
  return b > 175 && b > r + 35 && g > 130 && r < 190;
}

let sky = 0;
let borderSky = 0;
for (let y = 0; y < info.height; y++) {
  for (let x = 0; x < info.width; x++) {
    const i = (y * info.width + x) * 4;
    if (isSky(data[i], data[i + 1], data[i + 2])) {
      sky++;
      if (x === 0 || y === 0 || x === info.width - 1 || y === info.height - 1) borderSky++;
    }
  }
}
console.log("sky", sky, "borderSky", borderSky);
const i = (10 * info.width + 10) * 4;
console.log("px10", data[i], data[i + 1], data[i + 2], data[i + 3]);
const c = 10 * 4;
console.log("corner", data[c], data[c + 1], data[c + 2], data[c + 3]);
