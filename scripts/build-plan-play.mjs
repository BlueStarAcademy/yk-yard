import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OUT = "public/images/play/plan";
const DEBUG = "art/plan/debug";
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(DEBUG, { recursive: true });

async function load(name) {
  const { data, info } = await sharp(`art/plan/${name}.jpg`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data: Buffer.from(data), width: info.width, height: info.height };
}

function i4(x, y, w) {
  return (y * w + x) * 4;
}

function rgb(img, x, y) {
  const i = i4(x, y, img.width);
  return [img.data[i], img.data[i + 1], img.data[i + 2]];
}

function setRgb(img, x, y, color) {
  const i = i4(x, y, img.width);
  img.data[i] = color[0];
  img.data[i + 1] = color[1];
  img.data[i + 2] = color[2];
}

const classifiers = {
  scoop(r, g, b) {
    const sky = b > 165 && g > 130 && r < 210 && b > r;
    const grass = g > r + 16 && g > b && g > 70 && g < 220 && r < 160;
    const dirt = r > 175 && g > 120 && b > 55 && b < 170 && r >= g - 4 && g > b;
    const mound = r > 90 && r < 230 && g > 50 && g < 170 && b < 110 && r > g + 10 && g >= b - 4;
    const cloud = r > 220 && g > 220 && b > 220;
    const tree = g > 70 && g > r && g > b && r < 120;
    return sky || grass || dirt || mound || cloud || tree;
  },
  puzzle(r, g, b) {
    const sky = b > 165 && g > 140 && r < 200;
    const grass = g > r + 14 && g > b && g > 70 && r < 170;
    const asphalt = b > r + 8 && b > 90 && r < 170 && g < 190 && Math.abs(r - g) < 40;
    const dash = r > 200 && g > 205 && b > 210;
    const cream = r > 210 && g > 195 && b > 165 && r + 8 >= b;
    return sky || grass || asphalt || dash || cream;
  },
  farm(r, g, b) {
    const hay = r > 170 && g > 70 && g < 205 && b < 120 && r > g + 12 && r - b > 55;
    if (hay) return false;
    const tractor = g > 90 && g > r + 22 && g > b + 12 && r < 200 && b < 170;
    if (tractor) return false;
    const trailer = r > 150 && g > 70 && b < 120 && r > b + 40 && g > b;
    if (trailer && r > 190 && g < 210) return false;
    const sky = b > 155 && g > 125 && r < 210 && b + 4 >= r;
    const road = r > 175 && g > 115 && b > 40 && b < 165 && r > b + 30 && g > b + 8;
    const lane = r > 215 && g > 195 && b > 145;
    const wheat = r > 170 && g > 130 && b < 100 && r > b + 70;
    const fence = r > 215 && g > 215 && b > 200;
    const grass = g > r + 8 && g > b && g > 60 && r < 150;
    return sky || road || lane || wheat || fence || grass;
  },
};

function isBg(color, kind) {
  return classifiers[kind](...color);
}

function writePng(file, data, width, height) {
  return sharp(data, { raw: { width, height, channels: 4 } }).png().toFile(file);
}

async function saveMagenta(file, data, width, height) {
  const mag = Buffer.alloc(width * height * 3);
  for (let i = 0, p = 0; i < data.length; i += 4, p += 3) {
    const a = data[i + 3] / 255;
    mag[p] = Math.round(data[i] * a + 255 * (1 - a));
    mag[p + 1] = Math.round(data[i + 1] * a);
    mag[p + 2] = Math.round(data[i + 2] * a + 255 * (1 - a));
  }
  await sharp(mag, { raw: { width, height, channels: 3 } }).png().toFile(path.join(DEBUG, path.basename(file)));
}

