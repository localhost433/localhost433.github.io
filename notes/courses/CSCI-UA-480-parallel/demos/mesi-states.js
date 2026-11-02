/* AUTO-GENERATED from mesi-states.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, FigureSvg, Sym, btn, labelStyle, readoutStyle, useWidth, MONO } from "@course";
import { mesiStep } from "@course/logic";

/* MESI on one cache line (note 03; L3 slide 39, book §2.3.5). Three cores, so that
   S (others may hold it) and E (nobody else does) can both be seen. Each read or
   write moves the acting core along a PR/PW edge and, if it went to the bus, every
   other core holding the line along a BR/BW edge; the diagram draws exactly the
   edges this step took, in the slide's layout. The variant toggle switches the one
   place the slide differs from most textbooks (a write from S or I); see mesiStep
   in _logic.mjs. */

const CORES = 3;
const R = 33;
const WIDE = {
  I: [110, 74],
  S: [450, 74],
  E: [110, 236],
  M: [450, 236]
};
const NARROW = {
  I: [64, 74],
  S: [296, 74],
  E: [64, 236],
  M: [296, 236]
};
const NAME = {
  M: "Modified",
  E: "Exclusive",
  S: "Shared",
  I: "Invalid"
};
function edgePath(NODE, from, to, k) {
  const [ax, ay] = NODE[from],
    [bx, by] = NODE[to];
  if (from === to) {
    const up = ay < 150 ? -1 : 1;
    const cx = ax + (k - 1) * 22,
      top = ay + up * (R + 30);
    return {
      d: `M${cx - 9},${ay + up * (R - 3)} C${cx - 26},${top} ${cx + 26},${top} ${cx + 9},${ay + up * (R - 3)}`,
      lx: cx,
      ly: top + up * 2 + (up < 0 ? -2 : 10)
    };
  }
  const dx = bx - ax,
    dy = by - ay,
    len = Math.hypot(dx, dy),
    ux = dx / len,
    uy = dy / len;
  const nx = -uy,
    ny = ux,
    off = 8 + k * 7;
  const sx = ax + ux * R + nx * off,
    sy = ay + uy * R + ny * off;
  const ex = bx - ux * (R + 2) + nx * off,
    ey = by - uy * (R + 2) + ny * off;
  return {
    d: `M${sx},${sy} L${ex},${ey}`,
    lx: (sx + ex) / 2 + nx * 11,
    ly: (sy + ey) / 2 + ny * 11 + 4
  };
}
function narrate(last, variant) {
  if (!last) return "No cache holds the line yet; memory has the only copy.";
  const who = `Core ${last.core}`;
  if (last.op === "read") {
    if (last.hit) return `${who} reads and hits: a valid copy (M, E or S) needs no bus traffic.`;
    const sup = last.supplier !== null ? ` Core ${last.supplier} held it modified, so it supplies the line and memory is updated on the way.` : "";
    return `${who} misses and puts a read on the bus (BR).${sup} ` + (last.states[last.core] === "E" ? "Nobody else has a copy, so it loads the line Exclusive." : "Another cache has a copy, so everyone who holds it ends in Shared.");
  }
  if (last.hit) {
    return last.moves[0].from === "E" ? `${who} writes a line it holds Exclusive: it already knows nobody else has a copy, so it moves to M without any bus traffic.` : `${who} writes a line it already holds Modified: no bus traffic.`;
  }
  const sup = last.supplier !== null ? ` Core ${last.supplier} held it modified and writes it back first.` : "";
  return `${who} writes a line it holds ${last.moves[0].from === "S" ? "Shared" : "Invalid"}, so it puts a write on the bus (BW) and every other copy is invalidated.${sup} ` + (variant === "slide" ? "On the lecture's diagram it lands in E: the write goes through to memory, so the line is still clean." : "It lands in M: the line is now dirty and memory is stale.");
}
export default function MesiStates() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const NODE = narrow ? NARROW : WIDE;
  const [variant, setVariant] = React.useState("slide");
  const [hist, setHist] = React.useState([]); // [{core, op, ...mesiStep result}]
  const states = hist.length ? hist[hist.length - 1].states : Array(CORES).fill("I");
  const last = hist[hist.length - 1] || null;
  const busCount = hist.filter(h => h.bus).length;
  const memStale = states.includes("M"); // only an M copy is dirty

  const act = (core, op) => setHist(h => [...h, {
    core,
    op,
    ...mesiStep(states, core, op, {
      variant
    })
  }]);
  const switchVariant = v => {
    setVariant(v);
    setHist([]);
  };
  const moves = last ? last.moves : [];
  const loopsAt = {},
    labelled = new Set();
  return /*#__PURE__*/React.createElement(Figure, {
    title: "MESI states of one cache line in three cores; read or write from any core and see which edges of the state diagram each core takes.",
    caption: "The lecture's diagram, drawn only with the edges the last step used. PR and PW are a core's own read and write; BR and BW are a read or write it observes on the bus, so the acting core always takes a P edge and every other core holding the line takes the matching B edge. Two moves are worth trying: read on one core and then write on the same core (E to M with no bus traffic, the reason E exists), and read on two cores before writing (the writer must broadcast, because S means someone else may have a copy)."
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "write from S or I goes to"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(variant === "slide"), {
    "aria-pressed": variant === "slide",
    onClick: () => switchVariant("slide")
  }), "E, as in the lecture"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(variant === "textbook"), {
    "aria-pressed": variant === "textbook",
    onClick: () => switchVariant("textbook")
  }), "M, as in most textbooks"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(undefined, !hist.length), {
    disabled: !hist.length,
    onClick: () => setHist([])
  }), "Reset")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "8px"
    }
  }, states.map((s, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      flex: "1 1 150px",
      minWidth: 0,
      border: `1px solid ${C.border}`,
      borderLeft: `4px solid ${C.T[i]}`,
      borderRadius: 8,
      padding: "8px 10px",
      display: "flex",
      flexDirection: "column",
      gap: 6
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "baseline",
      gap: 6
    }
  }, /*#__PURE__*/React.createElement("strong", {
    style: {
      fontSize: 14
    }
  }, "Core ", i), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO,
      fontSize: 14
    }
  }, s, " ", /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.muted,
      fontSize: 12
    }
  }, NAME[s].toLowerCase()))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 6
    }
  }, /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    "aria-label": `core ${i} read`,
    onClick: () => act(i, "read")
  }), "read"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    "aria-label": `core ${i} write`,
    onClick: () => act(i, "write")
  }), "write"))))), /*#__PURE__*/React.createElement("div", {
    ref: box
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: narrow ? "0 0 360 312" : "0 0 560 312",
    maxWidth: 560,
    align: "left",
    ariaLabel: `State diagram. Current states: ${states.map((s, i) => `core ${i} ${NAME[s]}`).join(", ")}.` + (moves.length ? ` Last step: ${moves.map(m => `core ${m.core} ${m.from} to ${m.to} on ${m.label}`).join("; ")}.` : "")
  }, Object.entries(NODE).map(([s, [cx, cy]]) => {
    const here = states.map((t, i) => t === s ? i : -1).filter(i => i >= 0);
    return /*#__PURE__*/React.createElement("g", {
      key: s
    }, /*#__PURE__*/React.createElement("circle", {
      cx: cx,
      cy: cy,
      r: R,
      fill: C.bg,
      stroke: here.length ? C.fg : C.border,
      strokeWidth: here.length ? 1.8 : 1.2
    }), /*#__PURE__*/React.createElement(Sym, {
      x: cx,
      y: cy + 1,
      text: NAME[s],
      size: 11.5,
      fill: C.fg,
      anchor: "middle",
      weight: 600
    }), here.map((i, j) => /*#__PURE__*/React.createElement("circle", {
      key: i,
      cx: cx - (here.length - 1) * 7 + j * 14,
      cy: cy + 15,
      r: 5,
      fill: C.T[i]
    })));
  }), moves.map((m, idx) => {
    let k;
    if (m.from === m.to) {
      loopsAt[m.from] = (loopsAt[m.from] || 0) + 1;
      k = loopsAt[m.from];
    } else k = idx;
    const e = edgePath(NODE, m.from, m.to, k);
    // the slide marks a read miss with whether another cache has the line
    const label = m.label === "PR" && m.from === "I" ? m.to === "E" ? "PR/~S" : "PR/S" : m.label;
    // parallel edges for the same event (two observers S -> I) share one label
    const group = `${m.from}${m.to}${label}`;
    const showLabel = !labelled.has(group);
    labelled.add(group);
    return /*#__PURE__*/React.createElement("g", {
      key: idx
    }, /*#__PURE__*/React.createElement("path", {
      d: e.d,
      fill: "none",
      stroke: C.T[m.core],
      strokeWidth: m.core === last.core ? 2.4 : 1.6,
      markerEnd: `url(#fig-arrow-t${m.core})`
    }), showLabel ? /*#__PURE__*/React.createElement("text", {
      x: e.lx,
      y: e.ly,
      textAnchor: "middle",
      fontSize: "11.5",
      fontFamily: MONO,
      fill: C.fg,
      stroke: C.bg,
      strokeWidth: "4",
      strokeLinejoin: "round",
      paintOrder: "stroke"
    }, label) : null);
  }))), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      fontSize: 14,
      lineHeight: 1.55
    }
  }, narrate(last, variant)), /*#__PURE__*/React.createElement("p", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      whiteSpace: "pre-wrap"
    }
  }, `bus transactions so far: ${busCount}   memory: ${memStale ? "stale (a core holds the line in M)" : "up to date"}`));
}