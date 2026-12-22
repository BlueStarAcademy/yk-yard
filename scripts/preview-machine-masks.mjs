import sharp from "sharp";

const places = {
  yanmar: { scale: 0.51, x: 14, y: 472 },
  johndeere: { scale: 0.49, x: 254, y: 472 },
  manitou: { scale: 0.45, x: 464, y: 472 },
  wirtgen: { scale: 0.47, x: 684, y: 512 },
  voegle: { scale: 0.46, x: 20, y: 722 },
  gehl: { scale: 0.43, x: 250, y: 730 },
  hamm: { scale: 0.44, x: 458, y: 726 },
  kleemann: { scale: 0.47, x: 686, y: 702 },
};

const key = await sharp("public/images/play/keyart.png").removeAlpha().raw().toBuffer({ resolveWithObject: true });
const w = key.info.width;
const h = key.info.height;
const mask = new Uint8Array(w * h);

for (const [name, place] of Object.entries(places)) {
  const sprite = await sharp(`public/images/play/${name}.png`)
    .resize(Math.round(512 * place.scale), Math.round(512 * place.scale))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const sw = sprite.info.width;
  const sh = sprite.info.height;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      if (sprite.data[(y * sw + x) * 4 + 3] < 40) continue;
      const kx = place.x + x;
      const ky = place.y + y;
      if (kx < 0 || ky < 0 || kx >= w || ky >= h) continue;
      mask[ky * w + kx] = 1;
    }
  }
}

const out = Buffer.alloc(w * h * 3);
for (let i = 0; i < w * h; i++) {
  if (mask[i]) {
    out[i * 3] = 255;
    out[i * 3 + 1] = 0;
    out[i * 3 + 2] = 180;
  } else {
    out[i * 3] = key.data[i * 3];
    out[i * 3 + 1] = key.data[i * 3 + 1];
    out[i * 3 + 2] = key.data[i * 3 + 2];
  }
}
await sharp(out, { raw: { width: w, height: h, channels: 3 } })
  .extract({ left: 0, top: 450, width: w, height: 520 })
  .png()
  .toFile("art/world/machine-mask-preview.png");
console.log("masked", mask.reduce((s, v) => s + v, 0));
