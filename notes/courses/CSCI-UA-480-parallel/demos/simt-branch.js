/* AUTO-GENERATED from simt-branch.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, SharedListing, StepCaption, useSteps, StepNav, btn, labelStyle, useWidth, threadColor, MONO, FS } from "@course";
import { gpuBranchRun, GPU_DEMO_LANES } from "@course/logic";

/* Pacheco and Malensek's branch, if (x[i] >= 0) x[i] += 1; else x[i] -= 2, on eight
   threads in two warps of four lanes (a warp has 32 on NVIDIA hardware; four keep the
   values readable). All lanes of a warp share one instruction stream: the warp tests on
   every lane, then runs the if-branch with the failing lanes masked off, then the
   else-branch with the others masked off, and skips a branch no lane takes. The two
   warps have separate streams, so they never wait for each other. Three sets of x:
   mixed signs in each warp, signs grouped by warp, and only warp 1 mixed (gpuBranchRun).
   The strip under each warp has one cell per step: the operation that ran (as it reads
   in the listing) and a square per lane, filled for the lanes that worked, so the mask
   reads by position. */

const SETS = [["mixed", "mixed signs"], ["grouped", "signs grouped by warp"], ["onemixed", "only warp 1 mixed"]];
const LINES = [{
  key: "test",
  t: "if (x[i] >= 0)"
}, {
  key: "then",
  t: "   x[i] += 1;"
}, {
  key: "else0",
  t: "else",
  keys: []
}, {
  key: "else",
  t: "   x[i] -= 2;"
}];
const WORD = {
  test: "test",
  then: "x[i] += 1",
  else: "x[i] -= 2"
};
const OP = {
  test: ">= 0",
  then: "+= 1",
  else: "-= 2"
};
const tint = (hue, pct) => `color-mix(in srgb, ${hue} ${pct}%, transparent)`;
function captionFor(r, k) {
  const sn = r.snaps[k];
  if (k === 0) return {
    lines: [[null, "Eight threads, `i` = 0 to 7, in two warps of four lanes. Press Next to run the `if` on both warps."]],
    note: null
  };
  const lines = sn.warps.map((w, q) => {
    const name = `warp ${q}`;
    if (!w.line) return [q, "has finished; it does not wait for the other warp.", name];
    if (w.line === "test") return [q, "tests `x[i] >= 0` on all four lanes.", name];
    const on = w.mask.filter(Boolean).length;
    const idle = GPU_DEMO_LANES - on;
    return [q, `runs \`${WORD[w.line]}\` on ${on === GPU_DEMO_LANES ? "all four lanes" : `${on} lane${on > 1 ? "s" : ""}`}${idle ? `; ${idle === 1 ? "one lane is" : `${idle} lanes are`} masked off and idle` : ""}.`, name];
  });
  let note = null;
  if (k === r.snaps.length - 1) {
    const idle = r.laneSlots - r.laneUsed;
    const split = r.plans.map((p, q) => p.length === 3 ? q : null).filter(q => q != null);
    const who = split.length === r.plans.length ? "Each warp" : `Warp ${split.join(" and ")}`;
    note = idle ? {
      tone: "neg",
      text: `${who} took 3 steps where 2 would do if its lanes agreed: ${idle} of ${r.laneSlots} lane-steps were idle.`
    } : {
      tone: "pos",
      text: "The lanes of each warp agreed, so each warp took 2 steps and no lane was ever idle."
    };
  }
  return {
    lines,
    note
  };
}
export default function SimtBranch() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [set, setSet] = React.useState("mixed");
  const r = React.useMemo(() => gpuBranchRun(set), [set]);
  const steps = useSteps(r.snaps.length);
  const k = Math.min(steps.i, r.snaps.length - 1);
  const sn = r.snaps[k];
  const pick = v => {
    setSet(v);
    steps.set(0);
  };
  const marks = sn.warps.map((w, q) => ({
    at: w.line,
    hue: threadColor(C, q),
    active: w.line != null
  }));
  const reserve = r.snaps.map((_, j) => captionFor(r, j));
  const cap = reserve[k];
  const labels = r.snaps.map((_, j) => j === 0 ? "Start" : `Step ${j} of ${r.snaps.length - 1}`);
  const lane = (w, q, l) => {
    const i = q * GPU_DEMO_LANES + l;
    const on = w.mask ? w.mask[l] : null;
    const idle = w.mask && !on;
    const changed = w.changed.includes(l);
    const testShown = w.tested;
    return /*#__PURE__*/React.createElement("div", {
      key: l,
      style: {
        flex: "1 1 0",
        minWidth: 0,
        borderRadius: 5,
        padding: "4px 6px",
        background: C.bg,
        border: `1px ${idle ? "dashed" : "solid"} ${changed ? C.acc : C.border}`,
        boxShadow: changed ? `inset 0 0 0 1px ${C.acc}` : "none",
        opacity: idle ? 0.55 : 1
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontFamily: MONO,
        fontSize: FS.small,
        color: C.muted
      }
    }, `x[${i}]`), /*#__PURE__*/React.createElement("div", {
      style: {
        fontFamily: MONO,
        fontSize: FS.value,
        fontWeight: 700,
        lineHeight: 1.3
      }
    }, w.x[l]), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: FS.small,
        color: C.muted,
        minHeight: 17,
        whiteSpace: "nowrap",
        fontFamily: idle || !testShown ? undefined : MONO
      }
    }, idle ? "idle" : testShown ? r.cond[q][l] ? ">= 0" : "< 0" : "–"));
  };
  return /*#__PURE__*/React.createElement(Figure, {
    title: "An if-else on two warps of four lanes: each warp runs both branches one after the other with lanes masked off, unless all its lanes take the same branch.",
    caption: "A dashed lane is masked off for this step. Each cell of the strip under a warp is one step, with a filled square for every lane that worked."
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: 6,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "x"), SETS.map(([v, t]) => /*#__PURE__*/React.createElement("button", _extends({
    key: v,
    type: "button"
  }, btn(set === v), {
    onClick: () => pick(v)
  }), t))), /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      display: "flex",
      flexDirection: narrow ? "column" : "row",
      gap: 12,
      alignItems: narrow ? "stretch" : "flex-start"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: narrow ? "0 0 auto" : "0 0 190px",
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement(SharedListing, {
    C: C,
    lines: LINES,
    marks: marks,
    lang: "cpp"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: "1 1 auto",
      display: "flex",
      flexDirection: "column",
      gap: 8,
      minWidth: 0
    }
  }, sn.warps.map((w, q) => {
    const hue = threadColor(C, q);
    return /*#__PURE__*/React.createElement("div", {
      key: q,
      style: {
        background: tint(hue, 6),
        borderTop: `3px solid ${hue}`,
        borderRadius: 4,
        padding: "6px 8px",
        display: "flex",
        flexDirection: "column",
        gap: 6
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        gap: 6,
        alignItems: "center",
        fontSize: FS.small,
        color: C.muted
      }
    }, /*#__PURE__*/React.createElement("span", {
      "aria-hidden": "true",
      style: {
        width: 8,
        height: 8,
        borderRadius: 4,
        background: hue
      }
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        color: C.fg
      }
    }, `warp ${q}`), /*#__PURE__*/React.createElement("span", null, `threads ${q * GPU_DEMO_LANES} to ${q * GPU_DEMO_LANES + GPU_DEMO_LANES - 1}`)), /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        gap: 6
      }
    }, w.x.map((_, l) => lane(w, q, l))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        gap: 4,
        alignItems: "center",
        flexWrap: "nowrap"
      }
    }, Array.from({
      length: 3
    }, (_, j) => {
      const at = r.snaps[j + 1] ? r.snaps[j + 1].warps[q] : null;
      const seen = j + 1 <= k && at && at.line;
      const used = seen ? at.mask.filter(Boolean).length : 0;
      return /*#__PURE__*/React.createElement("span", {
        key: j,
        "aria-label": seen ? `step ${j + 1}: ${WORD[at.line]} on ${used} of ${GPU_DEMO_LANES} lanes` : undefined,
        style: {
          flex: "1 1 0",
          minWidth: 0,
          height: 22,
          borderRadius: 3,
          display: "flex",
          gap: 6,
          alignItems: "center",
          justifyContent: "center",
          whiteSpace: "nowrap",
          overflow: "hidden",
          fontFamily: MONO,
          fontSize: FS.meta,
          color: C.fg,
          background: seen ? tint(hue, j + 1 === k ? 30 : 14) : "transparent",
          boxShadow: seen ? "none" : `inset 0 -1px 0 ${C.border}`
        }
      }, seen ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", {
        "aria-hidden": "true"
      }, OP[at.line]), /*#__PURE__*/React.createElement("span", {
        "aria-hidden": "true",
        style: {
          display: "inline-flex",
          gap: 2
        }
      }, at.mask.map((on, l) => /*#__PURE__*/React.createElement("span", {
        key: l,
        style: {
          width: 7,
          height: 7,
          borderRadius: 1,
          boxSizing: "border-box",
          background: on ? hue : "transparent",
          border: `1px solid ${on ? hue : C.muted}`
        }
      })))) : null);
    })));
  }))), /*#__PURE__*/React.createElement(StepCaption, {
    C: C,
    lines: cap.lines,
    note: cap.note,
    reserve: reserve
  }), /*#__PURE__*/React.createElement(StepNav, {
    s: steps,
    labels: labels
  }));
}