import sharp from "sharp";
for (const file of ["art/props/cone-preview.png","art/props/barrier-preview.png","art/props/cloud-l-preview.png","art/props/bush-bl-preview.png","art/props/trees-r-preview.png"]) {
  const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true });
  let magenta = 0;
  const n = info.width * info.height;
  for (let i = 0; i < data.length; i += info.channels) {
    if (data[i] > 240 && data[i + 1] < 20 && data[i + 2] > 240) magenta++;
  }
  console.log(file, info.width, info.height, "magenta", (magenta / n).toFixed(3));
}
