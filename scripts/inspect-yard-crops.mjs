import sharp from "sharp";

const SRC = "public/images/play/expo/play-bg.jpg";
const KEY = "public/images/play/keyart.png";
const OUT = "art/yard-coc-upgrade/debug";

await sharp(SRC).extract({ left: 0, top: 448, width: 1086, height: 168 }).png().toFile(`${OUT}/crop-hz-clean-f.png`);
await sharp(KEY).extract({ left: 0, top: 600, width: 100, height: 90 }).png().toFile(`${OUT}/crop-key-grass-edge-l.png`);
await sharp(KEY).extract({ left: 850, top: 600, width: 90, height: 90 }).png().toFile(`${OUT}/crop-key-grass-edge-r.png`);
await sharp(KEY).extract({ left: 20, top: 980, width: 90, height: 90 }).png().toFile(`${OUT}/crop-key-grass-low-l.png`);
await sharp(KEY).extract({ left: 200, top: 760, width: 140, height: 80 }).png().toFile(`${OUT}/crop-key-dirt-try.png`);
console.log("ok");
