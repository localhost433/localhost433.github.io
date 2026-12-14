/* AUTO-GENERATED from omp-trap-split.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, FigureSvg, Sym, btn, labelStyle, readoutStyle, useWidth, threadColor, renderCaption, MONO, FS } from "@course";
import { ompTrap, ompTrapCritical, cFormatE, mulberry32 } from "@course/logic";

/* The OpenMP trapezoid program (note 11), with f(x) = x * x on [0, 3] because the
   note leaves f open. Every value on the page is computed the way the C computes it
   (ompTrap in _logic.mjs, pinned against a DEBUG build of the program that printed
   each thread's values inside the critical section). The order of the critical
   section is a seeded shuffle: runs of the program entered it in many orders.

   The shared a, b and n are only read, once, when each thread passes them to Trap;
   global_result is the one shared variable written, through global_result_p, once per
   thread inside omp critical. The private values sit in one table, a row per thread
   (my_rank is the row), instead of a card per thread. */

const THREADS = [1, 2, 3, 4],
  NS = [12, 14, 16];
const COLS = ["my_rank", "h", "local_n", "local_a", "local_b", "my_result"];
const f = x => x * x;
const fmt = (x, d = 6) => String(Number(x.toPrecision(d)));
const cF = x => x.toFixed(6); // printf's %f

