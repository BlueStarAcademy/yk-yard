import sharp from "sharp";

async function stats(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let clear = 0, solid = 0, partial = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] === 0) clear++;
    else if (data[i] === 255) solid++;
    else partial++;
  }
  const n = info.width * info.height;
  console.log(file, info.width, info.height, {
    clear: (clear / n).toFixed(3),
    solid: (solid / n).toFixed(3),
    partial: (partial / n).toFixed(3),
  });
}

for (const file of [
  "art/props/cone.png",
  "art/props/cloud-l.png",
  "art/props/trees-l.png",
  "art/props/bush-bl.png",
  "art/props/star.png",
  "art/regions/p-dirtB.png",
  "art/regions/grass-found.png",
]) {
  await stats(file);
}

const dirt = await sharp("art/regions/p-dirtB.png").raw().toBuffer({ resolveWithObject: true });
let dark = 0;
for (let i = 0; i < dirt.data.length; i += dirt.info.channels) {
  if (dirt.data[i] < 40 && dirt.data[i + 1] < 40 && dirt.data[i + 2] < 40) dark++;
}
console.log("dirt dark", dark, "channels", dirt.info.channels, dirt.info.width, dirt.info.height);
