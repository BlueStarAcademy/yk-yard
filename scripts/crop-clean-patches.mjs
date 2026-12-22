import sharp from "sharp";

const patches = [
  ["cloudL", 0, 40, 200, 140],
  ["cloudR", 740, 30, 201, 150],
  ["cityL", 0, 400, 120, 90],
  ["cityR", 820, 400, 121, 90],
  ["dirtA", 400, 640, 120, 50],
  ["dirtB", 300, 700, 80, 40],
  ["grassFlowerL", 0, 900, 140, 120],
  ["grassFlowerR", 800, 900, 141, 120],
  ["bushBL", 0, 1540, 150, 132],
  ["bushBR", 790, 1540, 151, 132],
  ["skyline", 0, 430, 941, 70],
];
for (const [name, left, top, width, height] of patches) {
  await sharp("public/images/play/keyart.png").extract({ left, top, width, height }).png().toFile(`art/regions/p-${name}.png`);
}
console.log("ok");
