import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(".");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const out = path.join(ROOT, "art/world/yard-render.png");
const url = "http://localhost:4177/art/world/render-yard.html?export=1";

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const before = fs.existsSync(out) ? fs.statSync(out).mtimeMs : 0;
  const proc = spawn(
    CHROME,
    [
      "--headless=new",
      "--disable-gpu",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      `--window-size=900,1400`,
      "--virtual-time-budget=20000",
      url,
    ],
    { stdio: "ignore" },
  );
  for (let i = 0; i < 40; i++) {
    await wait(500);
    if (fs.existsSync(out) && fs.statSync(out).mtimeMs > before + 50) {
      proc.kill();
      console.log("yard", out, fs.statSync(out).size);
      return;
    }
  }
  proc.kill();
  throw new Error("yard export timed out");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});