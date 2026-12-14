/* AUTO-GENERATED from contrastive-batch-matrix.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useClassColors, useWidth, Figure, FigureSvg, TableGrid } from "@course";

/* The two similarity matrices of contrastive learning (note 23), static.

   Left: a SimCLR batch of N = 4 images gives 2N = 8 views, 1 and 1' from image 1 and so on. Row i
   is one InfoNCE softmax: the other view of the same image is the positive, the diagonal (the view
   itself) is left out, and the six remaining cells are negatives. Right: a CLIP batch of four
   (X-ray, caption) pairs; the diagonal pairs are positives and every other cell is a negative, and
   the loss is a softmax over each row and over each column. */

const CW = 26;
function viewCells() {
  return Array.from({
    length: 8
  }, (_, r) => Array.from({
    length: 8
  }, (_, c) => {
    if (r === c) return {
      t: "",
      tone: "mid",
      alpha: 0.55
    };
    if (r >> 1 === c >> 1) return {
      t: "",
      tone: "pos",
      alpha: 0.75
    };
    return {
      t: "",
      tone: null
    };
  }));
}
function clipCells() {
  return Array.from({
    length: 4
  }, (_, r) => Array.from({
    length: 4
  }, (_, c) => r === c ? {
    t: "",
    tone: "pos",
    alpha: 0.75
  } : {
    t: "",
    tone: null
  }));
}
function Key({
  x,
  y,
  C,
  tone,
  alpha,
  text,
  outline
}) {
  const fill = tone === "pos" ? C.pos : tone === "mid" ? C.mid : C.bg;
  return /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("rect", {
    x: x,
    y: y - 10,
    width: 12,
    height: 12,
    fill: fill,
    fillOpacity: tone ? alpha : 1,
    stroke: outline ? C.acc : C.border,
    strokeWidth: outline ? 2 : 1
  }), /*#__PURE__*/React.createElement("text", {
    x: x + 18,
    y: y,
    fontSize: "12",
    fill: C.fg
  }, text));
}
export default function ContrastiveBatchMatrix() {
  const C = useClassColors();
  const views = ["1", "1′", "2", "2′", "3", "3′", "4", "4′"];
  const title = "Which cells are positives and which are negatives: the eight views of a SimCLR batch of four images, and the four image-caption pairs of a CLIP batch.";
  const caption = "In the SimCLR batch each row is one softmax over the view's seven candidates. In the CLIP batch each row and each column is one softmax, and only the diagonal pairs belong together.";
  const alt = "Left: an eight by eight grid of views 1, 1′ to 4, 4′ with the diagonal grey, the cells pairing a view with the other view of its image green, all others blank, and the first row outlined. Right: a four by four grid of X-rays against captions T1 to T4 with the diagonal green.";
  const ref = React.useRef(null);
  const narrow = useWidth(ref) < 500;
  // wide: the two grids side by side; narrow: stacked, so text stays at full size on a phone
  const x2 = narrow ? 20 : 20 + CW * 9 + 40,
    y2 = narrow ? 22 + CW * 9 + 40 : 22;
  const ky = narrow ? y2 + CW * 5 + 30 : 22 + CW * 9 + 26;
  return /*#__PURE__*/React.createElement(Figure, {
    title: title,
    caption: caption
  }, /*#__PURE__*/React.createElement("div", {
    ref: ref
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: narrow ? `0 0 290 ${ky + 84}` : "0 0 470 330",
    maxWidth: narrow ? 360 : 520,
    ariaLabel: alt
  }, /*#__PURE__*/React.createElement("text", {
    x: 20 + CW * 4.5,
    y: 14,
    fontSize: "12.5",
    fontWeight: "600",
    fill: C.fg,
    textAnchor: "middle"
  }, "SimCLR: 2N = 8 views"), /*#__PURE__*/React.createElement(TableGrid, {
    x: 20,
    y: 22,
    cw: CW,
    ch: CW,
    cells: viewCells(),
    colHead: views,
    rowHead: views,
    C: C,
    headSize: 11
  }), /*#__PURE__*/React.createElement("rect", {
    x: 20 + CW,
    y: 22 + CW,
    width: CW * 8,
    height: CW,
    fill: "none",
    stroke: C.acc,
    strokeWidth: 2
  }), /*#__PURE__*/React.createElement("text", {
    x: x2 + CW * 2.5,
    y: y2 - 8,
    fontSize: "12.5",
    fontWeight: "600",
    fill: C.fg,
    textAnchor: "middle"
  }, "CLIP: N = 4 pairs"), /*#__PURE__*/React.createElement(TableGrid, {
    x: x2,
    y: y2,
    cw: CW,
    ch: CW,
    cells: clipCells(),
    colHead: ["T1", "T2", "T3", "T4"],
    rowHead: ["I1", "I2", "I3", "I4"],
    C: C,
    headSize: 11
  }), /*#__PURE__*/React.createElement("text", {
    x: narrow ? x2 + CW * 5 + 14 : x2,
    y: narrow ? y2 + CW * 2 + 8 : y2 + CW * 5 + 22,
    fontSize: "11",
    fill: C.muted
  }, "I: X-ray image"), /*#__PURE__*/React.createElement("text", {
    x: narrow ? x2 + CW * 5 + 14 : x2,
    y: narrow ? y2 + CW * 2 + 24 : y2 + CW * 5 + 38,
    fontSize: "11",
    fill: C.muted
  }, "T: its caption"), /*#__PURE__*/React.createElement(Key, {
    x: 20,
    y: ky,
    C: C,
    tone: "pos",
    alpha: 0.75,
    text: "positive: the pair that belongs together"
  }), /*#__PURE__*/React.createElement(Key, {
    x: 20,
    y: ky + 20,
    C: C,
    tone: "mid",
    alpha: 0.55,
    text: "the view itself, left out"
  }), /*#__PURE__*/React.createElement(Key, {
    x: 20,
    y: ky + 40,
    C: C,
    tone: null,
    text: "negative"
  }), /*#__PURE__*/React.createElement(Key, {
    x: narrow ? 20 : 250,
    y: narrow ? ky + 60 : ky + 40,
    C: C,
    tone: null,
    outline: true,
    text: "one softmax"
  }))));
}