/* AUTO-GENERATED from trap-rank-split.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, FigureSvg, Sym, btn, labelStyle, readoutStyle, useWidth, MONO, FS, threadColor } from "@course";
import { trapSplit } from "@course/logic";

/* The first MPI trapezoidal rule (note 08): f(x) = x^2 on [0, 3], each process works out
   local_n, local_a and local_b from my_rank alone, runs Trap on its piece, and process 0
   adds the pieces in its receive loop. trapSplit in _logic.mjs repeats the C's double
   operations in the same order; _logic.note08.test.js pins its values against mpirun -n p
   of that code (p = 1..6, n = 12 and 1024), e.g. 9.000004291534424e+00 for n = 1024 on
   4 processes and 8.973662840668112e+00 on 3.
   On screen: with n = 12 each trapezoid is wide enough to see, and the dashed line is the
   curve itself; when comm_sz does not divide n, local_n = n / comm_sz rounds down and the
   trapezoids at the right end belong to no process (the red note says so when it
   happens). local_int and total_int are rounded to ten digits; the printed line is the
   program's own %.15e. Below 560 px the table drops to three short columns. */

const A = 0,
  B = 3;
const f = x => x * x;
const PS = [1, 2, 3, 4, 5, 6];
const NS = [12, 1024];
const short = (x, sig = 10) => String(Number(x.toPrecision(sig)));
// local_a, local_b and h are multiples of a power of two here, so they print exactly
const exact = x => String(x);
// printf("%.15e"): two-digit exponent
const e15 = x => x.toExponential(15).replace(/e([+-])(\d)$/, "e$10$2");
function Plot({
  C,
  r,
  n,
  p,
  narrow
}) {
  const W = narrow ? 320 : 640,
    H = narrow ? 200 : 240;
  const L = narrow ? 30 : 44,
    R = W - (narrow ? 12 : 20),
    T = 14,
    Bt = H - 30;
  const X = x => L + (x - A) / (B - A) * (R - L);
  const Y = y => Bt - y / 9 * (Bt - T);
  const under = (a, b, k = 48) => {
    const pts = [];
    for (let i = 0; i <= k; i++) {
      const x = a + (b - a) * i / k;
      pts.push(`${X(x)},${Y(f(x))}`);
    }
    return `${X(a)},${Bt} ${pts.join(" ")} ${X(b)},${Bt}`;
  };
  const trapTops = q => {
    const pts = [];
    for (let i = 0; i <= r.local_n; i++) {
      const x = r.ranks[q].local_a + i * r.h;
      pts.push(`${X(x)},${Y(f(x))}`);
    }
    return `${X(r.ranks[q].local_a)},${Bt} ${pts.join(" ")} ${X(r.ranks[q].local_b)},${Bt}`;
  };
  const curve = under(A, B, 90).split(" ").slice(1, -1).join(" ");
  const missing = r.missing > 0;
  const hatch = "trap-missing-hatch";
  return /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${W} ${H}`,
    maxWidth: W,
    align: "left",
    ariaLabel: `y = x squared on [0, 3] split among ${p} processes with n = ${n}: ${r.ranks.map(q => `process ${q.rank} from ${short(q.local_a, 6)} to ${short(q.local_b, 6)}`).join("; ")}${missing ? `; from ${short(r.end, 6)} to 3 belongs to no process` : ""}.`
  }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("pattern", {
    id: hatch,
    width: "6",
    height: "6",
    patternUnits: "userSpaceOnUse",
    patternTransform: "rotate(45)"
  }, /*#__PURE__*/React.createElement("line", {
    x1: "0",
    y1: "0",
    x2: "0",
    y2: "6",
    stroke: C.neg,
    strokeWidth: "2"
  }))), r.ranks.map(q => /*#__PURE__*/React.createElement("polygon", {
    key: "f" + q.rank,
    points: n <= 64 ? trapTops(q.rank) : under(q.local_a, q.local_b),
    fill: threadColor(C, q.rank),
    fillOpacity: "0.28",
    stroke: threadColor(C, q.rank),
    strokeWidth: "1.4"
  })), n <= 64 ? r.ranks.flatMap(q => Array.from({
    length: q.local_n - 1
  }, (_, i) => {
    const x = q.local_a + (i + 1) * r.h;
    return /*#__PURE__*/React.createElement("line", {
      key: `v${q.rank}-${i}`,
      x1: X(x),
      x2: X(x),
      y1: Bt,
      y2: Y(f(x)),
      stroke: threadColor(C, q.rank),
      strokeWidth: "0.9"
    });
  })) : null, missing ? /*#__PURE__*/React.createElement("polygon", {
    points: under(r.end, B),
    fill: `url(#${hatch})`,
    stroke: C.neg,
    strokeWidth: "1.4"
  }) : null, /*#__PURE__*/React.createElement("polyline", {
    points: curve,
    fill: "none",
    stroke: C.fg,
    strokeWidth: "1.1",
    strokeDasharray: n <= 64 ? "3 3" : undefined
  }), /*#__PURE__*/React.createElement("line", {
    x1: L,
    x2: R,
    y1: Bt,
    y2: Bt,
    stroke: C.fg,
    strokeWidth: "1"
  }), /*#__PURE__*/React.createElement("line", {
    x1: L,
    x2: L,
    y1: T - 4,
    y2: Bt,
    stroke: C.fg,
    strokeWidth: "1"
  }), [0, 1, 2, 3].map(t => /*#__PURE__*/React.createElement("g", {
    key: "t" + t
  }, /*#__PURE__*/React.createElement("line", {
    x1: X(t),
    x2: X(t),
    y1: Bt,
    y2: Bt + 4,
    stroke: C.fg
  }), /*#__PURE__*/React.createElement("text", {
    x: X(t),
    y: Bt + 17,
    textAnchor: "middle",
    fontFamily: MONO,
    fontSize: FS.small,
    fill: C.muted
  }, t))), [0, 9].map(t => /*#__PURE__*/React.createElement("text", {
    key: "y" + t,
    x: L - 6,
    y: Y(t) + 4,
    textAnchor: "end",
    fontFamily: MONO,
    fontSize: FS.small,
    fill: C.muted
  }, t)), /*#__PURE__*/React.createElement(Sym, {
    x: L + 8,
    y: T + 10,
    text: "y = x^2",
    size: FS.text,
    fill: C.muted
  }), r.ranks.map(q => {
    const cx = (X(q.local_a) + X(q.local_b)) / 2;
    return /*#__PURE__*/React.createElement("text", {
      key: "l" + q.rank,
      x: cx,
      y: Bt - 6,
      textAnchor: "middle",
      fontFamily: MONO,
      fontSize: FS.small,
      fontWeight: "700",
      fill: C.fg,
      stroke: C.bg,
      strokeWidth: "3",
      paintOrder: "stroke"
    }, q.rank);
  }), missing ? (() => {
    const x0 = X(r.end),
      wide = X(B) - x0 > 30;
    const tx = wide ? (x0 + X(B)) / 2 : x0 - 16,
      ty = wide ? Y(9) - 2 : Y(8.8);
    return /*#__PURE__*/React.createElement("g", null, !wide ? /*#__PURE__*/React.createElement("line", {
      x1: x0 - 4,
      y1: ty + 4,
      x2: X(B) - 1,
      y2: Y(f(B)) + 8,
      stroke: C.neg,
      strokeWidth: "1.2"
    }) : null, /*#__PURE__*/React.createElement("text", {
      x: tx,
      y: ty,
      textAnchor: wide ? "middle" : "end",
      fontSize: FS.small,
      fill: C.fg,
      stroke: C.bg,
      strokeWidth: "3",
      paintOrder: "stroke"
    }, "no process"));
  })() : null);
}
function Rows({
  C,
  r,
  narrow
}) {
  const cell = {
    fontFamily: MONO,
    fontSize: FS.code,
    whiteSpace: "nowrap"
  };
  const head = {
    fontSize: FS.small,
    color: C.muted,
    fontFamily: MONO
  };
  const dot = q => /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      width: 9,
      height: 9,
      borderRadius: 5,
      background: threadColor(C, q),
      flex: "0 0 auto"
    }
  });
  if (narrow) {
    const sm = {
      ...cell,
      fontSize: FS.small
    };
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        flexDirection: "column",
        gap: 8,
        minWidth: 0
      }
    }, r.ranks.map((q, i) => /*#__PURE__*/React.createElement("div", {
      key: q.rank,
      style: {
        display: "flex",
        flexDirection: "column",
        gap: 1,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        ...cell
      }
    }, dot(q.rank), q.rank, /*#__PURE__*/React.createElement("span", {
      style: {
        color: C.muted
      }
    }, "[", exact(q.local_a), ", ", exact(q.local_b), "]")), /*#__PURE__*/React.createElement("span", {
      style: {
        ...sm,
        paddingLeft: 15,
        display: "flex",
        flexWrap: "wrap",
        columnGap: 14
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        whiteSpace: "nowrap"
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        color: C.muted
      }
    }, "local_int "), short(q.local_int)), /*#__PURE__*/React.createElement("span", {
      style: {
        whiteSpace: "nowrap"
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        color: C.muted
      }
    }, "total_int "), i === 0 ? "= local_int" : short(r.totals[i]))))));
  }
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "auto repeat(4, auto)",
      justifyContent: "start",
      columnGap: 22,
      rowGap: 3,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: FS.small,
      color: C.muted
    }
  }, "process"), /*#__PURE__*/React.createElement("span", {
    style: head
  }, "local_a"), /*#__PURE__*/React.createElement("span", {
    style: head
  }, "local_b"), /*#__PURE__*/React.createElement("span", {
    style: head
  }, "local_int"), /*#__PURE__*/React.createElement("span", {
    style: head
  }, "total_int on process 0"), r.ranks.map((q, i) => /*#__PURE__*/React.createElement(React.Fragment, {
    key: q.rank
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 6,
      fontFamily: MONO,
      fontSize: FS.code
    }
  }, dot(q.rank), q.rank), /*#__PURE__*/React.createElement("span", {
    style: cell
  }, exact(q.local_a)), /*#__PURE__*/React.createElement("span", {
    style: cell
  }, exact(q.local_b)), /*#__PURE__*/React.createElement("span", {
    style: cell
  }, short(q.local_int)), /*#__PURE__*/React.createElement("span", {
    style: {
      ...cell,
      color: i === 0 ? C.muted : C.fg
    }
  }, i === 0 ? "= its own local_int" : `${short(r.totals[i])}  after receiving from ${q.rank}`))));
}
export default function TrapRankSplit() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [n, setN] = React.useState(1024);
  const [p, setP] = React.useState(4);
  const r = React.useMemo(() => trapSplit({
    a: A,
    b: B,
    n,
    p,
    f
  }), [n, p]);
  const out = `With n = ${n} trapezoids, our estimate\nof the integral from 0.000000 to 3.000000 = ${e15(r.total)}`;
  return /*#__PURE__*/React.createElement(Figure, {
    title: "The first MPI trapezoidal rule on f(x) = x squared over [0, 3]: which piece each process integrates, what it sends, and what process 0 prints, for a chosen n and number of processes.",
    caption: "Each process computes its piece from `my_rank` and `comm_sz`, so the split takes no messages; the only messages are the `local_int` values sent to process 0, which adds them in rank order. Values are rounded to ten digits; the printed line is the program's own `%.15e`."
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "Trapezoidal rule split by rank"), /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10,
      minWidth: 0,
      maxWidth: "100%"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px 14px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 6,
      alignItems: "center",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, /*#__PURE__*/React.createElement("code", {
    style: {
      fontFamily: MONO
    }
  }, "comm_sz")), PS.map(k => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(p === k), {
    onClick: () => setP(k)
  }), k))), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 6,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, /*#__PURE__*/React.createElement("code", {
    style: {
      fontFamily: MONO
    }
  }, "n")), NS.map(k => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(n === k), {
    onClick: () => setN(k)
  }), k)))), /*#__PURE__*/React.createElement("p", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      whiteSpace: "pre-wrap"
    }
  }, `h = (b - a) / n = ${exact(r.h)}\nlocal_n = n / comm_sz = ${n} / ${p} = ${r.local_n}${n % p ? " (integer division)" : ""}`), /*#__PURE__*/React.createElement(Plot, {
    C: C,
    r: r,
    n: n,
    p: p,
    narrow: narrow
  }), r.missing ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 8,
      alignItems: "flex-start",
      fontSize: FS.text,
      lineHeight: 1.5
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      width: 10,
      height: 10,
      borderRadius: 5,
      marginTop: 6,
      flex: "0 0 auto",
      background: C.neg
    }
  }), /*#__PURE__*/React.createElement("span", null, "Only ", /*#__PURE__*/React.createElement("code", {
    style: {
      fontFamily: MONO
    }
  }, p, " \xD7 ", r.local_n, " = ", r.covered), " of the ", n, " trapezoids are summed: the last ", r.missing === 1 ? "one" : r.missing, ", from ", /*#__PURE__*/React.createElement("code", {
    style: {
      fontFamily: MONO
    }
  }, exact(r.end)), " to ", /*#__PURE__*/React.createElement("code", {
    style: {
      fontFamily: MONO
    }
  }, "3"), ", belong", r.missing === 1 ? "s" : "", " to no process.")) : null, /*#__PURE__*/React.createElement(Rows, {
    C: C,
    r: r,
    narrow: narrow
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "baseline",
      gap: "2px 12px",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: FS.small,
      color: C.muted
    }
  }, "process 0 prints"), /*#__PURE__*/React.createElement("pre", {
    style: {
      margin: 0,
      fontFamily: MONO,
      fontSize: FS.code,
      lineHeight: 1.5,
      whiteSpace: "pre-wrap",
      overflowWrap: "anywhere"
    }
  }, out))));
}