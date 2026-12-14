/* AUTO-GENERATED from issue-slots.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, FigureSvg, btn, labelStyle, useWidth, THREAD_NAMES, MONO, FS } from "@course";
import { issueSchedule, ISSUE_TECHNIQUES } from "@course/logic";

/* Issue slots under four ways of feeding a 4-wide core (note 02).

   The usual textbook figures draw each generation as a block diagram of pipeline stages, which
   shows the hardware but not the thing that differs between the schemes: which
   thread's instructions occupy which execution slot in which cycle. So one grid
   per scheme, cycles left to right and the four issue slots top to bottom, fed
   the same four thread programs (ISSUE_PROGRAMS in _logic.mjs): a few independent
   instructions at a time, an occasional one-cycle dependency stall, and one
   six-cycle miss to main memory.

   Second pass: the point of the figure is that there are two kinds of unused slot
   and the schemes differ in which kind they remove. A whole empty cycle (grey) means
   every thread the core could draw on was stalled; a slot left over in a busy cycle
   (outlined) means the thread that issued had fewer independent instructions ready
   than the core has slots. Hardware texts call these vertical and horizontal waste;
   the lecture and Pacheco and Malensek's book do not use the terms. A first version
   drew both kinds the same way and printed one percentage, so a reader had to count
   cells to find that fine-grained multithreading *adds* leftover slots (12 to 22)
   while removing empty cycles, and that only SMT shrinks both. Now the two kinds are
   drawn differently and tallied in a bar per scheme.

   Fine-grained and coarse-grained multithreading only ever fill empty cycles; in this
   run both even add outlines, because the threads they switch in rarely have four
   instructions ready. SMT, the only scheme drawing on several threads in one cycle,
   shrinks both with four threads; with two the outlines stay about level. The
   coarse-grained switch cost (dashed) is one cycle here, an assumption, since the book
   only says switching "will also cause delays". With one thread all four grids are
   the same grid.

   Third pass (polish): panel labels cut to name and gloss (IPC moved into the tally,
   threads per cycle is visible in the grid), switch marks muted, the tally aligned
   as columns, a narrow layout with labels above each grid, and the long caption
   moved up here. */

const LABELS = {
  superscalar: ["Superscalar", "one thread only"],
  fine: ["Fine-grained MT", "switch every cycle"],
  coarse: ["Coarse-grained MT", "switch only on a miss"],
  smt: ["SMT (hyperthreading)", "threads share a cycle"]
};
const W = 4,
  CYC = 16,
  GAP = 2;
// Cell size: a phone gets 16-wide cells so all 16 cycles fit in about 290px at full size.
const cellOf = narrow => narrow ? {
  CW: 16,
  CH: 18
} : {
  CW: 24,
  CH: 16
};
const gridH = CH => W * CH + (W - 1) * GAP;

// The longest run of completely empty cycles, if it is long enough to be a miss.
function longestGap(grid) {
  let best = null,
    start = null;
  grid.forEach((col, c) => {
    const empty = col.every(v => v === null);
    if (empty && start === null) start = c;
    if ((!empty || c === grid.length - 1) && start !== null) {
      const end = empty ? c : c - 1;
      if (!best || end - start > best[1] - best[0]) best = [start, end];
      start = null;
    }
  });
  return best && best[1] - best[0] >= 2 ? best : null;
}

