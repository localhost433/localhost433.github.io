"use strict";
const { test, before } = require("node:test");
const assert = require("node:assert");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

// Same shape as the 473 tests: the logic is ESM so the browser can import it as
// @course/logic, and this CJS test reaches it with a dynamic import.
const MOD = pathToFileURL(path.join(__dirname, "_logic.mjs")).href;
let L;
before(async () => { L = await import(MOD); });

const _ = null;

/* ---- issue slots (note 02) ---- */

test("superscalar: one thread, groups issue together, a short stall empties a cycle", () => {
  const r = L.issueSchedule("superscalar", { programs: [[2, { wait: 1 }, 3]], threads: 1, width: 4, cycles: 4 });
  assert.deepStrictEqual(r.grid, [[0, 0, _, _], [_, _, _, _], [0, 0, 0, _], [0, 0, _, _]]);
  assert.strictEqual(r.filled, 7);
  assert.strictEqual(r.maxThreadsPerCycle, 1);
});

test("superscalar ignores every thread but the first", () => {
  const one = L.issueSchedule("superscalar", { threads: 1 });
  const four = L.issueSchedule("superscalar", { threads: 4 });
  assert.deepStrictEqual(four.grid, one.grid);
});

test("fine-grained: round robin one thread per cycle, skipping stalled threads", () => {
  const programs = [[1, { wait: 2 }], [1, { wait: 2 }]];
  const r = L.issueSchedule("fine", { programs, threads: 2, width: 1, cycles: 5 });
  assert.deepStrictEqual(r.grid, [[0], [1], [_], [0], [1]]);
});

test("coarse-grained: switches only on a miss, and the switch costs a cycle", () => {
  const programs = [[1, { miss: 3 }], [1]];
  const r = L.issueSchedule("coarse", { programs, threads: 2, width: 1, cycles: 5 });
  assert.deepStrictEqual(r.grid, [[0], [_], [1], [1], [1]]);
  assert.deepStrictEqual(r.switchCycles, [1]);
});

test("coarse-grained: a short stall idles the core instead of switching", () => {
  const programs = [[1, { wait: 2 }], [1]];
  const r = L.issueSchedule("coarse", { programs, threads: 2, width: 1, cycles: 4 });
  assert.deepStrictEqual(r.grid, [[0], [_], [_], [0]]);
});

test("SMT: several threads share one cycle's slots, priority rotating", () => {
  const programs = [[3], [3]];
  const r = L.issueSchedule("smt", { programs, threads: 2, width: 4, cycles: 3 });
  assert.deepStrictEqual(r.grid, [[0, 0, 0, 1], [1, 1, 0, 0], [0, 1, 1, 1]]);
  assert.strictEqual(r.utilization, 1);
  assert.strictEqual(r.maxThreadsPerCycle, 2);
});

test("with one thread every multithreading scheme collapses to plain superscalar", () => {
  const base = L.issueSchedule("superscalar", { threads: 1 }).grid;
  for (const t of ["fine", "coarse", "smt"]) {
    assert.deepStrictEqual(L.issueSchedule(t, { threads: 1 }).grid, base, t);
  }
});

test("default workload with four threads: SMT fills most, and only SMT mixes threads in a cycle", () => {
  const u = {}, m = {};
  for (const t of L.ISSUE_TECHNIQUES) {
    const r = L.issueSchedule(t, { threads: 4 });
    u[t] = r.utilization; m[t] = r.maxThreadsPerCycle;
  }
  assert.ok(u.smt > u.fine && u.fine > u.superscalar, JSON.stringify(u));
  assert.ok(u.fine > u.coarse && u.coarse > u.superscalar, JSON.stringify(u));
  assert.deepStrictEqual([m.superscalar, m.fine, m.coarse], [1, 1, 1]);
  assert.ok(m.smt > 1);
});

/* ---- global_result += my_result on a clock (note 11) ---- */

test("global sum: the note's schedule ends at 2, lost at time 1", () => {
  const tr = L.globalSumTrace("race");
  assert.strictEqual(tr.length, 6);
  assert.strictEqual(tr[4].g, 1);
  assert.strictEqual(tr[5].g, 2);
  assert.strictEqual(tr[5].lostAt, 1);
  assert.strictEqual(tr[1].lostAt, null);
});

