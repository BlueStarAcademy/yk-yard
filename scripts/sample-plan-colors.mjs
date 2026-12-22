import sharp from "sharp";

async function load(name) {
  const { data, info } = await sharp(`art/plan/${name}.jpg`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

function rgb(img, x, y) {
  const i = (y * img.width + x) * 4;
  return [img.data[i], img.data[i + 1], img.data[i + 2]];
}

function at(img, fx, fy) {
  const x = Math.round(fx * img.width);
  const y = Math.round(fy * img.height);
  return { fx, fy, x, y, rgb: rgb(img, x, y) };
}

const scoop = await load("jpg-1");
const puzzle = await load("jpg-3");
const farm = await load("jpg-5");

console.log("scoop seeds", [
  at(scoop, 0.16, 0.5),
  at(scoop, 0.12, 0.48),
  at(scoop, 0.7, 0.5),
  at(scoop, 0.78, 0.52),
  at(scoop, 0.42, 0.52),
  at(scoop, 0.3, 0.66),
  at(scoop, 0.08, 0.36),
]);

console.log("puzzle seeds", [
  at(puzzle, 0.16, 0.38),
  at(puzzle, 0.2, 0.49),
  at(puzzle, 0.54, 0.54),
  at(puzzle, 0.16, 0.7),
  at(puzzle, 0.64, 0.63),
  at(puzzle, 0.545, 0.67),
  at(puzzle, 0.72, 0.4),
  at(puzzle, 0.72, 0.55),
  at(puzzle, 0.35, 0.38),
]);

console.log("farm seeds", [
  at(farm, 0.48, 0.52),
  at(farm, 0.5, 0.46),
  at(farm, 0.42, 0.72),
  at(farm, 0.48, 0.62),
  at(farm, 0.5, 0.375),
  at(farm, 0.45, 0.29),
  at(farm, 0.69, 0.29),
  at(farm, 0.66, 0.2),
  at(farm, 0.5, 0.2),
  at(farm, 0.18, 0.32),
  at(farm, 0.5, 0.42),
  at(farm, 0.34, 0.55),
]);

function scan(img, x0, y0, x1, y1, pred, label) {
  let n = 0;
  let sx = 0, sy = 0;
  const colors = [];
  for (let y = Math.floor(y0 * img.height); y < Math.floor(y1 * img.height); y += 2) {
    for (let x = Math.floor(x0 * img.width); x < Math.floor(x1 * img.width); x += 2) {
      const c = rgb(img, x, y);
      if (!pred(c)) continue;
      n++;
      sx += x;
      sy += y;
      if (colors.length < 4) colors.push(c);
    }
  }
  console.log(label, { n, cx: n ? (sx / n / img.width).toFixed(3) : null, cy: n ? (sy / n / img.height).toFixed(3) : null, colors });
}

scan(farm, 0.28, 0.42, 0.7, 0.66, ([r, g, b]) => g > 140 && g > r + 30 && g > b + 20, "farm tractor green");
scan(farm, 0.28, 0.55, 0.72, 0.82, ([r, g, b]) => r > 180 && g > 120 && b < 80, "farm trailer yellow");
scan(farm, 0.2, 0.3, 0.8, 0.5, ([r, g, b]) => r > 170 && g > 90 && g < 190 && b < 90 && r > g, "farm hay");
scan(puzzle, 0.05, 0.32, 0.9, 0.75, ([r, g, b]) => b > r + 15 && b > 100 && r < 140, "puzzle asphalt-like");
scan(puzzle, 0.4, 0.42, 0.7, 0.66, ([r, g, b]) => g > 140 && g > r + 40, "puzzle tractor green");
scan(scoop, 0.02, 0.4, 0.5, 0.64, ([r, g, b]) => r > 160 && r > g + 40 && r > b + 40, "scoop red");
scan(scoop, 0.55, 0.42, 0.98, 0.64, ([r, g, b]) => r > 200 && g > 140 && b < 80, "scoop truck yellow");