function trimSprite(data, width, height, pad = 2) {
  let minX = width, minY = height, maxX = 0, maxY = 0, opaque = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < 20) continue;
      opaque++;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  if (!opaque) return { data, width, height, left: 0, top: 0, opaque: 0 };
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(width - 1, maxX + pad);
  maxY = Math.min(height - 1, maxY + pad);
  const tw = maxX - minX + 1;
  const th = maxY - minY + 1;
  const out = Buffer.alloc(tw * th * 4);
  for (let y = 0; y < th; y++) {
    for (let x = 0; x < tw; x++) {
      const si = ((minY + y) * width + (minX + x)) * 4;
      const di = (y * tw + x) * 4;
      out[di] = data[si];
      out[di + 1] = data[si + 1];
      out[di + 2] = data[si + 2];
      out[di + 3] = data[si + 3];
    }
  }
  return { data: out, width: tw, height: th, left: minX, top: minY, opaque };
}

async function cutout(img, kind, spec) {
  const x0 = Math.max(0, Math.floor(spec.rect[0] * img.width));
  const y0 = Math.max(0, Math.floor(spec.rect[1] * img.height));
  const x1 = Math.min(img.width, Math.ceil(spec.rect[2] * img.width));
  const y1 = Math.min(img.height, Math.ceil(spec.rect[3] * img.height));
  const w = x1 - x0;
  const h = y1 - y0;
  const bg = new Uint8Array(w * h);
  const seen = new Uint8Array(w * h);
  const stack = [];
  const markBg = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const id = y * w + x;
    if (seen[id]) return;
    seen[id] = 1;
    const color = rgb(img, x0 + x, y0 + y);
    if (spec.keep?.(color)) return;
    if (!isBg(color, kind) && !spec.drop?.(color)) return;
    bg[id] = 1;
    stack.push(x, y);
  };
  for (let x = 0; x < w; x++) {
    markBg(x, 0);
    markBg(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    markBg(0, y);
    markBg(w - 1, y);
  }
  while (stack.length) {
    const y = stack.pop();
    const x = stack.pop();
    markBg(x + 1, y);
    markBg(x - 1, y);
    markBg(x, y + 1);
    markBg(x, y - 1);
  }

  const keep = new Uint8Array(w * h);
  const grow = [];
  for (const seed of spec.seeds ?? [spec.seed]) {
    grow.push([Math.round(seed[0] * img.width) - x0, Math.round(seed[1] * img.height) - y0]);
  }
  const visited = new Uint8Array(w * h);
  while (grow.length) {
    const [x, y] = grow.pop();
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const id = y * w + x;
    if (visited[id]) continue;
    visited[id] = 1;
    const color = rgb(img, x0 + x, y0 + y);
    if (bg[id] && !spec.keep?.(color)) continue;
    if (spec.drop?.(color)) continue;
    if (spec.only && !spec.only(color)) continue;
    keep[id] = 1;
    grow.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }

  const raw = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = i4(x0 + x, y0 + y, img.width);
      const di = (y * w + x) * 4;
      const on = keep[y * w + x];
      raw[di] = img.data[si];
      raw[di + 1] = img.data[si + 1];
      raw[di + 2] = img.data[si + 2];
      raw[di + 3] = on ? 255 : 0;
    }
  }
  const trimmed = trimSprite(raw, w, h);
  const file = path.join(OUT, spec.file);
  await writePng(file, trimmed.data, trimmed.width, trimmed.height);
  await saveMagenta(spec.file, trimmed.data, trimmed.width, trimmed.height);
  return {
    file: spec.file,
    x0: x0 + trimmed.left,
    y0: y0 + trimmed.top,
    w: trimmed.width,
    h: trimmed.height,
    alpha: trimmed.data,
    opaque: trimmed.opaque,
  };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function fillFromSources(img, original, mask, accept) {
  const { width, height } = img;
  const dirs = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [1, -1], [-1, 1], [-1, -1],
    [2, 1], [2, -1], [-2, 1], [-2, -1],
  ];
  const filled = Buffer.from(original.data);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const id = y * width + x;
      if (!mask[id]) continue;
      const rs = [], gs = [], bs = [];
      for (const [dx, dy] of dirs) {
        for (let step = 1; step < 90; step++) {
          const nx = x + dx * step;
          const ny = y + dy * step;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) break;
          const nid = ny * width + nx;
          if (mask[nid]) continue;
          const color = rgb(original, nx, ny);
          if (!accept(color, nx, ny)) break;
          rs.push(color[0]);
          gs.push(color[1]);
          bs.push(color[2]);
          break;
        }
      }
      if (!rs.length) continue;
      const i = id * 4;
      filled[i] = median(rs);
      filled[i + 1] = median(gs);
      filled[i + 2] = median(bs);
    }
  }
  for (let pass = 0; pass < 2; pass++) {
    const next = Buffer.from(filled);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const id = y * width + x;
        if (!mask[id]) continue;
        let r = 0, g = 0, b = 0, n = 0;
        for (let yy = -1; yy <= 1; yy++) {
          for (let xx = -1; xx <= 1; xx++) {
            const si = ((y + yy) * width + (x + xx)) * 4;
            r += filled[si];
            g += filled[si + 1];
            b += filled[si + 2];
            n++;
          }
        }
        const di = id * 4;
        next[di] = Math.round(r / n);
        next[di + 1] = Math.round(g / n);
        next[di + 2] = Math.round(b / n);
      }
    }
    filled.set(next);
  }
  img.data = filled;
}