test("global sum: under critical thread 1 loads 1 and the sum is 3", () => {
  const tr = L.globalSumTrace("critical");
  assert.ok(tr.slice(2, 6).every((x) => x.threads[1].waiting && x.owner === 0));
  assert.strictEqual(tr[6].owner, null);
  assert.strictEqual(tr[7].owner, 1);
  assert.strictEqual(tr[7].threads[1].waiting, false);
  assert.strictEqual(tr[8].threads[1].d0, 1);   // enter takes tick 6, the load tick 7
  assert.strictEqual(tr.at(-1).g, 3);
  assert.strictEqual(tr.at(-1).lostAt, null);
});

test("LaneMachine: a blocked Recv waits, then takes the message", () => {
  const m = new L.LaneMachine({ lanes: [
    { program: [new L.Compute("c", () => {}), new L.Send("s", 1, () => 42)] },
    { program: [new L.Recv("r", 0, "x")] },
  ] });
  const tr = m.runAll();
  assert.strictEqual(tr[1].lanes[1].waiting, true);
  assert.strictEqual(tr[2].lanes[1].waiting, true);   // the send lands at the end of tick 1
  assert.strictEqual(tr[3].lanes[1].locals.x, 42);
});

test("LaneMachine: two lanes on one lock deadlock-free, the second waits", () => {
  const prog = () => [new L.Acquire("a", "m"), new L.Compute("w", () => {}), new L.Release("r", "m")];
  const tr = new L.LaneMachine({ lanes: [{ program: prog() }, { program: prog() }] }).runAll();
  assert.ok(tr[1].lanes[1].waiting);
  assert.ok(tr.at(-1).lanes.every((l) => l.done));
});

/* ---- race on x += my_val (note 04) ---- */

test("race: the two serial orders give 26", () => {
  const s = L.raceInit();
  assert.strictEqual(L.raceRun(s, [0, 0, 0, 0, 1, 1, 1, 1]).x, 26);
  assert.strictEqual(L.raceRun(s, [1, 1, 1, 1, 0, 0, 0, 0]).x, 26);
});

test("race: the 0,1,0,1,0,0,1,1 schedule loses thread 0's update and ends at 19", () => {
  // compute, compute, load, load, add, store (T0), add, store (T1)
  const end = L.raceRun(L.raceInit(), [0, 1, 0, 1, 0, 0, 1, 1]);
  assert.strictEqual(end.x, 19);
  assert.strictEqual(end.threads[0].done && end.threads[1].done, true);
});

test("race: of the 70 interleavings, 10 are correct and 60 lose an update", () => {
  const { total, outcomes } = L.raceEnumerate();
  assert.strictEqual(total, 70);
  assert.deepStrictEqual(outcomes, { 7: 30, 19: 30, 26: 10 });
});

test("race: with the lock every reachable interleaving gives 26, and a waiting thread cannot step", () => {
  const { total, outcomes } = L.raceEnumerate({ useLock: true });
  // Whichever thread locks first, the other's compute step can sit in any of the
  // 7 gaps around the first thread's 6 steps: 2 x 7.
  assert.strictEqual(total, 14);
  assert.deepStrictEqual(Object.keys(outcomes), ["26"]);
  const held = L.raceRun(L.raceInit({ useLock: true }), [0, 0, 1]); // T0 locks, T1 computes
  assert.strictEqual(L.raceCanStep(held, 1), false);
  assert.strictEqual(L.raceCanStep(held, 0), true);
});

test("race: stepping is pure", () => {
  const s = L.raceInit();
  const t = L.raceStep(s, 0);
  assert.notStrictEqual(t, s);
  assert.strictEqual(s.threads[0].pc, 0);
  assert.strictEqual(t.threads[0].pc, 1);
});

/* ---- coherence walkthrough (note 03) ---- */

test("coherence: with no protocol core 1 reads its stale copy and z1 = 8", () => {
  const w = L.coherenceWalk("none");
  const last = w[w.length - 1];
  assert.deepStrictEqual(last.vars, { y0: 2, y1: 6, z1: 8 });
  assert.strictEqual(w[2].events.find((e) => e.core === 1).hit, true);
});

test("coherence: snooping invalidates core 1 by broadcast, so z1 = 28", () => {
  const w = L.coherenceWalk("snoop");
  assert.deepStrictEqual(w[w.length - 1].vars, { y0: 2, y1: 6, z1: 28 });
  const write = w[1].events.find((e) => e.core === 0);
  assert.deepStrictEqual(write.seenBy, [1, 2, 3]);
  assert.strictEqual(w[1].caches[1].state, "I");
  assert.strictEqual(w[2].events.find((e) => e.core === 1).hit, false);
});

