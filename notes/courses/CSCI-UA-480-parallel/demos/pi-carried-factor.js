/* AUTO-GENERATED from pi-carried-factor.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { LaneWalk, MONO, FS, useWidth } from "@course";
import { n12PiTrace } from "@course/logic";

/* Note 12, solution 1 of the pi loop: reduction(+: sum) with factor = -factor carried
   from one iteration to the next. Two threads and n = 2, so thread 0 runs k = 0 and
   thread 1 runs k = 1 (libomp's block split), which is the smallest loop where the
   carried value crosses between threads.

   The listing is clang's AArch64 output for the outlined loop body (clang
   --target=aarch64-linux-gnu -O0 -fopenmp), trimmed: the k bookkeeping, the 2*k+1
   conversion, k++ and the reduction call become "..." lines, and the comments are added.
   Each listed instruction is one step. The combine is shown as one step per thread; in
   the real code it is __kmpc_reduce_nowait followed by a load, add and store of the
   shared sum (or the same add as an atomic). The two start times are arranged; built and
   run with two threads at -O0, this version printed a wrong value on some runs and the
   right one on others (n12PiTrace, tested in _logic.note12.test.js). Values are shown
   as fractions, of which the registers hold the nearest double. At the end the run-time
   library adds the copies into the shared sum, one thread at a time. */