function maskFromCuts(img, cuts, dilate = 2) {
  const mask = new Uint8Array(img.width * img.height);
  for (const cut of cuts) {
    for (let y = 0; y < cut.h; y++) {
      for (let x = 0; x < cut.w; x++) {
        if (cut.alpha[(y * cut.w + x) * 4 + 3] < 20) continue;
        for (let yy = -dilate; yy <= dilate; yy++) {
          for (let xx = -dilate; xx <= dilate; xx++) {
            const px = cut.x0 + x + xx;
            const py = cut.y0 + y + yy;
            if (px < 0 || py < 0 || px >= img.width || py >= img.height) continue;
            mask[py * img.width + px] = 1;
          }
        }
      }
    }
  }
  return mask;
}

async function saveJpeg(img, file) {
  await sharp(img.data, { raw: { width: img.width, height: img.height, channels: 4 } })
    .jpeg({ quality: 93 })
    .toFile(path.join(OUT, file));
}

async function rebuild(plateFile, cuts) {
  const plate = await sharp(path.join(OUT, plateFile)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const layers = [];
  for (const cut of cuts) {
    layers.push({
      input: await sharp(path.join(OUT, cut.file)).png().toBuffer(),
      left: cut.x0,
      top: cut.y0,
    });
  }
  await sharp(plate.data, { raw: { width: plate.info.width, height: plate.info.height, channels: 4 } })
    .composite(layers)
    .jpeg({ quality: 90 })
    .toFile(path.join(DEBUG, `rebuild-${plateFile}`));
}

function detectPuzzleGrid() {
  return { xs: [34, 142, 244, 348, 446], ys: [294, 398, 513, 609, 719] };
}

function puzzleBoardMask(img, grid) {
  const left = grid.xs[0] - 8;
  const right = grid.xs[grid.xs.length - 1] + 8;
  const top = grid.ys[0] - 8;
  const bottom = grid.ys[grid.ys.length - 1] + 8;
  const mask = new Uint8Array(img.width * img.height);
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      if (x < 0 || y < 0 || x >= img.width || y >= img.height) continue;
      const [r, g, b] = rgb(img, x, y);
      const asphalt = b > r + 8 && b > 90 && r < 170 && g < 190 && Math.abs(r - g) < 42;
      const nearLine = grid.xs.some((line) => Math.abs(x - line) <= 3) || grid.ys.some((line) => Math.abs(y - line) <= 3);
      const dash = nearLine && r > 200 && g > 205 && b > 210;
      const cream = r > 205 && g > 190 && b > 160 && r + 10 >= b;
      if (asphalt || dash || cream) continue;
      mask[y * img.width + x] = 1;
    }
  }
  const grown = new Uint8Array(mask);
  for (let y = 1; y < img.height - 1; y++) {
    for (let x = 1; x < img.width - 1; x++) {
      if (!mask[y * img.width + x]) continue;
      for (let yy = -2; yy <= 2; yy++) {
        for (let xx = -2; xx <= 2; xx++) {
          const px = x + xx;
          const py = y + yy;
          if (px < left || py < top || px > right || py > bottom) continue;
          grown[py * img.width + px] = 1;
        }
      }
    }
  }
  return { mask: grown, left, right, top, bottom };
}

