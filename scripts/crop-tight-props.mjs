import sharp from "sharp";
const src = "public/images/play/keyart.png";
const crops = {
  "edge-l2": { left: 0, top: 430, width: 48, height: 200 },
  "edge-r2": { left: 892, top: 430, width: 49, height: 200 },
  "pile2": { left: 850, top: 860, width: 91, height: 110 },
  "grass2": { left: 0, top: 1048, width: 70, height: 56 },
  "bush-bl": { left: 0, top: 1600, width: 160, height: 72 },
  "bush-br": { left: 780, top: 1600, width: 161, height: 72 },
};
for (const [name, box] of Object.entries(crops)) {
  await sharp(src).extract(box).png().toFile(`art/regions/${name}.png`);
}
console.log("ok");
