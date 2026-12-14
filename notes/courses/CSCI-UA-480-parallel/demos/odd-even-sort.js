/* AUTO-GENERATED from odd-even-sort.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, FigureSvg, Sym, btn, labelStyle, useSteps, StepNav, StepCaption, useWidth, FS } from "@course";

/* Parallel odd-even transposition sort (note 10). Four processes hold four keys each. Every key is a tile coloured by
   the process it started on, so the figure shows keys travelling to their final
   process. The sort itself is oddEvenRun below: sort locally, then for phase =
   0..p-1 pair the processes with computePartner, exchange all n/p keys, and keep
   the smaller half (lower rank) or the larger half (higher rank). Verified under
   node: the lecture's keys reproduce the table in note 10 row by row (sorted after 4 phases,
   not after 3), the reversed keys need all 4, and for p = 3..8 a reversed input
   needs exactly p phases. */

const SETS = {
  lecture: {
    label: "The lecture's keys",
    blocks: [[15, 11, 9, 16], [3, 14, 8, 7], [4, 6, 12, 10], [5, 2, 13, 1]]
  },
  reversed: {
    label: "Reversed",
    blocks: [[16, 15, 14, 13], [12, 11, 10, 9], [8, 7, 6, 5], [4, 3, 2, 1]]
  },
  near: {
    label: "One key out of place",
    blocks: [[1, 2, 3, 9], [5, 6, 7, 8], [4, 10, 11, 12], [13, 14, 15, 16]]
  }
};
function computePartner(phase, rank, p) {
  let q;
  if (phase % 2 === 0) q = rank % 2 !== 0 ? rank - 1 : rank + 1;else q = rank % 2 !== 0 ? rank + 1 : rank - 1;
  return q < 0 || q >= p ? null : q;
}

// snaps[0] = start, snaps[1] = after the local sort, snaps[2 + ph] = after phase ph.
function oddEvenRun(blocks) {
  const p = blocks.length;
  const byKey = (a, b) => a.v - b.v || a.o - b.o;
  let cur = blocks.map((b, o) => b.map(v => ({
    v,
    o
  })));
  const snaps = [{
    blocks: cur,
    partners: null
  }];
  cur = cur.map(b => [...b].sort(byKey));
  snaps.push({
    blocks: cur,
    partners: null
  });
  for (let ph = 0; ph < p; ph++) {
    const partners = cur.map((_, r) => computePartner(ph, r, p));
    const next = cur.map(b => [...b]);
    for (let r = 0; r < p; r++) {
      const q = partners[r];
      if (q === null) continue;
      const k = cur[r].length;
      const merged = [...cur[r], ...cur[q]].sort(byKey);
      next[r] = r < q ? merged.slice(0, k) : merged.slice(k);
    }
    cur = next;
    snaps.push({
      blocks: cur,
      partners,
      phase: ph
    });
  }
  return snaps;
}
const isSorted = blocks => {
  const f = blocks.flat().map(t => t.v);
  return f.every((v, i) => i === 0 || f[i - 1] <= v);
};
const TOP = 34,
  TILE = 32,
  GAP = 3,
  X0 = 74,
  BR = 224;
