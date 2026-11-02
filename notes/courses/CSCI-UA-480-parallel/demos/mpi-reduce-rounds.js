/* AUTO-GENERATED from mpi-reduce-rounds.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, FigureSvg, Sym, btn, labelStyle, readoutStyle, useWidth, useSteps, StepNav, Predict } from "@course";

/* Eight processes combine their numbers (note 08; L8, book
   Figs 3.6, 3.8 and 3.9). Three plans for the same sum: the tree MPI_Reduce uses to
   leave the total on process 0; that tree followed by the reversed tree (a
   broadcast back down); and the butterfly, where partners exchange and both add.
   The question asked first is which of the last two is cheaper in messages and which
   in rounds. Plans are built by plan() below and checked by the node script
   in the session scratchpad: reduce 7 messages / 3 rounds, reduce then broadcast 14 / 6,
   butterfly 24 / 3 (p log2 p). The numbers are the lecture's. */

const VALUES = [5, 2, -1, -3, 6, 5, -7, 2];
const P = 8;
const PLANS = {
  reduce: {
    label: "MPI_Reduce (tree)",
    short: "reduce"
  },
  two: {
    label: "reduce, then broadcast back",
    short: "reduce then broadcast"
  },
  fly: {
    label: "MPI_Allreduce (butterfly)",
    short: "butterfly"
  }
};
export function plan(mode, vals = VALUES) {
  const p = vals.length;
  const all = (1 << p) - 1;
  let val = vals.slice(),
    mask = vals.map((_, i) => 1 << i),
    active = vals.map(() => true);
  const levels = [{
    val: val.slice(),
    active: active.slice(),
    full: mask.map(m => m === all)
  }];
  const rounds = [];
  const push = msgs => {
    rounds.push(msgs);
    levels.push({
      val: val.slice(),
      active: active.slice(),
      full: mask.map((m, i) => m === all && active[i])
    });
  };
  const down = s => {
    // reduce step: i with i % 2s == s sends to i - s
    const msgs = [];
    for (let i = 0; i < p; i++) if (i % (2 * s) === s) msgs.push({
      from: i,
      to: i - s
    });
    msgs.forEach(m => {
      val[m.to] += val[m.from];
      mask[m.to] |= mask[m.from];
      active[m.from] = false;
    });
    push(msgs);
  };
  const up = s => {
    // broadcast step: i with i % 2s == 0 sends the total to i + s
    const msgs = [];
    for (let i = 0; i < p; i++) if (i % (2 * s) === 0) msgs.push({
      from: i,
      to: i + s
    });
    msgs.forEach(m => {
      val[m.to] = val[m.from];
      mask[m.to] = mask[m.from];
      active[m.to] = true;
    });
    push(msgs);
  };
  const fly = s => {
    // every i exchanges with i xor s, both add
    const msgs = [];
    for (let i = 0; i < p; i++) msgs.push({
      from: i,
      to: i ^ s
    });
    const nv = val.slice(),
      nm = mask.slice();
    msgs.forEach(m => {
      nv[m.to] = val[m.to] + val[m.from];
      nm[m.to] = mask[m.to] | mask[m.from];
    });
    val = nv;
    mask = nm;
    push(msgs);
  };
  const lg = Math.round(Math.log2(p));
  if (mode === "fly") for (let r = 0; r < lg; r++) fly(1 << r);else {
    for (let r = 0; r < lg; r++) down(1 << r);
    if (mode === "two") for (let r = lg - 1; r >= 0; r--) up(1 << r);
  }
  return {
    levels,
    rounds,
    messages: rounds.reduce((a, r) => a + r.length, 0)
  };
}
function Panel({
  C,
  mode,
  narrow
}) {
  const pl = React.useMemo(() => plan(mode), [mode]);
  const R = pl.rounds.length;
  const s = useSteps(R + 1);
  const DX = narrow ? 44 : 60,
    X0 = narrow ? 36 : 84,
    TOP = 40,
    GAP = 50,
    RAD = narrow ? 13 : 15;
  const cx = i => X0 + i * DX,
    ly = l => TOP + l * GAP;
  const W = cx(P - 1) + 24,
    H = ly(R) + RAD + 12;
  const shown = s.i;
  const sent = pl.rounds.slice(0, shown).reduce((a, r) => a + r.length, 0);
  const unit = (dx, dy) => {
    const n = Math.hypot(dx, dy);
    return [dx / n, dy / n];
  };
  const lvl = pl.levels[shown];
  const holders = lvl.full.filter(Boolean).length;
  const labels = ["Start", ...pl.rounds.map((_, r) => `After round ${r + 1} of ${R}`)];
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${W} ${H}`,
    maxWidth: 620,
    align: "left",
    ariaLabel: `${PLANS[mode].label} on 8 processes: ${R} rounds, ${pl.messages} messages in all. Showing ${shown} rounds.`
  }, Array.from({
    length: P
  }, (_, i) => /*#__PURE__*/React.createElement(Sym, {
    key: "h" + i,
    x: cx(i),
    y: TOP - RAD - 8,
    text: narrow ? String(i) : `process ${i}`,
    size: 11,
    fill: C.muted,
    anchor: "middle"
  })), pl.rounds.slice(0, shown).map((_, r) => /*#__PURE__*/React.createElement(Sym, {
    key: "l" + r,
    x: 2,
    y: ly(r + 1) + 4,
    text: narrow ? `r${r + 1}` : `round ${r + 1}`,
    size: 12,
    fill: C.muted
  })), pl.rounds.slice(0, shown).map((msgs, r) => {
    const l = r + 1,
      a = pl.levels[l - 1],
      b = pl.levels[l];
    return /*#__PURE__*/React.createElement("g", {
      key: "r" + r
    }, Array.from({
      length: P
    }, (_, i) => a.active[i] && b.active[i] ? /*#__PURE__*/React.createElement("line", {
      key: "k" + i,
      x1: cx(i),
      y1: ly(l - 1) + RAD,
      x2: cx(i),
      y2: ly(l) - RAD,
      stroke: C.muted,
      strokeWidth: "1.3",
      strokeDasharray: "4 3"
    }) : null), msgs.map((m, k) => {
      const from = [cx(m.from), ly(l - 1)],
        to = [cx(m.to), ly(l)];
      const [ux, uy] = unit(to[0] - from[0], to[1] - from[1]);
      return /*#__PURE__*/React.createElement("line", {
        key: "m" + k,
        x1: from[0] + ux * RAD,
        y1: from[1] + uy * RAD,
        x2: to[0] - ux * (RAD + 3),
        y2: to[1] - uy * (RAD + 3),
        stroke: C.fg,
        strokeWidth: "1.2",
        markerEnd: "url(#fig-arrow-fg)"
      });
    }));
  }), pl.levels.slice(0, shown + 1).map((lv, l) => lv.val.map((v, i) => {
    const gone = !lv.active[i],
      full = lv.full[i];
    return /*#__PURE__*/React.createElement("g", {
      key: `n${l}-${i}`
    }, /*#__PURE__*/React.createElement("circle", {
      cx: cx(i),
      cy: ly(l),
      r: RAD,
      fill: C.bg,
      stroke: full ? C.acc : gone ? C.border : C.muted,
      strokeWidth: full ? 2.6 : 1.4,
      strokeDasharray: gone ? "3 3" : undefined
    }), /*#__PURE__*/React.createElement(Sym, {
      x: cx(i),
      y: ly(l) + 4.5,
      text: String(v).replace("-", "−"),
      size: narrow ? 11.5 : 13,
      fill: gone ? C.muted : C.fg,
      anchor: "middle"
    }));
  }))), /*#__PURE__*/React.createElement(StepNav, {
    s: s,
    labels: labels
  }), /*#__PURE__*/React.createElement("p", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      whiteSpace: "pre-wrap"
    }
  }, `messages sent so far: ${sent} of ${pl.messages}\nprocesses holding the total: ${holders} of ${P}`));
}
const CHOICES = [{
  text: "The butterfly sends 14 messages in 3 rounds, the two-phase plan 24 in 6, since two partners exchanging can share a single message between them."
}, {
  text: "Both send 14 messages, the butterfly in 3 rounds and the two-phase plan in 6, since the butterfly is just the two phases folded together."
}, {
  text: "The butterfly sends 24 messages in 3 rounds, the two-phase plan 14 in 6, since every process sends in every butterfly round and the tree halves its senders.",
  correct: true
}, {
  text: "Both need 3 rounds, with 24 messages for the butterfly and 14 for the other, since the broadcast back down overlaps the reduction in time."
}];
export default function MpiReduceRounds() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [answered, setAnswered] = React.useState(false);
  const [mode, setMode] = React.useState("reduce");
  const fly = React.useMemo(() => plan("fly"), []),
    two = React.useMemo(() => plan("two"), []),
    red = React.useMemo(() => plan("reduce"), []);
  const why = `Counting sends: the tree reduction uses ${red.messages} messages in ${red.rounds.length} rounds, so sending the total back down the reversed tree adds ${red.messages} more messages and ${red.rounds.length} more rounds, ${two.messages} messages in ${two.rounds.length} rounds. The butterfly has 8 processes each sending once in each of ${fly.rounds.length} rounds, ${fly.messages} messages, but it ends with the total everywhere after only ${fly.rounds.length} rounds. It spends more messages to save rounds.`;
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Eight processes sum their numbers three ways: a tree that leaves the total on process 0, that tree followed by a broadcast back, and a butterfly that leaves it everywhere.",
    caption: answered ? `The lecture's numbers 5, 2, −1, −3, 6, 5, −7, 2, which sum to 9. A solid circle is a process still taking part, a dashed one a process that has sent its value and dropped out, and a thick outline marks a process holding the total. In the tree only process 0 ends up with it; in the other two plans all eight do. Counting rounds: reduce ${red.rounds.length}, reduce then broadcast ${two.rounds.length}, butterfly ${fly.rounds.length}. Counting messages: reduce ${red.messages}, reduce then broadcast ${two.messages}, butterfly ${fly.messages}.` : undefined
  }, /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10
    }
  }, /*#__PURE__*/React.createElement(Predict, {
    stem: "Eight processes each hold one number, and every process must end up knowing the sum. One plan runs a tree reduction (7 messages in 3 rounds) and then sends the total back down the reversed tree. The other is a butterfly: in each round every process swaps its running sum with a partner and both add. Which statement compares them correctly?",
    choices: CHOICES,
    why: why,
    onReveal: () => {
      setAnswered(true);
      setMode("fly");
    }
  }), answered ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: 6,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "plan"), Object.entries(PLANS).map(([k, v]) => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(mode === k), {
    "aria-pressed": mode === k,
    onClick: () => setMode(k)
  }), v.label))), /*#__PURE__*/React.createElement(Panel, {
    key: mode,
    C: C,
    mode: mode,
    narrow: narrow
  })) : null));
}