import http from "http";
import fs from "fs";
import path from "path";

const root = process.cwd();
const types = {
  ".html": "text/html; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".js": "text/javascript",
  ".css": "text/css",
};

http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || "/").split("?")[0]);
  if (req.method === "POST" && url === "/save-png") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      try {
        const { relPath, data } = JSON.parse(body);
        const file = path.normalize(path.join(root, relPath));
        if (!file.startsWith(root) || path.extname(file).toLowerCase() !== ".png") {
          res.writeHead(400);
          res.end("bad path");
          return;
        }
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, Buffer.from(data, "base64"));
        res.writeHead(200, { "content-type": "text/plain" });
        res.end("ok");
      } catch {
        res.writeHead(400);
        res.end("bad body");
      }
    });
    return;
  }
  const file = path.normalize(path.join(root, url));
  if (!file.startsWith(root)) {
    res.writeHead(403);
    res.end();
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("missing");
      return;
    }
    res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
}).listen(4177, () => console.log("art server 4177"));
