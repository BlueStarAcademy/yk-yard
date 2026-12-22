import sharp from "sharp";

const src = "public/images/play/keyart.png";
const crops = [
  ["cloud-full-l", 0, 68, 250, 130],
  ["cloud-full-r", 690, 8, 251, 150],
  ["cloud-full-m", 0, 300, 180, 150],
  ["hz-l3", 0, 454, 168, 58],
  ["hz-r3", 790, 458, 151, 62],
  ["flower-tight", 848, 1604, 90, 68],
  ["grass-clean", 8, 948, 70, 46],
];
for (const [name, left, top, width, height] of crops) {
  await sharp(src).extract({ left, top, width, height }).png().toFile(`art/world/crops/${name}.png`);
}
console.log("ok");
