"use strict";
const { test, before } = require("node:test");
const assert = require("node:assert");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

// Note 11's figures (omp-hello-team, omp-trap-split, fork-join-world). Same shape as
// _logic.test.js: the logic is ESM, reached from CJS with a dynamic import.
const MOD = pathToFileURL(path.join(__dirname, "_logic.mjs")).href;
let L;
before(async () => { L = await import(MOD); });

const perms = (xs) => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((r) => [x, ...r])));

/* ---- omp_hello.c ---- */

test("hello: each thread prints its own rank and the team size, in the scheduled order", () => {
  for (const order of L.OMP_HELLO_ORDERS) {
    const tr = L.ompHelloRun(order);
    const end = tr[tr.length - 1];
    assert.deepStrictEqual(end.mem.stdout.map((x) => x.text), order.map((q) => `Hello from thread ${q} of 4`));
    assert.deepStrictEqual(end.mem.stdout.map((x) => x.lane), order);
    assert.ok(end.lanes.every((l) => l.done));
  }
});

test("hello: only thread 0 runs before the fork, and the children start after it", () => {
  const tr = L.ompHelloRun([3, 1, 2, 0]);
  const forkAt = tr.findIndex((s) => s.mem.team === 4);
  for (let k = 1; k <= forkAt; k++) assert.ok(tr[k].lanes.slice(1).every((l) => !l.ran), `tick ${k - 1}`);
  assert.ok(tr[forkAt + 1].lanes.every((l) => l.ran && l.ran.key === "rank"));
});

test("hello: nobody leaves the barrier before the last line is printed, and return 0 is last", () => {
  for (const order of perms([0, 1, 2, 3])) {
    const tr = L.ompHelloRun(order);
    const lastPrint = tr.findIndex((s) => s.mem.stdout.length === 4);
    const passed = tr.findIndex((s) => s.lanes.some((l) => l.ran && l.ran.key === "barrier" && !l.ran.waiting));
    assert.ok(passed > lastPrint, order.join(""));
    // everyone passes in the same tick
    assert.ok(tr[passed].lanes.every((l) => l.ran && l.ran.key === "barrier" && !l.ran.waiting), order.join(""));
    // threads that printed before the last one waited at least once
    for (const q of order.slice(0, -1)) assert.ok(tr.some((s) => s.lanes[q].ran && s.lanes[q].ran.waiting), `${order.join("")} thread ${q}`);
    const ret = tr.findIndex((s) => s.lanes[0].ran && s.lanes[0].ran.key === "ret");
    assert.strictEqual(ret, tr.length - 1);
    assert.ok(tr[ret].lanes.slice(1).every((l) => l.done && !l.ran));
  }
});

/* ---- fork-join ---- */

test("fork-join: every recorded order is a permutation of the team", () => {
  for (const [t, orders] of Object.entries(L.FORK_JOIN_ORDERS))
    for (const o of orders) assert.deepStrictEqual(o.slice().sort((x, y) => x - y), Array.from({ length: +t }, (_, i) => i));
});

test("fork-join: any thread order prints the same text, with ! after every World", () => {
  for (const order of perms([0, 1, 2, 3])) {
    const r = L.forkJoinRun(order);
    assert.strictEqual(r.text, "Hello...WorldWorldWorldWorld!");
    assert.deepStrictEqual(r.pieces.filter((p) => p.part === "parallel").map((p) => p.thread), order);
  }
  const eight = L.forkJoinRun(L.FORK_JOIN_ORDERS[8][4]);
  assert.strictEqual(eight.text, "Hello..." + "World".repeat(8) + "!");   // what ./fj printed in 500 of 500 runs
  assert.strictEqual(eight.text.lastIndexOf("World") < eight.text.indexOf("!"), true);
});

/* ---- Trap ---- */

test("trap: per-thread values match the compiled program (f(x) = x*x on [0, 3])", () => {
  // from a DEBUG build of the note's program: fprintf(stderr, ...) inside the critical section
  const r = L.ompTrap({ n: 14, threads: 4 });
  assert.strictEqual(r.local_n, 3);
  assert.deepStrictEqual(r.team.map((x) => x.local_a), [0, 0.64285714285714279, 1.2857142857142856, 1.9285714285714284]);
  assert.deepStrictEqual(r.team.map((x) => x.my_result), [0.093476676384839641, 0.62481778425655965, 1.6874999999999996, 3.2815233236151595]);
  assert.deepStrictEqual(r.missing, [12, 13]);
  const t3 = L.ompTrap({ n: 12, threads: 3 });
  assert.deepStrictEqual(t3.team.map((x) => [x.local_a, x.local_b, x.my_result]), [[0, 1, 0.34375], [1, 2, 2.34375], [2, 3, 6.34375]]);
  assert.deepStrictEqual(t3.missing, []);
});

test("trap: the critical order changes the last bits, not the 14 printed digits", () => {
  const r = L.ompTrap({ n: 14, threads: 4 });
  const end = (o) => L.ompTrapCritical(r, o).at(-1).global_result;
  assert.strictEqual(end([0, 3, 2, 1]), 5.6873177842565577);      // one run's entry order
  assert.strictEqual(end([0, 1, 2, 3]), 5.6873177842565585);
  for (const o of perms([0, 1, 2, 3])) assert.strictEqual(L.cFormatE(end(o)), "5.68731778425656e+00");
});

test("trap: printed results match the program for the note's cases", () => {
  const out = (n, threads) => L.cFormatE(L.ompTrapCritical(L.ompTrap({ n, threads }), [...Array(threads).keys()]).at(-1).global_result);
  assert.strictEqual(out(12, 4), "9.03125000000000e+00");
  assert.strictEqual(out(14, 4), "5.68731778425656e+00");
  assert.strictEqual(out(14, 2), "9.02295918367347e+00");
  assert.strictEqual(out(16, 3), "7.43225097656250e+00");
  assert.strictEqual(out(16, 4), "9.01757812500000e+00");
  assert.strictEqual(L.cFormatE(0.000123, 3), "1.230e-04");
});

test("trap: for every button setting, every critical order prints the same line", () => {
  for (const n of [12, 14, 16]) for (const threads of [1, 2, 3, 4]) {
    const r = L.ompTrap({ n, threads });
    const outs = new Set(perms([...Array(threads).keys()]).map((o) => L.cFormatE(L.ompTrapCritical(r, o).at(-1).global_result)));
    assert.strictEqual(outs.size, 1, `n = ${n}, ${threads} threads`);
    if (!r.missing.length) assert.ok(outs.has(L.cFormatE(L.ompTrap({ n, threads: 1 }).team[0].my_result)));
  }
});
