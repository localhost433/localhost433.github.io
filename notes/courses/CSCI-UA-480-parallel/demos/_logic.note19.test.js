"use strict";
const { test, before } = require("node:test");
const assert = require("node:assert");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

// Note 19 (CUDA III): the shared-memory kernel's phases, its traffic, and the SM limits.
const MOD = pathToFileURL(path.join(__dirname, "_logic.mjs")).href;
let L;
before(async () => { L = await import(MOD); });

test("every block of the tiled kernel ends with its tile of the product", () => {
  const P = L.matmulProduct();
  for (const [bx, by] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const s = L.tiledPhaseRun({ bx, by });
    const last = s[s.length - 1];
    assert.strictEqual(last.key, "store");
    for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
      assert.strictEqual(last.Pvalue[ty][tx], P[(by * 2 + ty) * 4 + bx * 2 + tx]);
    }
    assert.strictEqual(last.loads, 16);
    assert.strictEqual(last.untiled, 32);
  }
});

test("Width 4, TILE_WIDTH 2: two phases of load, sync, two k steps, sync", () => {
  const keys = L.tiledPhaseRun({ bx: 1, by: 0 }).map((x) => x.key);
  assert.deepStrictEqual(keys, ["init", "load", "sync1", "k", "k", "sync2", "load", "sync1", "k", "k", "sync2", "store"]);
});

test("phase 1 of block (1, 0): thread (tx, ty) loads Md[ty][2 + tx] and Nd[2 + ty][2 + tx]", () => {
  const ld = L.tiledPhaseRun({ bx: 1, by: 0 }).filter((x) => x.key === "load")[1];
  assert.deepStrictEqual([ld.Mds[1][0].r, ld.Mds[1][0].c], [1, 2]);
  assert.deepStrictEqual([ld.Nds[1][0].r, ld.Nds[1][0].c], [3, 2]);
  assert.strictEqual(ld.Mds[1][0].v, L.MATMUL_M[1 * 4 + 2]);
});

test("traffic: tiling divides global loads by TILE_WIDTH and raises CGMA to it", () => {
  const t = L.tiledTraffic(1024, 16);
  assert.strictEqual(t.phases, 64);
  assert.strictEqual(t.perThreadTiled, 128);
  assert.strictEqual(t.perThreadUntiled, 2048);
  assert.strictEqual(t.untiled / t.tiled, 16);
  assert.strictEqual(t.cgmaUntiled, 1);
  assert.strictEqual(t.cgmaTiled, 16);
  assert.strictEqual(t.sharedBytesPerBlock, 2048);
  assert.strictEqual(L.tiledTraffic(1024, 32).phases, 32);
});

test("G80: CGMA 1 feeds 21.6 GFLOPS, CGMA 16 feeds 345.6", () => {
  assert.strictEqual(L.memoryBound(L.G80_MEM, 1).operands, 21.6);
  assert.ok(Math.abs(L.memoryBound(L.G80_MEM, 16).gflops - 345.6) < 1e-9);
  assert.strictEqual(L.memoryBound(L.G80_MEM, 16).bound, "memory");
  assert.strictEqual(L.memoryBound({ bandwidth: 200, peak: 1000 }, 1).gflops, 50);
  assert.strictEqual(L.memoryBound({ bandwidth: 200, peak: 1000 }, 20).bound, "compute");
});

test("G80 registers: 10 per thread keeps 768 threads, 11 drops to 512", () => {
  const ten = L.smOccupancy(L.G80_SM, { threads: 256, regs: 10 });
  assert.deepStrictEqual([ten.blocks, ten.threads], [3, 768]);
  assert.deepStrictEqual(ten.binding.sort(), ["regs", "threads"]);
  const eleven = L.smOccupancy(L.G80_SM, { threads: 256, regs: 11 });
  assert.deepStrictEqual([eleven.blocks, eleven.threads, eleven.binding], [2, 512, ["regs"]]);
  assert.strictEqual(Math.floor(8192 / 768), 10);
});

test("G80 shared memory: 2 KB per block allows 8 blocks, 5 KB only 3", () => {
  assert.strictEqual(L.smOccupancy(L.G80_SM, { threads: 64, smem: 2048 }).limits.smem, 8);
  const five = L.smOccupancy(L.G80_SM, { threads: 64, smem: 5 * 1024 });
  assert.deepStrictEqual([five.blocks, five.binding], [3, ["smem"]]);
  // 16 x 16 tiles: 2 KB each, but 768 / 256 = 3 blocks by threads
  const tile = L.smOccupancy(L.G80_SM, { threads: 256, regs: 10, smem: 2048 });
  assert.strictEqual(tile.blocks, 3);
  assert.ok(!tile.binding.includes("smem"));
});

test("quick exercise 1: 1536 threads and 4 blocks per SM, 512-thread blocks fill it", () => {
  const sm = { threadsPerSM: 1536, blocksPerSM: 4, threadsPerBlock: 1024 };
  const got = [128, 256, 512, 1024].map((t) => L.smOccupancy(sm, { threads: t }).threads);
  assert.deepStrictEqual(got, [512, 1024, 1536, 1024]);
});

test("quick exercise 2: n = 2000, 512 threads per block: 2048 threads, one divergent warp", () => {
  assert.deepStrictEqual(L.boundaryWarps(2000, 512), { blocks: 4, threads: 2048, divergent: 1, idle: 1 });
  assert.deepStrictEqual(L.boundaryWarps(3000, 256), { blocks: 12, threads: 3072, divergent: 1, idle: 2 });
});

test("practice arithmetic: 128-thread blocks at 12 registers, 6 KB of shared memory", () => {
  const r = L.smOccupancy(L.G80_SM, { threads: 128, regs: 12 });
  assert.deepStrictEqual([r.blocks, r.threads, r.binding], [5, 640, ["regs"]]);
  assert.strictEqual(L.smOccupancy(L.G80_SM, { threads: 64, smem: 6 * 1024 }).blocks, 2);
});
