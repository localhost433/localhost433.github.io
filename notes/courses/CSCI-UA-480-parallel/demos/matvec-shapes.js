/* AUTO-GENERATED from matvec-shapes.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, FigureSvg, Sym, Predict, btn, labelStyle, useWidth, threadColor, MONO, FS, renderCaption } from "@course";
import { MATVEC_SHAPES, matvecCacheRun } from "@course/logic";

/* Three shapes of the OpenMP matrix-vector product, same 64,000,000 multiply-adds
   (note 15). Run-times and efficiencies are Pacheco's published measurements, not
   recomputed. Everything else is counted by matvecCacheRun in _logic.mjs: which entries
   of y each thread writes, which 64-byte lines (8 doubles) they fall in, which lines two
   threads both write, and how many lines of x each thread fetches if x outgrows a 1 MB
   cache. The question is asked before any of it is drawn, because the note has not
   shown the table yet.
   What the figure shows: with 8 x 8,000,000 the whole of y is one line, so every one of
   the 16,000,000 updates a thread makes lands on a line the other threads are also
   writing. The other two shapes give each thread thousands or millions of entries, and
   the boundaries between threads fall on line edges, so no line is shared; move y[0] 32
   bytes into its line and three lines are shared, but each sits at the end of one
   thread's rows and the start of the next, written at very different times. The lines
   of x column assumes a 1 MB cache: 64 bytes or 64 KB of x stay cached, but 64 MB of x
   is fetched again for every row. */

const RUNS = {
  "8000000x8": [[0.322, "1.000"], [0.219, "0.735"], [0.141, "0.571"]],
  "8000x8000": [[0.264, "1.000"], [0.189, "0.698"], [0.119, "0.555"]],
  "8x8000000": [[0.333, "1.000"], [0.300, "0.555"], [0.303, "0.275"]]
};
const THREADS = [1, 2, 4];
const key = s => `${s.m}x${s.n}`;
const fmt = v => v.toLocaleString("en-US");
const dim = v => v < 10000 ? String(v) : fmt(v);
const label = s => `${dim(s.m)} × ${dim(s.n)}`;

/* The lines of y worth drawing: all of y when it is tiny, the start of y with one
   thread, otherwise the two lines around each boundary between threads. */
