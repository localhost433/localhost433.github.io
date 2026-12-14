/* AUTO-GENERATED from comm-split.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, FigureSvg, Sym, btn, labelStyle, readoutStyle, Predict, useWidth, MONO, FS } from "@course";

/* MPI_Comm_split on 16 processes (note 10; the mpitutorial
   example). commSplit applies the rules the lecture states: processes
   with the same color land in one new communicator, ranked there by key, ties broken
   by the rank in the old communicator; MPI_UNDEFINED as the color leaves the process
   with MPI_COMM_NULL. Verified under node: color = rank / 4 with key = rank gives
   new rank = rank % 4 and size 4 (the lecture's output); with key = -rank world rank 5
   gets new rank 2; with all keys equal the old rank breaks every tie. The per-colour
   summary ("world ranks 7, 6, 5, 4 become new ranks 0 to 3") is in the SVG aria-label
   only: on screen the grid already shows it. */

// LOGIC-START
const UNDEF = null;
function commSplit(colors, keys) {
  const out = colors.map(() => null);
  const groups = new Map();
  colors.forEach((c, r) => {
    if (c === UNDEF) return;
    if (!groups.has(c)) groups.set(c, []);
    groups.get(c).push(r);
  });
  for (const [c, members] of groups) {
    const ordered = [...members].sort((a, b) => keys[a] - keys[b] || a - b);
    ordered.forEach((r, i) => {
      out[r] = {
        color: c,
        rank: i,
        size: ordered.length
      };
    });
  }
  return out;
}
// LOGIC-END

const P = 16;
const COLORS = {
  row: {
    label: "rank / 4",
    code: "int color = world_rank / 4;",
    f: r => Math.floor(r / 4)
  },
  col: {
    label: "rank % 4",
    code: "int color = world_rank % 4;",
    f: r => r % 4
  },
  even: {
    label: "even ranks only",
    code: "int color = (world_rank % 2 == 0) ? 0 : MPI_UNDEFINED;",
    f: r => r % 2 === 0 ? 0 : UNDEF
  }
};
const KEYS = {
  asc: {
    label: "world rank",
    code: "int key = world_rank;",
    f: r => r
  },
  desc: {
    label: "minus world rank",
    code: "int key = -world_rank;",
    f: r => -r
  },
  zero: {
    label: "0 for everyone",
    code: "int key = 0;",
    f: () => 0
  }
};
const CW = 104,
  CH = 46,
  GX = 6,
  GY = 6;
