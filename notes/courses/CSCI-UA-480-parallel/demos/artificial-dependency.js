/* AUTO-GENERATED from artificial-dependency.jsx by `npm run build:artifacts`. Do not edit. */
import { LaneWalk } from "@course";
import { depTrace, depSerial, DEP_VALUES, DEP_THRESHOLD } from "@course/logic";

/* Note 05's artificial dependency, run by two threads that take alternate iterations
   (0, 2, 4 and 1, 3, 5). With f(i) = 3, 5, 9, 4, 12, 7 and threshold 8, the serial
   loop runs iterations 0..2 and breaks with result = 9.

   Shared `result`: each iteration writes it, reads it back and checks. "in step" and
   "one step behind" are two timings of the same code; they end differently, and
   neither gives 9. A compiled OpenMP version of this loop (two threads, 20,000 runs on
   one laptop) ended at 7 in about 98% of runs, at 9 in about 1.5%, and at 12 a few
   times, with 5 iterations run in almost every run: the "one step behind" story.
   "local results": each iteration keeps its own value, each thread remembers its
   first crossing, and after the join thread 0 picks the smallest; that is the serial
   answer, paid for with iterations the serial loop never runs. Rules: depTrace in
   _logic.mjs, pinned by _logic.note05.test.js. */

const SHARED = [{
  t: "int result;                      // global: one copy for every thread"
}, {
  t: "for (i = my_rank; i < N; i += 2) {"
}, {
  t: "    modify_result(i);",
  key: "call"
}, {
  t: "    if (result > threshold)",
  keys: ["read", "check"]
}, {
  t: "        break;"
}, {
  t: "}"
}, {
  t: "void modify_result(int i) {"
}, {
  t: "    result = f(i);",
  key: "write"
}, {
  t: "}"
}];
const LOCAL = [{
  t: "for (i = my_rank; i < N; i += 2) {"
}, {
  t: "    r = f(i);                      // private to this thread",
  key: "call"
}, {
  t: "    if (r > threshold && found < 0) found = i;",
  key: "keep"
}, {
  t: "}"
}, {
  t: "/* join: wait for the other thread */",
  key: "join"
}, {
  t: "if (my_rank == 0) {"
}, {
  t: "    first = smallest found;",
  key: "pick"
}, {
  t: "    result = f(first);",
  key: "publish"
}, {
  t: "}"
}];
const STRIP = {
  call: "f(i)",
  write: "write",
  read: "read",
  check: "check",
  keep: "keep",
  join: "join",
  pick: "pick",
  publish: "write"
};
const serial = depSerial();
function say(ran, l, snap) {
  const i = l.locals.i,
    r = l.regs.r,
    mine = l.locals.mine;
  switch (ran.key) {
    case "call":
      return `starts iteration \`i = ${i}\`: \`f(${i}) = ${r}\`.`;
    case "write":
      return `writes \`result = ${r}\`.`;
    case "read":
      return `reads \`result\` back into \`r\`: ${r}` + (r !== mine ? `, the other thread's value, not its own ${mine}.` : ", its own value.");
    case "check":
      return l.locals.broke ? `checks ${r} > ${DEP_THRESHOLD} and breaks.` : `checks ${r} > ${DEP_THRESHOLD}: false, so it goes on.`;
    case "keep":
      return l.locals.found === i ? `keeps \`found = ${i}\`, its first value above ${DEP_THRESHOLD}.` : `\`${r}\` is not above ${DEP_THRESHOLD}; nothing to keep.`;
    case "join":
      return ran.waiting ? "waits at the join for the other thread." : "passes the join.";
    case "pick":
      return `picks the smallest \`found\`: \`first = ${l.regs.first}\`.`;
    case "publish":
      return `writes \`result = ${snap.mem.result}\`.`;
    default:
      return null;
  }
}
function note(snap, k, trace, mode) {
  if (k !== trace.length - 1) {
    if (mode !== "local") {
      const ahead = snap.lanes.find(l => l.ran && l.ran.key === "call" && l.locals.i > serial.ran.at(-1));
      if (ahead) return {
        tone: "neg",
        text: `Iteration ${ahead.locals.i} runs although the serial loop stops at ${serial.ran.at(-1)}: no thread can know that before the check.`
      };
    }
    return null;
  }
  const ran = snap.lanes.flatMap(l => l.locals.ran).sort((a, b) => a - b);
  const g = snap.mem.result;
  if (mode === "local") return {
    tone: "pos",
    text: `\`result = ${g}\`, the serial answer. Iterations ${ran.filter(i => i > serial.ran.at(-1)).join(", ")} ran and were thrown away.`
  };
  const broke = snap.lanes.filter(l => l.locals.broke).map(l => l.id);
  return {
    tone: "neg",
    text: `\`result = ${g}\`, not ${serial.result}. ` + (broke.length ? `Thread ${broke[0]} broke, but thread ${1 - broke[0]} kept going and its later write replaced the value that crossed the threshold.` : "Each check read the other thread's latest write, and no write it read was above 8, so neither thread ever broke.") + ` Iterations run: ${ran.join(", ")} (serial: ${serial.ran.join(", ")}).`
  };
}
export default function ArtificialDependency() {
  return LaneWalk({
    title: "One global result, two threads",
    srTitle: "Two threads run alternate iterations of a loop that writes one global result and breaks when it crosses a threshold; two timings end with the wrong result, and per-iteration results with a pick after the join give the serial answer.",
    modeLabel: "result",
    modes: [{
      key: "inStep",
      label: "shared, in step"
    }, {
      key: "behind",
      label: "shared, thread 1 a step behind"
    }, {
      key: "local",
      label: "local"
    }],
    trace: depTrace,
    shared: () => [{
      addr: "result",
      note: `serial loop: iterations ${serial.ran.join(", ")}, then \`result = ${serial.result}\``
    }],
    // the register first, so it sits next to the shared cell on both sides
    cells: mode => [{
      name: "r",
      get: l => l.regs.r
    }, {
      name: "i",
      get: l => l.locals.i
    }, ...(mode === "local" ? [{
      name: "found",
      get: l => l.locals.found
    }] : [])],
    sub: (_m, l) => `ran: ${l.locals.ran.length ? l.locals.ran.join(", ") : "none"}`,
    waitingText: () => "waiting at the join",
    listing: mode => mode === "local" ? LOCAL : SHARED,
    listingLabel: "the code both threads run",
    lang: "cpp",
    say,
    strip: ran => STRIP[ran.key] || ran.key,
    arrowLabel: e => e.kind === "store" ? `result = ${e.value}` : `read ${e.value}`,
    note,
    intro: () => `Before time 0: \`f(i)\` is ${DEP_VALUES.join(", ")} for i = 0..5 and the threshold is ${DEP_THRESHOLD}. Thread 0 takes even \`i\`, thread 1 odd.`,
    footer: () => "Compiled with OpenMP and run 20,000 times on one laptop, the shared-result loop ended at 7 in about 98% of runs and at 9 or 12 in the rest."
  });
}