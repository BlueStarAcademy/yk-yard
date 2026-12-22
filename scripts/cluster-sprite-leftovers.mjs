import sharp from "sharp";

function leftover(name, r, g, b) {
  const grass = r > 150 && g > 185 && b < 140 && g > r + 8 && g > b + 50;
  const tan = r > 185 && g > 145 && g < 235 && b > 95 && b < 190 && r > b + 25 && Math.abs(r - g) < 70;
  const sky = (b > 200 && g > 175 && r < 220 && b > r + 12) || (r > 200 && g > 220 && b > 225 && b >= g - 8);
  const soil = r > 70 && r < 170 && g > 40 && g < 130 && b < 100 && r > g + 10 && r - b > 28;
  if (name === "johndeere") return tan || sky || grass && r > 170;
  if (name === "kleemann") return grass || tan || soil || (b > 200 && r < 190 && b > r + 20);
  if (name === "yanmar" || name === "manitou" || name === "wirtgen") return grass || tan || sky;
  return tan || sky || grass;
}

for (const name of ["yanmar", "johndeere", "manitou", "wirtgen", "voegle", "gehl", "hamm", "kleemann"]) {
  const { data, info } = await sharp(`art/extracted/${name}-clean.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const seen = new Uint8Array(w * h);
  const clusters = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (seen[idx]) continue;
      const i = idx * 4;
      if (data[i + 3] < 20 || !leftover(name, data[i], data[i + 1], data[i + 2])) continue;
      let minX = x, maxX = x, minY = y, maxY = y, count = 0;
      const stack = [[x, y]];
      seen[idx] = 1;
      while (stack.length) {
        const [cx, cy] = stack.pop();
        count++;
        minX = Math.min(minX, cx); maxX = Math.max(maxX, cx);
        minY = Math.min(minY, cy); maxY = Math.max(maxY, cy);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const nidx = ny * w + nx;
          if (seen[nidx]) continue;
          const ni = nidx * 4;
          if (data[ni + 3] < 20 || !leftover(name, data[ni], data[ni + 1], data[ni + 2])) continue;
          seen[nidx] = 1;
          stack.push([nx, ny]);
        }
      }
      if (count >= 4) clusters.push({ count, minX, minY, maxX, maxY });
    }
  }
  clusters.sort((a, b) => b.count - a.count);
  console.log(name, clusters.slice(0, 12));
}
