"use strict";
const { test, before } = require("node:test");
const assert = require("node:assert");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

// Note 09's figures. Same shape as _logic.test.js: the logic is ESM, reached with a
// dynamic import. The facts pinned here are the ones Open MPI 4.1.6 showed for the
// note's code on 3 processes (see the comment above CollectiveMachine).
const MOD = pathToFileURL(path.join(__dirname, "_logic.mjs")).href;
let L;
before(async () => { L = await import(MOD); });

const _ = null;
const last = (tr) => tr[tr.length - 1];
// the first tick at which lane q has run the op with this key without waiting
const firstRun = (tr, q, key) => tr.findIndex((s) => s.lanes[q].ran && s.lanes[q].ran.key === key && !s.lanes[q].ran.waiting) - 1;
const lastRun = (tr, q, key) => {
  for (let k = tr.length - 1; k >= 1; k--) { const r = tr[k].lanes[q].ran; if (r && r.key === key && !r.waiting) return k - 1; }
  return -1;
};
const waits = (tr, q) => tr.slice(1).filter((s) => s.lanes[q].ran && s.lanes[q].ran.waiting).map((s) => s.t);

test("placeBlock writes one block and copies the rest", () => {
  const a = [_, _, _, _, _, _];
  assert.deepStrictEqual(L.placeBlock(a, 2, [7, 8]), [_, _, _, _, 7, 8]);
  assert.deepStrictEqual(a, [_, _, _, _, _, _]);
});

test("Read_vector: processes 1 and 2 wait in MPI_Scatter until process 0 has read a", () => {
  const tr = L.readVectorMachine().runAll();
  const scat = firstRun(tr, 0, "scatter0");
  assert.strictEqual(scat, 5);                                   // malloc, printf, three scanf steps
  for (const q of [1, 2]) {
    assert.deepStrictEqual(waits(tr, q), [0, 1, 2, 3, 4, 5]);
    assert.strictEqual(firstRun(tr, q, "scatterN"), scat + 1);
  }
  const end = last(tr);
  assert.deepStrictEqual(end.lanes.map((l) => l.locals.local_a), [[0, 1, 2], [3, 4, 5], [6, 7, 8]]);
  assert.strictEqual(end.lanes[0].locals.a, "freed");
  assert.strictEqual(end.lanes[1].locals.a, null);               // never allocated off the source
  assert.ok(end.lanes.every((l) => l.done));
});

test("Read_vector: the scatter is one step with two messages; process 0's own block needs none", () => {
  const tr = L.readVectorMachine().runAll();
  const s = tr[6];
  assert.deepStrictEqual(s.events.map((e) => [e.kind, e.to, e.value]), [["send", 1, [3, 4, 5]], ["send", 2, [6, 7, 8]]]);
  assert.deepStrictEqual(s.lanes[0].locals.local_a, [0, 1, 2]);
  assert.deepStrictEqual(s.chans, { "0>1": [[3, 4, 5]], "0>2": [[6, 7, 8]] });
});

test("Print_vector: b fills in rank order whichever block arrives first", () => {
  for (const first of [1, 2]) {
    const tr = L.printVectorMachine({ first }).runAll();
    const other = 3 - first;
    const partial = tr.find((s) => Array.isArray(s.lanes[0].locals.b) && s.lanes[0].locals.b.filter((v) => v !== null).length === 6);
    const expect = [0, 2, 4, _, _, _, _, _, _];
    const filled = L.placeBlock(expect, first, [6 * first, 6 * first + 2, 6 * first + 4]);
    assert.deepStrictEqual(partial.lanes[0].locals.b, filled);
    const out = last(tr).lanes[0].locals.out;
    assert.deepStrictEqual(out, ["z", "0.000000 2.000000 4.000000 6.000000 8.000000 10.000000 12.000000 14.000000 16.000000"]);
    // the sender that finished first is done long before process 0 prints
    assert.ok(lastRun(tr, first, "gatherN") < lastRun(tr, other, "gatherN"));
    assert.ok(lastRun(tr, 0, "gather0") > lastRun(tr, other, "gatherN"));
    assert.ok(waits(tr, 0).length >= 1);
  }
});

