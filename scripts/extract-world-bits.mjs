import sharp from "sharp";
import fs from "node:fs";

fs.mkdirSync("art/props", { recursive: true });
const key = "public/images/play/keyart.png";

async function load(file, box) {
  let img = sharp(file);
  if (box) img = img.extract(box);
  return img.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
}

function sat(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}

async function saveKeyed(name, data, info) {
  const png = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
  await sharp(png).toFile(`art/props/${name}.png`);
  const mag = Buffer.alloc(info.width * info.height * 3);
  for (let i = 0, p = 0; i < data.length; i += 4, p += 3) {
    const a = data[i + 3] / 255;
    mag[p] = Math.round(data[i] * a + 255 * (1 - a));
    mag[p + 1] = Math.round(data[i + 1] * a);
    mag[p + 2] = Math.round(data[i + 2] * a + 255 * (1 - a));
  }
  await sharp(mag, { raw: { width: info.width, height: info.height, channels: 3 } }).png().toFile(`art/props/${name}-preview.png`);
}

async function cloud(name, box) {
  const { data, info } = await load(key, box);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const sky = b > 175 && r < 90 && g > 110 && b > r + 70;
    const bright = r + g + b;
    const pale = bright > 560 && sat(r, g, b) < 0.28;
    const soft = bright > 500 && r > 90 && g > 150 && b > 200 && sat(r, g, b) < 0.38;
    if (sky || (!pale && !soft)) {
      data[i + 3] = 0;
      continue;
    }
    const edge = Math.max(0, Math.min(1, (bright - 500) / 90));
    data[i + 3] = Math.round(255 * (pale ? 1 : edge));
  }
  await saveKeyed(name, data, info);
}

async function foliage(name, box) {
  const { data, info } = await load(key, box);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const sky = b > 170 && r < 120 && b > r + 40 && g > 140;
    const machineRed = r > 150 && r > g + 40 && r > b + 40;
    const machineYellow = r > 180 && g > 140 && b < 90;
    const machineOrange = r > 180 && g > 70 && g < 160 && b < 80;
    const black = r < 45 && g < 45 && b < 50;
    const whiteCab = r > 200 && g > 200 && b > 190 && sat(r, g, b) < 0.12;
    const glass = b > 140 && g > 140 && r < 160 && b > r + 20 && sat(r, g, b) > 0.18 && r > 70;
    const tree = g > 70 && g > r + 6 && g + 8 >= b && r < 190;
    const city = b > 150 && g > 140 && r > 90 && r < 190 && b > r + 8 && sat(r, g, b) < 0.35;
    const trunk = r > 70 && r < 150 && g > 40 && g < 110 && b < 70 && r > g;
    if (sky || machineRed || machineYellow || machineOrange || black || whiteCab || glass || !(tree || city || trunk)) {
      data[i + 3] = 0;
    }
  }
  await saveKeyed(name, data, info);
}

function keepConnected(data, w, h, seedX, seedY, accept) {
  const seen = new Uint8Array(w * h);
  const stack = [[seedX, seedY]];
  const keep = new Uint8Array(w * h);
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const idx = y * w + x;
    if (seen[idx]) continue;
    seen[idx] = 1;
    const i = idx * 4;
    if (!accept(data[i], data[i + 1], data[i + 2])) continue;
    keep[idx] = 1;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  for (let idx = 0; idx < w * h; idx++) {
    if (!keep[idx]) data[idx * 4 + 3] = 0;
  }
}

async function prop(name, box, seed, accept) {
  const { data, info } = await load(key, box);
  keepConnected(data, info.width, info.height, seed[0], seed[1], accept);
  await saveKeyed(name, data, info);
}

const coneAccept = (r, g, b) => {
  const orange = r > 170 && g > 50 && g < 180 && b < 110 && r > g;
  const white = r > 200 && g > 200 && b > 190;
  const shade = r > 90 && r < 180 && g > 40 && g < 120 && b < 80 && r > g;
  return orange || white || shade;
};
const starAccept = (r, g, b) => r > 200 && g > 160 && b < 140;
const flowerAccept = (r, g, b) => (r > 220 && g > 220 && b > 200) || (r > 210 && g > 170 && b < 120);
const barrierAccept = (r, g, b) => {
  const orange = r > 170 && g > 70 && g < 190 && b < 120 && r > b + 40;
  const white = r > 200 && g > 200 && b > 190;
  const wood = r > 60 && r < 160 && g > 35 && g < 120 && b < 80 && r >= g - 4;
  return orange || white || wood;
};
const rockAccept = (r, g, b) => {
  const gray = Math.abs(r - g) < 28 && Math.abs(g - b) < 28 && r > 70 && r < 200;
  const dark = r < 70 && g < 70 && b < 70 && r > 25;
  return gray || dark;
};
const bushAccept = (r, g, b) => g > 70 && g > r + 8 && g > b && r < 170;
const grassAccept = (r, g, b) => g > 110 && g > r + 8 && g > b;

await cloud("cloud-l", { left: 0, top: 70, width: 175, height: 105 });
await cloud("cloud-r", { left: 780, top: 60, width: 161, height: 120 });
await foliage("trees-l", { left: 0, top: 500, width: 78, height: 200 });
await foliage("trees-r", { left: 860, top: 500, width: 81, height: 200 });
await foliage("trees-top-l", { left: 70, top: 520, width: 140, height: 90 });
await prop("cone", { left: 18, top: 1048, width: 80, height: 100 }, [40, 30], coneAccept);
await prop("star", { left: 40, top: 1128, width: 70, height: 60 }, [28, 28], starAccept);
await prop("flower", { left: 70, top: 1110, width: 50, height: 40 }, [20, 16], flowerAccept);
await prop("barrier", { left: 800, top: 1024, width: 130, height: 110 }, [70, 30], barrierAccept);
await prop("rocks", { left: 850, top: 868, width: 80, height: 70 }, [36, 28], rockAccept);
await prop("bush", { left: 0, top: 1024, width: 64, height: 80 }, [18, 40], bushAccept);
await prop("bush-bl", { left: 0, top: 1600, width: 140, height: 72 }, [30, 40], (r, g, b) => bushAccept(r, g, b) || flowerAccept(r, g, b));

console.log("extracted");
