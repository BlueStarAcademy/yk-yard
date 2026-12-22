import sharp from "sharp";

const src = "public/images/play/keyart.png";
const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height } = info;
console.log("size", width, height);

const points = [
  ["sky-tl", 40, 40],
  ["sky-tr", 900, 50],
  ["cloud", 80, 90],
  ["city-left", 40, 500],
  ["tree-left", 50, 560],
  ["grass-left", 30, 700],
  ["dirt-center", 470, 700],
  ["dirt-front", 470, 900],
  ["dirt-shadow", 200, 680],
  ["grass-bottom", 40, 1000],
  ["flower", 70, 1040],
  ["jd-green", 340, 580],
  ["jd-wheel", 400, 640],
  ["yanmar-red", 80, 640],
  ["yanmar-glass", 90, 600],
  ["wirtgen-white", 860, 640],
  ["kleemann-blue", 800, 800],
  ["hamm-orange", 600, 860],
  ["rock", 860, 860],
  ["button-yellow", 470, 1120],
];

for (const [name, x, y] of points) {
  const i = (y * width + x) * 4;
  console.log(name, x, y, data[i], data[i + 1], data[i + 2]);
}
