/* AUTO-GENERATED from getinput-bcast-tree.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { LaneWalk, useWidth, useColors, FS } from "@course";
import { bcastMachine, bcastChildren, getInputLoopMachine, getInputStats, GI_VARS } from "@course/logic";

/* Note 08's second Get_input: three MPI_Bcast calls on four processes. Inside each call a
   process receives from its parent in a tree rooted at 0 (the root does not) and sends
   to its children; the user code has no receive and no tag. Two trees: the reduction tree
   run backwards, as the note describes it (0 sends to 2, then 0 to 1 and 2 to 3), and
   the binomial tree Open MPI 4.1.6 used here (0 sends to 1 and 2, then 1 to 3), found
   with mpirun -n 4 by delaying one process at a time before the three calls: only a late
   process 1 held another process up (process 3), and forcing the binomial algorithm
   gave the same pattern. The order of process 0's two sends in that tree follows Open
   MPI's source (children in tree order), not a measurement. One message per time step
   is the figure's clock; a cell between the processes lists the messages in flight on one
   edge of the tree, oldest on the left. bcastMachine in _logic.mjs, pinned by _logic.note08.test.js. */

const P = 4;
const LISTING = [{
  t: "void Get_input(int my_rank, int comm_sz, double* a_p, double* b_p, int* n_p) {"
}, {
  t: "   if (my_rank == 0) {"
}, {
  t: '      printf("Enter a, b, and n\\n");'
}, {
  t: '      scanf("%lf %lf %d", a_p, b_p, n_p);',
  key: "scanf"
}, {
  t: "   }"
}, {
  t: "   MPI_Bcast(a_p, 1, MPI_DOUBLE, 0, MPI_COMM_WORLD);",
  key: "bcasta"
}, {
  t: "   MPI_Bcast(b_p, 1, MPI_DOUBLE, 0, MPI_COMM_WORLD);",
  key: "bcastb"
}, {
  t: "   MPI_Bcast(n_p, 1, MPI_INT,    0, MPI_COMM_WORLD);",
  key: "bcastn"
}, {
  t: "}"
}];
const fmt = m => m == null ? null : m.d ? m.x.toFixed(1) : String(m.x);
// The cell's name and value share one 12px monospace grid (no-break spaces in the name,
// padded values), so each value sits under its own name; an empty value is a muted dash.
// Values are cached by text, so an unchanged cell is the same element and is not lit.
const CELL = GI_VARS.join("\u00a0\u00a0");
const cellCache = new Map();
const threeOf = C => l => {
  const vals = GI_VARS.map(v => fmt(l.locals[v]));
  const key = vals.join("|") + C.muted;
  if (!cellCache.has(key)) {
    cellCache.set(key, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: FS.small,
        whiteSpace: "pre"
      }
    }, vals.map((v, i) => /*#__PURE__*/React.createElement(React.Fragment, {
      key: i
    }, v == null ? /*#__PURE__*/React.createElement("span", {
      style: {
        color: C.muted,
        fontWeight: 400
      }
    }, "–".padEnd(4)) : v.padEnd(4), i < vals.length - 1 ? "  " : ""))));
  }
  return cellCache.get(key);
};
const kidsOf = mode => bcastChildren(P, mode);
const edges = mode => kidsOf(mode).flatMap((cs, v) => cs.map(c => [v, c])).sort((x, y) => x[1] - y[1]);
const LOOP = getInputStats(getInputLoopMachine({
  p: P
}).runAll());

// As in getinput-send-loop: arrows end on a card's top edge, and are turned off in the
// narrow two-by-two layout, where they would cross the first row of cards.
const traceOf = mode => bcastMachine({
  p: P,
  tree: mode
}).runAll().map(s => ({
  ...s,
  events: s.events.map(e => e.kind === "send" ? {
    ...e,
    from: null
  } : e.kind === "recv" ? {
    ...e,
    into: null
  } : e)
}));
function say(ran, l) {
  const op = ran.op,
    call = `\`MPI_Bcast(${op && op.v ? op.v.slice(1) : ""}, ...)\``;
  if (ran.key === "scanf") return "prints the prompt and reads `0 3 1024` from `stdin`.";
  if (op && op.dest != null) {
    return l.id === 0 ? `in ${call}, sends \`${fmt(l.locals[op.v])}\` to process ${op.dest}.` : `still in ${call}, passes \`${fmt(l.locals[op.v])}\` on to process ${op.dest}.`;
  }
  if (ran.waiting) return `is in ${call}, waiting for process ${op.src}.`;
  return `in ${call}, receives \`${fmt(l.locals[op.v])}\` from process ${op.src} into \`${op.v}\`.`;
}
export default function GetInputBcastTree() {
  const box = React.useRef(null);
  const narrowRef = React.useRef(false);
  narrowRef.current = useWidth(box) < 600;
  const C = useColors();
  return /*#__PURE__*/React.createElement("div", {
    ref: box
  }, LaneWalk(config(narrowRef, C)));
}
function config(narrowRef, C) {
  return {
    title: "Get_input with three MPI_Bcast calls",
    srTitle: "Four processes run the second Get_input: process 0 reads a, b and n, then all four call MPI_Bcast three times; inside each call the value travels down a tree, with one process passing it on, under the tree the note describes and under the tree Open MPI 4.1.6 used.",
    modeLabel: "the tree inside MPI_Bcast",
    modes: [{
      key: "note",
      label: "the note's tree"
    }, {
      key: "ompi",
      label: "Open MPI 4.1.6's tree"
    }],
    trace: traceOf,
    arrows: narrowRef.current ? false : undefined,
    shared: mode => edges(mode).map(([v, c]) => ({
      addr: `c${v}${c}`,
      chan: `${v}>${c}`,
      label: `in flight, ${v} → ${c}`,
      short: `${v} → ${c}`,
      small: true,
      get: snap => {
        const q = snap.chans[`${v}>${c}`] || [];
        return q.length ? q.map(fmt).join("  ") : null;
      }
    })),
    cells: () => [{
      name: CELL,
      get: threeOf(C),
      small: true
    }],
    sub: (_m, l) => `my_rank = ${l.id}`,
    waitingText: () => "waiting inside `MPI_Bcast`",
    listing: () => LISTING,
    lang: "cpp",
    listingLabel: "the program every process runs",
    say,
    strip: ran => ran.key === "scanf" ? "scanf" : ran.op.tag,
    arrowLabel: e => fmt(e.value),
    note: (snap, k, trace, mode) => {
      if (k !== trace.length - 1) return null;
      const st = getInputStats(trace);
      const relay = kidsOf(mode).findIndex((cs, v) => v > 0 && cs.length > 0);
      return {
        tone: "pos",
        text: `Every process has \`0.0  3.0  1024\` after time ${st.doneAt}, against time ${LOOP.doneAt} for the send loop. The number of messages is the same, ${st.sends} (each value still has to reach ${P - 1} processes), but process 0 sent ${st.rootSends} of them instead of ${LOOP.rootSends}: process ${relay}, which called the same \`MPI_Bcast\`, sent the rest.`
      };
    },
    intro: () => "Before time 0. Only process 0 can read `stdin`. All four processes will make the same three `MPI_Bcast` calls, with process 0 named as the source in each.",
    footer: () => "For process 0, `a_p` is an input to `MPI_Bcast`; for the others it is where the value lands. The tree is the library's choice: the user code is the same for both."
  };
}