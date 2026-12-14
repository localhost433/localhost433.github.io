/* AUTO-GENERATED from read-vector-scatter.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { LaneWalk } from "@course";
import { readVectorMachine } from "@course/logic";

/* Note 09's Read_vector on three processes, n = 9, local_n = 3, as a LaneWalk. The
   listing is the note's function as written. The input 0 1 ... 8 is read in three steps
   (three numbers a step) so that process 0's reading takes visible time; in a real run
   scanf takes as long as the user does. The machine is readVectorMachine in _logic.mjs.
   Checked with Open MPI 4.1.6 (3 processes, process 0 held up for a second before its
   call): processes 1 and 2 entered MPI_Scatter at once with a = NULL and left it only
   when process 0 called it; local_a came out 0 1 2, 3 4 5, 6 7 8. */

// Blocks of three are joined by no-break spaces, so a long array wraps between blocks.
const fmt = v => v == null ? "NULL" : typeof v === "string" ? v : v.map(x => x == null ? "·" : x).map((x, i) => (i === 0 ? "" : i % 3 === 0 ? " " : "\u00a0") + x).join("");

// Below 600 px the cards are too narrow for two cells and the two channel cells would
// stack, so `a` moves into the line under the name, the channels are left out, and the
// scatter's arrows go from process 0's card to the receivers' cards.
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
  t: "void Read_vector(double local_a[], int local_n, int n,"
}, {
  t: "                 char vec_name[], int my_rank, MPI_Comm comm) {"
}, {
  t: "   double* a = NULL;"
}, {
  t: "   int i;"
}, {
  t: ""
}, {
  t: "   if (my_rank == 0) {"
}, {
  t: "      a = malloc(n*sizeof(double));",
  key: "malloc"
}, {
  t: '      printf("Enter the vector %s\\n", vec_name);',
  key: "printf"
}, {
  t: "      for (i = 0; i < n; i++)"
}, {
  t: '         scanf("%lf", &a[i]);',
  key: "scanf"
}, {
  t: "      MPI_Scatter(a, local_n, MPI_DOUBLE, local_a, local_n, MPI_DOUBLE, 0, comm);",
  key: "scatter0"
}, {
  t: "      free(a);",
  key: "free"
}, {
  t: "   } else {"
}, {
  t: "      MPI_Scatter(a, local_n, MPI_DOUBLE, local_a, local_n, MPI_DOUBLE, 0, comm);",
  key: "scatterN"
}, {
  t: "   }"
}, {
  t: "}  /* Read_vector */"
}];
const STRIP = {
  malloc: "malloc",
  printf: "printf",
  scanf: "scanf",
  scatter0: "Scatter",
  scatterN: "Scatter",
  free: "free"
};
function say(ran, l, snap) {
  const read = Array.isArray(l.locals.a) ? l.locals.a.filter(v => v !== null).length : 0;
  switch (ran.key) {
    case "malloc":
      return "allocates `a`, room for 9 doubles, none of them read yet.";
    case "printf":
      return "prints `Enter the vector x` and waits for input.";
    case "scanf":
      return read < 9 ? `reads \`a[${read - 3}]\` to \`a[${read - 1}]\`; ${9 - read} numbers still to come.` : "reads `a[6]` to `a[8]`: all 9 numbers are in `a`.";
    case "scatter0":
      return "calls `MPI_Scatter`: `3 4 5` leaves for process 1 and `6 7 8` for process 2. Its own block, `0 1 2`, goes into its own `local_a`.";
    case "free":
      return "frees `a`. Process 0 now holds only its own block, like the others.";
    case "scatterN":
      {
        if (!ran.waiting) return `returns from \`MPI_Scatter\` with \`local_a = ${fmt(l.locals.local_a)}\`.`;
        return snap.t === 0 ? "calls `MPI_Scatter` with `a = NULL`. Its block has to come from process 0, so it waits." : "is still in `MPI_Scatter`.";
      }
    default:
      return null;
  }
}
function note(snap, k, trace) {
  if (k === trace.length - 1) return {
    tone: "pos",
    text: "Each process holds 3 of the 9 components in `local_a`, and only process 0 ever allocated all 9. Processes 1 and 2 were inside `MPI_Scatter` for the whole time process 0 was reading."
  };
  if (snap.events.some(e => e.kind === "send")) return {
    tone: null,
    text: "`send_count = 3` is the count for each process, not the length of `a`: process q gets the 3 elements that start at `a[3q]`."
  };
  return null;
}
export default function ReadVectorScatter() {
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
    title: "Read_vector on three processes",
    srTitle: "Read_vector on three processes: process 0 allocates a and reads nine numbers while processes 1 and 2 wait inside MPI_Scatter; then one call sends three numbers to each process and process 0 keeps its own three.",
    trace: () => readVectorMachine({
      from: narrow ? "card" : "a"
    }).runAll(),
    shared: () => (narrow ? [] : [1, 2]).map(q => ({
      addr: `to${q}`,
      label: `in flight, 0 → ${q}`,
      chan: `0>${q}`,
      small: true,
      get: snap => (snap.chans[`0>${q}`] || []).length ? fmt(snap.chans[`0>${q}`][0]) : null
    })),
    cells: () => [...(narrow ? [] : [{
      name: "a",
      get: l => fmt(l.locals.a),
      small: true
    }]), {
      name: "local_a",
      get: l => fmt(l.locals.local_a),
      small: true
    }],
    sub: (_m, l) => narrow ? `my_rank = ${l.id}, a = ${fmt(l.locals.a)}` : `my_rank = ${l.id}`,
    waitingText: () => "blocked in `MPI_Scatter`",
    listing: () => LISTING,
    lang: "cpp",
    listingLabel: "the function every process runs",
    say,
    strip: ran => STRIP[ran.key] || ran.key,
    arrowLabel: e => narrow && e.kind === "recv" ? null : fmt(e.value),
    note,
    intro: () => "Before time 0. `n = 9` and `local_n = 3`; the input is `0 1 2 3 4 5 6 7 8`. Every process calls `Read_vector`, and `my_rank` decides the branch. A dot is an element not yet written.",
    footer: () => "The three `scanf` steps stand for the user typing, which can take any time. Under Open MPI, with process 0 held up, processes 1 and 2 also waited in `MPI_Scatter` until it called."
  });
}