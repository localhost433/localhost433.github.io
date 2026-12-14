#!/usr/bin/env node
/*
 * Pre-transpile artifact JSX → JS so the browser does not need to download or
 * run Babel at runtime. For each `*.jsx` under notes/artifacts/ and
 * notes/courses/<id>/demos/ this writes a sibling `*.js` (same Babel transform
 * the runtime host used to do). note.js prefers the `.js` and, when every piece
 * of an artifact is precompiled, the iframe host skips loading Babel entirely.
 *
 * Run:  npm install   (once, to get @babel/standalone)
 *       npm run build:artifacts
 * The generated .js files are committed. If one is missing, the runtime falls
 * back to fetching the .jsx and compiling it with Babel.
 */
"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads");

const ROOT = path.resolve(__dirname, "..");

function compile(src) {
  const Babel = require("@babel/standalone");
  const code = fs.readFileSync(src, "utf8");
  const { code: out } = Babel.transform(code, {
    presets: ["react"],
    sourceType: "module",
    filename: path.basename(src),
  });
  const banner = "/* AUTO-GENERATED from " + path.basename(src) +
    " by `npm run build:artifacts`. Do not edit. */\n";
  fs.writeFileSync(src.replace(/\.jsx$/, ".js"), banner + out);
}

// A worker compiles its share of the files; the main thread only reports.
if (!isMainThread) {
  workerData.forEach(compile);
  parentPort.postMessage("done");
  return;
}

const sources = [];

const globalKit = path.join(ROOT, "notes/artifacts/kit.jsx");
if (fs.existsSync(globalKit)) sources.push(globalKit);

const coursesDir = path.join(ROOT, "notes/courses");
if (fs.existsSync(coursesDir)) {
  for (const course of fs.readdirSync(coursesDir)) {
    const demos = path.join(coursesDir, course, "demos");
    if (!fs.existsSync(demos)) continue;
    for (const f of fs.readdirSync(demos)) {
      if (f.endsWith(".jsx")) sources.push(path.join(demos, f));
    }
  }
}

// Optional file arguments compile just those (several demos are often built at once).
const only = process.argv.slice(2).map((f) => path.resolve(f));
const todo = only.length ? only.filter((f) => f.endsWith(".jsx")) : sources;

// Babel is CPU-bound (~10 ms per file), so a full build spreads the files over
// worker threads, biggest first onto the least-loaded worker. Output bytes and
// the log order are the same as compiling them one by one. On a 6-core/12-thread
// laptop 3 workers was fastest (2.4 s vs 4.4 s serial); 6 and 12 were slower,
// as each worker loads and warms up its own Babel and all-core clocks drop.
async function main() {
  const workers = Math.min(Math.ceil(os.availableParallelism() / 4), Math.ceil(todo.length / 16));
  if (workers <= 1) todo.forEach(compile);
  else {
    const shares = Array.from({ length: workers }, () => ({ bytes: 0, files: [] }));
    const bySize = todo.map((f) => [fs.statSync(f).size, f]).sort((a, b) => b[0] - a[0]);
    for (const [size, f] of bySize) {
      const s = shares.reduce((a, b) => (b.bytes < a.bytes ? b : a));
      s.bytes += size;
      s.files.push(f);
    }
    await Promise.all(shares.map(({ files }) => new Promise((resolve, reject) => {
      new Worker(__filename, { workerData: files }).on("message", resolve).on("error", reject);
    })));
  }
  for (const src of todo) {
    console.log("  " + path.relative(ROOT, src) + "  ->  " + path.relative(ROOT, src.replace(/\.jsx$/, ".js")));
  }
  console.log("compiled " + todo.length + " artifact file(s).");
}
main().catch((err) => { console.error(err); process.exit(1); });
