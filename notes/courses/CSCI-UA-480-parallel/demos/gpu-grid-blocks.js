/* AUTO-GENERATED from gpu-grid-blocks.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, btn, labelStyle, useWidth, renderCaption, MONO, FS } from "@course";
import { gpuGridMap } from "@course/logic";

/* The scalar loop over float A[4][8] (A[i][j]++ for every i, j) as a grid of thread
   blocks (note 16). Each cell of A is one thread's work; its tint names the block, its
   text the thread inside the block, both written "row,column". Two layouts of the same
   32 threads: a grid of (4x1) blocks of (8x1) threads, one block per row of A, and a
   grid of (2x2) blocks of (4x2) threads, one block per 2-by-4 tile. Below, the blocks
   as the chip-level scheduler hands them out, in order, to 1 to 4 SMs: block k goes to
   SM k mod S, so with more blocks than SMs some wait their turn (gpuGridMap). Clicking
   a cell names its block, its thread, its SM and its lane in the block's warp. */

const LAYOUTS = [["rows", "(4x1) blocks of (8x1) threads"], ["tiles", "(2x2) blocks of (4x2) threads"]];
const SMS = [1, 2, 3, 4];
const tint = (hue, pct) => `color-mix(in srgb, ${hue} ${pct}%, transparent)`;
export default function GpuGridBlocks() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [layout, setLayout] = React.useState("tiles");
  const [sms, setSms] = React.useState(3);
  const [sel, setSel] = React.useState([3, 5]);
  const g = React.useMemo(() => gpuGridMap(layout, sms), [layout, sms]);
  const cell = g.cells.find(c => c.i === sel[0] && c.j === sel[1]);
  const blk = g.blocks[cell.block];
  const hue = k => C.T[k % 4];
  const where = blk.wave === 0 ? `runs on SM ${blk.sm} from the start` : `waits on SM ${blk.sm} behind block \`${g.sms[blk.sm][blk.wave - 1].label}\``;
  const map = layout === "rows" ? "Block `0,i` computes row `i`, and its thread `0,j` computes column `j`." : "Block `r,c` computes rows `2r` and `2r+1`, columns `4c` to `4c+3`; its thread `a,b` computes `A[2r+a][4c+b]`.";
  const readout = `\`A[${cell.i}][${cell.j}]\` is computed by thread \`${cell.thread}\` of block \`${blk.label}\`, which ${where}. ` + `The block's ${g.perBlock} threads fill one warp: this thread is lane ${cell.lane}, and ${g.lanesTotal - g.lanesUsed} of the warp's ${g.lanesTotal} lanes have no thread.`;
  const cw = narrow ? 34 : 54,
    ch = narrow ? 34 : 38,
    lab = narrow ? 26 : 40;
  return /*#__PURE__*/React.createElement(Figure, {
    title: "The loop over A[4][8] as a grid of thread blocks: which block and thread compute each element, and how the blocks are handed out to the streaming multiprocessors.",
    caption: "The tint of a cell is its block and the text is the thread inside the block, both as row,column. Click a cell to follow it to its SM."
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 6
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: 6,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "grid"), LAYOUTS.map(([k, t]) => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(layout === k), {
    onClick: () => setLayout(k)
  }), t))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: 6,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "SMs"), SMS.map(k => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(sms === k), {
    onClick: () => setSms(k)
  }), String(k))))), /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    role: "group",
    "aria-label": "The array A, one button per element",
    style: {
      display: "grid",
      gridTemplateColumns: `${lab}px repeat(8, ${cw}px)`,
      gap: 3,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO,
      fontSize: FS.small,
      color: C.muted
    }
  }, "A"), Array.from({
    length: 8
  }, (_, j) => /*#__PURE__*/React.createElement("span", {
    key: j,
    style: {
      fontFamily: MONO,
      fontSize: FS.small,
      color: C.muted,
      textAlign: "center"
    }
  }, narrow ? j : `j=${j}`)), Array.from({
    length: 4
  }, (_, i) => /*#__PURE__*/React.createElement(React.Fragment, {
    key: i
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO,
      fontSize: FS.small,
      color: C.muted
    }
  }, narrow ? i : `i=${i}`), Array.from({
    length: 8
  }, (_, j) => {
    const c = g.cells[i * 8 + j];
    const on = sel[0] === i && sel[1] === j;
    return /*#__PURE__*/React.createElement("button", {
      key: j,
      type: "button",
      "aria-label": `A[${i}][${j}]`,
      "aria-pressed": on,
      onClick: () => setSel([i, j]),
      style: {
        all: "unset",
        cursor: "pointer",
        height: ch,
        borderRadius: 4,
        textAlign: "center",
        lineHeight: `${ch}px`,
        fontFamily: MONO,
        fontSize: narrow ? FS.meta : FS.small,
        color: C.fg,
        background: tint(hue(c.block), 26),
        border: `1px solid ${on ? C.acc : C.border}`,
        boxShadow: on ? `inset 0 0 0 1px ${C.acc}` : "none",
        boxSizing: "border-box"
      }
    }, c.thread);
  })))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: `repeat(${narrow ? Math.min(sms, 2) : sms}, minmax(0, 1fr))`,
      gap: 8,
      maxWidth: lab + 8 * (cw + 3)
    }
  }, g.sms.map((list, s) => /*#__PURE__*/React.createElement("div", {
    key: s,
    style: {
      background: tint(C.fg, 6),
      borderTop: `3px solid ${C.mid}`,
      borderRadius: 4,
      padding: "6px 8px",
      display: "flex",
      flexDirection: "column",
      gap: 6,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: FS.small,
      color: C.muted
    }
  }, "SM ", s), Array.from({
    length: g.waves
  }, (_, w) => {
    const b = list[w];
    if (!b) return /*#__PURE__*/React.createElement("span", {
      key: w,
      style: {
        height: 26,
        fontFamily: MONO,
        fontSize: FS.small,
        color: C.muted,
        lineHeight: "26px"
      }
    }, "\u2013");
    const on = b.k === blk.k;
    return /*#__PURE__*/React.createElement("span", {
      key: w,
      style: {
        height: 26,
        lineHeight: "24px",
        boxSizing: "border-box",
        padding: "0 6px",
        borderRadius: 4,
        whiteSpace: "nowrap",
        overflow: "hidden",
        fontSize: FS.small,
        background: tint(hue(b.k), 26),
        border: `1px solid ${on ? C.acc : C.border}`,
        boxShadow: on ? `inset 0 0 0 1px ${C.acc}` : "none"
      }
    }, "block ", /*#__PURE__*/React.createElement("span", {
      style: {
        fontFamily: MONO
      }
    }, b.label), w > 0 ? /*#__PURE__*/React.createElement("span", {
      style: {
        color: C.muted
      }
    }, narrow ? "" : " (waits)") : null);
  }))))), /*#__PURE__*/React.createElement("div", {
    style: {
      borderLeft: `3px solid ${C.border}`,
      padding: "2px 0 2px 12px",
      fontSize: FS.text,
      lineHeight: 1.5,
      display: "flex",
      flexDirection: "column",
      gap: 4
    }
  }, /*#__PURE__*/React.createElement("div", null, renderCaption(map)), /*#__PURE__*/React.createElement("div", null, renderCaption(readout))));
}