test("coherence: the directory invalidates only the sharer", () => {
  const w = L.coherenceWalk("directory");
  assert.deepStrictEqual(w[w.length - 1].vars, { y0: 2, y1: 6, z1: 28 });
  const write = w[1].events.find((e) => e.core === 0);
  assert.deepStrictEqual(write.seenBy, [1]);
  assert.deepStrictEqual(w[0].directory.sharers, [0, 1]);
  assert.deepStrictEqual(w[1].directory.sharers, [0]);
});

/* ---- waste split (issue slots, second pass) ---- */

test("issue slots: empty-cycle waste and leftover waste partition the unused slots", () => {
  for (const t of L.ISSUE_TECHNIQUES) {
    for (const threads of [1, 2, 4]) {
      const r = L.issueSchedule(t, { threads });
      assert.strictEqual(r.filled + r.wasteEmptyCycles + r.wasteLeftover, 64, `${t} ${threads}`);
    }
  }
});

test("issue slots: fine-grained trades empty cycles for leftovers; only SMT cuts both", () => {
  const w = {};
  for (const t of L.ISSUE_TECHNIQUES) {
    const r = L.issueSchedule(t, { threads: 4 });
    w[t] = [r.wasteEmptyCycles, r.wasteLeftover];
  }
  assert.deepStrictEqual(w.superscalar, [32, 12]);
  assert.deepStrictEqual(w.fine, [8, 22]);
  assert.deepStrictEqual(w.smt, [8, 9]);
  assert.ok(w.smt[0] < w.superscalar[0] && w.smt[1] < w.superscalar[1]);
  assert.ok(w.fine[1] > w.superscalar[1]);
});

/* ---- race, second pass: when the update is lost, and random schedules ---- */

test("race: the update is doomed the moment both threads have loaded before either stores", () => {
  const schedule = [0, 1, 0, 1, 0, 0, 1, 1];
  let s = L.raceInit();
  const doomedAt = [];
  schedule.forEach((tid, i) => { s = L.raceStep(s, tid); doomedAt.push(L.raceDoomed(s)); });
  // compute, compute, load (T0), load (T1): doomed from the fourth step on
  assert.deepStrictEqual(doomedAt, [false, false, false, true, true, true, true, true]);
  const serial = L.raceRun(L.raceInit(), [0, 0, 0, 0, 1, 1, 1, 1]);
  assert.strictEqual(L.raceDoomed(serial), false);
});

test("race: doomed agrees with the final value on every interleaving", () => {
  (function walk(s) {
    const movable = [0, 1].filter((i) => L.raceCanStep(s, i));
    if (!movable.length) { assert.strictEqual(L.raceDoomed(s), s.x !== 26); return; }
    for (const i of movable) walk(L.raceStep(s, i));
  })(L.raceInit());
});

test("race: exact failure probability of a fair random scheduler matches simulation", () => {
  const p = L.raceFailureProbability();
  assert.ok(p > 0 && p < 1);
  let fail = 0, N = 20000;
  const rng = L.mulberry32(12345);
  for (let i = 0; i < N; i++) if (L.raceRandomRun({}, rng).x !== 26) fail++;
  assert.ok(Math.abs(fail / N - p) < 0.015, `${fail / N} vs ${p}`);
  assert.strictEqual(L.raceFailureProbability({ useLock: true }), 0);
});

/* ---- tree sums (notes 01 and 04) ---- */

test("tree sum of eight values: 8, 19, 7, 15, 7, 13, 12, 14", () => {
  const t = L.treeSum([8, 19, 7, 15, 7, 13, 12, 14]);
  assert.deepStrictEqual(t.rounds.map((r) => r.map((e) => e.sum)), [[27, 22, 20, 26], [49, 46], [95]]);
  assert.deepStrictEqual(t.rounds[0].map((e) => [e.from, e.to]), [[1, 0], [3, 2], [5, 4], [7, 6]]);
  assert.strictEqual(t.total, 95);
});

test("master's work: p - 1 receives and adds naively, ceil(log2 p) with the tree", () => {
  assert.deepStrictEqual(L.masterWork(8), { naive: 7, tree: 3 });
  assert.deepStrictEqual(L.masterWork(1000), { naive: 999, tree: 10 });
  assert.deepStrictEqual(L.masterWork(6), { naive: 5, tree: 3 });
});

