import fs from "node:fs";
import path from "node:path";

const src = "C:/Users/OwnerPC/OneDrive/바탕 화면/YK_PLAY_캐주얼게임_개발가이드.pdf";
const outDir = "art/plan";
fs.mkdirSync(outDir, { recursive: true });
const buf = fs.readFileSync(src);
console.log("pdf bytes", buf.length);

function findAll(sig) {
  const hits = [];
  for (let i = 0; i < buf.length - sig.length; i++) {
    let ok = true;
    for (let j = 0; j < sig.length; j++) {
      if (buf[i + j] !== sig[j]) {
        ok = false;
        break;
      }
    }
    if (ok) hits.push(i);
  }
  return hits;
}

const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const pngEnds = [0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82];
const pngStarts = findAll(pngSig);
console.log("png starts", pngStarts.length);
pngStarts.forEach((start, index) => {
  let end = -1;
  for (let i = start; i < buf.length - 8; i++) {
    let ok = true;
    for (let j = 0; j < 8; j++) if (buf[i + j] !== pngEnds[j]) ok = false;
    if (ok) {
      end = i + 8;
      break;
    }
  }
  if (end < 0) return;
  const file = path.join(outDir, `png-${index}.png`);
  fs.writeFileSync(file, buf.subarray(start, end));
  console.log(file, end - start);
});

const jpgStarts = [];
for (let i = 0; i < buf.length - 3; i++) {
  if (buf[i] === 0xff && buf[i + 1] === 0xd8 && buf[i + 2] === 0xff) jpgStarts.push(i);
}
console.log("jpg starts", jpgStarts.length);
jpgStarts.forEach((start, index) => {
  let end = -1;
  for (let i = start + 3; i < buf.length - 1; i++) {
    if (buf[i] === 0xff && buf[i + 1] === 0xd9) {
      end = i + 2;
      break;
    }
  }
  if (end < 0 || end - start < 2000) return;
  const file = path.join(outDir, `jpg-${index}.jpg`);
  fs.writeFileSync(file, buf.subarray(start, end));
  console.log(file, end - start);
});
