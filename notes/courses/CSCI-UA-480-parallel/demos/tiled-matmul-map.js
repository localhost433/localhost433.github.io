/* AUTO-GENERATED from tiled-matmul-map.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, btn, labelStyle, readoutStyle, useWidth, MONO, FS, renderCaption } from "@course";
import { tiledOwner } from "@course/logic";

/* The tiled MatrixMulKernel of note 18: Pd cut into TILE_WIDTH x TILE_WIDTH tiles, one
   block per tile, one thread per element. tiledOwner in _logic.mjs gives the block and
   thread of an element and Row / Col from the kernel's two lines. Pd is drawn with its
   tiles in alternating tints, each cell labelled with the (threadIdx.x, threadIdx.y) of
   the thread that computes it; the picked element's tile is the accent, and the row of
   Md and column of Nd its thread reads are tinted. With TILE_WIDTH = Width there is one
   block, which is note 17's one-block kernel. Md is drawn narrow and Nd short, at every
   width: they only show which row and column a thread reads, and Pd keeps the room (on a
   phone, cells big enough for 12px labels). Readouts are split into pieces that never break
   inside, so a phone wraps them between pieces. */

const WS = [4, 8];
const TILES = [1, 2, 4];

// pieces of a readout, each kept on one line; a narrow screen wraps between them
function Segs({
  parts
}) {
  return parts.map((p, k) => /*#__PURE__*/React.createElement(React.Fragment, {
    key: k
  }, k ? " " : null, /*#__PURE__*/React.createElement("span", {
    style: {
      whiteSpace: "nowrap"
    }
  }, p)));
}
export default function TiledMatmulMap() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [W, setW] = React.useState(4);
  const [T, setT] = React.useState(2);
  const [pick, setPick] = React.useState({
    row: 1,
    col: 2
  });
  const row = Math.min(pick.row, W - 1),
    col = Math.min(pick.col, W - 1);
  const o = tiledOwner({
    W,
    tile: T,
    row,
    col
  });
  const cw = narrow ? W === 4 ? 44 : 26 : W === 4 ? 48 : 34;
  const thin = narrow ? W === 4 ? 10 : 5 : W === 4 ? 14 : 9;
  const g = 2;
  const lab = narrow ? 22 : 30,
    top = 34;
  const mdX = lab,
    pX = lab + W * (thin + g) + 10;
  const ndY = top,
    pY = top + W * (thin + g) + 22;
  const VW = pX + W * (cw + g) + 4;
  const VH = pY + W * (cw + g) + 4;
  const mono = {
    fontFamily: MONO
  };
  const crowded = narrow && W === 8; // phone, Width 8: label only the picked tile
  const tileOf = (r, c) => (Math.floor(r / T) + Math.floor(c / T)) % 2;
  const cells = [];
  for (let r = 0; r < W; r++) {
    for (let c = 0; c < W; c++) {
      const inTile = Math.floor(r / T) === o.by && Math.floor(c / T) === o.bx;
      const sel = r === row && c === col;
      const x = pX + c * (cw + g),
        y = pY + r * (cw + g);
      cells.push(/*#__PURE__*/React.createElement("g", {
        key: `p${r}-${c}`,
        role: "button",
        tabIndex: 0,
        "aria-label": `Pd row ${r}, column ${c}`,
        style: {
          cursor: "pointer"
        },
        onClick: () => setPick({
          row: r,
          col: c
        }),
        onKeyDown: e => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setPick({
              row: r,
              col: c
            });
          }
        }
      }, /*#__PURE__*/React.createElement("rect", {
        x: x,
        y: y,
        width: cw,
        height: cw,
        rx: 3,
        fill: inTile ? C.acc : C.fg,
        fillOpacity: inTile ? 0.16 : tileOf(r, c) ? 0.13 : 0.04,
        stroke: sel ? C.acc : "none",
        strokeWidth: 2
      }), !crowded || inTile ? /*#__PURE__*/React.createElement("text", {
        x: x + cw / 2,
        y: y + cw / 2 + 4,
        textAnchor: "middle",
        fontSize: FS.small,
        fill: sel ? C.fg : C.muted,
        style: mono
      }, `${c % T},${r % T}`) : null));
    }
  }
  const md = [],
    nd = [];
  for (let r = 0; r < W; r++) {
    for (let k = 0; k < W; k++) {
      md.push(/*#__PURE__*/React.createElement("rect", {
        key: `m${r}-${k}`,
        x: mdX + k * (thin + g),
        y: pY + r * (cw + g),
        width: thin,
        height: cw,
        rx: 2,
        fill: r === row ? C.acc : C.fg,
        fillOpacity: r === row ? 0.22 : 0.05
      }));
      nd.push(/*#__PURE__*/React.createElement("rect", {
        key: `n${r}-${k}`,
        x: pX + k * (cw + g),
        y: ndY + r * (thin + g),
        width: cw,
        height: thin,
        rx: 2,
        fill: k === col ? C.acc : C.fg,
        fillOpacity: k === col ? 0.22 : 0.05
      }));
    }
  }
  const nb = W / T;
  const bxLabels = Array.from({
    length: nb
  }, (_, b) => {
    const x0 = pX + b * T * (cw + g),
      x1 = x0 + T * (cw + g) - g;
    return /*#__PURE__*/React.createElement("g", {
      key: "bx" + b
    }, /*#__PURE__*/React.createElement("line", {
      x1: x0,
      x2: x1,
      y1: top - 8,
      y2: top - 8,
      stroke: b === o.bx ? C.fg : C.border,
      strokeWidth: 1.4
    }), /*#__PURE__*/React.createElement("text", {
      x: (x0 + x1) / 2,
      y: top - 13,
      textAnchor: "middle",
      fontSize: FS.small,
      fill: b === o.bx ? C.fg : C.muted,
      fontWeight: b === o.bx ? 700 : 400,
      style: mono
    }, b));
  });
  const byLabels = Array.from({
    length: nb
  }, (_, b) => {
    const y0 = pY + b * T * (cw + g),
      y1 = y0 + T * (cw + g) - g;
    return /*#__PURE__*/React.createElement("g", {
      key: "by" + b
    }, /*#__PURE__*/React.createElement("line", {
      x1: lab - 8,
      x2: lab - 8,
      y1: y0,
      y2: y1,
      stroke: b === o.by ? C.fg : C.border,
      strokeWidth: 1.4
    }), /*#__PURE__*/React.createElement("text", {
      x: lab - 13,
      y: (y0 + y1) / 2 + 4,
      textAnchor: "end",
      fontSize: FS.small,
      fill: b === o.by ? C.fg : C.muted,
      fontWeight: b === o.by ? 700 : 400,
      style: mono
    }, b));
  });
  const lines = [["Row = blockIdx.y * TILE_WIDTH", "+ threadIdx.y", `= ${o.by} * ${T} + ${o.ty}`, `= ${o.Row}`], ["Col = blockIdx.x * TILE_WIDTH", "+ threadIdx.x", `= ${o.bx} * ${T} + ${o.tx}`, `= ${o.Col}`]];
  const nb2 = (a, b) => `(${a},\u00a0${b})`; // a pair never breaks after its comma

  return /*#__PURE__*/React.createElement(Figure, {
    title: "The tiled matrix multiplication kernel: Pd split into TILE_WIDTH by TILE_WIDTH tiles, one block per tile, and the block, thread, Row and Col of a chosen element of Pd.",
    caption: "Each cell of `Pd` is labelled (on a phone with `Width` 8, only in the picked tile) with the `threadIdx.x, threadIdx.y` of the thread that computes it; the numbers above and to the left are `blockIdx.x` and `blockIdx.y`. Click a cell: its block's tile is tinted, and so are the row of `Md` and the column of `Nd` that thread reads."
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "Tiles, blocks and threads of Pd"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px 14px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 6,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, /*#__PURE__*/React.createElement("code", {
    style: mono
  }, "Width")), WS.map(k => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button",
    "aria-label": `Width ${k}`
  }, btn(W === k), {
    onClick: () => setW(k)
  }), k))), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 6,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, /*#__PURE__*/React.createElement("code", {
    style: mono
  }, "TILE_WIDTH")), TILES.map(k => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button",
    "aria-label": `TILE_WIDTH ${k}`
  }, btn(T === k), {
    disabled: k > W,
    onClick: () => setT(k)
  }), k)))), /*#__PURE__*/React.createElement("p", {
    style: {
      ...readoutStyle(C),
      margin: 0
    }
  }, /*#__PURE__*/React.createElement(Segs, {
    parts: [`dimGrid(${o.grid}, ${o.grid}),`, `dimBlock(${T}, ${T}):`, `${o.blocks} block${o.blocks > 1 ? "s" : ""} of ${o.perBlock} thread${o.perBlock > 1 ? "s" : ""}`]
  })), /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: `0 0 ${VW} ${VH}`,
    role: "img",
    style: {
      width: VW,
      maxWidth: "100%",
      height: "auto",
      display: "block",
      fontFamily: "var(--font-prose)"
    },
    "aria-label": `Pd[${o.Row}][${o.Col}] is computed by thread (${o.tx}, ${o.ty}) of block (${o.bx}, ${o.by}).`
  }, /*#__PURE__*/React.createElement("text", {
    x: pX - 6,
    y: top - 13,
    textAnchor: "end",
    fontSize: FS.small,
    fill: C.muted,
    style: mono
  }, "bx"), /*#__PURE__*/React.createElement("text", {
    x: 0,
    y: pY - 8,
    fontSize: FS.small,
    fill: C.muted,
    style: mono
  }, "by"), /*#__PURE__*/React.createElement("text", {
    x: pX - 6,
    y: ndY + 12,
    textAnchor: "end",
    fontSize: FS.small,
    fill: C.muted,
    style: mono
  }, "Nd"), /*#__PURE__*/React.createElement("text", {
    x: pX + W * (cw + g) - g,
    y: pY - 8,
    textAnchor: "end",
    fontSize: FS.small,
    fill: C.muted,
    style: mono
  }, "Pd"), /*#__PURE__*/React.createElement("text", {
    x: pX - 6,
    y: pY - 8,
    textAnchor: "end",
    fontSize: FS.small,
    fill: C.muted,
    style: mono
  }, "Md"), bxLabels, byLabels, md, nd, cells)), /*#__PURE__*/React.createElement("div", {
    style: {
      borderLeft: `3px solid ${C.border}`,
      padding: "2px 0 2px 12px",
      display: "flex",
      flexDirection: "column",
      gap: 4,
      fontSize: FS.text,
      lineHeight: 1.5
    }
  }, /*#__PURE__*/React.createElement("div", null, renderCaption(`\`Pd[${o.Row} * Width + ${o.Col}]\` belongs to thread \`${nb2(o.tx, o.ty)}\` of block \`${nb2(o.bx, o.by)}\`.`)), lines.map(t => /*#__PURE__*/React.createElement("div", {
    key: t[0],
    style: {
      fontFamily: MONO,
      fontSize: FS.code
    }
  }, /*#__PURE__*/React.createElement(Segs, {
    parts: t
  })))));
}