test("naive global sum: core 0 adds every other core's value in turn", () => {
  const n = L.naiveSum([8, 19, 7, 15, 7, 13, 12, 14]);
  assert.deepStrictEqual(n.steps.map((e) => [e.from, e.sum]), [[1, 27], [2, 34], [3, 49], [4, 56], [5, 69], [6, 81], [7, 95]]);
  assert.strictEqual(n.total, L.treeSum([8, 19, 7, 15, 7, 13, 12, 14]).total);
});

/* ---- performance (note 06) ---- */

test("overheads: the four lecture scenarios' speedups", () => {
  const S = (k) => L.overheadRun(L.OVERHEAD_SCENARIOS[k]);
  assert.strictEqual(S("perfect").S, 4);
  assert.strictEqual(S("perfect").E, 1);
  assert.ok(Math.abs(S("sync").S - 100 / 35) < 1e-12);          // 2.857, the lecture rounds to 2.85
  assert.strictEqual(S("imbalance").S, 2.5);
  assert.strictEqual(S("both").S, 2);
  assert.strictEqual(S("both").E, 0.5);
});

test("overheads: E * Tpar is the average useful time per core, the rest is overhead + idle", () => {
  for (const k of Object.keys(L.OVERHEAD_SCENARIOS)) {
    const r = L.overheadRun(L.OVERHEAD_SCENARIOS[k]);
    assert.ok(Math.abs(r.E * r.tpar - r.usefulAvg) < 1e-12, k);
    assert.ok(Math.abs(r.usefulAvg - r.serial / r.p) < 1e-12, k);  // work sums to Tserial
    r.cores.forEach((c) => assert.strictEqual(c.useful + c.overhead + c.idle, r.tpar));
  }
});

test("overheads: the worked example, Tserial 24 ms, p 8, Tparallel 4 ms", () => {
  const r = L.overheadRun({ serial: 24, work: Array(8).fill(3), sync: 1 });
  assert.strictEqual(r.tpar, 4);
  assert.strictEqual(r.E, 0.75);
  assert.strictEqual(r.lostAvg, 1);
});

test("timing: clock() sums CPU time over threads and misses time spent blocked", () => {
  const r = L.timingRun({ threads: 4, user: 2, sys: 0.25 });
  assert.strictEqual(r.real, 2.25);
  assert.strictEqual(r.clock, 9);                 // 4x the stopwatch
  const w = L.timingRun({ threads: 4, user: 2, sys: 0.25, wait: [0, 1.5] });
  assert.strictEqual(w.real, 3.75);               // the waiting thread sets the wall clock
  assert.strictEqual(w.clock, 9);                 // blocked time is not CPU time
  const one = L.timingRun({ threads: 1, user: 2, sys: 0.25 });
  assert.strictEqual(one.clock, one.real);        // one busy thread: the two agree
});

/* ---- MESI (note 03) ---- */

test("MESI: a lone reader gets E, a second reader turns both copies into S", () => {
  const r = L.mesiRun([[0, "read"], [1, "read"]]);
  assert.deepStrictEqual(r.map((s) => s.states.join("")), ["EII", "SSI"]);
  assert.deepStrictEqual(r.map((s) => s.bus), ["BR", "BR"]);
});

test("MESI: writing an E line is silent; that is what E buys over MSI", () => {
  const r = L.mesiRun([[0, "read"], [0, "write"]], { variant: "textbook" });
  assert.strictEqual(r[1].bus, null);
  assert.strictEqual(r[1].states[0], "M");
});

test("MESI: the variants differ only in a write from S or I", () => {
  const ops = [[0, "read"], [1, "read"], [0, "write"], [0, "write"], [2, "write"]];
  const lecture = L.mesiRun(ops, { variant: "lecture" }), standard = L.mesiRun(ops, { variant: "textbook" });
  assert.deepStrictEqual(lecture.map((s) => s.states.join("")), ["EII", "SSI", "EII", "MII", "IIE"]);
  assert.deepStrictEqual(standard.map((s) => s.states.join("")), ["EII", "SSI", "MII", "MII", "IIM"]);
  assert.ok(lecture[2].memWrite && !standard[2].memWrite);   // the lecture variant's write goes through to memory
  assert.strictEqual(lecture[4].supplier, 0);             // the M copy is written back before it is invalidated
  assert.ok(lecture[4].writeBack);
});

