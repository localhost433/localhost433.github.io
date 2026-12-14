/* AUTO-GENERATED from cuda-thread-index.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, btn, labelStyle, readoutStyle, useWidth, MONO, FS, threadColor, renderCaption } from "@course";
import { cudaIndexRun } from "@course/logic";

/* vecAddKernel's index arithmetic (note 17): every thread of a 1D grid of 1D blocks
   computes i = blockIdx.x * blockDim.x + threadIdx.x and adds element i. cudaIndexRun in
   _logic.mjs lists the threads. The block count is either (n + T - 1) / T or what
   ceil(n / T) gives when n and T are ints: C truncates the quotient first, so ceil sees a
   whole number and the last partial block is lost. The guard is the kernel's if (i < n).
   On screen, wide: the blocks sit side by side and the threads line up over the elements
   they add, because i is consecutive across blocks. Narrow: as many blocks per row as fit,
   and the elements no block reaches in a row of their own. A thread past the end is dashed
   when the guard makes it skip, and outlined in neg when it writes past C_d. Clicking a
   thread rings it and shows its arithmetic. Readouts are split into pieces that never
   break inside, so a phone wraps them between pieces. */

const NS = [12, 13, 20];
const TS = [4, 5, 8];

// pieces of a readout, each kept on one line; a narrow screen wraps between them
function Segs({
  parts
}) {
  return parts.map((p, k) => /*#__PURE__*/React.createElement(React.Fragment, {
    key: k
  }, k ? " " : null, /*#__PURE__*/React.createElement("span", {
    style: {
      whiteSpace: "nowrap"
    }
  }, p)));
}
export default function CudaThreadIndex() {
  const C = useColors();
  const box = React.useRef(null);
  const boxW = useWidth(box);
  const narrow = boxW < 560;
  const [n, setN] = React.useState(13);
  const [T, setT] = React.useState(4);
  const [mode, setMode] = React.useState("round-up");
  const [guard, setGuard] = React.useState(true);
  const r = React.useMemo(() => cudaIndexRun({
    n,
    T,
    blocks: mode,
    guard
  }), [n, T, mode, guard]);
  const [pick, setPick] = React.useState(null);
  const sel = r.threads.find(x => x.i === pick) || r.threads[r.threads.length - 1];

  // geometry: a "slot" is one element position i; blocks are separated by a gap
  const slots = Math.max(n, r.total);
  const BG = narrow ? 12 : 8;
  const LEFT = narrow ? 2 : 52;
  const CW = narrow ? 29 : Math.max(22, Math.min(40, Math.floor((680 - LEFT - BG * (r.B - 1)) / slots)));
  const CH = 26;
  // narrow: blocks packed into rows as wide as the box allows; elements past the grid get a row
  const perRow = narrow ? Math.max(1, Math.floor((Math.min(boxW, 520) - LEFT + BG) / (T * CW + BG))) : r.B;
  const blockRows = narrow ? Math.ceil(r.B / perRow) : 1;
  // block label, thread cell, i, C cell, then (wide only) the index of an element no thread adds
  const ROWH = 18 + CH + 18 + CH + (narrow ? 12 : 22);
  const EXTRAH = 18 + CH + 18; // the row of elements no block reaches: label, cell, index
  const W = narrow ? LEFT + Math.max(Math.min(perRow, r.B) * (T * CW + BG) - BG, r.missing * CW) + 2 : LEFT + slots * CW + BG * Math.max(0, r.missing ? r.B : r.B - 1) + 4;
  const H = narrow ? blockRows * ROWH + (r.missing ? EXTRAH : 0) : ROWH;
  const pos = i => {
    // x and row origin of element position i; past = drawn in the narrow extra row
    if (narrow) {
      const b = Math.floor(i / T);
      if (b >= r.B) return {
        x: LEFT + (i - r.B * T) * CW,
        y0: blockRows * ROWH,
        past: true
      };
      return {
        x: LEFT + b % perRow * (T * CW + BG) + i % T * CW,
        y0: Math.floor(b / perRow) * ROWH
      };
    }
    const g = i < r.total ? Math.floor(i / T) : r.B;
    return {
      x: LEFT + i * CW + g * BG,
      y0: 0
    };
  };
  const mono = {
    fontFamily: MONO
  };
  const threadCell = th => {
    const {
      x,
      y0
    } = pos(th.i);
    const y = y0 + 18;
    const hue = threadColor(C, th.b);
    const on = th.i === sel.i;
    const dashed = th.status === "skips";
    const bad = th.status === "out";
    return /*#__PURE__*/React.createElement("g", {
      key: "t" + th.i,
      role: "button",
      tabIndex: 0,
      style: {
        cursor: "pointer"
      },
      "aria-label": `thread ${th.t} of block ${th.b}, i = ${th.i}`,
      onClick: () => setPick(th.i),
      onKeyDown: e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setPick(th.i);
        }
      }
    }, /*#__PURE__*/React.createElement("rect", {
      x: x + 1,
      y: y,
      width: CW - 2,
      height: CH,
      rx: 3,
      fill: dashed ? "none" : hue,
      fillOpacity: dashed ? 0 : 0.85,
      stroke: bad ? C.neg : dashed ? hue : "none",
      strokeWidth: bad ? 1.5 : 1.2,
      strokeDasharray: dashed ? "3 2" : undefined
    }), on ? /*#__PURE__*/React.createElement("rect", {
      x: x - 1,
      y: y - 2,
      width: CW + 2,
      height: CH + 4,
      rx: 4,
      fill: "none",
      stroke: C.acc,
      strokeWidth: 2
    }) : null, /*#__PURE__*/React.createElement("text", {
      x: x + CW / 2,
      y: y + CH / 2 + 4.5,
      textAnchor: "middle",
      fontSize: FS.small,
      fontWeight: 600,
      fill: dashed ? C.fg : C.ink,
      style: mono
    }, th.t), /*#__PURE__*/React.createElement("text", {
      x: x + CW / 2,
      y: y + CH + 14,
      textAnchor: "middle",
      fontSize: FS.small,
      fill: th.status === "writes" ? C.fg : C.muted,
      style: mono
    }, th.i));
  };
  const elemCell = i => {
    const {
      x,
      y0,
      past
    } = pos(i);
    const y = past ? y0 + 18 : y0 + 18 + CH + 18;
    const inC = i < n;
    const th = r.threads.find(q => q.i === i);
    if (!inC && !(th && th.status === "out")) return null;
    const missing = inC && !th;
    const out = !inC;
    return /*#__PURE__*/React.createElement("g", {
      key: "e" + i
    }, /*#__PURE__*/React.createElement("rect", {
      x: x + 1,
      y: y,
      width: CW - 2,
      height: CH,
      rx: 3,
      fill: th && th.status === "writes" ? threadColor(C, th.b) : "none",
      fillOpacity: 0.3,
      stroke: out || missing ? C.neg : th && th.i === sel.i ? C.acc : "none",
      strokeWidth: out || missing ? 1.5 : 1,
      strokeDasharray: out || missing ? "3 2" : undefined
    }), missing ? /*#__PURE__*/React.createElement("text", {
      x: x + CW / 2,
      y: y + CH / 2 + 4.5,
      textAnchor: "middle",
      fontSize: FS.small,
      fill: C.muted,
      style: mono
    }, "\u2013") : null, missing ? /*#__PURE__*/React.createElement("text", {
      x: x + CW / 2,
      y: y + CH + 14,
      textAnchor: "middle",
      fontSize: FS.small,
      fill: C.muted,
      style: mono
    }, i) : null);
  };
  const blockLabels = Array.from({
    length: r.B
  }, (_, b) => {
    const {
      x,
      y0
    } = pos(b * T);
    return /*#__PURE__*/React.createElement("g", {
      key: "b" + b
    }, /*#__PURE__*/React.createElement("circle", {
      cx: x + 5,
      cy: y0 + 7,
      r: 4,
      fill: threadColor(C, b)
    }), /*#__PURE__*/React.createElement("text", {
      x: x + 13,
      y: y0 + 11,
      fontSize: FS.small,
      fill: C.fg
    }, "block ", /*#__PURE__*/React.createElement("tspan", {
      style: mono
    }, b)));
  });
  const extraLabel = narrow && r.missing ? /*#__PURE__*/React.createElement("text", {
    x: LEFT,
    y: blockRows * ROWH + 12,
    fontSize: FS.small,
    fill: C.muted
  }, "no block") : null;
  const launch = mode === "round-up" ? [`blocks = (${n} + ${T} - 1) / ${T}`, `= ${r.B}`] : [`blocks = ceil(${n} / ${T})`, `= ceil(${Math.floor(n / T)}) = ${r.B}`];
  const arith = ["i = blockIdx.x * blockDim.x", "+ threadIdx.x", `= ${sel.b} * ${T} + ${sel.t}`, `= ${sel.i}`];
  const fate = sel.status === "writes" ? `This thread adds element ${sel.i}: \`C_d[${sel.i}] = A_d[${sel.i}] + B_d[${sel.i}]\`.` : sel.status === "skips" ? `${sel.i} is not less than n = ${n}, so this thread fails the test and does nothing.` : `Without the test this thread writes \`C_d[${sel.i}]\`, past the ${n} elements \`cudaMalloc\` gave \`C_d\`.`;
  const summary = [`${r.B} block${r.B === 1 ? "" : "s"} of ${T} threads: ${r.total} threads for ${n} elements.`, r.missing ? ` Element${r.missing > 1 ? "s" : ""} ${r.missing > 1 ? `${n - r.missing} to ${n - 1}` : n - 1} ha${r.missing > 1 ? "ve" : "s"} no thread and ${r.missing > 1 ? "are" : "is"} never computed.` : "", r.skips ? ` ${r.skips} thread${r.skips > 1 ? "s" : ""} fail${r.skips > 1 ? "" : "s"} \`if (i < n)\` and do${r.skips > 1 ? "" : "es"} nothing.` : "", r.out ? ` ${r.out} thread${r.out > 1 ? "s" : ""} write${r.out > 1 ? "" : "s"} past the end of \`C_d\`.` : "", !r.missing && !r.skips && !r.out ? " Every thread adds one element." : ""].join("");
  const bad = r.missing || r.out;
  return /*#__PURE__*/React.createElement(Figure, {
    title: "vecAddKernel's global index on a one-dimensional grid of one-dimensional blocks: which element each thread adds, for a chosen vector length, block size, block count and bounds test.",
    caption: "Each coloured cell is a thread, labelled with its `threadIdx.x` and coloured by block; the number under it is its `i`. The row below is `C_d`, each element under the thread that would add it and filled in that thread's colour once it is written. Click a thread to see its arithmetic."
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "Global thread index"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 6
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px 14px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 6,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, /*#__PURE__*/React.createElement("code", {
    style: mono
  }, "n")), NS.map(k => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(n === k), {
    onClick: () => setN(k)
  }), k))), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 6,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, /*#__PURE__*/React.createElement("code", {
    style: mono
  }, "T = blockDim.x")), TS.map(k => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(T === k), {
    onClick: () => setT(k)
  }), k)))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px 14px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 6,
      alignItems: "center",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "blocks"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(mode === "round-up"), {
    onClick: () => setMode("round-up")
  }), /*#__PURE__*/React.createElement("code", {
    style: mono
  }, "(n + T - 1) / T")), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(mode === "int-div"), {
    onClick: () => setMode("int-div")
  }), /*#__PURE__*/React.createElement("code", {
    style: mono
  }, "ceil(n / T)"), " with ints")), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 6,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "test"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(guard), {
    onClick: () => setGuard(true)
  }), /*#__PURE__*/React.createElement("code", {
    style: mono
  }, "if (i < n)")), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(!guard), {
    onClick: () => setGuard(false)
  }), "none")))), /*#__PURE__*/React.createElement("p", {
    style: {
      ...readoutStyle(C),
      margin: 0
    }
  }, /*#__PURE__*/React.createElement(Segs, {
    parts: [`vecAddKernel<<<${r.B}, ${T}>>>(..., ${n});`, ...launch]
  })), /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: `0 0 ${W} ${H}`,
    role: "img",
    "aria-label": summary,
    style: {
      width: "100%",
      maxWidth: W,
      height: "auto",
      display: "block",
      fontFamily: "var(--font-prose)"
    }
  }, !narrow ? /*#__PURE__*/React.createElement("g", {
    fontSize: FS.small,
    fill: C.muted
  }, /*#__PURE__*/React.createElement("text", {
    x: 0,
    y: 18 + CH / 2 + 4.5
  }, "thread"), /*#__PURE__*/React.createElement("text", {
    x: 0,
    y: 18 + CH + 14
  }, /*#__PURE__*/React.createElement("tspan", {
    style: mono
  }, "i")), /*#__PURE__*/React.createElement("text", {
    x: 0,
    y: 18 + CH + 18 + CH / 2 + 4.5,
    style: mono
  }, "C_d")) : null, blockLabels, extraLabel, r.threads.map(threadCell), Array.from({
    length: slots
  }, (_, i) => elemCell(i)))), /*#__PURE__*/React.createElement("div", {
    style: {
      borderLeft: `3px solid ${bad ? C.neg : C.border}`,
      padding: "2px 0 2px 12px",
      display: "flex",
      flexDirection: "column",
      gap: 4,
      fontSize: FS.text,
      lineHeight: 1.5
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: MONO,
      fontSize: FS.code
    }
  }, /*#__PURE__*/React.createElement(Segs, {
    parts: arith
  })), /*#__PURE__*/React.createElement("div", null, renderCaption(fate)), /*#__PURE__*/React.createElement("div", null, renderCaption(summary.trim()))));
}