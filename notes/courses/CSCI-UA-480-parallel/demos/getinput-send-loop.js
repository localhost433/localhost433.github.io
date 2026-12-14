/* AUTO-GENERATED from getinput-send-loop.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { LaneWalk, useWidth, useColors, FS } from "@course";
import { getInputLoopMachine, getInputStats, GI_VARS } from "@course/logic";

/* Note 08's first Get_input: process 0 reads a, b, n and sends each to every other
   process in a loop; the others receive. Four processes. The listing is the note's C;
   one elided line stands for process 2's work before the call in the second variant.
   One message or one call per tick is the figure's clock, not a measurement. Sends do
   not wait for the receive, as Open MPI's do for these 8-byte messages (checked with
   mpirun -n 4: with process 2 a second late, process 0 still left the loop at once
   and process 2 then received 0, 3, 1024 in order). getInputLoopMachine in _logic.mjs,
   pinned by _logic.note08.test.js. */

const P = 4;
const BUSY = {
  t: "work in main before the call",
  elided: true,
  key: "busy"
};
const LISTING = [{
  t: "void Get_input(int my_rank, int comm_sz, double* a_p, double* b_p, int* n_p) {"
}, {
  t: "   int dest;"
}, {
  t: "   if (my_rank == 0) {"
}, {
  t: '      printf("Enter a, b, and n\\n");'
}, {
  t: '      scanf("%lf %lf %d", a_p, b_p, n_p);',
  key: "scanf"
}, {
  t: "      for (dest = 1; dest < comm_sz; dest++) {"
}, {
  t: "         MPI_Send(a_p, 1, MPI_DOUBLE, dest, 0, MPI_COMM_WORLD);",
  key: "senda"
}, {
  t: "         MPI_Send(b_p, 1, MPI_DOUBLE, dest, 0, MPI_COMM_WORLD);",
  key: "sendb"
}, {
  t: "         MPI_Send(n_p, 1, MPI_INT,    dest, 0, MPI_COMM_WORLD);",
  key: "sendn"
}, {
  t: "      }"
}, {
  t: "   } else {"
}, {
  t: "      MPI_Recv(a_p, 1, MPI_DOUBLE, 0, 0, MPI_COMM_WORLD, MPI_STATUS_IGNORE);",
  key: "recva"
}, {
  t: "      MPI_Recv(b_p, 1, MPI_DOUBLE, 0, 0, MPI_COMM_WORLD, MPI_STATUS_IGNORE);",
  key: "recvb"
}, {
  t: "      MPI_Recv(n_p, 1, MPI_INT,    0, 0, MPI_COMM_WORLD, MPI_STATUS_IGNORE);",
  key: "recvn"
}, {
  t: "   }"
}, {
  t: "}"
}];
const fmt = m => m == null ? null : m.d ? m.x.toFixed(1) : String(m.x);
const name = v => v.slice(1, 2);
const SCHED = {
  ready: {},
  late: {
    late: 2,
    busy: 7
  }
};
// One cell per lane holds all three values (three cells do not fit four lanes at
// phone width). Message arrows run between a lane card's top edge and its channel, in
// the gap above the cards. In the narrow two-by-two layout they would cross the first
// row of cards, so there they are turned off (arrows: false) and the highlighted
// channel and cell carry the step.
const traceOf = mode => getInputLoopMachine({
  p: P,
  ...SCHED[mode]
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
function say(ran, l, snap) {
  const op = ran.op;
  if (ran.key === "busy") return "is still busy in `main` and has not called `Get_input`.";
  if (ran.key === "scanf") return "prints the prompt and reads `0 3 1024` from `stdin`.";
  if (ran.key.startsWith("send")) {
    const q = (snap.chans[`0>${op.dest}`] || []).length;
    return `sends \`*${name(op.v)}_p = ${fmt(l.locals[op.v])}\` to process ${op.dest}${q > 1 ? `; ${q} messages now wait for process ${op.dest}` : ""}.`;
  }
  if (ran.waiting) return `is blocked in \`MPI_Recv(${op.v.slice(1)}, ...)\`: nothing from process 0 has arrived yet.`;
  return `receives the oldest message from process 0 into \`${op.v}\`: \`${fmt(l.locals[op.v])}\`.`;
}
export default function GetInputSendLoop() {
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
    title: "Get_input with a loop of MPI_Send on process 0",
    srTitle: "Four processes run the first Get_input: process 0 reads a, b and n and sends them one message at a time to processes 1, 2 and 3, which block in MPI_Recv until their messages arrive; in a second variant process 2 starts late and its three messages wait in order.",
    modeLabel: "the other processes",
    modes: [{
      key: "ready",
      label: "all call Get_input at once"
    }, {
      key: "late",
      label: "process 2 starts late"
    }],
    trace: traceOf,
    arrows: narrowRef.current ? false : undefined,
    shared: () => [1, 2, 3].map(q => ({
      addr: `c${q}`,
      chan: `0>${q}`,
      label: `in flight, 0 → ${q}`,
      short: `0 → ${q}`,
      small: true,
      get: snap => {
        const c = snap.chans[`0>${q}`] || [];
        return c.length ? c.map(fmt).join("  ") : null;
      }
    })),
    cells: () => [{
      name: CELL,
      get: threeOf(C),
      small: true
    }],
    sub: (_m, l) => `my_rank = ${l.id}`,
    waitingText: () => "blocked in `MPI_Recv`",
    listing: mode => mode === "late" ? [BUSY, ...LISTING] : LISTING,
    lang: "cpp",
    listingLabel: "the program every process runs",
    say,
    strip: ran => ran.key === "busy" ? "busy" : ran.key === "scanf" ? "scanf" : ran.op.tag,
    arrowLabel: e => fmt(e.value),
    note: (snap, k, trace, mode) => {
      if (k !== trace.length - 1) {
        const q2 = x => (x.chans["0>2"] || []).length;
        if (mode === "late" && q2(snap) === 3 && q2(trace[k - 1]) < 3) return {
          tone: null,
          text: "All three messages for process 2 are in flight while it is still busy. Each `MPI_Send` returned without waiting for a receive, so process 0 goes straight on to process 3."
        };
        return null;
      }
      const st = getInputStats(trace);
      return {
        tone: "pos",
        text: `Every process has \`0.0  3.0  1024\` after time ${st.doneAt}. Process 0 made all ${st.rootSends} sends itself, one after another, so process 3 waited longest for its first value.${mode === "late" ? " The three messages to process 2 queued in the order sent and its three receives took them in that order: with one tag, order is what matches them." : ""}`
      };
    },
    intro: mode => mode === "late" ? "Before time 0. Only process 0 can read `stdin`. Process 2 is still busy with earlier work; the others are about to call `Get_input`." : "Before time 0. Only process 0 can read `stdin`; the other processes' `*a_p`, `*b_p`, `*n_p` hold nothing yet.",
    footer: () => "Messages in flight are listed oldest first. These sends return without waiting for the receive, as Open MPI's do for messages this small; the standard also allows `MPI_Send` to wait for it."
  };
}