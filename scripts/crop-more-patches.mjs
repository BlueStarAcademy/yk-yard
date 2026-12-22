import sharp from "sharp";

const patches = [
  ["treesL", 0, 455, 100, 80],
  ["treesR", 840, 455, 101, 80],
  ["grassOnlyL", 0, 900, 70, 80],
  ["grassOnlyR", 870, 1040, 71, 90],
  ["dirtC", 350, 655, 90, 36],
  ["flowers", 0, 1040, 120, 90],
];
for (const [name, left, top, width, height] of patches) {
  await sharp("public/images/play/keyart.png").extract({ left, top, width, height }).png().toFile(`art/regions/q-${name}.png`);
}
console.log("ok");