export default function OddEvenSort() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [set, setSet] = React.useState("lecture");
  const p = 4;
  const snaps = React.useMemo(() => oddEvenRun(SETS[set].blocks), [set]);
  const s = useSteps(snaps.length);
  const snap = snaps[s.i];
  const sorted = isSorted(snap.blocks);
  const phasesDone = Math.max(0, s.i - 1);
  const ROW = narrow ? 62 : 44;
  const BRX = narrow ? 256 : BR;
  const rowY = r => TOP + r * ROW;
  const H = TOP + p * ROW;
  const status = r => {
    if (s.i < 2) return "–"; // the caption already says what the start and the local sort did
    const q = snap.partners[r];
    if (q === null) return "idle: MPI_PROC_NULL";
    return `swap with ${q}, keep ${r < q ? "smaller" : "larger"}`;
  };
  const narrate = i => {
    const snap = snaps[i];
    if (i === 0) return "16 keys, 4 on each process, in no order.";
    if (i === 1) return "Each process sorts its own four keys, for example with qsort. Nothing has moved between processes yet.";
    const ph = snap.phase;
    const pairs = snap.partners.map((q, r) => q !== null && r < q ? `(${r}, ${q})` : null).filter(Boolean).join(" and ");
    const idle = snap.partners.map((q, r) => q === null ? r : null).filter(x => x !== null);
    return `Phase ${ph} is ${ph % 2 === 0 ? "even" : "odd"}: processes ${pairs} each exchange all four keys. The lower rank of a pair keeps the four smallest of the eight, the higher rank the four largest.` + (idle.length ? ` Process${idle.length > 1 ? "es" : ""} ${idle.join(" and ")} ${idle.length > 1 ? "have" : "has"} no partner this phase and sit${idle.length > 1 ? "" : "s"} idle.` : "");
  };
  const labels = snaps.map((x, i) => i === 0 ? "Start" : i === 1 ? "After local sort" : `After phase ${x.phase}`);
  const firstDone = Math.max(0, snaps.findIndex((x, i) => i >= 1 && isSorted(x.blocks)) - 1);
  const plural = k => `${k} phase${k === 1 ? "" : "s"}`;
  const verdictAt = i => {
    const sn = snaps[i],
      so = isSorted(sn.blocks),
      pd = Math.max(0, i - 1);
    return i < 2 ? null : so ? firstDone < pd ? `Sorted across the processes, and already sorted after ${plural(firstDone)}.` : `Sorted across the processes after ${plural(pd)}.` : `Not yet sorted across the processes: ${pd} of ${p} phases done.`;
  };
  const capAt = i => {
    const v = verdictAt(i);
    return {
      lines: [[null, narrate(i)]],
      note: v ? {
        tone: isSorted(snaps[i].blocks) ? "pos" : null,
        text: v
      } : null
    };
  };
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Parallel odd-even transposition sort stepped on four processes with four keys each, showing the pairs that exchange keys in every phase.",
    caption: "Each tile is one key, coloured by the process that held it at the start; a bracket joins the two processes that exchange keys in that phase. The loop runs all p phases even when the keys are already in order, since no process can see the whole list."
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "Odd-even transposition sort on four processes"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "keys"), Object.entries(SETS).map(([k, v]) => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(set === k), {
    "aria-pressed": set === k,
    onClick: () => {
      setSet(k);
      s.set(0);
    }
  }), v.label))), /*#__PURE__*/React.createElement("div", {
    ref: box
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${narrow ? 270 : 460} ${H + 4}`,
    maxWidth: narrow ? 320 : 520,
    align: "left",
    ariaLabel: `${labels[s.i]}: process 0 holds ${snap.blocks[0].map(t => t.v).join(", ")}; process 1 holds ${snap.blocks[1].map(t => t.v).join(", ")}; process 2 holds ${snap.blocks[2].map(t => t.v).join(", ")}; process 3 holds ${snap.blocks[3].map(t => t.v).join(", ")}.`
  }, /*#__PURE__*/React.createElement(Sym, {
    x: X0,
    y: 16,
    text: "keys held",
    size: FS.small,
    fill: C.muted
  }), narrow ? null : /*#__PURE__*/React.createElement(Sym, {
    x: BR + 18,
    y: 16,
    text: "phase just applied",
    size: FS.small,
    fill: C.muted
  }), snap.blocks.map((b, r) => /*#__PURE__*/React.createElement("g", {
    key: r
  }, /*#__PURE__*/React.createElement(Sym, {
    x: 4,
    y: rowY(r) + 18,
    text: `process ${r}`,
    size: FS.small,
    fill: C.fg
  }), b.map((t, j) => /*#__PURE__*/React.createElement("g", {
    key: j
  }, /*#__PURE__*/React.createElement("rect", {
    x: X0 + j * (TILE + GAP),
    y: rowY(r),
    width: TILE,
    height: 28,
    rx: 4,
    fill: C.T[t.o],
    opacity: 0.88
  }), /*#__PURE__*/React.createElement(Sym, {
    x: X0 + j * (TILE + GAP) + TILE / 2,
    y: rowY(r) + 19,
    text: String(t.v),
    size: FS.code,
    fill: C.ink,
    anchor: "middle",
    weight: 600,
    mono: true
  }))), /*#__PURE__*/React.createElement(Sym, {
    x: narrow ? X0 : BR + 18,
    y: rowY(r) + (narrow ? 44 : 18),
    text: status(r),
    size: narrow ? FS.meta : FS.small,
    fill: !snap.partners || snap.partners[r] === null ? C.muted : C.fg,
    mono: true
  }))), snap.partners ? snap.partners.map((q, r) => q !== null && r < q ? /*#__PURE__*/React.createElement("polyline", {
    key: r,
    points: `${X0 + 4 * (TILE + GAP) - GAP + 4},${rowY(r) + 14} ${BRX},${rowY(r) + 14} ${BRX},${rowY(q) + 14} ${X0 + 4 * (TILE + GAP) - GAP + 4},${rowY(q) + 14}`,
    fill: "none",
    stroke: C.muted,
    strokeWidth: "1.6"
  }) : null) : null)), /*#__PURE__*/React.createElement(StepCaption, {
    C: C,
    lines: capAt(s.i).lines,
    note: capAt(s.i).note,
    reserve: snaps.map((_, i) => capAt(i))
  }), /*#__PURE__*/React.createElement(StepNav, {
    s: s,
    labels: labels
  }));
}