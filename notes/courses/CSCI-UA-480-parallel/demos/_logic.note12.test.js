"use strict";
const { test, before } = require("node:test");
const assert = require("node:assert");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

// Note 12's figures. Same shape as _logic.test.js: the logic is ESM, reached from
// this CJS test with a dynamic import.
const MOD = pathToFileURL(path.join(__dirname, "_logic.mjs")).href;
let L;
before(async () => { L = await import(MOD); });

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, `${a} != ${b}`);

/* ---- reduction copies ---- */

test("omp_trap.c with f(x) = x*x on [0, 10], n = 10: libomp's split and copies", () => {
  // what the OpenMP build printed: 3/2/2/2 on four threads, copies 14 41 85 145, approx 335
  const r = L.n12ReductionRun("trap", 4);
  assert.deepStrictEqual(r.own.map((o) => o.map((x) => x.i)), [[1, 2, 3], [4, 5], [6, 7], [8, 9]]);
  const combine = r.steps.find((s) => s.phase === "combine");
  assert.deepStrictEqual(combine.copies, [14, 41, 85, 145]);
  assert.strictEqual(combine.from, 50);
  assert.strictEqual(combine.shared, 335);
  assert.strictEqual(r.result, 335);
  assert.strictEqual(r.serial, 335);
  const fork = r.steps.find((s) => s.phase === "fork");
  assert.deepStrictEqual(fork.copies, [0, 0, 0, 0]);
  assert.strictEqual(fork.shared, 50);
});

test("omp_trap.c on two and three threads: 5/4 and 3/3/3, same answer", () => {
  const two = L.n12ReductionRun("trap", 2);
  assert.deepStrictEqual(two.own.map((o) => o.length), [5, 4]);
  assert.deepStrictEqual(two.steps.find((s) => s.phase === "combine").copies, [55, 230]);
  const three = L.n12ReductionRun("trap", 3);
  assert.deepStrictEqual(three.steps.find((s) => s.phase === "combine").copies, [14, 77, 194]);
  for (const t of [1, 2, 3, 4]) assert.strictEqual(L.n12ReductionRun("trap", t).result, 335);
});

test("result -= i for i = 1..4: copies -3 and -7 are added, giving -10", () => {
  const r = L.n12ReductionRun("minus", 2);
  const combine = r.steps.find((s) => s.phase === "combine");
  assert.deepStrictEqual(combine.copies, [-3, -7]);
  assert.strictEqual(r.result, -10);
  assert.strictEqual(r.serial, -10);
  assert.strictEqual(r.steps[r.steps.length - 1].phase, "combine");
  for (const t of [1, 2, 3, 4]) assert.strictEqual(L.n12ReductionRun("minus", t).result, -10);
});

test("result -= i on three and four threads: the copies libomp printed", () => {
  const copies = (t) => L.n12ReductionRun("minus", t).steps.find((s) => s.phase === "combine").copies;
  assert.deepStrictEqual(copies(3), [-3, -3, -4]);
  assert.deepStrictEqual(copies(4), [-1, -2, -3, -4]);
});

/* ---- pi factor, instruction by instruction ---- */

const last = (tr) => tr[tr.length - 1];

test("solution 1, both threads start together: k = 1 uses factor = 1 and sum = 4/3", () => {
  const tr = L.n12PiTrace("carried", "together");
  const s = last(tr);
  close(s.mem.sum, 1 + 1 / 3);
  // thread 1's first load of factor saw 1.0, not the -1.0 iteration 0 leaves
  const loads = tr.flatMap((x) => x.events.filter((e) => e.kind === "load" && e.lane === 1));
  assert.strictEqual(loads[0].value, 1);
  // both stores write -1: two flips, factor ends at -1 instead of +1
  assert.strictEqual(s.mem.factor, -1);
  // one combine per tick: thread 1 waits once
  assert.ok(tr.some((x) => x.lanes[1].ran && x.lanes[1].ran.key === "combine" && x.lanes[1].ran.waiting));
});

