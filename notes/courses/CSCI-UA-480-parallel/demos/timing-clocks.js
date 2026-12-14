/* AUTO-GENERATED from timing-clocks.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, useWidth, Figure, FigureSvg, Sym, MONO, FS, btn, readoutStyle, labelStyle } from "@course";
import { timingRun } from "@course/logic";

/* Three clocks on one threaded region (note 06).
   Each thread runs 2 s of its own code and 0.25 s in the kernel, on its own core.
   Toggle a 1.5 s wait on thread B (blocked on a message, asleep, off the CPU). The
   readout is what a stopwatch, `time prog` and clock() would each report. The gap
   between them: clock() adds the threads' CPU time together, so it grows with the
   thread count while the stopwatch does not, and it never sees time spent waiting.
   The readout sits beside the timeline (below it on a phone); the note's prose after
   the figure draws the conclusion (reported run-times are wall-clock times). */

const ROW = 28,
  TOP = 24;
const USER = 2,
  SYS = 0.25,
  WAIT = 1.5;
export default function TimingClocks() {
  const C = useColors();
  const [threads, setThreads] = React.useState(4);
  const box = React.useRef(null);
  // a phone gets a shorter second, so the labels keep their size instead of shrinking
  const narrow = useWidth(box) < 520;
  const [X0, PX] = narrow ? [30, 62] : [70, 96];
  const [waits, setWaits] = React.useState(false);
  const r = timingRun({
    threads,
    user: USER,
    sys: SYS,
    wait: waits ? [0, WAIT] : []
  });
  const W = X0 + 4 * PX + (narrow ? 14 : 24);
  const H = TOP + threads * ROW + 40;
  const f = v => v.toFixed(2);
  return /*#__PURE__*/React.createElement(Figure, {
    title: "A timeline of several threads, each running its own code and some kernel time, with an optional wait on one thread, and the times a stopwatch, the time command and clock() would report for it.",
    caption: "Add threads and `clock()` climbs while the stopwatch stays put: it adds up the CPU time of every thread. Turn on the wait and the stopwatch moves while `clock()` does not, because a blocked thread is asleep and uses no CPU."
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "8px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "threads"), [1, 2, 4].map(n => /*#__PURE__*/React.createElement("button", _extends({
    key: n,
    type: "button"
  }, btn(threads === n), {
    onClick: () => setThreads(n)
  }), n)), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(waits, threads < 2), {
    disabled: threads < 2,
    onClick: () => setWaits(w => !w)
  }), "thread B waits for a message")), /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "10px 24px",
      alignItems: "flex-end"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: `1 1 ${W - 60}px`,
      maxWidth: W,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${W} ${H}`,
    maxWidth: W,
    align: "left",
    ariaLabel: `${threads} threads. ${r.threads.map((t, i) => `Thread ${"ABCD"[i]}: ${t.user} s user, ${t.sys} s sys${t.wait ? `, ${t.wait} s waiting` : ""}`).join("; ")}. Wall clock ${f(r.real)} s, clock() ${f(r.clock)} s.`
  }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("pattern", {
    id: "tcsys",
    width: "5",
    height: "5",
    patternUnits: "userSpaceOnUse",
    patternTransform: "rotate(45)"
  }, /*#__PURE__*/React.createElement("rect", {
    width: "5",
    height: "5",
    fill: C.bg
  }), /*#__PURE__*/React.createElement("line", {
    x1: "0",
    y1: "0",
    x2: "0",
    y2: "5",
    stroke: C.muted,
    strokeWidth: "2"
  }))), [0, 1, 2, 3, 4].map(s => /*#__PURE__*/React.createElement("g", {
    key: s
  }, /*#__PURE__*/React.createElement("line", {
    x1: X0 + s * PX,
    y1: TOP - 6,
    x2: X0 + s * PX,
    y2: TOP + threads * ROW,
    stroke: C.border,
    strokeWidth: "1"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: X0 + s * PX,
    y: TOP + threads * ROW + 14,
    text: `${s} s`,
    size: FS.meta,
    fill: C.muted,
    anchor: "middle"
  }))), r.threads.map((t, i) => {
    const y = TOP + i * ROW;
    // user work, split around the wait: the thread blocks halfway through
    const half = t.wait ? USER / 2 : USER;
    const segs = [{
      x: 0,
      w: half,
      kind: "user"
    }, ...(t.wait ? [{
      x: half,
      w: t.wait,
      kind: "wait"
    }, {
      x: half + t.wait,
      w: USER - half,
      kind: "user"
    }] : []), {
      x: t.user + t.wait,
      w: t.sys,
      kind: "sys"
    }];
    return /*#__PURE__*/React.createElement("g", {
      key: i
    }, /*#__PURE__*/React.createElement(Sym, {
      x: X0 - (narrow ? 8 : 10),
      y: y + 14,
      text: narrow ? "ABCD"[i] : `thread ${"ABCD"[i]}`,
      size: 12,
      fill: C.fg,
      anchor: "end"
    }), segs.map((s, k) => s.kind === "user" ? /*#__PURE__*/React.createElement("rect", {
      key: k,
      x: X0 + s.x * PX,
      y: y + 3,
      width: s.w * PX,
      height: ROW - 10,
      rx: 2,
      fill: C.T[i],
      opacity: 0.85
    }) : s.kind === "sys" ? /*#__PURE__*/React.createElement("rect", {
      key: k,
      x: X0 + s.x * PX,
      y: y + 3,
      width: s.w * PX,
      height: ROW - 10,
      fill: "url(#tcsys)",
      stroke: C.muted,
      strokeWidth: "1"
    }) : /*#__PURE__*/React.createElement("g", {
      key: k
    }, /*#__PURE__*/React.createElement("line", {
      x1: X0 + s.x * PX,
      y1: y + 3 + (ROW - 10) / 2,
      x2: X0 + (s.x + s.w) * PX,
      y2: y + 3 + (ROW - 10) / 2,
      stroke: C.muted,
      strokeWidth: "1.4",
      strokeDasharray: "3 3"
    }), /*#__PURE__*/React.createElement(Sym, {
      x: X0 + (s.x + s.w / 2) * PX,
      y: y + 26,
      text: "asleep, waiting",
      size: FS.meta,
      fill: C.muted,
      anchor: "middle"
    }))));
  }), /*#__PURE__*/React.createElement("line", {
    x1: X0 + r.real * PX,
    y1: TOP - 12,
    x2: X0 + r.real * PX,
    y2: TOP + threads * ROW,
    stroke: C.fg,
    strokeWidth: "1.4",
    strokeDasharray: "6 3"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: X0 + r.real * PX,
    y: TOP - 15,
    text: "last thread done",
    size: 11,
    fill: C.fg,
    anchor: narrow && r.real > 3 ? "end" : "middle"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: X0,
    y: TOP + threads * ROW + 30,
    text: "start (after a barrier)",
    size: 11,
    fill: C.muted
  }))), /*#__PURE__*/React.createElement("p", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      whiteSpace: "pre",
      fontFamily: MONO,
      flex: "0 0 auto"
    }
  }, `stopwatch        ${f(r.real)} s\ntime prog: real  ${f(r.real)} s\n           user  ${f(r.user)} s\n           sys   ${f(r.sys)} s\nclock()          ${f(r.clock)} s`)), /*#__PURE__*/React.createElement("div", {
    style: {
      ...labelStyle(C),
      display: "flex",
      gap: "14px",
      flexWrap: "wrap",
      alignItems: "center"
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
  }), "user CPU time"), /*#__PURE__*/React.createElement("span", {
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
    fill: "url(#tcsys)",
    stroke: C.muted
  })), "system CPU time"), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 5
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: "16",
    height: "12",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("line", {
    x1: "0",
    y1: "6",
    x2: "16",
    y2: "6",
    stroke: C.muted,
    strokeWidth: "1.4",
    strokeDasharray: "3 3"
  })), "blocked, no CPU")));
}