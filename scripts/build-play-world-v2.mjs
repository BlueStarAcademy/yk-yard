import sharp from "sharp";
import fs from "node:fs";

fs.mkdirSync("art/world", { recursive: true });

const grassTile = await sharp("art/regions/grass-found.png").resize(96, 96, { kernel: "lanczos3" }).raw().toBuffer({ resolveWithObject: true });
const dirtTile = await sharp("art/regions/p-dirtB.png").resize(180, 180, { fit: "fill" }).raw().toBuffer({ resolveWithObject: true });

function clamp(v) {
  return Math.max(0, Math.min(255, v));
}

function sample(tile, x, y) {
  const w = tile.info.width;
  const h = tile.info.height;
  const sx = ((Math.floor(x) % w) + w) % w;
  const sy = ((Math.floor(y) % h) + h) % h;
  const i = (sy * w + sx) * tile.info.channels;
  return [tile.data[i], tile.data[i + 1], tile.data[i + 2]];
}

function grassAt(x, y) {
  const wobbleX = x + Math.sin(y * 0.035) * 10 + Math.sin(x * 0.02) * 6;
  const wobbleY = y + Math.cos(x * 0.03) * 8;
  const [r, g, b] = sample(grassTile, wobbleX, wobbleY);
  const shade = 0.92 + 0.08 * Math.sin(x * 0.017 + y * 0.013);
  return [clamp(r * shade), clamp(g * shade), clamp(b * shade * 0.98)];
}

function dirtAt(x, y) {
  const [r, g, b] = sample(dirtTile, x * 0.85 + y * 0.08, y * 0.9);
  return [r, g, b];
}

function skyAt(y, horizon) {
  const t = Math.max(0, Math.min(1, y / horizon));
  return [
    Math.round(18 + t * 120),
    Math.round(132 + t * 78),
    Math.round(236 + t * 12),
  ];
}

function inEllipse(x, y, cx, cy, rx, ry) {
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  return dx * dx + dy * dy;
}

async function stamp(base, file, left, top, width) {
  const img = sharp(file);
  const meta = await img.metadata();
  const height = Math.round((meta.height / meta.width) * width);
  const buf = await sharp(file).resize(width, height).png().toBuffer();
  return sharp(base).composite([{ input: buf, left: Math.round(left), top: Math.round(top) }]).png().toBuffer();
}

