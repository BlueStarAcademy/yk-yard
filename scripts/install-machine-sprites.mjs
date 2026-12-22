import sharp from "sharp";

const names = ["yanmar", "johndeere", "manitou", "wirtgen", "voegle", "gehl", "hamm", "kleemann"];
for (const name of names) {
  const { data, info } = await sharp(`art/extracted/${name}-final.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 16) {
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = 0;
    }
  }
  const png = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .resize({ width: 512, height: 512, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  await sharp(png).toFile(`public/images/play/${name}.png`);
  await sharp({
    create: { width: 512, height: 512, channels: 4, background: { r: 255, g: 0, b: 255, alpha: 1 } },
  }).composite([{ input: png }]).png().toFile(`art/extracted/${name}-game-preview.png`);
  console.log(name, "installed");
}
