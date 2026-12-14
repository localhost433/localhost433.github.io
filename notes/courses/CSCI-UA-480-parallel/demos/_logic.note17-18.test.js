"use strict";
const { test, before } = require("node:test");
const assert = require("node:assert");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

// Notes 17 and 18 (CUDA), in the shape of _logic.test.js: the logic is ESM, reached with a
// dynamic import. No GPU is involved; these pin the index arithmetic and the limits.
const MOD = pathToFileURL(path.join(__dirname, "_logic.mjs")).href;
let L;
before(async () => { L = await import(MOD); });

/* ---- the global index (note 17) ---- */

test("4 blocks of 5 threads: global indices 0..19 in block-major order", () => {
  const r = L.cudaIndexRun({ n: 20, T: 5 });
  assert.strictEqual(r.B, 4);
  assert.deepStrictEqual(r.threads.map((x) => x.i), Array.from({ length: 20 }, (_, i) => i));
  assert.deepStrictEqual(r.threads.filter((x) => x.b === 2).map((x) => x.i), [10, 11, 12, 13, 14]);
  assert.strictEqual(r.missing + r.skips + r.out, 0);
});

test("n = 13, 4 threads per block: rounding up gives 4 blocks and 3 idle threads", () => {
  const r = L.cudaIndexRun({ n: 13, T: 4, blocks: "round-up" });
  assert.strictEqual(r.B, 4);
  assert.strictEqual(r.skips, 3);
  assert.strictEqual(r.missing, 0);
});

test("ceil of an int quotient gives 3 blocks for n = 13 and leaves element 12 out", () => {
  const r = L.cudaIndexRun({ n: 13, T: 4, blocks: "int-div" });
  assert.strictEqual(r.B, 3);
  assert.strictEqual(r.missing, 1);
  assert.ok(!r.threads.some((x) => x.i === 12));
});

test("without the bounds test the extra threads write past the end", () => {
  const r = L.cudaIndexRun({ n: 20, T: 8, guard: false });
  assert.strictEqual(r.out, 4);
  assert.deepStrictEqual(r.threads.filter((x) => x.status === "out").map((x) => x.i), [20, 21, 22, 23]);
});

/* ---- vector.cu (note 17) ---- */

test("vector.cu as written: inhost ends 0..99, block b writes row b", () => {
  const run = L.vectorCuRun("asis");
  assert.deepStrictEqual(run.map((s) => s.key), L.VECTOR_CU_STEPS);
  const end = run.at(-1);
  assert.deepStrictEqual(end.host, Array.from({ length: 100 }, (_, i) => i));
  const launch = run.find((s) => s.key === "launch");
  assert.strictEqual(launch.writer[37], 3);
  assert.strictEqual(launch.oob, 0);
  assert.ok(run.find((s) => s.key === "malloc").device.every((x) => x === null));
});

test("vector.cu with 5 blocks: the upper half comes back uninitialized", () => {
  const end = L.vectorCuRun("half").at(-1);
  assert.deepStrictEqual(end.host.slice(0, 50), Array.from({ length: 50 }, (_, i) => i));
  assert.ok(end.host.slice(50).every((x) => x === null));
});

test("vector.cu copying 40 bytes: 10 ints come back, the rest stay 0", () => {
  const end = L.vectorCuRun("bytes40").at(-1);
  assert.strictEqual(end.copied, 10);
  assert.deepStrictEqual(end.host.slice(8, 12), [8, 9, 0, 0]);
});

test("vector.cu with BLKS and THREADSPBLKS: 924 stores past the 100 ints", () => {
  const run = L.vectorCuRun("macros");
  const launch = run.find((s) => s.key === "launch");
  assert.strictEqual(launch.oob, 4 * 256 - 100);
  assert.ok(launch.writer.every((b) => b === 0));
});

/* ---- matrix multiplication (notes 17 and 18) ---- */

test("one thread's dot product matches the full product", () => {
  const P = L.matmulProduct();
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const st = L.matmulThreadRun({ tx, ty });
      assert.strictEqual(st.length, 6);
      assert.strictEqual(st.at(-1).Pvalue, P[ty * 4 + tx]);
      assert.deepStrictEqual(st.filter((x) => x.key === "k").map((x) => x.mi), [0, 1, 2, 3].map((k) => ty * 4 + k));
      assert.deepStrictEqual(st.filter((x) => x.key === "k").map((x) => x.ni), [0, 1, 2, 3].map((k) => k * 4 + tx));
    }
  }
});

test("tiled kernel: Row and Col recover the element for every tile size", () => {
  for (const W of [4, 8]) {
    for (const tile of [1, 2, 4]) {
      for (let row = 0; row < W; row++) {
        for (let col = 0; col < W; col++) {
          const o = L.tiledOwner({ W, tile, row, col });
          assert.strictEqual(o.Row, row);
          assert.strictEqual(o.Col, col);
          assert.ok(o.tx < tile && o.ty < tile);
        }
      }
      assert.strictEqual(L.tiledOwner({ W, tile, row: 0, col: 0 }).blocks, (W / tile) ** 2);
    }
  }
  assert.deepStrictEqual(
    (({ bx, by, tx, ty }) => ({ bx, by, tx, ty }))(L.tiledOwner({ W: 4, tile: 2, row: 1, col: 2 })),
    { bx: 1, by: 0, tx: 0, ty: 1 });
});

/* ---- launch limits and blocks per SM (note 18) ---- */

test("one block of 32 x 32 fails on compute capability 1.3 and runs from 3.0 on", () => {
  const cfg = L.matmulLaunch("one", 32);
  assert.strictEqual(L.launchCheck(L.LAUNCH_LIMITS.cc13, cfg).ok, false);
  assert.strictEqual(L.launchCheck(L.LAUNCH_LIMITS.cc30, cfg).ok, true);
  assert.strictEqual(L.launchCheck(L.LAUNCH_LIMITS.cc30, L.matmulLaunch("one", 64)).ok, false);
  const t = L.launchCheck(L.LAUNCH_LIMITS.cc13, L.matmulLaunch("tiled", 1024));
  assert.strictEqual(t.ok, true);
  assert.strictEqual(t.blocks, 64 * 64);
});

test("GT200 exercise: 8 x 8 gives 512 threads, 16 x 16 gives 1024, 32 x 32 does not launch", () => {
  const gt = L.SM_DEVICES.find((d) => d.key === "gt200");
  assert.deepStrictEqual([L.blockFit(gt, 8).blocks, L.blockFit(gt, 8).threads, L.blockFit(gt, 8).limitedBy], [8, 512, "blocks"]);
  assert.deepStrictEqual([L.blockFit(gt, 16).blocks, L.blockFit(gt, 16).threads], [4, 1024]);
  assert.strictEqual(L.blockFit(gt, 32).ok, false);
});

test("later GPUs: Fermi holds one 32 x 32 block, Volta fills with 8 x 8", () => {
  const dev = (k) => L.SM_DEVICES.find((d) => d.key === k);
  assert.strictEqual(L.blockFit(dev("fermi"), 32).threads, 1024);
  assert.strictEqual(L.blockFit(dev("fermi"), 16).threads, 1536);
  assert.strictEqual(L.blockFit(dev("kepler"), 8).threads, 1024);
  assert.strictEqual(L.blockFit(dev("volta"), 8).limitedBy, "both");
  assert.strictEqual(L.blockFit(dev("volta"), 8).warps, 64);
});
