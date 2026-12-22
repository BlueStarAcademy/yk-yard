import sharp from "sharp";

async function raw(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

const orig = await raw("art/plan/jpg-1.jpg");
const plate = await raw("public/images/play/plan/scoop-play.jpg");
let changed = 0;
for (let y = 0; y < orig.height; y++) {
  for (let x = 0; x < orig.width; x++) {
    const i = (y * orig.width + x) * 4;
    const d = Math.hypot(orig.data[i] - plate.data[i], orig.data[i + 1] - plate.data[i + 1], orig.data[i + 2] - plate.data[i + 2]);
    if (d > 18) changed++;
  }
}
console.log("changed px", changed, "of", orig.width * orig.height);

const cut = await raw("public/images/play/plan/scoop-excavator.png");
const mag = Buffer.alloc(cut.width * cut.height * 3);
for (let i = 0, p = 0; i < cut.data.length; i += 4, p += 3) {
  const a = cut.data[i + 3] / 255;
  mag[p] = Math.round(cut.data[i] * a + 255 * (1 - a));
  mag[p + 1] = Math.round(cut.data[i + 1] * a + 0 * (1 - a));
  mag[p + 2] = Math.round(cut.data[i + 2] * a + 255 * (1 - a));
}
await sharp(mag, { raw: { width: cut.width, height: cut.height, channels: 3 } }).png().toFile("art/plan/debug-exc.png");

const truck = await raw("public/images/play/plan/scoop-truck.png");
const mag2 = Buffer.alloc(truck.width * truck.height * 3);
for (let i = 0, p = 0; i < truck.data.length; i += 4, p += 3) {
  const a = truck.data[i + 3] / 255;
  mag2[p] = Math.round(truck.data[i] * a + 255 * (1 - a));
  mag2[p + 1] = Math.round(truck.data[i + 1] * a + 0 * (1 - a));
  mag2[p + 2] = Math.round(truck.data[i + 2] * a + 255 * (1 - a));
}
await sharp(mag2, { raw: { width: truck.width, height: truck.height, channels: 3 } }).png().toFile("art/plan/debug-truck.png");

await sharp("public/images/play/plan/scoop-play.jpg")
  .extract({ left: 0, top: 300, width: 543, height: 280 })
  .png()
  .toFile("art/plan/debug-scoop-mid.png");

console.log("wrote debug");