test("MESI: a read miss makes a modified owner supply the line and drop to S", () => {
  const r = L.mesiRun([[0, "write"], [0, "write"], [1, "read"]], { variant: "textbook" });
  assert.strictEqual(r[2].supplier, 0);
  assert.deepStrictEqual(r[2].states.slice(0, 2), ["S", "S"]);
  assert.deepStrictEqual(r[2].moves.map((m) => [m.core, m.from, m.to, m.label]), [[0, "M", "S", "BR"], [1, "I", "S", "PR"]]);
});

test("MESI: hits never use the bus", () => {
  for (const variant of L.MESI_VARIANTS) {
    const r = L.mesiRun([[0, "read"], [0, "read"], [0, "write"], [0, "write"], [0, "read"]], { variant });
    assert.deepStrictEqual(r.slice(1).map((s) => s.bus), [null, null, null, null]);
  }
});

/* ---- false sharing (note 03) ---- */

test("false sharing: the line depends only on address and block size", () => {
  assert.deepStrictEqual([L.lineOf(56, 64), L.lineOf(64, 64), L.lineOf(56, 128), L.lineOf(64, 128)], [0, 1, 0, 0]);
});

test("false sharing: different lines miss twice, then always hit", () => {
  const r = L.falseSharingRun({ addrX: 56, addrY: 64, block: 64, writes: 8 });
  assert.strictEqual(r.sameLine, false);
  assert.deepStrictEqual([r.cold, r.coherence, r.hits], [2, 0, 6]);
});

test("false sharing: one line ping-pongs, every write after the first misses", () => {
  const r = L.falseSharingRun({ addrX: 56, addrY: 64, block: 128, writes: 8 });
  assert.strictEqual(r.sameLine, true);
  assert.deepStrictEqual([r.cold, r.coherence, r.hits], [1, 7, 0]);
  assert.deepStrictEqual(r.steps.slice(1).map((s) => s.invalidated), [0, 1, 0, 1, 0, 1, 0]);
});

/* ---- MPI receive order (note 07) ---- */

test("greetings: rank order prints 1, 2, 3 and idles while later messages wait", () => {
  const r = L.greetingsRun({ finish: [9, 6, 3], mode: "rank" });
  assert.deepStrictEqual(r.order, [1, 2, 3]);
  assert.strictEqual(r.done, 15);
  assert.strictEqual(r.idleWithWork, 6);   // from 3 to 9, process 3's message sits unread
});

test("greetings: MPI_ANY_SOURCE takes messages as they arrive", () => {
  const r = L.greetingsRun({ finish: [9, 6, 3], mode: "any" });
  assert.deepStrictEqual(r.order, [3, 2, 1]);
  assert.strictEqual(r.done, 11);
  assert.strictEqual(r.idleWithWork, 0);
});

test("greetings: when messages arrive in rank order the two loops agree", () => {
  const a = L.greetingsRun({ finish: [2, 4, 6], mode: "rank" }), b = L.greetingsRun({ finish: [2, 4, 6], mode: "any" });
  assert.deepStrictEqual(a.order, b.order);
  assert.strictEqual(a.done, b.done);
});

test("greetings: ANY_SOURCE never finishes later than rank order", () => {
  const rng = L.mulberry32(7);
  for (let k = 0; k < 200; k++) {
    const finish = [1, 2, 3, 4, 5].map(() => Math.floor(rng() * 12));
    assert.ok(L.greetingsRun({ finish, mode: "any" }).done <= L.greetingsRun({ finish, mode: "rank" }).done, String(finish));
  }
});

/* ---- parallel Fibonacci (note 12) ---- */

test("fibo: thread 1 first reproduces 1 1 2 3 5 8 0 0 0 0", () => {
  assert.deepStrictEqual(L.fiboRun(0).fibo, [1, 1, 2, 3, 5, 8, 0, 0, 0, 0]);
});

test("fibo: the blocks are 2..5 and 6..9, and only a finished thread 0 gives the right answer", () => {
  const r = L.fiboRun(4);
  assert.deepStrictEqual(r.block, [[2, 3, 4, 5], [6, 7, 8, 9]]);
  assert.deepStrictEqual(r.fibo, [1, 1, 2, 3, 5, 8, 13, 21, 34, 55]);
  assert.deepStrictEqual([0, 1, 2, 3, 4].map((h) => L.fiboRun(h).correct), [false, false, false, false, true]);
});

