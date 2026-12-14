/* AUTO-GENERATED from parallel-timing-barrier.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, FigureSvg, Sym, btn, labelStyle, readoutStyle, renderCaption, useWidth, MONO, FS } from "@course";
import { parallelTimingRun, PTIME_BASE } from "@course/logic";

/* The timing recipe (note 06) on four processes. Each process reaches the timed
   region after its own set-up (process 2's is adjustable), then the code being timed:
   its own work, then a send of its result to process 0, which receives from 1, 2, 3.
   Each process takes my_start and my_finish around that code; the reported time is
   the maximum of the my_elapsed values. The arrangement of the timed code (work, then
   results to process 0) is this figure's, not the note's; the times are units, not
   measurements. parallelTimingRun in _logic.mjs draws it; it was checked against an
   MPI version with usleep and MPI_Wtime (delay 3: 6.1 without the barrier, 5.0 with,
   in tenths of a second). Each my_elapsed is printed under its bracket, so the readout
   is only the maximum; the verdict is a caption with a left rule, red when the reported
   time includes another process's set-up. */

const DELAYS = [0, 3, 6];
const ROW = 50,
  TOP = 30;
export default function ParallelTimingBarrier() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const LEFT = narrow ? 30 : 92,
    RIGHT = narrow ? 286 : 620;
  const [barrier, setBarrier] = React.useState(true);
  const [delay, setDelay] = React.useState(3);
  const arrive = PTIME_BASE.arrive.map((a, q) => q === 2 ? delay : a);
  const r = parallelTimingRun({
    arrive,
    barrier
  });
  const other = parallelTimingRun({
    arrive,
    barrier: !barrier
  });
  const tMax = Math.max(...r.finish, ...other.finish) + 1;
  const x = t => LEFT + t / tMax * (RIGHT - LEFT);
  const rowY = q => TOP + q * ROW;
  const H = rowY(4) - 8;
  const extra = r.global - r.codeTime;
  const hatch = (id, color) => /*#__PURE__*/React.createElement("pattern", {
    id: id,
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
    stroke: color,
    strokeWidth: "2"
  }));
  const verdict = extra > 0 ? {
    tone: C.neg,
    text: `Without the barrier process 0 starts its clock at 0 and then waits for process 2, which only arrived at ${delay}. Its \`my_elapsed\` of ${r.global} includes ${extra} unit${extra > 1 ? "s" : ""} of process 2's set-up, which is not the code being timed, and the maximum reports it.`
  } : barrier ? {
    tone: C.pos,
    text: `The barrier makes every \`my_start\` the same moment, so the maximum, ${r.global}, is the time from the common start until the last process is done. The mean, ${r.mean}, would hide the slowest process, and the run is only over when that one is.`
  } : {
    tone: C.mid,
    text: "Everyone arrives early enough that no wait inside the timed code depends on another process's set-up, so the two versions agree here. Push process 2 later to see them part."
  };
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Timeline of four processes timing the same code: set-up, an optional barrier, the timed work, and the results sent to process 0, with each process's my_elapsed and their maximum.",
    caption: "The bracket under each row runs from that process's `my_start` to its `my_finish`. The timed code is some work, then a send of each result to process 0, which receives all three."
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: 8,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "start the clocks"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(barrier), {
    onClick: () => setBarrier(true)
  }), "after Barrier()"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(!barrier), {
    onClick: () => setBarrier(false)
  }), "without a barrier"), /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      marginLeft: narrow ? 0 : 10
    }
  }, "process 2 arrives at"), DELAYS.map(d => /*#__PURE__*/React.createElement("button", _extends({
    key: d,
    type: "button"
  }, btn(delay === d), {
    onClick: () => setDelay(d)
  }), d))), /*#__PURE__*/React.createElement("div", {
    ref: box
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${RIGHT + 24} ${H + 24}`,
    maxWidth: 660,
    align: "left",
    ariaLabel: `${barrier ? "With" : "Without"} a barrier, process 2 arriving at ${delay}: my_elapsed is ${r.elapsed.join(", ")} for processes 0 to 3, so global_elapsed is ${r.global}.`
  }, /*#__PURE__*/React.createElement("defs", null, hatch("ptb-wait", C.muted)), barrier ? /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("line", {
    x1: x(r.release),
    y1: TOP - 18,
    x2: x(r.release),
    y2: rowY(3) + 12,
    stroke: C.fg,
    strokeWidth: "1",
    strokeDasharray: "5 3"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: x(r.release),
    y: TOP - 21,
    text: "Barrier returns",
    size: FS.meta,
    fill: C.fg,
    anchor: x(r.release) > RIGHT - 60 ? "end" : "middle"
  })) : null, [0, 1, 2, 3].map(q => {
    const y = rowY(q),
      hue = C.T[q];
    return /*#__PURE__*/React.createElement("g", {
      key: q
    }, /*#__PURE__*/React.createElement(Sym, {
      x: LEFT - (narrow ? 8 : 12),
      y: y + 4,
      text: narrow ? `p${q}` : `process ${q}`,
      size: FS.small,
      fill: C.fg,
      anchor: "end"
    }), arrive[q] > 0 ? /*#__PURE__*/React.createElement("line", {
      x1: x(0),
      y1: y,
      x2: x(arrive[q]),
      y2: y,
      stroke: C.muted,
      strokeWidth: "1.4",
      strokeDasharray: "2 3"
    }) : null, r.barrierWait[q] > 0 ? /*#__PURE__*/React.createElement("rect", {
      x: x(arrive[q]),
      y: y - 8,
      width: x(r.start[q]) - x(arrive[q]),
      height: 16,
      fill: "url(#ptb-wait)",
      stroke: C.muted,
      strokeWidth: "1"
    }) : null, /*#__PURE__*/React.createElement("rect", {
      x: x(r.start[q]),
      y: y - 8,
      width: x(r.workEnd[q]) - x(r.start[q]),
      height: 16,
      rx: 3,
      fill: hue,
      opacity: 0.85
    }), q === 0 && r.recvWait > 0 ? /*#__PURE__*/React.createElement("rect", {
      x: x(r.workEnd[0]),
      y: y - 8,
      width: x(r.finish[0]) - x(r.workEnd[0]),
      height: 16,
      fill: "url(#ptb-wait)",
      stroke: C.muted,
      strokeWidth: "1"
    }) : null, q > 0 ? /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("circle", {
      cx: x(r.workEnd[q]),
      cy: y,
      r: 4,
      fill: C.fg
    }), /*#__PURE__*/React.createElement("line", {
      x1: x(r.workEnd[q]),
      y1: y - 8,
      x2: x(r.workEnd[q]),
      y2: rowY(0) + 9,
      stroke: hue,
      strokeWidth: "1.3",
      strokeDasharray: "3 3",
      opacity: 0.9
    })) : null, /*#__PURE__*/React.createElement("line", {
      x1: x(r.start[q]),
      y1: y + 16,
      x2: x(r.finish[q]),
      y2: y + 16,
      stroke: C.muted,
      strokeWidth: "1"
    }), /*#__PURE__*/React.createElement("line", {
      x1: x(r.start[q]),
      y1: y + 12,
      x2: x(r.start[q]),
      y2: y + 20,
      stroke: C.muted,
      strokeWidth: "1"
    }), /*#__PURE__*/React.createElement("line", {
      x1: x(r.finish[q]),
      y1: y + 12,
      x2: x(r.finish[q]),
      y2: y + 20,
      stroke: C.muted,
      strokeWidth: "1"
    }), /*#__PURE__*/React.createElement(Sym, {
      x: (x(r.start[q]) + x(r.finish[q])) / 2,
      y: y + 31,
      text: String(r.elapsed[q]),
      size: FS.meta,
      fill: C.fg,
      anchor: "middle",
      mono: true
    }));
  }), /*#__PURE__*/React.createElement("line", {
    x1: LEFT,
    y1: H,
    x2: RIGHT,
    y2: H,
    stroke: C.muted,
    strokeWidth: "1"
  }), Array.from({
    length: tMax + 1
  }, (_, t) => t).filter(t => t % (narrow ? 2 : 1) === 0).map(t => /*#__PURE__*/React.createElement("g", {
    key: t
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
      ...labelStyle(C),
      display: "flex",
      gap: "6px 14px",
      flexWrap: "wrap",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 5
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: "16",
    height: "10",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("line", {
    x1: "0",
    y1: "5",
    x2: "16",
    y2: "5",
    stroke: C.muted,
    strokeWidth: "1.4",
    strokeDasharray: "2 3"
  })), "set-up, before the timed region"), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 5
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      width: 14,
      height: 10,
      background: C.T[0],
      opacity: 0.85,
      borderRadius: 2,
      display: "inline-block"
    }
  }), "work"), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 5
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: "14",
    height: "10",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("rect", {
    width: "14",
    height: "10",
    fill: "url(#ptb-wait)",
    stroke: C.muted
  })), "waiting"), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 5
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: "10",
    height: "10",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("circle", {
    cx: "5",
    cy: "5",
    r: "4",
    fill: C.fg
  })), "result sent to process 0")), /*#__PURE__*/React.createElement("p", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      fontFamily: MONO,
      overflowX: "auto",
      whiteSpace: "pre"
    }
  }, `global_elapsed = max(${r.elapsed.join(", ")}) = ${r.global}`), /*#__PURE__*/React.createElement("p", {
    key: `${barrier}${delay}`,
    style: {
      margin: 0,
      fontSize: FS.text,
      lineHeight: 1.55,
      borderLeft: `3px solid ${verdict.tone === C.neg ? C.neg : C.border}`,
      padding: "2px 0 2px 12px"
    }
  }, renderCaption(verdict.text)));
}