/* AUTO-GENERATED from allgather-wait.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { LaneWalk } from "@course";
import { allgatherMachine } from "@course/logic";

/* Note 09's Mat_vect_mult body on three processes, with the 6 x 6 matrix and x of
   matvec-block-rows (x = 2 1 3 1 2 1, y = 31 31 26 36 26 31), local_n = local_m = 2.
   The listing is the note's block; the "..." line (late run only) stands for whatever
   process 2 was doing before. The three cells at the top stand for the messages of the
   Allgather: a block once sent can be received by every other process; the routing
   MPI uses is not drawn. The machine is allgatherMachine in _logic.mjs.
   Checked with Open MPI 4.1.6 (3 processes): x came out 2 1 3 1 2 1 everywhere and
   local_y 31 31, 26 36, 26 31; with process 2 held up for a second before the call,
   processes 0 and 1 entered MPI_Allgather at once and left it only when process 2
   entered. */

// Within a block the values are joined by a narrow no-break space, so a block reads as
// one group. x is the card's only cell (local_x and local_y sit in the line under the
// name), so all six values fit on one line and the Allgather's arrows leave the card.
const fmt = (v, k = 2) => v == null ? "–" : typeof v === "string" ? v : v.map(x => x == null ? "·" : x).map((x, i) => (i === 0 ? "" : i % k === 0 ? " " : "\u202f") + x).join("");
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
const LISTING = late => [...(late ? [{
  t: "earlier work (process 2 only)",
  elided: true,
  key: "work"
}] : []), {
  t: "x = malloc(n*sizeof(double));",
  key: "malloc"
}, {
  t: "MPI_Allgather(local_x, local_n, MPI_DOUBLE,",
  key: "allgather"
}, {
  t: "      x, local_n, MPI_DOUBLE, comm);"
}, {
  t: ""
}, {
  t: "for (local_i = 0; local_i < local_m; local_i++) {"
}, {
  t: "   local_y[local_i] = 0.0;"
}, {
  t: "   for (j = 0; j < n; j++)"
}, {
  t: "      local_y[local_i] += local_A[local_i*n+j]*x[j];",
  key: "row"
}, {
  t: "}"
}, {
  t: "free(x);",
  key: "free"
}];
const STRIP = {
  work: "...",
  malloc: "malloc",
  allgather: "Allgather",
  row: "row",
  free: "free"
};
const missingOf = l => Array.isArray(l.locals.x) ? [0, 1, 2].filter(q => q !== l.id && l.locals.x[2 * q] === null) : [];
const and = xs => xs.join(" and ");
function say(ran, l, snap) {
  const mine = snap.events.filter(e => e.lane === l.id);
  switch (ran.key) {
    case "work":
      return "is still on earlier work and has not reached `MPI_Allgather`.";
    case "malloc":
      return "allocates `x` for all 6 components.";
    case "allgather":
      {
        if (ran.waiting) return `waits in \`MPI_Allgather\` for process ${and(missingOf(l))}'s block.`;
        const sent = mine.find(e => e.kind === "send");
        if (sent) return `enters \`MPI_Allgather\`: its block \`${fmt(sent.value)}\` goes into its own \`x\` and out to the other two processes.`;
        const got = mine.filter(e => e.kind === "recv").map(e => `process ${e.from}'s \`${fmt(e.value)}\``);
        const miss = missingOf(l);
        return `receives ${and(got)}` + (miss.length ? `; it still needs process ${and(miss)}'s block.` : ". Its `x` is complete, so the call returns.");
      }
    case "row":
      {
        const li = l.locals.local_y[1] === null ? 0 : 1,
          i = 2 * l.id + li;
        return `computes \`local_y[${li}] = ${l.locals.local_y[li]}\` from row ${i} of \`A\` and all of \`x\`.`;
      }
    case "free":
      return "frees `x`.";
    default:
      return null;
  }
}
function note(snap, k, trace, mode) {
  if (k === trace.length - 1) return {
    tone: "pos",
    text: mode === "late" ? "`y = 31 31 26 36 26 31`, two components per process, all computed with the same `x`. Processes 0 and 1 could not leave `MPI_Allgather` until process 2 had entered it." : "`y = 31 31 26 36 26 31`, two components per process, all computed with the same `x`. All three entered `MPI_Allgather` together, so nobody waited."
  };
  const prev = trace[k - 1];
  const waitingNow = s => [0, 1].every(q => s.lanes[q].ran && s.lanes[q].ran.waiting);
  if (mode === "late" && waitingNow(snap) && !waitingNow(prev)) return {
    tone: null,
    text: "Processes 0 and 1 hold each other's blocks, but `x` is not complete without process 2's, so neither can leave the call."
  };
  return null;
}
export default function AllgatherWait() {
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
    title: "MPI_Allgather in Mat_vect_mult",
    srTitle: "Mat_vect_mult on three processes: each process allocates x, sends its block of x in MPI_Allgather and waits until it has every other block, then multiplies its two rows; when process 2 arrives late, processes 0 and 1 wait inside MPI_Allgather for it.",
    modeLabel: "arrival",
    modes: [{
      key: "together",
      label: "all arrive together"
    }, {
      key: "late",
      label: "process 2 arrives late"
    }],
    trace: mode => allgatherMachine({
      late: mode === "late",
      from: "card"
    }).runAll(),
    shared: () => (narrow ? [] : [0, 1, 2]).map(q => ({
      addr: `blk${q}`,
      label: `sent by process ${q}`,
      chan: `${q}>all`,
      small: true,
      get: snap => (snap.chans[`${q}>all`] || []).length ? fmt(snap.chans[`${q}>all`][0]) : null
    })),
    cells: () => [{
      name: "x",
      get: l => fmt(l.locals.x),
      small: true
    }],
    sub: (_m, l) => `local_x\u00a0=\u00a0${fmt(l.locals.local_x)}, local_y\u00a0=\u00a0${fmt(l.locals.local_y)}`,
    waitingText: () => "blocked in `MPI_Allgather`",
    listing: mode => LISTING(mode === "late"),
    lang: "cpp",
    listingLabel: "the body of Mat_vect_mult, on every process",
    say,
    strip: ran => narrow && ran.key === "allgather" ? "Allg." : STRIP[ran.key] || ran.key,
    arrowLabel: e => fmt(e.value),
    note,
    intro: mode => mode === "late" ? "Before time 0. Each process holds 2 components of `x` in `local_x` and 2 rows of `A`. Process 2 is still busy with earlier work." : "Before time 0. Each process holds 2 components of `x` in `local_x` and 2 rows of `A`. A dot is a component of `x` not yet received.",
    footer: () => narrow ? "Under Open MPI, with process 2 held up, processes 0 and 1 left `MPI_Allgather` only when process 2 entered it." : "The top cells stand for the messages; MPI picks the route each block takes to the others (a ring, a butterfly). Under Open MPI, with process 2 held up, processes 0 and 1 left `MPI_Allgather` only when process 2 entered it."
  });
}