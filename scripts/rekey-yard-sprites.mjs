import sharp from "sharp";

const SKY = [32, 187, 251];

function distSky(r, g, b) {
  return Math.hypot(r - SKY[0], g - SKY[1], b - SKY[2]);
}

async function rekeyTree(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const leafy = g > r + 10 && g > 70;
    const bark = r > 70 && r > g && r > b && r < 170 && g < 120;
    if (!leafy && !bark && (distSky(r, g, b) < 58 || (b > 180 && b > r + 50 && g > 140))) {
      data[i + 3] = 0;
    }
  }
  for (let pass = 0; pass < 2; pass += 1) {
    const copy = Buffer.from(data);
    for (let y = 1; y < height - 1; y += 1) {
      for (let x = 1; x < width - 1; x += 1) {
        const i = (y * width + x) * 4;
        if (copy[i + 3] === 0) continue;
        let clear = 0;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          if (copy[((y + dy) * width + (x + dx)) * 4 + 3] === 0) clear += 1;
        }
        if (clear >= 2 && distSky(copy[i], copy[i + 1], copy[i + 2]) < 80) data[i + 3] = 0;
        else if (clear && distSky(copy[i], copy[i + 1], copy[i + 2]) < 70) data[i + 3] = Math.min(data[i + 3], 80);
      }
    }
  }
  await sharp(data, { raw: { width, height, channels: 4 } }).trim({ threshold: 6 }).png().toFile(file);
  console.log("rekeyed", file);
}

async function rekeyCloud(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (r > 236 && g > 236 && b > 236) data[i + 3] = 255;
    else if (r > 214 && g > 220 && b > 226 && Math.abs(r - g) < 18) data[i + 3] = 150;
    else data[i + 3] = 0;
  }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .trim({ threshold: 8 })
    .png()
    .toFile(file);
  console.log("rekeyed", file);
}

async function flatten(file, out) {
  await sharp({
    create: { width: 360, height: 240, channels: 4, background: { r: 32, g: 187, b: 251, alpha: 1 } },
  })
    .composite([{ input: await sharp(file).resize({ width: 320, height: 200, fit: "inside" }).png().toBuffer(), gravity: "centre" }])
    .png()
    .toFile(out);
}

await rekeyTree("public/images/yard/tree-a.png");
await rekeyTree("public/images/yard/tree-b.png");
await rekeyCloud("public/images/yard/cloud-a.png");
await rekeyCloud("public/images/yard/cloud-b.png");
await flatten("public/images/yard/tree-a.png", "art/yard-coc-upgrade/debug/qa-tree-a.png");
await flatten("public/images/yard/tree-b.png", "art/yard-coc-upgrade/debug/qa-tree-b.png");
await flatten("public/images/yard/cloud-a.png", "art/yard-coc-upgrade/debug/qa-cloud-a.png");
await flatten("public/images/yard/cloud-b.png", "art/yard-coc-upgrade/debug/qa-cloud-b.png");
