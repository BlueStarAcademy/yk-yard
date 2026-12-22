import sharp from "sharp";
await sharp("public/images/play/keyart.png").extract({ left: 28, top: 1556, width: 96, height: 72 }).png().toFile("art/regions/grass-tile.png");
console.log("ok");
