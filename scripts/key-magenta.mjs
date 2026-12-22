import sharp from "sharp";

export function isMagenta(r, g, b) {
  return r > 180 && b > 180 && g < 120 && r - g > 80 && b - g > 80;
}

export async function keyMagenta(input, output, { trim = true } = {}) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const px = Buffer.from(data);
  const idx = (x, y) => (y * w + x) * 4;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = idx(x, y);
      const r = px[i];
      const g = px[i + 1];
      const b = px[i + 2];
      if (isMagenta(r, g, b)) px[i + 3] = 0;
    }
  }

  let img = sharp(px, { raw: { width: w, height: h, channels: 4 } });
  if (trim) img = img.trim({ threshold: 8 });
  await img.png().toFile(output);
}

if (process.argv[1]?.endsWith("key-magenta.mjs")) {
  const [, , input, output] = process.argv;
  await keyMagenta(input, output);
  console.log("ok", output);
}