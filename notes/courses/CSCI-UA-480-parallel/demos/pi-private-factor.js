/* AUTO-GENERATED from pi-private-factor.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { LaneWalk, MONO, FS, useWidth } from "@course";
import { n12PiTrace } from "@course/logic";

/* Note 12, solutions 2 and 3 of the pi loop: factor set from k % 2, shared (solution 2)
   or private(factor) (solution 3). Two threads and n = 2, so thread 0 runs k = 0 and
   thread 1 runs k = 1 (libomp's block split), and the two iterations need opposite signs.

   The listings are clang's AArch64 output for the two outlined loop bodies (clang
   --target=aarch64-linux-gnu -O0 -fopenmp), trimmed: the k % 2 test, the branch out of
   the even case, the 2*k+1 conversion, k++ and the reduction call become "..." lines.
   Each listed instruction is one step. In solution 2 factor lives in the caller's frame
   and every access goes through x8 = &factor, reloaded from [sp, #40]; in solution 3 it
   is the slot [sp, #80] in the thread's own frame. Thread 1 starting one instruction
   behind is arranged. Built and run with two threads at -O0 and n = 10^7, solution 2
   printed a different wrong value on most runs and solution 3 the same right one every
   time (n12PiTrace, tested in _logic.note12.test.js). clang prints the immediates as
   #1.00000000 and #-1.00000000; the listing writes #1 and #-1, which assemble to the
   same encoding (1e6e1000 / 1e7e1000) and which the a64 highlighter can tokenize. */

