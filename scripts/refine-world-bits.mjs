import sharp from "sharp";

const key = "public/images/play/keyart.png";

async function savePreview(name, file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const mag = Buffer.alloc(info.width * info.height * 3);
  for (let i = 0, p = 0; i < data.length; i += 4, p += 3) {
    const a = data[i + 3] / 255;
    mag[p] = Math.round(data[i] * a + 255 * (1 - a));
    mag[p + 1] = Math.round(data[i + 1] * a);
    mag[p + 2] = Math.round(data[i + 2] * a + 255 * (1 - a));
  }
  await sharp(mag, { raw: { width: info.width, height: info.height, channels: 3 } }).png().toFile(`art/props/${name}-preview.png`);
}

async function cropAlpha(src, dest, box) {
  const buf = await sharp(src).extract(box).png().toBuffer();
  await sharp(buf).toFile(dest);
}

// drop excavator leftovers on the right of the left tree strip
await cropAlpha("art/props/trees-l.png", "art/props/trees-l.png", { left: 0, top: 0, width: 52, height: 200 });
await savePreview("trees-l", "art/props/trees-l.png");

// drop roller leftovers on the left of the right tree strip
const rightMeta = await sharp("art/props/trees-r.png").metadata();
await cropAlpha("art/props/trees-r.png", "art/props/trees-r.png", { left: 28, top: 0, width: rightMeta.width - 28, height: rightMeta.height });
await savePreview("trees-r", "art/props/trees-r.png");

// remove isolated cloud speck on the left cloud
{
  const { data, info } = await sharp("art/props/cloud-l.png").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let y = 70; y < info.height; y++) {
    for (let x = 40; x < 80; x++) {
      data[(y * info.width + x) * 4 + 3] = 0;
    }
  }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toFile("art/props/cloud-l.png");
  await savePreview("cloud-l", "art/props/cloud-l.png");
}

// white flower near cone, search a tight window
await sharp(key).extract({ left: 48, top: 1104, width: 36, height: 32 }).png().toFile("art/regions/flower-try.png");

const cityBox = { left: 0, top: 430, width: 70, height: 90 };
const { data, info } = await sharp(key).extract(cityBox).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) {
  const r = data[i], g = data[i + 1], b = data[i + 2];
  const sky = b > 175 && r < 140 && b > r + 30;
  if (sky) data[i + 3] = 0;
}
await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toFile("art/props/city-l.png");
await savePreview("city-l", "art/props/city-l.png");

console.log("refined");
