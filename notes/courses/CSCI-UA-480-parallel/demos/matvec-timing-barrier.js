/* AUTO-GENERATED from matvec-timing-barrier.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { LaneWalk } from "@course";
import { timingMachine, BarrierEnter } from "@course/logic";

/* Note 09's timing block around Mat_vect_mult on three processes, with and without the
   MPI_Barrier. Arranged, not copied: the note's "Code to be timed" is the call to
   Mat_vect_mult, as the note does next, and the two parts of that call (its
   MPI_Allgather and its loop) are "..." lines. MPI_Wtime returns the step number of
   the strip, so times are counted in steps. Process 2 has two steps more earlier work
   and process 1 one more row step than the others. The machine is timingMachine in
   _logic.mjs. Checked with Open MPI 4.1.6 (3 processes, process 2 delayed before the
   block, process 1 slower in the loop): without the barrier processes 0 and 1 started
   their clocks before process 2 and their local_elapsed included the wait in
   MPI_Allgather, so the MPI_MAX result was more than twice the one with the barrier;
   with the barrier the three local_start values agreed and process 1 had the
   largest local_elapsed. */

function useNarrow(px = 600) {
  const get = () => typeof window === "undefined" ? 1000 : window.innerWidth;
  const [w, setW] = React.useState(get);
  React.useEffect(() => {
    const f = () => setW(get());
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  return w < px;
}
const LISTING = barrier => [{
  t: "earlier work (process 2 has more)",
  elided: true,
  key: "work"
}, ...(barrier ? [{
  t: "MPI_Barrier(comm);",
  key: "barrier"
}] : []), {
  t: "local_start = MPI_Wtime();",
  key: "start"
}, {
  t: "Mat_vect_mult(local_A, local_x, local_y, local_m, n, local_n, comm);"
}, {
  t: "inside: MPI_Allgather of x",
  elided: true,
  key: "allgather"
}, {
  t: "inside: the loop over this process's rows",
  elided: true,
  key: "rows"
}, {
  t: "local_finish = MPI_Wtime();",
  key: "finish"
}, {
  t: "local_elapsed = local_finish - local_start;",
  key: "elapsed"
}, {
  t: "MPI_Reduce(&local_elapsed, &elapsed, 1, MPI_DOUBLE, MPI_MAX, 0, comm);",
  key: "reduce"
}, {
  t: "if (my_rank == 0)"
}, {
  t: '   printf("Elapsed time = %e seconds\\n", elapsed);',
  key: "printf"
}];
const STRIP = {
  work: "...",
  barrier: "Barr.",
  start: "Wtime",
  allgather: "Allg.",
  rows: "rows",
  finish: "Wtime",
  elapsed: "elap.",
  reduce: "Red.",
  printf: "printf"
};
// "name = value" kept on one line, so the line under a card's name wraps between pairs
const pair = (name, v) => `${name}\u00a0=\u00a0${v ?? "–"}`;
const and = xs => xs.join(" and ");

// The reduce's messages land on process 0's card: its `elapsed` sits in the line under
// its name, since a second cell would not fit beside `local_elapsed`. Narrow, process
// 2's card sits under process 0's, so its send leaves from the card's top edge instead
// of crossing the card's own heading.
function run(barrier, narrow) {
  const tr = timingMachine({
    barrier,
    work: [0, 0, 2],
    rows: [1, 2, 1]
  }).runAll();
  for (const s of tr) for (const e of s.events) {
    if (e.into === "elapsed") e.into = "card";
    if (narrow && e.kind === "send" && e.lane === 2) e.from = "card";
  }
  return tr;
}
const WITH_BARRIER = (() => {
  const tr = run(true);
  return tr[tr.length - 1].lanes[0].locals.elapsed;
})();
function say(ran, l, snap) {
  const mine = snap.events.filter(e => e.lane === l.id);
  const L = l.locals;
  switch (ran.key) {
    case "work":
      return "is still on earlier work.";
    case "barrier":
      if (ran.waiting) return "waits in `MPI_Barrier` for process 2.";
      return ran.op instanceof BarrierEnter ? "reaches `MPI_Barrier`." : "leaves `MPI_Barrier`: every process has reached it.";
    case "start":
      return `reads the clock: \`local_start = ${L.local_start}\`.`;
    case "allgather":
      {
        const missing = [0, 1, 2].filter(q => q !== l.id && L.x[2 * q] === null);
        if (ran.waiting) return `waits in \`MPI_Allgather\` for process ${and(missing)}'s block of \`x\`, with its clock running.`;
        if (mine.some(e => e.kind === "send")) return "enters the `MPI_Allgather` inside `Mat_vect_mult` and sends its block of `x`.";
        return missing.length ? `receives what has been sent; process ${and(missing)}'s block of \`x\` is still missing.` : "has all of `x`, so the Allgather returns.";
      }
    case "rows":
      return "multiplies its rows of `A` by `x`.";
    case "finish":
      return `reads the clock: \`local_finish = ${L.local_finish}\`.`;
    case "elapsed":
      return `computes \`local_elapsed = ${L.local_finish} - ${L.local_start} = ${L.local_elapsed}\`.`;
    case "reduce":
      {
        if (l.id !== 0) return `sends \`local_elapsed = ${L.local_elapsed}\` to process 0 in \`MPI_Reduce\`.`;
        if (ran.waiting) return "waits in `MPI_Reduce` for the other values.";
        const parts = [];
        if (mine.some(e => e.kind === "enter")) parts.push(`enters \`MPI_Reduce\` with its own \`${L.local_elapsed}\``);
        for (const e of mine.filter(x => x.kind === "recv")) parts.push(`takes process ${e.from}'s \`${e.value}\``);
        return `${parts.join(", then ")}: the maximum so far is \`elapsed = ${L.elapsed}\`.`;
      }
    case "printf":
      return `prints \`Elapsed time = ${L.elapsed}\` (steps here, seconds in a real run).`;
    default:
      return null;
  }
}
function note(snap, k, trace, mode) {
  if (k !== trace.length - 1) return null;
  const e = snap.lanes.map(l => l.locals.local_elapsed),
    s = snap.lanes.map(l => l.locals.local_start);
  return mode === "barrier" ? {
    tone: "pos",
    text: `All three started their clocks at time ${s[0]}. The values ${e.join(", ")} measure the same stretch of the run, and \`elapsed = ${snap.lanes[0].locals.elapsed}\` is process 1's, the slowest.`
  } : {
    tone: "neg",
    text: `The clocks started at times ${s.join(", ")}, so the wait for process 2 inside \`MPI_Allgather\` is in the \`local_elapsed\` of processes 0 and 1 (${e[0]} and ${e[1]}): \`elapsed = ${snap.lanes[0].locals.elapsed}\`, against ${WITH_BARRIER} with the barrier.`
  };
}
export default function BarrierTiming() {
  const narrow = useNarrow();
  return /*#__PURE__*/React.createElement(Walk, {
    key: narrow ? "narrow" : "wide",
    narrow: narrow
  });
}
function Walk({
  narrow
}) {
  return LaneWalk({
    title: "Timing Mat_vect_mult with MPI_Wtime",
    srTitle: "Three processes time Mat_vect_mult with MPI_Wtime and report the maximum with MPI_Reduce; with MPI_Barrier first, all start their clocks together; without it, processes 0 and 1 start early and their times include waiting for process 2 inside MPI_Allgather.",
    modeLabel: "before local_start",
    modes: [{
      key: "barrier",
      label: "MPI_Barrier"
    }, {
      key: "none",
      label: "no barrier"
    }],
    trace: mode => run(mode === "barrier", narrow),
    shared: () => (narrow ? [] : [1, 2]).map(q => ({
      addr: `red${q}`,
      label: `in flight, ${q} → 0`,
      chan: `${q}>0`,
      small: true,
      get: snap => (snap.chans[`${q}>0`] || []).length ? String(snap.chans[`${q}>0`][0]) : null
    })),
    cells: () => [{
      name: "local_elapsed",
      get: l => l.locals.local_elapsed,
      small: true
    }],
    sub: (_m, l) => [pair("local_start", l.locals.local_start), pair("local_finish", l.locals.local_finish), ...(l.id === 0 ? [pair("elapsed", l.locals.elapsed)] : [])].join(", "),
    waitingText: l => `blocked in \`${{
      barrier: "MPI_Barrier",
      allgather: "MPI_Allgather",
      reduce: "MPI_Reduce"
    }[l.ran ? l.ran.key : ""] || "MPI"}\``,
    listing: mode => LISTING(mode === "barrier"),
    lang: "cpp",
    listingLabel: "the timing block, on every process",
    say,
    strip: ran => STRIP[ran.key] || ran.key,
    arrowLabel: e => e.kind === "send" || e.kind === "recv" ? String(e.value) : null,
    note,
    intro: mode => mode === "barrier" ? "Before time 0. Process 2 has two steps of earlier work left. `MPI_Wtime` returns the time on the strip." : "Before time 0. Process 2 has two steps of earlier work left, and nothing makes the others wait for it before they start their clocks.",
    footer: () => "Times are steps of the strip, not seconds. Under Open MPI, with process 2 held up, the result without the barrier was more than twice the one with it."
  });
}