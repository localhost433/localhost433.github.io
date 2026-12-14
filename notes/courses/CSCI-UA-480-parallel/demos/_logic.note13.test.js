"use strict";
const { test, before } = require("node:test");
const assert = require("node:assert");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

// Note 13's rules, in the shape of _logic.test.js: the logic is ESM, reached from CJS
// with a dynamic import.
const MOD = pathToFileURL(path.join(__dirname, "_logic.mjs")).href;
let L;
before(async () => { L = await import(MOD); });

/* ---- odd-even sort: a team per phase, or one team (note 13) ---- */

// What each thread did in each tick, as the time strip shows it ("." = parked).
const strip = (trace, tid) => trace.slice(1).map((s) => {
  const r = s.lanes[tid].ran;
  return r ? (r.waiting ? "wait" : r.key) : ".";
});

test("block split of a phase's iterations, as libomp's default schedule gave them", () => {
  assert.deepStrictEqual(L.ompBlockSplit(L.oddEvenPhaseIters(0, 4), 2), [[1], [3]]);
  assert.deepStrictEqual(L.ompBlockSplit(L.oddEvenPhaseIters(1, 4), 2), [[1], []]);
  // eight keys (scratch thr.c): even 1,3 | 5,7; odd 1,3 | 5
  assert.deepStrictEqual(L.ompBlockSplit(L.oddEvenPhaseIters(0, 8), 2), [[1, 3], [5, 7]]);
  assert.deepStrictEqual(L.ompBlockSplit(L.oddEvenPhaseIters(1, 8), 2), [[1, 3], [5]]);
});

test("both versions leave the keys of the note's table after every phase", () => {
  const afterPhase = (trace) => {
    const out = [];
    for (const s of trace) for (const e of s.events) if (e.kind === "barrier" && e.lane === 0 && /^(join|bar)\d/.test(e.name)) out.push(s.mem.a.join(" "));
    return out;
  };
  const want = ["7 9 6 8", "7 6 9 8", "6 7 8 9", "6 7 8 9"];
  assert.deepStrictEqual(afterPhase(L.oddEvenTeamTrace("perPhase")), want);
  assert.deepStrictEqual(afterPhase(L.oddEvenTeamTrace("oneTeam")), want);
});

test("a team per phase: four teams forked; thread 1 parked between them and waiting in odd phases", () => {
  const tr = L.oddEvenTeamTrace("perPhase");
  const st = L.oddEvenTeamStats(tr);
  assert.strictEqual(st.teams, 4);
  assert.strictEqual(st.barriers, 4);
  assert.deepStrictEqual(st.final, [6, 7, 8, 9]);
  assert.deepStrictEqual(strip(tr, 0), [
    "even", "forkE", "cmpE", "joinE",
    "odd", "forkO", "cmpO", "joinO",
    "even", "forkE", "cmpE", "joinE",
    "odd", "forkO", "cmpO", "joinO",
    "exit"]);
  assert.deepStrictEqual(strip(tr, 1), [
    ".", "forkE", "cmpE", "joinE",
    ".", "forkO", "wait", "joinO",
    ".", "forkE", "cmpE", "joinE",
    ".", "forkO", "wait", "joinO",
    "."]);
  // which pair each thread compared in phase 0
  const p0 = tr[3].lanes.map((l) => l.locals.last);
  assert.deepStrictEqual([p0[0].lo, p0[0].hi, p0[0].swapped], [0, 1, true]);
  assert.deepStrictEqual([p0[1].lo, p0[1].hi, p0[1].swapped], [2, 3, true]);
  // the last compare-swap, (7, 8) in phase 3, is in order
  const last = tr[15].lanes[0].locals.last;
  assert.deepStrictEqual([last.phase, last.x, last.y, last.swapped], [3, 7, 8, false]);
  // private copies: fresh at the fork, gone after the join
  assert.strictEqual(tr[2].lanes[1].locals.i, null);
  assert.strictEqual(tr[3].lanes[1].locals.i, 3);
  assert.strictEqual(tr[4].lanes[1].locals.i, null);
  assert.strictEqual(tr[5].lanes[1].locals.parked, true);
  assert.strictEqual(tr[17].lanes[1].done, false);
});

test("one team: one fork, both threads run the phase loop, a barrier per phase", () => {
  const tr = L.oddEvenTeamTrace("oneTeam");
  const st = L.oddEvenTeamStats(tr);
  assert.strictEqual(st.teams, 1);
  assert.strictEqual(st.barriers, 5);   // one per `for`, one at the end of `parallel`
  assert.deepStrictEqual(st.final, [6, 7, 8, 9]);
  assert.deepStrictEqual(strip(tr, 0), [
    "par", "even", "cmpE", "barE", "odd", "cmpO", "barO",
    "even", "cmpE", "barE", "odd", "cmpO", "barO", "exit", "end"]);
  assert.deepStrictEqual(strip(tr, 1), [
    "par", "even", "cmpE", "barE", "odd", "wait", "barO",
    "even", "cmpE", "barE", "odd", "wait", "barO", "exit", "end"]);
  // phase is private: both threads hold their own copy
  assert.deepStrictEqual(tr[5].lanes.map((l) => l.locals.phase), [1, 1]);
  // tmp is a private of the whole region: at phase 2's branch thread 1 still holds the 8
  // it saved swapping (8, 6) in phase 0
  assert.strictEqual(tr[8].lanes[1].locals.tmp, 8);
});

test("a barrier passes in the tick the last thread arrives, whatever the lane order", () => {
  const m = new L.OmpTeamMachine({ lanes: [
    { program: [new L.Compute("w", () => {}), new L.OmpBarrier("b", "b", 2)] },
    { program: [new L.OmpBarrier("b", "b", 2)] },
  ] });
  const tr = m.runTeam();
  assert.deepStrictEqual(strip(tr, 0), ["w", "b"]);
  assert.deepStrictEqual(strip(tr, 1), ["wait", "b"]);
});
