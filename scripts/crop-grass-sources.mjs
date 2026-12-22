import sharp from "sharp";
const src = "public/images/play/keyart.png";
await sharp(src).extract({ left: 0, top: 1460, width: 150, height: 120 }).png().toFile("art/regions/grass-src-l.png");
await sharp(src).extract({ left: 800, top: 1460, width: 141, height: 120 }).png().toFile("art/regions/grass-src-r.png");
await sharp(src).extract({ left: 0, top: 1088, width: 120, height: 80 }).png().toFile("art/regions/grass-src-cone.png");
await sharp("art/regions/p-dirtB.png").resize(160, 120, { fit: "fill" }).png().toFile("art/regions/dirt-src.png");
console.log("ok");
