/* AUTO-GENERATED from warp-latency.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, FigureSvg, Sym, Predict, btn, labelStyle, useWidth, renderCaption, FS } from "@course";
import { gpuWarpSchedule, GPU_LATENCIES, GPU_WARP_COUNTS } from "@course/logic";

/* One warp scheduler on one SM (note 16). Every warp runs the same program three
   times: a load from global memory, then three instructions that use the loaded value.
   The scheduler issues one instruction per cycle; it stays with a warp until that warp
   stalls on its load, then switches at no cost to the lowest-numbered ready warp
   (gpuWarpSchedule). Rows are warps, columns cycles, all on one scale (122 cycles, the
   longest run) so lengths compare across buttons. A solid cell is a load issued, a
   tinted one an instruction that uses its value (both in the warp hue, not the accent:
   nothing here is "what changed"); the thin line is a warp waiting for its load, the
   dotted one a warp that could issue but the slot went to another. A swatch key names
   them, since "dark" and "light" swap meaning in the dark theme. The bottom row is the
   issue slot, with a mark under every idle cycle. The latencies are
   scaled down: a load from a GPU's global memory takes hundreds of cycles. The
   question is not answered in the note above the figure: a round is 28 + 3 = 31
   cycles, of which a warp uses 4, so 8 warps fill it (tested in _logic.note16.test.js). */

