import sharp from "sharp";

const EXPO = "public/images/play/expo/play-bg.jpg";
const meta = await sharp(EXPO).metadata();

for (const height of [600, 616, 624, 632]) {
  const file = `art/yard-coc-upgrade/debug/band-0-${height}.png`;
  await sharp(EXPO).extract({ left: 0, top: 0, width: meta.width, height }).png().toFile(file);
  console.log("wrote", file);
}
