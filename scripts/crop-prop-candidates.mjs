import sharp from "sharp";

const src = "public/images/play/keyart.png";
const crops = {
  "sky-tl": { left: 0, top: 0, width: 220, height: 180 },
  "sky-tr": { left: 720, top: 0, width: 221, height: 180 },
  "edge-l": { left: 0, top: 430, width: 90, height: 220 },
  "edge-r": { left: 850, top: 430, width: 91, height: 220 },
  "cone-zone": { left: 0, top: 1020, width: 180, height: 170 },
  "barrier-zone": { left: 760, top: 1000, width: 181, height: 180 },
  "pile-zone": { left: 800, top: 860, width: 141, height: 160 },
  "grass-l": { left: 0, top: 1120, width: 140, height: 70 },
  "pad-dirt": { left: 430, top: 980, width: 80, height: 50 },
};
for (const [name, box] of Object.entries(crops)) {
  await sharp(src).extract(box).png().toFile(`art/regions/${name}.png`);
}
const sky = await sharp(src).extract({ left: 30, top: 20, width: 8, height: 8 }).raw().toBuffer();
console.log("sky", [...sky.slice(0, 3)]);