// Geometry for both layouts: wide puts the labels left of each grid, narrow above it.
function layout(narrow, results) {
  const {
      CW,
      CH
    } = cellOf(narrow),
    GRID_H = gridH(CH);
  const GX = narrow ? 2 : 170,
    HEAD = narrow ? 20 : 0;
  const colX = c => GX + c * (CW + GAP);
  const tops = [];
  let y = 4;
  ISSUE_TECHNIQUES.forEach(t => {
    tops.push(y + HEAD);
    const note = t === "superscalar" && longestGap(results[tops.length - 1].grid);
    y += HEAD + GRID_H + (note ? 34 : 18);
  });
  return {
    GX,
    colX,
    tops,
    axisY: y + 2,
    width: colX(CYC) + 2
  };
}
function Panel({
  technique,
  r,
  C,
  y0,
  colX,
  narrow
}) {
  const {
      CW,
      CH
    } = cellOf(narrow),
    GRID_H = gridH(CH);
  const [name, gloss] = LABELS[technique];
  const gap = technique === "superscalar" ? longestGap(r.grid) : null;
  return /*#__PURE__*/React.createElement("g", null, narrow ? /*#__PURE__*/React.createElement("text", {
    x: 0,
    y: y0 - 7,
    fontSize: FS.code,
    fill: C.fg
  }, /*#__PURE__*/React.createElement("tspan", {
    fontWeight: "600"
  }, name), /*#__PURE__*/React.createElement("tspan", {
    fill: C.muted,
    fontSize: FS.small
  }, "  " + gloss)) : /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("text", {
    x: 0,
    y: y0 + 13,
    fontSize: FS.code,
    fontWeight: "600",
    fill: C.fg
  }, name), /*#__PURE__*/React.createElement("text", {
    x: 0,
    y: y0 + 31,
    fontSize: FS.small,
    fill: C.muted
  }, gloss)), gap && /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("path", {
    d: `M${colX(gap[0])},${y0 + GRID_H + 5} v4 H${colX(gap[1]) + CW} v-4`,
    fill: "none",
    stroke: C.muted,
    strokeWidth: "1"
  }), /*#__PURE__*/React.createElement("text", {
    x: (colX(gap[0]) + colX(gap[1]) + CW) / 2,
    y: y0 + GRID_H + 22,
    textAnchor: "middle",
    fontSize: FS.meta,
    fill: C.muted
  }, `thread A waits on memory: ${gap[1] - gap[0] + 1} empty cycles`)), r.grid.map((col, c) => {
    const emptyCycle = col.every(v => v === null);
    return col.map((v, s) => {
      const x = colX(c),
        y = y0 + s * (CH + GAP);
      if (v === null && emptyCycle) {
        return /*#__PURE__*/React.createElement("rect", {
          key: c + "-" + s,
          x: x,
          y: y,
          width: CW,
          height: CH,
          rx: 3,
          fill: C.muted,
          fillOpacity: 0.3
        });
      }
      if (v === null) {
        return /*#__PURE__*/React.createElement("rect", {
          key: c + "-" + s,
          x: x + 0.5,
          y: y + 0.5,
          width: CW - 1,
          height: CH - 1,
          rx: 3,
          fill: "none",
          stroke: C.muted,
          strokeWidth: "1"
        });
      }
      return /*#__PURE__*/React.createElement("g", {
        key: c + "-" + s
      }, /*#__PURE__*/React.createElement("title", null, `cycle ${c}, slot ${s + 1}: thread ${THREAD_NAMES[v]}`), /*#__PURE__*/React.createElement("rect", {
        x: x,
        y: y,
        width: CW,
        height: CH,
        rx: 3,
        fill: C.T[v]
      }), /*#__PURE__*/React.createElement("text", {
        x: x + CW / 2,
        y: y + CH / 2 + 3.8,
        textAnchor: "middle",
        fontSize: FS.meta,
        fontWeight: "600",
        fill: C.ink
      }, THREAD_NAMES[v]));
    });
  }), r.switchCycles.map(c => /*#__PURE__*/React.createElement("rect", {
    key: "sw" + c,
    x: colX(c) - 2,
    y: y0 - 2,
    width: CW + 4,
    height: GRID_H + 4,
    rx: 4,
    fill: "none",
    stroke: C.muted,
    strokeWidth: "1",
    strokeDasharray: "3 2.5"
  })));
}

