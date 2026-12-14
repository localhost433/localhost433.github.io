/* AUTO-GENERATED from matvec-tmp-line.jsx by `npm run build:artifacts`. Do not edit. */
import { LaneWalk } from "@course";
import { matvecTmpTrace } from "@course/logic";

/* The private-tmp fix for false sharing on y (note 15), as a LaneWalk. Two threads on
   two processors run the 8 x 8,000,000 matrix; all eight entries of y share one
   64-byte line. The listings are clang's AArch64 at -O0 for the note's two loops
   (clang --target=aarch64-linux-gnu -O0, with OpenMP), trimmed to the inner loop: the
   address arithmetic is cut to "..." lines, and the two loads of A[i][j] and x[j] are
   one elided step. Rows 0 and 4, three iterations of j each, thread 1 two steps behind
   thread 0, and the products A[i][j]*x[j] are arranged; matvecTmpTrace in _logic.mjs
   runs the MESI rule of note 3 on the line (tests pin 4 misses per thread vs 1). */

const LISTING = {
  y: [{
    t: "row i of this thread",
    label: true
  }, {
    t: "d0 = 0.0, x8 = y, x9 = i",
    elided: true
  }, {
    t: "str  d0, [x8, x9, lsl #3]  // y[i] = 0.0",
    key: "init"
  }, {
    t: ".LBB1_8:                // for j",
    label: true
  }, {
    t: "ldr d0 = A[i][j], ldr d1 = x[j], x8 = &y[i]",
    elided: true,
    key: "loadAx"
  }, {
    t: "ldr  d2, [x8]           // y[i]",
    key: "loadY"
  }, {
    t: "fmadd d0, d0, d1, d2",
    key: "fma"
  }, {
    t: "str  d0, [x8]           // y[i]",
    key: "storeY"
  }, {
    t: "j++, b .LBB1_7",
    elided: true
  }],
  tmp: [{
    t: "row i of this thread",
    label: true
  }, {
    t: "d0 = 0.0",
    elided: true
  }, {
    t: "str  d0, [sp, #64]      // tmp = 0.0",
    key: "initT"
  }, {
    t: ".LBB3_8:                // for j",
    label: true
  }, {
    t: "ldr d0 = A[i][j], ldr d1 = x[j]",
    elided: true,
    key: "loadAx"
  }, {
    t: "ldr  d2, [sp, #64]      // tmp",
    key: "loadT"
  }, {
    t: "fmadd d0, d0, d1, d2",
    key: "fma"
  }, {
    t: "str  d0, [sp, #64]      // tmp",
    key: "storeT"
  }, {
    t: "j++, b .LBB3_7",
    elided: true
  }, {
    t: ".LBB3_10:               // after the j loop",
    label: true
  }, {
    t: "ldr  d0, [sp, #64]      // tmp",
    key: "loadT2"
  }, {
    t: "x8 = y, x9 = i",
    elided: true
  }, {
    t: "str  d0, [x8, x9, lsl #3]  // y[i] = tmp",
    key: "final"
  }]
};
const STRIP = {
  init: "str y",
  loadAx: "ldr Ax",
  loadY: "ldr y",
  fma: "fmadd",
  storeY: "str y",
  initT: "str tmp",
  loadT: "ldr tmp",
  storeT: "str tmp",
  loadT2: "ldr tmp",
  final: "str y"
};
const P = id => `processor ${id}`;
function lineEvent(snap, l) {
  return snap.events.find(e => e.lane === l.id && (e.kind === "load" || e.kind === "store"));
}
function storeText(e, l) {
  const other = 1 - l.id;
  if (e.hit) return `a hit: the line is already M in ${P(l.id)}'s cache.`;
  if (e.before === "S") return `the line is S here, so ${P(other)}'s copy is invalidated first; now it is M here.`;
  if (e.invalidated.length) return `a miss: the line is M in ${P(other)}'s cache, so it is copied over and ${P(other)}'s copy is invalidated.`;
  return "a miss: neither cache has the line, so it comes from memory and is M here.";
}
function say(ran, l, snap) {
  const e = lineEvent(snap, l);
  const y = `y[${l.locals.row}]`;
  const j = l.locals.j;
  switch (ran.key) {
    case "init":
      return `stores \`${y} = 0\`: ${storeText(e, l)}`;
    case "loadAx":
      return `loads \`A[${l.locals.row}][${j}]\` and \`x[${j}]\` into \`d0\` and \`d1\`. Neither is ever written, so they cause no coherence traffic.`;
    case "loadY":
      return `loads \`${y} = ${e.value}\` into \`d2\`: ${e.hit ? `a hit, the line is ${e.state} in ${P(l.id)}'s cache.` : `a miss, the line comes from ${e.supplier != null ? P(e.supplier) + "'s cache" : "memory"}.`}`;
    case "fma":
      return `computes \`d0 = d0 * d1 + d2 = ${l.regs.d0}\` in its registers.`;
    case "storeY":
      return `stores \`${y} = ${e.value}\`: ${storeText(e, l)}`;
    case "initT":
      return "sets `tmp = 0` on its own stack, a line no other processor touches.";
    case "loadT":
      return `loads \`tmp = ${l.regs.d2}\` from its own stack into \`d2\`.`;
    case "storeT":
      return `stores \`tmp = ${l.locals.tmp}\` on its own stack.`;
    case "loadT2":
      return `loads the finished sum, \`tmp = ${l.regs.d0}\`.`;
    case "final":
      return `stores \`${y} = ${e.value}\`, its only access to the line of \`y\` in this row: ${storeText(e, l)}`;
    default:
      return null;
  }
}
function note(snap, k, trace, mode) {
  if (k !== trace.length - 1) return null;
  const m = snap.lanes.map(l => l.locals.misses);
  return mode === "y" ? {
    tone: "neg",
    text: `${m[0]} and ${m[1]} misses on the line in three iterations, for entries the other thread never reads. A row of this matrix has 8,000,000 iterations, and every one of them loads and stores \`y[i]\`.`
  } : {
    tone: "pos",
    text: `${m[0]} miss per thread for the whole row: the iterations touch only each thread's own stack, and \`y[i]\` is stored once, at the end.`
  };
}
export default function MatvecTmpLine() {
  return LaneWalk({
    title: "y[i] += versus a private tmp, on one cache line of y",
    srTitle: "Two threads on two processors run the -O0 inner loop of the matrix-vector product for one row each, with y[i] updated in every iteration or summed in a private tmp; y[0] and y[4] share one cache line, and each thread's copy of the line is shown as M, S or I.",
    modeLabel: "the inner loop",
    modes: [{
      key: "y",
      label: "update y[i] in the loop"
    }, {
      key: "tmp",
      label: "sum in a private tmp"
    }],
    trace: mode => matvecTmpTrace(mode),
    shared: () => [{
      addr: "line",
      label: "one 64-byte line of y",
      small: true,
      get: snap => `y[0] = ${snap.mem["y[0]"] ?? "?"}, y[4] = ${snap.mem["y[4]"] ?? "?"}`,
      note: "thread 0 writes `y[0]`, thread 1 `y[4]`; all eight entries share the line"
    }],
    cells: mode => [{
      name: "d0",
      get: l => l.regs.d0,
      small: true
    }, mode === "tmp" ? {
      name: "tmp",
      get: l => l.locals.tmp,
      small: true
    } : {
      name: "d2",
      get: l => l.regs.d2,
      small: true
    }, {
      name: "line",
      get: l => l.locals.line,
      small: true
    }],
    sub: (_m, l) => `row ${l.locals.row}${l.locals.j != null ? `, j = ${l.locals.j}` : ""}`,
    sourceLabel: "the C, inner loop",
    source: (mode, narrow) => mode === "y" ? "y[i] += A[i][j]*x[j];" : narrow ? "tmp += A[i][j]*x[j];\n...\ny[i] = tmp;" : "tmp += A[i][j]*x[j];  ...  y[i] = tmp;",
    status: snap => `misses on the line: ${snap.lanes[0].locals.misses} + ${snap.lanes[1].locals.misses}`,
    listing: mode => LISTING[mode],
    startAt: (mode, tid) => tid === 0 ? null : mode === "y" ? "init" : "initT",
    lang: "a64",
    listingLabel: "the instructions both threads run, each for its own row",
    say,
    strip: ran => STRIP[ran.key] || ran.key,
    mark: x => x.events.some(e => (e.kind === "load" || e.kind === "store") && e.hit === false),
    note,
    intro: () => "Before time 0: `y` is in memory and in neither cache. Thread 0 computes row 0 and thread 1 row 4; thread 1 starts two steps later.",
    footer: () => "Clang's `-O0` AArch64, cut to three iterations of one row; `line` is the MESI state of `y`'s line in that thread's cache (note 3), and an underlined time had a miss. The products `A[i][j]*x[j]` are small made-up numbers."
  });
}