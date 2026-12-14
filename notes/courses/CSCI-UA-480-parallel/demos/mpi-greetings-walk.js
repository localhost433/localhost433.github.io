/* AUTO-GENERATED from mpi-greetings-walk.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { LaneWalk, useWidth } from "@course";
import { greetingsTrace, greetingText } from "@course/logic";

/* The greetings program, mpihello_comm.c (note 07), stepped on four processes.
   One listing, a marker per process: SPMD, so each process takes its own branch of
   the same code. Each process has its own `greeting`; the three cells above the lanes
   are the messages MPI holds for process 0, one per sender, shown by their envelope
   (the text itself is in the sender's and then in process 0's `greeting`). The listing is the C from
   the note with the declarations and MPI_Init folded into one elided line (the note prints
   the whole program just above); MPI_Init and MPI_Comm_size share the step of
   MPI_Comm_rank. The stdout row shows only what process 0 has printed, without the
   mpiexec prompt line (the intro names the command), so it grows to four lines at most.
   MPI_Send returning before the receive is the buffered case; for a large message an
   implementation may block the sender until process 0 receives (the footer says so). Programs and schedules are greetingsTrace in _logic.mjs (pinned by
   _logic.note06-07.test.js). Checked with Open MPI on 4 processes: rank order every
   run, and with rank 1 sleeping before its send, ranks 2 and 3's MPI_Send returned at
   once while rank 0 waited for rank 1.
   Below 600 px the three cells stack, and arrows from the lanes up to them would cross
   every card; there the trace hands LaneWalk no events, so the cells' highlight alone
   shows a message arriving or leaving. */

