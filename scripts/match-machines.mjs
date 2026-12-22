import sharp from "sharp";

const key = await sharp("public/images/play/keyart.png").removeAlpha().raw().toBuffer({ resolveWithObject: true });
const kw = key.info.width;
const kh = key.info.height;

const names = ["yanmar", "johndeere", "manitou", "wirtgen", "voegle", "gehl", "hamm", "kleemann"];

async function loadSprite(name) {
  const img = await sharp(`public/images/play/${name}.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return img;
}

function scoreAt(sprite, sw, sh, scale, ox, oy) {
  const dw = Math.round(sw * scale);
  const dh = Math.round(sh * scale);
  let err = 0;
  let n = 0;
  for (let y = 0; y < dh; y += 3) {
    const ky = oy + y;
    if (ky < 0 || ky >= kh) continue;
    const sy = Math.min(sh - 1, Math.round(y / scale));
    for (let x = 0; x < dw; x += 3) {
      const kx = ox + x;
      if (kx < 0 || kx >= kw) continue;
      const sx = Math.min(sw - 1, Math.round(x / scale));
      const si = (sy * sw + sx) * 4;
      if (sprite[si + 3] < 220) continue;
      const ki = (ky * kw + kx) * 3;
      err += Math.abs(sprite[si] - key.data[ki]) + Math.abs(sprite[si + 1] - key.data[ki + 1]) + Math.abs(sprite[si + 2] - key.data[ki + 2]);
      n++;
    }
  }
  if (n < 40) return 1e9;
  return err / n;
}

for (const name of names) {
  const sprite = await loadSprite(name);
  const sw = sprite.info.width;
  const sh = sprite.info.height;
  let best = { score: 1e9, scale: 0, x: 0, y: 0 };
  for (let scale = 0.32; scale <= 0.62; scale += 0.03) {
    const dw = Math.round(sw * scale);
    const dh = Math.round(sh * scale);
    for (let y = 430; y < 760; y += 8) {
      for (let x = -20; x < kw - dw + 30; x += 8) {
        const score = scoreAt(sprite.data, sw, sh, scale, x, y);
        if (score < best.score) best = { score, scale, x, y };
      }
    }
  }
  // refine
  const base = best;
  for (let scale = base.scale - 0.03; scale <= base.scale + 0.03; scale += 0.01) {
    for (let y = base.y - 8; y <= base.y + 8; y += 2) {
      for (let x = base.x - 8; x <= base.x + 8; x += 2) {
        const score = scoreAt(sprite.data, sw, sh, scale, x, y);
        if (score < best.score) best = { score, scale: Number(scale.toFixed(2)), x, y };
      }
    }
  }
  console.log(name, best);
}
