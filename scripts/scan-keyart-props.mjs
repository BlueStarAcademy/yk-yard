import sharp from "sharp";

const { data, info } = await sharp("public/images/play/keyart.png").raw().toBuffer({ resolveWithObject: true });
const w = info.width;
const h = info.height;

function at(x, y) {
  const i = (y * w + x) * 3;
  return [data[i], data[i + 1], data[i + 2]];
}

function scan(name, pred, y0, y1, x0 = 0, x1 = w) {
  let minX = w, minY = h, maxX = 0, maxY = 0, n = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const [r, g, b] = at(x, y);
      if (!pred(r, g, b)) continue;
      n++;
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
  }
  console.log(name, { n, minX, minY, maxX, maxY, w: maxX - minX + 1, h: maxY - minY + 1 });
}

const orange = (r, g, b) => r > 200 && g > 70 && g < 160 && b < 70;
const star = (r, g, b) => r > 220 && g > 170 && b < 90 && g > b + 80;
scan("cone-left", orange, 1100, 1500, 0, 220);
scan("barrier-right", orange, 1100, 1500, 700, w);
scan("star", star, 1200, 1550, 650, w);
scan("pile-brown", (r, g, b) => r > 90 && r < 170 && g > 55 && g < 120 && b < 80 && r > g + 15, 900, 1200, 700, w);

await sharp("public/images/play/keyart.png").extract({ left: 0, top: 1588, width: 941, height: 84 }).png().toFile("art/regions/very-bottom.png");
await sharp("public/images/play/keyart.png").extract({ left: 0, top: 1180, width: 200, height: 220 }).png().toFile("art/regions/left-mid.png");
await sharp("public/images/play/keyart.png").extract({ left: 740, top: 1180, width: 201, height: 220 }).png().toFile("art/regions/right-mid.png");
await sharp("public/images/play/keyart.png").extract({ left: 780, top: 860, width: 161, height: 180 }).png().toFile("art/regions/right-pad.png");
console.log("crops ok", w, h);