// Values as fractions (1/3, 4/3): the registers hold the nearest doubles.
const fmt = v => {
  if (v == null) return "–";
  for (let d = 1; d <= 105; d++) {
    const num = Math.round(v * d);
    if (Math.abs(v * d - num) < 1e-9) return d === 1 ? String(num) : `${num}/${d}`;
  }
  return v.toFixed(4);
};
const TAIL = [{
  t: "d1 = (double)(2*k+1)",
  elided: true
}, {
  t: "fdiv  d1, d0, d1",
  key: "div"
}, {
  t: "ldr   d0, [sp, #72]",
  key: "loadS"
}, {
  t: "fadd  d0, d0, d1",
  key: "add"
}, {
  t: "str   d0, [sp, #72]",
  key: "storeS"
}, {
  t: "k++, loop test",
  elided: true
}, {
  t: "__kmpc_reduce_nowait: shared sum += [sp, #72]",
  elided: true,
  key: "combine"
}];
const LISTINGS = {
  shared: [{
    t: "sol2.omp_outlined:",
    label: true
  }, {
    t: "prologue; __kmpc_for_static_init_4 gives this thread its k",
    elided: true
  }, {
    t: "k % 2 test: odd k branches to .LBB4_8",
    elided: true
  }, {
    t: ".LBB4_7:",
    label: true
  }, {
    t: "ldr   x8, [sp, #40]",
    key: "x8a"
  }, {
    t: "fmov  d0, #1",
    key: "one"
  }, {
    t: "str   d0, [x8]",
    key: "storeOne"
  }, {
    t: "branch to .LBB4_9",
    elided: true
  }, {
    t: ".LBB4_8:",
    label: true
  }, {
    t: "ldr   x8, [sp, #40]",
    key: "x8b"
  }, {
    t: "fmov  d0, #-1",
    key: "minus"
  }, {
    t: "str   d0, [x8]",
    key: "storeMinus"
  }, {
    t: ".LBB4_9:",
    label: true
  }, {
    t: "ldr   x8, [sp, #40]",
    key: "x8c"
  }, {
    t: "ldr   d0, [x8]",
    key: "loadF"
  }, ...TAIL],
  private: [{
    t: "sol3.omp_outlined:",
    label: true
  }, {
    t: "prologue; __kmpc_for_static_init_4 gives this thread its k",
    elided: true
  }, {
    t: "k % 2 test: odd k branches to .LBB7_8",
    elided: true
  }, {
    t: ".LBB7_7:",
    label: true
  }, {
    t: "fmov  d0, #1",
    key: "one"
  }, {
    t: "str   d0, [sp, #80]",
    key: "storeOne"
  }, {
    t: "branch to .LBB7_9",
    elided: true
  }, {
    t: ".LBB7_8:",
    label: true
  }, {
    t: "fmov  d0, #-1",
    key: "minus"
  }, {
    t: "str   d0, [sp, #80]",
    key: "storeMinus"
  }, {
    t: ".LBB7_9:",
    label: true
  }, {
    t: "ldr   d0, [sp, #80]",
    key: "loadF"
  }, ...TAIL]
};
const STRIP = {
  x8a: "ldr x8",
  x8b: "ldr x8",
  x8c: "ldr x8",
  one: "fmov",
  minus: "fmov",
  storeOne: "str d0",
  storeMinus: "str d0",
  loadF: "ldr d0",
  div: "fdiv",
  loadS: "ldr d0",
  add: "fadd",
  storeS: "str d0",
  combine: "reduce"
};
const wrongSign = l => l.ran && !l.ran.waiting && l.ran.key === "loadF" && l.regs.d0 !== (l.locals.k % 2 === 0 ? 1 : -1);
const parity = k => k % 2 === 0 ? "even" : "odd";
function say(ran, l, snap, mode) {
  const k = l.locals.k,
    mine = mode === "private";
  switch (ran.key) {
    case "x8a":
    case "x8b":
      return `takes the ${parity(k)} branch (\`k = ${k}\`) and puts the address of the shared \`factor\` in \`x8\`.`;
    case "x8c":
      return "loads the address of `factor` into `x8` again.";
    case "one":
    case "minus":
      return mine ? `takes the ${parity(k)} branch (\`k = ${k}\`) and puts \`${fmt(l.regs.d0)}\` in \`d0\`.` : `puts \`${fmt(l.regs.d0)}\` in \`d0\`.`;
    case "storeOne":
    case "storeMinus":
      return mine ? `stores \`${fmt(l.locals.factor)}\` into its own \`factor\`, at \`[sp, #80]\` in its stack frame.` : `stores \`factor = ${fmt(l.regs.d0)}\` into the shared variable.`;
    case "loadF":
      return mine ? `loads its own \`factor\`: \`${fmt(l.regs.d0)}\`.` : `loads \`factor\` for its term and gets \`${fmt(l.regs.d0)}\`.`;
    case "div":
      return `divides: \`d1 = ${fmt(l.regs.d0)} / ${2 * k + 1} = ${fmt(l.regs.d1)}\`.`;
    case "loadS":
      return `loads its own copy of \`sum\`, which is \`${fmt(l.regs.d0)}\`.`;
    case "add":
      return `adds the term in its register: \`d0 = ${fmt(l.regs.d0)}\`.`;
    case "storeS":
      return `stores it back to its copy: \`sum = ${fmt(l.locals.sum)}\`.`;
    case "combine":
      return ran.waiting ? "is ready to combine, but the other thread is adding its copy, so it waits." : `adds its copy into the shared \`sum\`: \`sum = ${fmt(snap.mem.sum)}\`.`;
    default:
      return null;
  }
}
function note(snap, k, trace, mode) {
  const [t0, t1] = snap.lanes;
  const ranNow = (l, key) => l.ran && !l.ran.waiting && l.ran.key === key;
  if (mode === "shared") {
    if (ranNow(t1, "storeMinus")) return {
      tone: "neg",
      text: "Thread 1 stores `-1` into the same `factor` that thread 0 set to `1` one step earlier. Thread 0 has not loaded it yet."
    };
    if (wrongSign(t0)) return {
      tone: "neg",
      text: "Iteration `k = 0` should use `1`, but thread 0 loads the `-1` that thread 1 stored."
    };
  } else if (ranNow(t1, "storeMinus")) {
    return {
      tone: null,
      text: "Thread 1's `-1` goes into its own `factor`; thread 0's still holds `1`."
    };
  }
  if (k === trace.length - 1) {
    const s = fmt(snap.mem.sum);
    return mode === "shared" ? {
      tone: "neg",
      text: `\`sum = ${s}\`, so \`pi_approx = ${(4 * snap.mem.sum).toFixed(4)}\`; the serial loop gives \`sum = 1 - 1/3 = 2/3\`. Each iteration chose the right sign, but both kept it in one shared place.`
    } : {
      tone: "pos",
      text: `\`sum = ${s}\`, the serial answer \`1 - 1/3\`. Each thread's \`factor\` is a slot in its own stack frame, so thread 1's store could not reach thread 0's.`
    };
  }
  return null;
}
export default function PiPrivateFactor() {
  const box = React.useRef(null);
  const narrow = useWidth(box) < 600;
  return /*#__PURE__*/React.createElement("div", {
    ref: box
  }, LaneWalk({
    title: "Solutions 2 and 3: shared or private factor",
    srTitle: "Two threads run the AArch64 instructions of the pi loop that sets factor from k % 2, for n = 2: thread 0 runs k = 0 and thread 1 runs k = 1, one instruction behind. With factor shared, thread 1's store of -1 lands between thread 0's store of 1 and its load; with private(factor), each thread stores into and loads from its own stack slot.",
    modeLabel: "version",
    modes: [{
      key: "shared",
      label: "solution 2: shared factor"
    }, {
      key: "private",
      label: "solution 3: private(factor)"
    }],
    trace: mode => n12PiTrace(mode, "behind"),
    shared: mode => mode === "shared" ? [{
      addr: "factor",
      get: s => fmt(s.mem.factor),
      note: "shared: declared before the loop; `x8` points here"
    }] : [],
    // small values: "-1/3" does not fit a lane card's cell at the display size; on a
    // narrow screen each card keeps two cells, the one the step is about and sum
    cells: mode => [...(narrow && mode === "private" ? [] : [{
      name: "d0",
      get: l => fmt(l.regs.d0),
      small: true
    }]), ...(narrow ? [] : [{
      name: "d1",
      get: l => fmt(l.regs.d1),
      small: true
    }]), ...(mode === "private" ? [{
      name: "factor",
      get: l => fmt(l.locals.factor),
      small: true
    }] : []), {
      name: "sum",
      get: l => fmt(l.locals.sum),
      small: true
    }],
    sub: (_m, l) => `k = ${l.locals.k ?? l.id}`,
    waitingText: () => "waiting to combine",
    sourceLabel: "the loop body, for both threads",
    // the same if/else on one line where it fits, so the listing starts higher
    source: (_m, narrow) => (narrow ? "if (k % 2 == 0)\n   factor = 1.0;\nelse\n   factor = -1.0;\n" : "if (k % 2 == 0) factor = 1.0; else factor = -1.0;\n") + "sum += factor/(2*k+1);",
    status: snap => /*#__PURE__*/React.createElement("span", null, "the shared ", /*#__PURE__*/React.createElement("span", {
      style: {
        fontFamily: MONO
      }
    }, "sum"), " = ", /*#__PURE__*/React.createElement("span", {
      style: {
        fontFamily: MONO,
        fontSize: FS.code,
        fontWeight: 700
      }
    }, fmt(snap.mem.sum))),
    listing: mode => LISTINGS[mode],
    lang: "a64",
    listingLabel: "the instructions both threads run",
    say,
    strip: ran => STRIP[ran.key] || ran.key,
    mark: x => x.lanes.some(wrongSign),
    note,
    intro: mode => mode === "shared" ? "Before time 0: `sum = 0`, and the shared `factor` has not been set. With `n = 2`, thread 0 runs `k = 0` and thread 1 runs `k = 1`, one instruction behind. Each thread's copy of `sum` starts at `0`." : "Before time 0: `sum = 0`. Same threads and timing, but `private(factor)` gives each thread its own `factor`, so there is no shared one. Each thread's copy of `sum` starts at `0`.",
    footer: mode => mode === "shared" ? "AArch64 as clang emits it at `-O0`, trimmed; values are fractions, of which the registers hold the nearest `double`. Every access through `x8` goes to the one shared `factor`; the marker shows which branch each thread took." : "AArch64 as clang emits it at `-O0`, trimmed; values are fractions, of which the registers hold the nearest `double`. The only change from solution 2 is where `factor` lives: `[sp, #80]`, in each thread's own frame, like its copy of `sum` at `[sp, #72]`."
  }));
}