/* AUTO-GENERATED from histogram-versions.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useColors, Figure, FigureSvg, Sym, Predict, readoutStyle, useWidth } from "@course";

/* Run-times of the five histogram versions (note 11; the lecture's numbers, from the
   futurechips.org article, measured on a quad-core machine). The unprotected parallel
   for has no time because it gives wrong counts. Until the reader commits to a guess
   about the atomic version, only the serial bar and the wrong-answer row are drawn.
   The axis is logarithmic because 114.89 s would otherwise flatten the three bars near
   4 s. Speedups are 10.36 / t: 0.09, 2.73, 2.34, 2.88. */

const SERIAL = 10.36;
const ROWS = [{
  key: "st",
  label: "serial",
  t: SERIAL
}, {
  key: "race",
  label: "parallel for, no protection",
  t: null
}, {
  key: "atomic",
  label: "atomic on every increment",
  t: 114.89
}, {
  key: "mt3",
  label: "local counts, atomic merge",
  t: 3.8
}, {
  key: "single",
  label: "local counts, single merge",
  t: 4.42
}, {
  key: "for",
  label: "local counts, for merge",
  t: 3.6
}];
const TICKS = [1, 2, 5, 10, 20, 50, 100, 200];
export default function HistogramVersions() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [answered, setAnswered] = React.useState(false);
  const shown = answered ? ROWS : ROWS.slice(0, 2);
  const W = narrow ? 400 : 660;
  const L = narrow ? 14 : 220,
    R = W - (narrow ? 70 : 90);
  const ROW = narrow ? 50 : 34,
    TOP = 34;
  const H = TOP + ROWS.length * ROW + 30;
  const xAt = t => L + Math.log10(t) / Math.log10(200) * (R - L);
  const barY = k => TOP + k * ROW + (narrow ? 18 : 6);
  const fmt = t => t >= 100 ? t.toFixed(2) : t.toFixed(2).replace(/0$/, "");
  const choices = [{
    text: "About 2.6 s: four threads share the work and the atomic adds little.",
    correct: false
  }, {
    text: "About 10 s: the atomic serializes the updates, so it matches one thread.",
    correct: false
  }, {
    text: "Over 100 s: every increment fights for the same few cache lines.",
    correct: true
  }];
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Run-times of the serial character histogram and four parallel versions on a quad-core machine, drawn after a prediction about the atomic version.",
    caption: answered ? "Seconds on a logarithmic axis, so equal ratios are equal distances. Atomic increments are correct but 11 times slower than one thread. Giving each thread private counts removes almost all the shared writes: 3.8 s with an atomic merge, 4.42 s when one thread does the whole merge, and 3.60 s when the merge itself is split by bucket. None reaches the ideal 10.36 / 4 = 2.59 s, marked by the dashed line." : "Only the serial run and the unprotected version are drawn. Pick an answer to see the other four.",
    captionKey: answered ? "a" : "q"
  }, /*#__PURE__*/React.createElement(Predict, {
    stem: "Adding #pragma omp atomic before histogram[read_character]++ makes the four-thread version count correctly. The serial program takes 10.36 s. How long does the atomic version take?",
    choices: choices,
    why: "114.89 s. Each of the millions of increments is now an indivisible read-modify-write on one of 128 counters, and a write needs the counter's cache line in the writing core's cache, exclusively. Four cores pass the same eight lines back and forth, so they spend their time on coherence traffic instead of counting.",
    onReveal: () => setAnswered(true)
  }), /*#__PURE__*/React.createElement("div", {
    ref: box
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${W} ${H}`,
    maxWidth: narrow ? 420 : 700,
    align: "left",
    ariaLabel: shown.map(r => `${r.label}: ${r.t == null ? "wrong counts, no time" : `${fmt(r.t)} seconds`}`).join("; ")
  }, TICKS.map(t => /*#__PURE__*/React.createElement("g", {
    key: t
  }, /*#__PURE__*/React.createElement("line", {
    x1: xAt(t),
    y1: TOP - 6,
    x2: xAt(t),
    y2: H - 30,
    stroke: C.border,
    strokeWidth: "1"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: xAt(t),
    y: H - 14,
    text: String(t),
    size: 11,
    fill: C.muted,
    anchor: "middle"
  }))), /*#__PURE__*/React.createElement(Sym, {
    x: narrow ? L : R,
    y: TOP - 14,
    text: "seconds, log scale",
    size: 11,
    fill: C.muted,
    anchor: narrow ? "start" : "end"
  }), answered ? /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("line", {
    x1: xAt(SERIAL / 4),
    y1: TOP - 6,
    x2: xAt(SERIAL / 4),
    y2: H - 30,
    stroke: C.fg,
    strokeWidth: "1.4",
    strokeDasharray: "4 3"
  })) : null, shown.map((r, k) => {
    const y = barY(k);
    const label = /*#__PURE__*/React.createElement(Sym, {
      x: narrow ? L : L - 10,
      y: narrow ? y - 5 : y + 15,
      text: r.label,
      size: 12,
      fill: C.fg,
      anchor: narrow ? "start" : "end"
    });
    if (r.t == null) {
      return /*#__PURE__*/React.createElement("g", {
        key: r.key
      }, label, /*#__PURE__*/React.createElement("rect", {
        x: L,
        y: y,
        width: xAt(SERIAL) - L,
        height: 20,
        rx: 3,
        fill: "none",
        stroke: C.neg,
        strokeWidth: "1.4",
        strokeDasharray: "5 4"
      }), /*#__PURE__*/React.createElement(Sym, {
        x: L + 8,
        y: y + 14,
        text: "wrong counts, no time",
        size: 11.5,
        fill: C.fg
      }));
    }
    const tone = r.key === "st" ? C.mid : r.key === "atomic" ? C.neg : C.pos;
    return /*#__PURE__*/React.createElement("g", {
      key: r.key
    }, label, /*#__PURE__*/React.createElement("rect", {
      x: L,
      y: y,
      width: Math.max(2, xAt(r.t) - L),
      height: 20,
      rx: 3,
      fill: tone,
      opacity: 0.85
    }), /*#__PURE__*/React.createElement(Sym, {
      x: xAt(r.t) + 6,
      y: y + 14,
      text: `${fmt(r.t)} s`,
      size: 12,
      fill: C.fg,
      mono: true
    }));
  }))), answered ? /*#__PURE__*/React.createElement("div", {
    style: readoutStyle(C)
  }, "speedup over serial: atomic ", (SERIAL / 114.89).toFixed(2), ", atomic merge ", (SERIAL / 3.8).toFixed(2), ", single merge ", (SERIAL / 4.42).toFixed(2), ", for merge ", (SERIAL / 3.6).toFixed(2)) : null);
}