/* AUTO-GENERATED from block-config-sm.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, Predict, btn, labelStyle, readoutStyle, useWidth, threadColor, MONO, FS, renderCaption } from "@course";
import { SM_DEVICES, blockFit } from "@course/logic";

/* Note 18's exercise: on the GT200 (512 threads per block, 1024 threads per SM, 8 blocks
   per SM, 32 threads per warp), which tile size suits the matrix multiplication, 8 x 8,
   16 x 16 or 32 x 32? blockFit in _logic.mjs applies the three limits and nothing else
   (registers and shared memory are left out, as in the exercise). After the question,
   the other buttons apply the same arithmetic to three rows of the compute capability
   table (Fermi GF100, Kepler GK110, Volta GV100). One SM is drawn as its block slots and
   its thread slots, one cell per warp of 32, each resident block in its own colour
   (colours repeat after six blocks). */

const TILES = [8, 16, 32];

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
export default function BlockConfigSm() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [answered, setAnswered] = React.useState(false);
  const [dk, setDk] = React.useState("gt200");
  const [tile, setTile] = React.useState(16);
  const dev = SM_DEVICES.find(d => d.key === dk);
  const f = blockFit(dev, tile);
  const warpsPerSM = dev.perSM / 32,
    warpsPerBlock = Math.ceil(f.T / 32);
  const perRow = narrow ? 16 : 32;
  const cell = narrow ? 17 : 18,
    g = 2;
  const slotRow = (n, filled, colorOf, label) => {
    const rows = Math.ceil(n / perRow);
    const w = Math.min(n, perRow) * (cell + g);
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        flexDirection: "column",
        gap: 4
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: FS.small,
        color: C.muted
      }
    }, label), /*#__PURE__*/React.createElement("svg", {
      viewBox: `0 0 ${w} ${rows * (cell + g)}`,
      style: {
        width: w,
        maxWidth: "100%",
        height: "auto",
        display: "block"
      },
      "aria-hidden": "true"
    }, Array.from({
      length: n
    }, (_, i) => {
      const x = i % perRow * (cell + g),
        y = Math.floor(i / perRow) * (cell + g);
      const c = i < filled ? colorOf(i) : null;
      return /*#__PURE__*/React.createElement("rect", {
        key: i,
        x: x,
        y: y,
        width: cell,
        height: cell,
        rx: 3,
        fill: c || "none",
        fillOpacity: c ? 0.75 : 0,
        stroke: c ? "none" : C.border,
        strokeDasharray: c ? undefined : "3 2"
      });
    })));
  };
  const choices = [{
    text: "8 × 8, since eight small blocks fill all eight block slots",
    correct: false
  }, {
    text: "16 × 16, since four blocks of 256 fill all 1024 thread slots",
    correct: true
  }, {
    text: "32 × 32, since one block of 1024 fills all 1024 thread slots",
    correct: false
  }];
  const limitText = !f.ok ? `A ${tile} × ${tile} block has ${f.T} threads, over the ${dev.perBlock} a block may have here: the launch fails and no block runs.` : f.limitedBy === "blocks" ? `The ${dev.blocksPerSM}-block limit stops the SM at ${f.blocks} × ${f.T} = ${f.threads} threads, ${Math.round(f.share * 100)}% of its ${dev.perSM}.` : f.limitedBy === "both" ? `${f.blocks} blocks of ${f.T} use every block slot and every thread slot.` : `${f.blocks} block${f.blocks > 1 ? "s" : ""} of ${f.T} use${f.blocks > 1 ? "" : "s"} ${f.threads} of the ${dev.perSM} thread slots (${Math.round(f.share * 100)}%), with ${dev.blocksPerSM - f.blocks} block slot${dev.blocksPerSM - f.blocks === 1 ? "" : "s"} left over${f.share < 1 ? ": no further block fits" : ""}.`;
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Choosing a block size for matrix multiplication on one SM: how many blocks of 8 \xD7 8, 16 \xD7 16 or 32 \xD7 32 threads an SM of the GT200, and of three later GPUs, can hold at once.",
    caption: answered ? "Top row: the SM's block slots. Bottom row: its thread slots, one cell per warp of 32 threads, coloured by the block holding them. Registers and shared memory, which can lower these counts further, are left out." : "The SM is drawn once you answer.",
    captionKey: answered ? "a" : "q"
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "Blocks per SM for three tile sizes"), /*#__PURE__*/React.createElement("div", {
    ref: box
  }), /*#__PURE__*/React.createElement(Predict, {
    stem: "The GT200 allows 512 threads per block, 1024 threads per SM and 8 blocks per SM, with 32 threads per warp. For the tiled matrix multiplication, which tile size keeps the most threads busy on each SM?",
    choices: choices,
    why: "16 \xD7 16: four blocks of 256 threads fill all 1024 thread slots. Eight 8 \xD7 8 blocks stop at 512 threads, and a 32 \xD7 32 block has 1024 threads, over the GT200's 512 per block.",
    onReveal: () => setAnswered(true)
  }), answered ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 6
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 6,
      alignItems: "center",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "GPU"), SM_DEVICES.map(d => /*#__PURE__*/React.createElement("button", _extends({
    key: d.key,
    type: "button",
    "aria-label": `GPU ${d.name}`
  }, btn(dk === d.key), {
    onClick: () => setDk(d.key)
  }), d.name))), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 6,
      alignItems: "center",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "tile"), TILES.map(t => /*#__PURE__*/React.createElement("button", _extends({
    key: t,
    type: "button",
    "aria-label": `tile ${t}`
  }, btn(tile === t), {
    onClick: () => setTile(t)
  }), `${t} × ${t}`)))), /*#__PURE__*/React.createElement("p", {
    style: {
      ...readoutStyle(C),
      margin: 0
    }
  }, /*#__PURE__*/React.createElement(Segs, {
    parts: [`compute capability ${dev.cc}:`, `${dev.perBlock} threads per block,`, `${dev.perSM} per SM,`, `${dev.blocksPerSM} blocks per SM`]
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10,
      minWidth: 0
    }
  }, slotRow(dev.blocksPerSM, f.blocks, i => threadColor(C, i % 6), `block slots: ${f.blocks} of ${dev.blocksPerSM}`), slotRow(warpsPerSM, f.warps, i => threadColor(C, Math.floor(i / warpsPerBlock) % 6), `thread slots: ${f.threads} of ${dev.perSM} (${f.warps} of ${warpsPerSM} warps)`)), /*#__PURE__*/React.createElement("div", {
    style: {
      borderLeft: `3px solid ${f.ok ? C.border : C.neg}`,
      padding: "2px 0 2px 12px",
      fontSize: FS.text,
      lineHeight: 1.5,
      display: "flex",
      flexDirection: "column",
      gap: 4,
      minHeight: 58
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: MONO,
      fontSize: FS.code
    }
  }, /*#__PURE__*/React.createElement(Segs, {
    parts: f.ok ? ["blocks per SM", `= min(${dev.blocksPerSM}, ${dev.perSM} / ${f.T})`, `= ${f.blocks}`] : [`${tile} × ${tile} = ${f.T} > ${dev.perBlock}`]
  })), /*#__PURE__*/React.createElement("div", null, renderCaption(limitText)))) : null);
}