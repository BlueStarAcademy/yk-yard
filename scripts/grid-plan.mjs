import sharp from "sharp";

async function grid(name) {
  const src = `art/plan/${name}.jpg`;
  const { width, height } = await sharp(src).metadata();
  const lines = [];
  for (let x = 0; x <= 100; x += 10) {
    const px = Math.round((x / 100) * width);
    lines.push(`<line x1="${px}" y1="0" x2="${px}" y2="${height}" stroke="rgba(255,0,0,0.55)" stroke-width="1"/>`);
    lines.push(`<text x="${px + 2}" y="14" fill="red" font-size="12" font-family="sans-serif">${x}</text>`);
  }
  for (let y = 0; y <= 100; y += 10) {
    const py = Math.round((y / 100) * height);
    lines.push(`<line x1="0" y1="${py}" x2="${width}" y2="${py}" stroke="rgba(0,80,255,0.45)" stroke-width="1"/>`);
    lines.push(`<text x="2" y="${py - 2}" fill="blue" font-size="12" font-family="sans-serif">${y}</text>`);
  }
  const svg = Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">${lines.join("")}</svg>`);
  await sharp(src).composite([{ input: svg }]).png().toFile(`art/plan/${name}-grid.png`);
}

for (const name of ["jpg-1", "jpg-2", "jpg-3", "jpg-4", "jpg-5", "jpg-6"]) {
  await grid(name);
}
console.log("ok");
