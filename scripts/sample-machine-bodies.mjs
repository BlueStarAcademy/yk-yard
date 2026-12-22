import sharp from "sharp";

const src = "public/images/play/keyart.png";
const pts = [
  ["yanmar-red", 70, 640],
  ["yanmar-track", 80, 700],
  ["jd-green", 360, 590],
  ["jd-yellow", 400, 660],
  ["jd-tire", 390, 680],
  ["manitou-red", 530, 640],
  ["manitou-fork", 640, 600],
  ["wirtgen-white", 860, 640],
  ["wirtgen-orange", 800, 660],
  ["wirtgen-conveyor", 760, 560],
  ["voegle-teal", 80, 840],
  ["voegle-yellow", 140, 760],
  ["gehl-yellow", 360, 840],
  ["gehl-bucket", 300, 900],
  ["hamm-orange", 600, 860],
  ["hamm-drum", 540, 860],
  ["kleemann-blue", 760, 820],
  ["kleemann-conveyor", 860, 800],
  ["dirt-pile", 880, 840],
  ["rock", 860, 900],
  ["grass-bl", 20, 980],
  ["sky-machine", 200, 500],
];

const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (const [name, x, y] of pts) {
  const i = (y * info.width + x) * 4;
  console.log(name, data[i], data[i + 1], data[i + 2]);
}
console.log("size", info.width, info.height);
