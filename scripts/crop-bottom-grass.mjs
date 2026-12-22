import sharp from "sharp";
await sharp("public/images/play/keyart.png").extract({ left: 0, top: 1520, width: 220, height: 80 }).png().toFile("art/regions/grass-bottom-l.png");
await sharp("public/images/play/keyart.png").extract({ left: 720, top: 1520, width: 221, height: 80 }).png().toFile("art/regions/grass-bottom-r.png");
console.log("ok");
