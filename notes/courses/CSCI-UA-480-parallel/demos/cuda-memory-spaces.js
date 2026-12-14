/* AUTO-GENERATED from cuda-memory-spaces.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useColors, Figure, useWidth, FS } from "@course";

/* The CUDA memory model of note 19: a grid of two blocks, each block with its shared
   memory and two threads, each thread with its registers; global and constant memory for
   the whole grid; the host beside them. Arrows give the direction of access: a thread
   reads and writes its registers, its block's shared memory and global memory, and only
   reads constant memory; the host reads and writes global and constant memory. Fills
   separate on-chip storage from DRAM. Below 560px the two blocks stack. Schematic: sizes
   are not to scale. */

const tint = (hue, pct) => `color-mix(in srgb, ${hue} ${pct}%, transparent)`;
function Rect({
  C,
  x,
  y,
  w,
  h,
  fill,
  label,
  sub,
  stroke
}) {
  return /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("rect", {
    x: x,
    y: y,
    width: w,
    height: h,
    rx: 3,
    fill: fill || "none",
    stroke: stroke || C.border,
    strokeWidth: 1
  }), label ? /*#__PURE__*/React.createElement("text", {
    x: x + w / 2,
    y: y + h / 2 + (sub ? -2 : 4),
    textAnchor: "middle",
    fontSize: FS.small,
    fill: C.fg
  }, label) : null, sub ? /*#__PURE__*/React.createElement("text", {
    x: x + w / 2,
    y: y + h / 2 + 12,
    textAnchor: "middle",
    fontSize: FS.meta,
    fill: C.muted
  }, sub) : null);
}
export default function CudaMemorySpaces() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const K = {
    chip: tint(C.T[2], 26),
    dram: tint(C.fg, 9),
    thread: tint(C.T[0], 16)
  };
  const arrow = (x1, y1, x2, y2, both = true) => /*#__PURE__*/React.createElement("line", {
    x1: x1,
    y1: y1,
    x2: x2,
    y2: y2,
    stroke: C.muted,
    strokeWidth: 1.4,
    markerEnd: "url(#mem-arrow)",
    markerStart: both ? "url(#mem-arrow)" : undefined
  });

  // geometry: wide puts the blocks side by side, narrow stacks them
  const L = narrow ? {
    VW: 316,
    gx: 52,
    gw: 260,
    bw: 230,
    bh: 164,
    bpos: b => [76, 34 + b * 176],
    gTop: 4
  } : {
    VW: 612,
    gx: 82,
    gw: 524,
    bw: 236,
    bh: 172,
    bpos: b => [96 + b * 252, 34],
    gTop: 4
  };
  const lastBlockBottom = L.bpos(1)[1] + L.bh;
  const memX = narrow ? 76 : 96,
    memW = narrow ? 230 : 488;
  const gY = lastBlockBottom + 34,
    cY = gY + 48,
    memH = 34;
  const VH = cY + memH + 14;
  const block = b => {
    const [x, y] = L.bpos(b);
    const tw = (L.bw - 30) / 2;
    const tx = t => x + 10 + t * (tw + 10);
    return /*#__PURE__*/React.createElement("g", {
      key: b
    }, /*#__PURE__*/React.createElement("rect", {
      x: x,
      y: y,
      width: L.bw,
      height: L.bh,
      rx: 4,
      fill: tint(C.fg, 3),
      stroke: C.border
    }), /*#__PURE__*/React.createElement("text", {
      x: x + 8,
      y: y + 16,
      fontSize: FS.small,
      fill: C.muted
    }, `block (${b}, 0)`), /*#__PURE__*/React.createElement(Rect, {
      C: C,
      x: x + 10,
      y: y + 24,
      w: L.bw - 20,
      h: 30,
      fill: K.chip,
      label: "shared memory"
    }), [0, 1].map(t => /*#__PURE__*/React.createElement("g", {
      key: t
    }, /*#__PURE__*/React.createElement(Rect, {
      C: C,
      x: tx(t),
      y: y + 80,
      w: tw * 0.66,
      h: 26,
      fill: K.chip,
      label: "registers"
    }), /*#__PURE__*/React.createElement(Rect, {
      C: C,
      x: tx(t),
      y: y + 128,
      w: tw,
      h: 30,
      fill: K.thread,
      label: `thread (${t}, 0)`
    }), arrow(tx(t) + tw * 0.33, y + 109, tx(t) + tw * 0.33, y + 125), arrow(tx(t) + tw * 0.84, y + 125, tx(t) + tw * 0.84, y + 57))));
  };

  // a thread to global memory: from each bottom block's threads (wide) or one lane down the side (narrow)
  const toGlobal = [];
  for (const b of narrow ? [1] : [0, 1]) {
    const [x, y] = L.bpos(b);
    const tw = (L.bw - 30) / 2;
    for (const t of [0, 1]) {
      const cx = x + 10 + t * (tw + 10) + tw * 0.5;
      toGlobal.push(/*#__PURE__*/React.createElement("g", {
        key: `${b}${t}`
      }, arrow(cx, y + 161, cx, gY - 3)));
    }
  }
  // narrow: block 0's threads reach global memory down the left gutter, past block 1
  const gutter = narrow ? /*#__PURE__*/React.createElement("polyline", {
    points: `${L.bpos(0)[0] + 8},${L.bpos(0)[1] + 143} ${L.gx + 12},${L.bpos(0)[1] + 143} ${L.gx + 12},${gY + 8} ${memX - 3},${gY + 8}`,
    fill: "none",
    stroke: C.muted,
    strokeWidth: 1.4,
    markerStart: "url(#mem-arrow)",
    markerEnd: "url(#mem-arrow)"
  }) : null;
  // constant: read-only for kernels; one dashed arrow from its bar up the right margin to a thread
  const rx = memX + memW + 10,
    thY = L.bpos(1)[1] + 143,
    thRight = L.bpos(1)[0] + L.bw - 10;
  return /*#__PURE__*/React.createElement(Figure, {
    title: "The CUDA memory spaces: each thread has registers, each block shared memory, and the whole grid global and constant memory, which the host also reads and writes.",
    caption: "Arrows show who can read (head at the reader) and write each memory. On-chip storage is tinted; global and constant memory are DRAM. Constant memory is read-only for kernels and cached, so a value every thread reads at once costs one access."
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "CUDA memory spaces"), /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: `0 0 ${L.VW} ${VH}`,
    role: "img",
    "aria-label": "Grid of two blocks; each block has shared memory and two threads with registers; global and constant memory below; the host beside them.",
    style: {
      width: L.VW,
      maxWidth: "100%",
      height: "auto",
      display: "block",
      fontFamily: "var(--font-prose)"
    }
  }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("marker", {
    id: "mem-arrow",
    markerWidth: "8",
    markerHeight: "8",
    refX: "6.5",
    refY: "4",
    orient: "auto-start-reverse",
    markerUnits: "userSpaceOnUse"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M1,1 L7,4 L1,7 Z",
    fill: C.muted
  }))), /*#__PURE__*/React.createElement("rect", {
    x: L.gx,
    y: L.gTop,
    width: L.gw,
    height: VH - L.gTop - 4,
    rx: 5,
    fill: "none",
    stroke: C.border
  }), /*#__PURE__*/React.createElement("text", {
    x: L.gx + 8,
    y: L.gTop + 18,
    fontSize: FS.small,
    fill: C.muted
  }, "grid"), block(0), block(1), toGlobal, gutter, /*#__PURE__*/React.createElement(Rect, {
    C: C,
    x: memX,
    y: gY,
    w: memW,
    h: memH,
    fill: K.dram,
    label: "global memory"
  }), /*#__PURE__*/React.createElement(Rect, {
    C: C,
    x: memX,
    y: cY,
    w: memW,
    h: memH,
    fill: K.dram,
    label: "constant memory"
  }), narrow ? null : /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("polyline", {
    points: `${memX + memW},${cY + memH / 2} ${rx},${cY + memH / 2} ${rx},${thY} ${thRight + 3},${thY}`,
    fill: "none",
    stroke: C.muted,
    strokeWidth: 1.4,
    strokeDasharray: "4 3",
    markerEnd: "url(#mem-arrow)"
  }), /*#__PURE__*/React.createElement("text", {
    x: rx - 4,
    y: cY - 3,
    textAnchor: "end",
    fontSize: FS.meta,
    fill: C.muted
  }, "read only")), /*#__PURE__*/React.createElement(Rect, {
    C: C,
    x: narrow ? 4 : 8,
    y: gY,
    w: narrow ? 46 : 60,
    h: cY + memH - gY,
    fill: "none",
    label: "host"
  }), arrow(narrow ? 53 : 71, gY + memH / 2, memX - 3, gY + memH / 2), arrow(narrow ? 53 : 71, cY + memH / 2, memX - 3, cY + memH / 2))));
}