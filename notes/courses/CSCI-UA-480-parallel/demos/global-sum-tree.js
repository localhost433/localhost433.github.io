/* AUTO-GENERATED from global-sum-tree.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, SumTree, btn, labelStyle, useTypeset, useWidth, FS } from "@course";
import { treeSum, naiveSum, masterWork } from "@course/logic";

/* The global sum from lecture 1 (note 01), with the lecture's numbers. Two ways to collect eight partial sums at core 0: every core sends to
   core 0, which adds them one after another; or the tree. Both are drawn at the
   same vertical scale, so the naive version is visibly taller, and height is the
   point: it is the chain of additions core 0 has to wait through (the critical
   path), not the total number of additions, which is 7 either way. In the tree the
   other additions happen in parallel with core 0's; at 1000 cores the master's chain
   is p - 1 = 999 steps naively against ceil(log2 p) = 10 in the tree. */

const L1_VALUES = [8, 19, 7, 15, 7, 13, 12, 14];
export default function GlobalSumTree() {
  const C = useColors();
  const box = React.useRef(null);
  const bw = useWidth(box);
  const narrow = bw < 480;
  const [mode, setMode] = React.useState("naive");
  const tree = React.useMemo(() => treeSum(L1_VALUES), []);
  const naive = React.useMemo(() => naiveSum(L1_VALUES), []);
  const w8 = masterWork(8),
    w1000 = masterWork(1000);
  useTypeset([]);
  return /*#__PURE__*/React.createElement(Figure, {
    title: "The global sum of eight cores' values, collected naively by core 0 or in a tree, drawn at the same vertical scale.",
    caption: `Both versions do ${w8.naive} additions and reach ${tree.total}; what differs is how many core 0 must do one after another. At 1000 cores that is ${w1000.naive} steps against ${w1000.tree}: $p - 1$ against $\\lceil \\log_2 p \\rceil$.`
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "The global sum: one master core or a tree"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "collect at core 0"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(mode === "naive"), {
    "aria-pressed": mode === "naive",
    onClick: () => setMode("naive")
  }), "every core sends to core 0"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(mode === "tree"), {
    "aria-pressed": mode === "tree",
    onClick: () => setMode("tree")
  }), "tree")), /*#__PURE__*/React.createElement("div", {
    ref: box
  }, /*#__PURE__*/React.createElement(SumTree, {
    C: C,
    mode: mode,
    rounds: tree.rounds,
    steps: naive.steps,
    values: L1_VALUES,
    levelGap: 50,
    narrow: narrow
  })), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      fontSize: FS.text,
      lineHeight: 1.5,
      borderLeft: `3px solid ${C.border}`,
      padding: "2px 0 2px 12px"
    }
  }, mode === "naive" ? `Core 0 does ${w8.naive} receives and ${w8.naive} additions, one after another.` : `Core 0 does ${w8.tree} receives and ${w8.tree} additions; the other ${w8.naive - w8.tree} additions run on other cores at the same time.`));
}