async function paint(w, h, kind) {
  const horizon = Math.round(h * 0.38);
  const buf = Buffer.alloc(w * h * 4);
  const path = [
    [0.12, 0.08], [0.88, 0.08], [0.88, 0.28], [0.12, 0.28], [0.12, 0.48],
    [0.88, 0.48], [0.88, 0.68], [0.12, 0.68], [0.12, 0.88], [0.5, 0.88], [0.5, 0.96],
  ];

  function nearPath(px, py) {
    let best = 1e9;
    for (let i = 1; i < path.length; i++) {
      const ax = path[i - 1][0] * w;
      const ay = path[i - 1][1] * h;
      const bx = path[i][0] * w;
      const by = path[i][1] * h;
      const dx = bx - ax;
      const dy = by - ay;
      const len2 = dx * dx + dy * dy || 1;
      let t = ((px - ax) * dx + (py - ay) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const qx = ax + dx * t;
      const qy = ay + dy * t;
      best = Math.min(best, Math.hypot(px - qx, py - qy));
    }
    return best;
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let rgb;
      if (kind !== "defense" && y < horizon) {
        rgb = skyAt(y, horizon);
      } else if (kind === "defense") {
        rgb = grassAt(x, y);
        const d = nearPath(x + 0.5, y + 0.5);
        const half = w * 0.055;
        if (d < half) {
          const dirt = dirtAt(x, y);
          const edge = Math.max(0, Math.min(1, (half - d) / 8));
          rgb = rgb.map((c, idx) => Math.round(c * (1 - edge) + dirt[idx] * edge));
          if (d > half - 5) rgb = rgb.map((c) => Math.round(c * 0.86));
        }
      } else {
        rgb = grassAt(x, y + 40);
        if (kind === "yard" || kind === "scoop") {
          const e = inEllipse(x, y, w * 0.5, h * (kind === "yard" ? 0.62 : 0.68), w * 0.4, h * 0.2);
          if (e < 1) {
            const dirt = dirtAt(x, y);
            const edge = e > 0.9 ? (e - 0.9) / 0.1 : 0;
            rgb = dirt.map((c, idx) => Math.round(c * (1 - edge) + rgb[idx] * edge));
            if (e > 0.82 && e < 0.96) rgb = rgb.map((c) => Math.round(c * 0.9));
          }
        }
        if (kind === "farm") {
          const t = Math.max(0, Math.min(1, (y - horizon) / (h - horizon)));
          const roadHalf = w * (0.16 + t * 0.22);
          const cx = w * 0.5;
          if (Math.abs(x - cx) < roadHalf) {
            const dirt = dirtAt(x, y);
            rgb = dirt;
            const lane = roadHalf / 3;
            if (Math.abs(Math.abs(x - cx) - lane) < 2) rgb = [236, 214, 160];
          }
        }
        if (kind === "puzzle") {
          const left = w * 0.12;
          const top = h * 0.34;
          const size = w * 0.76;
          if (x > left && x < left + size && y > top && y < top + size) {
            rgb = dirtAt(x, y);
            const edge = Math.min(x - left, left + size - x, y - top, top + size - y);
            if (edge < 8) rgb = rgb.map((c) => Math.round(c * 0.88));
          }
        }
      }
      buf[i] = rgb[0];
      buf[i + 1] = rgb[1];
      buf[i + 2] = rgb[2];
      buf[i + 3] = 255;
    }
  }
  return sharp(buf, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

async function decorate(buf, w, h, kind) {
  let out = buf;
  if (kind !== "defense") {
    out = await stamp(out, "art/props/cloud-l.png", w * 0.02, h * 0.04, Math.round(w * 0.34));
    out = await stamp(out, "art/props/cloud-r.png", w * 0.58, h * 0.07, Math.round(w * 0.36));
    out = await stamp(out, "art/props/city-l.png", w * 0.08, h * 0.28, Math.round(w * 0.12));
    out = await stamp(out, "art/props/trees-l.png", -8, h * 0.3, Math.round(w * 0.16));
    out = await stamp(out, "art/props/trees-r.png", w * 0.82, h * 0.3, Math.round(w * 0.18));
    out = await stamp(out, "art/props/trees-l.png", w * 0.18, h * 0.32, Math.round(w * 0.12));
    out = await stamp(out, "art/props/trees-r.png", w * 0.66, h * 0.32, Math.round(w * 0.12));
  }
  out = await stamp(out, "art/props/bush-bl.png", -10, h - Math.round(h * 0.12), Math.round(w * 0.28));
  out = await stamp(out, "art/props/bush.png", w * 0.78, h * 0.72, Math.round(w * 0.16));
  out = await stamp(out, "art/props/cone.png", w * 0.06, h * 0.62, Math.round(w * 0.1));
  out = await stamp(out, "art/props/star.png", w * 0.16, h * 0.78, Math.round(w * 0.08));
  out = await stamp(out, "art/props/barrier.png", w * 0.78, h * 0.58, Math.round(w * 0.16));
  if (kind === "yard" || kind === "scoop") {
    out = await stamp(out, "art/props/rocks.png", w * 0.7, h * 0.5, Math.round(w * 0.12));
  }
  return out;
}

const jobs = [
  ["yard", 900, 1400],
  ["scoop", 720, 960],
  ["farm", 720, 960],
  ["puzzle", 720, 960],
  ["defense", 720, 720],
];

for (const [kind, w, h] of jobs) {
  const painted = await paint(w, h, kind);
  const done = await decorate(painted, w, h, kind);
  await sharp(done).png().toFile(`art/world/${kind}.png`);
  console.log("wrote", kind);
}
