import sharp from "sharp";

const w = 941;
const h = 1672;
const lines = [];
for (let x = 0; x < w; x += 50) {
  lines.push(`<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="#ff00aa" stroke-width="1" opacity="0.7"/>`);
  lines.push(`<text x="${x + 2}" y="14" font-size="12" fill="#ff00aa">${x}</text>`);
}
for (let y = 0; y < h; y += 50) {
  lines.push(`<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="#00a2ff" stroke-width="1" opacity="0.7"/>`);
  lines.push(`<text x="4" y="${y + 14}" font-size="12" fill="#0044aa">${y}</text>`);
}
const svg = Buffer.from(`<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">${lines.join("")}</svg>`);
await sharp("public/images/play/keyart.png").composite([{ input: svg }]).png().toFile("art/keyart-grid.png");
console.log("grid ok");