function shuffled(t, seed) {
  const a = Array.from({
    length: t
  }, (_, i) => i);
  if (seed === 0) return a;
  const rng = mulberry32(seed * 7919 + t);
  for (let i = t - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function Plot({
  C,
  run,
  narrow,
  width
}) {
  const VW = narrow ? Math.max(280, width) : 660,
    VH = narrow ? 230 : 206;
  const tick = x => String(Number(x.toPrecision(narrow ? 3 : 4)));
  const L = narrow ? 30 : 44,
    R = VW - 14,
    TOP = 16,
    BASE = VH - 64;
  const X = x => L + (x - run.a) / (run.b - run.a) * (R - L);
  const Y = y => BASE - y / 9 * (BASE - TOP);
  const curve = Array.from({
    length: 61
  }, (_, k) => {
    const x = run.a + k / 60 * (run.b - run.a);
    return `${X(x)},${Y(f(x))}`;
  }).join(" ");
  const hatch = "omp-trap-hatch";
  const bounds = [...run.team.map(m => m.local_a), run.team.length ? run.team[run.team.length - 1].local_b : run.a];
  if (run.missing.length) bounds.push(run.b);
  return /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${VW} ${VH}`,
    maxWidth: 680,
    align: "left",
    ariaLabel: `The area under x squared from 0 to 3 cut into ${run.n} trapezoids, coloured by the thread that computes each one${run.missing.length ? `; the last ${run.missing.length} belong to no thread` : ""}.`
  }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("pattern", {
    id: hatch,
    width: "6",
    height: "6",
    patternUnits: "userSpaceOnUse",
    patternTransform: "rotate(45)"
  }, /*#__PURE__*/React.createElement("line", {
    x1: "0",
    y1: "0",
    x2: "0",
    y2: "6",
    stroke: C.neg,
    strokeWidth: "1.6",
    opacity: "0.6"
  }))), [0, 3, 6, 9].map(v => /*#__PURE__*/React.createElement("g", {
    key: v
  }, /*#__PURE__*/React.createElement("line", {
    x1: L,
    x2: R,
    y1: Y(v),
    y2: Y(v),
    stroke: C.border,
    strokeWidth: "1"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: L - 6,
    y: Y(v) + 4,
    text: String(v),
    size: FS.meta,
    fill: C.muted,
    anchor: "end",
    mono: true
  }))), run.owner.map((q, i) => {
    const x0 = run.a + i * run.h,
      x1 = x0 + run.h;
    const pts = `${X(x0)},${BASE} ${X(x0)},${Y(f(x0))} ${X(x1)},${Y(f(x1))} ${X(x1)},${BASE}`;
    return q == null ? /*#__PURE__*/React.createElement("polygon", {
      key: i,
      points: pts,
      fill: `url(#${hatch})`,
      stroke: C.neg,
      strokeWidth: "1.2",
      strokeDasharray: "4 3"
    }) : /*#__PURE__*/React.createElement("polygon", {
      key: i,
      points: pts,
      fill: threadColor(C, q),
      fillOpacity: "0.28",
      stroke: threadColor(C, q),
      strokeWidth: "1.2"
    });
  }), /*#__PURE__*/React.createElement("polyline", {
    points: curve,
    fill: "none",
    stroke: C.fg,
    strokeWidth: "1.5"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: X(1.05),
    y: Y(f(1.05)) - 10,
    text: "f(x) = x * x",
    size: FS.small,
    fill: C.fg,
    anchor: "end",
    mono: true
  }), /*#__PURE__*/React.createElement("line", {
    x1: L,
    x2: R,
    y1: BASE,
    y2: BASE,
    stroke: C.fg,
    strokeWidth: "1.2"
  }), bounds.map((x, k) => /*#__PURE__*/React.createElement("g", {
    key: k
  }, /*#__PURE__*/React.createElement("line", {
    x1: X(x),
    x2: X(x),
    y1: BASE,
    y2: BASE + 5,
    stroke: C.fg
  }), /*#__PURE__*/React.createElement(Sym, {
    x: X(x),
    y: BASE + 17,
    text: tick(x),
    size: FS.meta,
    fill: C.fg,
    anchor: "middle",
    mono: true
  }))), run.team.map(m => {
    const x0 = X(m.local_a) + 2,
      x1 = X(m.local_b) - 2,
      mid = (x0 + x1) / 2;
    return /*#__PURE__*/React.createElement("g", {
      key: m.my_rank
    }, /*#__PURE__*/React.createElement("rect", {
      x: x0,
      y: BASE + 26,
      width: Math.max(0, x1 - x0),
      height: 5,
      rx: 2,
      fill: threadColor(C, m.my_rank)
    }), /*#__PURE__*/React.createElement(Sym, {
      x: mid,
      y: BASE + 47,
      text: x1 - x0 >= 56 ? `thread ${m.my_rank}` : String(m.my_rank),
      size: FS.small,
      fill: C.fg,
      anchor: "middle"
    }));
  }), run.missing.length ? /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("rect", {
    x: X(run.b - run.missing.length * run.h) + 2,
    y: BASE + 26,
    width: X(run.b) - X(run.b - run.missing.length * run.h) - 4,
    height: 5,
    rx: 2,
    fill: `url(#${hatch})`,
    stroke: C.neg,
    strokeWidth: "1"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: R,
    y: BASE + (narrow ? 61 : 47),
    text: "no thread",
    size: FS.small,
    fill: C.fg,
    anchor: "end"
  })) : null);
}
export default function OmpTrapSplit() {
  const C = useColors();
  const box = React.useRef(null);
  const boxW = useWidth(box);
  const narrow = boxW < 560;
  const [t, setT] = React.useState(4);
  const [n, setN] = React.useState(12);
  const [seed, setSeed] = React.useState(1);
  const run = React.useMemo(() => ompTrap({
    n,
    threads: t,
    f
  }), [n, t]);
  const order = React.useMemo(() => shuffled(t, seed), [t, seed]);
  const crit = ompTrapCritical(run, order);
  const result = crit[crit.length - 1].global_result;
  const full = ompTrap({
    n,
    threads: 1,
    f
  }).team[0].my_result;
  const miss = run.missing.length;
  // on a phone h, the same in every row, moves into the label so the table fits
  const cols = narrow ? COLS.filter(c => c !== "h") : COLS;
  const group = (label, items, cur, set) => /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 6,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, label), items.map(k => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(cur === k), {
    onClick: () => set(k)
  }), String(k))));
  return /*#__PURE__*/React.createElement(Figure, {
    title: "The OpenMP trapezoid program split among its threads: which trapezoids each thread computes, the private values on each thread's stack, the shared variables in main, and the order of the critical section.",
    caption: `Each thread computes its own \`h\`, \`local_n\`, \`local_a\` and \`local_b\` from its rank, so the pieces never overlap and nobody hands out work. Run again draws another order for the critical section; any order can happen, and the printed result does not change.`
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "Trap split among threads"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px 16px",
      alignItems: "center"
    }
  }, group("threads", THREADS, t, setT), group("n", NS, n, setN)), /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10
    }
  }, /*#__PURE__*/React.createElement(Plot, {
    C: C,
    run: run,
    narrow: narrow,
    width: boxW
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      alignItems: "baseline",
      gap: "2px 18px",
      fontFamily: MONO,
      fontSize: FS.code
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--font-prose)",
      fontSize: FS.small,
      color: C.muted
    }
  }, "shared, in ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO
    }
  }, "main"), ":"), /*#__PURE__*/React.createElement("span", null, "a = 0"), /*#__PURE__*/React.createElement("span", null, "b = 3"), /*#__PURE__*/React.createElement("span", null, `n = ${n}`), /*#__PURE__*/React.createElement("span", null, "global_result = ", /*#__PURE__*/React.createElement("strong", null, fmt(result)))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: FS.small,
      color: C.muted
    }
  }, "private: locals of ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO
    }
  }, "Trap"), ", one copy on each thread's stack", narrow ? /*#__PURE__*/React.createElement(React.Fragment, null, "; every thread's ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO
    }
  }, `h = ${fmt(run.h, 5)}`)) : null), /*#__PURE__*/React.createElement("div", {
    style: {
      overflowX: "auto"
    }
  }, /*#__PURE__*/React.createElement("div", {
    role: "table",
    "aria-label": "each thread's private values",
    style: {
      display: "grid",
      gridTemplateColumns: `repeat(${cols.length}, auto)`,
      justifyContent: "start",
      columnGap: narrow ? 8 : 26,
      fontFamily: MONO,
      fontSize: narrow ? FS.small : FS.code,
      lineHeight: 1.7,
      whiteSpace: "nowrap"
    }
  }, cols.map((c, j) => /*#__PURE__*/React.createElement("span", {
    key: c,
    role: "columnheader",
    style: {
      color: C.muted,
      fontSize: FS.small,
      textAlign: j ? "right" : "left",
      borderBottom: `1px solid ${C.border}`
    }
  }, c)), run.team.map(m => {
    const d = narrow ? 5 : 6;
    const vals = [...(narrow ? [] : [fmt(run.h, d)]), m.local_n, fmt(m.local_a, d), fmt(m.local_b, d)];
    return /*#__PURE__*/React.createElement(React.Fragment, {
      key: m.my_rank
    }, /*#__PURE__*/React.createElement("span", {
      role: "cell",
      style: {
        display: "inline-flex",
        alignItems: "center",
        gap: 6
      }
    }, /*#__PURE__*/React.createElement("span", {
      "aria-hidden": "true",
      style: {
        width: 8,
        height: 8,
        borderRadius: 4,
        background: threadColor(C, m.my_rank)
      }
    }), m.my_rank), vals.map((v, j) => /*#__PURE__*/React.createElement("span", {
      key: j,
      role: "cell",
      style: {
        textAlign: "right"
      }
    }, String(v))), /*#__PURE__*/React.createElement("span", {
      role: "cell",
      style: {
        textAlign: "right",
        fontWeight: 700
      }
    }, fmt(m.my_result, d)));
  })))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 4
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "4px 10px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: FS.small,
      color: C.muted
    }
  }, "the critical section, in the order the threads got in: ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO
    }
  }, "global_result"), " before, plus ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO
    }
  }, "my_result")), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: () => setSeed(s => s + 1),
    disabled: t === 1
  }), "Run again")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 0,
      fontFamily: MONO,
      fontSize: narrow ? FS.small : FS.code,
      lineHeight: 1.6,
      overflowX: "auto"
    }
  }, crit.map((c, k) => /*#__PURE__*/React.createElement("div", {
    key: k,
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      whiteSpace: "nowrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      width: 8,
      height: 8,
      borderRadius: 4,
      background: threadColor(C, c.thread),
      flex: "0 0 auto"
    }
  }), /*#__PURE__*/React.createElement("span", null, `thread ${c.thread}: ${fmt(k ? crit[k - 1].global_result : 0)} + ${fmt(run.team[c.thread].my_result)} = ${fmt(c.global_result)}`))))), /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      color: C.fg,
      overflowX: "auto",
      whiteSpace: narrow ? "pre-wrap" : "pre"
    }
  }, `With n = ${n} trapezoids, our estimate\nof the integral from ${cF(0)} to ${cF(3)} = ${cFormatE(result)}`), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      alignItems: "flex-start",
      fontSize: FS.text,
      lineHeight: 1.5
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      width: 10,
      height: 10,
      borderRadius: 5,
      marginTop: 6,
      flex: "0 0 auto",
      background: miss ? C.neg : C.pos
    }
  }), /*#__PURE__*/React.createElement("span", null, renderCaption(miss ? `\`local_n = ${n} / ${t} = ${run.local_n}\` truncates, so the threads cover ${run.local_n * t} trapezoids and the last ${miss === 1 ? "one, from" : miss + ", from"} \`${fmt(run.b - miss * run.h)}\` to \`3\`, ${miss === 1 ? "belongs" : "belong"} to no thread. All ${n} would give \`${cFormatE(full)}\`; the exact integral is 9.` : `Every trapezoid belongs to exactly one thread, so the program prints the serial rule's ${n}-trapezoid estimate; the exact integral is 9.`)))));
}