import sharp from "sharp";

const names = ["yanmar", "johndeere", "manitou", "wirtgen", "voegle", "gehl", "hamm", "kleemann"];

function isFoliage(r, g, b) {
  return g > 78 && g > r + 12 && g > b + 4 && r < 175 && b < 175;
}

function isDirt(r, g, b) {
  return r > 198 && g > 148 && b > 108 && b < 178 && r >= g - 8 && g > b + 10 && r > b + 36;
}

function isSky(r, g, b) {
  const deep = b > 175 && b > r + 18 && g > 130 && r < 180;
  const pale = r > 170 && g > 205 && b > 215 && g > r + 4;
  const cloud = r > 226 && g > 230 && b > 224 && Math.max(r, g, b) - Math.min(r, g, b) < 30;
  return deep || pale || cloud;
}

function isSoil(r, g, b) {
  return r > 78 && r < 190 && g > 48 && g < 150 && b < 120 && r > g + 4 && g >= b - 8 && r - b > 18;
}

function removable(name, r, g, b, x, width) {
  if (isSky(r, g, b) || isDirt(r, g, b)) return true;
  if (name !== "johndeere" && isFoliage(r, g, b)) return true;
  if (name === "kleemann" && x > width * 0.62 && isSoil(r, g, b)) return true;
  return false;
}

function keepLargest(data, width, height) {
  const seen = new Uint8Array(width * height);
  let best = [];
  for (let start = 0; start < width * height; start++) {
    if (seen[start] || data[start * 4 + 3] === 0) continue;
    const stack = [start];
    const cells = [];
    seen[start] = 1;
    while (stack.length) {
      const i = stack.pop();
      cells.push(i);
      const x = i % width;
      const y = (i / width) | 0;
      for (const [nx, ny] of [
        [x + 1, y],
        [x - 1, y],
        [x, y + 1],
        [x, y - 1],
      ]) {
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const ni = ny * width + nx;
        if (seen[ni] || data[ni * 4 + 3] === 0) continue;
        seen[ni] = 1;
        stack.push(ni);
      }
    }
    if (cells.length > best.length) best = cells;
  }
  const keep = new Uint8Array(width * height);
  for (const i of best) keep[i] = 1;
  for (let i = 0; i < width * height; i++) if (!keep[i]) data[i * 4 + 3] = 0;
}

for (const name of names) {
  const { data, info } = await sharp(`art/extracted/${name}-v2.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const queue = [];
  const seen = new Uint8Array(width * height);
  const offer = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = y * width + x;
    if (seen[i]) return;
    if (data[i * 4 + 3] === 0) {
      seen[i] = 1;
      queue.push(i);
      return;
    }
    if (!removable(name, data[i * 4], data[i * 4 + 1], data[i * 4 + 2], x, width)) return;
    seen[i] = 1;
    data[i * 4 + 3] = 0;
    queue.push(i);
  };
  for (let x = 0; x < width; x++) {
    offer(x, 0);
    offer(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    offer(0, y);
    offer(width - 1, y);
  }
  while (queue.length) {
    const i = queue.pop();
    const x = i % width;
    const y = (i / width) | 0;
    offer(x + 1, y);
    offer(x - 1, y);
    offer(x, y + 1);
    offer(x, y - 1);
  }
  keepLargest(data, width, height);
  const cut = await sharp(data, { raw: { width, height, channels: 4 } }).trim({ threshold: 6 }).extend({
    top: 6,
    bottom: 6,
    left: 6,
    right: 6,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  }).png().toBuffer();
  await sharp(cut).toFile(`art/extracted/${name}-clean.png`);
  const meta = await sharp(cut).metadata();
  await sharp({
    create: { width: meta.width, height: meta.height, channels: 4, background: { r: 255, g: 0, b: 255, alpha: 1 } },
  })
    .composite([{ input: cut }])
    .png()
    .toFile(`art/extracted/${name}-clean-preview.png`);
  console.log(name, meta.width, meta.height);
}
