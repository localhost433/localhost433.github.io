"use strict";
const { test, before } = require("node:test");
const assert = require("node:assert");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

const MOD = pathToFileURL(path.join(__dirname, "_logic.mjs")).href;
let L;
before(async () => { L = await import(MOD); });

/* ---- the artificial dependency (note 05) ---- */

test("dependency: the serial loop runs 0..2 and breaks with result 9", () => {
  assert.deepStrictEqual(L.depSerial(), { ran: [0, 1, 2], result: 9 });
});

test("dependency: in step, neither check ever sees a value above 8, all 6 iterations run, result 7", () => {
  const end = L.depTrace("inStep").at(-1);
  assert.strictEqual(end.mem.result, 7);
  assert.deepStrictEqual(end.lanes.map((l) => l.locals.ran), [[0, 2, 4], [1, 3, 5]]);
  assert.ok(end.lanes.every((l) => !l.locals.broke));
});

test("dependency: one step behind, thread 0 breaks at 2 but thread 1's later write leaves 7", () => {
  const end = L.depTrace("behind").at(-1);
  assert.strictEqual(end.mem.result, 7);
  assert.deepStrictEqual(end.lanes.map((l) => l.locals.ran), [[0, 2], [1, 3, 5]]);
  assert.deepStrictEqual(end.lanes.map((l) => !!l.locals.broke), [true, false]);
});

test("dependency: local results and a pick after the join give the serial answer", () => {
  const end = L.depTrace("local").at(-1);
  assert.strictEqual(end.mem.result, 9);
  assert.strictEqual(end.lanes[0].regs.first, 2);
});

/* ---- divide and conquer as tasks (note 05) ---- */

test("dnc: n = 8, cutoff 2 makes 7 tasks, 4 leaves, 3 merges (as the compiled OpenMP run)", () => {
  const last = L.dncRun({ n: 8, cutoff: 2, cores: 4 }).at(-1);
  assert.strictEqual(last.nodes.length, 7);
  assert.strictEqual(last.nodes.filter((x) => x.kind === "solve").length, 4);
  assert.strictEqual(last.nodes.filter((x) => x.kind === "merge").length, 3);
  assert.ok(last.nodes.every((x) => x.state === "done"));
});

test("dnc: the same work on 1, 2, 4 cores takes 14, 9, 6 steps; splitting to size 1 costs more", () => {
  const steps = (o) => L.dncRun({ n: 8, ...o }).at(-1).step + 1;
  assert.deepStrictEqual([1, 2, 4].map((cores) => steps({ cutoff: 2, cores })), [14, 9, 6]);
  assert.strictEqual(L.dncRun({ n: 8, cutoff: 2, cores: 4 }).at(-1).busy, 14);
  assert.strictEqual(L.dncRun({ n: 8, cutoff: 1, cores: 4 }).at(-1).busy, 22);
  assert.strictEqual(steps({ cutoff: 1, cores: 4 }), 9);
});

test("dnc: a merge runs on the core that split it (tied tasks)", () => {
  const snaps = L.dncRun({ n: 8, cutoff: 2, cores: 4 });
  for (const s of snaps) s.cores.forEach((r, c) => {
    if (r && r.kind === "merge") assert.strictEqual(snaps.at(-1).nodes[r.id].home, c);
  });
});