function windows(r) {
  const {
    m,
    threads,
    per,
    lineOfY
  } = r;
  if (m <= 64) {
    const a = lineOfY(0),
      b = lineOfY(m - 1);
    return [{
      name: "all of y",
      lines: Array.from({
        length: b - a + 1
      }, (_, k) => a + k)
    }];
  }
  if (threads === 1) return [{
    name: "start of y",
    lines: [lineOfY(0), lineOfY(0) + 1]
  }];
  return per.slice(1).map(o => {
    const L = lineOfY(o.lo - 1);
    return {
      name: `threads ${o.q - 1} | ${o.q}`,
      lines: [L, L + 1]
    };
  });
}
export default function MatvecShapes() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [answered, setAnswered] = React.useState(false);
  const [si, setSi] = React.useState(2);
  const [t, setT] = React.useState(4);
  const [offset, setOffset] = React.useState(0);
  const shape = MATVEC_SHAPES[si];
  const r = React.useMemo(() => matvecCacheRun({
    ...shape,
    threads: t,
    offset
  }), [si, t, offset]);
  const [time, eff] = RUNS[key(shape)][THREADS.indexOf(t)];
  const ownerOf = i => i < 0 || i >= r.m ? null : r.per.find(o => o.lo <= i && i < o.hi).q;
  const sharedLines = new Set(r.shared.map(x => x.line));
  const W = windows(r);

  // wide: each window is one row of its lines side by side; narrow: one line per row, stacked,
  // so the cells keep a readable size instead of the whole drawing shrinking
  const maxLines = Math.max(...W.map(w => w.lines.length));
  const CELL = narrow ? 31 : maxLines === 1 ? 44 : 30,
    GAP = 2,
    LGAP = 8;
  const LEFT = narrow ? 4 : 112,
    ROWH = CELL + 34,
    TOP = narrow ? 4 : 18;
  const lineW = 8 * (CELL + GAP) + LGAP;
  const place = [];
  let VW, VH;
  if (narrow) {
    let y = TOP;
    W.forEach((w, wi) => {
      place.push({
        nameY: y + 10,
        items: w.lines.map(L => {
          const it = {
            L,
            x0: LEFT + 3,
            y0: y + 18
          };
          y += CELL + 6 + 22;
          return it;
        })
      });
      y += 18;
    });
    VW = LEFT + 8 * (CELL + GAP) + 8;
    VH = y;
  } else {
    W.forEach((w, wi) => place.push({
      nameY: TOP + wi * ROWH + CELL / 2 + 5,
      items: w.lines.map((L, li) => ({
        L,
        x0: LEFT + li * lineW,
        y0: TOP + wi * ROWH
      }))
    }));
    VW = LEFT + maxLines * lineW + 6;
    VH = TOP + W.length * ROWH + 4;
  }
  const small = narrow ? 11 : 11;
  const choices = [{
    text: "8,000,000 × 8, since every thread initializes two million entries of y",
    correct: false
  }, {
    text: "8000 × 8000, since every thread reads all 8000 entries of x per row",
    correct: false
  }, {
    text: "8 × 8,000,000, since all eight entries of y fit in a single cache line",
    correct: true
  }];
  return /*#__PURE__*/React.createElement(Figure, {
    title: "The OpenMP matrix-vector product on three matrix shapes with the same number of multiply-adds: which entries of y each thread writes, which cache lines they share, and Pacheco's measured run-times.",
    caption: answered ? "Each cell is one double of y, coloured by the thread that writes it; a band of eight is one 64-byte cache line, outlined when two threads write it. Lines of x fetched assumes a 1 MB cache, which holds x for the first two shapes but not for 8 × 8,000,000." : "Nothing is drawn until you answer, because the table of run-times would give it away.",
    captionKey: answered ? "a" : "q"
  }, /*#__PURE__*/React.createElement("div", {
    ref: box
  }), /*#__PURE__*/React.createElement(Predict, {
    stem: "All three shapes do 64,000,000 multiply-adds. With four threads, which one has the lowest efficiency?",
    choices: choices,
    why: "8 \xD7 8,000,000, with efficiency 0.275 at four threads against 0.571 and 0.555 for the others; its four-thread run (0.303 s) is no faster than the two-thread run (0.300 s). y has only eight entries, 64 bytes, one cache line, and each thread writes its two entries 8,000,000 times each, so the line keeps moving between caches. The first choice describes the shape with the most write misses in one thread, which still scales well.",
    onReveal: () => setAnswered(true)
  }), answered ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "m \xD7 n"), MATVEC_SHAPES.map((s, k) => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(si === k), {
    onClick: () => setSi(k)
  }), label(s)))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "threads"), THREADS.map(k => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(t === k), {
    onClick: () => setT(k)
  }), String(k))), /*#__PURE__*/React.createElement("span", {
    style: {
      width: 8
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "y[0]"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(offset === 0), {
    onClick: () => setOffset(0)
  }), "at a line start"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(offset === 4), {
    onClick: () => setOffset(4)
  }), "32 bytes in")), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${VW} ${VH}`,
    maxWidth: VW,
    align: "left",
    ariaLabel: `${label(shape)} with ${t} thread${t > 1 ? "s" : ""}: ${r.shared.length ? `${r.shared.length} line${r.shared.length > 1 ? "s" : ""} of y written by more than one thread` : "no line of y is written by two threads"}.`
  }, W.map((w, wi) => /*#__PURE__*/React.createElement("g", {
    key: wi
  }, /*#__PURE__*/React.createElement(Sym, {
    x: narrow ? LEFT : 4,
    y: place[wi].nameY,
    text: w.name,
    size: 12,
    fill: C.muted
  }), place[wi].items.map(({
    L,
    x0,
    y0
  }) => {
    const shared = sharedLines.has(L);
    const first = L * 8 - offset;
    return /*#__PURE__*/React.createElement("g", {
      key: L
    }, /*#__PURE__*/React.createElement("rect", {
      x: x0 - 2,
      y: y0 - 2,
      width: 8 * (CELL + GAP) + 2,
      height: CELL + 4,
      rx: 4,
      fill: C.fg,
      opacity: 0.07
    }), shared ? /*#__PURE__*/React.createElement("rect", {
      x: x0 - 3,
      y: y0 - 3,
      width: 8 * (CELL + GAP) + 4,
      height: CELL + 6,
      rx: 5,
      fill: "none",
      stroke: C.neg,
      strokeWidth: "1.4",
      strokeDasharray: "4 3"
    }) : null, Array.from({
      length: 8
    }, (_, k) => {
      const i = first + k;
      const q = ownerOf(i);
      return /*#__PURE__*/React.createElement("g", {
        key: k
      }, /*#__PURE__*/React.createElement("rect", {
        x: x0 + k * (CELL + GAP),
        y: y0,
        width: CELL,
        height: CELL,
        rx: 3,
        fill: q == null ? "none" : threadColor(C, q),
        stroke: q == null ? C.border : "none",
        strokeDasharray: q == null ? "3 2" : undefined
      }), q != null ? /*#__PURE__*/React.createElement(Sym, {
        x: x0 + k * (CELL + GAP) + CELL / 2,
        y: y0 + CELL / 2 + 4,
        text: String(q),
        size: 12,
        fill: C.ink,
        anchor: "middle",
        weight: 600
      }) : null);
    }), Math.max(first, 0) < r.m ? /*#__PURE__*/React.createElement(Sym, {
      x: x0 + Math.max(0, -first) * (CELL + GAP),
      y: y0 + CELL + 15,
      text: `y[${Math.max(first, 0)}]`,
      size: small,
      fill: C.muted,
      mono: true
    }) : null, shared ? narrow ? /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("circle", {
      cx: x0 + 8 * (CELL + GAP) - 50,
      cy: y0 + CELL + 11.5,
      r: 3.5,
      fill: C.neg
    }), /*#__PURE__*/React.createElement(Sym, {
      x: x0 + 8 * (CELL + GAP) - 2,
      y: y0 + CELL + 15,
      text: "shared",
      size: small,
      fill: C.muted,
      anchor: "end"
    })) : /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("circle", {
      cx: x0 + 8 * (CELL + GAP) - 50,
      cy: y0 - 11.5,
      r: 3.5,
      fill: C.neg
    }), /*#__PURE__*/React.createElement(Sym, {
      x: x0 + 8 * (CELL + GAP) - 2,
      y: y0 - 8,
      text: "shared",
      size: small,
      fill: C.muted,
      anchor: "end"
    })) : null);
  }))))), /*#__PURE__*/React.createElement("div", {
    style: {
      overflowX: "auto"
    }
  }, /*#__PURE__*/React.createElement("table", {
    style: {
      borderCollapse: "collapse",
      fontSize: 13,
      fontVariantNumeric: "tabular-nums"
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", {
    style: {
      color: C.muted,
      textAlign: "right"
    }
  }, /*#__PURE__*/React.createElement("th", {
    style: {
      padding: "2px 10px 2px 0",
      fontWeight: 500,
      textAlign: "left"
    }
  }, "thread"), /*#__PURE__*/React.createElement("th", {
    style: {
      padding: "2px 8px",
      fontWeight: 500
    }
  }, "entries of y"), /*#__PURE__*/React.createElement("th", {
    style: {
      padding: "2px 8px",
      fontWeight: 500
    }
  }, "lines of y"), /*#__PURE__*/React.createElement("th", {
    style: {
      padding: "2px 8px",
      fontWeight: 500
    }
  }, "updates on shared lines"), /*#__PURE__*/React.createElement("th", {
    style: {
      padding: "2px 8px",
      fontWeight: 500
    }
  }, "lines of x fetched"))), /*#__PURE__*/React.createElement("tbody", null, r.per.map(o => /*#__PURE__*/React.createElement("tr", {
    key: o.q,
    style: {
      borderTop: `1px solid ${C.border}`,
      textAlign: "right"
    }
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      padding: "2px 10px 2px 0",
      textAlign: "left"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 6
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      width: 9,
      height: 9,
      borderRadius: 5,
      background: threadColor(C, o.q)
    }
  }), o.q)), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: "2px 8px"
    }
  }, fmt(o.rows)), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: "2px 8px"
    }
  }, fmt(o.yLines)), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: "2px 8px"
    }
  }, fmt(o.sharedUpdates)), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: "2px 8px"
    }
  }, fmt(o.xFetch))))))), /*#__PURE__*/React.createElement("div", {
    style: {
      borderLeft: `3px solid ${C.border}`,
      padding: "2px 0 2px 12px",
      fontSize: FS.text,
      lineHeight: 1.5
    }
  }, renderCaption(`Pacheco's run: ${time.toFixed(3)} s, efficiency ${eff}. Lines from memory: A ${fmt(r.aLines)} + x ${fmt(r.xFetch)} + y ${fmt(r.yWriteMisses)} = ${fmt(r.misses)}.`))) : null);
}