import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const SRC = "C:/project/YKGAME/public/icons/icon-512.png";
const OUT = path.join(root, "public/icons");
const APP_DIR = path.join(root, "app");

function backgroundSvg(size) {
  const s = size;
  return Buffer.from(`
<svg width="${s}" height="${s}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="base" x1="18%" y1="0%" x2="82%" y2="100%">
      <stop offset="0%" stop-color="#2A3340"/>
      <stop offset="45%" stop-color="#1A222C"/>
      <stop offset="100%" stop-color="#0C1016"/>
    </linearGradient>
    <radialGradient id="spot" cx="50%" cy="38%" r="62%">
      <stop offset="0%" stop-color="rgba(255,176,96,0.28)"/>
      <stop offset="42%" stop-color="rgba(196,48,36,0.16)"/>
      <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
    </radialGradient>
    <radialGradient id="vignette" cx="50%" cy="50%" r="74%">
      <stop offset="52%" stop-color="rgba(0,0,0,0)"/>
      <stop offset="100%" stop-color="rgba(0,0,0,0.5)"/>
    </radialGradient>
  </defs>
  <rect width="${s}" height="${s}" fill="url(#base)"/>
  <rect width="${s}" height="${s}" fill="url(#spot)"/>
  <rect width="${s}" height="${s}" fill="url(#vignette)"/>
</svg>`);
}

function letterSvg(letter, box) {
  const { w, h } = box;
  const stroke = Math.max(2, w * 0.08);
  const shadow = Math.max(1.5, w * 0.06);
  const common = `
    font-family="Arial Black, Impact, Haettenschweiler, sans-serif"
    font-weight="900"
    font-size="${Math.round(h * 0.92)}"
    text-anchor="middle"
  `;
  return Buffer.from(`
<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="gold" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFF6C8"/>
      <stop offset="28%" stop-color="#F3C84A"/>
      <stop offset="62%" stop-color="#E09A1A"/>
      <stop offset="100%" stop-color="#B86A0A"/>
    </linearGradient>
    <linearGradient id="edge" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#7A1C12"/>
      <stop offset="100%" stop-color="#3A0C08"/>
    </linearGradient>
  </defs>
  <text x="${w / 2 + shadow}" y="${h * 0.82 + shadow}" ${common} fill="rgba(0,0,0,0.55)">${letter}</text>
  <text x="${w / 2}" y="${h * 0.82}" ${common} fill="url(#edge)" stroke="#2A0806" stroke-width="${stroke}" paint-order="stroke fill">${letter}</text>
  <text x="${w / 2}" y="${h * 0.82}" ${common} fill="url(#gold)" stroke="#F8E7A0" stroke-width="${Math.max(1, stroke * 0.28)}" paint-order="stroke fill">${letter}</text>
  <text x="${w / 2}" y="${h * 0.78}" ${common} fill="rgba(255,255,255,0.18)">${letter}</text>
</svg>`);
}

async function roundedBadge(srcPath, size) {
  const radius = Math.round(size * 0.18);
  const mask = Buffer.from(`
<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" rx="${radius}" ry="${radius}" fill="#fff"/>
</svg>`);
  const ring = Buffer.from(`
<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
  <rect x="2" y="2" width="${size - 4}" height="${size - 4}" rx="${radius}" ry="${radius}"
    fill="none" stroke="#E8C56A" stroke-width="${Math.max(3, size * 0.028)}"/>
  <rect x="${size * 0.035}" y="${size * 0.035}" width="${size * 0.93}" height="${size * 0.93}"
    rx="${radius * 0.82}" ry="${radius * 0.82}" fill="none" stroke="#7A1C12" stroke-width="${Math.max(1.5, size * 0.012)}"/>
</svg>`);

  const icon = await sharp(srcPath)
    .resize(size, size, { fit: "cover" })
    .ensureAlpha()
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();

  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([
      { input: icon, left: 0, top: 0 },
      { input: ring, left: 0, top: 0 },
    ])
    .png()
    .toBuffer();
}

async function makeIcon(size, filename, maskable) {
  const inset = maskable ? 0.12 : 0.04;
  const badgeSize = Math.round(size * (maskable ? 0.58 : 0.64));
  const letterW = Math.round(size * (maskable ? 0.18 : 0.2));
  const letterH = Math.round(size * (maskable ? 0.42 : 0.5));
  const badge = await roundedBadge(SRC, badgeSize);
  const letterT = await sharp(letterSvg("T", { w: letterW, h: letterH })).png().toBuffer();
  const letterD = await sharp(letterSvg("D", { w: letterW, h: letterH })).png().toBuffer();

  const badgeLeft = Math.round((size - badgeSize) / 2);
  const badgeTop = Math.round((size - badgeSize) / 2);
  const letterTop = Math.round((size - letterH) / 2 + size * 0.01);
  const leftX = Math.round(size * inset);
  const rightX = Math.round(size - size * inset - letterW);

  await sharp(backgroundSvg(size))
    .composite([
      { input: letterT, left: leftX, top: letterTop },
      { input: badge, left: badgeLeft, top: badgeTop },
      { input: letterD, left: rightX, top: letterTop },
    ])
    .png()
    .toFile(path.join(OUT, filename));

  console.log("wrote", filename, size, maskable ? "maskable" : "any");
}

if (!fs.existsSync(SRC)) {
  throw new Error(`YKGAME icon not found: ${SRC}`);
}

fs.mkdirSync(OUT, { recursive: true });
await makeIcon(192, "icon-192.png", false);
await makeIcon(512, "icon-512.png", false);
await makeIcon(192, "icon-192-maskable.png", true);
await makeIcon(512, "icon-512-maskable.png", true);
await makeIcon(180, "apple-touch-icon.png", false);
await sharp(path.join(OUT, "icon-192.png")).resize(32, 32).png().toFile(path.join(OUT, "favicon-32.png"));
fs.copyFileSync(path.join(OUT, "apple-touch-icon.png"), path.join(root, "public/apple-touch-icon.png"));
fs.copyFileSync(path.join(OUT, "apple-touch-icon.png"), path.join(APP_DIR, "apple-icon.png"));
fs.copyFileSync(path.join(OUT, "icon-192.png"), path.join(APP_DIR, "icon.png"));
console.log("done");
