import sharp from "sharp";

for (const name of ["yanmar", "johndeere", "manitou", "wirtgen", "kleemann", "hamm"]) {
  const img = sharp(`art/extracted/${name}-clean.png`);
  const meta = await img.metadata();
  const lines = [];
  for (let x = 0; x < meta.width; x += 20) {
    lines.push(`<line x1="${x}" y1="0" x2="${x}" y2="${meta.height}" stroke="#00ffff" stroke-width="1" opacity="0.7"/>`);
    lines.push(`<text x="${x + 1}" y="11" font-size="10" fill="#003344">${x}</text>`);
  }
  for (let y = 0; y < meta.height; y += 20) {
    lines.push(`<line x1="0" y1="${y}" x2="${meta.width}" y2="${y}" stroke="#00ffff" stroke-width="1" opacity="0.7"/>`);
    lines.push(`<text x="2" y="${y + 11}" font-size="10" fill="#003344">${y}</text>`);
  }
  const svg = Buffer.from(`<svg width="${meta.width}" height="${meta.height}" xmlns="http://www.w3.org/2000/svg">${lines.join("")}</svg>`);
  await sharp({
    create: { width: meta.width, height: meta.height, channels: 4, background: { r: 255, g: 0, b: 255, alpha: 1 } },
  })
    .composite([{ input: `art/extracted/${name}-clean.png` }, { input: svg }])
    .png()
    .toFile(`art/extracted/${name}-clean-grid.png`);
}
console.log("ok");