export default function CommSplit() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const COLS = narrow ? 2 : 4;
  const [shown, setShown] = React.useState(false);
  const [colorK, setColorK] = React.useState("row");
  const [keyK, setKeyK] = React.useState("asc");
  const colors = Array.from({
    length: P
  }, (_, r) => COLORS[colorK].f(r));
  const keys = Array.from({
    length: P
  }, (_, r) => KEYS[keyK].f(r));
  const res = commSplit(colors, keys);
  const groups = [...new Set(colors.filter(c => c !== UNDEF))].sort((a, b) => a - b);
  const W = COLS * (CW + GX) - GX,
    H = P / COLS * (CH + GY) - GY;
  const stem = "The lecture splits 16 processes with color = world_rank / 4 and key = world_rank. Change only the key, to minus world_rank. Which new rank does the process with world rank 5 get in its communicator?";
  const choices = [{
    text: "0, since flipping the sign makes world rank 5 the smallest key in its row."
  }, {
    text: "1, since the order inside each row stays the same and 5 is second in its row."
  }, {
    text: "2, since sorting the keys -7, -6, -5, -4 upward lists world ranks 7, 6, 5, 4.",
    correct: true
  }, {
    text: "3, since the keys -4 to -7 rank each row's processes from the far end."
  }];
  const why = "Inside color 1 the four processes are world ranks 4 to 7 with keys -4, -5, -6, -7. Ranking by ascending key puts world rank 7 first, then 6, then 5, then 4, so rank 5 becomes new rank 2 and the order inside each row reverses.";
  const view = shown ? res : commSplit(colors, keys);
  const summary = groups.map(c => {
    const m = view.map((x, r) => x && x.color === c ? {
      r,
      nr: x.rank
    } : null).filter(Boolean).sort((a, b) => a.nr - b.nr);
    return `color ${c}: world ranks ${m.map(x => x.r).join(", ")} become new ranks 0 to ${m.length - 1}`;
  });
  const undef = view.filter(x => x === null).length;
  return /*#__PURE__*/React.createElement(Figure, {
    title: "MPI_Comm_split on sixteen processes: a prediction about reversing the key, then a grid showing every process's rank and the size of its new communicator.",
    caption: "Each box is one process of `MPI_COMM_WORLD`: its world rank, then new rank / new size. Boxes of one colour share a new communicator, a hatched box passed `MPI_UNDEFINED` and got `MPI_COMM_NULL`, and the original communicator is untouched."
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "MPI_Comm_split on sixteen processes"), /*#__PURE__*/React.createElement(Predict, {
    stem: stem,
    choices: choices,
    why: why,
    onReveal: () => {
      setShown(true);
      setKeyK("desc");
    }
  }), shown ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "color"), Object.entries(COLORS).map(([k, v]) => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(colorK === k), {
    "aria-pressed": colorK === k,
    onClick: () => setColorK(k)
  }), v.label))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "key"), Object.entries(KEYS).map(([k, v]) => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(keyK === k), {
    "aria-pressed": keyK === k,
    onClick: () => setKeyK(k)
  }), v.label)))) : null, /*#__PURE__*/React.createElement("pre", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      fontFamily: MONO,
      fontSize: FS.small,
      overflowX: "auto",
      whiteSpace: "pre"
    }
  }, `${COLORS[colorK].code}\n${KEYS[keyK].code}\nMPI_Comm_split(MPI_COMM_WORLD, color, key, &new_comm);`), /*#__PURE__*/React.createElement("div", {
    ref: box
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${W} ${H}`,
    maxWidth: narrow ? 250 : 500,
    align: "left",
    ariaLabel: `Sixteen processes split by color ${COLORS[colorK].label} and key ${KEYS[keyK].label}. ${summary.join("; ")}${undef ? `; ${undef} processes get MPI_COMM_NULL` : ""}.`
  }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("pattern", {
    id: "cs-none",
    width: "6",
    height: "6",
    patternUnits: "userSpaceOnUse",
    patternTransform: "rotate(45)"
  }, /*#__PURE__*/React.createElement("rect", {
    width: "6",
    height: "6",
    fill: C.bg
  }), /*#__PURE__*/React.createElement("line", {
    x1: "0",
    y1: "0",
    x2: "0",
    y2: "6",
    stroke: C.muted,
    strokeWidth: "1",
    strokeOpacity: "0.6"
  }))), view.map((x, r) => {
    const cx = r % COLS * (CW + GX),
      cy = Math.floor(r / COLS) * (CH + GY);
    return /*#__PURE__*/React.createElement("g", {
      key: r
    }, x ? /*#__PURE__*/React.createElement("rect", {
      x: cx,
      y: cy,
      width: CW,
      height: CH,
      rx: 5,
      fill: C.T[x.color % 4],
      fillOpacity: 0.32
    }) : /*#__PURE__*/React.createElement("rect", {
      x: cx + 0.5,
      y: cy + 0.5,
      width: CW - 1,
      height: CH - 1,
      rx: 5,
      fill: "url(#cs-none)",
      stroke: C.border,
      strokeWidth: "1"
    }), /*#__PURE__*/React.createElement(Sym, {
      x: cx + CW / 2,
      y: cy + 19,
      text: `world ${r}`,
      size: FS.small,
      fill: C.fg,
      anchor: "middle",
      weight: 600
    }), /*#__PURE__*/React.createElement(Sym, {
      x: cx + CW / 2,
      y: cy + 36,
      text: x ? `${x.rank} / ${x.size}` : "MPI_COMM_NULL",
      size: x ? FS.code : FS.meta,
      fill: x ? C.fg : C.muted,
      anchor: "middle",
      mono: true
    }));
  }))));
}