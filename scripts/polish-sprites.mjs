import sharp from "sharp";

const NAMES = ["yanmar", "johndeere", "manitou", "wirtgen", "voegle", "gehl", "hamm", "kleemann"];

function lime(r, g, b) {
  return g > 200 && r > 155 && r < 235 && b < 115 && g > r + 8 && g > b + 70;
}

function ground(r, g, b) {
  if (r > 150 && r > g + 45 && g < 140) return false; // red paint
  if (r > 210 && g > 160 && b < 100) return false; // yellow wheel / stripe
  if (r > 220 && g > 90 && g < 190 && b < 80) return false; // orange paint
  if (g > 150 && g > r + 25 && g > b + 20) return false; // green paint
  if (b > 140 && b > r + 15) return false; // blue paint / glass
  if (Math.max(r, g, b) < 48) return false; // rubber
  const gray = Math.abs(r - g) < 18 && Math.abs(g - b) < 18;
  if (gray) return false;
  const tan = r > 168 && g > 112 && g < 190 && b > 48 && b < 130 && r > g + 18 && r > b + 40;
  const soil = r > 96 && r < 175 && g > 58 && g < 140 && b < 100 && r > g + 22 && r - b > 28;
  return tan || soil;
}

function idx(x, y, w) {
  return (y * w + x) * 4;
}

async function polish(name) {
  const { data, info } = await sharp(`art/extracted/${name}-clean.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const px = Buffer.from(data);

  if (name === "johndeere") {
    for (let y = 24; y < 74; y++) {
      for (let x = 0; x < 34; x++) px[idx(x, y, w) + 3] = 0;
    }
  }

  const seen = new Uint8Array(w * h);
  const stack = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const id = y * w + x;
    if (seen[id]) return;
    seen[id] = 1;
    stack.push(x, y);
  };
  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }
  // seed from already transparent pixels too
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (px[idx(x, y, w) + 3] < 16) push(x, y);
    }
  }

  let removed = 0;
  while (stack.length) {
    const y = stack.pop();
    const x = stack.pop();
    const i = idx(x, y, w);
    const a = px[i + 3];
    if (a >= 16) {
      const r = px[i], g = px[i + 1], b = px[i + 2];
      const eatGrass = name !== "voegle" && lime(r, g, b);
      const eatGround = ground(r, g, b) && y > h * 0.58;
      if (!eatGrass && !eatGround) continue;
      px[i + 3] = 0;
      removed++;
    }
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }

  // drop tiny leftover islands
  const keep = new Uint8Array(w * h);
  let best = [];
  const visited = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const start = y * w + x;
      if (visited[start] || px[idx(x, y, w) + 3] < 16) continue;
      const cells = [];
      const q = [x, y];
      visited[start] = 1;
      while (q.length) {
        const cy = q.pop();
        const cx = q.pop();
        cells.push(cx, cy);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const id = ny * w + nx;
          if (visited[id] || px[idx(nx, ny, w) + 3] < 16) continue;
          visited[id] = 1;
          q.push(nx, ny);
        }
      }
      if (cells.length > best.length) best = cells;
    }
  }
  for (let i = 0; i < best.length; i += 2) keep[best[i + 1] * w + best[i]] = 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!keep[y * w + x]) px[idx(x, y, w) + 3] = 0;
    }
  }

  let minX = w, minY = h, maxX = 0, maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (px[idx(x, y, w) + 3] < 16) continue;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  const pad = 6;
  const left = Math.max(0, minX - pad);
  const top = Math.max(0, minY - pad);
  const width = Math.min(w - left, maxX - minX + 1 + pad * 2);
  const height = Math.min(h - top, maxY - minY + 1 + pad * 2);
  const out = await sharp(px, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left, top, width, height })
    .png()
    .toBuffer();
  await sharp(out).toFile(`art/extracted/${name}-final.png`);
  const meta = await sharp(out).metadata();
  await sharp({
    create: { width: meta.width, height: meta.height, channels: 4, background: { r: 255, g: 0, b: 255, alpha: 1 } },
  })
    .composite([{ input: out }])
    .png()
    .toFile(`art/extracted/${name}-final-preview.png`);
  console.log(name, `${meta.width}x${meta.height}`, "removed", removed);
}

for (const name of NAMES) await polish(name);
