import sharp from "sharp";

const src = "public/images/play/keyart.png";
const machines = {
  yanmar: { left: 0, top: 450, width: 280, height: 280 },
  johndeere: { left: 230, top: 470, width: 280, height: 250 },
  manitou: { left: 455, top: 450, width: 290, height: 280 },
  wirtgen: { left: 690, top: 490, width: 251, height: 250 },
  voegle: { left: 0, top: 700, width: 290, height: 250 },
  gehl: { left: 250, top: 690, width: 260, height: 260 },
  hamm: { left: 470, top: 700, width: 260, height: 250 },
  kleemann: { left: 690, top: 700, width: 251, height: 250 },
};

for (const [name, crop] of Object.entries(machines)) {
  const lines = [];
  for (let x = 0; x < crop.width; x += 20) {
    lines.push(`<line x1="${x}" y1="0" x2="${x}" y2="${crop.height}" stroke="#ff00aa" stroke-width="1" opacity="0.65"/>`);
    lines.push(`<text x="${x + 1}" y="12" font-size="10" fill="#ff00aa">${x}</text>`);
  }
  for (let y = 0; y < crop.height; y += 20) {
    lines.push(`<line x1="0" y1="${y}" x2="${crop.width}" y2="${y}" stroke="#00a2ff" stroke-width="1" opacity="0.65"/>`);
    lines.push(`<text x="2" y="${y + 11}" font-size="10" fill="#0044aa">${y}</text>`);
  }
  const svg = Buffer.from(`<svg width="${crop.width}" height="${crop.height}" xmlns="http://www.w3.org/2000/svg">${lines.join("")}</svg>`);
  await sharp(src).extract(crop).composite([{ input: svg }]).png().toFile(`art/extracted/${name}-v2-grid.png`);
}
console.log("grids ok");
