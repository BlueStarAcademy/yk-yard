import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { keyMagenta } from "./key-magenta.mjs";

const ROOT = path.resolve(".");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ids = ["office", "warehouse", "workshop", "hangar", "truck"];

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function exportOne(id) {
  const raw = path.join(ROOT, `art/world/sprite-${id}-raw.png`);
  const out = path.join(ROOT, `art/world/sprite-${id}.png`);
  const before = fs.existsSync(raw) ? fs.statSync(raw).mtimeMs : 0;
  const url = `http://localhost:4177/art/world/render-sprites.html?export=1&id=${id}`;
  const proc = spawn(
    CHROME,
    [
      "--headless=new",
      "--disable-gpu",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--window-size=512,512",
      "--virtual-time-budget=20000",
      url,
    ],
    { stdio: "ignore" },
  );
  for (let i = 0; i < 40; i++) {
    await wait(500);
    if (fs.existsSync(raw) && fs.statSync(raw).mtimeMs > before + 50) {
      proc.kill();
      await keyMagenta(raw, out);
      console.log(id, fs.statSync(out).size);
      return;
    }
  }
  proc.kill();
  throw new Error(`sprite export timed out: ${id}`);
}

for (const id of ids) {
  await exportOne(id);
}