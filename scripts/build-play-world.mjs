import sharp from "sharp";
import fs from "node:fs";

const key = "public/images/play/keyart.png";

function lerp(a, b, t) {
  return Math.round(a + (b - a) * t);
}

async function raw(file) {
  return sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
}

async function cut(file, keep) {
  const { data, info } = await raw(file);
  for (let i = 0; i < data.length; i += 4) {
    if (!keep(data[i], data[i + 1], data[i + 2], data[i + 3])) data[i + 3] = 0;
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

function isCloud(r, g, b) {
  return r > 210 && g > 220 && b > 230 && r + g + b > 680;
}

function isSky(r, g, b) {
  return b > 150 && b > r + 25 && g > 90;
}

async function skyline(file) {
  return cut(file, (r, g, b) => !isSky(r, g, b) && !(r > 40 && r < 90 && g < 50 && b < 50));
}

async function bushCut(file) {
  return cut(file, (r, g, b) => {
    const grass = g > 120 && g > r + 8 && g > b;
    const leaf = g > 70 && g > r + 12 && g > b + 8;
    const flower = r > 220 && g > 220 && b > 200;
    const yellow = r > 220 && g > 180 && b < 120;
    return leaf || flower || (grass && g < 170);
  });
}

async function coneCut() {
  const buf = await sharp(key).extract({ left: 8, top: 1036, width: 78, height: 92 }).png().toBuffer();
  return cut(buf, (r, g, b) => {
    const orange = r > 180 && g > 60 && g < 170 && b < 90;
    const white = r > 220 && g > 220 && b > 210;
    const dark = r < 50 && g < 50 && b < 50;
    return orange || white || dark;
  });
}

async function barrierCut() {
  const buf = await sharp(key).extract({ left: 800, top: 1010, width: 140, height: 110 }).png().toBuffer();
  return cut(buf, (r, g, b) => {
    const orange = r > 180 && g > 70 && g < 180 && b < 100;
    const white = r > 215 && g > 215 && b > 200;
    const wood = r > 70 && r < 150 && g > 40 && g < 110 && b < 70 && r > g;
    return orange || white || wood;
  });
}

async function pileCut() {
  const buf = await sharp(key).extract({ left: 858, top: 868, width: 82, height: 78 }).png().toBuffer();
  return cut(buf, (r, g, b) => {
    const rock = r > 70 && r < 190 && g > 50 && g < 160 && b < 130 && Math.abs(r - g) < 40;
    const dark = r < 60 && g < 55 && b < 50;
    return rock || dark;
  });
}

function skyBuffer(w, h, horizon) {
  const buf = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    const t = Math.min(1, y / horizon);
    const r = lerp(2, 168, t);
    const g = lerp(151, 214, t);
    const b = lerp(250, 245, t);
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      buf[i] = r;
      buf[i + 1] = g;
      buf[i + 2] = b;
      buf[i + 3] = 255;
    }
  }
  return buf;
}

async function grassField(w, h) {
  const tile = await sharp(key).extract({ left: 0, top: 1052, width: 42, height: 40 }).resize(84, 80).png().toBuffer();
  const base = await sharp({
    create: { width: w, height: h, channels: 4, background: { r: 92, g: 176, b: 62, alpha: 1 } },
  }).png().toBuffer();
  const stamps = [];
  for (let y = 0; y < h; y += 72) {
    for (let x = 0; x < w; x += 76) {
      stamps.push({
        input: tile,
        left: x + ((y / 72) % 2 === 0 ? 0 : 28),
        top: y,
      });
    }
  }
  return sharp(base).composite(stamps).png().toBuffer();
}

