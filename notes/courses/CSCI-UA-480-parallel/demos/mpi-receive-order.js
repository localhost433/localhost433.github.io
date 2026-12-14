/* AUTO-GENERATED from mpi-receive-order.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, FigureSvg, Sym, btn, labelStyle, readoutStyle, useWidth, MONO, FS } from "@course";
import { greetingsRun } from "@course/logic";

/* Process 0's receive loop (note 07). Three
   processes finish their work at different times and each sends process 0 one
   message. With source = q, process 0 receives in rank order and blocks on the next
   rank while other messages already wait; with MPI_ANY_SOURCE it takes them as they
   come. In rank order the printed output is always 1, 2, 3, but process 0 can sit
   waiting for process 1 while the others' messages queue up; with MPI_ANY_SOURCE it never
   waits with work available and finishes no later, but the printed order depends on who
   finished first (the stdout readout and the note's prose after the figure say this, so
   the on-screen caption only explains the marks). The timeline is greetingsRun in _logic.mjs; the tests pin the default case
   (done at 15 vs 11, 6 units blocked with a message ready). */

const PRESETS = {
  reverse: {
    label: "Process 3 finishes first",
    finish: [9, 6, 3]
  },
  inOrder: {
    label: "Rank order",
    finish: [3, 6, 9]
  },
  mixed: {
    label: "Process 2 first",
    finish: [7, 2, 5]
  }
};
const COST = 2;
const ROW = 40,
  TOP = 28;
