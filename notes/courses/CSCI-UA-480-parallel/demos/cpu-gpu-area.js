/* AUTO-GENERATED from cpu-gpu-area.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useColors, Figure, FigureSvg, Sym, useWidth, FS } from "@course";

/* Where a CPU and a GPU spend their chip area (note 16), redrawn after the comparison in
   NVIDIA's CUDA programming guide. Left, a four-core CPU: each core with its own control
   logic and L1, an L2 for each pair of cores, a shared L3, then DRAM. Right, a GPU: rows
   of small cores, each row with a thin strip of control logic and L1, one L2, then DRAM.
   Proportions are schematic, not measured from a die. Colour marks the kind of area:
   compute, control, cache; DRAM is outside the chip in both. Below 560px the two panels
   stack. */

const tint = (hue, pct) => `color-mix(in srgb, ${hue} ${pct}%, transparent)`;
function Block({
  x,
  y,
  w,
  h,
  fill,
  C,
  label,
  size = FS.small
}) {
  return /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("rect", {
    x: x,
    y: y,
    width: w,
    height: h,
    rx: 2,
    fill: fill,
    stroke: C.border,
    strokeWidth: "1"
  }), label ? /*#__PURE__*/React.createElement(Sym, {
    x: x + w / 2,
    y: y + h / 2 + size * 0.36,
    text: label,
    size: size,
    fill: C.fg,
    anchor: "middle"
  }) : null);
}
function CpuPanel({
  C,
  K
}) {
  const cores = [[0, 0], [1, 0], [0, 1], [1, 1]];
  return /*#__PURE__*/React.createElement("g", null, cores.map(([cx, cy]) => {
    const x = 8 + cx * 146,
      y = 8 + cy * 64;
    return /*#__PURE__*/React.createElement("g", {
      key: `${cx}${cy}`
    }, /*#__PURE__*/React.createElement(Block, {
      C: C,
      x: x,
      y: y,
      w: 102,
      h: 42,
      fill: K.core,
      label: "core"
    }), /*#__PURE__*/React.createElement(Block, {
      C: C,
      x: x + 104,
      y: y,
      w: 36,
      h: 58,
      fill: K.ctrl,
      label: "ctrl",
      size: FS.meta
    }), /*#__PURE__*/React.createElement(Block, {
      C: C,
      x: x,
      y: y + 44,
      w: 102,
      h: 14,
      fill: K.cache,
      label: "L1",
      size: FS.meta
    }));
  }), /*#__PURE__*/React.createElement(Block, {
    C: C,
    x: 8,
    y: 136,
    w: 140,
    h: 22,
    fill: K.cache,
    label: "L2"
  }), /*#__PURE__*/React.createElement(Block, {
    C: C,
    x: 154,
    y: 136,
    w: 140,
    h: 22,
    fill: K.cache,
    label: "L2"
  }), /*#__PURE__*/React.createElement(Block, {
    C: C,
    x: 8,
    y: 162,
    w: 286,
    h: 30,
    fill: K.cache,
    label: "L3"
  }), /*#__PURE__*/React.createElement(Block, {
    C: C,
    x: 8,
    y: 204,
    w: 286,
    h: 30,
    fill: K.dram,
    label: "DRAM"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: 151,
    y: 252,
    text: "CPU: optimized for latency",
    size: FS.small,
    fill: C.muted,
    anchor: "middle"
  }));
}
function GpuPanel({
  C,
  K
}) {
  const ROWS = 12,
    COLS = 16,
    x0 = 22,
    y0 = 8,
    cw = (294 - x0) / COLS,
    rh = 152 / ROWS;
  return /*#__PURE__*/React.createElement("g", null, Array.from({
    length: ROWS
  }, (_, r) => /*#__PURE__*/React.createElement("g", {
    key: r
  }, /*#__PURE__*/React.createElement("rect", {
    x: 8,
    y: y0 + r * rh,
    width: 12,
    height: rh / 2,
    fill: K.ctrl,
    stroke: C.border,
    strokeWidth: "0.6"
  }), /*#__PURE__*/React.createElement("rect", {
    x: 8,
    y: y0 + r * rh + rh / 2,
    width: 12,
    height: rh / 2,
    fill: K.cache,
    stroke: C.border,
    strokeWidth: "0.6"
  }), Array.from({
    length: COLS
  }, (_, c) => /*#__PURE__*/React.createElement("rect", {
    key: c,
    x: x0 + c * cw,
    y: y0 + r * rh,
    width: cw - 1,
    height: rh - 1,
    fill: K.core,
    stroke: C.border,
    strokeWidth: "0.6"
  })))), /*#__PURE__*/React.createElement(Block, {
    C: C,
    x: 8,
    y: 166,
    w: 286,
    h: 26,
    fill: K.cache,
    label: "L2"
  }), /*#__PURE__*/React.createElement(Block, {
    C: C,
    x: 8,
    y: 204,
    w: 286,
    h: 30,
    fill: K.dram,
    label: "DRAM, about 10x the bandwidth"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: 151,
    y: 252,
    text: "GPU: optimized for throughput",
    size: FS.small,
    fill: C.muted,
    anchor: "middle"
  }));
}
export default function CpuGpuArea() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const K = {
    core: tint(C.T[2], 34),
    ctrl: tint(C.T[1], 40),
    cache: tint(C.T[0], 26),
    dram: tint(C.fg, 10)
  };
  const key = /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "4px 14px",
      fontSize: FS.small,
      color: C.muted
    }
  }, [["compute", K.core], ["control logic", K.ctrl], ["cache", K.cache], ["off-chip memory", K.dram]].map(([t, f]) => /*#__PURE__*/React.createElement("span", {
    key: t,
    style: {
      display: "inline-flex",
      gap: 6,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      width: 12,
      height: 12,
      borderRadius: 2,
      background: f,
      border: `1px solid ${C.border}`
    }
  }), t)));
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Where a CPU and a GPU spend their chip area: a few large cores with control logic and deep caches, against many small cores sharing thin strips of control and cache.",
    caption: "Schematic, not to scale. Each row of GPU cores shares the thin strip of control logic and L1 cache at its left."
  }, /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      display: "flex",
      flexDirection: narrow ? "column" : "row",
      gap: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: "1 1 0",
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: "0 0 302 260",
    maxWidth: 330,
    align: "left",
    ariaLabel: "A four-core CPU: per core a large compute area, control logic and L1; two L2 caches, a large L3, then DRAM."
  }, /*#__PURE__*/React.createElement(CpuPanel, {
    C: C,
    K: K
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: "1 1 0",
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: "0 0 302 260",
    maxWidth: 330,
    align: "left",
    ariaLabel: "A GPU: twelve rows of sixteen small cores, each row with a thin strip of control logic and L1, one L2, then DRAM with about ten times the bandwidth."
  }, /*#__PURE__*/React.createElement(GpuPanel, {
    C: C,
    K: K
  })))), key);
}