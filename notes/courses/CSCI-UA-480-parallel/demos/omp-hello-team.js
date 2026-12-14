/* AUTO-GENERATED from omp-hello-team.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { LaneWalk } from "@course";
import { ompHelloRun, OMP_HELLO_ORDERS } from "@course/logic";

/* omp_hello.c run with ./omp_hello 4, one line per step. Thread 0 runs main alone,
   forks the team at the directive, every member runs Hello with its own my_rank and
   thread_count, and the implicit barrier at the end of the region holds each thread
   until all four have printed. The listing is the note's program with the comments
   cut and the implicit barrier written in as an elided line (the compiler emits it;
   nobody writes it). The three print orders are orders real runs printed; the
   machine and schedules are ompHelloMachine / ompHelloSchedule in _logic.mjs.
   stdout is one output stream for the whole process, so its lines appear in the order
   the printf calls happen. */

const LISTING = [{
  t: "int main(int argc, char* argv[]) {"
}, {
  t: "   int thread_count = strtol(argv[1], NULL, 10);",
  key: "strtol"
}, {
  t: "#  pragma omp parallel num_threads(thread_count)",
  key: "fork"
}, {
  t: "   Hello();"
}, {
  t: "implicit barrier: the end of the parallel region",
  elided: true,
  key: "barrier"
}, {
  t: "   return 0;",
  key: "ret"
}, {
  t: "}"
}, {
  t: "void Hello(void) {"
}, {
  t: "   int my_rank = omp_get_thread_num();",
  key: "rank"
}, {
  t: "   int thread_count = omp_get_num_threads();",
  key: "count"
}, {
  t: '   printf("Hello from thread %d of %d\\n", my_rank, thread_count);',
  key: "printf"
}, {
  t: "}"
}];
const MODES = OMP_HELLO_ORDERS.map(o => ({
  key: o.join(""),
  label: o.join(", ")
}));
const ORDER = Object.fromEntries(OMP_HELLO_ORDERS.map(o => [o.join(""), o]));
function say(ran, l, snap) {
  const left = snap.lanes.filter(x => !x.done && !(snap.mem.stdout || []).some(p => p.lane === x.id)).map(x => x.id);
  switch (ran.key) {
    case "strtol":
      return "is the only thread. It runs `main` and reads `thread_count = 4` from the command line.";
    case "fork":
      return "reaches the directive and forks: threads 1, 2 and 3 now exist, and thread 0 is a member of the team too.";
    case "rank":
      return `gets \`my_rank = ${l.locals.my_rank}\`.`;
    case "count":
      return "gets `thread_count = 4`.";
    case "printf":
      return `prints \`Hello from thread ${l.locals.my_rank} of 4\`.`;
    case "barrier":
      return ran.waiting ? `waits at the barrier: ${left.length === 1 ? "thread " + left[0] + " has" : "threads " + left.join(", ") + " have"} not printed.` : l.id === 0 ? "leaves the barrier and continues in `main`." : "leaves the barrier and ends.";
    case "ret":
      return "runs `return 0` alone, after all four lines are out.";
    default:
      return null;
  }
}

// The card has room for one cell; thread_count, the same in every thread, goes under the name.
const sub = (_m, l) => l.locals.thread_count == null ? "" : `thread_count = ${l.locals.thread_count}`;
export default function OmpHelloTeam() {
  return LaneWalk({
    title: "omp_hello with four threads",
    srTitle: "omp_hello run with four threads, one line at a time: thread 0 runs main alone and forks a team of four at the directive; each thread gets its own my_rank and the team size, prints one line into the shared stdout, and waits at the implicit barrier until all have printed; then the children end and thread 0 returns. Three print orders, each one a real run printed.",
    modeLabel: "the order of this run",
    modes: MODES,
    trace: mode => ompHelloRun(ORDER[mode]),
    output: snap => (snap.mem.stdout || []).map(p => ({
      lane: p.lane,
      text: p.text
    })),
    cells: () => [{
      name: "my_rank",
      get: l => l.locals.my_rank
    }],
    sub,
    waitingText: () => "waiting at the barrier",
    listing: () => LISTING,
    startAt: (_m, tid) => tid === 0 ? "strtol" : null,
    lang: "cpp",
    listingLabel: "the program, as every thread runs it",
    say,
    strip: ran => ({
      strtol: "strtol",
      fork: "fork",
      rank: "rank",
      count: "count",
      printf: "printf",
      barrier: "barrier",
      ret: "return"
    })[ran.key],
    note: (snap, k, trace) => k === trace.length - 1 ? {
      tone: "pos",
      text: "`return 0` ran only after the last line was printed: the barrier at the end of the region held every thread until the whole team was done."
    } : null,
    intro: mode => `Before time 0: \`./omp_hello 4\` has started one process with one thread, thread 0; threads 1, 2 and 3 do not exist yet. Each order above is one a real run printed${mode === "0123" ? "" : ", and this one is not rank order"}.`,
    footer: () => "`my_rank` and `thread_count` are locals of `Hello`, so each thread has its own copy, while `stdout` is one stream all four write to. The barrier line is not in the source: the compiler puts it at the end of every `parallel` region."
  });
}