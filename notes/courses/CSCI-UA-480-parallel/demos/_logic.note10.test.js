"use strict";
const { test, before } = require("node:test");
const assert = require("node:assert");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

// Note 10's rules, in the same shape as _logic.test.js: the logic is ESM, reached
// from this CJS test with a dynamic import.
const MOD = pathToFileURL(path.join(__dirname, "_logic.mjs")).href;
let L;
before(async () => { L = await import(MOD); });

const LECTURE = [[15, 11, 9, 16], [3, 14, 8, 7], [4, 6, 12, 10], [5, 2, 13, 1]];

/* ---- Merge_low / Merge_high (note 10) ---- */

// [t_i, m_i, r_i, branch] per iteration, from merge_trace.c compiled with clang.
const C_TRACE = {
  phase3: { my: [5, 7, 8, 9], recv: [6, 10, 11, 12],
    low: [[0, 0, 0, "my"], [1, 1, 0, "recv"], [2, 1, 1, "my"], [3, 2, 1, "my"]], lowEnd: [3, 1, 4],
    high: [[3, 3, 3, "my"], [2, 2, 3, "my"], [1, 1, 3, "my"], [0, 0, 3, "recv"]], highEnd: [0, 2, -1] },
  inOrder: { my: [1, 2, 3, 4], recv: [5, 6, 7, 8],
    low: [[0, 0, 0, "my"], [1, 1, 0, "my"], [2, 2, 0, "my"], [3, 3, 0, "my"]], lowEnd: [4, 0, 4],
    high: [[3, 3, 3, "my"], [2, 2, 3, "my"], [1, 1, 3, "my"], [0, 0, 3, "my"]], highEnd: [-1, 3, -1] },
};

test("mergeWalk matches the C trace index for index", () => {
  for (const c of Object.values(C_TRACE)) {
    // low runs on the lower rank (my = c.my); high on its partner, whose my is c.recv
    for (const [side, my, recv, want, end] of [["low", c.my, c.recv, c.low, c.lowEnd], ["high", c.recv, c.my, c.high, c.highEnd]]) {
      const w = L.mergeWalk(side, my, recv);
      const steps = w.filter((s) => s.kind === "step");
      assert.deepStrictEqual(steps.map((s) => [s.cmp.t_i, s.cmp.m_i, s.cmp.r_i, s.took.from]), want);
      const last = steps.at(-1);
      assert.deepStrictEqual([last.m_i, last.r_i, last.t_i], end);
      assert.strictEqual(w[0].kind, "start");
      assert.strictEqual(w.at(-1).kind, "copy");
    }
  }
});

test("the two partners keep complementary halves, and the untaken keys of one are the other's", () => {
  const sets = [[[5, 7, 8, 9], [6, 10, 11, 12]], [[11, 14, 15, 16], [1, 2, 4, 5]], [[1, 2, 3, 4], [5, 6, 7, 8]]];
  for (const [a, b] of sets) {
    const lo = L.mergeLow(a, b), hi = L.mergeHigh(b, a);
    assert.deepStrictEqual([...lo, ...hi], [...a, ...b].sort((x, y) => x - y));
    const w = L.mergeWalk("low", a, b).filter((s) => s.kind === "step").at(-1);
    const untaken = [...a.slice(w.m_i), ...b.slice(w.r_i)].sort((x, y) => x - y);
    assert.deepStrictEqual(untaken, hi);
  }
});

test("Merge_low never reads past local_n: m_i + r_i = t_i before every comparison", () => {
  for (const [a, b] of [[[1, 2, 3, 4], [5, 6, 7, 8]], [[5, 6, 7, 8], [1, 2, 3, 4]], [[1, 3, 5, 7], [2, 4, 6, 8]]]) {
    for (const s of L.mergeWalk("low", a, b).filter((x) => x.kind === "step")) {
      assert.strictEqual(s.cmp.m_i + s.cmp.r_i, s.cmp.t_i);
      assert.ok(s.cmp.m_i < 4 && s.cmp.r_i < 4);
    }
  }
});

/* ---- the sort loop with MPI_Sendrecv (note 10) ---- */

test("oddEvenPartner pairs as the note says, with MPI_PROC_NULL at the ends", () => {
  const row = (ph) => [0, 1, 2, 3].map((r) => L.oddEvenPartner(ph, r, 4));
  assert.deepStrictEqual(row(0), [1, 0, 3, 2]);
  assert.deepStrictEqual(row(1), [null, 2, 1, null]);
});

// my_keys after each phase, from oes.c under Open MPI with 4 processes.
const MPI_KEYS = [
  [[3, 7, 8, 9], [11, 14, 15, 16], [1, 2, 4, 5], [6, 10, 12, 13]],
  [[3, 7, 8, 9], [1, 2, 4, 5], [11, 14, 15, 16], [6, 10, 12, 13]],
  [[1, 2, 3, 4], [5, 7, 8, 9], [6, 10, 11, 12], [13, 14, 15, 16]],
  [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16]],
];

function keysAfterPhases(trace) {
  // the last snapshot in which each lane is still in phase ph (or done)
  return [0, 1, 2, 3].map((ph) => trace[0].lanes.map((_, id) => {
    let keys = null;
    for (const s of trace) { const l = s.lanes[id]; if (l.locals.phase === ph || (l.locals.phase === undefined && ph < 0)) keys = l.locals.my_keys; }
    return keys;
  }));
}

test("sortLoopMachine reproduces the MPI run's keys phase by phase, at equal speed and with a slow process", () => {
  for (const slow of [{}, { 2: 4 }]) {
    const tr = L.sortLoopMachine(LECTURE, { slow }).runAll();
    assert.ok(tr.at(-1).lanes.every((l) => l.done));
    assert.deepStrictEqual(keysAfterPhases(tr), MPI_KEYS);
  }
});

test("partners complete MPI_Sendrecv in the same tick, each receiving the other's keys", () => {
  for (const slow of [{}, { 2: 4 }]) {
    for (const s of L.sortLoopMachine(LECTURE, { slow }).runAll()) {
      const ex = s.events.filter((e) => e.kind === "exchange");
      for (const e of ex) {
        const back = ex.find((f) => f.lane === e.with);
        assert.ok(back, `partner of ${e.lane} at time ${s.t}`);
        assert.deepStrictEqual(back.got, e.sent);
      }
    }
  }
});

test("at equal speed only the idle ranks wait, in phase 2; a slow process 2 makes 3, 1 and 0 wait in phases 0, 1, 2", () => {
  const even = L.sortLoopWaits(L.sortLoopMachine(LECTURE).runAll());
  assert.deepStrictEqual(even.map((w) => [...new Set(w.map((x) => x.phase))]), [[2], [], [], [2]]);
  const slow = L.sortLoopWaits(L.sortLoopMachine(LECTURE, { slow: { 2: 4 } }).runAll());
  assert.deepStrictEqual(slow.map((w) => (w.length ? w[0].phase : null)), [2, 1, null, 0]);
});