test("Allgather: everyone ends with all of x and the product of matvec-block-rows", () => {
  for (const late of [false, true]) {
    const end = last(L.allgatherMachine({ late }).runAll());
    assert.deepStrictEqual(end.lanes.map((l) => l.locals.local_y), [[31, 31], [26, 36], [26, 31]]);
    assert.ok(end.lanes.every((l) => l.locals.x === "freed" && l.done));
  }
});

test("Allgather: nobody leaves before the late process has entered", () => {
  const tr = L.allgatherMachine({ late: true }).runAll();
  const post2 = firstRun(tr, 2, "allgather");
  for (const q of [0, 1]) {
    assert.ok(lastRun(tr, q, "allgather") > post2);
    assert.ok(waits(tr, q).length >= 2);
  }
  // after the first exchange processes 0 and 1 hold each other's blocks but not process 2's
  const s = tr[firstRun(tr, 0, "allgather") + 2];
  assert.deepStrictEqual(s.lanes[0].locals.x, [2, 1, 3, 1, _, _]);
  const together = L.allgatherMachine().runAll();
  assert.deepStrictEqual([0, 1, 2].map((q) => waits(together, q)), [[], [], []]);
});

test("timing: the barrier lines up local_start, and MPI_MAX picks the slowest", () => {
  const end = last(L.timingMachine({ barrier: true }).runAll());
  const st = end.lanes.map((l) => l.locals.local_start);
  assert.ok(st.every((x) => x === st[0]));
  assert.deepStrictEqual(end.lanes.map((l) => l.locals.local_elapsed), [5, 6, 5]);
  assert.strictEqual(end.lanes[0].locals.elapsed, 6);
});

test("timing: without the barrier the early starters count the wait for process 2", () => {
  const end = last(L.timingMachine({ barrier: false }).runAll());
  assert.deepStrictEqual(end.lanes.map((l) => l.locals.local_start), [1, 1, 3]);
  assert.deepStrictEqual(end.lanes.map((l) => l.locals.local_elapsed), [7, 8, 5]);
  assert.strictEqual(end.lanes[0].locals.elapsed, 8);
});

test("structType: the note's table and the clang run", () => {
  const t = L.structType(L.DTYPE_LAYOUTS.table[0]);
  assert.deepStrictEqual(t.items.map((it) => it.disp), [0, 16, 24]);
  assert.deepStrictEqual([t.size, t.lb, t.extent], [20, 0, 32]);   // Open MPI: size 20, lb 0, extent 32
  assert.deepStrictEqual(t.gaps, [8, 9, 10, 11, 12, 13, 14, 15]);
  const r0 = L.structType(L.DTYPE_LAYOUTS.run[0]), r1 = L.structType(L.DTYPE_LAYOUTS.run[1]);
  assert.deepStrictEqual(r0.items.map((it) => it.disp), [0, -8, 12]);
  assert.deepStrictEqual([r0.size, r0.lb, r0.extent], [20, -8, 24]); // Open MPI: size 20, lb -8, extent 24
  assert.deepStrictEqual(r0.gaps, [8, 9, 10, 11]);
  assert.deepStrictEqual(r1.items, r0.items);                       // other addresses, the same displacements
  assert.notStrictEqual(L.DTYPE_LAYOUTS.run[0].a, L.DTYPE_LAYOUTS.run[1].a);
});

test("timing, with the figure's parameters: 4 4 4 with the barrier (max 5), 6 7 4 without (max 7)", () => {
  const opts = { work: [0, 0, 2], rows: [1, 2, 1] };
  const a = last(L.timingMachine({ barrier: true, ...opts }).runAll());
  const b = last(L.timingMachine({ barrier: false, ...opts }).runAll());
  assert.deepStrictEqual(a.lanes.map((l) => l.locals.local_elapsed), [4, 5, 4]);
  assert.strictEqual(a.lanes[0].locals.elapsed, 5);
  assert.deepStrictEqual(b.lanes.map((l) => l.locals.local_start), [0, 0, 2]);
  assert.deepStrictEqual(b.lanes.map((l) => l.locals.local_elapsed), [6, 7, 4]);
  assert.strictEqual(b.lanes[0].locals.elapsed, 7);
});