function sampleAsphalt(img, grid) {
  const colors = [];
  const x0 = grid.xs[3] + 12;
  const x1 = grid.xs[4] - 12;
  for (let row = 0; row < 4; row++) {
    const y0 = grid.ys[row] + 12;
    const y1 = grid.ys[row + 1] - 12;
    for (let y = y0; y < y1; y += 2) {
      for (let x = x0; x < x1; x += 2) {
        const color = rgb(img, x, y);
        if (color[2] > color[0] + 8 && color[0] < 160) colors.push(color);
      }
    }
  }
  return colors.length ? colors : [[99, 112, 156]];
}

function paintPuzzlePlate(img, original, grid) {
  const { mask, left, right, top, bottom } = puzzleBoardMask(original, grid);
  const asphalt = sampleAsphalt(original, grid);
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      if (x < 0 || y < 0 || x >= img.width || y >= img.height) continue;
      if (!mask[y * img.width + x]) continue;
      const [r, g, b] = rgb(original, x, y);
      const outer = x < grid.xs[0] + 2 || x > grid.xs[4] - 2 || y < grid.ys[0] + 2 || y > grid.ys[4] - 2;
      if (outer && r > 205 && g > 190 && b > 160 && r + 10 >= b) continue;
      setRgb(img, x, y, asphalt[(x * 17 + y * 11) % asphalt.length]);
    }
  }
  const dash = [232, 236, 244];
  for (const x of grid.xs) {
    for (let y = grid.ys[0]; y <= grid.ys[grid.ys.length - 1]; y++) {
      if (Math.floor((y - grid.ys[0]) / 7) % 2) continue;
      for (let dx = -1; dx <= 1; dx++) {
        const px = x + dx;
        if (px < left || px > right) continue;
        const [r, g, b] = rgb(original, px, y);
        if (r > 205 && g > 190 && b > 160 && r + 10 >= b) continue;
        setRgb(img, px, y, dash);
      }
    }
  }
  for (const y of grid.ys) {
    for (let x = grid.xs[0]; x <= grid.xs[grid.xs.length - 1]; x++) {
      if (Math.floor((x - grid.xs[0]) / 7) % 2) continue;
      for (let dy = -1; dy <= 1; dy++) {
        const py = y + dy;
        if (py < top || py > bottom) continue;
        const [r, g, b] = rgb(original, x, py);
        if (r > 205 && g > 190 && b > 160 && r + 10 >= b) continue;
        setRgb(img, x, py, dash);
      }
    }
  }
  return mask;
}

async function cutPuzzlePiece(img, file, rect, keep) {
  const x0 = Math.max(0, Math.floor(rect[0]));
  const y0 = Math.max(0, Math.floor(rect[1]));
  const x1 = Math.min(img.width, Math.ceil(rect[2]));
  const y1 = Math.min(img.height, Math.ceil(rect[3]));
  const w = x1 - x0;
  const h = y1 - y0;
  const raw = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const color = rgb(img, x0 + x, y0 + y);
      const di = (y * w + x) * 4;
      raw[di] = color[0];
      raw[di + 1] = color[1];
      raw[di + 2] = color[2];
      raw[di + 3] = keep(color) ? 255 : 0;
    }
  }
  const trimmed = trimSprite(raw, w, h, 1);
  await writePng(path.join(OUT, file), trimmed.data, trimmed.width, trimmed.height);
  await saveMagenta(file, trimmed.data, trimmed.width, trimmed.height);
  return {
    file,
    x0: x0 + trimmed.left,
    y0: y0 + trimmed.top,
    w: trimmed.width,
    h: trimmed.height,
    alpha: trimmed.data,
    opaque: trimmed.opaque,
  };
}

function notBoard(color) {
  const [r, g, b] = color;
  const asphalt = b > r + 8 && b > 90 && r < 170 && g < 190 && Math.abs(r - g) < 42;
  const dash = r > 200 && g > 205 && b > 210;
  const cream = r > 205 && g > 190 && b > 160 && r + 10 >= b;
  return !(asphalt || dash || cream);
}

