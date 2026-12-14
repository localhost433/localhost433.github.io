/* AUTO-GENERATED from histogram-local-arrays.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, useWidth, Figure, FigureSvg, Box, Arrow, Sym, Lines, port, FS } from "@course";

/* The histogram's alternative partition (note 04).
   The textbook drawing stacks two rows of loc_bin_cts boxes offset from each other and lets
   one arrow pass behind a box, so which counter feeds which global bin takes a
   while to read. Redrawn with the two threads side by side, each in its own
   colour, so the only lines that cross are the ones that should: each thread's
   count for bin b-1 and bin b going to the one shared counter for that bin. The shared
   counters are plain boxes (the accent would read as thread 0's blue). The book's three
   ways to do the final additions are in the note's prose after the tree figure. */

export default function HistogramLocalArrays() {
  const C = useColors();
  const wrap = React.useRef(null);
  const narrow = useWidth(wrap) < 560;
  const bw = 158,
    bh = 32;
  const d = [{
    x: 30,
    y: 36,
    w: 128,
    h: bh,
    t: "data[i-1]"
  }, {
    x: 180,
    y: 36,
    w: 128,
    h: bh,
    t: "data[i]"
  }, {
    x: 380,
    y: 36,
    w: 128,
    h: bh,
    t: "data[i+1]"
  }, {
    x: 530,
    y: 36,
    w: 128,
    h: bh,
    t: "data[i+2]"
  }];
  const l = [{
    x: 14,
    y: 120,
    w: bw,
    h: bh,
    t: "loc_bin_cts[b-1]++",
    tone: "t0"
  }, {
    x: 182,
    y: 120,
    w: bw,
    h: bh,
    t: "loc_bin_cts[b]++",
    tone: "t0"
  }, {
    x: 364,
    y: 120,
    w: bw,
    h: bh,
    t: "loc_bin_cts[b-1]++",
    tone: "t1"
  }, {
    x: 532,
    y: 120,
    w: bw,
    h: bh,
    t: "loc_bin_cts[b]++",
    tone: "t1"
  }];
  const g = [{
    x: 162,
    y: 226,
    w: 176,
    h: 34,
    t: "bin_counts[b-1] +="
  }, {
    x: 358,
    y: 226,
    w: 176,
    h: 34,
    t: "bin_counts[b] +="
  }];
  const top = (n, dx = 0) => [n.x + n.w / 2 + dx, n.y];
  const bot = (n, dx = 0) => [n.x + n.w / 2 + dx, n.y + n.h];
  const ARIA = "Thread 0 owns data[i-1] and data[i], both of which increment thread 0's loc_bin_cts[b-1]; thread 0 also has loc_bin_cts[b]. Thread 1 owns data[i+1], which increments its loc_bin_cts[b-1], and data[i+2], which increments its loc_bin_cts[b]. Each thread's b-1 counter adds into bin_counts[b-1] and each thread's b counter adds into bin_counts[b].";

  // Narrow: the two threads stacked around the shared counts (thread 0 above, thread 1 below),
  // two columns of 144 for bin b-1 and bin b, in a 296-wide viewBox so text draws at full size.
  const nb = (x, y, t, tone) => ({
    x,
    y,
    w: 144,
    h: 30,
    t,
    tone
  });
  const nd = [nb(0, 22, "data[i-1]", "t0"), nb(152, 22, "data[i]", "t0"), nb(0, 328, "data[i+1]", "t1"), nb(152, 328, "data[i+2]", "t1")];
  const nl = [nb(0, 100, "loc_bin_cts[b-1]++", "t0"), nb(152, 100, "loc_bin_cts[b]++", "t0"), nb(0, 252, "loc_bin_cts[b-1]++", "t1"), nb(152, 252, "loc_bin_cts[b]++", "t1")];
  const ng = [nb(0, 176, "bin_counts[b-1] +=", "plain"), nb(152, 176, "bin_counts[b] +=", "plain")];
  const narrowSvg = /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: "0 0 296 384",
    maxWidth: 400,
    ariaLabel: ARIA
  }, /*#__PURE__*/React.createElement(Sym, {
    x: 0,
    y: 13,
    text: "thread 0",
    size: FS.small,
    fill: C.fg,
    weight: 600
  }), /*#__PURE__*/React.createElement("rect", {
    x: 62,
    y: 4,
    width: 10,
    height: 10,
    rx: 2,
    fill: C.T[0]
  }), /*#__PURE__*/React.createElement(Sym, {
    x: 0,
    y: 378,
    text: "thread 1",
    size: FS.small,
    fill: C.fg,
    weight: 600
  }), /*#__PURE__*/React.createElement("rect", {
    x: 62,
    y: 369,
    width: 10,
    height: 10,
    rx: 2,
    fill: C.T[1]
  }), nd.map((n, i) => /*#__PURE__*/React.createElement(Box, _extends({
    key: "d" + i
  }, n, {
    C: C,
    lines: [{
      t: n.t,
      mono: true
    }]
  }))), nl.map((n, i) => /*#__PURE__*/React.createElement(Box, _extends({
    key: "l" + i
  }, n, {
    C: C,
    lines: [{
      t: n.t,
      mono: true,
      size: FS.small
    }]
  }))), ng.map((n, i) => /*#__PURE__*/React.createElement(Box, _extends({
    key: "g" + i
  }, n, {
    C: C,
    tone: "plain",
    lines: [{
      t: n.t,
      mono: true,
      size: FS.small
    }]
  }))), /*#__PURE__*/React.createElement(Arrow, {
    from: bot(nd[0]),
    to: top(nl[0], -24),
    C: C,
    tone: "t0"
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: bot(nd[1]),
    to: top(nl[0], 24),
    C: C,
    tone: "t0"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: nl[1].x + 72,
    y: 86,
    text: "\u2026",
    size: 13,
    fill: C.muted,
    anchor: "middle"
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: [nl[1].x + 72, 92],
    to: top(nl[1]),
    C: C,
    tone: "t0",
    dash: "3 3"
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: top(nd[2]),
    to: bot(nl[2]),
    C: C,
    tone: "t1"
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: top(nd[3]),
    to: bot(nl[3]),
    C: C,
    tone: "t1"
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: bot(nl[0]),
    to: top(ng[0]),
    C: C,
    tone: "t0"
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: bot(nl[1]),
    to: top(ng[1]),
    C: C,
    tone: "t0"
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: top(nl[2]),
    to: bot(ng[0]),
    C: C,
    tone: "t1"
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: top(nl[3]),
    to: bot(ng[1]),
    C: C,
    tone: "t1"
  }));
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Alternative partition of the histogram: each thread increments its own local array of bin counts, and each global bin count receives one addition from each thread.",
    caption: "Each thread counts its own elements into a private `loc_bin_cts`, so `data[i-1]` and `data[i]` landing in one bin is no longer contention: only thread 0 touches that counter. The shared `bin_counts` is touched only at the end, once per thread per bin."
  }, /*#__PURE__*/React.createElement("div", {
    ref: wrap
  }, narrow ? narrowSvg : /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: "-70 0 770 290",
    maxWidth: 720,
    ariaLabel: ARIA
  }, /*#__PURE__*/React.createElement("line", {
    x1: 350,
    y1: 6,
    x2: 350,
    y2: 170,
    stroke: C.border,
    strokeWidth: "1.2",
    strokeDasharray: "4 3"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: 14,
    y: 18,
    text: "thread 0",
    size: 12.5,
    fill: C.fg,
    weight: 600
  }), /*#__PURE__*/React.createElement("rect", {
    x: 80,
    y: 9,
    width: 11,
    height: 11,
    rx: 2,
    fill: C.T[0]
  }), /*#__PURE__*/React.createElement(Sym, {
    x: 364,
    y: 18,
    text: "thread 1",
    size: 12.5,
    fill: C.fg,
    weight: 600
  }), /*#__PURE__*/React.createElement("rect", {
    x: 430,
    y: 9,
    width: 11,
    height: 11,
    rx: 2,
    fill: C.T[1]
  }), /*#__PURE__*/React.createElement(Sym, {
    x: 8,
    y: 57,
    text: "\u2026",
    size: 14,
    fill: C.muted
  }), /*#__PURE__*/React.createElement(Sym, {
    x: 680,
    y: 57,
    text: "\u2026",
    size: 14,
    fill: C.muted
  }), d.map((n, i) => /*#__PURE__*/React.createElement(Box, _extends({
    key: i
  }, n, {
    C: C,
    tone: i < 2 ? "t0" : "t1",
    lines: [{
      t: n.t,
      mono: true
    }]
  }))), l.map((n, i) => /*#__PURE__*/React.createElement(Box, _extends({
    key: i
  }, n, {
    C: C,
    lines: [{
      t: n.t,
      mono: true,
      size: 12.5
    }]
  }))), g.map((n, i) => /*#__PURE__*/React.createElement(Box, _extends({
    key: i
  }, n, {
    C: C,
    lines: [{
      t: n.t,
      mono: true
    }]
  }))), /*#__PURE__*/React.createElement(Arrow, {
    from: bot(d[0]),
    to: top(l[0], -24),
    C: C,
    tone: "t0"
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: bot(d[1]),
    to: top(l[0], 24),
    C: C,
    tone: "t0"
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: [l[1].x + l[1].w / 2, 92],
    to: top(l[1]),
    C: C,
    tone: "t0",
    dash: "3 3"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: l[1].x + l[1].w / 2,
    y: 88,
    text: "\u2026",
    size: 13,
    fill: C.muted,
    anchor: "middle"
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: bot(d[2]),
    to: top(l[2]),
    C: C,
    tone: "t1"
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: bot(d[3]),
    to: top(l[3]),
    C: C,
    tone: "t1"
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: bot(l[0]),
    to: top(g[0], -40),
    C: C,
    tone: "t0"
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: bot(l[1]),
    to: top(g[1], -40),
    C: C,
    tone: "t0"
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: bot(l[2]),
    to: top(g[0], 40),
    C: C,
    tone: "t1"
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: bot(l[3]),
    to: top(g[1], 40),
    C: C,
    tone: "t1"
  }), /*#__PURE__*/React.createElement(Lines, {
    x: -66,
    y: 56,
    lines: ["Find_bin"],
    size: 12.5,
    fill: C.muted,
    mono: true
  }), /*#__PURE__*/React.createElement(Lines, {
    x: -66,
    y: 133,
    lines: ["private", "counts"],
    size: 12.5,
    fill: C.muted,
    lh: 1.25
  }), /*#__PURE__*/React.createElement(Lines, {
    x: -66,
    y: 239,
    lines: ["shared", "counts"],
    size: 12.5,
    fill: C.muted,
    lh: 1.25
  }))));
}