// Values as fractions (1/3, 4/3): the registers hold the nearest doubles.
const fmt = v => {
  if (v == null) return "–";
  for (let d = 1; d <= 105; d++) {
    const num = Math.round(v * d);
    if (Math.abs(v * d - num) < 1e-9) return d === 1 ? String(num) : `${num}/${d}`;
  }
  return v.toFixed(4);
};
const LISTING = [{
  t: "sol1.omp_outlined:",
  label: true
}, {
  t: "prologue; __kmpc_for_static_init_4 gives this thread its k",
  elided: true
}, {
  t: "ldr   x8, [sp, #48]",
  key: "x8"
}, {
  t: "ldr   d0, [x8]",
  key: "loadF"
}, {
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
  t: "ldr   d0, [x8]",
  key: "loadF2"
}, {
  t: "fneg  d0, d0",
  key: "neg"
}, {
  t: "str   d0, [x8]",
  key: "storeF"
}, {
  t: "k++, loop test",
  elided: true
}, {
  t: "__kmpc_reduce_nowait: shared sum += [sp, #72]",
  elided: true,
  key: "combine"
}];
const STRIP = {
  x8: "ldr x8",
  loadF: "ldr d0",
  div: "fdiv",
  loadS: "ldr d0",
  add: "fadd",
  storeS: "str d0",
  loadF2: "ldr d0",
  neg: "fneg",
  storeF: "str d0",
  combine: "reduce"
};
const wrongSign = l => l.ran && !l.ran.waiting && l.ran.key === "loadF" && l.regs.d0 !== (l.locals.k % 2 === 0 ? 1 : -1);
function say(ran, l, snap) {
  const k = l.locals.k;
  switch (ran.key) {
    case "x8":
      return `starts iteration \`k = ${k}\`: \`x8\` gets the address of the shared \`factor\`.`;
    case "loadF":
      return `loads \`factor = ${fmt(l.regs.d0)}\` for its term.`;
    case "div":
      return `divides: \`d1 = ${fmt(l.regs.d0)} / ${2 * k + 1} = ${fmt(l.regs.d1)}\`.`;
    case "loadS":
      return `loads its own copy of \`sum\`, which is \`${fmt(l.regs.d0)}\`.`;
    case "add":
      return `adds the term in its register: \`d0 = ${fmt(l.regs.d0)}\`.`;
    case "storeS":
      return `stores it back to its copy: \`sum = ${fmt(l.locals.sum)}\`. The shared \`sum\` is untouched.`;
    case "loadF2":
      return `loads \`factor\` again, to negate it: \`d0 = ${fmt(l.regs.d0)}\`.`;
    case "neg":
      return `negates it in its register: \`d0 = ${fmt(l.regs.d0)}\`.`;
    case "storeF":
      return `stores \`factor = ${fmt(snap.mem.factor)}\`, the sign the next iteration should use.`;
    case "combine":
      return ran.waiting ? "is ready to combine, but the other thread is adding its copy, so it waits." : `adds its copy into the shared \`sum\`: \`sum = ${fmt(snap.mem.sum)}\`.`;
    default:
      return null;
  }
}
function note(snap, k, trace, mode) {
  const t1 = snap.lanes[1];
  if (wrongSign(t1)) {
    return {
      tone: "neg",
      text: "Iteration `k = 1` needs `factor = -1`, the value iteration 0 stores. Thread 0 has not stored it yet, so thread 1 reads the `1` that was there before the loop."
    };
  }
  if (t1.ran && !t1.ran.waiting && t1.ran.key === "loadF") {
    return {
      tone: "pos",
      text: "Thread 0 stored `factor = -1` before this load, so iteration `k = 1` gets the sign it needs."
    };
  }
  if (k === trace.length - 1) {
    const s = fmt(snap.mem.sum);
    return mode === "together" ? {
      tone: "neg",
      text: `\`sum = ${s}\`, so \`pi_approx = ${(4 * snap.mem.sum).toFixed(4)}\`; the serial loop gives \`sum = 1 - 1/3 = 2/3\`. Both threads also negated the same \`1\`, so \`factor\` ends at \`-1\`; the serial loop ends at \`1\`.`
    } : {
      tone: "pos",
      text: `\`sum = ${s}\`, the serial answer \`1 - 1/3\`. It is right only because thread 1 did not load \`factor\` until iteration 0 had stored it: the two iterations ran in serial order.`
    };
  }
  return null;
}
export default function PiCarriedFactor() {
  const box = React.useRef(null);
  const narrow = useWidth(box) < 600;
  return /*#__PURE__*/React.createElement("div", {
    ref: box
  }, LaneWalk({
    title: "Solution 1: factor carried between threads",
    srTitle: "Two threads run the AArch64 instructions of the pi loop with reduction(+: sum) and factor = -factor, for n = 2: thread 0 runs k = 0 and thread 1 runs k = 1. Each thread keeps its own copy of sum; factor is one shared variable, and whether k = 1 sees the right sign depends on when thread 1 loads it.",
    modeLabel: "when thread 1 starts",
    modes: [{
      key: "together",
      label: "with thread 0"
    }, {
      key: "after",
      label: "after thread 0 stores factor"
    }],
    trace: mode => n12PiTrace("carried", mode),
    shared: () => [{
      addr: "factor",
      get: s => fmt(s.mem.factor),
      note: "shared: declared before the loop; `x8` points here"
    }],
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
    cells: () => [{
      name: "d0",
      get: l => fmt(l.regs.d0),
      small: true
    }, ...(narrow ? [] : [{
      name: "d1",
      get: l => fmt(l.regs.d1),
      small: true
    }]), {
      name: "sum",
      get: l => fmt(l.locals.sum),
      small: true
    }],
    sub: (_m, l) => `k = ${l.locals.k ?? (l.id === 0 ? "0" : "1")}`,
    waitingText: () => "waiting to combine",
    sourceLabel: "the C, for both threads",
    source: () => "sum += factor/(2*k+1);\nfactor = -factor;",
    listing: () => LISTING,
    startAt: () => "x8",
    lang: "a64",
    listingLabel: "the instructions both threads run",
    say,
    strip: ran => STRIP[ran.key] || ran.key,
    mark: x => x.lanes.some(wrongSign),
    note,
    intro: mode => mode === "together" ? "Before time 0: `factor = 1`, `sum = 0`. With `n = 2`, thread 0 runs `k = 0` and thread 1 runs `k = 1`, and both start now. Each thread's copy of `sum` starts at `0`." : "Before time 0: `factor = 1`, `sum = 0`. Thread 0 runs `k = 0`; thread 1, with `k = 1`, starts only once thread 0 has stored `factor`.",
    footer: () => "AArch64 as clang emits it at `-O0`, trimmed; values are fractions, of which the registers hold the nearest `double`. Every access through `x8` goes to the one shared `factor`, while `[sp, #72]` is each thread's own copy of `sum`."
  }));
}