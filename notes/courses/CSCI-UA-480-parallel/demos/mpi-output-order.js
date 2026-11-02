/* AUTO-GENERATED from mpi-output-order.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, btn, labelStyle, readoutStyle, Predict, MONO } from "@course";

/* Six processes each run printf("Proc %d of %d > Does anyone have a toothpick?\n")
   (note 08; L8, book §3.3.1, mpi_output.c). Nothing orders the six lines, so
   any of 6! = 720 orders can appear. "Run it" draws one order uniformly at random:
   an illustration, not a model of a real machine (real runs are usually close to rank
   order). "Print through process 0" is the greetings-program fix: one order only. */

const P = 6;
const FACT = n => n <= 1 ? 1 : n * FACT(n - 1);
const TOTAL = FACT(P);
const shuffle = () => {
  const a = Array.from({
    length: P
  }, (_, i) => i);
  for (let i = P - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const CHOICES = [{
  text: "1, the rank order, since the processes all start together and process 0 is always first in line."
}, {
  text: "6, one for each process that could print first, since the others then follow in rank order."
}, {
  text: "720, one for each way to arrange six lines, since no process is told to wait for any other.",
  correct: true
}, {
  text: "46656, since each of the six positions in the output could be filled by any of the six processes."
}];
export default function MpiOutputOrder() {
  const C = useColors();
  const [answered, setAnswered] = React.useState(false);
  const [funnel, setFunnel] = React.useState(false);
  const [runs, setRuns] = React.useState([]);
  const seen = React.useMemo(() => new Set(runs.map(r => r.join(""))), [runs]);
  const last = runs.length ? runs[runs.length - 1] : null;
  const run = k => setRuns(rs => {
    const next = rs.slice();
    for (let i = 0; i < k; i++) next.push(funnel ? Array.from({
      length: P
    }, (_, j) => j) : shuffle());
    return next;
  });
  const setMode = f => {
    setFunnel(f);
    setRuns([]);
  };
  const why = `Each of the ${P} lines can land in any position, so the number of possible outputs is ${P}! = ${TOTAL}, and with 10 processes it would be ${FACT(10).toLocaleString("en-US")}. The answer 46656 (6 to the power 6) counts outputs in which one process fills two positions, and each process prints exactly once.`;
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Six MPI processes each print one line to the same terminal, and the order in which the lines appear changes from run to run.",
    caption: answered ? `Each press of Run it draws one of the ${TOTAL} orders at random, which is an illustration: a real machine often prints near rank order, but nothing in MPI promises it. The colour and shape of a marker identify the process that printed the line. With every process printing, ${TOTAL} outputs are possible. When processes 1 to ${P - 1} send their line to process 0 and only process 0 prints, in rank order as the greetings program does, exactly one is.` : undefined
  }, /*#__PURE__*/React.createElement(Predict, {
    stem: `Six processes run mpi_output, and each prints one line, "Proc q of 6 > Does anyone have a toothpick?", where q is its own rank. Nothing in the program makes any process wait for another. How many different orders of the six lines could appear on the terminal, over all possible runs?`,
    choices: CHOICES,
    why: why,
    onReveal: () => setAnswered(true)
  }), answered ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: 6,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "who prints"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(!funnel), {
    "aria-pressed": !funnel,
    onClick: () => setMode(false)
  }), "every process"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(funnel), {
    "aria-pressed": funnel,
    onClick: () => setMode(true)
  }), "only process 0, in rank order")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: 6,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: () => run(1)
  }), "Run it"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: () => run(20)
  }), "Run it 20 times"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: () => setRuns([]),
    disabled: !runs.length
  }), "Clear")), /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      fontFamily: MONO,
      fontSize: 12.5,
      minHeight: 6 * 22 + 16
    }
  }, last ? last.map((q, k) => /*#__PURE__*/React.createElement("div", {
    key: k,
    style: {
      display: "flex",
      alignItems: "flex-start",
      gap: 8,
      lineHeight: "22px"
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      width: 10,
      height: 10,
      background: C.T[q % 4],
      border: `1.5px solid ${C.fg}`,
      borderRadius: q >= 4 ? 5 : 2,
      flex: "none",
      marginTop: 6
    }
  }), /*#__PURE__*/React.createElement("span", null, `Proc ${q} of ${P} > Does anyone have a toothpick?`))) : /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.muted
    }
  }, "no run yet")), /*#__PURE__*/React.createElement("p", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      whiteSpace: "pre-wrap"
    }
  }, `runs: ${runs.length}\ndifferent orders seen: ${seen.size} of ${funnel ? 1 : TOTAL} possible`)) : null);
}