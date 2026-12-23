import sharp from "sharp";

const W = 544;
const H = 966;

function svg() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#7ec8f5"/>
      <stop offset="0.55" stop-color="#c8e7fb"/>
      <stop offset="1" stop-color="#f3e2b8"/>
    </linearGradient>
    <linearGradient id="dirt" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#c9a36a"/>
      <stop offset="1" stop-color="#8d6234"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  <ellipse cx="90" cy="118" rx="54" ry="22" fill="#ffffff" opacity="0.85"/>
  <ellipse cx="150" cy="128" rx="40" ry="16" fill="#ffffff" opacity="0.7"/>
  <ellipse cx="430" cy="96" rx="62" ry="24" fill="#ffffff" opacity="0.8"/>
  <path d="M0 250 C 80 210, 150 230, 230 248 C 310 210, 390 200, 544 246 L 544 340 L 0 340 Z" fill="#6f9a4e"/>
  <path d="M0 292 C 120 260, 210 300, 320 278 C 410 260, 480 286, 544 274 L 544 360 L 0 360 Z" fill="#5d8a42"/>
  <rect x="0" y="330" width="${W}" height="${H - 330}" fill="url(#dirt)"/>
  <path d="M168 360 L 376 360 L 470 966 L 74 966 Z" fill="#b8884d"/>
  <path d="M188 372 L 356 372 L 430 966 L 114 966 Z" fill="#c99758"/>
  <g fill="#efe2c4" opacity="0.7">
    <rect x="262" y="420" width="18" height="46" rx="4"/>
    <rect x="262" y="500" width="18" height="46" rx="4"/>
    <rect x="262" y="580" width="18" height="46" rx="4"/>
    <rect x="262" y="660" width="18" height="46" rx="4"/>
    <rect x="262" y="740" width="18" height="46" rx="4"/>
    <rect x="262" y="820" width="18" height="46" rx="4"/>
  </g>
  <rect x="28" y="470" width="46" height="28" rx="4" fill="#d97706"/>
  <rect x="470" y="520" width="42" height="26" rx="4" fill="#b45309"/>
  <circle cx="78" cy="700" r="16" fill="#78716c"/>
  <circle cx="468" cy="760" r="18" fill="#57534e"/>
</svg>`;
}

await sharp(Buffer.from(svg())).jpeg({ quality: 86 }).toFile("public/images/play/plan/brand-field.jpg");
console.log("wrote public/images/play/plan/brand-field.jpg");