const P = 4;
const LISTING = [{
  t: "declarations, MPI_Init(NULL, NULL);",
  elided: true
}, {
  t: "MPI_Comm_size(MPI_COMM_WORLD, &comm_sz);"
}, {
  t: "MPI_Comm_rank(MPI_COMM_WORLD, &my_rank);",
  key: "rank"
}, {
  t: "if (my_rank != 0) {"
}, {
  t: '   sprintf(greeting, "Greetings from process %d of %d!", my_rank, comm_sz);',
  key: "sprintf"
}, {
  t: "   MPI_Send(greeting, strlen(greeting)+1, MPI_CHAR, 0, 0, MPI_COMM_WORLD);",
  key: "send"
}, {
  t: "} else {"
}, {
  t: '   printf("Greetings from process %d of %d!\\n", my_rank, comm_sz);',
  key: "print0"
}, {
  t: "   for (int q = 1; q < comm_sz; q++) {",
  key: "for"
}, {
  t: "      MPI_Recv(greeting, MAX_STRING, MPI_CHAR, q,",
  key: "recv"
}, {
  t: "               0, MPI_COMM_WORLD, MPI_STATUS_IGNORE);"
}, {
  t: '      printf("%s\\n", greeting);',
  key: "print"
}, {
  t: "   }"
}, {
  t: "}"
}, {
  t: "MPI_Finalize();",
  key: "fin"
}];
const STRIP = {
  rank: "rank",
  sprintf: "sprintf",
  send: "Send",
  print0: "printf",
  for: "for",
  recv: "Recv",
  print: "printf",
  fin: "Final"
};
function say(ran, l, snap) {
  const r = l.id;
  switch (ran.key) {
    case "rank":
      return `learns \`my_rank = ${r}\`, \`comm_sz = ${P}\`.`;
    case "sprintf":
      return "writes its greeting into its own `greeting`.";
    case "send":
      return `calls \`MPI_Send\`: ${greetingText(r, P).length + 1} chars for process 0. The message is small, so MPI buffers it and the call returns.`;
    case "print0":
      return `takes the \`else\` branch and prints \`${greetingText(0, P)}\`.`;
    case "for":
      return `sets \`q = ${l.locals.q}\`: the next receive names process ${l.locals.q} as its source.`;
    case "recv":
      return ran.waiting ? `is in \`MPI_Recv\` from process ${l.locals.q}, which has not sent yet. The messages already queued from other processes do not match \`source = ${l.locals.q}\`.` : `receives process ${l.locals.q}'s message into its \`greeting\`${l.locals.q > 1 ? `, overwriting process ${l.locals.q - 1}'s` : ""}.`;
    case "print":
      return `prints \`${l.locals.greeting}\`.`;
    case "fin":
      return r === 0 ? `leaves the loop (\`q = ${P}\` is not below \`comm_sz\`) and calls \`MPI_Finalize\`.` : "calls `MPI_Finalize`.";
    default:
      return null;
  }
}
function note(snap, k, trace) {
  const z = snap.lanes[0];
  if (z.ran && z.ran.waiting && !(trace[k - 1].lanes[0].ran || {}).waiting) return {
    tone: "neg",
    text: "Process 0 is blocked although two messages have arrived: it asked for process 1's, and only that one can end this receive."
  };
  if (k === trace.length - 1) return {
    tone: "pos",
    text: "Output in rank order, 0, 1, 2, 3. It cannot come out any other way: process 0 does all the printing, and it asks for the messages one rank at a time."
  };
  return null;
}
export default function MpiGreetingsWalk() {
  const wrap = React.useRef(null);
  const narrowRef = React.useRef(false);
  narrowRef.current = useWidth(wrap) < 600;
  const trace = mode => greetingsTrace(mode, P).map(snap => {
    const ev = snap.events;
    return Object.defineProperty(snap, "events", {
      get: () => narrowRef.current ? [] : ev
    });
  });
  return /*#__PURE__*/React.createElement("div", {
    ref: wrap
  }, LaneWalk({
    title: "The greetings program on four processes",
    srTitle: "Four MPI processes run the greetings program: processes 1 to 3 write a greeting into their own buffer and send it to process 0; process 0 prints its own greeting, then receives from process 1, 2 and 3 in that order and prints each one.",
    modeLabel: "start times",
    modes: [{
      key: "together",
      label: "all start together"
    }, {
      key: "late1",
      label: "process 1 starts late"
    }],
    trace,
    shared: () => [1, 2, 3].map(q => ({
      addr: `m${q}`,
      label: `held by MPI, ${q} → 0`,
      short: `${q} → 0`,
      chan: `${q}>0`,
      small: true,
      get: snap => {
        const m = (snap.chans[`${q}>0`] || [])[0];
        return m ? `tag 0, ${m.length + 1} chars` : null;
      }
    })),
    cells: () => [{
      name: "greeting",
      get: x => x.locals.greeting,
      small: true
    }],
    // no-break spaces, so a narrow card wraps after the comma and not inside "q = 1"
    sub: (_m, l) => (l.locals.my_rank == null ? "my_rank\u00a0=\u00a0?" : `my_rank\u00a0=\u00a0${l.locals.my_rank}`) + (l.locals.q != null ? `, q\u00a0=\u00a0${l.locals.q}` : ""),
    waitingText: l => `blocked in \`MPI_Recv\` from ${l.locals.q}`,
    outputLabel: "printed by process 0",
    output: snap => snap.lanes[0].locals.out.map(text => ({
      lane: null,
      text
    })),
    listing: () => LISTING,
    lang: "cpp",
    listingLabel: "the one program all four run",
    say,
    strip: ran => STRIP[ran.key] || ran.key,
    arrowLabel: e => e.kind === "send" ? "MPI_Send" : "MPI_Recv",
    note,
    intro: mode => mode === "together" ? "Before time 0. `mpiexec -n 4` starts four copies of one program; `my_rank` will decide which branch each copy takes." : "Before time 0. Same program, but process 1 gets going four steps after the others, as if its node were slow to start.",
    footer: () => "One step per line of C, not a fixed length of time. A large message may instead hold `MPI_Send` until process 0 receives."
  }));
}