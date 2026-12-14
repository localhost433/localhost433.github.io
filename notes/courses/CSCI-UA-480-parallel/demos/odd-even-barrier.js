/* AUTO-GENERATED from odd-even-barrier.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, FigureSvg, Sym, btn, labelStyle, useSteps, StepNav, useWidth, StepCaption } from "@course";
import { oddEvenThreads } from "@course/logic";

/* Odd-even transposition sort on one shared array by two threads (note 13, the
   first OpenMP version), with and without the barrier between phases. oddEvenThreads splits each
   phase's compare-swaps in blocks (even phases 2 + 2, odd phases 2 + 1 for eight keys),
   charges each compare-swap one time unit (two for thread 1 at half speed) and applies it
   when it ends. Without the barrier the reversed keys end unsorted at either speed, because
   even at equal speed thread 1 has one compare-swap fewer in every odd phase and drifts
   ahead (tested in _logic.test.js). Steps are the distinct end times. Each compare-swap
   is treated as indivisible, which is kinder than real hardware: two threads touching
   one element at the same moment would be a data race on top of the ordering problem.
   Only what has happened is drawn: a block appears as it starts (pale until it ends),
   a wait as it passes. */

const KEYS = [8, 7, 6, 5, 4, 3, 2, 1];
export default function OddEvenBarrier() {
  const C = useColors();
  const box = React.useRef(null);
  const bw = useWidth(box);
  const narrow = bw < 560;
  const [barrier, setBarrier] = React.useState(false);
  const [slow, setSlow] = React.useState(false);
  const speed = slow ? [1, 2] : [1, 1];
  const run = React.useMemo(() => oddEvenThreads({
    keys: KEYS,
    speed,
    barrier
  }), [barrier, slow]);
  const other = React.useMemo(() => oddEvenThreads({
    keys: KEYS,
    speed,
    barrier: !barrier
  }), [barrier, slow]);
  const times = React.useMemo(() => [0, ...[...new Set(run.events.map(e => e.t1))].sort((a, b) => a - b)], [run]);
  const s = useSteps(times.length);
  const now = times[Math.min(s.i, times.length - 1)];
  const applied = run.events.filter(e => e.t1 <= now);
  const current = run.events.filter(e => e.t1 === now);
  const arr = applied.length ? applied[applied.length - 1].after : KEYS;
  const maxT = Math.max(run.finish, other.finish);
  const W = narrow ? Math.max(280, bw) : 640;
  const L = narrow ? 66 : 74,
    R = W - 10;
  const LANE0 = 6,
    LANE_H = 22,
    GAP = 8;
  const ARR_Y = LANE0 + 2 * (LANE_H + GAP) + 10;
  const CELL = narrow ? 30 : 40;
  const AX = narrow ? 24 : L;
  const H = ARR_Y + CELL + 20;
  const xT = t => L + t / maxT * (R - L);
  const cellX = k => AX + k * (CELL + 4);
  const hot = new Map();
  current.forEach(e => {
    hot.set(e.lo, e.thread);
    hot.set(e.hi, e.thread);
  });
  const tint = (hue, pct) => `color-mix(in srgb, ${hue} ${pct}%, transparent)`;
  const say = e => `phase ${e.phase}: \`a[${e.lo}] = ${e.pair[0]}\` and \`a[${e.hi}] = ${e.pair[1]}\`, ${e.swapped ? "swapped" : "already in order"}.`;
  const capOf = i => {
    const t = times[i],
      cur = run.events.filter(e => e.t1 === t);
    const lines = i === 0 ? [[null, `Eight keys in reverse order. Even phases have four compare-swaps, two per thread; odd phases have three, two for thread 0 and one for thread 1. ${barrier ? "Every thread waits at the end of each phase." : "Nothing makes a thread wait for the other between phases."}`]] : cur.map(e => [e.thread, say(e), `Thread ${e.thread}`]);
    const early = cur.find(e => e.early);
    const note = i === times.length - 1 ? {
      tone: run.sorted ? "pos" : "neg",
      text: `After all eight phases: \`a = ${run.final.join(" ")}\`, ${run.sorted ? "sorted" : "not sorted"}.`
    } : early ? {
      tone: "neg",
      text: `Phase ${early.phase} has started while phase ${early.phase - 1} still has a compare-swap to do.`
    } : null;
    return {
      lines,
      note
    };
  };
  const cap = capOf(Math.min(s.i, times.length - 1));
  const reserve = times.map((_, i) => capOf(i));
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Two threads running odd-even transposition sort on eight shared keys, stepped through time, with or without a barrier between phases.",
    caption: `A block is one compare-swap, labelled with its phase; a dashed outline marks one that began before the previous phase was done.${barrier ? " Grey bars are time spent waiting at the barrier." : ""}`,
    captionKey: `${barrier}`
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "between phases"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(!barrier), {
    onClick: () => {
      setBarrier(false);
      s.set(0);
    }
  }), "no barrier"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(barrier), {
    onClick: () => {
      setBarrier(true);
      s.set(0);
    }
  }), "barrier"), /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      marginLeft: "8px"
    }
  }, "thread 1"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(!slow), {
    onClick: () => {
      setSlow(false);
      s.set(0);
    }
  }), "same speed"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(slow), {
    onClick: () => {
      setSlow(true);
      s.set(0);
    }
  }), "half speed")), /*#__PURE__*/React.createElement("div", {
    ref: box
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${W} ${H}`,
    maxWidth: 680,
    align: "left",
    ariaLabel: `Time ${now}. Array: ${arr.join(", ")}. ${current.map(e => `thread ${e.thread}, ${say(e)}`).join(" ")}`
  }, [0, 1].map(t => {
    const y = LANE0 + t * (LANE_H + GAP);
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
      size: 12,
      fill: C.fg
    }), /*#__PURE__*/React.createElement("line", {
      x1: L,
      y1: y + LANE_H - 0.5,
      x2: R,
      y2: y + LANE_H - 0.5,
      stroke: C.border,
      strokeWidth: "1"
    }), run.waits.filter(w => w.thread === t && w.t0 < now).map((w, k) => /*#__PURE__*/React.createElement("rect", {
      key: "w" + k,
      x: xT(w.t0) + 1,
      y: y + LANE_H / 2 - 3,
      width: Math.max(0, xT(Math.min(now, w.t1)) - xT(w.t0) - 2),
      height: 6,
      fill: C.muted,
      opacity: 0.4
    })), run.events.filter(e => e.thread === t && e.t0 < now && now < e.t1).map((e, k) => /*#__PURE__*/React.createElement("rect", {
      key: "r" + k,
      x: xT(e.t0) + 1,
      y: y,
      width: xT(now) - xT(e.t0) - 1,
      height: LANE_H,
      rx: 3,
      fill: tint(C.T[t], 10)
    })), run.events.filter(e => e.thread === t && e.t1 <= now).map((e, k) => {
      const cur = e.t1 === now;
      return /*#__PURE__*/React.createElement("g", {
        key: k
      }, /*#__PURE__*/React.createElement("rect", {
        x: xT(e.t0) + 1,
        y: y,
        width: xT(e.t1) - xT(e.t0) - 2,
        height: LANE_H,
        rx: 3,
        fill: tint(C.T[t], cur ? 45 : 22),
        stroke: e.early ? C.neg : cur ? C.T[t] : "none",
        strokeWidth: e.early ? 1.4 : 1,
        strokeDasharray: e.early ? "3 2" : undefined
      }), /*#__PURE__*/React.createElement(Sym, {
        x: (xT(e.t0) + xT(e.t1)) / 2,
        y: y + 15,
        text: String(e.phase),
        size: 11,
        fill: C.fg,
        anchor: "middle",
        weight: cur ? 700 : 400,
        mono: true
      }));
    }));
  }), s.i > 0 ? /*#__PURE__*/React.createElement("line", {
    x1: xT(now),
    y1: LANE0 - 4,
    x2: xT(now),
    y2: LANE0 + 2 * (LANE_H + GAP) - GAP + 4,
    stroke: C.fg,
    strokeWidth: "1"
  }) : null, /*#__PURE__*/React.createElement(Sym, {
    x: AX - 10,
    y: ARR_Y + CELL / 2 + 5,
    text: "a",
    size: 13,
    fill: C.muted,
    anchor: "end",
    mono: true
  }), arr.map((v, k) => {
    const h = hot.has(k) ? C.T[hot.get(k)] : null;
    return /*#__PURE__*/React.createElement("g", {
      key: k
    }, /*#__PURE__*/React.createElement("rect", {
      x: cellX(k) + 0.5,
      y: ARR_Y + 0.5,
      width: CELL - 1,
      height: CELL - 1,
      rx: 4,
      fill: h ? tint(h, 16) : "none",
      stroke: h || C.border,
      strokeWidth: h ? 1.5 : 1
    }), /*#__PURE__*/React.createElement(Sym, {
      x: cellX(k) + CELL / 2,
      y: ARR_Y + CELL / 2 + 5,
      text: String(v),
      size: narrow ? 14 : 16,
      fill: C.fg,
      anchor: "middle",
      weight: h ? 700 : 400,
      mono: true
    }), /*#__PURE__*/React.createElement(Sym, {
      x: cellX(k) + CELL / 2,
      y: ARR_Y + CELL + 14,
      text: `[${k}]`,
      size: 10.5,
      fill: C.muted,
      anchor: "middle",
      mono: true
    }));
  }))), /*#__PURE__*/React.createElement(StepCaption, {
    C: C,
    lines: cap.lines,
    note: cap.note,
    reserve: reserve
  }), /*#__PURE__*/React.createElement(StepNav, {
    s: s,
    labels: times.map((t, k) => k === 0 ? "Start" : `time ${t} of ${run.finish}`)
  }));
}