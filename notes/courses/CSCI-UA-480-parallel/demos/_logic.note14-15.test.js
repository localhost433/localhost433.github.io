"use strict";
const { test, before } = require("node:test");
const assert = require("node:assert");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

// Notes 14 and 15, in the shape of _logic.test.js: the logic is ESM, reached with a
// dynamic import. Expected arrays are what clang + libomp printed on two threads.
const MOD = pathToFileURL(path.join(__dirname, "_logic.mjs")).href;
let L;
before(async () => { L = await import(MOD); });

/* ---- fib with tasks (note 14) ---- */

test("fib as written: fibs 0 1 1 2 3, fib(4) returns 3, all nine calls done", () => {
  const tr = L.fibTaskRun({ variant: "asis" });
  const end = tr.at(-1);
  assert.deepStrictEqual(end.fibs, [0, 1, 1, 2, 3]);
  assert.strictEqual(end.result, 3);
  assert.strictEqual(end.finished, true);
  assert.strictEqual(end.frames.length, 9);
  assert.ok(end.frames.every((f) => f.state === "done"));
});

test("fib without shared: every child writes its own copy, so fibs is 0 1 0 0 0", () => {
  const end = L.fibTaskRun({ variant: "noshared" }).at(-1);
  assert.deepStrictEqual(end.fibs, [0, 1, 0, 0, 0]);
  assert.strictEqual(end.result, 0);
  assert.ok(end.frames.filter((f) => f.n > 1).every((f) => f.i === 0 && f.j === 0));
  assert.deepStrictEqual(end.frames.filter((f) => f.task && f.n <= 1).map((f) => f.own).sort(), [0, 0, 1, 1, 1]);
});

test("fib without taskwait: parents add before children store, and children store into returned frames", () => {
  const tr = L.fibTaskRun({ variant: "nowait" });
  assert.deepStrictEqual(tr.at(-1).fibs, [0, 1, 0, 0, 0]);
  const dead = tr.flatMap((s) => s.events).filter((e) => e.kind === "assign" && e.dead);
  assert.ok(dead.length >= 1);
  assert.ok(!tr.some((s) => s.lanes.some((l) => l.ran && l.ran.key === "wait")));
});

test("fib schedule: thread 1 steals fib(3) first, a thread at a taskwait takes only descendants", () => {
  const tr = L.fibTaskRun({ variant: "asis" });
  const first = tr.find((s) => s.lanes[1].ran && s.lanes[1].ran.took).lanes[1].ran;
  assert.strictEqual(first.n, 3);
  assert.strictEqual(first.stolen, true);
  for (const s of tr) for (const l of s.lanes) {
    const r = l.ran;
    if (!r || !r.took || r.via === "barrier") continue;
    const via = s.frames[r.via];
    if (!via.task) continue;   // the root call is not a task: anything may run under it
    let p = s.frames[r.frame].parent;
    while (p != null && p !== via.id) p = s.frames[p].parent;
    assert.strictEqual(p, via.id);
  }
});

test("fib step lists per variant, and fib(6) as written", () => {
  assert.deepStrictEqual(L.fibSteps(1, "asis"), ["test", "leaf", "retLeaf"]);
  assert.deepStrictEqual(L.fibSteps(3, "nowait"), ["test", "taskI", "taskJ", "sum", "ret"]);
  assert.deepStrictEqual(L.fibTaskRun({ n: 6, variant: "asis" }).at(-1).fibs, [0, 1, 1, 2, 3, 5, 8]);
});

/* ---- list traversal with tasks (note 14) ---- */

test("list as written: each node processed once; thread 1 takes 1, 2, 3 and thread 0 takes 4", () => {
  const end = L.listTaskRun({ variant: "asis" }).at(-1);
  assert.deepStrictEqual(end.processed, [[], [1], [1], [1], [0]]);
  assert.strictEqual(end.finished, true);
  assert.deepStrictEqual(end.tasks.map((k) => k.made), [1, 2, 3, 4]);
});

test("list without single: both threads walk, each node is processed twice", () => {
  const end = L.listTaskRun({ variant: "nosingle" }).at(-1);
  assert.strictEqual(end.tasks.length, 8);
  assert.deepStrictEqual(end.processed.slice(1).map((x) => x.slice().sort()), [[0, 1], [0, 1], [0, 1], [0, 1]]);
});

test("list with shared(p): tasks read p when they start, node 2 is skipped and NULL processed", () => {
  const end = L.listTaskRun({ variant: "shared" }).at(-1);
  assert.deepStrictEqual(end.processed, [[0], [1], [], [1], [1]]);
  assert.deepStrictEqual(end.tasks.map((k) => [k.made, k.reads]), [[1, 1], [2, 3], [3, 4], [4, null]]);
});

/* ---- matvec y[i] versus tmp on one line (note 15) ---- */

test("matvec y[i] +=: every store misses, 4 misses per thread in three iterations; values 7 and 9", () => {
  const end = L.matvecTmpTrace("y").at(-1);
  assert.strictEqual(end.mem["y[0]"], 7);
  assert.strictEqual(end.mem["y[4]"], 9);
  assert.deepStrictEqual(end.lanes.map((l) => l.locals.misses), [4, 4]);
});

test("matvec tmp: one miss per thread, the final store; same values", () => {
  const tr = L.matvecTmpTrace("tmp");
  const end = tr.at(-1);
  assert.strictEqual(end.mem["y[0]"], 7);
  assert.strictEqual(end.mem["y[4]"], 9);
  assert.deepStrictEqual(end.lanes.map((l) => l.locals.misses), [1, 1]);
  const lineEvents = tr.flatMap((s) => s.events).filter((e) => e.addr === "line");
  assert.deepStrictEqual(lineEvents.map((e) => [e.lane, e.kind, e.elem]), [[0, "store", "y[0]"], [1, "store", "y[4]"]]);
});

test("matvec line states follow MESI: a store leaves M here and I there", () => {
  for (const s of L.matvecTmpTrace("y").slice(1)) {
    const st = s.events.filter((e) => e.kind === "store");
    if (!st.length) continue;
    const last = st.at(-1).lane;
    assert.strictEqual(s.mem.line[last], "M");
    assert.strictEqual(s.mem.line[1 - last], "I");
  }
});
