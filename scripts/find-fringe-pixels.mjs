import sharp from "sharp";

async function scan(name, pred, label) {
  const { data, info } = await sharp(`art/extracted/${name}-v2.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const hits = [];
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 4;
      if (data[i + 3] < 20) continue;
      if (pred(data[i], data[i + 1], data[i + 2], x, y, info)) hits.push([x, y, data[i], data[i + 1], data[i + 2]]);
    }
  }
  console.log(name, label, hits.length, hits.slice(0, 6), hits.slice(-3));
}

const green = (r, g, b) => g > r + 12 && g > b + 8 && g > 80;
const tan = (r, g, b) => r > 190 && g > 145 && b > 80 && b < 190 && r > b + 25;
const sky = (r, g, b) => b > 180 && g > 170 && b > r + 8 && r > 120;

await scan("yanmar", green, "green");
await scan("yanmar", tan, "tan");
await scan("yanmar", sky, "sky");
await scan("wirtgen", green, "green");
await scan("wirtgen", sky, "sky");
await scan("johndeere", tan, "tan");
await scan("kleemann", (r, g, b) => r > 80 && r > g + 8 && g > b && b < 120 && r < 200, "soil");
await scan("manitou", green, "green");
await scan("hamm", tan, "tan");
