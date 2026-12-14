/* AUTO-GENERATED from infonce-temperature.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, btn, readoutStyle, labelStyle, Predict } from "@course";
import { infonce } from "@course/logic";
const Seg = ({
  children
}) => /*#__PURE__*/React.createElement("span", {
  style: {
    whiteSpace: "nowrap"
  }
}, children);

/* InfoNCE and the temperature (note 23).

   One view in a batch of N = 4 images has 2N - 1 = 7 candidates: the other view of its own image
   (cosine similarity 0.8) and six views of other images (0.6 down to -0.5). Each row is one
   candidate; its bar is the softmax probability p_k of sim / tau. The loss is -log p of the
   positive, and the gradient with respect to a negative's similarity is p_k / tau, so among the
   negatives each bar is that negative's share of the push. The reader guesses how lowering tau
   changes the hardest negative's share before the slider unlocks. */

const POS = 0.8,
  NEGS = [0.6, 0.3, 0.1, 0, -0.2, -0.5];
const LOGMIN = Math.log(0.05),
  LOGMAX = Math.log(2);
const share = p => p[1] / p.slice(1).reduce((a, b) => a + b, 0);
export default function InfonceTemperature() {
  const C = useClassColors();
  const [tau, setTau] = React.useState(1);
  const [answered, setAnswered] = React.useState(false);
  const r = infonce(POS, NEGS, tau);
  const r1 = infonce(POS, NEGS, 1),
    r01 = infonce(POS, NEGS, 0.1);
  const rows = [{
    name: "positive",
    s: POS
  }, ...NEGS.map((s, i) => ({
    name: `negative ${i + 1}`,
    s
  }))];
  const pct = v => `${(100 * v).toFixed(0)}%`;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "The InfoNCE softmax over one view's seven candidates, the other view of its image and six views of other images, as the temperature changes."), /*#__PURE__*/React.createElement(Predict, {
    stem: "At $\\tau = 1$ the most similar negative (cosine 0.6) gets 27% of the push that the six negatives receive. Lower the temperature to $\\tau = 0.1$. What happens to its share?",
    choices: [{
      text: "It grows until it takes nearly all of the push",
      correct: true
    }, {
      text: "It shrinks as the push spreads over all six"
    }, {
      text: "It stays at 27%, since τ divides every term alike"
    }],
    why: `It grows, from ${pct(share(r1.p))} to ${pct(share(r01.p))}. Dividing by $\\tau$ scales the gaps between similarities before the exponential, and the exponential turns a larger gap into a much larger ratio: $e^{(0.6 - 0.3)/0.1} = e^3 \\approx 20$ where $\\tau = 1$ gives $e^{0.3} \\approx 1.35$. A low temperature concentrates the gradient on the hardest negatives.`,
    onReveal: () => {
      setAnswered(true);
      setTau(0.1);
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "8px",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "temperature \u03C4"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: 0,
    max: 1000,
    step: 1,
    disabled: !answered,
    value: Math.round(1000 * (Math.log(tau) - LOGMIN) / (LOGMAX - LOGMIN)),
    onChange: ev => setTau(+Math.exp(LOGMIN + +ev.target.value / 1000 * (LOGMAX - LOGMIN)).toFixed(3)),
    "aria-label": "Temperature",
    style: {
      flex: "1 1 120px",
      minWidth: "90px",
      accentColor: C.acc
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "3em",
      textAlign: "right"
    }
  }, tau.toFixed(2)), [0.05, 0.1, 0.5, 1].map(t => /*#__PURE__*/React.createElement("button", _extends({
    key: t,
    type: "button"
  }, btn(Math.abs(tau - t) < 1e-9, !answered), {
    onClick: () => setTau(t)
  }), t))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "5px",
      width: "100%",
      maxWidth: 640,
      alignSelf: "center"
    }
  }, rows.map((row, k) => /*#__PURE__*/React.createElement("div", {
    key: row.name,
    style: {
      display: "flex",
      alignItems: "center",
      gap: "8px"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      width: "6.2em",
      flex: "none",
      color: k === 0 ? C.pos : C.fg
    }
  }, row.name), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      width: "5.6em",
      flex: "none",
      whiteSpace: "nowrap"
    }
  }, "cos ", row.s.toFixed(1)), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: "1 1 auto",
      height: "16px",
      border: `1px solid ${C.border}`,
      borderRadius: "2px",
      position: "relative"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: "absolute",
      left: 0,
      top: 0,
      bottom: 0,
      width: `${100 * r.p[k]}%`,
      background: k === 0 ? C.pos : C.neg,
      opacity: k === 0 ? 0.85 : 0.7,
      transition: "width 120ms"
    }
  })), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      width: "3.6em",
      flex: "none",
      textAlign: "right"
    }
  }, r.p[k].toFixed(3))))), /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement(Seg, null, "loss \u2212log p(positive) = ", r.loss.toFixed(3)), " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "hardest negative's share of the push ", pct(share(r.p)))));
}