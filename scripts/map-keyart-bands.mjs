import sharp from "sharp";

const file = "public/images/play/keyart.png";
const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const w = info.width, h = info.height;
console.log("size", w, h);

function px(x, y) {
  const i = (y * w + x) * 3;
  return [data[i], data[i + 1], data[i + 2]];
}

// classify rows
for (let y = 0; y < h; y += 20) {
  let sky = 0, grass = 0, dirt = 0, other = 0;
  for (let x = 0; x < w; x += 4) {
    const [r, g, b] = px(x, y);
    if (b > 160 && b > r + 30 && g > 110) sky++;
    else if (g > 90 && g > r + 12 && g > b + 8) grass++;
    else if (r > 170 && g > 120 && b < 140 && r > b + 40) dirt++;
    else other++;
  }
  console.log(String(y).padStart(4), "sky", sky, "grass", grass, "dirt", dirt, "other", other);
}

console.log("samples");
for (const [x, y] of [[30, 20], [470, 40], [80, 620], [470, 700], [470, 860], [40, 900], [900, 900], [40, 1040], [470, 1100], [80, 1500]]) {
  console.log(x, y, px(x, y).join(","));
}
