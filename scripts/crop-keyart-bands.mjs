import sharp from "sharp";
const src = "public/images/play/keyart.png";
await sharp(src).extract({ left: 0, top: 0, width: 941, height: 70 }).png().toFile("art/regions/band-sky.png");
await sharp(src).extract({ left: 0, top: 500, width: 941, height: 160 }).png().toFile("art/regions/band-horizon.png");
await sharp(src).extract({ left: 0, top: 620, width: 941, height: 280 }).png().toFile("art/regions/band-machines-top.png");
await sharp(src).extract({ left: 0, top: 900, width: 941, height: 250 }).png().toFile("art/regions/band-machines-bot.png");
await sharp(src).extract({ left: 0, top: 1080, width: 941, height: 120 }).png().toFile("art/regions/band-pad-edge.png");
console.log("ok");