const SCALE = 122;
const WORK = 3;
export default function WarpLatency() {
  const C = useColors();
  const box = React.useRef(null);
  const boxW = useWidth(box);
  const narrow = boxW < 560;
  const [answered, setAnswered] = React.useState(false);
  const [warps, setWarps] = React.useState(1);
  const [lat, setLat] = React.useState(28);
  const s = React.useMemo(() => gpuWarpSchedule({
    warps,
    latency: lat,
    work: WORK
  }), [warps, lat]);
  const one = React.useMemo(() => gpuWarpSchedule({
    warps: 1,
    latency: lat,
    work: WORK
  }), [lat]);
  const LAB = narrow ? 52 : 64;
  const cw = narrow ? 4 : Math.max(4, (Math.min(boxW, 680) - LAB - 10) / SCALE);
  const W = LAB + SCALE * cw + 8;
  const ROW = 15,
    GAP = 4,
    TOP = 22;
  const rows = warps;
  const slotY = TOP + rows * (ROW + GAP) + 10;
  const H = slotY + ROW + 16;
  const x = t => LAB + t * cw;

  // the longest stretch with an issue in every cycle
  let best = [0, 0],
    cur = null;
  s.cycles.forEach(c => {
    if (c.issued != null) {
      if (cur == null) cur = c.t;
      if (c.t + 1 - cur > best[1] - best[0]) best = [cur, c.t + 1];
    } else cur = null;
  });
  const full = best[1] - best[0] >= 2 * warps * (WORK + 1);
  const ratio = (s.total / one.total).toFixed(2);
  const readout = `${warps === 1 ? "One warp issues" : `${warps} warps issue`} ${s.instructions} instructions in ${s.total} cycles, and the issue slot is idle in ${s.idle} of them. ` + (warps === 1 ? `Every load leaves the slot idle for ${lat - 1} cycles, because no other warp has anything to issue.` : `One warp alone needs ${one.total} cycles for its 12, so the SM does ${warps} times the work in ${ratio} times the time. ` + (full ? `From cycle ${best[0]} to ${best[1]} no cycle is idle; the idle ones come at the start, where every warp waits for its first load, and at the end, where the warps run out of work.` : `Some cycles in every round are still idle: ${warps} warps are too few to cover a ${lat}-cycle wait.`));
  const choices = [{
    text: "2: one warp can compute while the other one waits.",
    correct: false
  }, {
    text: "8: each warp keeps the slot busy 4 cycles in every 31.",
    correct: true
  }, {
    text: "28: one warp for each cycle that a load is in flight.",
    correct: false
  }];
  const states = q => s.cycles.map(c => c.states[q] ?? null);
  const K = {
    issue: C.T[0]
  };
  const swatch = draw => /*#__PURE__*/React.createElement("svg", {
    width: "18",
    height: "12",
    "aria-hidden": "true",
    style: {
      flex: "0 0 auto"
    }
  }, draw);
  const key = [["load issued", swatch(/*#__PURE__*/React.createElement("rect", {
    x: "3",
    y: "0",
    width: "12",
    height: "12",
    fill: K.issue
  }))], ["use of the value", swatch(/*#__PURE__*/React.createElement("rect", {
    x: "3",
    y: "0",
    width: "12",
    height: "12",
    fill: K.issue,
    opacity: "0.4"
  }))], ["waiting for memory", swatch(/*#__PURE__*/React.createElement("rect", {
    x: "0",
    y: "5",
    width: "18",
    height: "2",
    fill: C.muted,
    opacity: "0.75"
  }))], ["ready, slot taken", swatch([0, 6, 12].map(d => /*#__PURE__*/React.createElement("rect", {
    key: d,
    x: d + 1,
    y: "5",
    width: "3",
    height: "2",
    fill: K.issue,
    opacity: "0.8"
  })))], ["idle cycle", swatch(/*#__PURE__*/React.createElement("rect", {
    x: "3",
    y: "4",
    width: "12",
    height: "4",
    fill: C.neg
  }))]];
  return /*#__PURE__*/React.createElement(Figure, {
    title: "One warp scheduler issuing from one to eight warps, each of which loads from global memory and then uses the value, with the cycles in which the issue slot sits idle.",
    caption: answered ? "Each row is a warp and each column a cycle, on one scale for every setting; the bottom row is the issue slot." : "Each warp loads a value from global memory and then runs three instructions that use it, three times over. The scheduler issues one instruction per cycle, from any warp that is not waiting.",
    captionKey: answered ? "a" : "q"
  }, /*#__PURE__*/React.createElement(Predict, {
    stem: "A load takes 28 cycles before its value can be used, and each warp has three instructions to run on every value it loads. About how many warps does the scheduler need so that, once they are all running, no cycle goes idle?",
    choices: choices,
    why: "A warp issues its load, waits 28 cycles, then issues three instructions and the next load: a round of 31 cycles in which it uses the issue slot 4 times. Filling all 31 cycles takes 31 / 4, about 8 warps. With 28 warps, most of them would just be waiting for the slot.",
    onReveal: () => {
      setAnswered(true);
      setLat(28);
      setWarps(8);
    }
  }), answered ? /*#__PURE__*/React.createElement("div", {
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
  }, "warps"), GPU_WARP_COUNTS.map(k => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(warps === k), {
    onClick: () => setWarps(k)
  }), String(k)))), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 6,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "load latency"), GPU_LATENCIES.map(k => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(lat === k), {
    onClick: () => setLat(k)
  }), `${k} cycles`)))) : null, /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      overflowX: narrow ? "auto" : "visible"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: narrow ? W : "auto"
    }
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${W} ${H}`,
    maxWidth: narrow ? W : 680,
    align: "left",
    ariaLabel: `${warps} warp${warps > 1 ? "s" : ""}, load latency ${lat} cycles: ${s.instructions} instructions in ${s.total} cycles, ${s.idle} idle cycles.`
  }, [0, 20, 40, 60, 80, 100, 120].map(t => /*#__PURE__*/React.createElement("g", {
    key: t
  }, /*#__PURE__*/React.createElement("line", {
    x1: x(t),
    y1: TOP - 4,
    x2: x(t),
    y2: slotY + ROW,
    stroke: C.border,
    strokeWidth: "1"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: x(t),
    y: TOP - 8,
    text: String(t),
    size: FS.meta,
    fill: C.muted,
    anchor: t === 0 ? "start" : "middle",
    mono: true
  }))), Array.from({
    length: rows
  }, (_, q) => {
    const y = TOP + q * (ROW + GAP);
    const st = states(q);
    return /*#__PURE__*/React.createElement("g", {
      key: q
    }, /*#__PURE__*/React.createElement(Sym, {
      x: 0,
      y: y + ROW - 3,
      text: narrow ? `w${q}` : `warp ${q}`,
      size: FS.small,
      fill: C.fg
    }), st.map((v, t) => {
      if (v === "ld" || v === "op") return /*#__PURE__*/React.createElement("rect", {
        key: t,
        x: x(t),
        y: y,
        width: Math.max(1, cw - 0.6),
        height: ROW,
        fill: K.issue,
        opacity: v === "ld" ? 1 : 0.4
      });
      if (v === "mem") return /*#__PURE__*/React.createElement("rect", {
        key: t,
        x: x(t),
        y: y + ROW / 2 - 1,
        width: cw,
        height: 2,
        fill: C.muted,
        opacity: 0.75
      });
      if (v === "ready") return /*#__PURE__*/React.createElement("rect", {
        key: t,
        x: x(t) + cw * 0.3,
        y: y + ROW / 2 - 1,
        width: Math.max(1, cw * 0.4),
        height: 2,
        fill: K.issue,
        opacity: 0.8
      });
      return null;
    }));
  }), /*#__PURE__*/React.createElement(Sym, {
    x: 0,
    y: slotY + ROW - 3,
    text: narrow ? "slot" : "issue slot",
    size: FS.small,
    fill: C.fg
  }), s.cycles.map(c => c.issued != null ? /*#__PURE__*/React.createElement("rect", {
    key: c.t,
    x: x(c.t),
    y: slotY,
    width: Math.max(1, cw - 0.6),
    height: ROW,
    fill: C.fg,
    opacity: 0.55
  }) : /*#__PURE__*/React.createElement("rect", {
    key: c.t,
    x: x(c.t),
    y: slotY + ROW + 3,
    width: Math.max(1, cw - 0.6),
    height: 4,
    fill: C.neg
  }))))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "4px 14px",
      fontSize: FS.small,
      color: C.muted
    }
  }, key.map(([t, sw]) => /*#__PURE__*/React.createElement("span", {
    key: t,
    style: {
      display: "inline-flex",
      gap: 6,
      alignItems: "center",
      whiteSpace: "nowrap"
    }
  }, sw, t))), answered ? /*#__PURE__*/React.createElement("div", {
    style: {
      borderLeft: `3px solid ${C.border}`,
      padding: "2px 0 2px 12px",
      fontSize: FS.text,
      lineHeight: 1.5
    }
  }, renderCaption(readout)) : null);
}