test("solution 1, thread 1 after thread 0's store: the serial answer", () => {
  const s = last(L.n12PiTrace("carried", "after"));
  close(s.mem.sum, L.n12PiSerialSum(2));
  close(s.mem.sum, 2 / 3);
  assert.strictEqual(s.mem.factor, 1);
});

test("solution 2, thread 1 one instruction behind: thread 0 loads thread 1's -1.0", () => {
  const tr = L.n12PiTrace("shared", "behind");
  const loads0 = tr.flatMap((x) => x.events.filter((e) => e.kind === "load" && e.lane === 0));
  assert.strictEqual(loads0.length, 1);
  assert.strictEqual(loads0[0].value, -1);
  const stores1 = tr.flatMap((x) => x.events.filter((e) => e.kind === "store" && e.lane === 1 && e.addr === "factor"));
  assert.ok(stores1[0] && tr.findIndex((x) => x.events.includes(stores1[0])) < tr.findIndex((x) => x.events.includes(loads0[0])));
  close(last(tr).mem.sum, -1 - 1 / 3);
});

test("solution 3, same schedule: each thread reads its own factor, sum = 2/3", () => {
  const tr = L.n12PiTrace("private", "behind");
  const s = last(tr);
  close(s.mem.sum, 2 / 3);
  assert.deepStrictEqual(s.lanes.map((l) => l.locals.factor), [1, -1]);
  assert.ok(!("factor" in s.mem));
  assert.ok(tr.every((x) => x.events.every((e) => e.kind !== "load")));
});

test("pi programs: one step per listed instruction", () => {
  const m = (v) => L.n12PiMachine(v).lanes.map((l) => l.program.length);
  assert.deepStrictEqual(m("carried"), [10, 10]);   // 9 + combine
  assert.deepStrictEqual(m("shared"), [10, 10]);
  assert.deepStrictEqual(m("private"), [8, 8]);
  assert.strictEqual(L.n12PiTrace("shared", "behind").length, 12);
});

/* ---- default(none) ---- */

const ALL = (f) => {
  const C = L.N12_SCOPE_CHOICES, out = [];
  for (const sum of C.sum) for (const factor of C.factor) for (const k of C.k) for (const n of C.n) out.push(f({ sum, factor, k, n }));
  return out;
};

test("default(none): the note's clauses compile and give the right answer", () => {
  const p = { sum: "reduction", factor: "private", k: "private", n: "shared" };
  assert.deepStrictEqual(L.n12ScopeClauses(p), ["reduction(+: sum)", "private(k, factor)", "shared(n)"]);
  assert.deepStrictEqual(L.n12ScopeVerdict(p), { compiles: true, outcome: "right", races: [] });
  assert.strictEqual(L.n12ScopeVerdict({ ...p, k: "none" }).outcome, "right");
});

test("default(none): an unnamed sum, factor or n is an error, k never is (48 combinations, as compiled)", () => {
  ALL((p) => {
    const v = L.n12ScopeVerdict(p);
    const want = ["n", "factor", "sum"].filter((x) => p[x] === "none");
    assert.deepStrictEqual(v.missing || [], want);
    assert.strictEqual(v.compiles, want.length === 0);
  });
});

test("default(none): which compiled programs race", () => {
  const base = { k: "private", n: "shared" };
  assert.strictEqual(L.n12ScopeVerdict({ ...base, sum: "reduction", factor: "shared" }).outcome, "race");
  assert.deepStrictEqual(L.n12ScopeVerdict({ ...base, sum: "shared", factor: "shared" }).races, ["sum", "factor"]);
  assert.strictEqual(L.n12ScopeVerdict({ ...base, sum: "private", factor: "shared" }).outcome, "zero");
  assert.deepStrictEqual(L.n12ScopeClauses({ sum: "shared", factor: "shared", k: "none", n: "shared" }), ["shared(sum, factor, n)"]);
});
