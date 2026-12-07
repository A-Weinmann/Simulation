"use strict";

const fs = require("node:fs");
const path = require("node:path");

const root = __dirname;
require("./build.js")();
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const sources = [
  "data/raw/results/A2_Ergebnisse_final.csv",
  "config/scenarios.json",
  "config/hpcs.json",
  "config/constructions.json",
  "config/optimization.json"
];
const embedded = Object.fromEntries(sources.map(file => ["/" + file, read(file)]));
const json = JSON.stringify(embedded).replaceAll("<", "\\u003c");

const page = read("app/index.html")
  .replace('<link rel="stylesheet" href="/app/style.css">',
    () => "<style>\n" + read("app/style.css") + "\n</style>")
  .replace(/<script src="\/(app\/[^"]+)" defer><\/script>/g, (_, file) =>
    "<script>\n" + read(file).replace(/<\/script/gi, "<\\/script") + "\n</script>")
  .replace("<body>", () => "<body>\n<script>window.SIM_FILES=" + json + ";</script>");

const output = path.resolve(process.argv[2] || path.join(root, "SIM_Offline.html"));
fs.writeFileSync(output, page);
console.log(output);
