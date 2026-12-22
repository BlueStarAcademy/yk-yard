import sharp from "sharp";

const src = "public/images/play/keyart.png";
const crops = {
  "grass-wide": { left: 0, top: 1488, width: 180, height: 160 },
  "grass-bot": { left: 360, top: 1560, width: 220, height: 90 },
  "dirt-pile": { left: 760, top: 980, width: 170, height: 150 },
  "cone-full": { left: 20, top: 1288, width: 120, height: 150 },
  "barrier-full": { left: 740, top: 1280, width: 190, height: 160 },
  "sky-sample": { left: 400, top: 40, width: 80, height: 40 },
  "horizon": { left: 0, top: 520, width: 941, height: 160 },
};
for (const [name, box] of Object.entries(crops)) {
  await sharp(src).extract(box).png().toFile(`art/regions/${name}.png`);
}
console.log("ok");