// One stacked bar per scheme (used | whole empty cycles | left over in busy cycles), then the counts.
// On a phone each scheme is its own block (name and IPC, the bar, the three counts) instead of a
// seven-column table that would be wider than the screen.
function Tally({
  results,
  C,
  narrow
}) {
  const seg = (n, style, key) => n > 0 ? /*#__PURE__*/React.createElement("div", {
    key: key,
    style: {
      flex: `${n} 0 0`,
      minWidth: 2,
      height: 12,
      borderRadius: 3,
      boxSizing: "border-box",
      ...style
    }
  }) : null;
  const head = {
    ...labelStyle(C),
    fontSize: FS.small,
    textAlign: "right"
  };
  const num = {
    fontFamily: MONO,
    fontSize: FS.code,
    textAlign: "right"
  };
  const bar = r => /*#__PURE__*/React.createElement("div", {
    "aria-hidden": "true",
    style: {
      display: "flex",
      gap: 2
    }
  }, seg(r.filled, {
    background: C.muted,
    opacity: 0.85
  }, "u"), seg(r.wasteEmptyCycles, {
    background: C.muted,
    opacity: 0.3
  }, "e"), seg(r.wasteLeftover, {
    border: `1px solid ${C.muted}`
  }, "l"));
  if (narrow) {
    return /*#__PURE__*/React.createElement("div", {
      role: "table",
      "aria-label": `Where each scheme's ${W * CYC} issue slots went`,
      style: {
        display: "flex",
        flexDirection: "column",
        gap: 10
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        ...labelStyle(C),
        fontSize: FS.small
      }
    }, `where the ${W * CYC} slots of each scheme went`), ISSUE_TECHNIQUES.map((t, i) => {
      const r = results[i];
      return /*#__PURE__*/React.createElement("div", {
        role: "row",
        key: t,
        style: {
          display: "flex",
          flexDirection: "column",
          gap: 4
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          gap: 8
        }
      }, /*#__PURE__*/React.createElement("span", {
        role: "rowheader",
        style: {
          fontSize: FS.code,
          fontWeight: 600
        }
      }, LABELS[t][0]), /*#__PURE__*/React.createElement("span", {
        role: "cell",
        style: {
          fontFamily: MONO,
          fontSize: FS.code
        }
      }, `IPC ${r.ipc.toFixed(2)}`)), bar(r), /*#__PURE__*/React.createElement("div", {
        style: {
          display: "flex",
          flexWrap: "wrap",
          gap: "0 14px",
          fontSize: FS.small,
          color: C.muted
        }
      }, /*#__PURE__*/React.createElement("span", {
        role: "cell"
      }, "used ", /*#__PURE__*/React.createElement("span", {
        style: {
          fontFamily: MONO,
          color: C.fg
        }
      }, r.filled)), /*#__PURE__*/React.createElement("span", {
        role: "cell"
      }, "empty ", /*#__PURE__*/React.createElement("span", {
        style: {
          fontFamily: MONO,
          color: C.fg
        }
      }, r.wasteEmptyCycles)), /*#__PURE__*/React.createElement("span", {
        role: "cell"
      }, "left over ", /*#__PURE__*/React.createElement("span", {
        style: {
          fontFamily: MONO,
          color: C.fg
        }
      }, r.wasteLeftover))));
    }));
  }
  return /*#__PURE__*/React.createElement("div", {
    role: "table",
    "aria-label": `Where each scheme's ${W * CYC} issue slots went`,
    style: {
      display: "grid",
      alignItems: "center",
      gap: "4px 14px",
      maxWidth: 640,
      whiteSpace: "nowrap",
      gridTemplateColumns: "150px minmax(120px, 1fr) repeat(4, auto)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    role: "row",
    style: {
      display: "contents"
    }
  }, /*#__PURE__*/React.createElement("span", {
    role: "columnheader",
    style: {
      ...head,
      textAlign: "left"
    }
  }, `${W * CYC} slots each`), /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true"
  }), ["IPC", "used", "empty cycles", "left over"].map(h => /*#__PURE__*/React.createElement("span", {
    key: h,
    role: "columnheader",
    style: head
  }, h))), ISSUE_TECHNIQUES.map((t, i) => {
    const r = results[i];
    return /*#__PURE__*/React.createElement("div", {
      role: "row",
      key: t,
      style: {
        display: "contents"
      }
    }, /*#__PURE__*/React.createElement("span", {
      role: "rowheader",
      style: {
        fontSize: FS.code
      }
    }, LABELS[t][0]), bar(r), /*#__PURE__*/React.createElement("span", {
      role: "cell",
      style: num
    }, r.ipc.toFixed(2)), /*#__PURE__*/React.createElement("span", {
      role: "cell",
      style: num
    }, r.filled), /*#__PURE__*/React.createElement("span", {
      role: "cell",
      style: num
    }, r.wasteEmptyCycles), /*#__PURE__*/React.createElement("span", {
      role: "cell",
      style: num
    }, r.wasteLeftover));
  }));
}
const swatch = style => /*#__PURE__*/React.createElement("span", {
  "aria-hidden": "true",
  style: {
    width: 14,
    height: 12,
    borderRadius: 3,
    display: "inline-block",
    boxSizing: "border-box",
    ...style
  }
});
export default function IssueSlots() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [threads, setThreads] = React.useState(4);
  const results = React.useMemo(() => ISSUE_TECHNIQUES.map(t => issueSchedule(t, {
    threads,
    width: W,
    cycles: CYC
  })), [threads]);
  const {
    colX,
    tops,
    axisY,
    width
  } = layout(narrow, results);
  const {
    CW
  } = cellOf(narrow);
  const item = {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px"
  };
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Issue-slot grids for a four-wide core fed by four threads: superscalar running one thread, fine-grained multithreading, coarse-grained multithreading, and simultaneous multithreading, with the unused slots split into whole empty cycles and slots left over in busy cycles.",
    caption: "Each column is one cycle and each row one of the core's four issue slots. Every thread runs the same kind of code, with short dependency stalls and one six-cycle miss to main memory; a coarse-grained switch is assumed to cost one cycle."
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "Issue slots: superscalar, fine-grained, coarse-grained, SMT"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "8px",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "threads available"), [1, 2, 4].map(n => /*#__PURE__*/React.createElement("button", _extends({
    key: n,
    type: "button"
  }, btn(threads === n), {
    onClick: () => setThreads(n)
  }), n))), /*#__PURE__*/React.createElement("div", {
    style: {
      ...labelStyle(C),
      display: "flex",
      gap: "4px 14px",
      flexWrap: "wrap"
    }
  }, THREAD_NAMES.slice(0, threads).map((n, i) => /*#__PURE__*/React.createElement("span", {
    key: n,
    style: item
  }, swatch({
    background: C.T[i]
  }), "thread ", n)), /*#__PURE__*/React.createElement("span", {
    style: item
  }, swatch({
    background: C.muted,
    opacity: 0.3
  }), "empty cycle"), /*#__PURE__*/React.createElement("span", {
    style: item
  }, swatch({
    border: `1px solid ${C.muted}`
  }), "left over in a busy cycle"), /*#__PURE__*/React.createElement("span", {
    style: item
  }, swatch({
    border: `1px dashed ${C.muted}`
  }), "switch")), /*#__PURE__*/React.createElement("div", {
    ref: box
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${width} ${axisY + 4}`,
    maxWidth: width,
    align: "left",
    ariaLabel: ISSUE_TECHNIQUES.map((t, i) => `${LABELS[t][0]}: IPC ${results[i].ipc.toFixed(2)}; ${results[i].filled} slots used, ${results[i].wasteEmptyCycles} lost to empty cycles, ${results[i].wasteLeftover} left over in busy cycles.`).join(" ")
  }, ISSUE_TECHNIQUES.map((t, p) => /*#__PURE__*/React.createElement(Panel, {
    key: t,
    technique: t,
    r: results[p],
    C: C,
    y0: tops[p],
    colX: colX,
    narrow: narrow
  })), narrow ? null : /*#__PURE__*/React.createElement("text", {
    x: 0,
    y: axisY,
    fontSize: FS.meta,
    fill: C.muted
  }, "cycle"), Array.from({
    length: CYC
  }, (_, c) => /*#__PURE__*/React.createElement("text", {
    key: c,
    x: colX(c) + CW / 2,
    y: axisY,
    textAnchor: "middle",
    fontSize: FS.meta,
    fill: C.muted
  }, c)))), /*#__PURE__*/React.createElement(Tally, {
    results: results,
    C: C,
    narrow: narrow
  }));
}