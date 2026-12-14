"use strict";
const { test, before } = require("node:test");
const assert = require("node:assert");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

// Note 16, in the shape of _logic.test.js: the logic is ESM, reached with a dynamic
// import. The numbers here are the ones the note and its figures quote.
const MOD = pathToFileURL(path.join(__dirname, "_logic.mjs")).href;
let L;
before(async () => { L = await import(MOD); });

/* ---- A[4][8] as a grid of blocks ---- */

test("both layouts cover A[4][8] once: 32 threads in 4 blocks of 8", () => {
  for (const layout of ["rows", "tiles"]) {
    const g = L.gpuGridMap(layout, 3);
    assert.strictEqual(g.cells.length, 32);
    assert.strictEqual(g.nBlocks, 4);
    assert.strictEqual(g.perBlock, 8);
    const seen = new Set(g.cells.map((c) => `${c.block}:${c.thread}`));
    assert.strictEqual(seen.size, 32, layout);
  }
});

test("rows: block 0,c computes row c, thread 0,j column j", () => {
  const g = L.gpuGridMap("rows", 3);
  for (const c of g.cells) {
    assert.strictEqual(g.blocks[c.block].label, `0,${c.i}`);
    assert.strictEqual(c.thread, `0,${c.j}`);
  }
});

test("tiles: A[3][5] is block 1,1, thread 1,1; A[i][j] = block (i/2, j/4), thread (i%2, j%4)", () => {
  const g = L.gpuGridMap("tiles", 3);
  const c = g.cells.find((x) => x.i === 3 && x.j === 5);
  assert.strictEqual(g.blocks[c.block].label, "1,1");
  assert.strictEqual(c.thread, "1,1");
  for (const x of g.cells) {
    assert.strictEqual(g.blocks[x.block].label, `${Math.floor(x.i / 2)},${Math.floor(x.j / 4)}`);
    assert.strictEqual(x.thread, `${x.i % 2},${x.j % 4}`);
  }
});

test("four blocks on three SMs: 0,0 and 1,1 on SM 0, 0,1 on SM 1, 1,0 on SM 2", () => {
  const g = L.gpuGridMap("tiles", 3);
  assert.deepStrictEqual(g.sms.map((s) => s.map((b) => b.label)), [["0,0", "1,1"], ["0,1"], ["1,0"]]);
  assert.strictEqual(g.waves, 2);
  assert.strictEqual(L.gpuGridMap("tiles", 4).waves, 1);
  assert.strictEqual(L.gpuGridMap("rows", 1).waves, 4);
});

test("a block of 8 threads fills one warp, 8 of its 32 lanes", () => {
  const g = L.gpuGridMap("rows", 2);
  assert.strictEqual(g.warpsPerBlock, 1);
  assert.strictEqual(g.lanesUsed, 8);
  assert.strictEqual(g.lanesTotal, 32);
  assert.ok(g.cells.every((c) => c.warp === 0 && c.lane === c.lin));
});

/* ---- warp scheduling ---- */

test("one warp: 12 instructions, the issue slot idle for most of the run", () => {
  const s = L.gpuWarpSchedule({ warps: 1, latency: 12 });
  assert.strictEqual(s.instructions, 12);
  assert.strictEqual(s.busy, 12);
  assert.strictEqual(s.total, 45);
  const s28 = L.gpuWarpSchedule({ warps: 1, latency: 28 });
  assert.strictEqual(s28.total, 93);
});

test("enough warps fill the slot once they are running: 4 at latency 12, 8 at latency 28", () => {
  const fill = (warps, latency) => L.gpuLongestBusyRun(L.gpuWarpSchedule({ warps, latency }));
  // a full steady state: two complete rounds of every warp back to back
  assert.ok(fill(4, 12) >= 2 * 4 * 4, String(fill(4, 12)));
  assert.ok(fill(8, 28) >= 2 * 8 * 4, String(fill(8, 28)));
  // one warp fewer than (latency + work) / (work + 1) leaves gaps every round
  assert.ok(fill(2, 12) < 2 * 2 * 4);
  assert.ok(fill(4, 28) < 2 * 4 * 4);
});

test("more warps, more work in nearly the same time: 8 warps at latency 28 do 96 instructions in 122 cycles", () => {
  const one = L.gpuWarpSchedule({ warps: 1, latency: 28 });
  const eight = L.gpuWarpSchedule({ warps: 8, latency: 28 });
  assert.strictEqual(eight.instructions, 96);
  assert.strictEqual(eight.total, 122);
  assert.ok(eight.total < 1.4 * one.total);
  // each warp still waits: none finishes sooner than the lone warp did
  assert.ok(eight.finish.every((f) => f >= one.total));
});

test("every cycle issues at most one instruction, and a warp never issues while its load is in flight", () => {
  for (const latency of L.GPU_LATENCIES) for (const warps of L.GPU_WARP_COUNTS) {
    const s = L.gpuWarpSchedule({ warps, latency });
    for (const c of s.cycles) {
      const issuing = c.states.filter((x) => x === "ld" || x === "op").length;
      assert.strictEqual(issuing, c.issued == null ? 0 : 1);
    }
    for (let q = 0; q < warps; q++) {
      const ld = s.cycles.filter((c) => c.states[q] === "ld").map((c) => c.t);
      for (const t of ld) {
        const nextOp = s.cycles.find((c) => c.t > t && c.states[q] === "op");
        assert.ok(nextOp.t >= t + latency);
      }
    }
  }
});

/* ---- if / else on two warps ---- */

test("mixed signs: each warp runs test, then and else, 16 of 24 lane slots used", () => {
  const r = L.gpuBranchRun("mixed");
  assert.deepStrictEqual(r.plans, [["test", "then", "else"], ["test", "then", "else"]]);
  assert.strictEqual(r.laneUsed, 16);
  assert.strictEqual(r.laneSlots, 24);
  assert.deepStrictEqual(r.snaps.at(-1).warps.map((w) => w.x), [[3, -5, 6, -3], [1, 5, -4, -8]]);
});

test("signs grouped by warp: two steps each, no lane ever idle", () => {
  const r = L.gpuBranchRun("grouped");
  assert.deepStrictEqual(r.plans, [["test", "then"], ["test", "else"]]);
  assert.strictEqual(r.laneUsed, r.laneSlots);
  assert.strictEqual(r.steps, 2);
});

test("one warp mixed: warp 0 is done after two steps while warp 1 takes three", () => {
  const r = L.gpuBranchRun("onemixed");
  assert.deepStrictEqual(r.plans, [["test", "then"], ["test", "then", "else"]]);
  assert.strictEqual(r.snaps[3].warps[0].line, null);
  assert.strictEqual(r.laneSlots - r.laneUsed, 4);
});

test("the same final x whatever the grouping", () => {
  const f = (set) => {
    const xs = L.GPU_BRANCH_SETS[set].map((v) => (v >= 0 ? v + 1 : v - 2)).sort((a, b) => a - b);
    const got = L.gpuBranchRun(set).snaps.at(-1).warps.flatMap((w) => w.x).sort((a, b) => a - b);
    assert.deepStrictEqual(got, xs, set);
  };
  ["mixed", "grouped", "onemixed"].forEach(f);
});
