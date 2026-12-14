"use strict";
const { test, before } = require("node:test");
const assert = require("node:assert");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

// Note 08's rules, in the style of _logic.test.js: ESM logic reached by dynamic import.
const MOD = pathToFileURL(path.join(__dirname, "_logic.mjs")).href;
let L;
before(async () => { L = await import(MOD); });

const vals = (lane) => L.GI_VARS.map((v) => (lane.locals[v] ? lane.locals[v].x : null));

/* ---- Get_input by a send loop ---- */

test("send loop, p = 4: process 0 makes 3(p-1) = 9 sends, process 3 has everything at time 10", () => {
  const tr = L.getInputLoopMachine({ p: 4 }).runAll();
  const st = L.getInputStats(tr);
  assert.deepStrictEqual([st.rootSends, st.sends, st.doneAt], [9, 9, 10]);
  for (const l of tr[tr.length - 1].lanes) assert.deepStrictEqual(vals(l), [0, 3, 1024]);
  // process 3's first value cannot leave before process 0 has sent six messages
  const firstAt3 = tr.findIndex((s) => s.lanes[3].locals["*a_p"] != null);
  assert.strictEqual(tr[firstAt3].t, 8);
});

test("send loop with process 2 late: process 0 does not wait, the channel queues a, b, n in order", () => {
  const tr = L.getInputLoopMachine({ p: 4, late: 2, busy: 7 }).runAll();
  const rootDone = tr.find((s) => s.lanes[0].done).t;
  assert.strictEqual(rootDone, 9);
  const queued = tr.find((s) => (s.chans["0>2"] || []).length === 3);
  assert.ok(queued, "all three messages to process 2 are in flight at once");
  assert.deepStrictEqual(queued.chans["0>2"].map((m) => m.x), [0, 3, 1024]);
  assert.deepStrictEqual(vals(tr[tr.length - 1].lanes[2]), [0, 3, 1024]);
});

/* ---- Get_input by MPI_Bcast ---- */

test("broadcast trees: the note's reversed reduction tree and Open MPI's binomial tree", () => {
  assert.deepStrictEqual(L.bcastChildren(4, "note"), [[2, 1], [], [3], []]);
  assert.deepStrictEqual(L.bcastChildren(8, "note"), [[4, 2, 1], [], [3], [], [6, 5], [], [7], []]);
  assert.deepStrictEqual(L.bcastChildren(4, "ompi"), [[1, 2], [3], [], []]);
  // forced binomial on 8 processes: late 1 delays 3, 5, 7; late 2 delays 6; late 3 delays 7
  assert.deepStrictEqual(L.bcastChildren(8, "ompi"), [[1, 2, 4], [3, 5], [6], [7], [], [], [], []]);
  assert.deepStrictEqual(L.bcastParents(L.bcastChildren(4, "ompi")), [null, 0, 0, 1]);
});

test("MPI_Bcast, p = 4: process 0 sends 6, 9 sends in all, everyone has 0, 3, 1024 at time 8", () => {
  for (const tree of ["note", "ompi"]) {
    const tr = L.bcastMachine({ p: 4, tree }).runAll();
    const st = L.getInputStats(tr);
    assert.deepStrictEqual([st.rootSends, st.sends, st.doneAt], [6, 9, 8], tree);
    for (const l of tr[tr.length - 1].lanes) assert.deepStrictEqual(vals(l), [0, 3, 1024]);
  }
  const relay = (tree) => L.bcastMachine({ p: 4, tree }).runAll()
    .flatMap((s) => s.events).filter((e) => e.kind === "send" && e.lane !== 0).map((e) => `${e.lane}>${e.to}`);
  assert.deepStrictEqual([...new Set(relay("note"))], ["2>3"]);
  assert.deepStrictEqual([...new Set(relay("ompi"))], ["1>3"]);
});

/* ---- trapezoidal rule split by rank ---- */

// printed by mpirun -n p of the first MPI version (f(x) = x^2 on [0, 3]) with %.17g
test("trapSplit matches the MPI run, n = 1024, p = 4", () => {
  const r = L.trapSplit({ n: 1024, p: 4 });
  assert.deepStrictEqual(r.ranks.map((x) => x.local_int),
    [0.14062607288360596, 0.98437607288360596, 2.671876072883606, 5.203126072883606]);
  assert.deepStrictEqual(r.totals, [0.14062607288360596, 1.1250021457672119, 3.7968782186508179, 9.0000042915344238]);
  assert.deepStrictEqual(r.ranks.map((x) => [x.local_a, x.local_b]), [[0, 0.75], [0.75, 1.5], [1.5, 2.25], [2.25, 3]]);
});

test("trapSplit, p does not divide n: trapezoids go missing", () => {
  const r3 = L.trapSplit({ n: 1024, p: 3 });
  assert.deepStrictEqual([r3.local_n, r3.covered, r3.missing, r3.end], [341, 1023, 1, 2.9970703125]);
  assert.strictEqual(r3.total, 8.973662840668112);
  const r5 = L.trapSplit({ n: 12, p: 5 });
  assert.deepStrictEqual([r5.local_n, r5.missing, r5.end, r5.total], [2, 2, 2.5, 5.234375]);
  const r6 = L.trapSplit({ n: 1024, p: 6 });
  assert.strictEqual(r6.total, 8.894946975633502);
  assert.strictEqual(r6.ranks[5].local_int, 3.7474071281030774);
});

test("trapSplit, n = 12: every p that divides 12 gives 9.03125", () => {
  for (const p of [1, 2, 3, 4, 6]) assert.strictEqual(L.trapSplit({ n: 12, p }).total, 9.03125);
  assert.deepStrictEqual(L.trapSplit({ n: 12, p: 3 }).ranks.map((x) => x.local_int), [0.34375, 2.34375, 6.34375]);
});
