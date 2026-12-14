/* AUTO-GENERATED from histogram-first-partition.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, useWidth, Figure, FigureSvg, Box, Arrow, Sym, Lines, port, FS, MONO } from "@course";

/* The histogram's first partition (note 04): one
   Find_bin task per data element, one increment task per bin. Redrawn with the
   contended bin marked, because the figure's point is carried entirely by two
   arrows meeting at one box, and that is easy to miss in a plain drawing. The caption
   leaves the task definitions to the note's prose just above it. */

export default function HistogramFirstPartition() {
  const C = useColors();
  const wrap = React.useRef(null);
  const narrow = useWidth(wrap) < 560;
  // narrow: 300 units wide, labels above their rows, so everything draws at full size on a phone
  const [d0, d1, d2, b0, b1] = narrow ? [{
    x: 0,
    y: 24,
    w: 96,
    h: 32
  }, {
    x: 102,
    y: 24,
    w: 96,
    h: 32
  }, {
    x: 204,
    y: 24,
    w: 96,
    h: 32
  }, {
    x: 0,
    y: 112,
    w: 150,
    h: 34
  }, {
    x: 158,
    y: 112,
    w: 142,
    h: 34
  }] : [{
    x: 150,
    y: 24,
    w: 116,
    h: 32
  }, {
    x: 286,
    y: 24,
    w: 104,
    h: 32
  }, {
    x: 410,
    y: 24,
    w: 116,
    h: 32
  }, {
    x: 150,
    y: 118,
    w: 190,
    h: 34
  }, {
    x: 360,
    y: 118,
    w: 166,
    h: 34
  }];
  const at = (n, dx) => [n.x + n.w / 2 + dx, n.y];
  return /*#__PURE__*/React.createElement(Figure, {
    title: "First partition of the histogram: Find_bin tasks for data elements i minus 1, i and i plus 1, with the first two both sending an increment to bin counts b minus 1.",
    caption: "`data[i-1]` and `data[i]` both land in bin `b-1`, so two tasks update one counter: `bin_counts[b-1]++` is a critical section, and with many elements per bin the increments serialize. With the lecture's 20 values, bins 0 and 4 each take 6 increments from 6 different tasks."
  }, /*#__PURE__*/React.createElement("div", {
    ref: wrap
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: narrow ? "0 0 300 176" : "0 0 560 200",
    maxWidth: 560,
    ariaLabel: "Top row, Find_bin: data[i-1], data[i], data[i+1]. Bottom row, increment bin_counts: bin_counts[b-1]++ receives arrows from data[i-1] and data[i] and is marked as contended; bin_counts[b]++ receives an arrow from data[i+1]."
  }, narrow ? /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement(Sym, {
    x: 0,
    y: 14,
    text: "Find_bin",
    size: FS.small,
    fill: C.muted,
    mono: true
  })) : /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement(Sym, {
    x: 0,
    y: 45,
    text: "Find_bin",
    size: 13,
    fill: C.fg,
    mono: true
  }), /*#__PURE__*/React.createElement(Lines, {
    x: 0,
    y: 131,
    lines: ["Increment", "bin_counts"],
    size: 13,
    fill: C.fg,
    lh: 1.3,
    mono: true
  }), /*#__PURE__*/React.createElement(Sym, {
    x: 128,
    y: 45,
    text: "\u2026",
    size: 14,
    fill: C.muted
  }), /*#__PURE__*/React.createElement(Sym, {
    x: 536,
    y: 45,
    text: "\u2026",
    size: 14,
    fill: C.muted
  }), /*#__PURE__*/React.createElement(Sym, {
    x: 128,
    y: 140,
    text: "\u2026",
    size: 14,
    fill: C.muted
  }), /*#__PURE__*/React.createElement(Sym, {
    x: 536,
    y: 140,
    text: "\u2026",
    size: 14,
    fill: C.muted
  })), /*#__PURE__*/React.createElement(Box, _extends({}, d0, {
    C: C,
    lines: [{
      t: "data[i-1]",
      mono: true
    }]
  })), /*#__PURE__*/React.createElement(Box, _extends({}, d1, {
    C: C,
    lines: [{
      t: "data[i]",
      mono: true
    }]
  })), /*#__PURE__*/React.createElement(Box, _extends({}, d2, {
    C: C,
    lines: [{
      t: "data[i+1]",
      mono: true
    }]
  })), /*#__PURE__*/React.createElement(Box, _extends({}, b0, {
    C: C,
    tone: "neg",
    lines: [{
      t: "bin_counts[b-1]++",
      mono: true
    }]
  })), /*#__PURE__*/React.createElement(Box, _extends({}, b1, {
    C: C,
    lines: [{
      t: "bin_counts[b]++",
      mono: true
    }]
  })), /*#__PURE__*/React.createElement(Arrow, {
    from: port(d0, "bottom"),
    to: at(b0, -30),
    C: C,
    tone: "neg"
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: port(d1, "bottom"),
    to: at(b0, 30),
    C: C,
    tone: "neg"
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: port(d2, "bottom"),
    to: port(b1, "top"),
    C: C
  }), narrow ? /*#__PURE__*/React.createElement("text", {
    x: 0,
    y: 102,
    fontFamily: MONO,
    fontSize: FS.small,
    fill: C.muted,
    stroke: C.bg,
    strokeWidth: "5",
    strokeLinejoin: "round",
    paintOrder: "stroke"
  }, "Increment bin_counts") : null, /*#__PURE__*/React.createElement(Lines, {
    x: b0.x + b0.w / 2,
    y: narrow ? 168 : 176,
    anchor: "middle",
    size: 12,
    fill: C.muted,
    lines: ["two tasks, one counter"]
  }))));
}