import sharp from "sharp";

for (const file of [
  "public/images/play/yanmar.png",
  "art/extracted/yanmar-final.png",
  "art/extracted/yanmar-final-preview.png",
  "public/images/play/johndeere.png",
  "art/extracted/johndeere-final.png",
]) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let clear = 0;
  let solid = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 16) clear++;
    else solid++;
  }
  console.log(file, info.width, info.height, "clear", clear, "solid", solid, "clearPct", (clear / (clear + solid)).toFixed(3));
}
