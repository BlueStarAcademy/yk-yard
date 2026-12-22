import sharp from "sharp";

const names = ["yanmar", "johndeere", "manitou", "wirtgen", "kleemann", "hamm"];

for (const name of names) {
  const { data, info } = await sharp(`art/extracted/${name}-v2.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const counts = new Map();
  let opaque = 0;
  for (let i = 0; i < info.width * info.height; i++) {
    const p = i * 4;
    if (data[p + 3] < 20) continue;
    opaque++;
    const key = `${data[p] >> 4},${data[p + 1] >> 4},${data[p + 2] >> 4}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  console.log(name, info.width, info.height, "opaque", opaque, top);
}

const yan = await sharp("art/extracted/yanmar-v2.png").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const spots = [
  [20, 80],
  [30, 120],
  [250, 90],
  [140, 250],
  [80, 40],
];
for (const [x, y] of spots) {
  const i = (y * yan.info.width + x) * 4;
  console.log("yan", x, y, yan.data[i], yan.data[i + 1], yan.data[i + 2], yan.data[i + 3]);
}
