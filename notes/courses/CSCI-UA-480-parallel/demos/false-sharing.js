/* AUTO-GENERATED from false-sharing.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, FigureSvg, Sym, btn, labelStyle, useWidth, MONO, FS } from "@course";
import { falseSharingRun } from "@course/logic";

/* False sharing (note 03). Two 8-byte variables, x written
   only by core 0 and y written only by core 1, placed anywhere in the first 256
   bytes. The strip shows which cache line each lands in for the chosen block size;
   below it, eight alternating writes and what each costs. The rules are
   falseSharingRun in _logic.mjs; cache size and associativity do not appear because
   they do not change which line an address belongs to.

   Polish pass: the eight writes became three short rows (write, line, result)
   instead of an eight-row table, the tally became the legend of the result marks,
   and the footer shrank to the one rule the strip shows. In the same line every
   write takes the line away from the other core and invalidates its copy, although
   neither core ever reads the other's variable; a cold miss is the first touch of a
   line, a coherence miss fetches a line the other core took away. The results stay
   correct; only time is lost. */

const BYTES = 256,
  CELL = 8,
  N = BYTES / CELL;
const TOP = 24,
  H = 34;
const BLOCKS = [16, 32, 64, 128];
const PRESETS = {
  book: {
    label: "Textbook: y[3] and y[4]",
    x: 24,
    y: 32,
    block: 64
  },
  apart: {
    label: "64 bytes apart",
    x: 24,
    y: 88,
    block: 64
  }
};
const n = (k, one, many = one + "s") => `${k} ${k === 1 ? one : many}`;
export default function FalseSharing() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  // narrow: 32 cells of 9 in a 300 viewBox, so the labels draw at full size on a phone
  const W = narrow ? 9 : 17,
    LEFT = narrow ? 6 : 14;
  const [ax, setAx] = React.useState(24);
  const [ay, setAy] = React.useState(32);
  const [block, setBlock] = React.useState(64);
  const r = falseSharingRun({
    addrX: ax,
    addrY: ay,
    block,
    writes: 8
  });
  const nLines = BYTES / block;
  const xAt = addr => LEFT + addr / CELL * W;
  const preset = Object.keys(PRESETS).find(k => PRESETS[k].x === ax && PRESETS[k].y === ay && PRESETS[k].block === block);
  const slider = (label, core, value, set, other, color) => /*#__PURE__*/React.createElement("label", {
    style: {
      ...labelStyle(C),
      display: "flex",
      alignItems: "center",
      gap: 8,
      flex: "1 1 240px"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 8,
      height: 8,
      borderRadius: 4,
      background: color,
      flex: "0 0 auto"
    },
    "aria-hidden": "true"
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      whiteSpace: "nowrap"
    }
  }, "core ", core, ", ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO,
      color: C.fg
    }
  }, label), " at ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO,
      color: C.fg,
      display: "inline-block",
      minWidth: "3ch"
    }
  }, value)), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: 0,
    max: BYTES - CELL,
    step: CELL,
    value: value,
    style: {
      flex: 1,
      minWidth: 0
    },
    "aria-label": `address of ${label}`,
    onChange: e => {
      const v = +e.target.value;
      if (v !== other) set(v);
    }
  }));
  const mark = kind => ({
    width: 10,
    height: 10,
    borderRadius: 2,
    display: "inline-block",
    flex: "0 0 auto",
    background: kind === "hit" ? C.pos : kind === "cold" ? C.mid : C.neg
  });
  const rowLabel = {
    ...labelStyle(C),
    fontSize: FS.small,
    paddingRight: 6
  };
  const mid = {
    textAlign: "center",
    fontFamily: MONO,
    fontSize: narrow ? FS.small : FS.code
  };
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Two variables written by two different cores, placed at chosen addresses; the figure shows which cache line each falls in and what eight alternating writes cost.",
    caption: "Each small cell is 8 bytes (one long or double) and each shaded band a cache line. Address a is in line floor(a / block size), so only the two addresses and the block size decide whether x and y share a line."
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "block size"), BLOCKS.map(b => /*#__PURE__*/React.createElement("button", _extends({
    key: b,
    type: "button"
  }, btn(block === b), {
    onClick: () => setBlock(b)
  }), b, " bytes")), /*#__PURE__*/React.createElement("span", {
    style: {
      width: 6
    }
  }), Object.entries(PRESETS).map(([k, p]) => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(preset === k), {
    onClick: () => {
      setAx(p.x);
      setAy(p.y);
      setBlock(p.block);
    }
  }), p.label))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px 18px"
    }
  }, slider("x", 0, ax, setAx, ay, C.T[0]), slider("y", 1, ay, setAy, ax, C.T[1])), /*#__PURE__*/React.createElement("div", {
    ref: box
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${LEFT * 2 + N * W} ${TOP + H + 30}`,
    maxWidth: 600,
    align: "left",
    ariaLabel: `x at byte ${ax} is in line ${r.lines[0]}, y at byte ${ay} is in line ${r.lines[1]}, with ${block}-byte lines: ${r.sameLine ? "the same line" : "different lines"}.`
  }, Array.from({
    length: nLines
  }, (_, L) => /*#__PURE__*/React.createElement("g", {
    key: L
  }, /*#__PURE__*/React.createElement("rect", {
    x: xAt(L * block),
    y: TOP - 4,
    width: block / CELL * W,
    height: H + 8,
    fill: C.fg,
    opacity: L % 2 ? 0.03 : 0.09
  }), block / CELL * W >= 30 || L % 2 === 0 ? /*#__PURE__*/React.createElement(Sym, {
    x: xAt(L * block) + 3,
    y: TOP + H + 20,
    text: block / CELL * W >= 60 ? `line ${L}` : String(L),
    size: FS.meta,
    fill: C.muted
  }) : null)), Array.from({
    length: N
  }, (_, i) => /*#__PURE__*/React.createElement("rect", {
    key: i,
    x: xAt(i * CELL) + 1,
    y: TOP,
    width: W - 2,
    height: H,
    rx: 2,
    fill: i * CELL === ax ? C.T[0] : i * CELL === ay ? C.T[1] : "none",
    stroke: C.border,
    strokeWidth: "1"
  })), /*#__PURE__*/React.createElement(Sym, {
    x: xAt(ax) + W / 2,
    y: TOP + H / 2 + 5,
    text: "x",
    size: narrow ? FS.meta : 13,
    fill: C.ink,
    anchor: "middle",
    weight: 700,
    mono: true
  }), /*#__PURE__*/React.createElement(Sym, {
    x: xAt(ay) + W / 2,
    y: TOP + H / 2 + 5,
    text: "y",
    size: narrow ? FS.meta : 13,
    fill: C.ink,
    anchor: "middle",
    weight: 700,
    mono: true
  }), [0, 64, 128, 192].map(a => /*#__PURE__*/React.createElement(Sym, {
    key: a,
    x: xAt(a),
    y: TOP - 10,
    text: String(a),
    size: FS.meta,
    fill: C.muted,
    anchor: a ? "middle" : "start"
  })), /*#__PURE__*/React.createElement(Sym, {
    x: xAt(BYTES),
    y: TOP - 10,
    text: "256",
    size: FS.meta,
    fill: C.muted,
    anchor: "end"
  }))), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      fontSize: FS.text,
      lineHeight: 1.5,
      borderLeft: `3px solid ${r.sameLine ? C.neg : C.border}`,
      padding: "2px 0 2px 12px"
    }
  }, `x is in line ${r.lines[0]} (${ax} / ${block}), y in line ${r.lines[1]} (${ay} / ${block}): `, r.sameLine ? "the same line, so the two cores fight over it." : "different lines, so the cores never interfere."), /*#__PURE__*/React.createElement("div", {
    role: "table",
    "aria-label": "Eight alternating writes and what each costs",
    style: {
      display: "grid",
      gridTemplateColumns: narrow ? `44px repeat(${r.steps.length}, minmax(0, 1fr))` : `56px repeat(${r.steps.length}, 52px)`,
      justifyContent: "start",
      alignItems: "center",
      rowGap: 6,
      columnGap: narrow ? 2 : 6
    }
  }, /*#__PURE__*/React.createElement("div", {
    role: "row",
    style: {
      display: "contents"
    }
  }, /*#__PURE__*/React.createElement("span", {
    role: "rowheader",
    style: rowLabel
  }, "write"), r.steps.map((s, k) => /*#__PURE__*/React.createElement("span", {
    key: k,
    role: "cell",
    style: {
      ...mid,
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      width: 7,
      height: 7,
      borderRadius: 4,
      background: C.T[s.core],
      flex: "0 0 auto"
    }
  }), narrow ? s.variable : s.variable + "++"))), /*#__PURE__*/React.createElement("div", {
    role: "row",
    style: {
      display: "contents"
    }
  }, /*#__PURE__*/React.createElement("span", {
    role: "rowheader",
    style: rowLabel
  }, "line"), r.steps.map((s, k) => /*#__PURE__*/React.createElement("span", {
    key: k,
    role: "cell",
    style: {
      ...mid,
      color: C.muted
    }
  }, s.line))), /*#__PURE__*/React.createElement("div", {
    role: "row",
    style: {
      display: "contents"
    }
  }, /*#__PURE__*/React.createElement("span", {
    role: "rowheader",
    style: rowLabel
  }, "result"), r.steps.map((s, k) => /*#__PURE__*/React.createElement("span", {
    key: k,
    role: "cell",
    style: {
      textAlign: "center"
    },
    "aria-label": s.kind === "hit" ? "hit" : s.kind === "cold" ? "cold miss" : `coherence miss, invalidates core ${s.invalidated}`
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: mark(s.kind)
  }))))), /*#__PURE__*/React.createElement("div", {
    style: {
      ...labelStyle(C),
      display: "flex",
      flexWrap: "wrap",
      gap: "4px 16px",
      alignItems: "center"
    }
  }, [["hit", n(r.hits, "hit")], ["cold", n(r.cold, "cold miss", "cold misses")], ["coherence", n(r.coherence, "coherence miss", "coherence misses") + (r.coherence ? ", each invalidating the other core's copy" : "")]].map(([k, t]) => /*#__PURE__*/React.createElement("span", {
    key: k,
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 6
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: mark(k)
  }), t))));
}