async function dirtPad(w, h) {
  const tex = await sharp("art/regions/pad-dirt.png").resize(w, h, { fit: "fill" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(w * h * 4);
  const cx = w / 2;
  const cy = h / 2;
  const rx = w / 2 - 2;
  const ry = h / 2 - 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const nx = (x - cx) / rx;
      const ny = (y - cy) / ry;
      const d = nx * nx + ny * ny;
      const i = (y * w + x) * 4;
      if (d > 1) continue;
      const src = (y * w + x) * 4;
      const edge = d > 0.9;
      out[i] = edge ? 214 : tex.data[src];
      out[i + 1] = edge ? 196 : tex.data[src + 1];
      out[i + 2] = edge ? 160 : tex.data[src + 2];
      out[i + 3] = 255;
    }
  }
  return sharp(out, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

async function dirtRect(w, h) {
  return sharp("art/regions/pad-dirt.png").resize(w, h, { fit: "fill" }).png().toBuffer();
}

async function compose(kind) {
  const spec = {
    yard: { w: 900, h: 1400, horizon: 430, pad: { x: 90, y: 520, w: 720, h: 620 } },
    scoop: { w: 720, h: 960, horizon: 300, pad: { x: 50, y: 390, w: 620, h: 430 } },
    puzzle: { w: 720, h: 960, horizon: 280, pad: { x: 36, y: 340, w: 648, h: 520 } },
    farm: { w: 720, h: 960, horizon: 280, lanes: true },
    defense: { w: 720, h: 720, horizon: 0, path: true },
  }[kind];
  const { w, h, horizon } = spec;
  const layers = [];
  if (horizon > 0) {
    const sky = skyBuffer(w, h, horizon + 40);
    layers.push({ input: await sharp(sky, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer(), left: 0, top: 0 });
    const cloudL = await cut("art/regions/sky-tl.png", isCloud);
    const cloudR = await cut("art/regions/sky-tr.png", isCloud);
    layers.push({ input: await sharp(cloudL).resize(Math.round(w * 0.38)).png().toBuffer(), left: -10, top: 18 });
    layers.push({ input: await sharp(cloudR).resize(Math.round(w * 0.4)).png().toBuffer(), left: Math.round(w * 0.62), top: 28 });
    const leftSky = await skyline("art/regions/edge-l2.png");
    const rightSky = await skyline("art/regions/edge-r2.png");
    layers.push({ input: await sharp(leftSky).resize(Math.round(w * 0.28), Math.round(horizon * 0.55)).png().toBuffer(), left: 0, top: horizon - Math.round(horizon * 0.42) });
    layers.push({ input: await sharp(rightSky).resize(Math.round(w * 0.3), Math.round(horizon * 0.55)).png().toBuffer(), left: Math.round(w * 0.7), top: horizon - Math.round(horizon * 0.42) });
    const grass = await grassField(w, h - horizon + 20);
    layers.push({ input: grass, left: 0, top: horizon - 8 });
  } else {
    layers.push({ input: await grassField(w, h), left: 0, top: 0 });
  }

  if (spec.pad) {
    layers.push({ input: await dirtPad(spec.pad.w, spec.pad.h), left: spec.pad.x, top: spec.pad.y });
  }
  if (spec.lanes) {
    const laneW = 118;
    const gap = 16;
    const total = laneW * 3 + gap * 2;
    const x0 = Math.round((w - total) / 2);
    for (let i = 0; i < 3; i++) {
      layers.push({ input: await dirtRect(laneW, h - horizon + 10), left: x0 + i * (laneW + gap), top: horizon - 4 });
    }
  }
  if (spec.path) {
    const path = await dirtRect(150, 150);
    const spots = [
      [40, 40], [250, 40], [460, 40],
      [460, 200], [250, 200],
      [250, 360], [460, 360],
      [460, 520], [250, 520], [40, 520],
    ];
    for (const [x, y] of spots) layers.push({ input: path, left: x, top: y });
  }

  const bushL = await bushCut("art/regions/bush-bl.png");
  const bushR = await bushCut("art/regions/bush-br.png");
  layers.push({ input: await sharp(bushL).resize(Math.round(w * 0.28)).png().toBuffer(), left: -8, top: h - Math.round(w * 0.16) });
  layers.push({ input: await sharp(bushR).resize(Math.round(w * 0.3)).png().toBuffer(), left: w - Math.round(w * 0.3), top: h - Math.round(w * 0.17) });

  if (kind === "yard" || kind === "scoop") {
    layers.push({ input: await sharp(await coneCut()).resize(78).png().toBuffer(), left: 28, top: h - 210 });
    layers.push({ input: await sharp(await barrierCut()).resize(150).png().toBuffer(), left: w - 190, top: h - 230 });
  }
  if (kind === "scoop" || kind === "yard") {
    layers.push({ input: await sharp(await pileCut()).resize(kind === "yard" ? 120 : 100).png().toBuffer(), left: kind === "yard" ? 700 : 540, top: kind === "yard" ? 980 : 700 });
  }

  const base = layers.shift();
  const img = sharp(base.input).composite(layers);
  await img.png().toFile(`art/world/${kind}.png`);
  console.log(kind, "built");
}

fs.mkdirSync("art/world", { recursive: true });
fs.mkdirSync("art/props", { recursive: true });
await sharp(await coneCut()).toFile("art/props/cone.png");
await sharp(await barrierCut()).toFile("art/props/barrier.png");
await sharp(await pileCut()).toFile("art/props/pile.png");
await sharp(await cut("art/regions/sky-tl.png", isCloud)).toFile("art/props/cloud-l.png");
for (const kind of ["yard", "scoop", "puzzle", "farm", "defense"]) await compose(kind);