test("fibo: with fibo[4] written but not fibo[5], thread 1 ends with 5 5 10 15", () => {
  const r = L.fiboRun(3);
  assert.deepStrictEqual(r.fibo.slice(6), [5, 5, 10, 15]);
  assert.deepStrictEqual(r.reads[6], [0, 5]);
});

/* ---- note 15: matrix-vector cache lines ---- */

test("matvec lines: every shape does 64,000,000 multiply-adds and streams 8,000,000 lines of A", () => {
  for (const s of L.MATVEC_SHAPES) {
    assert.strictEqual(s.m * s.n, 64000000);
    for (const t of [1, 2, 4]) assert.strictEqual(L.matvecCacheRun({ ...s, threads: t }).aLines, 8000000);
  }
});

test("matvec lines: y write misses are a million lines, a thousand, and one", () => {
  assert.deepStrictEqual(L.MATVEC_SHAPES.map((s) => L.matvecCacheRun({ ...s }).yWriteMisses), [1000000, 1000, 1]);
});

test("matvec lines: x is fetched once unless it outgrows the cache, then once per row", () => {
  assert.deepStrictEqual(L.MATVEC_SHAPES.map((s) => L.matvecCacheRun({ ...s }).xFetch), [1, 1000, 8000000]);
  assert.deepStrictEqual(L.MATVEC_SHAPES.map((s) => L.matvecCacheRun({ ...s }).misses), [9000001, 8002000, 16000001]);
  const r = L.matvecCacheRun({ m: 8, n: 8000000, threads: 4 });
  assert.deepStrictEqual(r.per.map((o) => o.xFetch), [2000000, 2000000, 2000000, 2000000]);
});

test("matvec lines: 8 x 8,000,000 on four threads puts all of y in one shared line", () => {
  const r = L.matvecCacheRun({ m: 8, n: 8000000, threads: 4 });
  assert.deepStrictEqual(r.shared, [{ line: 0, threads: [0, 1, 2, 3] }]);
  assert.deepStrictEqual(r.per.map((o) => o.sharedUpdates), [16000000, 16000000, 16000000, 16000000]);
  assert.strictEqual(L.matvecCacheRun({ m: 8, n: 8000000, threads: 1 }).shared.length, 0);
});

test("matvec lines: aligned block boundaries share nothing; y[0] four doubles in puts y[5996..6003] in one line", () => {
  for (const s of L.MATVEC_SHAPES.slice(0, 2)) assert.strictEqual(L.matvecCacheRun({ ...s, threads: 4 }).shared.length, 0);
  const r = L.matvecCacheRun({ m: 8000, n: 8000, threads: 4, offset: 4 });
  assert.deepStrictEqual(r.shared.map((x) => x.threads), [[0, 1], [1, 2], [2, 3]]);
  const L3 = r.lineOfY(6000);
  assert.strictEqual(r.lineOfY(5996), L3);
  assert.notStrictEqual(r.lineOfY(5995), L3);
  assert.strictEqual(r.lineOfY(6003), L3);
  assert.deepStrictEqual(r.per.map((o) => o.sharedRows), [4, 8, 8, 4]);
  // offset 4 splits the 8 entries over two lines: two threads per line at p = 4, none shared at p = 2
  assert.deepStrictEqual(L.matvecCacheRun({ m: 8, n: 8000000, threads: 4, offset: 4 }).shared.map((x) => x.threads), [[0, 1], [2, 3]]);
  assert.strictEqual(L.matvecCacheRun({ m: 8, n: 8000000, threads: 2, offset: 4 }).shared.length, 0);
});

/* ---- note 15: hybrid MPI + OpenMP hello (mixhello.c) ---- */

test("mixhello: one line per thread per process, each exactly once", () => {
  const r = L.mixhelloRun({ nodes: 2, ranksPerNode: 2, threads: 4, seed: 3 });
  assert.strictEqual(r.total, 16);
  assert.strictEqual(r.command, "mpiexec -n 4 ./a.out");
  const keys = r.lines.map((x) => `${x.rank}.${x.thread}`).sort();
  assert.deepStrictEqual(keys, [0, 1, 2, 3].flatMap((p) => [0, 1, 2, 3].map((t) => `${p}.${t}`)).sort());
  assert.deepStrictEqual(r.ranks.map((x) => x.host), ["node0", "node0", "node1", "node1"]);
  assert.strictEqual(r.text(r.lines[0]).startsWith("Hello from thread "), true);
});

