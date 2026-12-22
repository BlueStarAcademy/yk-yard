import sharp from "sharp";
const src = "public/images/play/keyart.png";
const crops = {
  "hz-left": { left: 0, top: 500, width: 160, height: 220 },
  "hz-right": { left: 780, top: 500, width: 161, height: 220 },
  "hz-mid-gap": { left: 300, top: 520, width: 80, height: 160 },
  "pad-top": { left: 220, top: 640, width: 200, height: 80 },
  "sky-clean": { left: 20, top: 8, width: 90, height: 50 },
  "cloud-clean-l": { left: 0, top: 70, width: 150, height: 90 },
  "cloud-clean-r": { left: 790, top: 70, width: 151, height: 100 },
  "cone-tight": { left: 18, top: 1048, width: 90, height: 110 },
  "barrier-tight": { left: 790, top: 1020, width: 150, height: 120 },
  "flowers-tight": { left: 40, top: 1120, width: 140, height: 80 },
  "bush-cone": { left: 0, top: 1020, width: 70, height: 90 },
};
for (const [name, box] of Object.entries(crops)) {
  await sharp(src).extract(box).png().toFile(`art/regions/${name}.png`);
}
console.log("ok");
