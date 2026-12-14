/* AUTO-GENERATED from occupancy-g80.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, Predict, btn, labelStyle, useWidth, threadColor, MONO, FS, renderCaption } from "@course";
import { G80_SM, smOccupancy } from "@course/logic";

/* Note 19: how registers and shared memory limit the blocks one SM holds, on the G80
   (768 threads, 8 blocks, 8,192 registers and 16 KB of shared memory per SM, 512 threads
   per block). smOccupancy in _logic.mjs turns each limit into a count of blocks and takes
   the smallest; allocation granularity is ignored, as in the G80 examples. The question
   comes first: 256-thread blocks whose threads go from 10 to 11 registers. After it,
   buttons for threads per block, registers per thread and shared memory per block; one
   row per limit with its arithmetic, the binding ones marked, and the SM's thread slots
   drawn one cell per warp of 32, coloured by block. */

const THREADS = [64, 128, 256, 512];
const REGS = [8, 10, 11, 16, 20];
const SMEM = [0, 2, 4, 5, 8]; // KB per block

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
export default function OccupancyG80() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [answered, setAnswered] = React.useState(false);
  const [threads, setThreads] = React.useState(256);
  const [regs, setRegs] = React.useState(11);
  const [kb, setKb] = React.useState(0);
  const dev = G80_SM;
  const o = smOccupancy(dev, {
    threads,
    regs,
    smem: kb * 1024
  });
  const rows = [{
    key: "threads",
    label: "thread slots",
    math: `${dev.threadsPerSM} / ${threads}`,
    n: o.limits.threads
  }, {
    key: "blocks",
    label: "block slots",
    math: `${dev.blocksPerSM}`,
    n: o.limits.blocks
  }, {
    key: "regs",
    label: "registers",
    math: `${dev.regsPerSM} / (${regs} × ${threads})`,
    n: o.limits.regs
  }, {
    key: "smem",
    label: "shared memory",
    math: kb ? `16 KB / ${kb} KB` : "not used",
    n: o.limits.smem
  }];
  const warps = dev.threadsPerSM / 32,
    wpb = threads / 32,
    filled = o.blocks * wpb;
  const perRow = narrow ? 12 : 24,
    cell = narrow ? 18 : 18,
    g = 2;
  const sw = Math.min(warps, perRow) * (cell + g),
    sh = Math.ceil(warps / perRow) * (cell + g);
  const choices = [{
    text: "768, since 11 registers each still fit for most threads"
  }, {
    text: "744, since $8{,}192 / 11$ rounds down to 744 threads"
  }, {
    text: "512, since blocks come whole and a third does not fit",
    correct: true
  }, {
    text: "256, since each block now needs over half the registers"
  }];
  return /*#__PURE__*/React.createElement(Figure, {
    title: "How registers and shared memory limit the blocks a G80 SM holds: each limit gives a number of blocks, and the SM takes the smallest.",
    caption: answered ? "Each row turns one limit of the SM into a number of blocks; the SM holds the smallest, and the rows that reach it are marked. Cells below are the SM's 24 warps of thread slots, coloured by block." : "The limits are drawn once you answer.",
    captionKey: answered ? "a" : "q"
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "Blocks per SM under register and shared-memory limits"), /*#__PURE__*/React.createElement("div", {
    ref: box
  }), /*#__PURE__*/React.createElement(Predict, {
    stem: "A G80 SM has 8,192 registers and room for 768 threads in up to 8 blocks. A kernel runs in blocks of 256 threads, and each thread uses 10 registers, so 3 blocks fill the SM. A code change makes each thread use 11 registers. How many threads does an SM hold now?",
    choices: choices,
    why: "Three blocks would need $3 \\times 256 \\times 11 = 8{,}448$ registers, more than 8,192. The SM takes blocks whole, so it holds two: 512 threads, a third fewer than before. 744 would be right only if threads could be added one at a time.",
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
    style: narrow ? {
      ...labelStyle(C),
      flexBasis: "100%"
    } : labelStyle(C)
  }, "threads per block"), THREADS.map(t => /*#__PURE__*/React.createElement("button", _extends({
    key: t,
    type: "button",
    "aria-label": `threads per block ${t}`
  }, btn(threads === t), {
    onClick: () => setThreads(t)
  }), t))), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 6,
      alignItems: "center",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: narrow ? {
      ...labelStyle(C),
      flexBasis: "100%"
    } : labelStyle(C)
  }, "registers per thread"), REGS.map(r => /*#__PURE__*/React.createElement("button", _extends({
    key: r,
    type: "button",
    "aria-label": `registers per thread ${r}`
  }, btn(regs === r), {
    onClick: () => setRegs(r)
  }), r))), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 6,
      alignItems: "center",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: narrow ? {
      ...labelStyle(C),
      flexBasis: "100%"
    } : labelStyle(C)
  }, "shared memory per block"), SMEM.map(k => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button",
    "aria-label": `shared memory per block ${k} KB`
  }, btn(kb === k), {
    onClick: () => setKb(k)
  }), k ? `${k} KB` : "none")))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: narrow ? "minmax(0, 1fr) auto" : "9em minmax(0, 1fr) auto",
      gap: "4px 12px",
      alignItems: "baseline",
      maxWidth: 520
    }
  }, rows.map(r => {
    const bind = o.binding.includes(r.key);
    const n = r.n === Infinity ? "–" : `${r.n} block${r.n === 1 ? "" : "s"}`;
    const cells = [/*#__PURE__*/React.createElement("span", {
      key: "l",
      style: {
        fontSize: FS.text,
        borderLeft: `3px solid ${bind ? C.acc : "transparent"}`,
        paddingLeft: 8
      }
    }, r.label, narrow ? /*#__PURE__*/React.createElement("span", {
      style: {
        display: "block",
        fontFamily: MONO,
        fontSize: FS.code,
        color: C.muted
      }
    }, r.math) : null), narrow ? null : /*#__PURE__*/React.createElement("span", {
      key: "m",
      style: {
        fontFamily: MONO,
        fontSize: FS.code,
        color: C.muted
      }
    }, r.math), /*#__PURE__*/React.createElement("span", {
      key: "n",
      style: {
        fontFamily: MONO,
        fontSize: FS.code,
        textAlign: "right",
        fontWeight: bind ? 700 : 400
      }
    }, n)];
    return /*#__PURE__*/React.createElement(React.Fragment, {
      key: r.key
    }, cells.filter(Boolean));
  })), /*#__PURE__*/React.createElement("div", {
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
  }, `thread slots: ${o.threads} of ${dev.threadsPerSM} (${filled} of ${warps} warps)`), /*#__PURE__*/React.createElement("svg", {
    viewBox: `0 0 ${sw} ${sh}`,
    style: {
      width: sw,
      maxWidth: "100%",
      height: "auto",
      display: "block"
    },
    "aria-hidden": "true"
  }, Array.from({
    length: warps
  }, (_, i) => {
    const x = i % perRow * (cell + g),
      y = Math.floor(i / perRow) * (cell + g);
    const c = i < filled ? threadColor(C, Math.floor(i / wpb) % 6) : null;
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
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      borderLeft: `3px solid ${C.border}`,
      padding: "2px 0 2px 12px",
      fontSize: FS.text,
      lineHeight: 1.5,
      minHeight: 46
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: MONO,
      fontSize: FS.code
    }
  }, /*#__PURE__*/React.createElement(Segs, {
    parts: [`blocks per SM = ${o.blocks},`, `threads per SM = ${o.blocks} × ${threads} = ${o.threads}`]
  })), /*#__PURE__*/React.createElement("div", null, renderCaption(o.threads === dev.threadsPerSM ? "Every thread slot is in use." : `${dev.threadsPerSM - o.threads} thread slots stay empty.`)))) : null);
}