const scoop = await load("jpg-1");
const scoopCuts = [];
scoopCuts.push(await cutout(scoop, "scoop", {
  file: "scoop-excavator.png",
  rect: [0.0, 0.35, 0.54, 0.645],
  seed: [0.16, 0.5],
  drop: ([r, g, b]) => r > 200 && g > 150 && b > 70 && r >= g - 2,
}));
scoopCuts.push(await cutout(scoop, "scoop", {
  file: "scoop-truck.png",
  rect: [0.54, 0.4, 0.999, 0.645],
  seeds: [[0.72, 0.5], [0.8, 0.52]],
}));
{
  const plate = await load("jpg-1");
  const mask = maskFromCuts(plate, scoopCuts, 3);
  fillFromSources(plate, await load("jpg-1"), mask, (color) => classifiers.scoop(...color));
  await saveJpeg(plate, "scoop-play.jpg");
  await rebuild("scoop-play.jpg", scoopCuts);
}

const puzzle = await load("jpg-3");
const grid = detectPuzzleGrid();
console.log("puzzle grid", grid);
if (grid.xs.length < 5 || grid.ys.length < 5) {
  throw new Error(`puzzle grid incomplete: ${JSON.stringify(grid)}`);
}
const puzzlePlate = await load("jpg-3");
paintPuzzlePlate(puzzlePlate, puzzle, grid);
await saveJpeg(puzzlePlate, "puzzle-play.jpg");

const cellW = (grid.xs[4] - grid.xs[0]) / 4;
const cellH = (grid.ys[4] - grid.ys[0]) / 4;
const puzzleCuts = [];
puzzleCuts.push(await cutPuzzlePiece(puzzle, "puzzle-excavator.png", [
  grid.xs[0] - 6, grid.ys[0] - 8, grid.xs[2] + 8, grid.ys[1] + 4,
], (color) => notBoard(color) && !(color[2] > 160 && color[0] < 80)));
puzzleCuts.push(await cutPuzzlePiece(puzzle, "puzzle-van.png", [
  grid.xs[0] - 6, grid.ys[1] - 10, grid.xs[2] + 10, grid.ys[2] + 6,
], (color) => {
  const [r, g, b] = color;
  const window = b > 150 && r < 90 && b > r + 40 && g > 80;
  return window || notBoard(color);
}));
puzzleCuts.push(await cutPuzzlePiece(puzzle, "puzzle-tractor.png", [
  grid.xs[2] - 4, grid.ys[1] - 6, grid.xs[3] + 4, grid.ys[3] + 4,
], (color) => {
  const [r, g, b] = color;
  if (r > 230 && g > 230 && b > 230) return false;
  if (r > 210 && g > 200 && b < 90) return false;
  return notBoard(color);
}));
puzzleCuts.push(await cutPuzzlePiece(puzzle, "puzzle-roller.png", [
  grid.xs[0] - 6, grid.ys[3] - 8, grid.xs[2] + 6, grid.ys[4] + 8,
], notBoard));
puzzleCuts.push(await cutPuzzlePiece(puzzle, "puzzle-hand.png", [
  grid.xs[2] + cellW * 0.35, grid.ys[2] - 8, grid.xs[3] + 18, grid.ys[3] + 8,
], ([r, g, b]) => r > 220 && g > 220 && b > 220));
puzzleCuts.push(await cutPuzzlePiece(puzzle, "puzzle-arrow.png", [
  grid.xs[2] + 8, grid.ys[2] + 4, grid.xs[3] - 8, grid.ys[3] + 18,
], ([r, g, b]) => r > 200 && g > 180 && b < 120));
await rebuild("puzzle-play.jpg", puzzleCuts.filter((cut) => !cut.file.includes("hand") && !cut.file.includes("arrow")));

function hayOnly([r, g, b]) {
  const hay = r > 175 && g > 90 && b < 105 && r > g + 8 && r > b + 55 && g > b;
  const spark = r > 235 && g > 220 && b > 160 && b < 230;
  return hay || spark;
}

function rigOnly([r, g, b]) {
  const road = r > 190 && g > 140 && b > 72 && b < 155 && r > g - 2 && g > b;
  const lane = r > 220 && g > 205 && b > 155;
  return !road && !lane;
}