test("mixhello: a seed fixes the order, and different seeds give different orders", () => {
  const a = L.mixhelloRun({ seed: 5 }), b = L.mixhelloRun({ seed: 5 }), c = L.mixhelloRun({ seed: 6 });
  assert.deepStrictEqual(a.lines, b.lines);
  assert.notDeepStrictEqual(a.lines, c.lines);
});

/* ---- loop scheduling (note 13) ---- */

test("schedule: guided sizes for iterations 1-9999 on two threads shrink by halves from 5000", () => {
  assert.deepStrictEqual(L.guidedSizes(9999, 2), [5000, 2500, 1250, 625, 312, 156, 78, 39, 20, 10, 5, 2, 1, 1]);
  assert.deepStrictEqual(L.guidedSizes(100, 2, 8), [50, 25, 13, 8, 4]);
});

test("schedule: static chunks for 12 iterations on 3 threads are dealt round-robin", () => {
  const owners = (c) => [0, 1, 2].map((t) => L.scheduleChunks(12, 3, "static", c)
    .filter((x) => x.thread === t).flatMap((x) => Array.from({ length: x.end - x.start + 1 }, (_, k) => x.start + k)));
  assert.deepStrictEqual(owners(1), [[0, 3, 6, 9], [1, 4, 7, 10], [2, 5, 8, 11]]);
  assert.deepStrictEqual(owners(2), [[0, 1, 6, 7], [2, 3, 8, 9], [4, 5, 10, 11]]);
  assert.deepStrictEqual(owners(4), [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11]]);
  assert.deepStrictEqual(L.scheduleChunks(10001, 2, "block").map((c) => [c.start, c.end]), [[0, 5000], [5001, 10000]]);
});

test("schedule: f(i) costing i + 1 gives 1.33 for blocks and about 2 for cyclic", () => {
  const cost = Array.from({ length: 10001 }, (_, i) => i + 1);
  assert.strictEqual(L.scheduleRun({ cost, threads: 2, kind: "block" }).speedup.toFixed(2), "1.33");
  assert.strictEqual(L.scheduleRun({ cost, threads: 2, kind: "static", chunk: 1 }).speedup.toFixed(2), "2.00");
});

test("schedule: figure's numbers (48 iterations, grab 0.25)", () => {
  const run = (p, T, kind, chunk) => L.scheduleRun({ cost: L.COST_PROFILES[p](48), threads: T, kind, chunk, grab: 0.25 });
  // decreasing cost, 2 threads: guided's first chunk is iterations 0-23, 876 of 1176 units
  const g = run("decreasing", 2, "guided", 1), s = run("decreasing", 2, "static", 1);
  assert.strictEqual(g.chunks[0].end, 23);
  assert.strictEqual(g.chunks[0].work, 876);
  assert.strictEqual(g.serial, 1176);
  assert.strictEqual(g.speedup.toFixed(2), "1.34");
  assert.strictEqual(s.speedup.toFixed(2), "1.96");
  assert.ok(run("decreasing", 2, "dynamic", 1).speedup > 1.9);
  // uniform cost: block and static are perfect, dynamic,1 pays a grab per iteration
  assert.strictEqual(run("uniform", 4, "block", 1).speedup, 4);
  assert.strictEqual(run("uniform", 4, "dynamic", 1).speedup.toFixed(2), "3.20");
  // increasing cost: block is the worst of the six on every thread count
  for (const T of [2, 3, 4]) {
    const b = run("increasing", T, "block", 1).makespan;
    for (const [k, c] of [["static", 1], ["static", 4], ["dynamic", 1], ["dynamic", 4], ["guided", 1]]) assert.ok(run("increasing", T, k, c).makespan < b, `${T} ${k},${c}`);
  }
});

test("odd-even threads: the barrier always sorts, and without it the reversed keys end unsorted", () => {
  const keys = [8, 7, 6, 5, 4, 3, 2, 1];
  for (const sp of [1, 2, 3]) {
    const b = L.oddEvenThreads({ keys, speed: [1, sp], barrier: true });
    assert.ok(b.sorted);
    assert.strictEqual(b.firstEarly, -1);
    const nb = L.oddEvenThreads({ keys, speed: [1, sp], barrier: false });
    assert.ok(!nb.sorted, String(sp));
    assert.ok(nb.firstEarly >= 0);
  }
  assert.deepStrictEqual(L.oddEvenThreads({ keys, speed: [1, 1], barrier: false }).final, [1, 2, 3, 5, 7, 4, 8, 6]);
  assert.strictEqual(L.oddEvenThreads({ keys, speed: [1, 1], barrier: true }).events.length, 28);
});

