/* AUTO-GENERATED from mesi-states.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, FigureSvg, Sym, btn, labelStyle, readoutStyle, useWidth, MONO, FS } from "@course";
import { mesiStep } from "@course/logic";

/* MESI on one cache line (note 03). Three cores, so that
   S (others may hold it) and E (nobody else does) can both be seen. Each read or
   write moves the acting core along a PR/PW edge and, if it went to the bus, every
   other core holding the line along a BR/BW edge; the diagram draws exactly the
   edges this step took, in the lecture's layout. The variant toggle switches the one
   place the lecture differs from most textbooks (a write from S or I); see mesiStep
   in _logic.mjs.

   Polish pass: the diagram is compacted to a 360-wide square beside the core
   controls (one row per core, a hue dot, the state in a cell that takes the accent
   when it changed), so the four states no longer float in a wide empty field. The
   footer that explained the edge labels is two sentences; PR/PW are the acting
   core's own read and write, BR/BW what every other holder observes on the bus, and
   the two moves worth trying are a read then a write on one core (E to M with no bus
   traffic, the reason E exists) and reads on two cores before a write (S means
   someone else may have a copy, so the writer must broadcast). */

const CORES = 3;
const R = 36;
// 360 wide beside the controls, 312 on a phone (so the labels draw at their own size)
const nodesFor = w => ({
  I: [w === 360 ? 74 : 62, 84],
  S: [w === 360 ? 286 : 250, 84],
  E: [w === 360 ? 74 : 62, 210],
  M: [w === 360 ? 286 : 250, 210]
});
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
    const up = ay < 146 ? -1 : 1;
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
  return `${who} writes a line it holds ${last.moves[0].from === "S" ? "Shared" : "Invalid"}, so it puts a write on the bus (BW) and every other copy is invalidated.${sup} ` + (variant === "lecture" ? "On the lecture's diagram it lands in E: the write goes through to memory, so the line is still clean." : "It lands in M: the line is now dirty and memory is stale.");
}
export default function MesiStates() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const NODE = nodesFor(narrow ? 312 : 360);
  const [variant, setVariant] = React.useState("lecture");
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
  const changed = new Set(moves.filter(m => m.from !== m.to).map(m => m.core));
  // One path per move. Parallel edges for the same event (two observers S -> I) share
  // one label, drawn beside the outermost of them so it does not sit on the other.
  const loopsAt = {},
    lastOf = {};
  const edges = moves.map((m, idx) => {
    let k;
    if (m.from === m.to) {
      loopsAt[m.from] = (loopsAt[m.from] || 0) + 1;
      k = loopsAt[m.from];
    } else k = idx;
    // the lecture's diagram marks a read miss with whether another cache has the line
    const label = m.label === "PR" && m.from === "I" ? m.to === "E" ? "PR/~S" : "PR/S" : m.label;
    const group = `${m.from}${m.to}${label}`;
    lastOf[group] = idx;
    return {
      m,
      e: edgePath(NODE, m.from, m.to, k),
      label,
      group
    };
  }).map((x, idx) => ({
    ...x,
    showLabel: lastOf[x.group] === idx
  }));
  const rows = /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 6
    }
  }, states.map((s, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: FS.text,
      fontWeight: 600,
      whiteSpace: "nowrap",
      minWidth: 64
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      display: "inline-block",
      width: 8,
      height: 8,
      borderRadius: 4,
      background: C.T[i],
      marginRight: 6,
      verticalAlign: 1
    }
  }), "Core ", i), /*#__PURE__*/React.createElement("span", {
    style: {
      border: `1px solid ${changed.has(i) ? C.acc : C.border}`,
      boxShadow: changed.has(i) ? `inset 0 0 0 1px ${C.acc}` : "none",
      borderRadius: 4,
      padding: "3px 8px",
      minWidth: 96,
      whiteSpace: "nowrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO,
      fontSize: FS.code
    }
  }, s), /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.muted,
      fontSize: FS.small,
      marginLeft: 6
    }
  }, NAME[s].toLowerCase())), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    "aria-label": `core ${i} read`,
    onClick: () => act(i, "read")
  }), "read"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    "aria-label": `core ${i} write`,
    onClick: () => act(i, "write")
  }), "write"))));
  const stat = (label, value, mono) => /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 2,
      border: `1px solid ${C.border}`,
      borderRadius: 4,
      padding: "5px 10px",
      flex: "1 1 0",
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: FS.small,
      color: C.muted
    }
  }, label), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: mono ? MONO : undefined,
      fontSize: mono ? FS.value : FS.text,
      lineHeight: 1.3
    }
  }, value));
  const stats = /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8
    }
  }, stat("bus transactions so far", busCount, true), stat("main memory", memStale ? "stale: a core holds the line in M" : "up to date", false));
  const story = /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      fontSize: FS.text,
      lineHeight: 1.5,
      borderLeft: `3px solid ${C.border}`,
      padding: "2px 0 2px 12px"
    }
  }, narrate(last, variant));
  const diagram = /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 10 ${narrow ? 312 : 360} 278`,
    maxWidth: narrow ? 312 : 400,
    align: "center",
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
      stroke: here.length ? C.muted : C.border,
      strokeWidth: "1"
    }), /*#__PURE__*/React.createElement(Sym, {
      x: cx,
      y: cy + 1,
      text: NAME[s],
      size: FS.small,
      fill: here.length ? C.fg : C.muted,
      anchor: "middle",
      weight: 600
    }), here.map((i, j) => /*#__PURE__*/React.createElement("circle", {
      key: i,
      cx: cx - (here.length - 1) * 7 + j * 14,
      cy: cy + 17,
      r: 5,
      fill: C.T[i]
    })));
  }), edges.map(({
    m,
    e,
    label,
    showLabel
  }, idx) => {
    return /*#__PURE__*/React.createElement("g", {
      key: idx
    }, /*#__PURE__*/React.createElement("path", {
      d: e.d,
      fill: "none",
      stroke: C.T[m.core],
      strokeWidth: m.core === last.core ? 2 : 1.3,
      markerEnd: `url(#fig-arrow-t${m.core})`
    }), showLabel ? /*#__PURE__*/React.createElement("text", {
      x: e.lx,
      y: e.ly,
      textAnchor: "middle",
      fontSize: FS.meta,
      fontFamily: MONO,
      fill: C.fg,
      stroke: C.bg,
      strokeWidth: "4",
      strokeLinejoin: "round",
      paintOrder: "stroke"
    }, label) : null);
  }));
  return /*#__PURE__*/React.createElement(Figure, {
    title: "MESI states of one cache line in three cores; read or write from any core and see which edges of the state diagram each core takes.",
    caption: "PR and PW are a core's own read and write, BR and BW a read or write it observes on the bus; only the edges the last step used are drawn. Try a read and then a write on one core (E to M with no bus traffic), then reads on two cores before a write."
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
  }, btn(variant === "lecture"), {
    onClick: () => switchVariant("lecture")
  }), "E, as in the lecture"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(variant === "textbook"), {
    onClick: () => switchVariant("textbook")
  }), "M, as in most textbooks"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(undefined, !hist.length), {
    onClick: () => setHist([])
  }), "Reset")), /*#__PURE__*/React.createElement("div", {
    ref: box
  }, narrow ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 12
    }
  }, rows, diagram, stats, story) : /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 28,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: "1 1 0",
      minWidth: 0,
      display: "flex",
      flexDirection: "column",
      gap: 16
    }
  }, rows, stats), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: "0 0 360px"
    }
  }, diagram)), story)));
}