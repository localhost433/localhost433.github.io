/* AUTO-GENERATED from fibo-race.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, FigureSvg, Sym, Predict, btn, labelStyle, useWidth, threadColor, renderCaption, FS } from "@course";
import { fiboRun } from "@course/logic";

/* Two threads filling fibo[0..9] with a parallel for (note 12). Thread 0
   owns i = 2..5 and thread 1 owns i = 6..9, the block split that the bad run
   `1 1 2 3 5 8 0 0 0 0` implies. The model is the simplest schedule that shows the race: thread 1 runs its
   whole block at the moment thread 0 has finished `head` of its four iterations, then
   thread 0 finishes. head = 0, 1 or 2 all give the bad run 1 1 2 3 5 8 0 0 0 0, head = 3
   gives 5 5 10 15, and only head = 4 is correct (fiboRun, tested in _logic.test.js).
   The question is about head = 3, which the note does not answer above the figure.
   Thread 0's entries are always right, because they depend only on entries thread 0
   itself wrote; thread 1's first entry reads fibo[4] and fibo[5], which belong to the
   other thread, and every later entry inherits whatever it got. */

const HUE_BG = (hue, pct) => `color-mix(in srgb, ${hue} ${pct}%, transparent)`;
const HEADS = [0, 1, 2, 3, 4];
const ASK = 3;
export default function FiboRace() {
  const C = useColors();
  const box = React.useRef(null);
  const boxW = useWidth(box);
  const narrow = boxW < 560;
  const [answered, setAnswered] = React.useState(false);
  const [head, setHead] = React.useState(ASK);
  const r = React.useMemo(() => fiboRun(head), [head]);
  const hide = i => !answered && r.owner[i] === 1;
  const GAP = 4,
    X0 = 6,
    Y0 = 34;
  const CELL = narrow ? Math.floor((Math.max(280, boxW) - 2 * X0) / 10) - GAP : 50;
  const W = X0 * 2 + 10 * (CELL + GAP);
  const H = Y0 + CELL + 36;
  const xOf = i => X0 + i * (CELL + GAP);
  const choices = [{
    text: "5 5 10 15",
    correct: true
  }, {
    text: "0 0 0 0",
    correct: false
  }, {
    text: "13 21 34 55",
    correct: false
  }];
  const doneBefore = r.block[0].slice(0, r.head).map(i => `\`fibo[${i}]\``).join(", ");
  const narrate = r.head === 0 ? "Thread 1 runs before thread 0 has written anything. It reads `fibo[5] = 0` and `fibo[4] = 0`, so `fibo[6] = 0`, and every later entry is a sum of zeros." : r.head === 4 ? "Thread 0 finishes all four of its entries before thread 1 starts, which is the serial order, so every entry is right." : `Thread 0 has written ${doneBefore} when thread 1 runs. Thread 1 reads \`fibo[5] = ${r.reads[6][0]}\` and \`fibo[4] = ${r.reads[6][1]}\`, so \`fibo[6] = ${r.fibo[6]}\`, and its later entries build on that.`;
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Ten Fibonacci entries computed by a parallel for with two threads, where thread 1 may run before thread 0 has written the entries it reads.",
    caption: answered ? "A dashed outline marks an entry that differs from the serial result. Thread 0's entries depend only on its own writes; thread 1's first entry reads `fibo[4]` and `fibo[5]` from the other thread, and every later entry inherits whatever it got." : "Thread 1's four entries are hidden until you answer.",
    captionKey: answered ? "a" : "q"
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "fibo with two threads"), /*#__PURE__*/React.createElement(Predict, {
    stem: "Thread 0 has written fibo[2], fibo[3] and fibo[4], but not yet fibo[5], when thread 1 runs all four of its iterations. What are fibo[6] to fibo[9] at the end?",
    choices: choices,
    why: "fibo[6] = fibo[5] + fibo[4] = 0 + 5 = 5. Then fibo[7] = fibo[6] + fibo[5] = 5 + 0 = 5, fibo[8] = 5 + 5 = 10 and fibo[9] = 10 + 5 = 15. Thread 0 writes fibo[5] = 8 afterwards, too late for thread 1.",
    onReveal: () => setAnswered(true)
  }), answered ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "thread 0 iterations done when thread 1 runs"), HEADS.map(h => /*#__PURE__*/React.createElement("button", _extends({
    key: h,
    type: "button"
  }, btn(head === h), {
    onClick: () => setHead(h)
  }), String(h)))) : null, /*#__PURE__*/React.createElement("div", {
    ref: box
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${W} ${H}`,
    maxWidth: 560,
    align: "left",
    ariaLabel: `fibo array: ${r.fibo.map((v, i) => hide(i) ? "unknown" : String(v)).join(", ")}.`
  }, r.fibo.map((v, i) => {
    const o = r.owner[i];
    const wrong = answered && v !== r.serial[i];
    return /*#__PURE__*/React.createElement("g", {
      key: i
    }, /*#__PURE__*/React.createElement(Sym, {
      x: xOf(i) + CELL / 2,
      y: Y0 - 10,
      text: `[${i}]`,
      size: FS.meta,
      fill: C.muted,
      anchor: "middle",
      mono: true
    }), /*#__PURE__*/React.createElement("rect", {
      x: xOf(i) + 0.5,
      y: Y0 + 0.5,
      width: CELL - 1,
      height: CELL - 1,
      rx: 4,
      fill: o == null ? "none" : HUE_BG(threadColor(C, o), 20),
      stroke: o == null ? C.border : "none",
      strokeWidth: "1"
    }), wrong ? /*#__PURE__*/React.createElement("rect", {
      x: xOf(i) - 2,
      y: Y0 - 2,
      width: CELL + 4,
      height: CELL + 4,
      rx: 5,
      fill: "none",
      stroke: C.neg,
      strokeWidth: "1.5",
      strokeDasharray: "4 3"
    }) : null, /*#__PURE__*/React.createElement(Sym, {
      x: xOf(i) + CELL / 2,
      y: Y0 + CELL / 2 + 5,
      text: hide(i) ? "?" : String(v),
      size: narrow ? FS.code : FS.text,
      fill: hide(i) ? C.muted : C.fg,
      anchor: "middle",
      weight: hide(i) ? 400 : 700,
      mono: true
    }));
  }), [0, 1].map(t => {
    const b = r.block[t];
    const x1 = xOf(b[0]),
      x2 = xOf(b[b.length - 1]) + CELL;
    return /*#__PURE__*/React.createElement("g", {
      key: t
    }, /*#__PURE__*/React.createElement("line", {
      x1: x1,
      y1: Y0 + CELL + 10,
      x2: x2,
      y2: Y0 + CELL + 10,
      stroke: threadColor(C, t),
      strokeWidth: "3",
      strokeLinecap: "round"
    }), /*#__PURE__*/React.createElement(Sym, {
      x: (x1 + x2) / 2,
      y: Y0 + CELL + 28,
      text: `thread ${t}`,
      size: FS.small,
      fill: C.fg,
      anchor: "middle"
    }));
  }))), answered ? /*#__PURE__*/React.createElement("div", {
    style: {
      borderLeft: `3px solid ${r.correct ? C.border : C.neg}`,
      padding: "2px 0 2px 12px",
      fontSize: FS.text,
      lineHeight: 1.5
    }
  }, renderCaption(`${narrate} ${r.correct ? "This matches the serial result." : "Thread 1's entries differ from the serial `13 21 34 55`."}`)) : null);
}