/* ---- message queue race (note 14) ---- */

test("queue: one after the other, an enqueue and a dequeue leave the right queue", () => {
  for (const size of [1, 2]) for (const mode of L.QUEUE_MODES) {
    const s0 = L.queueInit({ size, mode });
    const yFirst = L.queueRun(s0, Array(8).fill("Y").concat(Array(8).fill("X")));
    const xFirst = L.queueRun(s0, Array(8).fill("X").concat(Array(8).fill("Y")));
    for (const s of [yFirst, xFirst]) {
      assert.ok(L.queueDone(s));
      assert.strictEqual(L.queueOutcome(s).kind, "ok", `${size} ${mode}`);
      assert.strictEqual(s.X.got, "m1");
    }
  }
});

test("queue: one message, no protection, X tests front == tail before Y moves tail_p: m2 is lost", () => {
  const s = L.queueRun(L.queueInit({ size: 1 }), ["X", "X", "X", "Y", "Y", "Y", "X", "Y", "X"]);
  const o = L.queueOutcome(s);
  assert.strictEqual(o.kind, "lost");
  assert.deepStrictEqual(o.missing, ["m2"]);
  assert.strictEqual(o.count, 1); // the counters still say one message is waiting
  assert.strictEqual(s.front, null);
});

test("queue: one message, no protection, Y checks tail_p and X empties the queue first: NULL tail_p", () => {
  const s = L.queueRun(L.queueInit({ size: 1 }), ["Y", "X", "X", "X", "X", "X", "Y"]);
  assert.strictEqual(L.queueOutcome(s).kind, "crash");
});

test("queue: counts of every interleaving (the numbers the figure and note quote)", () => {
  assert.deepStrictEqual(L.queueEnumerate({ size: 1, mode: "none" }), { total: 118, ok: 50, lost: 60, crash: 8 });
  assert.deepStrictEqual(L.queueEnumerate({ size: 1, mode: "lock" }), { total: 12, ok: 12, lost: 0, crash: 0 });
  assert.deepStrictEqual(L.queueEnumerate({ size: 2, mode: "none" }), { total: 126, ok: 126, lost: 0, crash: 0 });
  assert.deepStrictEqual(L.queueEnumerate({ size: 2, mode: "lock" }), { total: 462, ok: 462, lost: 0, crash: 0 });
});

test("queue: with the lock, X dequeues from a two-message queue without locking", () => {
  const s = L.queueRun(L.queueInit({ size: 2, mode: "lock" }), ["X", "X"]);
  assert.strictEqual(s.X.locked, false);
  assert.strictEqual(s.lock, null);
  const t = L.queueRun(L.queueInit({ size: 1, mode: "lock" }), ["X", "X", "Y"]);
  assert.strictEqual(t.lock, "X");
  assert.strictEqual(L.queueCanStep(t, "Y"), false);
});

/* ---- tasks: A race car (note 14) ---- */

test("race car: the lines each version can print with two threads", () => {
  const out = L.CAR_VERSIONS.map((_, v) => L.carOutputs(v).sort());
  assert.deepStrictEqual(out[0], ["A race car"]);
  assert.strictEqual(out[1].length, 5); // two copies of A race car, interleaved: Catalan(3)
  assert.ok(out[1].includes("A A race race car car"));
  assert.deepStrictEqual(out[2], ["A race car"]);
  assert.deepStrictEqual(out[3], ["A car race", "A race car"]);
  assert.strictEqual(out[4].length, 6); // all 3! orders of race, car and the text, after A
  assert.ok(out[4].every((t) => t.startsWith("A ")));
  assert.deepStrictEqual(out[5], ["A car race is fun to watch", "A race car is fun to watch"]);
});

test("race car: a random schedule always ends with every task run", () => {
  const rng = L.mulberry32(14);
  for (let v = 0; v < L.CAR_VERSIONS.length; v++) for (let k = 0; k < 50; k++) {
    const s = L.carRandomRun(v, rng);
    assert.ok(L.carDone(s));
    assert.strictEqual(s.pool.length, 0);
    assert.ok(L.carOutputs(v).includes(L.carText(s)));
  }
});