function gateOnly([r, g, b]) {
  const road = r > 185 && g > 125 && b > 50 && b < 160 && r > b + 30 && g > b + 10 && Math.abs(r - g) < 90;
  const grass = g > r + 10 && g > b && g > 70 && r < 160;
  return !road && !grass;
}

function paintFarmPlate(img, original, cuts) {
  const mask = maskFromCuts(original, cuts, 3);
  const { width, height } = img;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const id = y * width + x;
      if (!mask[id]) continue;
      let copied = false;
      for (let step = 1; step < 180 && !copied; step++) {
        for (const nx of [x - step, x + step]) {
          if (nx < 0 || nx >= width) continue;
          if (mask[y * width + nx]) continue;
          const color = rgb(original, nx, y);
          const [r, g, b] = color;
          const road = r > 170 && g > 110 && b > 40 && b < 170 && r > b + 25 && !(r > 220 && g > 200 && b > 150);
          if (!road) continue;
          setRgb(img, x, y, color);
          copied = true;
          break;
        }
      }
      if (!copied) setRgb(img, x, y, [232, 168, 86]);
    }
  }
  return mask;
}

const farm = await load("jpg-5");
const farmSpecs = [
  { file: "farm-rig.png", rect: [0.28, 0.4, 0.72, 0.82], seeds: [[0.5, 0.48], [0.48, 0.55], [0.5, 0.7], [0.42, 0.72]], only: rigOnly },
  { file: "farm-hay.png", rect: [0.38, 0.33, 0.62, 0.4], seed: [0.5, 0.375], only: hayOnly },
  { file: "farm-hay-b.png", rect: [0.36, 0.25, 0.54, 0.34], seed: [0.45, 0.29], only: hayOnly },
  { file: "farm-hay-c.png", rect: [0.6, 0.25, 0.78, 0.34], seed: [0.69, 0.29], only: hayOnly },
  { file: "farm-hay-d.png", rect: [0.58, 0.16, 0.74, 0.24], seed: [0.66, 0.2], only: hayOnly },
  { file: "farm-rock.png", rect: [0.44, 0.16, 0.58, 0.24], seed: [0.5, 0.2], only: ([r, g, b]) => Math.abs(r - g) < 28 && Math.abs(g - b) < 28 && r > 70 && r < 210 },
  { file: "farm-gate.png", rect: [0.08, 0.23, 0.4, 0.4], seed: [0.18, 0.32], only: gateOnly },
];
const farmCuts = [];
for (const spec of farmSpecs) farmCuts.push(await cutout(farm, "farm", spec));
{
  const plate = await load("jpg-5");
  paintFarmPlate(plate, await load("jpg-5"), farmCuts);
  await saveJpeg(plate, "farm-play.jpg");
  await rebuild("farm-play.jpg", farmCuts);
}

for (const name of ["jpg-0", "jpg-1", "jpg-2", "jpg-3", "jpg-4", "jpg-5", "jpg-6"]) {
  await sharp(`art/plan/${name}.jpg`).jpeg({ quality: 93 }).toFile(path.join(OUT, `${name}.jpg`));
}

const layout = {
  scoop: { width: scoop.width, height: scoop.height, sprites: scoopCuts.map(pack) },
  puzzle: {
    width: puzzle.width,
    height: puzzle.height,
    grid: {
      xs: grid.xs,
      ys: grid.ys,
      left: grid.xs[0] / puzzle.width,
      top: grid.ys[0] / puzzle.height,
      width: (grid.xs[4] - grid.xs[0]) / puzzle.width,
      height: (grid.ys[4] - grid.ys[0]) / puzzle.height,
    },
    sprites: puzzleCuts.map(pack),
  },
  farm: { width: farm.width, height: farm.height, sprites: farmCuts.map(pack) },
};

function pack(cut) {
  return { file: cut.file, x: cut.x0, y: cut.y0, w: cut.w, h: cut.h, opaque: cut.opaque };
}

fs.writeFileSync(path.join(OUT, "layout.json"), JSON.stringify(layout, null, 2));
console.log(JSON.stringify(layout, null, 2));
