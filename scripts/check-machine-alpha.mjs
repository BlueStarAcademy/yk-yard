import sharp from "sharp";
const files = ["yanmar","johndeere","manitou","wirtgen","voegle","gehl","hamm","kleemann","truck","van","office","warehouse","workshop","hangar"];
for (const name of files) {
  const file = `public/images/play/${name}.png`;
  const meta = await sharp(file).metadata();
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let clear = 0, solid = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 16) clear++;
    else if (data[i] > 240) solid++;
  }
  const n = info.width * info.height;
  console.log(name, `${meta.width}x${meta.height}`, "clear", (clear / n).toFixed(2), "solid", (solid / n).toFixed(2));
}
