/* AUTO-GENERATED from speedup-overheads.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, useWidth, Figure, FigureSvg, Sym, btn, labelStyle, MONO, FS } from "@course";
import { OVERHEAD_SCENARIOS, overheadRun } from "@course/logic";

/* Where the parallel run-time goes (note 06).
   Four pictures of one 100-unit serial job on four processors, drawn to
   the same scale so the parallel run-time is the height of the tallest column. Each
   column splits into useful work (thread colour), overhead (hatched) and idle time
   waiting for the slowest core (dashed outline): the three things E hides in one
   number. The last scenario's split is an assumption, stated in the caption: the
   lecture gives only the four 50s. What S and E mean, and why speedup only sees the
   tallest column, is the note's prose and table around the figure; the caption keeps
   only what the drawing adds (the E x Tparallel line and the assumed split). */

const U = 2.1; // px per time unit
const TOP = 26,
  BASE = TOP + 100 * U;
// column layout: wide, and narrow (phones) so the labels keep their size
// (WIDE is 502 units, NARROW 298, so text keeps about its size at 736 and 312px)
const WIDE = {
  SERIAL_X: 20,
  CORE_X: 118,
  COL_W: 46,
  GAP: 22,
  RIGHT: 118,
  AX: 4
};
const NARROW = {
  SERIAL_X: 4,
  CORE_X: 62,
  COL_W: 34,
  GAP: 8,
  RIGHT: 68,
  AX: 2
};
export default function SpeedupOverheads() {
  const C = useColors();
  const [key, setKey] = React.useState("perfect");
  const box = React.useRef(null);
  const bw = useWidth(box);
  const narrow = bw < 520,
    side = bw >= 690;
  const {
    SERIAL_X,
    CORE_X,
    COL_W,
    GAP,
    RIGHT,
    AX
  } = narrow ? NARROW : WIDE;
  const sc = OVERHEAD_SCENARIOS[key];
  const r = overheadRun(sc);
  const y = t => BASE - t * U;
  const f = v => String(parseFloat(v.toFixed(2)));
  const cellStyle = {
    display: "flex",
    flexDirection: "column",
    gap: 2,
    border: `1px solid ${C.border}`,
    borderRadius: 4,
    padding: "5px 10px",
    minWidth: 0
  };
  const stat = (label, value, sub) => /*#__PURE__*/React.createElement("div", {
    style: {
      ...cellStyle,
      flex: "1 1 0"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: FS.small,
      color: C.muted
    }
  }, label), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO,
      fontSize: FS.value,
      lineHeight: 1.3
    }
  }, value), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO,
      fontSize: FS.small,
      color: C.muted
    }
  }, sub));
  return /*#__PURE__*/React.createElement(Figure, {
    title: "One 100-unit serial job and the same job split across four processors, with each processor's time divided into useful work, overhead and idle time, for the lecture's four scenarios.",
    caption: "The dotted line, E \xD7 Tparallel, is the average useful time per core (Tserial / p); everything above it is overhead or waiting for the slowest core. The last scenario's split is our reading: the lecture gives only four columns of 50, and 30/20/40/10 of work plus 10 of synchronization each is one way to get there."
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: 8,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "scenario"), Object.entries(OVERHEAD_SCENARIOS).map(([k, s]) => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(key === k), {
    onClick: () => setKey(k)
  }), s.label))), /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      display: "flex",
      flexDirection: side ? "row" : "column",
      gap: 16,
      alignItems: side ? "center" : "stretch"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: "1 1 0",
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${CORE_X + 4 * (COL_W + GAP) + RIGHT} ${BASE + 40}`,
    maxWidth: 560,
    align: "left",
    ariaLabel: `Serial run of 100 units. Four processors: ${r.cores.map((c, i) => `processor ${i + 1} does ${c.useful} useful, ${c.overhead} overhead, ${c.idle} idle`).join("; ")}. Parallel run-time ${r.tpar}, speedup ${f(r.S)}, efficiency ${f(r.E)}.`
  }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("pattern", {
    id: "ovh",
    width: "6",
    height: "6",
    patternUnits: "userSpaceOnUse",
    patternTransform: "rotate(45)"
  }, /*#__PURE__*/React.createElement("rect", {
    width: "6",
    height: "6",
    fill: C.bg
  }), /*#__PURE__*/React.createElement("line", {
    x1: "0",
    y1: "0",
    x2: "0",
    y2: "6",
    stroke: C.muted,
    strokeWidth: "2.2"
  }))), /*#__PURE__*/React.createElement("line", {
    x1: AX,
    y1: BASE,
    x2: CORE_X + 4 * (COL_W + GAP),
    y2: BASE,
    stroke: C.border,
    strokeWidth: "1.2"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: AX,
    y: TOP - 10,
    text: "time \u2191",
    size: FS.meta,
    fill: C.muted
  }), /*#__PURE__*/React.createElement("rect", {
    x: SERIAL_X,
    y: y(100),
    width: COL_W + 10,
    height: 100 * U,
    rx: 2,
    fill: C.muted,
    opacity: 0.22
  }), /*#__PURE__*/React.createElement(Sym, {
    x: SERIAL_X + (COL_W + 10) / 2,
    y: y(100) + 16,
    text: "100",
    size: 12.5,
    fill: C.fg,
    anchor: "middle",
    weight: 600
  }), /*#__PURE__*/React.createElement(Sym, {
    x: narrow ? 0 : SERIAL_X + (COL_W + 10) / 2,
    y: BASE + 17,
    text: "1 processor",
    size: FS.meta,
    fill: C.muted,
    anchor: narrow ? "start" : "middle"
  }), r.cores.map((c, i) => {
    const x = CORE_X + i * (COL_W + GAP);
    return /*#__PURE__*/React.createElement("g", {
      key: i
    }, /*#__PURE__*/React.createElement("rect", {
      x: x,
      y: y(c.useful),
      width: COL_W,
      height: c.useful * U,
      fill: C.T[i],
      opacity: 0.85
    }), c.useful >= 8 ? /*#__PURE__*/React.createElement(Sym, {
      x: x + COL_W / 2,
      y: BASE - 6,
      text: String(c.useful),
      size: 12,
      fill: C.ink,
      anchor: "middle",
      weight: 600
    }) : null, c.overhead ? /*#__PURE__*/React.createElement("rect", {
      x: x,
      y: y(c.useful + c.overhead),
      width: COL_W,
      height: c.overhead * U,
      fill: "url(#ovh)",
      stroke: C.muted,
      strokeWidth: "1"
    }) : null, c.idle ? /*#__PURE__*/React.createElement("rect", {
      x: x + 0.6,
      y: y(r.tpar) + 0.6,
      width: COL_W - 1.2,
      height: c.idle * U - 1.2,
      fill: "none",
      stroke: C.muted,
      strokeWidth: "1.1",
      strokeDasharray: "4 3"
    }) : null, /*#__PURE__*/React.createElement(Sym, {
      x: x + COL_W / 2,
      y: BASE + 17,
      text: String(i + 1),
      size: 12,
      fill: C.muted,
      anchor: "middle"
    }));
  }), /*#__PURE__*/React.createElement("line", {
    x1: CORE_X - 8,
    y1: y(r.tpar),
    x2: CORE_X + 4 * (COL_W + GAP) - GAP + 8,
    y2: y(r.tpar),
    stroke: C.fg,
    strokeWidth: "1",
    strokeDasharray: "6 3"
  }), narrow ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Sym, {
    x: CORE_X + 4 * (COL_W + GAP) - GAP + 14,
    y: y(r.tpar) - 14,
    text: "Tparallel",
    size: 12,
    fill: C.fg
  }), /*#__PURE__*/React.createElement(Sym, {
    x: CORE_X + 4 * (COL_W + GAP) - GAP + 14,
    y: y(r.tpar) - 2,
    text: `= ${r.tpar}`,
    size: 12,
    fill: C.fg
  })) : /*#__PURE__*/React.createElement(Sym, {
    x: CORE_X + 4 * (COL_W + GAP) - GAP + 14,
    y: y(r.tpar) - 3,
    text: `Tparallel = ${r.tpar}`,
    size: 12,
    fill: C.fg
  }), /*#__PURE__*/React.createElement("line", {
    x1: CORE_X - 8,
    y1: y(r.usefulAvg),
    x2: CORE_X + 4 * (COL_W + GAP) - GAP + 8,
    y2: y(r.usefulAvg),
    stroke: C.muted,
    strokeWidth: "1",
    strokeDasharray: "2 3"
  }), r.tpar !== r.usefulAvg ? narrow ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Sym, {
    x: CORE_X + 4 * (COL_W + GAP) - GAP + 14,
    y: y(r.usefulAvg) + 12,
    text: "E \xD7 Tpar",
    size: 12,
    fill: C.muted
  }), /*#__PURE__*/React.createElement(Sym, {
    x: CORE_X + 4 * (COL_W + GAP) - GAP + 14,
    y: y(r.usefulAvg) + 24,
    text: `= ${f(r.usefulAvg)}`,
    size: 12,
    fill: C.muted
  })) : /*#__PURE__*/React.createElement(Sym, {
    x: CORE_X + 4 * (COL_W + GAP) - GAP + 14,
    y: y(r.usefulAvg) + 12,
    text: `E × Tpar = ${f(r.usefulAvg)}`,
    size: 12,
    fill: C.muted
  }) : null, /*#__PURE__*/React.createElement(Sym, {
    x: CORE_X + 1.5 * (COL_W + GAP) + COL_W / 2,
    y: BASE + 34,
    text: "4 processors",
    size: FS.meta,
    fill: C.muted,
    anchor: "middle"
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: side ? "0 0 190px" : undefined,
      display: "flex",
      flexDirection: "column",
      gap: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: 8
    }
  }, stat("speedup S", f(r.S), `100 / ${r.tpar}`), stat("efficiency E", f(r.E), "S / 4"), /*#__PURE__*/React.createElement("div", {
    style: {
      ...cellStyle,
      flex: "1 1 100%"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: FS.small,
      color: C.muted
    }
  }, "per core, on average"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: FS.text,
      lineHeight: 1.4
    }
  }, `${f(r.usefulAvg)} useful, ${f(r.lostAvg)} lost to overhead and idling`))), /*#__PURE__*/React.createElement("div", {
    style: {
      ...labelStyle(C),
      display: "flex",
      flexDirection: side ? "column" : "row",
      gap: "4px 14px",
      flexWrap: "wrap",
      alignItems: side ? "flex-start" : "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 5
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 14,
      height: 12,
      background: C.T[0],
      opacity: 0.85,
      borderRadius: 2,
      display: "inline-block"
    }
  }), "useful work"), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 5
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: "14",
    height: "12",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("rect", {
    width: "14",
    height: "12",
    fill: "url(#ovh)",
    stroke: C.muted
  })), "overhead (sync)"), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 5
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 14,
      height: 12,
      border: `1.1px dashed ${C.muted}`,
      boxSizing: "border-box",
      display: "inline-block"
    }
  }), "idle, waiting for the slowest")))));
}