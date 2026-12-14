/* AUTO-GENERATED from histogram-versions.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useColors, Figure, FigureSvg, Sym, useWidth, FS } from "@course";

/* Run-times of the five histogram versions (note 11; the lecture's numbers, from the
   futurechips.org article, measured on a quad-core machine). The unprotected parallel
   for has no time because it gives wrong counts. The figure is drawn whole, with the
   reason for the atomic version's time underneath (it used to sit behind a Predict).
   The axis is logarithmic because 114.89 s would otherwise flatten the three bars near
   4 s. Speedups are 10.36 / t: 0.09, 2.73, 2.34, 2.88, drawn as a column at the right.

   Why the atomic version is slow (the note's prose says it again after the figure):
   each increment is an indivisible read-modify-write on one of 128 counters, and a
   write needs the counter's cache line in the writing core's cache, exclusively, so
   four cores pass the same eight 64-byte lines back and forth. Private counts remove
   almost all the shared writes: 3.8 s with an atomic merge, 4.42 s when one thread
   does the whole merge, 3.60 s when the merge is split by bucket. The dashed line is
   the ideal 10.36 / 4 = 2.59 s. */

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
  const boxW = useWidth(box);
  const narrow = boxW < 560;
  const W = narrow ? Math.max(280, boxW) : 660;
  const L = narrow ? 14 : 200,
    SP = W - 6,
    R = W - (narrow ? 110 : 140);
  const ROW = narrow ? 46 : 30,
    TOP = 34;
  const H = TOP + ROWS.length * ROW + 24;
  const xAt = t => L + Math.log10(t) / Math.log10(200) * (R - L);
  const barY = k => TOP + k * ROW + (narrow ? 18 : 5);
  const BAR = 18;
  const fmt = t => t >= 100 ? t.toFixed(2) : t.toFixed(2).replace(/0$/, "");
  const ideal = SERIAL / 4;
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Run-times of the serial character histogram and four parallel versions on a quad-core machine, with each version's speedup over serial.",
    caption: "Seconds on a logarithmic axis, so equal ratios are equal distances; the dashed line is the ideal 10.36 / 4 = 2.59 s. The atomic version is correct but 11 times slower than one thread, while private counts per thread bring all three merges close to the ideal."
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "Histogram versions, run-times"), /*#__PURE__*/React.createElement("div", {
    ref: box
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${W} ${H}`,
    maxWidth: 700,
    align: "left",
    ariaLabel: ROWS.map(r => `${r.label}: ${r.t == null ? "wrong counts, no time" : `${fmt(r.t)} seconds, speedup ${(SERIAL / r.t).toFixed(2)}`}`).join("; ")
  }, TICKS.map(t => /*#__PURE__*/React.createElement("g", {
    key: t
  }, /*#__PURE__*/React.createElement("line", {
    x1: xAt(t),
    y1: TOP - 4,
    x2: xAt(t),
    y2: H - 24,
    stroke: C.border,
    strokeWidth: "1"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: xAt(t),
    y: H - 8,
    text: String(t),
    size: FS.meta,
    fill: C.muted,
    anchor: "middle",
    mono: true
  }))), /*#__PURE__*/React.createElement(Sym, {
    x: R,
    y: TOP - 14,
    text: "seconds, log scale",
    size: FS.small,
    fill: C.muted,
    anchor: "end"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: SP,
    y: TOP - 14,
    text: "speedup",
    size: FS.small,
    fill: C.muted,
    anchor: "end"
  }), /*#__PURE__*/React.createElement("line", {
    x1: xAt(ideal),
    y1: TOP - 4,
    x2: xAt(ideal),
    y2: H - 24,
    stroke: C.muted,
    strokeWidth: "1.2",
    strokeDasharray: "4 3"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: xAt(ideal),
    y: TOP - 14,
    text: narrow ? "2.59" : "ideal 2.59",
    size: FS.small,
    fill: C.muted,
    anchor: "middle",
    mono: narrow
  }), ROWS.map((r, k) => {
    const y = barY(k);
    const label = /*#__PURE__*/React.createElement("g", null, narrow ? /*#__PURE__*/React.createElement("rect", {
      x: L - 2,
      y: y - 17,
      width: r.label.length * 6.4 + 4,
      height: 16,
      fill: C.bg
    }) : null, /*#__PURE__*/React.createElement(Sym, {
      x: narrow ? L : L - 10,
      y: narrow ? y - 5 : y + 13,
      text: r.label,
      size: FS.small,
      fill: C.fg,
      anchor: narrow ? "start" : "end"
    }));
    if (r.t == null) {
      return /*#__PURE__*/React.createElement("g", {
        key: r.key
      }, label, /*#__PURE__*/React.createElement("rect", {
        x: L,
        y: y,
        width: narrow ? 150 : xAt(SERIAL) - L,
        height: BAR,
        rx: 3,
        fill: "none",
        stroke: C.neg,
        strokeWidth: "1",
        strokeDasharray: "5 4"
      }), /*#__PURE__*/React.createElement(Sym, {
        x: L + 8,
        y: y + 13,
        text: "wrong counts, no time",
        size: FS.small,
        fill: C.muted
      }), /*#__PURE__*/React.createElement(Sym, {
        x: SP,
        y: y + 13,
        text: "\u2013",
        size: FS.small,
        fill: C.muted,
        anchor: "end",
        mono: true
      }));
    }
    const tone = r.key === "st" ? C.mid : r.key === "atomic" ? C.neg : C.pos;
    return /*#__PURE__*/React.createElement("g", {
      key: r.key
    }, label, /*#__PURE__*/React.createElement("rect", {
      x: L,
      y: y,
      width: Math.max(2, xAt(r.t) - L),
      height: BAR,
      rx: 3,
      fill: tone,
      opacity: 0.75
    }), /*#__PURE__*/React.createElement(Sym, {
      x: xAt(r.t) + 6,
      y: y + 13,
      text: `${fmt(r.t)} s`,
      size: FS.small,
      fill: C.fg,
      mono: true
    }), /*#__PURE__*/React.createElement(Sym, {
      x: SP,
      y: y + 13,
      text: r.key === "st" ? "1" : (SERIAL / r.t).toFixed(2),
      size: FS.small,
      fill: C.muted,
      anchor: "end",
      mono: true
    }));
  }))));
}