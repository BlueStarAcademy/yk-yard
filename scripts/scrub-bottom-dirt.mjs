import sharp from "sharp";

function ground(r, g, b) {
  if (r > 150 && r > g + 45 && g < 140) return false;
  if (r > 210 && g > 160 && b < 100) return false;
  if (r > 220 && g > 90 && g < 190 && b < 80) return false;
  if (g > 150 && g > r + 25 && g > b + 20) return false;
  if (b > 140 && b > r + 15) return false;
  if (Math.max(r, g, b) < 48) return false;
  const gray = Math.abs(r - g) < 18 && Math.abs(g - b) < 18;
  if (gray) return false;
  const tan = r > 168 && g > 112 && g < 190 && b > 48 && b < 130 && r > g + 18 && r > b + 40;
  const soil = r > 96 && r < 175 && g > 58 && g < 140 && b < 100 && r > g + 22 && r - b > 28;
  return tan || soil;
}

for (const name of ["gehl", "manitou", "voegle", "yanmar", "wirtgen", "hamm", "kleemann", "johndeere"]) {
  const { data, info } = await sharp(`art/extracted/${name}-final.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const px = Buffer.from(data);
  let removed = 0;
  for (let pass = 0; pass < 8; pass++) {
    const kill = [];
    for (let y = Math.floor(h * 0.7); y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (px[i + 3] < 16) continue;
        if (!ground(px[i], px[i + 1], px[i + 2])) continue;
        let open = false;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]]) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h || px[(ny * w + nx) * 4 + 3] < 16) {
            open = true;
            break;
          }
        }
        if (open) kill.push(i);
      }
    }
    for (const i of kill) {
      px[i + 3] = 0;
      removed++;
    }
    if (!kill.length) break;
  }
  let minX = w, minY = h, maxX = 0, maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (px[(y * w + x) * 4 + 3] < 16) continue;
      minX = Math.min(minX, x); minY = Math.min(minY, y);
      maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
    }
  }
  const pad = 4;
  const left = Math.max(0, minX - pad);
  const top = Math.max(0, minY - pad);
  const width = Math.min(w - left, maxX - minX + 1 + pad * 2);
  const height = Math.min(h - top, maxY - minY + 1 + pad * 2);
  const out = await sharp(px, { raw: { width: w, height: h, channels: 4 } }).extract({ left, top, width, height }).png().toBuffer();
  await sharp(out).toFile(`art/extracted/${name}-final.png`);
  const meta = await sharp(out).metadata();
  await sharp({
    create: { width: meta.width, height: meta.height, channels: 4, background: { r: 255, g: 0, b: 255, alpha: 1 } },
  }).composite([{ input: out }]).png().toFile(`art/extracted/${name}-final-preview.png`);
  console.log(name, `${meta.width}x${meta.height}`, "scrubbed", removed);
}
