"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { stripTypeScriptTypes } = require("node:module");

function buildScripts() {
  const sources = path.join(__dirname, "src");
  for (const file of fs.readdirSync(sources).filter(name => name.endsWith(".ts"))) {
    const source = fs.readFileSync(path.join(sources, file), "utf8");
    const output = stripTypeScriptTypes(source, { mode: "strip" });
    fs.writeFileSync(path.join(__dirname, "app", file.replace(/\.ts$/, ".js")),
      "// Generated from src/" + file + " by build.js.\n" + output);
  }
}

if (require.main === module) buildScripts();
module.exports = buildScripts;
