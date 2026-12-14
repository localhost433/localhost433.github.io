/* AUTO-GENERATED from print-vector-gather.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { LaneWalk } from "@course";
import { printVectorMachine } from "@course/logic";

/* Note 09's Print_vector on three processes, printing z = x + y with x = y = 0 1 ... 8,
   so local_b holds 0 2 4, 6 8 10 and 12 14 16. The listing is the note's body of
   Print_vector, with the earlier work (Parallel_vector_sum and the call) as one "..."
   line whose length differs per process, so that one block reaches process 0 before
   the other. The machine is printVectorMachine in _logic.mjs.
   Checked with Open MPI 4.1.6 (3 processes, the two senders delayed by different
   amounts, both orders): each sender left MPI_Gather as soon as it called it, process 0
   left after the later sender had called, and printed the nine values in rank order in
   both runs. */

const fmt = v => v == null ? "NULL" : typeof v === "string" ? v : v.map(x => x == null ? "·" : x).map((x, i) => (i === 0 ? "" : i % 3 === 0 ? " " : "\u00a0") + x).join("");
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
const LISTING = [{
  t: "earlier work: Parallel_vector_sum, then Print_vector(\"z\", local_z, ...)",
  elided: true,
  key: "work"
}, {
  t: "if (my_rank == 0) {"
}, {
  t: "   b = malloc(n*sizeof(double));",
  key: "malloc"
}, {
  t: "   MPI_Gather(local_b, local_n, MPI_DOUBLE, b, local_n, MPI_DOUBLE, 0, comm);",
  key: "gather0"
}, {
  t: '   printf("%s\\n", title);',
  key: "title"
}, {
  t: "   for (i = 0; i < n; i++)"
}, {
  t: '      printf("%f ", b[i]);',
  key: "print"
}, {
  t: '   printf("\\n");'
}, {
  t: "   free(b);",
  key: "free"
}, {
  t: "} else {"
}, {
  t: "   MPI_Gather(local_b, local_n, MPI_DOUBLE, b, local_n, MPI_DOUBLE, 0, comm);",
  key: "gatherN"
}, {
  t: "}"
}];
const STRIP = {
  work: "...",
  malloc: "malloc",
  gather0: "Gather",
  gatherN: "Gather",
  title: "printf",
  print: "printf",
  free: "free"
};
function say(ran, l, snap, mode) {
  const got = snap.events.filter(e => e.kind === "recv" && e.lane === l.id);
  switch (ran.key) {
    case "work":
      return "is still on its earlier work.";
    case "malloc":
      return "allocates `b` for all 9 components.";
    case "gather0":
      {
        const missing = [1, 2].filter(q => Array.isArray(l.locals.b) && l.locals.b[3 * q] === null);
        if (ran.waiting) return `waits in \`MPI_Gather\` for process ${missing.join(" and ")}'s block.`;
        const parts = [];
        if (snap.events.some(e => e.kind === "enter" && e.lane === l.id)) parts.push("enters `MPI_Gather` and copies its own block `0 2 4` into `b[0]` to `b[2]`");
        for (const e of got) parts.push(`receives process ${e.from}'s block \`${fmt(e.value)}\` into \`b[${3 * e.from}]\` to \`b[${3 * e.from + 2}]\``);
        const tail = missing.length ? `; process ${missing.join(" and ")}'s block is still missing.` : ": `b` is complete and the call returns.";
        return parts.join(", then ") + tail;
      }
    case "title":
      return "prints the title `z`.";
    case "print":
      return "prints `0.000000 2.000000 ... 16.000000`, all 9 values in order.";
    case "free":
      return "frees `b`.";
    case "gatherN":
      return `calls \`MPI_Gather\` with \`b = NULL\`: its block \`${fmt(l.locals.local_b)}\` leaves for process 0, and the call returns.`;
    default:
      return null;
  }
}
function note(snap, k, trace, mode) {
  if (k === trace.length - 1) return {
    tone: "pos",
    text: `Process ${mode}'s block reached process 0 first. The printed vector is in rank order either way, because process q's block always goes to \`b[3q]\` to \`b[3q+2]\` (3 is \`recv_count\`).`
  };
  const b = snap.lanes[0].locals.b;
  if (Array.isArray(b) && b[3] === null && b[6] !== null) return {
    tone: null,
    text: "Process 2's block is already at `b[6]` to `b[8]`, while `b[3]` to `b[5]` wait for process 1."
  };
  return null;
}
export default function PrintVectorGather() {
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
    title: "Print_vector on three processes",
    srTitle: "Print_vector on three processes: processes 1 and 2 send their blocks of z to process 0 when they reach MPI_Gather, in either order; process 0 places each block at its rank's offset in b and prints only when all three are there.",
    modeLabel: "earlier work",
    modes: [{
      key: "1",
      label: "process 1 finishes first"
    }, {
      key: "2",
      label: "process 2 finishes first"
    }],
    trace: mode => printVectorMachine({
      first: +mode
    }).runAll(),
    shared: () => (narrow ? [] : [1, 2]).map(q => ({
      addr: `from${q}`,
      label: `in flight, ${q} → 0`,
      chan: `${q}>0`,
      small: true,
      get: snap => (snap.chans[`${q}>0`] || []).length ? fmt(snap.chans[`${q}>0`][0]) : null
    })),
    cells: (_m, l) => narrow ? [{
      name: l.id === 0 ? "b" : "local_b",
      get: x => fmt(l.id === 0 ? x.locals.b : x.locals.local_b),
      small: true
    }] : [{
      name: "local_b",
      get: x => fmt(x.locals.local_b),
      small: true
    }, {
      name: "b",
      get: x => fmt(x.locals.b),
      small: true
    }],
    sub: (_m, l) => narrow ? l.id === 0 ? `local_b = ${fmt(l.locals.local_b)}` : "b = NULL" : `my_rank = ${l.id}`,
    waitingText: () => "blocked in `MPI_Gather`",
    listing: () => LISTING,
    lang: "cpp",
    listingLabel: "Print_vector's body, on every process",
    say,
    strip: ran => STRIP[ran.key] || ran.key,
    arrowLabel: e => narrow && e.kind === "recv" ? null : fmt(e.value),
    note,
    intro: () => "Before time 0. Each process holds its block of `z` in `local_b`: three components each. A dot is a place in `b` not yet written.",
    footer: () => "Each block lands at its rank's place in process 0's `b`, whichever arrives first. Under Open MPI each sender left `MPI_Gather` at once, and process 0 only after the later sender had called."
  });
}