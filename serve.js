"use strict";

const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { exec } = require("node:child_process");

const ROOT = __dirname;
const HOST = "127.0.0.1";
const PORT = 8765;
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

function sendFile(req, res) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, `http://${HOST}`).pathname);
  } catch {
    res.writeHead(400).end("Bad request");
    return;
  }
  if (pathname === "/") pathname = "/app/";

  const filePath = path.resolve(ROOT, `.${pathname}`);
  if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
    res.writeHead(403).end("Forbidden");
    return;
  }

  fs.stat(filePath, (statError, stat) => {
    const target = !statError && stat.isDirectory() ? path.join(filePath, "index.html") : filePath;
    fs.readFile(target, (readError, data) => {
      if (readError) {
        res.writeHead(readError.code === "ENOENT" ? 404 : 500).end("File not found");
        return;
      }
      res.writeHead(200, {
        "Content-Type": MIME[path.extname(target).toLowerCase()] || "application/octet-stream",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(data);
    });
  });
}

const server = http.createServer(sendFile);
server.on("error", error => {
  if (error.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use. Close the other SIM window first.`);
  } else {
    console.error(`Could not start the local SIM server: ${error.message}`);
  }
  process.exitCode = 1;
});
server.listen(PORT, HOST, () => {
  const url = `http://${HOST}:${PORT}/app/`;
  console.log(`SIM Building Performance Platform: ${url}`);
  console.log("This server listens on this computer only. Press Ctrl+C to stop.");
  if (!process.argv.includes("--no-browser")) {
    exec(`start "" "${url}"`, { windowsHide: true }, error => {
      if (error) console.log("Open the URL above in your browser.");
    });
  }
});

