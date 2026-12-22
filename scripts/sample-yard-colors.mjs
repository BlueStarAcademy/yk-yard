import sharp from "sharp";

const key = await sharp("public/images/play/keyart.png").raw().toBuffer({ resolveWithObject: true });
const yard = await sharp("public/images/play/yard.png").metadata();
console.log("yard", yard.width, yard.height);

function px(buf, x, y) {
  const i = (y * buf.info.width + x) * buf.info.channels;
  return [buf.data[i], buf.data[i + 1], buf.data[i + 2]];
}

const samples = [
  [20, 20],
  [470, 30],
  [20, 200],
  [900, 500],
  [20, 760],
  [30, 980],
  [470, 930],
  [40, 40],
];
for (const [x, y] of samples) console.log(x, y, px(key, x, y).join(","));

await sharp("public/images/play/keyart.png").extract({ left: 0, top: 448, width: 941, height: 72 }).png().toFile("art/world/crops/horizon-city.png");
await sharp("public/images/play/keyart.png").extract({ left: 0, top: 930, width: 160, height: 90 }).png().toFile("art/world/crops/cone-lower.png");
await sharp("public/images/play/keyart.png").extract({ left: 790, top: 900, width: 151, height: 90 }).png().toFile("art/world/crops/barrier-lower.png");
await sharp("public/images/play/keyart.png").extract({ left: 0, top: 640, width: 48, height: 80 }).png().toFile("art/world/crops/grass-strip-l.png");
