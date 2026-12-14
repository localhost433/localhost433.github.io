/* AUTO-GENERATED from clock-empty-loop.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, VarCell, btn, labelStyle, readoutStyle, renderCaption, useWidth, MONO, FS } from "@course";
import { highlight } from "@kit";
import { clockReport } from "@course/logic";

/* The clock() example (note 06), as the instructions it compiles to.
   Listings are clang's AArch64 output (clang --target=aarch64-linux-gnu -S, glibc's
   clock_t = long and CLOCKS_PER_SEC = 1000000), trimmed: "..." lines stand for the
   prologue, the constant set-up (mov/movk of 10000000, of 1.0e6 as bits) and the
   branch pair cset/tbnz at the loop test. Instruction order is clang's.
   Two switches: -O0 against -O2 (at -O2 the two bl clock are back to back: the loop
   is gone), and total as double against the course's clock_t total (fcvtzs truncates
   the quotient; total goes to printf in x1 while %f reads d0, which still holds the
   quotient). The tick counts are examples, not measurements. Checked: the same
   source built for this x86-64 Mac printed 0.000000 with clock_t total at -O0 and
   -O2, and a nonzero fraction with double total at -O0; clang warns about %f. */

const TICKS = {
  O0: 20000,
  O2: 3
};
const LISTING = {
  O0: ct => [{
    t: "main:",
    label: true
  }, {
    t: "prologue",
    elided: true
  }, {
    t: "bl     clock",
    n: "`start = clock()`"
  }, {
    t: "stur   x0, [x29, #-16]",
    n: "keep `start` on the stack"
  }, {
    t: "str    wzr, [sp, #12]",
    n: "`i = 0`",
    loop: true
  }, {
    t: ".LBB0_1:",
    label: true,
    loop: true
  }, {
    t: "ldr    w8, [sp, #12]",
    n: "load `i`",
    loop: true
  }, {
    t: "w9 = 10000000",
    elided: true,
    loop: true
  }, {
    t: "subs   w8, w8, w9",
    n: "compare `i` with 10,000,000",
    loop: true
  }, {
    t: "exit the loop once i >= 10000000",
    elided: true,
    loop: true
  }, {
    t: "empty body: two branches",
    elided: true,
    loop: true
  }, {
    t: "ldr    w8, [sp, #12]",
    n: "`i++`: load `i`",
    loop: true
  }, {
    t: "add    w8, w8, #1",
    n: "add 1",
    loop: true
  }, {
    t: "str    w8, [sp, #12]",
    n: "store `i`",
    loop: true
  }, {
    t: "b      .LBB0_1",
    n: "back to the test, 10,000,000 times",
    loop: true
  }, {
    t: ".LBB0_4:",
    label: true
  }, {
    t: "bl     clock",
    n: "`end = clock()`"
  }, {
    t: "x8 = end - start",
    elided: true
  }, {
    t: "scvtf  d0, x8",
    n: "`(double)(end - start)`"
  }, {
    t: "d1 = 1000000.0",
    elided: true
  }, {
    t: "fdiv   d0, d0, d1",
    n: "`/ CLOCKS_PER_SEC`: the quotient is in `d0`",
    hot: "d0"
  }, ...(ct ? [{
    t: "fcvtzs x8, d0",
    n: "into `clock_t`: drop the fraction",
    hot: "x1"
  }, {
    t: "str    x8, [sp, #16]",
    n: "`total = x8`"
  }, {
    t: "ldr    x1, [sp, #16]",
    n: "an integer argument goes in `x1`",
    hot: "x1"
  }] : [{
    t: "str    d0, [sp, #16]",
    n: "`total = d0`"
  }, {
    t: "ldr    d0, [sp, #16]",
    n: "a double argument goes in `d0`",
    hot: "d0"
  }]), {
    t: "x0 = the format string",
    elided: true
  }, {
    t: "bl     printf",
    n: "`%f` takes its value from `d0`",
    hot: "call"
  }],
  O2: ct => [{
    t: "main:",
    label: true
  }, {
    t: "prologue",
    elided: true
  }, {
    t: "bl     clock",
    n: "`start = clock()`"
  }, {
    t: "mov    x19, x0",
    n: "keep `start` in `x19`"
  }, {
    t: "no loop: the compiler deleted it",
    elided: true,
    loop: true
  }, {
    t: "bl     clock",
    n: "`end = clock()`, straight after `start`"
  }, {
    t: "sub    x8, x0, x19",
    n: "`end - start`"
  }, {
    t: "x9 = 1000000.0, as bits",
    elided: true
  }, {
    t: "x0 = the format string",
    elided: true
  }, {
    t: "scvtf  d0, x8",
    n: "`(double)(end - start)`"
  }, {
    t: "fmov   d1, x9",
    n: ""
  }, {
    t: "fdiv   d0, d0, d1",
    n: "`/ CLOCKS_PER_SEC`: the quotient is in `d0`",
    hot: "d0"
  }, ...(ct ? [{
    t: "fcvtzs x1, d0",
    n: "`total`, truncated, straight into `x1`",
    hot: "x1"
  }] : []), {
    t: "bl     printf",
    n: "`%f` takes its value from `d0`",
    hot: "call"
  }]
};

