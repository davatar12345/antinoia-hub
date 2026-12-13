import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const PORT = Number(process.env.PORT || 3000);
const ROOT_DIR = process.cwd();
const SRC_ASSETS_DIR = path.resolve(ROOT_DIR, "src", "assets");
const DIST_SRC_ASSETS_DIR = path.resolve(ROOT_DIR, "dist", "src", "assets");
const PUBLIC_ASSETS_DIR = path.resolve(ROOT_DIR, "public", "assets");
const DIST_PUBLIC_ASSETS_DIR = path.resolve(ROOT_DIR, "dist", "public", "assets");

const MIME_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

function resolveAssetFile(urlPath) {
  let rel = "";
  let baseDirs = [];
  if (urlPath.startsWith("/src/assets/")) {
    rel = decodeURIComponent(urlPath.slice("/src/assets/".length));
    baseDirs = [SRC_ASSETS_DIR, DIST_SRC_ASSETS_DIR];
  } else if (urlPath.startsWith("/assets/")) {
    rel = decodeURIComponent(urlPath.slice("/assets/".length));
    baseDirs = [PUBLIC_ASSETS_DIR, DIST_PUBLIC_ASSETS_DIR];
  } else {
    return null;
  }
  if (!rel || rel.includes("..")) return null;
  for (const baseDir of baseDirs) {
    const candidate = path.resolve(baseDir, rel);
    if (!candidate.startsWith(baseDir + path.sep)) continue;
    try {
      const stat = fs.statSync(candidate);
      if (stat.isFile()) return candidate;
    } catch {}
  }
  return null;
}

const server = http.createServer((req, res) => {
  const reqUrl = (req.url || "/").split("?")[0];
  if (reqUrl === "/favicon.ico") {
    res.writeHead(204);
    return res.end();
  }

  if (reqUrl.startsWith("/src/assets/") || reqUrl.startsWith("/assets/")) {
    const filePath = resolveAssetFile(reqUrl);
    if (!filePath) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Not found");
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable"
    });
    return fs.createReadStream(filePath).pipe(res);
  }

  const indexPath = fs.existsSync(path.join(ROOT_DIR, "index.html"))
    ? path.join(ROOT_DIR, "index.html")
    : path.join(ROOT_DIR, "dist", "index.html");
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  fs.createReadStream(indexPath).pipe(res);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server listening on http://0.0.0.0:${PORT}`);
});
