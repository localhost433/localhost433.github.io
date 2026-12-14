/* AUTO-GENERATED from oddeven-sendrecv-lanes.jsx by `npm run build:artifacts`. Do not edit. */
import { LaneWalk } from "@course";
import { sortLoopMachine, sortLoopWaits } from "@course/logic";

/* Note 10's final odd-even loop with MPI_Sendrecv, as a LaneWalk on four processes
   holding the keys of the odd-even-sort figure. One listing line per tick: qsort,
   Compute_partner, then either the idle test or MPI_Sendrecv and the merge. The
   rules are sortLoopMachine in _logic.mjs: a process's MPI_Sendrecv returns only in
   a tick where its partner is in the matching call too. The listing is the note's
   code with the long MPI_Sendrecv and merge lines broken to fit. Checked under
   Open MPI 4.1.6 with 4 processes (a scratch oes.c running the note's code with
   timestamps around MPI_Sendrecv): same keys after every phase; with rank 2
   slowed after qsort, ranks 3, 1 and 0 wait in phases 0, 1 and 2; with a delay in
   every merge, the idle ranks enter phase 2's MPI_Sendrecv early and wait. Ticks
   are steps, not measured times. */

const BLOCKS = [[15, 11, 9, 16], [3, 14, 8, 7], [4, 6, 12, 10], [5, 2, 13, 1]];
const SLOW = {
  even: {},
  slow: {
    2: 4
  }
};
const LISTING = [{
  t: "qsort(my_keys, n/comm_sz, sizeof(int), Compare);",
  key: "qsort"
}, {
  t: "for (phase = 0; phase < comm_sz; phase++) {"
}, {
  t: "   partner = Compute_partner(phase, my_rank);",
  key: "partner"
}, {
  t: "   if (partner != MPI_PROC_NULL) {",
  key: "idle"
}, {
  t: "      MPI_Sendrecv(my_keys,   n/comm_sz, MPI_INT, partner, 0,",
  key: "sendrecv"
}, {
  t: "                   recv_keys, n/comm_sz, MPI_INT, partner, 0,",
  key: "sendrecv"
}, {
  t: "                   comm, MPI_STATUS_IGNORE);",
  key: "sendrecv"
}, {
  t: "      if (my_rank < partner)",
  key: "low"
}, {
  t: "         Merge_low(my_keys, recv_keys, temp_keys, n/comm_sz);",
  key: "low"
}, {
  t: "      else",
  key: "high"
}, {
  t: "         Merge_high(my_keys, recv_keys, temp_keys, n/comm_sz);",
  key: "high"
}, {
  t: "   }"
}, {
  t: "}",
  key: "done"
}];
const STRIP = {
  qsort: "qsort",
  partner: "pair",
  idle: "skip",
  sendrecv: "exch",
  low: "merge",
  high: "merge"
};
const keys = a => a ? a.join(" ") : null;
function say(ran, l, snap) {
  const q = l.locals.partner;
  switch (ran.key) {
    case "qsort":
      return ran.op.last ? `sorts its own keys: \`my_keys = ${keys(l.locals.my_keys)}\`.` : "is still in `qsort`.";
    case "partner":
      return q === null ? `gets \`partner = MPI_PROC_NULL\` for phase ${l.locals.phase}.` : `gets \`partner = ${q}\` for phase ${l.locals.phase}.`;
    case "idle":
      return "has no partner, so it skips the body and goes on to the next phase.";
    case "sendrecv":
      {
        if (ran.waiting) return `is in \`MPI_Sendrecv\` for phase ${ran.op.phase}, but process ${q} has not made the matching call yet, so it waits.`;
        return `exchanges keys with ${q}: sends \`${keys(snap.events.find(e => e.lane === l.id).sent)}\`, receives \`${keys(l.locals.recv_keys)}\`.`;
      }
    case "low":
      return `runs \`Merge_low\` and keeps the four smallest: \`${keys(l.locals.my_keys)}\`.`;
    case "high":
      return `runs \`Merge_high\` and keeps the four largest: \`${keys(l.locals.my_keys)}\`.`;
    default:
      return null;
  }
}
function note(snap, k, trace, mode) {
  if (k !== trace.length - 1) return null;
  const waits = sortLoopWaits(trace);
  const final = snap.lanes.map(l => keys(l.locals.my_keys)).join(" | ");
  if (mode === "even") {
    const who = waits.map((w, id) => w.length ? id : null).filter(x => x !== null);
    return {
      tone: "pos",
      text: `Sorted across the processes: \`${final}\`. Even at equal speed, processes ${who.join(" and ")} waited once: they skipped phase 1, so they reached phase 2's \`MPI_Sendrecv\` while their partners were still merging.`
    };
  }
  const first = waits.map((w, id) => w.length ? {
    id,
    phase: w[0].phase
  } : null).filter(Boolean).sort((a, b) => a.phase - b.phase).map(x => `process ${x.id} in phase ${x.phase}`);
  const late = trace.length - sortLoopMachine(BLOCKS).runAll().length;
  return {
    tone: null,
    text: `Sorted, \`${final}\`, ${late} steps later than at equal speed. The loop has no barrier, yet every other process ended up waiting: ${first.join(", ")}. Each exchange ties two processes together, so a late process holds up its partner, and that partner holds up its own next partner one phase later.`
  };
}
export default function OddEvenSendrecvLanes() {
  return LaneWalk({
    title: "The odd-even loop with MPI_Sendrecv on four processes",
    srTitle: "Four processes step through the odd-even sort loop with MPI_Sendrecv, one listing line per step: partners exchange keys in the same step, idle processes skip, and a slow local sort on process 2 makes the others wait.",
    modeLabel: "local sort",
    modes: [{
      key: "even",
      label: "same speed everywhere"
    }, {
      key: "slow",
      label: "process 2's qsort is slow"
    }],
    trace: mode => sortLoopMachine(BLOCKS, {
      slow: SLOW[mode]
    }).runAll(),
    cells: () => [{
      name: "my_keys",
      get: l => keys(l.locals.my_keys),
      small: true
    }],
    sub: (_m, l) => l.locals.phase === undefined ? "" : `phase ${l.locals.phase}: ${l.locals.partner === null ? "no partner" : `partner ${l.locals.partner}`}`,
    waitingText: () => "blocked in `MPI_Sendrecv`",
    listing: () => LISTING,
    lang: "cpp",
    listingLabel: "the loop every process runs",
    say,
    strip: ran => STRIP[ran.key] || ran.key,
    note,
    intro: mode => mode === "even" ? "Before time 0. Each process holds four unsorted keys; `n = 16`, `comm_sz = 4`. Every line takes one step." : "Before time 0. The same keys, but process 2's `qsort` takes four steps instead of one.",
    footer: () => "A step is one line of the loop, not a measured time, and an `MPI_Sendrecv` returns only once the partner has entered the matching call, since its receive half needs the partner's keys. In the strip, `pair` is `Compute_partner` and `exch` is `MPI_Sendrecv`."
  });
}