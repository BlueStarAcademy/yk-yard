import sharp from "sharp";

const src = "public/images/play/keyart.png";
const crops = [
  ["sky-top", 0, 0, 941, 72],
  ["horizon-high", 0, 430, 941, 78],
  ["horizon-left-clean", 0, 448, 150, 100],
  ["horizon-right-clean", 800, 448, 141, 110],
  ["grass-left-pad", 0, 700, 70, 160],
  ["grass-right-pad", 870, 700, 71, 160],
  ["cone-only", 8, 900, 90, 90],
  ["bush-bottom-l", 0, 1560, 220, 112],
  ["bush-bottom-r", 720, 1560, 221, 112],
  ["flower-bottom", 820, 1588, 120, 84],
  ["dirt-wide", 220, 700, 160, 40],
];
for (const [name, left, top, width, height] of crops) {
  await sharp(src).extract({ left, top, width, height }).png().toFile(`art/world/crops/${name}.png`);
}
console.log("ok");