// `code` in plain MONO beside a listing (the chip is too heavy there), like race-stepper.
const monoRuns = t => t.split(/(`[^`]+`)/).map((p, i) => p.startsWith("`") ? /*#__PURE__*/React.createElement("span", {
  key: i,
  style: {
    fontFamily: MONO
  }
}, p.slice(1, -1)) : p);
const fmtTicks = n => n.toLocaleString("en-US");
export default function ClockEmptyLoop() {
  const C = useColors();
  const wrap = React.useRef(null);
  const narrow = useWidth(wrap) < 600;
  const [opt, setOpt] = React.useState("O0");
  const [type, setType] = React.useState("double");
  const ct = type === "clock_t";
  const ticks = TICKS[opt];
  const r = clockReport({
    ticks,
    total: type
  });
  const lines = LISTING[opt](ct);
  // the timed region: a neutral tint, since the accent means "this changed"
  const loopTint = `color-mix(in srgb, ${C.muted} 12%, transparent)`;
  const caption = opt === "O2" ? ct ? "At `-O2` the loop is gone, so there was almost nothing to time, and `total` is truncated to 0 as well. `%f` still reads `d0`, the tiny leftover quotient." : "At `-O2` the compiler deletes the empty loop: it has no effect, so removing it is allowed. The two calls to `clock` run back to back, so all the program times is the cost of calling `clock`." : ct ? "`total` is a `clock_t`, an integer, so `fcvtzs` drops the fraction: anything under a second becomes 0. That 0 is passed in `x1`, but `%f` takes a double from `d0`. On this AArch64 build `d0` still holds the quotient, so the printout could even look right; the same source on an x86-64 Mac printed `0.000000`. Which one you get is undefined behavior." : "At `-O0` the loop is real: ten million rounds of load, compare, add and store between the two calls. The quotient goes to `printf` in `d0`, where `%f` looks for it.";
  return /*#__PURE__*/React.createElement(Figure, {
    title: "The clock() example as AArch64 instructions, at -O0 and -O2, with total declared as double or as clock_t, and the registers printf receives.",
    caption: "clang's AArch64 output, trimmed to `...` lines around the timed region. A tick is a microsecond of CPU time (`CLOCKS_PER_SEC` is 1,000,000); the tick counts are examples."
  }, /*#__PURE__*/React.createElement("div", {
    ref: wrap,
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "8px 18px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 8,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "compiled with"), ["O0", "O2"].map(o => /*#__PURE__*/React.createElement("button", _extends({
    key: o,
    type: "button"
  }, btn(opt === o), {
    onClick: () => setOpt(o)
  }), `-${o}`))), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 8,
      alignItems: "center",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "total declared as"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(!ct), {
    onClick: () => setType("double")
  }), "double"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(ct), {
    onClick: () => setType("clock_t")
  }), "clock_t, as in the course"))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gap: 14,
      gridTemplateColumns: narrow ? "minmax(0, 1fr)" : "minmax(0, 1fr) 210px",
      alignItems: "start"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 4,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 6,
      fontSize: FS.small,
      color: C.muted
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      width: 14,
      height: 10,
      background: loopTint,
      display: "inline-block",
      flex: "0 0 auto"
    }
  }), /*#__PURE__*/React.createElement("span", null, "the code being timed, between the two calls to ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO
    }
  }, "clock"))), /*#__PURE__*/React.createElement("div", {
    className: "mm-code",
    role: "table",
    "aria-label": `AArch64 listing of main at -${opt}, total as ${type}`,
    style: {
      minWidth: 0,
      overflowX: "auto"
    }
  }, lines.map((l, i) => {
    const pick = l.hot === "call" || l.hot === "d0" || l.hot === "x1" && ct;
    return /*#__PURE__*/React.createElement("div", {
      key: i,
      role: "row",
      className: "mm-code__line" + (l.elided ? " mm-code__line--elide" : ""),
      style: {
        display: "grid",
        gridTemplateColumns: narrow ? "1fr" : "minmax(190px, max-content) 1fr",
        gap: narrow ? 0 : 14,
        background: l.loop ? loopTint : "transparent",
        padding: narrow ? "1px 10px" : undefined
      }
    }, /*#__PURE__*/React.createElement("span", {
      role: "cell",
      className: "mm-code__txt",
      style: {
        whiteSpace: "pre",
        paddingLeft: l.label || l.elided ? 0 : "1.2ch"
      }
    }, l.elided ? `... ${l.t}` : l.label ? /*#__PURE__*/React.createElement("span", {
      style: {
        color: C.muted
      }
    }, l.t) : highlight(l.t, "a64")), narrow && !l.n ? null : /*#__PURE__*/React.createElement("span", {
      role: "cell",
      style: {
        fontFamily: "var(--font-prose)",
        fontSize: FS.small,
        color: pick ? C.fg : C.muted,
        paddingLeft: narrow ? "2.4ch" : 0,
        lineHeight: 1.5,
        alignSelf: "center"
      }
    }, l.n ? monoRuns(l.n) : null));
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: FS.small,
      color: C.muted,
      lineHeight: 1.5
    }
  }, opt === "O0" ? /*#__PURE__*/React.createElement(React.Fragment, null, "say the loop costs ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO
    }
  }, fmtTicks(ticks)), " ticks; registers at ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO
    }
  }, "bl printf"), ":") : /*#__PURE__*/React.createElement(React.Fragment, null, "no loop, so ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO
    }
  }, "end - start"), " is a few ticks, say ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO
    }
  }, ticks), "; registers at ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO
    }
  }, "bl printf"), ":")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: narrow ? "row" : "column",
      gap: 6
    }
  }, /*#__PURE__*/React.createElement(VarCell, {
    C: C,
    name: "d0",
    value: r.d0.toFixed(6),
    hot: true,
    grow: narrow,
    foot: /*#__PURE__*/React.createElement("span", {
      style: {
        color: C.muted
      }
    }, ct ? "left over from fdiv" : "total")
  }), /*#__PURE__*/React.createElement(VarCell, {
    C: C,
    name: "x1",
    value: ct ? String(r.x1) : null,
    grow: narrow,
    foot: /*#__PURE__*/React.createElement("span", {
      style: {
        color: C.muted
      }
    }, ct ? "total, the argument passed" : "not used")
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      whiteSpace: "pre-wrap",
      fontFamily: MONO
    }
  }, ct ? `total = ${r.total}\n%f reads d0: ${r.printed}` : `total = ${r.total.toFixed(6)}\nprints  ${r.printed}`), ct ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: FS.small,
      color: C.muted,
      lineHeight: 1.5,
      display: "flex",
      gap: 6
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      width: 8,
      height: 8,
      borderRadius: 4,
      background: C.neg,
      marginTop: 5,
      flex: "0 0 auto"
    }
  }), /*#__PURE__*/React.createElement("span", null, "clang warns: ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO
    }
  }, "format specifies type 'double' but the argument has type 'clock_t'"))) : null)), /*#__PURE__*/React.createElement("p", {
    key: opt + type,
    style: {
      margin: 0,
      fontSize: FS.text,
      lineHeight: 1.55,
      borderLeft: `3px solid ${ct ? C.neg : C.border}`,
      padding: "2px 0 2px 12px"
    }
  }, renderCaption(caption))));
}