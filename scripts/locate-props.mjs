import sharp from "sharp";

async function locate(name, box, pred) {
  const { data, info } = await sharp("public/images/play/keyart.png").extract(box).raw().toBuffer({ resolveWithObject: true });
  const hits = [];
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 3;
      if (pred(data[i], data[i + 1], data[i + 2])) hits.push([x, y, data[i], data[i + 1], data[i + 2]]);
    }
  }
  const cx = hits.length ? Math.round(hits.reduce((s, h) => s + h[0], 0) / hits.length) : null;
  const cy = hits.length ? Math.round(hits.reduce((s, h) => s + h[1], 0) / hits.length) : null;
  console.log(name, "hits", hits.length, "center", cx, cy, "sample", hits[Math.floor(hits.length / 2)]);
}

await locate("cone", { left: 8, top: 1036, width: 90, height: 120 }, (r, g, b) => r > 200 && g > 80 && g < 170 && b < 90);
await locate("barrier", { left: 790, top: 1010, width: 150, height: 130 }, (r, g, b) => r > 200 && g > 90 && g < 170 && b < 100);
await locate("rocks", { left: 840, top: 850, width: 100, height: 90 }, (r, g, b) => Math.abs(r - g) < 18 && Math.abs(g - b) < 18 && r > 90 && r < 180);
await locate("bush", { left: 0, top: 1010, width: 80, height: 100 }, (r, g, b) => g > 90 && g > r + 20 && g > b + 10 && r < 120);
await locate("star", { left: 30, top: 1120, width: 80, height: 70 }, (r, g, b) => r > 230 && g > 180 && b < 120);
