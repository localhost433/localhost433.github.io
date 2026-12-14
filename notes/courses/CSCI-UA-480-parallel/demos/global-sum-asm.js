/* AUTO-GENERATED from global-sum-asm.jsx by `npm run build:artifacts`. Do not edit. */
import { LaneWalk } from "@course";
import { globalSumMachine, GSUM_SCHEDULES } from "@course/logic";

/* Note 11's timing table for *global_result_p += my_result, as a LaneWalk.

   The assembly is clang's AArch64 output for Trap (clang --target=aarch64-linux-gnu
   -O0), trimmed to "..." around the update, with two arrangements: the two
   independent loads are in the textbook's order (clang loads my_result first), and
   the load of global_result_p into x8 is an elided line rather than a timed step.
   The programs and schedules are globalSumMachine / GSUM_SCHEDULES in _logic.mjs,
   which the tests pin (2 unprotected, 3 with critical). */

const LISTING = crit => [{
  t: "Trap:",
  label: true
}, {
  t: "prologue",
  elided: true
}, {
  t: "trapezoid loop",
  elided: true,
  key: "compute"
}, ...(crit ? [{
  t: "bl   GOMP_critical_start",
  key: "enter"
}] : []), {
  t: "x8 = global_result_p",
  elided: true
}, {
  t: "ldr  d0, [x8]",
  key: "loadG"
}, {
  t: "ldr  d1, [sp, #8]",
  key: "loadMine"
}, {
  t: "fadd d0, d0, d1",
  key: "add"
}, {
  t: "str  d0, [x8]",
  key: "store"
}, ...(crit ? [{
  t: "bl   GOMP_critical_end",
  key: "exit"
}] : []), {
  t: "epilogue",
  elided: true,
  key: "done"
}];
const STRIP = {
  compute: "loop",
  enter: "enter",
  loadG: "ldr d0",
  loadMine: "ldr d1",
  add: "fadd",
  store: "str",
  exit: "exit"
};
function say(ran, l, snap) {
  const other = 1 - l.id;
  switch (ran.key) {
    case "compute":
      return "finishes its trapezoid loop, so `my_result = 2`.";
    case "enter":
      return ran.waiting ? `is in \`GOMP_critical_start\`, but thread ${other} is inside, so the call does not return.` : "calls `GOMP_critical_start` and gets in.";
    case "loadG":
      return `loads \`global_result = ${l.regs.d0}\` into \`d0\`.`;
    case "loadMine":
      return `loads its own \`my_result = ${l.regs.d1}\` into \`d1\`.`;
    case "add":
      return `adds in its register: \`d0 = ${l.regs.d0}\`. Memory is untouched.`;
    case "store":
      return `stores \`d0\`, so \`global_result = ${snap.mem.global_result}\`.`;
    case "exit":
      return snap.lanes[other].waiting ? `calls \`GOMP_critical_end\`, which lets thread ${other} in.` : "calls `GOMP_critical_end`.";
    default:
      return null;
  }
}
function note(snap, k, trace) {
  const lost = snap.lostAt.global_result;
  if (lost === snap.t && trace[k - 1].lostAt.global_result == null) return {
    tone: "neg",
    text: "Both `d0` are now built on 0. Each will store a sum that leaves out the other thread's value, so whichever stores last wins: one update is already lost."
  };
  if (k === trace.length - 1) {
    const g = snap.mem.global_result;
    return g === 3 ? {
      tone: "pos",
      text: "`global_result = 3`. Thread 1 could not load until thread 0 had stored its 1 and left, so its sum was built on 1."
    } : {
      tone: "neg",
      text: `\`global_result = ${g}\`, not 0 + 1 + 2 = 3. Thread 1's store overwrote thread 0's 1.`
    };
  }
  return null;
}
export default function GlobalSumAsm() {
  return LaneWalk({
    title: "global_result += my_result, instruction by instruction",
    srTitle: "Two threads run the AArch64 instructions for *global_result_p += my_result on a clock, unprotected and inside omp critical; each thread's registers sit beside the shared global_result, with an arrow for every load and store.",
    modeLabel: "the update",
    modes: [{
      key: "race",
      label: "unprotected"
    }, {
      key: "critical",
      label: "inside omp critical"
    }],
    trace: mode => globalSumMachine(mode).run(GSUM_SCHEDULES[mode]),
    shared: () => [{
      addr: "global_result",
      note: "shared, in `main`'s frame; both threads' `x8` point here"
    }],
    cells: () => [{
      name: "d0",
      get: l => l.regs.d0,
      holds: "global_result"
    }, {
      name: "d1",
      get: l => l.regs.d1
    }],
    sub: (_m, l) => `my_result = ${l.locals.my_result ?? "…"}`,
    waitingText: () => "blocked in `GOMP_critical_start`",
    sourceLabel: "the C, for both threads",
    source: (mode, narrow) => (mode === "critical" ? narrow ? "#pragma omp critical\n" : "#pragma omp critical  " : "") + "*global_result_p += my_result;",
    status: (snap, mode, C) => mode === "critical" ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", {
      "aria-hidden": "true",
      style: {
        width: 9,
        height: 9,
        borderRadius: 2,
        background: snap.locks.critical == null ? C.pos : C.T[snap.locks.critical]
      }
    }), snap.locks.critical == null ? "critical section free" : `thread ${snap.locks.critical} inside`) : null,
    listing: mode => LISTING(mode === "critical"),
    startAt: (_m, tid) => tid === 1 ? "compute" : null,
    lang: "a64",
    listingLabel: "the instructions both threads run",
    say,
    strip: ran => STRIP[ran.key] || ran.key,
    mark: x => x.lostAt.global_result === x.t,
    note,
    intro: () => "Before time 0: `global_result = 0`. Thread 0 has `my_result = 1`; thread 1 is still in its loop.",
    footer: () => "AArch64 as clang emits it at `-O0`, trimmed to the update. `x8` holds the address of `global_result`; `d0` and `d1` are each thread's own registers, so the add happens where the other thread cannot see it."
  });
}