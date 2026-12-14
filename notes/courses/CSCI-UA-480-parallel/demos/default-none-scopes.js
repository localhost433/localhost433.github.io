/* AUTO-GENERATED from default-none-scopes.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, btn, labelStyle, MONO, FS, SharedListing, renderCaption } from "@course";
import { N12_SCOPE_CHOICES, n12ScopeClauses, n12ScopeVerdict } from "@course/logic";

/* Note 12: the pi loop under default(none), with a clause chosen per variable.
   Every one of the 48 combinations was compiled with Apple clang 16 (-Xpreprocessor
   -fopenmp, libomp) and the ones that compiled were run five times with two threads and
   n = 10^7 at -O0. The error text is clang's, one line per variable no clause names
   (clang's own order varies; this lists them in order of first use). The example values
   are from those runs: they show that the value changes, not what any other machine
   prints. Rules: n12ScopeVerdict, tested in _logic.note12.test.js. The verdict is text
   under a 3px left rule, red when the choice fails to compile or gives a wrong value. */

const LABELS = {
  reduction: "reduction",
  shared: "shared",
  private: "private",
  none: "no clause"
};
const START = {
  sum: "reduction",
  factor: "private",
  k: "private",
  n: "shared"
};
const FIRST_USE = {
  n: "for",
  factor: "set",
  sum: "sum"
};
const RUNS = {
  right: "Prints `3.14159255358978` on every run.",
  factor: "Prints a different value on most runs, for example `3.11727831293368` and `3.13341996662238`: one thread's `factor = 1.0` can be overwritten by the other's `-1.0` before it is used.",
  sum: "Prints a different value on most runs, for example `2.82887584013676` and `3.29960522899189`: the two threads' `sum += ...` are unprotected updates of one variable, and some are lost.",
  both: "Prints a different value on most runs, for example `3.12973065039507` and `3.14208306617400`: both the shared `factor` and the shared `sum` race.",
  zero: "Prints `0.00000000000000`. Each thread adds into its own copy of `sum`, which starts with no defined value; the copies are discarded at the end of the block, and the outer `sum` keeps its `0.0`."
};
function listing(clauses) {
  const lines = [{
    t: "double sum = 0.0;"
  }, {
    t: "#  pragma omp parallel for num_threads(thread_count) \\"
  }, {
    t: "      default(none)" + (clauses.length ? " \\" : "")
  }, ...clauses.map((c, j) => ({
    t: `      ${c}${j < clauses.length - 1 ? " \\" : ""}`
  })), {
    t: "for (k = 0; k < n; k++) {",
    key: "for"
  }, {
    t: "   if (k % 2 == 0)"
  }, {
    t: "      factor = 1.0;",
    key: "set"
  }, {
    t: "   else"
  }, {
    t: "      factor = -1.0;"
  }, {
    t: "   sum += factor/(2*k+1);",
    key: "sum"
  }, {
    t: "}"
  }];
  return lines;
}
export default function DefaultNoneScopes() {
  const C = useColors();
  const [pick, setPick] = React.useState(START);
  const clauses = n12ScopeClauses(pick);
  const v = n12ScopeVerdict(pick);
  const set = (name, val) => setPick(p => ({
    ...p,
    [name]: val
  }));
  const marks = (v.missing || []).map(name => ({
    at: FIRST_USE[name],
    hue: C.neg,
    active: true
  }));
  const run = !v.compiles ? null : v.outcome === "zero" ? "zero" : v.outcome === "right" ? "right" : v.races.length === 2 ? "both" : v.races[0];
  const dot = tone => /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      width: 10,
      height: 10,
      borderRadius: 5,
      marginTop: 5,
      flex: "0 0 auto",
      background: C[tone]
    }
  });
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 12,
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "default(none) scope picker"), /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "The pi loop with default(none): choose a clause for each of sum, factor, k and n, and see the directive, what clang reports, and what the program printed when it compiled."), /*#__PURE__*/React.createElement("div", {
    role: "group",
    "aria-label": "a clause for each variable",
    style: {
      display: "grid",
      gridTemplateColumns: "auto 1fr",
      gap: "6px 12px",
      alignItems: "center"
    }
  }, Object.keys(N12_SCOPE_CHOICES).map(name => /*#__PURE__*/React.createElement(React.Fragment, {
    key: name
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO,
      fontSize: FS.code,
      fontWeight: 700
    }
  }, name), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "flex",
      gap: 6,
      flexWrap: "wrap"
    }
  }, N12_SCOPE_CHOICES[name].map(c => /*#__PURE__*/React.createElement("button", _extends({
    key: c,
    type: "button"
  }, btn(pick[name] === c), {
    "aria-label": `${name}: ${LABELS[c]}`,
    onClick: () => set(name, c)
  }), LABELS[c])))))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: FS.small,
      color: C.muted
    }
  }, "the directive these choices give"), /*#__PURE__*/React.createElement(SharedListing, {
    C: C,
    lines: listing(clauses),
    lang: "cpp",
    marks: marks.length ? marks : [{
      at: null,
      hue: C.neg
    }]
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      borderLeft: `3px solid ${v.compiles && run === "right" ? C.border : C.neg}`,
      padding: "2px 0 2px 12px",
      display: "flex",
      flexDirection: "column",
      gap: 6
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "clang"), v.compiles ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      alignItems: "flex-start",
      fontSize: FS.text,
      lineHeight: 1.5
    }
  }, dot("pos"), /*#__PURE__*/React.createElement("span", null, "Compiles without errors.")) : v.errors.map(e => /*#__PURE__*/React.createElement("div", {
    key: e,
    style: {
      display: "flex",
      gap: 8,
      alignItems: "flex-start"
    }
  }, dot("neg"), /*#__PURE__*/React.createElement("code", {
    style: {
      fontFamily: MONO,
      fontSize: FS.code,
      lineHeight: 1.5,
      overflowWrap: "anywhere"
    }
  }, e))), !v.compiles ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: FS.text,
      lineHeight: 1.5,
      color: C.fg
    }
  }, renderCaption(`The marked line is where the variable is first used. Nothing runs until every variable the block uses from outside has a clause.`)) : null, pick.k === "none" ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: FS.text,
      lineHeight: 1.5
    }
  }, renderCaption("`k` needs no clause: the index of a loop parallelized with `parallel for` is private already, so `default(none)` does not ask for it.")) : null, run ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      marginTop: 2
    }
  }, renderCaption("run five times with two threads and `n = 10000000`")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      alignItems: "flex-start",
      fontSize: FS.text,
      lineHeight: 1.5
    }
  }, dot(run === "right" ? "pos" : "neg"), /*#__PURE__*/React.createElement("span", null, renderCaption(RUNS[run])))) : null), /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      lineHeight: 1.55
    }
  }, renderCaption("Every combination was built with clang `-O0 -fopenmp` and libomp; the example values show that the result changes from run to run, not what another machine prints.")));
}