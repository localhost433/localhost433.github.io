"use strict";
const { test, before } = require("node:test");
const assert = require("node:assert");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

// Notes 06 and 07: same shape as _logic.test.js (the logic is ESM, this CJS test
// reaches it with a dynamic import).
const MOD = pathToFileURL(path.join(__dirname, "_logic.mjs")).href;
let L;
before(async () => { L = await import(MOD); });

/* ---- clock() around an empty loop (note 06) ---- */

test("clock: double total keeps the fraction", () => {
  const r = L.clockReport({ ticks: 20000, total: "double" });
  assert.strictEqual(r.total, 0.02);
  assert.strictEqual(r.printed, "0.020000");
  assert.strictEqual(r.x1, null);
});

test("clock: clock_t total truncates to 0 under a second, while d0 keeps the quotient", () => {
  const r = L.clockReport({ ticks: 20000, total: "clock_t" });
  assert.strictEqual(r.total, 0);
  assert.strictEqual(r.x1, 0);
  assert.strictEqual(r.d0, 0.02);
  assert.strictEqual(L.clockReport({ ticks: 1500000, total: "clock_t" }).total, 1);
});

/* ---- timing a parallel region (note 06) ---- */

test("parallel timing: with a barrier the max is the timed code's own length", () => {
  for (const late of [0, 3, 6]) {
    const r = L.parallelTimingRun({ arrive: [0, 0, late, 1], barrier: true });
    assert.deepStrictEqual(r.elapsed, [5, 5, 3, 4]);
    assert.strictEqual(r.global, 5);
    assert.strictEqual(r.global, r.codeTime);
  }
});

test("parallel timing: without a barrier process 0's time absorbs a late start (matches the MPI run)", () => {
  const at = (late) => L.parallelTimingRun({ arrive: [0, 0, late, 1], barrier: false });
  assert.deepStrictEqual(at(0).elapsed, [5, 5, 3, 4]);
  assert.deepStrictEqual(at(3).elapsed, [6, 5, 3, 4]);
  assert.strictEqual(at(3).global, 6);
  assert.strictEqual(at(6).global, 9);
  assert.strictEqual(at(6).slowest, 0);
});

test("parallel timing: barrier waits are the gaps to the last arrival", () => {
  const r = L.parallelTimingRun({ arrive: [0, 0, 3, 1], barrier: true });
  assert.deepStrictEqual(r.barrierWait, [3, 3, 0, 2]);
  assert.strictEqual(r.release, 3);
  assert.strictEqual(r.mean, 4.25);
});

/* ---- the greetings program (note 07) ---- */

const out = (trace) => trace[trace.length - 1].lanes[0].locals.out;

test("greetings: output is in rank order in both schedules", () => {
  const want = [0, 1, 2, 3].map((r) => `Greetings from process ${r} of 4!`);
  assert.deepStrictEqual(out(L.greetingsTrace("together")), want);
  assert.deepStrictEqual(out(L.greetingsTrace("late1")), want);
  assert.strictEqual(L.greetingText(1, 4).length + 1, 31);
});

test("greetings: everyone together, process 0 never waits", () => {
  const t = L.greetingsTrace("together");
  assert.ok(t.every((s) => !s.lanes[0].ran || !s.lanes[0].ran.waiting));
  assert.ok(t[t.length - 1].lanes.every((l) => l.done));
});

test("greetings: with process 1 late, process 0 waits for it while 2 and 3 are queued", () => {
  const t = L.greetingsTrace("late1");
  const waits = t.filter((s) => s.lanes[0].ran && s.lanes[0].ran.waiting);
  assert.strictEqual(waits.length, 4);
  for (const s of waits) {
    assert.strictEqual((s.chans["2>0"] || []).length, 1);
    assert.strictEqual((s.chans["3>0"] || []).length, 1);
    assert.ok(s.lanes[2].done && s.lanes[3].done);
  }
  assert.ok(t[t.length - 1].lanes.every((l) => l.done));
  assert.strictEqual(t.length, 17);
});
