import sharp from "sharp";

function tan(r, g, b) {
  return r > 175 && g > 125 && g < 200 && b > 55 && b < 125 && r > g + 20 && r > b + 50;
}

for (const name of ["yanmar", "johndeere", "manitou", "wirtgen", "voegle", "gehl", "hamm", "kleemann"]) {
  const { data, info } = await sharp(`art/extracted/${name}-final.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const px = Buffer.from(data);
  let removed = 0;
  for (let pass = 0; pass < 6; pass++) {
    const kill = [];
    for (let y = Math.floor(h * 0.72); y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (px[i + 3] < 16) continue;
        if (!tan(px[i], px[i + 1], px[i + 2])) continue;
        let open = false;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h || px[(ny * w + nx) * 4 + 3] < 16) open = true;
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
  await sharp(px, { raw: { width: w, height: h, channels: 4 } }).png().toFile(`art/extracted/${name}-final.png`);
  await sharp({
    create: { width: w, height: h, channels: 4, background: { r: 255, g: 0, b: 255, alpha: 1 } },
  }).composite([{ input: `art/extracted/${name}-final.png` }]).png().toFile(`art/extracted/${name}-final-preview.png`);
  console.log(name, "fringe", removed);
}
