/* AUTO-GENERATED from loop-schedule.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, FigureSvg, Sym, Predict, btn, labelStyle, useWidth, renderCaption, FS } from "@course";
import { scheduleRun, COST_PROFILES } from "@course/logic";

/* Who runs which iterations under each schedule clause (note 13). 48 iterations
   whose costs follow one of four profiles; scheduleRun places the chunks: block and static
   are fixed before the loop, dynamic and guided go to whichever thread is free first and pay
   GRAB time units per chunk handed out. The top strip is the cost of each iteration,
   coloured by the thread that ran it; the lanes below are each thread's time line on one
   scale for every schedule of the current profile and thread count, so lengths compare
   across schedule buttons. The question (falling cost, 2 threads, guided against static,1)
   is not answered in the note above the figure: guided's first chunk is iterations 0-23,
   876 of the 1176 units, so S = 1.34 against 1.96 (tested in _logic.test.js). Dynamic
   and guided are charged GRAB units each time they hand out a chunk, drawn as a dark
   sliver at the start of the chunk; the dashed line is the ideal, total cost divided by
   the number of threads. It is a model, not a measurement: real overheads depend on
   the run-time system. */

const N = 48;
const GRAB = 0.25;
const PROFILES = [["uniform", "equal"], ["increasing", "rising"], ["decreasing", "falling"], ["irregular", "irregular"]];
const SCHEDULES = [{
  key: "block",
  kind: "block",
  chunk: 1,
  label: "default"
}, {
  key: "s1",
  kind: "static",
  chunk: 1,
  label: "static,1"
}, {
  key: "s4",
  kind: "static",
  chunk: 4,
  label: "static,4"
}, {
  key: "d1",
  kind: "dynamic",
  chunk: 1,
  label: "dynamic,1"
}, {
  key: "d4",
  kind: "dynamic",
  chunk: 4,
  label: "dynamic,4"
}, {
  key: "g",
  kind: "guided",
  chunk: 1,
  label: "guided"
}];
const fmt = x => Number.isInteger(x) ? String(x) : x.toFixed(2).replace(/0$/, "");
export default function LoopSchedule() {
  const C = useColors();
  const box = React.useRef(null);
  const boxW = useWidth(box);
  const narrow = boxW < 560;
  const [answered, setAnswered] = React.useState(false);
  const [prof, setProf] = React.useState("decreasing");
  const [T, setT] = React.useState(2);
  const [sk, setSk] = React.useState("g");
  const cost = React.useMemo(() => COST_PROFILES[prof](N), [prof]);
  const runs = React.useMemo(() => Object.fromEntries(SCHEDULES.map(s => [s.key, scheduleRun({
    cost,
    threads: T,
    kind: s.kind,
    chunk: s.chunk,
    grab: GRAB
  })])), [cost, T]);
  const sched = SCHEDULES.find(s => s.key === sk);
  const r = runs[sk];
  const maxSpan = Math.max(...Object.values(runs).map(x => x.makespan));
  const owner = Array(N).fill(null);
  r.chunks.forEach(c => {
    for (let i = c.start; i <= c.end; i++) owner[i] = c.thread;
  });
  const W = narrow ? Math.max(280, boxW) : 640;
  const L = narrow ? 66 : 74,
    R = W - 10;
  const STRIP_T = 26,
    STRIP_H = 64;
  const LANE0 = STRIP_T + STRIP_H + 50,
    LANE_H = 22,
    LANE_GAP = 8;
  const H = LANE0 + T * (LANE_H + LANE_GAP) + 18;
  const bw = (R - L) / N;
  const maxCost = Math.max(...cost);
  const xT = t => L + t / maxSpan * (R - L);
  const ideal = r.serial / T;
  const choices = [{
    text: "About as fast as static,1, since both end the loop with small chunks.",
    correct: false
  }, {
    text: "Much slower than static,1, since one thread gets the 24 dearest iterations.",
    correct: true
  }, {
    text: "Faster than static,1, since a free thread asks for more and never sits idle.",
    correct: false
  }];
  const busyText = r.busy.map(fmt).join(", ");
  const readout = `\`${sched.label}\`: the last thread is done at ${fmt(r.makespan)} against an ideal ${fmt(ideal)}, so S = ${r.speedup.toFixed(2)}. ` + `Work by thread: ${busyText}; ` + (r.grabs ? `${r.grabs} chunks handed out, ${fmt(r.grabs * GRAB)} units of overhead.` : "assigned before the loop runs, no overhead.");
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Forty-eight loop iterations with a chosen cost profile, assigned to two to four threads by the default, static, dynamic or guided schedule, with each thread's time line.",
    caption: answered ? `Bars are iteration costs, coloured by the thread that ran them. The time lines share one scale across all six schedules, so lengths compare when you switch; a dark sliver is the ${GRAB} units a dynamic or guided thread pays per chunk.` : "The bars are the cost of each iteration: iteration 0 costs 48 units and iteration 47 costs 1. Pick an answer to see the threads.",
    captionKey: answered ? "a" : "q"
  }, /*#__PURE__*/React.createElement(Predict, {
    stem: "The cost of iteration i now falls as i grows, from 48 units down to 1, and two threads share the 48 iterations. How does schedule(guided) do?",
    choices: choices,
    why: "The first chunk is ceil(48/2) = 24 iterations, 0 to 23, and they are the expensive ones: 48 + 47 + ... + 25 = 876 of the 1176 units. Whichever thread takes it is busy for 876 units while the other runs everything else in about 300, so S = 1.34. static,1 deals the iterations alternately and gets S = 1.96. Guided helps when the late iterations are the dear ones; here they are the cheap ones.",
    onReveal: () => {
      setAnswered(true);
      setProf("decreasing");
      setT(2);
      setSk("g");
    }
  }), answered ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "6px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "cost"), PROFILES.map(([k, lab]) => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(prof === k), {
    onClick: () => setProf(k)
  }), lab)), /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      marginLeft: "8px"
    }
  }, "threads"), [2, 3, 4].map(k => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(T === k), {
    onClick: () => setT(k)
  }), String(k)))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "schedule"), SCHEDULES.map(s => /*#__PURE__*/React.createElement("button", _extends({
    key: s.key,
    type: "button"
  }, btn(sk === s.key), {
    onClick: () => setSk(s.key)
  }), s.label)))) : null, /*#__PURE__*/React.createElement("div", {
    ref: box
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${W} ${answered ? H : LANE0 - 22}`,
    maxWidth: 680,
    align: "left",
    ariaLabel: answered ? `${sched.label} schedule, ${T} threads, ${prof} cost: ${r.chunks.map(c => `iterations ${c.start} to ${c.end} on thread ${c.thread}`).join("; ")}. Last thread finishes at ${fmt(r.makespan)}, speedup ${r.speedup.toFixed(2)}.` : `Cost of each of 48 iterations, falling from 48 to 1.`
  }, /*#__PURE__*/React.createElement(Sym, {
    x: L,
    y: 14,
    text: "cost of iteration i",
    size: 11.5,
    fill: C.muted
  }), cost.map((c, i) => {
    const h = c / maxCost * STRIP_H;
    const o = answered ? owner[i] : null;
    return /*#__PURE__*/React.createElement("rect", {
      key: i,
      x: L + i * bw + 0.5,
      y: STRIP_T + STRIP_H - h,
      width: Math.max(1, bw - 1),
      height: h,
      fill: o == null ? C.muted : C.T[o],
      opacity: o == null ? 0.45 : 0.9
    });
  }), /*#__PURE__*/React.createElement("line", {
    x1: L,
    y1: STRIP_T + STRIP_H + 0.5,
    x2: R,
    y2: STRIP_T + STRIP_H + 0.5,
    stroke: C.border
  }), /*#__PURE__*/React.createElement(Sym, {
    x: L,
    y: STRIP_T + STRIP_H + 15,
    text: "i = 0",
    size: 11,
    fill: C.muted
  }), /*#__PURE__*/React.createElement(Sym, {
    x: R,
    y: STRIP_T + STRIP_H + 15,
    text: "47",
    size: 11,
    fill: C.muted,
    anchor: "end"
  }), answered ? /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement(Sym, {
    x: L,
    y: LANE0 - 10,
    text: "time on each thread",
    size: 11.5,
    fill: C.muted
  }), /*#__PURE__*/React.createElement("line", {
    x1: xT(ideal),
    y1: LANE0 - 4,
    x2: xT(ideal),
    y2: LANE0 + T * (LANE_H + LANE_GAP) - LANE_GAP + 4,
    stroke: C.fg,
    strokeWidth: "1.2",
    strokeDasharray: "4 3"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: xT(ideal) + 4,
    y: LANE0 + T * (LANE_H + LANE_GAP) + 10,
    text: "ideal",
    size: 11,
    fill: C.muted
  }), Array.from({
    length: T
  }, (_, t) => {
    const y = LANE0 + t * (LANE_H + LANE_GAP);
    return /*#__PURE__*/React.createElement("g", {
      key: t
    }, /*#__PURE__*/React.createElement("circle", {
      cx: 8,
      cy: y + LANE_H / 2,
      r: 4,
      fill: C.T[t]
    }), /*#__PURE__*/React.createElement(Sym, {
      x: 18,
      y: y + 15,
      text: `thread ${t}`,
      size: narrow ? 11 : 12,
      fill: C.fg
    }), /*#__PURE__*/React.createElement("line", {
      x1: L,
      y1: y + LANE_H - 0.5,
      x2: R,
      y2: y + LANE_H - 0.5,
      stroke: C.border,
      strokeWidth: "1"
    }), r.chunks.filter(c => c.thread === t).map((c, k) => /*#__PURE__*/React.createElement("g", {
      key: k
    }, /*#__PURE__*/React.createElement("rect", {
      x: xT(c.t0),
      y: y,
      width: Math.max(0.6, xT(c.t1) - xT(c.t0)),
      height: LANE_H,
      fill: C.T[t],
      opacity: 0.8,
      stroke: C.bg,
      strokeWidth: "0.6"
    }), c.over > 0 ? /*#__PURE__*/React.createElement("rect", {
      x: xT(c.t0),
      y: y,
      width: Math.max(0.8, xT(c.t0 + c.over) - xT(c.t0)),
      height: LANE_H,
      fill: C.ink,
      opacity: 0.75
    }) : null, xT(c.t1) - xT(c.t0) > (narrow ? 40 : 46) ? /*#__PURE__*/React.createElement(Sym, {
      x: (xT(c.t0) + xT(c.t1)) / 2,
      y: y + 15,
      text: c.start === c.end ? `${c.start}` : `${c.start}-${c.end}`,
      size: 10.5,
      fill: C.ink,
      anchor: "middle",
      mono: true
    }) : null)));
  })) : null)), answered ? /*#__PURE__*/React.createElement("div", {
    style: {
      borderLeft: `3px solid ${C.border}`,
      padding: "2px 0 2px 12px",
      fontSize: FS.text,
      lineHeight: 1.5
    }
  }, renderCaption(readout)) : null);
}