export default function MpiReceiveOrder() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const LEFT = narrow ? 30 : 92,
    RIGHT = narrow ? 292 : 620;
  const [mode, setMode] = React.useState("rank");
  const [finish, setFinish] = React.useState(PRESETS.reverse.finish);
  const [preset, setPreset] = React.useState("reverse");
  const r = greetingsRun({
    finish,
    mode,
    cost: COST
  });
  const other = greetingsRun({
    finish,
    mode: mode === "rank" ? "any" : "rank",
    cost: COST
  });
  const tMax = Math.max(r.done, other.done, ...finish) + 1;
  const x = t => LEFT + t / tMax * (RIGHT - LEFT);
  const rowY = q => TOP + q * ROW;
  const H = rowY(4) + 6;
  const random = () => {
    setPreset(null);
    setFinish([0, 1, 2].map(() => 1 + Math.floor(Math.random() * 11)));
  };
  const call = mode === "rank" ? "MPI_Recv(greeting, MAX_STRING, MPI_CHAR, q, 0, ...)" : "MPI_Recv(greeting, MAX_STRING, MPI_CHAR, MPI_ANY_SOURCE, 0, ...)";
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Timeline of four MPI processes: processes 1 to 3 work for different times and then send to process 0, which receives either in rank order or with MPI_ANY_SOURCE.",
    caption: "A bar is a process working, and its dot is its `MPI_Send`. On process 0's row, block q is the receive and `printf` of process q's message, and hatching is time blocked in `MPI_Recv` while another message has already arrived."
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "source argument"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(mode === "rank"), {
    "aria-pressed": mode === "rank",
    onClick: () => setMode("rank")
  }), "q (rank order)"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(mode === "any"), {
    "aria-pressed": mode === "any",
    onClick: () => setMode("any")
  }), "MPI_ANY_SOURCE")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "who finishes first"), Object.entries(PRESETS).map(([k, p]) => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(preset === k), {
    "aria-pressed": preset === k,
    onClick: () => {
      setPreset(k);
      setFinish(p.finish);
    }
  }), p.label)), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: random
  }), "Random")), /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      overflowX: "auto",
      whiteSpace: "nowrap"
    }
  }, call), /*#__PURE__*/React.createElement("div", {
    ref: box
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${RIGHT + 20} ${H + 22}`,
    maxWidth: 660,
    align: "left",
    ariaLabel: `Processes 1, 2, 3 send at times ${finish.join(", ")}. Process 0 receives in the order ${r.order.join(", ")} and is done at time ${r.done}.`
  }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("pattern", {
    id: "mro-stuck",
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
    stroke: C.neg,
    strokeWidth: "2"
  }))), [0, 1, 2, 3].map(q => /*#__PURE__*/React.createElement("g", {
    key: q
  }, /*#__PURE__*/React.createElement(Sym, {
    x: LEFT - (narrow ? 8 : 12),
    y: rowY(q) + 5,
    text: narrow ? `p${q}` : `process ${q}`,
    size: FS.small,
    fill: C.fg,
    anchor: "end"
  }), /*#__PURE__*/React.createElement("line", {
    x1: LEFT,
    y1: rowY(q),
    x2: RIGHT,
    y2: rowY(q),
    stroke: C.border,
    strokeWidth: "1"
  }))), finish.map((f, i) => {
    const q = i + 1;
    return /*#__PURE__*/React.createElement("g", {
      key: q
    }, /*#__PURE__*/React.createElement("rect", {
      x: x(0),
      y: rowY(q) - 8,
      width: x(f) - x(0),
      height: 16,
      rx: 3,
      fill: C.T[q],
      opacity: 0.8
    }), /*#__PURE__*/React.createElement("circle", {
      cx: x(f),
      cy: rowY(q),
      r: 5,
      fill: C.fg
    }));
  }), r.recvs.map(v => /*#__PURE__*/React.createElement("g", {
    key: "m" + v.q
  }, /*#__PURE__*/React.createElement("line", {
    x1: x(v.arrive),
    y1: rowY(v.q) - 5,
    x2: x(v.start),
    y2: rowY(0) + 9,
    stroke: C.T[v.q],
    strokeWidth: "1.6",
    strokeDasharray: v.start > v.arrive ? "4 3" : undefined
  }))), r.recvs.filter(v => v.stuckFrom !== null).map(v => /*#__PURE__*/React.createElement("rect", {
    key: "s" + v.q,
    x: x(v.stuckFrom),
    y: rowY(0) - 8,
    width: x(v.start) - x(v.stuckFrom),
    height: 16,
    fill: "url(#mro-stuck)",
    stroke: C.neg,
    strokeWidth: "1"
  })), /*#__PURE__*/React.createElement("rect", {
    x: x(0),
    y: rowY(0) - 8,
    width: x(COST) - x(0),
    height: 16,
    rx: 3,
    fill: C.T[0],
    opacity: 0.85
  }), /*#__PURE__*/React.createElement(Sym, {
    x: (x(0) + x(COST)) / 2,
    y: rowY(0) + 4,
    text: "0",
    size: FS.small,
    fill: C.ink,
    anchor: "middle",
    weight: 600
  }), r.recvs.map(v => /*#__PURE__*/React.createElement("g", {
    key: "r" + v.q
  }, /*#__PURE__*/React.createElement("rect", {
    x: x(v.start),
    y: rowY(0) - 8,
    width: x(v.end) - x(v.start),
    height: 16,
    rx: 3,
    fill: C.T[v.q],
    opacity: 0.85
  }), /*#__PURE__*/React.createElement(Sym, {
    x: (x(v.start) + x(v.end)) / 2,
    y: rowY(0) + 4,
    text: String(v.q),
    size: FS.small,
    fill: C.ink,
    anchor: "middle",
    weight: 600
  }))), /*#__PURE__*/React.createElement("line", {
    x1: x(r.done),
    y1: rowY(0) - 14,
    x2: x(r.done),
    y2: rowY(0) + 14,
    stroke: C.fg,
    strokeWidth: "1.4"
  }), /*#__PURE__*/React.createElement("line", {
    x1: LEFT,
    y1: H,
    x2: RIGHT,
    y2: H,
    stroke: C.muted,
    strokeWidth: "1"
  }), Array.from({
    length: tMax + 1
  }, (_, t) => t).filter(t => t % 2 === 0).map(t => /*#__PURE__*/React.createElement("g", {
    key: "t" + t
  }, /*#__PURE__*/React.createElement("line", {
    x1: x(t),
    y1: H,
    x2: x(t),
    y2: H + 4,
    stroke: C.muted
  }), /*#__PURE__*/React.createElement(Sym, {
    x: x(t),
    y: H + 16,
    text: String(t),
    size: FS.meta,
    fill: C.muted,
    anchor: "middle"
  }))), narrow ? null : /*#__PURE__*/React.createElement(Sym, {
    x: LEFT - 12,
    y: H + 16,
    text: "time",
    size: FS.meta,
    fill: C.muted,
    anchor: "end"
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "16px",
      flexWrap: "wrap",
      alignItems: "flex-start"
    }
  }, /*#__PURE__*/React.createElement("pre", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      flex: "1 1 260px",
      fontFamily: MONO,
      whiteSpace: "pre"
    }
  }, ["$ mpiexec -n 4 ./mpi_hello", "Greetings from process 0 of 4!", ...r.order.map(q => `Greetings from process ${q} of 4!`)].join("\n")), /*#__PURE__*/React.createElement("p", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      flex: "1 1 220px",
      whiteSpace: "pre-wrap"
    }
  }, `process 0 done at t = ${r.done}\nblocked with a message ready: ${r.idleWithWork}\nthe other loop: done at t = ${other.done}`)));
}