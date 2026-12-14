/* AUTO-GENERATED from _kit.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/* CSCI-UA-480 demo kit. The shared chrome lives in the global kit
   (../../../artifacts/kit.jsx, imported as @kit); this file holds the colours
   and the SVG building blocks this course's figures draw with.

   The SVG primitives (Figure, FigureSvg, Box, Lines, Sym, Arrow, port, toneOf,
   symRuns) are the CSCI-UA-473 kit's, copied rather than shared because a demo
   can only import @kit, @course and @course/logic. @kit's own DiagramSvg and
   diagramPalette are not usable here for the same reason 473 gives: they resolve
   --mm-* custom properties that only CSCI-UA-470/demos/_shared.css defines, and
   every var() that resolves to nothing falls back to black. */
import React from "react";
import { renderCaption, useTheme, highlight, registerLang, tokenize } from "@kit";
export { renderCaption } from "@kit";

/* Roles, the same values as 473's: `acc` is the thing under discussion, `pos` is
   "correct / allowed", `neg` is "wrong / contended", `mid` is neutral. Draw text
   in `fg` and put the colour on a mark beside it, so no label depends on telling
   the hues apart. */
const LIGHT = {
  pos: "#2e7d5b",
  neg: "#b8502c",
  acc: "#0055aa",
  mid: "#6b6b6b"
};
const DARK = {
  pos: "#5cc49a",
  neg: "#f08a5d",
  acc: "#88aaff",
  mid: "#737373"
};

/* Thread identity: four categorical hues in a fixed order (thread A/0 is always
   blue), checked with the dataviz validator against white and against the old dark
   background (#020817): CVD separation >= 9 and a normal-vision floor >= 24 in
   both modes; on today's #0e0e0e the dark fills still clear 4.9:1. The light aqua
   is 2.8:1 on white, so every filled cell also carries its thread's letter; that
   letter is drawn in INK, which is >= 4.5:1 on all eight fills, rather than in fg,
   which is light in dark mode and fails there. INK stays this blue-black: a
   neutral #0e0e0e drops to 4.4:1 on the light blue. */
const THREADS_LIGHT = ["#2a78d6", "#eb6834", "#1baf7a", "#7F77DD"];
const THREADS_DARK = ["#3987e5", "#d95926", "#199e70", "#9085e9"];
export const INK = "#020817";

/* Canvas cannot parse hsl(var(--token)) and SVG gradients are fussy about it, so
   the four theme tokens are resolved to literals once per theme change, with
   fallbacks matching theme.css for a figure drawn before the stylesheet lands. */
const FALLBACK = {
  light: {
    fg: "#333333",
    muted: "#666666",
    border: "#dddddd",
    bg: "#f9f9f9"
  },
  dark: {
    fg: "#cccccc",
    muted: "#999999",
    border: "#333333",
    bg: "#0e0e0e"
  }
};
function readToken(name, fallback) {
  if (typeof document === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v ? "hsl(" + v + ")" : fallback;
}

/* Process colour for ranks past the four validated thread colours. T[0..3] cover most
   figures; a figure that shows 5 or 6 processes (a ring at p = 5, a block split at p = 6)
   gives ranks 4 and 5 gold and magenta instead of repeating ranks 0 and 1. Both are mid
   tones that hold up on the light and the dark background; letters on them use `ink`. */
const EXTRA_THREADS = ["#c9961a", "#c2418f"];
export function threadColor(C, q) {
  return q < C.T.length ? C.T[q] : EXTRA_THREADS[(q - C.T.length) % EXTRA_THREADS.length];
}
export function useColors() {
  const theme = useTheme();
  const dark = theme === "dark";
  const c = dark ? DARK : LIGHT;
  const fb = dark ? FALLBACK.dark : FALLBACK.light;
  return React.useMemo(() => ({
    ...c,
    T: dark ? THREADS_DARK : THREADS_LIGHT,
    ink: INK,
    fg: readToken("--foreground", fb.fg),
    muted: readToken("--muted-foreground", fb.muted),
    border: readToken("--border", fb.border),
    bg: readToken("--background", fb.bg)
  }), [theme]);
}
export const THREAD_NAMES = ["A", "B", "C", "D"];

/* Props for a demo button: spread them, `<button type="button" {...btn(active)}>`.
   The look lives in theme.css's .ui-btn, shared with every other course, because
   hover, focus and pressed states need CSS (an inline style cannot express them).
   Pass a boolean for a toggle, which sets aria-pressed; omit it for a one-shot action. */
export function btn(active, disabled) {
  const p = {
    className: "ui-btn ui-btn--outline"
  };
  if (typeof active === "boolean") p["aria-pressed"] = active;
  if (disabled) p.disabled = true;
  return p;
}
export function readoutStyle(C) {
  return {
    margin: "0 0 6px",
    color: C.muted,
    fontSize: "13px",
    lineHeight: 1.5,
    fontFamily: MONO
  };
}
export function labelStyle(C) {
  return {
    color: C.muted,
    fontSize: "13px"
  };
}

/* MathJax (loaded for fences with the `math` flag) rewrites a caption's text nodes in
   place, so a caption that changes with state must be remounted, not patched: pass
   Figure a `captionKey` that changes with it, and call useTypeset with the same deps
   so the new caption is typeset. A no-op for figures without the flag. */
export function useTypeset(deps = []) {
  React.useEffect(() => {
    if (typeof window === "undefined" || !window.typesetMath) return undefined;
    window.typesetMath();
    const t = setTimeout(() => {
      if (window.typesetMath) window.typesetMath();
    }, 450);
    return () => clearTimeout(t);
  }, deps);
}

/* The width in CSS px of the element `ref` points at (473's useWidth, copied). A
   static SVG scales its whole viewBox down, so a 640-unit layout on a 340px phone
   draws 12px labels at about 6px; figures switch to a narrow layout instead:
   `const narrow = useWidth(ref) < 560`. Starts wide, and stays wide without
   ResizeObserver. */
export function useWidth(ref, initial = 760) {
  const [w, setW] = React.useState(initial);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => setW(Math.floor(el.clientWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

/* ---- motion helpers (only atStep is used so far) ---- */
export const atStep = (step, at) => at == null || step >= at ? 1 : 0;
const FADE = {
  transition: "opacity .45s ease"
};

/* ---- question first ------------------------------------------------------
   The notes pose a question before they answer it, as the lecture decks do.
   These two pieces let a figure do the same.

   useSteps + StepNav: a figure built one click at a time. Unlike useReveal, which
   runs on a timer, the reader decides when the next piece appears, so a step can
   leave a question open for as long as they like. The forward button's text is
   exactly "Next" (the screenshot script clicks it by text), and "Show all" jumps
   to the end: nothing is locked behind the clicking, for a reader who is revising.

   Predict: one question and a few choices, answered before the figure shows the
   result. One pick commits (no changing it after, as with the 470 builders; copied from the 473 kit);
   "Skip, show me" reveals without a pick. `onReveal(k)` fires once with the pick's
   index, or -1 for a skip, so the figure can move itself to the answer. Choices
   are shown in the given order, so keep the correct one's length in line with
   the others. */
export function useSteps(n) {
  const [i, setI] = React.useState(0);
  const set = k => setI(Math.max(0, Math.min(n - 1, k)));
  return {
    i,
    n,
    set,
    next: () => set(i + 1),
    back: () => set(i - 1),
    last: i === n - 1
  };
}
export function StepNav({
  s,
  labels
}) {
  const sm = "ui-btn ui-btn--outline ui-btn--size-sm";
  return /*#__PURE__*/React.createElement("div", {
    className: "ui-quiz__nav"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: sm,
    disabled: s.i === 0,
    onClick: s.back
  }, "Back"), /*#__PURE__*/React.createElement("span", {
    className: "ui-quiz__pos",
    "aria-live": "polite",
    style: {
      display: "grid",
      minWidth: 0,
      textAlign: "center"
    }
  }, labels ? [...new Set(labels)].map(l => /*#__PURE__*/React.createElement("span", {
    key: l,
    "aria-hidden": l === labels[s.i] ? undefined : true,
    style: {
      gridArea: "1 / 1",
      alignSelf: "center",
      visibility: l === labels[s.i] ? "visible" : "hidden"
    }
  }, l)) : `Step ${s.i + 1} of ${s.n}`), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "flex",
      gap: ".4rem",
      alignItems: "center"
    }
  }, !s.last ? /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "ui-btn ui-btn--link ui-btn--size-sm",
    onClick: () => s.set(s.n - 1)
  }, "Show all") : null, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: sm,
    disabled: s.last,
    onClick: s.next
  }, "Next")));
}
export function Predict({
  stem,
  choices = [],
  why,
  onReveal
}) {
  const [pick, setPick] = React.useState(null);
  const done = pick != null;
  React.useEffect(() => {
    if (typeof window !== "undefined" && window.typesetMath) window.typesetMath();
  }, [done]);
  const choose = k => {
    if (done) return;
    setPick(k);
    if (onReveal) onReveal(k);
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "ui-mcq"
  }, /*#__PURE__*/React.createElement("div", {
    key: done ? "done" : "open"
  }, /*#__PURE__*/React.createElement("p", {
    className: "ui-mcq__stem"
  }, renderCaption(stem)), /*#__PURE__*/React.createElement("div", {
    className: "ui-mcq__choices",
    role: "group",
    "aria-label": "Your prediction",
    style: {
      marginTop: ".5rem"
    }
  }, choices.map((c, k) => {
    const cls = !done ? "" : c.correct ? " ui-mcq__choice--correct" : k === pick ? " ui-mcq__choice--wrong" : "";
    return /*#__PURE__*/React.createElement("button", {
      type: "button",
      key: k,
      className: "ui-mcq__choice" + cls,
      disabled: done,
      onClick: () => choose(k)
    }, done && c.correct ? /*#__PURE__*/React.createElement("span", {
      className: "ui-mcq__mark"
    }, "\u2713 ") : null, done && k === pick && !c.correct ? /*#__PURE__*/React.createElement("span", {
      className: "ui-mcq__mark ui-mcq__mark--no"
    }, "\u2717 ") : null, renderCaption(c.text));
  })), !done ? /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "ui-btn ui-btn--link ui-mcq__show",
    onClick: () => choose(-1)
  }, "Skip, show me") : /*#__PURE__*/React.createElement("p", {
    className: "ui-mcq__why"
  }, renderCaption(why))));
}

/* ---- the shell every figure shares ------------------------------------------
   The sr-only <h2> is the artifact's accessible title and also what the note reads
   back for its collapsible bar, so it is a sentence, not a label. A static figure
   renders bare, so its caption is the only prose around it. */
export function Figure({
  title,
  caption,
  captionKey,
  children
}) {
  const C = useColors();
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, title), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, children, caption ? /*#__PURE__*/React.createElement("p", {
    key: captionKey ?? "caption",
    style: {
      margin: 0,
      fontSize: "13px",
      lineHeight: 1.55,
      color: C.muted
    }
  }, renderCaption(caption)) : null));
}
const ARROW_ROLES = ["fg", "muted", "acc", "pos", "neg", "mid", "t0", "t1", "t2", "t3"];
const roleColor = (C, r) => /^t[0-3]$/.test(r) ? C.T[+r[1]] : C[r];
export function FigureSvg({
  viewBox,
  ariaLabel,
  maxWidth = 680,
  align = "center",
  children
}) {
  const C = useColors();
  return /*#__PURE__*/React.createElement("svg", {
    viewBox: viewBox,
    role: "img",
    "aria-label": ariaLabel,
    style: {
      width: "100%",
      height: "auto",
      maxWidth,
      display: "block",
      margin: align === "left" ? "0" : "0 auto",
      fontFamily: "var(--ui-font)"
    }
  }, /*#__PURE__*/React.createElement("defs", null, ARROW_ROLES.map(r => /*#__PURE__*/React.createElement("marker", {
    key: r,
    id: "fig-arrow-" + r,
    markerWidth: "10",
    markerHeight: "10",
    refX: "8",
    refY: "5",
    orient: "auto",
    markerUnits: "userSpaceOnUse"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M1.5,1.5 L9,5 L1.5,8.5 Z",
    fill: roleColor(C, r)
  })))), children);
}

/* A tone names a role, not a colour. `t0`..`t3` tint a box with a thread's hue. */
export function toneOf(C, name = "plain") {
  const tinted = c => ({
    stroke: c,
    fill: c,
    fillOpacity: 0.14,
    text: C.fg,
    marker: c
  });
  const m = /^t([0-3])$/.exec(name);
  if (m) return tinted(C.T[+m[1]]);
  switch (name) {
    case "fg":
      return {
        stroke: C.fg,
        fill: C.bg,
        fillOpacity: 1,
        text: C.fg,
        marker: C.fg
      };
    case "acc":
      return tinted(C.acc);
    case "pos":
      return tinted(C.pos);
    case "neg":
      return tinted(C.neg);
    case "mid":
      return tinted(C.mid);
    // Text in the background colour, not white: white on the dark-mode accent is 2.3:1.
    case "solid":
      return {
        stroke: C.acc,
        fill: C.acc,
        fillOpacity: 1,
        text: C.bg,
        marker: C.acc
      };
    case "ghost":
      return {
        stroke: C.border,
        fill: C.bg,
        fillOpacity: 1,
        text: C.muted,
        marker: C.muted
      };
    default:
      return {
        stroke: C.muted,
        fill: C.bg,
        fillOpacity: 1,
        text: C.fg,
        marker: C.muted
      };
  }
}

/* Type: theme.css's tokens, as numbers for inline styles and SVG. Georgia
   (--font-prose) for prose and labels, MONO (--font-code's stack, spelled out so it
   also works as an SVG attribute) for code, identifiers and values. FS.meta is only
   for dense diagram annotations; FS.value and FS.display only for the one or two
   numbers a figure is about. */
export const MONO = 'ui-monospace, "JetBrains Mono", Menlo, monospace';
export const FS = {
  meta: 11,
  small: 12,
  code: 13,
  text: 14,
  value: 18,
  display: 26
};

/* Sub- and superscripts written "E_{out}" or "x_i", as real tspans: the Unicode
   subscript letters come from different fallback fonts and sit at different
   heights. dy accumulates in SVG, so every shifted run is undone by the next. */
const SYM_RE = /_\{([^}]*)\}|\^\{([^}]*)\}|_(\S)|\^(\S)/g;
export function symRuns(text, size = 12) {
  const runs = [];
  let last = 0,
    m;
  while ((m = SYM_RE.exec(String(text))) !== null) {
    if (m.index > last) runs.push({
      t: text.slice(last, m.index),
      shift: 0
    });
    const sub = m[1] != null || m[3] != null;
    runs.push({
      t: m[1] ?? m[2] ?? m[3] ?? m[4],
      shift: sub ? 1 : -1
    });
    last = SYM_RE.lastIndex;
  }
  SYM_RE.lastIndex = 0;
  if (last < String(text).length) runs.push({
    t: String(text).slice(last),
    shift: 0
  });
  if (!runs.some(r => r.shift)) return text;
  let prev = 0;
  const out = runs.map((r, i) => {
    const dy = (r.shift - prev) * size * 0.28;
    prev = r.shift;
    return /*#__PURE__*/React.createElement("tspan", {
      key: i,
      dy: dy,
      fontSize: r.shift ? size * 0.76 : size
    }, r.t);
  });
  if (prev !== 0) out.push(/*#__PURE__*/React.createElement("tspan", {
    key: "reset",
    dy: -prev * size * 0.28
  }));
  return out;
}

/* Code identifiers are full of underscores (bin_counts, loc_bin_cts), which
   symRuns would read as subscripts. `mono` text skips the markup. */
const textOf = (t, size, mono) => mono ? t : symRuns(t, size);
export function Sym({
  x,
  y,
  text,
  size = 12,
  fill,
  anchor = "start",
  weight,
  italic,
  mono,
  at,
  step
}) {
  return /*#__PURE__*/React.createElement("text", {
    x: x,
    y: y,
    fontSize: size,
    fill: fill,
    textAnchor: anchor,
    fontWeight: weight,
    fontStyle: italic ? "italic" : undefined,
    fontFamily: mono ? MONO : undefined,
    style: {
      ...FADE,
      opacity: atStep(step, at)
    }
  }, textOf(text, size, mono));
}
export function Box({
  x,
  y,
  w,
  h,
  shape = "rect",
  tone: t,
  C,
  lines = [],
  rx = 5,
  at,
  step,
  dash,
  align = "center",
  pad = 12,
  strokeWidth = 1
}) {
  const T = toneOf(C, t);
  const lh = lines.reduce((s, l) => s + (l.size || 13) * 1.45, 0);
  let cursor = y + h / 2 - lh / 2;
  return /*#__PURE__*/React.createElement("g", {
    style: {
      ...FADE,
      opacity: atStep(step, at)
    }
  }, shape === "ellipse" ? /*#__PURE__*/React.createElement("ellipse", {
    cx: x + w / 2,
    cy: y + h / 2,
    rx: w / 2,
    ry: h / 2,
    fill: T.fill,
    fillOpacity: T.fillOpacity,
    stroke: T.stroke,
    strokeWidth: strokeWidth,
    strokeDasharray: dash || undefined
  }) : /*#__PURE__*/React.createElement("rect", {
    x: x,
    y: y,
    width: w,
    height: h,
    rx: rx,
    fill: T.fill,
    fillOpacity: T.fillOpacity,
    stroke: T.stroke,
    strokeWidth: strokeWidth,
    strokeDasharray: dash || undefined
  }), /*#__PURE__*/React.createElement("text", {
    x: align === "left" ? x + pad : x + w / 2,
    textAnchor: align === "left" ? "start" : "middle",
    fill: T.text
  }, lines.map((l, i) => {
    const size = l.size || 13;
    cursor += size * (i === 0 ? 1.05 : 1.45);
    return /*#__PURE__*/React.createElement("tspan", {
      key: i,
      x: align === "left" ? x + pad : x + w / 2,
      y: cursor,
      fontSize: size,
      fontWeight: l.weight || 400,
      fill: l.fill || T.text,
      fontStyle: l.italic ? "italic" : undefined,
      fontFamily: l.mono ? MONO : undefined
    }, textOf(l.t, size, l.mono));
  })));
}

/* Free text, wrapped by hand, one <text> per line (see the 473 kit for why). */
export function Lines({
  x,
  y,
  lines,
  size = 12.5,
  lh = 1.35,
  fill,
  anchor = "start",
  at,
  step,
  italic,
  mono
}) {
  return /*#__PURE__*/React.createElement("g", {
    style: {
      ...FADE,
      opacity: atStep(step, at)
    }
  }, lines.map((t, i) => /*#__PURE__*/React.createElement("text", {
    key: i,
    x: x,
    y: y + i * size * lh,
    textAnchor: anchor,
    fontSize: size,
    fill: fill,
    fontStyle: italic ? "italic" : undefined,
    fontFamily: mono ? MONO : undefined
  }, textOf(t, size, mono))));
}
export const port = (n, side) => ({
  top: [n.x + n.w / 2, n.y],
  bottom: [n.x + n.w / 2, n.y + n.h],
  left: [n.x, n.y + n.h / 2],
  right: [n.x + n.w, n.y + n.h / 2]
})[side];
export function Arrow({
  from,
  to,
  C,
  tone: t = "plain",
  dash,
  width = 1.5,
  at,
  step,
  head = true
}) {
  const T = toneOf(C, t);
  const role = ARROW_ROLES.indexOf(t) >= 0 ? t : "muted";
  return /*#__PURE__*/React.createElement("line", {
    x1: from[0],
    y1: from[1],
    x2: to[0],
    y2: to[1],
    stroke: T.marker,
    strokeWidth: width,
    strokeDasharray: dash || undefined,
    markerEnd: head ? `url(#fig-arrow-${role})` : undefined,
    style: {
      ...FADE,
      opacity: atStep(step, at)
    }
  });
}

/* ---- a reduction drawn as circles and sends (notes 01 and 04) ------------------
   mode "tree": `rounds` from treeSum (logic); round r pairs receivers at level r.
   mode "naive": `steps` from naiveSum; core 0 adds one value per step.
   `values` puts numbers in the top circles and partial sums in the + nodes; without
   it the nodes read "+" and the figure is a bare tree shape. The vertical spacing is the same in both
   modes, so the naive chain is visibly taller: the height is the critical path. */
// `narrow`: a tighter layout (columns 32 apart, about 300 units wide) that draws at about
// 1:1 in a phone's 312px column, so the labels keep their size instead of shrinking.
export function SumTree({
  C,
  p = 8,
  mode = "tree",
  rounds = [],
  steps = [],
  values = null,
  levelGap = 58,
  narrow = false
}) {
  const X0 = narrow ? 58 : 96,
    DX = narrow ? 32 : 62,
    R = narrow ? 13 : 16,
    TOP = values ? 44 : 26;
  const cx = i => X0 + i * DX;
  const ly = l => TOP + l * levelGap;
  const levels = mode === "tree" ? rounds.length : steps.length;
  const H = ly(levels) + R + 10;
  const nodes = []; // { level, at, label }
  const sends = []; // { from: [x, y], to: [x, y] }
  const keeps = []; // dashed "keeps its running sum" segments
  if (mode === "tree") {
    const sumAt = {}; // thread -> level of its latest node
    for (let i = 0; i < p; i++) sumAt[i] = 0;
    rounds.forEach((round, r) => {
      const l = r + 1;
      round.forEach(e => {
        sends.push({
          from: [cx(e.from), ly(sumAt[e.from])],
          to: [cx(e.to), ly(l)]
        });
        keeps.push({
          x: cx(e.to),
          y1: ly(sumAt[e.to]),
          y2: ly(l)
        });
        nodes.push({
          level: l,
          at: e.to,
          label: values ? String(e.sum) : "+"
        });
        sumAt[e.to] = l;
      });
    });
  } else {
    steps.forEach((e, j) => {
      const l = j + 1;
      sends.push({
        from: [cx(e.from), ly(0)],
        to: [cx(0), ly(l)]
      });
      keeps.push({
        x: cx(0),
        y1: ly(l - 1),
        y2: ly(l)
      });
      nodes.push({
        level: l,
        at: 0,
        label: values ? String(e.sum) : "+"
      });
    });
  }
  const unit = (dx, dy) => {
    const n = Math.hypot(dx, dy);
    return [dx / n, dy / n];
  };
  const circle = (x, y, label, key, strong) => /*#__PURE__*/React.createElement("g", {
    key: key
  }, /*#__PURE__*/React.createElement("circle", {
    cx: x,
    cy: y,
    r: R,
    fill: C.bg,
    stroke: strong ? C.acc : C.muted,
    strokeWidth: strong ? 1.6 : 1
  }), /*#__PURE__*/React.createElement("text", {
    x: x,
    y: y + 4.5,
    textAnchor: "middle",
    fontSize: label.length > 2 ? FS.meta : FS.code,
    fill: C.fg
  }, label));
  return /*#__PURE__*/React.createElement("svg", {
    viewBox: `0 0 ${cx(p - 1) + (narrow ? R + 4 : 30)} ${H}`,
    role: "img",
    style: {
      width: "100%",
      height: "auto",
      maxWidth: 600,
      display: "block",
      margin: "0 auto",
      fontFamily: "var(--ui-font)"
    },
    "aria-label": mode === "tree" ? `${rounds.length} rounds: ` + rounds.map((rd, r) => `round ${r + 1}: ` + rd.map(e => `${e.from} into ${e.to}`).join(", ")).join("; ") : `${steps.length} steps, each adding one core's value into core 0`
  }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("marker", {
    id: "sumtree-arrow",
    markerWidth: "10",
    markerHeight: "10",
    refX: "8",
    refY: "5",
    orient: "auto",
    markerUnits: "userSpaceOnUse"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M1.5,1.5 L9,5 L1.5,8.5 Z",
    fill: C.fg
  }))), Array.from({
    length: levels
  }, (_, l) => /*#__PURE__*/React.createElement("text", {
    key: "lbl" + l,
    x: 0,
    y: ly(l + 1) + 4,
    fontSize: narrow ? FS.meta : FS.small,
    fill: C.muted
  }, `${mode === "tree" ? "round" : "step"} ${l + 1}`)), keeps.map((k, i) => /*#__PURE__*/React.createElement("line", {
    key: "k" + i,
    x1: k.x,
    y1: k.y1 + R,
    x2: k.x,
    y2: k.y2 - R,
    stroke: C.muted,
    strokeWidth: "1.3",
    strokeDasharray: "4 3"
  })), sends.map((s, i) => {
    const [ux, uy] = unit(s.to[0] - s.from[0], s.to[1] - s.from[1]);
    return /*#__PURE__*/React.createElement("line", {
      key: "s" + i,
      x1: s.from[0] + ux * R,
      y1: s.from[1] + uy * R,
      x2: s.to[0] - ux * (R + 2),
      y2: s.to[1] - uy * (R + 2),
      stroke: C.fg,
      strokeWidth: "1.3",
      markerEnd: "url(#sumtree-arrow)"
    });
  }), values && Array.from({
    length: p
  }, (_, i) => /*#__PURE__*/React.createElement("text", {
    key: "core" + i,
    x: cx(i),
    y: ly(0) - R - 7,
    textAnchor: "middle",
    fontSize: FS.meta,
    fill: C.muted
  }, narrow ? `c${i}` : `core ${i}`)), Array.from({
    length: p
  }, (_, i) => circle(cx(i), ly(0), values ? String(values[i]) : String(i), "t" + i)), nodes.map((n, i) => circle(cx(n.at), ly(n.level), n.label, "n" + i, i === nodes.length - 1)));
}

/* ==== LaneWalk: code stepped across threads or processes ===========================
   The note 11 global-sum figure, generalized. A trace of LaneMachine snapshots
   (_logic.mjs) is drawn as one lane per thread: its cells (registers, locals) on a
   card, its listing under it with a marker on the line it ran; the shared variables
   sit between the lanes (two lanes) or above them (more), and every load, store, send
   and receive of the current step is one arrow carrying its value. A time strip keeps
   the shape of a timing table and jumps on click; a caption says what each lane did.

   Config (all functions take a mode key, so a figure can offer variants):
     modes: [{ key, label }], modeLabel   the toggle; omit for a single variant
     trace(mode)                           LaneMachine snapshots
     shared(mode): [{ addr, label?, short?, note?, get?(snap), small?, chan?: "1>0" }]
                                           short: the label on a phone, when several
                                           cells share the row ("1 → 0" for a channel)
                                           chan: the cell is a message channel; sends
                                           arrive in it and receives leave from it
     cells(mode, lane, narrow): [{ name, get(laneSnap), holds?: addr, small? }]   holds adds "built on N"
     sub(mode, laneSnap, snap)             a short line under the lane name
     listing(mode): [{ t, key?, keys?, elided?, label? }], lang ("a64" | "cpp"), listingLabel
                                           (keys: several steps that share one line)
     arrowLabel(event)                     label for load/store/send/recv arrows
                                           one listing for all lanes, a marker per lane
     source(mode, narrow, snap): string    the C line(s) both lanes run, shown once
     arrows: false                         no event arrows (busy figures, many lanes)
     wrapListing: true                     wrap long listing lines on phones (default: scroll)
     below(mode, narrow, snap, C)          a block under the lanes (not reserved: keep it one height)
     output(snap): [{ lane, text }], outputLabel
                                           printed lines as a terminal block, sized for the run
     status(snap, mode, C)                 a short readout at the end of the source row
     say(op, laneSnap, snap, mode)         caption for what a lane ran this step; say, note,
                                           source and status are called for every step (to
                                           reserve room), so they must not have side effects
     strip(op): short label for the time strip
     note(snap, k, trace)                  { text, tone: "neg" | "pos" | null }
     intro(mode)                           caption before time 0; footer: caption under it
   ================================================================================== */

/* AArch64, enough for the trimmed listings: mnemonic, registers, immediates, symbols. */
const A64_RE = /(\/\/[^\n]*)|(\b(?:[wxdsv]\d+|sp|xzr|wzr)\b)|(#-?\d+(?:\.\d+)?)|(\b[A-Za-z_][\w.]*\b)|(\s+)|([^\sA-Za-z0-9_#])/g;
registerLang("a64", line => {
  let first = true;
  return tokenize(line, A64_RE, m => {
    if (m[1]) return "mm-tok-com";
    if (m[2]) return "mm-tok-ty";
    if (m[3]) return "mm-tok-num";
    if (m[4]) {
      const c = first ? "mm-tok-kw" : "mm-tok-fn";
      first = false;
      return c;
    }
    return undefined;
  });
});
const HUE_BG = (hue, pct) => `color-mix(in srgb, ${hue} ${pct}%, transparent)`;

/* A value with an invisible `ghost` (the longest value it will hold) in the same grid
   cell, so the box does not grow when a long value arrives. */
function Held({
  value,
  ghost,
  style
}) {
  const shown = value ?? "–";
  if (typeof ghost !== "string" || typeof shown !== "object" && ghost.length <= String(shown).length) return /*#__PURE__*/React.createElement("div", {
    style: style
  }, shown);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      ...style,
      display: "grid"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      gridArea: "1 / 1"
    }
  }, shown), /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      gridArea: "1 / 1",
      visibility: "hidden"
    }
  }, ghost));
}

/* A register or local on a lane card. `foot` (the "built on" tag) gives the cell a
   minimum width, so on a narrow card two such cells stack instead of clipping the tag. */
export function VarCell({
  C,
  name,
  value,
  hot,
  refEl,
  foot,
  grow = true,
  small,
  ghost
}) {
  return /*#__PURE__*/React.createElement("div", {
    ref: refEl,
    style: {
      flex: grow ? "1 1 0" : "0 0 auto",
      minWidth: foot !== undefined ? 84 : 0,
      border: `1px solid ${hot ? C.acc : C.border}`,
      boxShadow: hot ? `inset 0 0 0 1px ${C.acc}` : "none",
      borderRadius: 5,
      padding: "4px 8px",
      background: C.bg
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: MONO,
      fontSize: FS.small,
      color: C.muted
    }
  }, name), /*#__PURE__*/React.createElement(Held, {
    value: value,
    ghost: ghost,
    style: {
      fontFamily: MONO,
      fontSize: small ? FS.code : FS.value,
      fontWeight: value == null ? 400 : 700,
      color: value == null ? C.muted : C.fg,
      lineHeight: 1.3,
      overflowWrap: "anywhere"
    }
  }), foot !== undefined ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: FS.small,
      minHeight: 17
    }
  }, foot) : null);
}

/* A shared variable, or with `chan` a message channel: MPI's buffer is not memory any
   process owns, so an empty channel is a dashed outline and a solid one holds a message. */
export function SharedCell({
  C,
  label,
  value,
  hot,
  refEl,
  note,
  noteFirst,
  small,
  compact,
  ghost,
  chan
}) {
  const dashed = chan && value == null && !hot;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 6,
      flex: compact ? "1 1 0" : "0 0 auto",
      minWidth: 0
    }
  }, note && noteFirst ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: FS.small,
      color: C.muted,
      textAlign: "center",
      lineHeight: 1.45,
      maxWidth: 200
    }
  }, renderCaption(note)) : null, /*#__PURE__*/React.createElement("div", {
    ref: refEl,
    style: {
      minWidth: compact ? 0 : 150,
      width: compact ? "100%" : "auto",
      textAlign: "center",
      border: `1px ${dashed ? "dashed" : "solid"} ${hot ? C.acc : C.border}`,
      boxShadow: hot ? `inset 0 0 0 1px ${C.acc}` : "none",
      borderRadius: 6,
      padding: compact ? "6px 8px" : "8px 14px",
      background: dashed ? "transparent" : C.bg
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: MONO,
      fontSize: FS.small,
      color: C.muted
    }
  }, label), /*#__PURE__*/React.createElement(Held, {
    value: value,
    ghost: ghost,
    style: {
      fontFamily: MONO,
      fontSize: small ? FS.code : FS.display,
      fontWeight: small || value == null ? 400 : 700,
      color: value == null ? C.muted : C.fg,
      lineHeight: 1.25,
      maxWidth: 200,
      overflowWrap: "anywhere",
      justifyItems: "center"
    }
  })), note && !noteFirst ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: FS.small,
      color: C.muted,
      textAlign: "center",
      lineHeight: 1.45,
      maxWidth: 200
    }
  }, renderCaption(note)) : null);
}

/* One lane's listing. `at` is the key of the line this lane is on; `active` draws it
   in the lane's hue (it ran this step), otherwise the marker alone shows where it is. */
export function LaneListing({
  C,
  hue,
  lines,
  at,
  active,
  waiting,
  lang = "a64",
  heading
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "mm-code",
    style: {
      minWidth: 0,
      overflowX: "auto",
      border: `1px solid ${C.border}`,
      background: C.bg
    }
  }, heading ? /*#__PURE__*/React.createElement("div", {
    className: "mm-code__line",
    style: {
      color: C.muted,
      fontFamily: "var(--font-prose)",
      fontSize: FS.small
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "mm-code__marks"
  }), heading) : null, lines.map((l, i) => {
    const here = l.key != null && l.key === at;
    return /*#__PURE__*/React.createElement("div", {
      key: i,
      className: "mm-code__line" + (l.elided ? " mm-code__line--elide" : ""),
      style: {
        background: here && active ? HUE_BG(hue, waiting ? 9 : 18) : "transparent"
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "mm-code__marks",
      "aria-hidden": "true",
      style: {
        color: hue
      }
    }, here ? "▶" : ""), /*#__PURE__*/React.createElement("span", {
      className: "mm-code__txt",
      style: {
        whiteSpace: "pre",
        paddingLeft: l.label || l.elided ? 0 : "1.2ch"
      }
    }, l.elided ? `... ${l.t}` : l.label ? /*#__PURE__*/React.createElement("span", {
      style: {
        color: C.muted
      }
    }, l.t) : highlight(l.t, lang)));
  }));
}

/* One listing that several lanes run: a gutter slot per lane holds that lane's marker,
   and a line a lane ran this step is tinted in its hue (split when two ran the same
   line). `marks`: [{ at, hue, active, waiting }], one per lane. */
export function SharedListing({
  C,
  lines,
  marks,
  lang = "cpp",
  wrap = false
}) {
  return /*#__PURE__*/React.createElement("div", {
    className: "mm-code",
    style: {
      minWidth: 0,
      overflowX: "auto"
    }
  }, lines.map((l, i) => {
    const on = marks.map(m => m.at != null && (l.key === m.at || l.keys && l.keys.includes(m.at)));
    const ran = marks.filter((m, j) => on[j] && m.active);
    const bg = ran.length === 0 ? "transparent" : ran.length === 1 ? HUE_BG(ran[0].hue, ran[0].waiting ? 9 : 18) : `linear-gradient(90deg, ${ran.map((m, j) => `${HUE_BG(m.hue, m.waiting ? 9 : 18)} ${j * 100 / ran.length}% ${(j + 1) * 100 / ran.length}%`).join(", ")})`;
    return /*#__PURE__*/React.createElement("div", {
      key: i,
      className: "mm-code__line" + (l.elided ? " mm-code__line--elide" : ""),
      style: {
        background: bg
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "mm-code__marks",
      "aria-hidden": "true",
      style: {
        minWidth: `${marks.length * 1.3}ch`
      }
    }, marks.map((m, j) => /*#__PURE__*/React.createElement("span", {
      key: j,
      style: {
        width: "1.3ch",
        color: m.hue,
        textAlign: "center"
      }
    }, on[j] ? "▶" : ""))), /*#__PURE__*/React.createElement("span", {
      className: "mm-code__txt",
      style: {
        whiteSpace: wrap ? "pre-wrap" : "pre",
        paddingLeft: l.label || l.elided ? 0 : "1.2ch"
      }
    }, l.elided ? `... ${l.t}` : l.label ? /*#__PURE__*/React.createElement("span", {
      style: {
        color: C.muted
      }
    }, l.t) : highlight(l.t, lang)));
  }));
}

/* A program's output as a terminal: one line per printed line, in the code-listing tier,
   with `rows` lines reserved from the start so the block does not grow while stepping
   (an empty terminal, not a gap). A line printed this step is tinted in its lane's hue;
   `lane: null` draws no dot (one printer, named in the label).
   lines: [{ lane, text }]; prev: the previous step's lines. */
export function Output({
  C,
  label = "stdout",
  lines,
  prev = [],
  rows
}) {
  const fresh = lines.length > prev.length ? lines.length - 1 : -1;
  const pad = Array.from({
    length: Math.max(0, rows - lines.length)
  }, () => null);
  return /*#__PURE__*/React.createElement("div", {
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
  }, label), /*#__PURE__*/React.createElement("div", {
    className: "mm-code",
    style: {
      minWidth: 0,
      overflowX: "auto"
    }
  }, lines.map((p, i) => {
    const hue = p.lane == null ? C.muted : threadColor(C, p.lane);
    return /*#__PURE__*/React.createElement("div", {
      key: i,
      className: "mm-code__line",
      style: {
        background: i === fresh ? HUE_BG(hue, 18) : "transparent"
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "mm-code__marks",
      "aria-hidden": "true"
    }, p.lane == null ? null : /*#__PURE__*/React.createElement("span", {
      style: {
        width: 8,
        height: 8,
        borderRadius: 4,
        background: hue,
        alignSelf: "center"
      }
    })), /*#__PURE__*/React.createElement("span", {
      className: "mm-code__txt",
      style: {
        whiteSpace: "pre"
      }
    }, p.text));
  }), pad.map((_, i) => /*#__PURE__*/React.createElement("div", {
    key: "pad" + i,
    className: "mm-code__line",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("span", {
    className: "mm-code__marks"
  }), /*#__PURE__*/React.createElement("span", {
    className: "mm-code__txt",
    style: {
      color: C.muted
    }
  }, i === 0 && lines.length === 0 ? "–" : "\u00a0")))));
}

/* Arrows between DOM cells, measured against `boxRef` (re-measured on resize). Each
   arrow: { from, to } as ref objects, `hue`, `label`. Horizontal when the two cells
   overlap vertically, otherwise vertical-ish from bottom to top. `obstacles` (refs) are
   cells an arrow must not cross: a horizontal arrow that would pass through one curves
   under the row instead and enters its cell from below. */
export function FlowArrows({
  C,
  boxRef,
  arrows,
  deps = [],
  obstacles = []
}) {
  const [geo, setGeo] = React.useState([]);
  // A passive effect, not a layout one: the box is this component's parent, and a
  // child's layout effect runs before the parent's ref is attached.
  React.useEffect(() => {
    const measure = () => {
      const box = boxRef.current;
      if (!box) return;
      const o = box.getBoundingClientRect();
      const r = ref => {
        if (!ref || !ref.current) return null;
        const b = ref.current.getBoundingClientRect();
        return {
          l: b.left - o.left,
          r: b.right - o.left,
          t: b.top - o.top,
          b: b.bottom - o.top
        };
      };
      setGeo(arrows.map(a => {
        let A = r(a.from),
          B = r(a.to);
        if (!A || !B) return null;
        let p, q;
        if (A.b < B.t || A.t > B.b) {
          // stacked
          // a cell inside a card is left or entered at the card's edge, above or below
          // the cell, so the arrow does not cut through the card's heading
          const edge = (R, card) => {
            const K = r(card);
            return K ? {
              ...R,
              t: K.t,
              b: K.b
            } : R;
          };
          if (a.fromCard) A = edge(A, a.fromCard);
          if (a.toCard) B = edge(B, a.toCard);
          const down = A.b < B.t;
          p = [(A.l + A.r) / 2, down ? A.b : A.t];
          q = [(B.l + B.r) / 2, down ? B.t - 1 : B.b + 1];
          return {
            p,
            q,
            hue: a.hue,
            label: a.label
          };
        }
        const y = (Math.max(A.t, B.t) + Math.min(A.b, B.b)) / 2,
          right = A.r < B.l;
        p = [right ? A.r : A.l, y];
        q = [right ? B.l - 1 : B.r + 1, y];
        const lo = Math.min(p[0], q[0]),
          hi = Math.max(p[0], q[0]);
        const blocked = obstacles.map(r).filter(Boolean).some(O => !(O.l === A.l && O.t === A.t) && !(O.l === B.l && O.t === B.t) && O.t < y && y < O.b && O.l < hi - 1 && O.r > lo + 1);
        if (!blocked) return {
          p,
          q,
          hue: a.hue,
          label: a.label
        };
        // an elbow under the row: out of the shared cell's side, down into the gap below
        // the cards, along, and up into the lane cell's bottom edge (or the reverse)
        const aCell = obstacles.some(o => o && o.current && r(o) && r(o).l === A.l && r(o).t === A.t);
        const S = aCell ? B : A,
          L = aCell ? A : B; // shared end, lane-cell end
        const toRight = S.r < L.l,
          dir = toRight ? 1 : -1;
        const sx = toRight ? S.r : S.l,
          x1 = sx + dir * 22,
          lx = (L.l + L.r) / 2;
        const dip = Math.max(A.b, B.b) + 14,
          rr = 7;
        const pts = `M${sx},${y} L${x1 - dir * rr},${y} Q${x1},${y} ${x1},${y + rr} L${x1},${dip - rr} Q${x1},${dip} ${x1 + dir * rr},${dip} ` + `L${lx - dir * rr},${dip} Q${lx},${dip} ${lx},${dip - rr} L${lx},${L.b + 1}`;
        const rev = `M${lx},${L.b + 1} L${lx},${dip - rr} Q${lx},${dip} ${lx - dir * rr},${dip} L${x1 + dir * rr},${dip} ` + `Q${x1},${dip} ${x1},${dip - rr} L${x1},${y + rr} Q${x1},${y} ${x1 - dir * rr},${y} L${sx + dir},${y}`;
        return {
          p,
          q,
          hue: a.hue,
          label: a.label,
          elbow: {
            d: aCell ? rev : pts,
            lx: (x1 + lx) / 2,
            ly: dip + 13
          }
        };
      }).filter(Boolean));
    };
    measure();
    if (typeof ResizeObserver === "undefined" || !boxRef.current) return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(boxRef.current);
    return () => ro.disconnect();
  }, deps);
  const id = React.useId ? React.useId().replace(/:/g, "") : "fa";
  // Where each straight arrow's label sits: at the middle, unless that box would overlap an
  // earlier label (two arrows crossing), in which case it slides along its own arrow.
  const placed = [];
  const labelAt = geo.map(a => {
    if (a.elbow || !a.label) return null;
    const vertical = Math.abs(a.p[0] - a.q[0]) < Math.abs(a.p[1] - a.q[1]);
    const left = a.q[0] < a.p[0];
    const w = String(a.label).length * 7.3 + 4,
      h = 15;
    const at = t => {
      const x = a.p[0] + (a.q[0] - a.p[0]) * t,
        y = a.p[1] + (a.q[1] - a.p[1]) * t;
      const L = {
        x: vertical ? x + (left ? -6 : 6) : x,
        y: vertical ? y : y - 7,
        anchor: vertical ? left ? "end" : "start" : "middle"
      };
      const x0 = L.anchor === "start" ? L.x : L.anchor === "end" ? L.x - w : L.x - w / 2;
      return {
        ...L,
        box: [x0, L.y - 11, x0 + w, L.y - 11 + h]
      };
    };
    const hit = b => placed.some(c => b[0] < c[2] && c[0] < b[2] && b[1] < c[3] && c[1] < b[3]);
    let best = at(0.5);
    for (const t of [0.5, 0.32, 0.68, 0.22, 0.78]) {
      const L = at(t);
      if (!hit(L.box)) {
        best = L;
        break;
      }
    }
    placed.push(best.box);
    return best;
  });
  return /*#__PURE__*/React.createElement("svg", {
    "aria-hidden": "true",
    style: {
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      pointerEvents: "none",
      overflow: "visible"
    }
  }, /*#__PURE__*/React.createElement("defs", null, geo.map((a, i) => /*#__PURE__*/React.createElement("marker", {
    key: i,
    id: `${id}-h${i}`,
    markerWidth: "10",
    markerHeight: "10",
    refX: "8",
    refY: "5",
    orient: "auto",
    markerUnits: "userSpaceOnUse"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M1.5,1.5 L9,5 L1.5,8.5 Z",
    fill: a.hue
  })))), geo.map((a, i) => {
    if (a.elbow) {
      return /*#__PURE__*/React.createElement("g", {
        key: i
      }, /*#__PURE__*/React.createElement("path", {
        d: a.elbow.d,
        fill: "none",
        stroke: a.hue,
        strokeWidth: "2.2",
        markerEnd: `url(#${id}-h${i})`
      }), a.label ? /*#__PURE__*/React.createElement("text", {
        x: a.elbow.lx,
        y: a.elbow.ly,
        textAnchor: "middle",
        fontFamily: MONO,
        fontSize: FS.small,
        fontWeight: "700",
        fill: C.fg,
        stroke: C.bg,
        strokeWidth: "4",
        paintOrder: "stroke"
      }, a.label) : null);
    }
    const L = labelAt[i];
    return /*#__PURE__*/React.createElement("g", {
      key: i
    }, /*#__PURE__*/React.createElement("line", {
      x1: a.p[0],
      y1: a.p[1],
      x2: a.q[0],
      y2: a.q[1],
      stroke: a.hue,
      strokeWidth: "2.2",
      markerEnd: `url(#${id}-h${i})`
    }), L ? /*#__PURE__*/React.createElement("text", {
      x: L.x,
      y: L.y,
      textAnchor: L.anchor,
      fontFamily: MONO,
      fontSize: FS.small,
      fontWeight: "700",
      fill: C.fg,
      stroke: C.bg,
      strokeWidth: "4",
      paintOrder: "stroke"
    }, a.label) : null);
  }));
}

/* The timing table as a strip: one column per tick, one row per lane, click to jump. */
export function TimeStrip({
  C,
  trace,
  k,
  onPick,
  label,
  names,
  mark
}) {
  const steps = trace.slice(1);
  const n = trace[0].lanes.length;
  // keep the current tick in view when the strip is wider than the figure
  const box = React.useRef(null);
  React.useEffect(() => {
    const el = box.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const col = el.querySelector(`[data-tick="${k}"]`);
    if (!col) {
      el.scrollLeft = 0;
      return;
    }
    const left = col.offsetLeft - 80,
      right = col.offsetLeft + col.offsetWidth;
    if (left < el.scrollLeft) el.scrollLeft = Math.max(0, left);else if (right > el.scrollLeft + el.clientWidth) el.scrollLeft = right - el.clientWidth + 8;
  }, [k, trace]);
  // Only what has happened is drawn: a future step is an empty slot on a faint baseline,
  // so the strip fills in as the reader steps instead of showing every label from the start.
  const nameW = 72;
  // every column is wide enough for the longest label in the trace (11px mono is about
  // 6.6px a character), so no pill is clipped; a long trace scrolls instead
  const longest = Math.max(4, ...steps.flatMap(x => x.lanes.map(l => l.ran && !l.ran.waiting ? String(label(l.ran) ?? "").length : 0)));
  const colW = Math.max(38, Math.ceil(longest * 6.6) + 3);
  return /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      overflowX: "auto",
      position: "relative"
    }
  }, /*#__PURE__*/React.createElement("div", {
    role: "group",
    "aria-label": "Time strip: what each lane ran at each time; click a time to jump there",
    style: {
      display: "grid",
      gridTemplateColumns: `${nameW}px repeat(${steps.length}, minmax(${colW}px, 1fr))`,
      columnGap: 2,
      rowGap: 3,
      minWidth: nameW + steps.length * (colW + 2)
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      position: "sticky",
      left: 0,
      background: C.bg,
      zIndex: 1
    }
  }), steps.map((x, j) => /*#__PURE__*/React.createElement("button", {
    key: j,
    type: "button",
    "data-tick": j + 1,
    onClick: () => onPick(j + 1),
    "aria-label": `time ${x.t}`,
    style: {
      all: "unset",
      cursor: "pointer",
      textAlign: "center",
      fontFamily: MONO,
      fontSize: FS.meta,
      lineHeight: "16px",
      color: j + 1 === k ? C.fg : C.muted,
      fontWeight: j + 1 === k ? 700 : 400,
      opacity: j + 1 <= k ? 1 : 0.5,
      borderBottom: `2px solid ${mark && mark(x, j + 1) && j + 1 <= k ? C.neg : "transparent"}`
    }
  }, x.t)), Array.from({
    length: n
  }, (_, tid) => /*#__PURE__*/React.createElement(React.Fragment, {
    key: tid
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: FS.small,
      display: "flex",
      alignItems: "center",
      gap: 5,
      whiteSpace: "nowrap",
      position: "sticky",
      left: 0,
      background: C.bg,
      zIndex: 1,
      overflow: "hidden"
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      width: 8,
      height: 8,
      borderRadius: 4,
      background: threadColor(C, tid),
      flex: "0 0 auto"
    }
  }), names[tid]), steps.map((x, j) => {
    const ran = x.lanes[tid].ran,
      seen = j + 1 <= k,
      now = j + 1 === k,
      hue = threadColor(C, tid);
    const fill = !ran || !seen ? "transparent" : ran.waiting ? `repeating-linear-gradient(135deg, transparent 0 4px, ${HUE_BG(hue, now ? 34 : 22)} 4px 7px)` : HUE_BG(hue, now ? 30 : 14);
    return /*#__PURE__*/React.createElement("button", {
      key: j,
      type: "button",
      onClick: () => onPick(j + 1),
      tabIndex: -1,
      "aria-hidden": "true",
      title: ran ? ran.waiting ? "wait" : label(ran) : "",
      style: {
        all: "unset",
        cursor: "pointer",
        textAlign: "center",
        fontFamily: MONO,
        fontSize: FS.meta,
        height: 20,
        lineHeight: "20px",
        borderRadius: 3,
        whiteSpace: "nowrap",
        overflow: "hidden",
        color: now ? C.fg : C.muted,
        background: fill,
        boxShadow: now && ran ? `inset 0 0 0 1px ${hue}` : !seen ? `inset 0 -1px 0 ${C.border}` : "none"
      }
    }, ran && seen ? ran.waiting ? "wait" : label(ran) : "");
  })))));
}

/* Every state a region takes, stacked in one grid cell with only the current one visible:
   the region is as tall (and as wide) as its largest state from the first step, so nothing
   under it moves while the reader steps, and the Next button stays under the pointer.
   `items`: [{ key, node }]; `at`: the key to show. Duplicate keys are drawn once. */
export function Reserve({
  items,
  at,
  style
}) {
  const seen = new Set();
  const uniq = items.filter(it => seen.has(it.key) ? false : (seen.add(it.key), true));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      minWidth: 0,
      ...style
    }
  }, uniq.map(it => {
    const on = it.key === at;
    return /*#__PURE__*/React.createElement("div", {
      key: it.key,
      "aria-hidden": on ? undefined : true,
      style: {
        gridArea: "1 / 1",
        minWidth: 0,
        alignSelf: "start",
        visibility: on ? "visible" : "hidden"
      }
    }, it.node);
  }));
}

/* The longest of a cell's values over a trace, as text: drawn invisibly under the current
   value, so the cell has its final size before the value arrives. */
export const longestText = values => values.reduce((a, v) => {
  if (v != null && typeof v === "object") return a; // an element: nothing to measure
  const t = v == null ? "–" : String(v);
  return t.length > a.length ? t : a;
}, "");
function CaptionBlock({
  C,
  lines,
  note
}) {
  const bad = note && note.tone === "neg";
  return /*#__PURE__*/React.createElement("div", {
    style: {
      borderLeft: `3px solid ${bad ? C.neg : C.border}`,
      padding: "2px 0 2px 12px",
      display: "flex",
      flexDirection: "column",
      gap: 4
    }
  }, lines.map(([tid, t, name], i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      fontSize: FS.text,
      lineHeight: 1.5
    }
  }, tid !== null ? /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 600,
      whiteSpace: "nowrap",
      marginRight: 6
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      display: "inline-block",
      width: 8,
      height: 8,
      borderRadius: 4,
      background: threadColor(C, tid),
      marginRight: 6,
      verticalAlign: 1
    }
  }), name) : null, renderCaption(t))), note && note.text ? /*#__PURE__*/React.createElement("div", {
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
      background: bad ? C.neg : note.tone === "pos" ? C.pos : C.mid
    }
  }), /*#__PURE__*/React.createElement("span", null, renderCaption(note.text))) : null);
}
const captionKey = (lines, note) => {
  try {
    return JSON.stringify([lines, note ? [note.tone, note.text] : null]);
  } catch (e) {
    return String(Math.random());
  }
};

/* What happened this step, as text beside a left rule (C.neg when the step is the failure).
   `reserve`: the captions of every step, [{ lines, note }]; the block then keeps the
   height of the tallest from the start, and the rule still ends with the visible text.
   Without it, `minLines` reserves about that many lines below the text. */
export function StepCaption({
  C,
  lines,
  note,
  minLines = 1,
  reserve
}) {
  if (reserve) {
    const items = [{
      key: captionKey(lines, note),
      node: /*#__PURE__*/React.createElement(CaptionBlock, {
        C: C,
        lines: lines,
        note: note
      })
    }, ...reserve.map(r => ({
      key: captionKey(r.lines, r.note),
      node: /*#__PURE__*/React.createElement(CaptionBlock, {
        C: C,
        lines: r.lines,
        note: r.note
      })
    }))];
    return /*#__PURE__*/React.createElement(Reserve, {
      items: items,
      at: items[0].key
    });
  }
  return /*#__PURE__*/React.createElement("div", {
    style: {
      minHeight: minLines * 25
    }
  }, /*#__PURE__*/React.createElement(CaptionBlock, {
    C: C,
    lines: lines,
    note: note
  }));
}
export function LaneWalk(cfg) {
  const C = useColors();
  const wrap = React.useRef(null);
  const narrow = useWidth(wrap) < 600;
  const modes = cfg.modes || [{
    key: "only",
    label: ""
  }];
  const [mode, setMode] = React.useState(modes[0].key);
  const trace = React.useMemo(() => cfg.trace(mode), [mode]);
  const s = useSteps(trace.length);
  const k = Math.min(s.i, trace.length - 1);
  const snap = trace[k],
    prev = k > 0 ? trace[k - 1] : null;
  const lanes = snap.lanes,
    n = lanes.length;
  const names = lanes.map(l => l.name);
  const choose = m => {
    setMode(m);
    s.set(0);
  };

  // refs for arrows: one per shared address, one per lane cell
  const box = React.useRef(null);
  const sharedDefs = cfg.shared ? cfg.shared(mode) : [];
  const memRefs = React.useRef({}),
    cellRefs = React.useRef({});
  const refFor = (bag, key) => bag.current[key] = bag.current[key] || /*#__PURE__*/React.createRef();
  const holdingClash = addr => lanes.filter(l => addr in l.holding).length >= 2;
  const changed = get => prev !== null && get(prev) !== get(snap);
  const arrows = [];
  for (const e of snap.events) {
    const hue = threadColor(C, e.lane);
    if (e.kind === "load" || e.kind === "store") {
      const mem = refFor(memRefs, e.addr),
        cell = refFor(cellRefs, `${e.lane}:${e.reg}`),
        card = refFor(cellRefs, `${e.lane}:card`);
      const label = cfg.arrowLabel ? cfg.arrowLabel(e) : `${e.kind === "load" ? "ldr" : "str"} ${e.value}`;
      arrows.push(e.kind === "load" ? {
        from: mem,
        to: cell,
        toCard: card,
        hue,
        label
      } : {
        from: cell,
        fromCard: card,
        to: mem,
        hue,
        label
      });
    } else if (e.kind === "send" || e.kind === "recv") {
      const ch = e.kind === "send" ? `${e.lane}>${e.to}` : `${e.from}>${e.lane}`;
      const chanDef = sharedDefs.find(d => d.chan === ch);
      const laneEnd = refFor(cellRefs, `${e.lane}:${e.kind === "send" ? e.from || "card" : e.into || "card"}`);
      const label = cfg.arrowLabel ? cfg.arrowLabel(e) : e.kind;
      if (chanDef) {
        const c = refFor(memRefs, chanDef.addr),
          card = refFor(cellRefs, `${e.lane}:card`);
        arrows.push(e.kind === "send" ? {
          from: laneEnd,
          fromCard: card,
          to: c,
          hue,
          label
        } : {
          from: c,
          to: laneEnd,
          toCard: card,
          hue,
          label
        });
      } else if (e.kind === "send") {
        arrows.push({
          from: laneEnd,
          to: refFor(cellRefs, `${e.to}:card`),
          hue,
          label
        });
      }
    }
  }

  // Each region is sized for every state it takes in this trace (see Reserve), so the
  // figure keeps one height while stepping and the Next button does not move.
  const laneCard = (l, tid) => {
    const hue = threadColor(C, tid);
    const cells = cfg.cells ? cfg.cells(mode, l, narrow) : [];
    const own = trace.map(x => x.lanes[tid]);
    const subs = cfg.sub ? trace.map(x => cfg.sub(mode, x.lanes[tid], x)) : null;
    const waits = own.filter(x => x.waiting && !x.done).map(x => cfg.waitingText ? cfg.waitingText(x) : "waiting");
    const waitingNow = l.waiting && !l.done;
    return /*#__PURE__*/React.createElement("div", {
      ref: refFor(cellRefs, `${tid}:card`),
      style: {
        borderTop: `3px solid ${hue}`,
        borderRadius: "2px 2px 6px 6px",
        padding: "8px 10px",
        display: "flex",
        flexDirection: "column",
        gap: 6,
        background: `color-mix(in srgb, ${hue} 6%, ${C.bg})`,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "baseline",
        gap: 6,
        flexWrap: "wrap"
      }
    }, /*#__PURE__*/React.createElement("strong", {
      style: {
        fontSize: FS.text
      }
    }, l.name), subs ? /*#__PURE__*/React.createElement(Held, {
      value: subs[k],
      ghost: longestText(subs),
      style: {
        fontFamily: MONO,
        fontSize: FS.small,
        color: C.muted
      }
    }) : null), cells.length ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        flexWrap: "wrap",
        gap: 6,
        flexDirection: tid === 0 && n === 2 && !narrow ? "row-reverse" : "row"
      }
    }, cells.map(c => {
      const held = c.holds && c.holds in l.holding;
      return /*#__PURE__*/React.createElement(VarCell, {
        key: c.name,
        C: C,
        name: c.name,
        value: c.get(l),
        refEl: refFor(cellRefs, `${tid}:${c.name}`),
        small: c.small,
        ghost: longestText(own.map(x => c.get(x))),
        hot: changed(x => c.get(x.lanes[tid])),
        foot: c.holds ? held ? /*#__PURE__*/React.createElement("span", {
          style: {
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            whiteSpace: "nowrap"
          }
        }, /*#__PURE__*/React.createElement("span", {
          "aria-hidden": "true",
          style: {
            width: 7,
            height: 7,
            borderRadius: 4,
            background: holdingClash(c.holds) ? C.neg : C.mid
          }
        }), "built on ", /*#__PURE__*/React.createElement("span", {
          style: {
            fontFamily: MONO
          }
        }, l.holding[c.holds])) : " " : undefined
      });
    })) : null, waits.length ? /*#__PURE__*/React.createElement("div", {
      style: {
        order: 3,
        display: "grid",
        fontSize: FS.small,
        color: C.muted,
        overflowWrap: "anywhere"
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        gridArea: "1 / 1"
      }
    }, waitingNow ? renderCaption(cfg.waitingText ? cfg.waitingText(l) : "waiting") : null), /*#__PURE__*/React.createElement("span", {
      "aria-hidden": "true",
      style: {
        gridArea: "1 / 1",
        visibility: "hidden"
      }
    }, renderCaption(longestText(waits)))) : null);
  };

  // room under the shared row for arrows, only if some step of this trace draws one
  const hasArrows = cfg.arrows !== false && trace.some(x => x.events.some(e => ["load", "store", "send", "recv"].includes(e.kind)));
  const sharedValue = (d, x) => d.get ? d.get(x) : x.mem[d.addr];
  const shared = /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: narrow ? 6 : 14,
      justifyContent: "center",
      flexWrap: narrow && sharedDefs.length > 1 ? "nowrap" : "wrap",
      padding: n === 2 && !narrow ? "0 40px" : 0,
      marginBottom: (narrow || n !== 2) && hasArrows ? 26 : 0
    }
  }, sharedDefs.map(d => /*#__PURE__*/React.createElement(SharedCell, {
    key: d.addr,
    C: C,
    label: narrow && sharedDefs.length > 1 && d.short ? d.short : d.label || d.addr,
    value: sharedValue(d, snap),
    small: d.small,
    compact: narrow && sharedDefs.length > 1,
    ghost: longestText(trace.map(x => sharedValue(d, x))),
    chan: !!d.chan,
    hot: changed(x => JSON.stringify(sharedValue(d, x))),
    refEl: refFor(memRefs, d.addr),
    note: d.note,
    noteFirst: narrow || n !== 2
  })));
  const listingLines = cfg.listing ? cfg.listing(mode) : null;
  const lastRanKey = tid => {
    for (let j = k; j >= 1; j--) {
      const r = trace[j].lanes[tid].ran;
      if (r) return r.key;
    }
    return null;
  };
  const listingAt = (l, tid) => {
    if (l.ran) return l.ran.key;
    if (l.done) return listingLines && listingLines.some(x => x.key === "done") ? "done" : lastRanKey(tid);
    if (k === 0) return cfg.startAt ? cfg.startAt(mode, tid) : null;
    return lastRanKey(tid);
  };

  // what each lane did at step j, one line per lane that moved, plus the step's note
  const captionAt = j => {
    const x = trace[j];
    const lines = j === 0 ? [[null, cfg.intro ? cfg.intro(mode) : "Before time 0."]] : x.lanes.map((l, tid) => {
      if (!l.ran) return l.done && trace[j - 1] && !trace[j - 1].lanes[tid].done ? [tid, "is done.", l.name] : null;
      const t = cfg.say(l.ran, l, x, mode);
      return t ? [tid, t, l.name] : null;
    }).filter(Boolean);
    return {
      lines,
      note: cfg.note ? cfg.note(x, j, trace, mode) : null
    };
  };
  const captions = React.useMemo(() => trace.map((_, j) => captionAt(j)), [trace, mode]);
  const caption = captions[k];

  // the source row's code and status, keyed by their text so equal states are drawn once
  const states = f => trace.map((x, j) => {
    const v = f(x);
    return {
      key: typeof v === "string" ? "s:" + v : "j" + j,
      node: v
    };
  });
  const sourceStates = cfg.source ? states(x => cfg.source(mode, narrow, x)) : null;
  const statusStates = cfg.status ? states(x => cfg.status(x, mode, C)) : null;
  const twoUp = n === 2 && !narrow && sharedDefs.length > 0;
  return /*#__PURE__*/React.createElement("div", {
    ref: wrap,
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 12,
      color: C.fg
    }
  }, cfg.title ? /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, cfg.title) : null, cfg.srTitle ? /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, cfg.srTitle) : null, modes.length > 1 ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      flexWrap: "wrap"
    }
  }, cfg.modeLabel ? /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, cfg.modeLabel) : null, modes.map(m => /*#__PURE__*/React.createElement("button", _extends({
    key: m.key,
    type: "button"
  }, btn(mode === m.key), {
    onClick: () => choose(m.key)
  }), m.label))) : null, /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      position: "relative",
      display: "flex",
      flexDirection: "column",
      gap: narrow ? 10 : 12
    }
  }, twoUp ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gap: 14,
      gridTemplateColumns: "1fr auto 1fr"
    }
  }, laneCard(lanes[0], 0), shared, laneCard(lanes[1], 1)) : /*#__PURE__*/React.createElement(React.Fragment, null, sharedDefs.length ? shared : null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gap: 10,
      gridTemplateColumns: `repeat(${Math.min(n, narrow ? 2 : 4)}, minmax(0, 1fr))`
    }
  }, lanes.map((l, tid) => /*#__PURE__*/React.createElement(React.Fragment, {
    key: tid
  }, laneCard(l, tid))))), cfg.below ? cfg.below(mode, narrow, snap, C) : null, cfg.output ? /*#__PURE__*/React.createElement(Output, {
    C: C,
    label: cfg.outputLabel,
    lines: cfg.output(snap),
    prev: prev ? cfg.output(prev) : [],
    rows: Math.max(1, ...trace.map(x => cfg.output(x).length))
  }) : null, sourceStates ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "baseline",
      gap: "4px 12px",
      flexWrap: "wrap",
      padding: "0 2px"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: FS.small,
      color: C.muted
    }
  }, cfg.sourceLabel || "the C, for every lane"), /*#__PURE__*/React.createElement("code", {
    style: {
      fontFamily: MONO,
      fontSize: FS.code,
      whiteSpace: "pre",
      maxWidth: "100%",
      overflowX: "auto"
    }
  }, /*#__PURE__*/React.createElement(Reserve, {
    items: sourceStates,
    at: sourceStates[k].key
  })), statusStates ? /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 6,
      fontSize: FS.small,
      marginLeft: "auto"
    }
  }, /*#__PURE__*/React.createElement(Reserve, {
    items: statusStates,
    at: statusStates[k].key,
    style: {
      justifyItems: "end"
    }
  })) : null) : null, listingLines ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 4
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "2px 12px",
      flexWrap: "wrap",
      fontSize: FS.small,
      color: C.muted
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      flexBasis: narrow ? "100%" : "auto"
    }
  }, cfg.listingLabel || "the code every lane runs"), lanes.map((l, tid) => /*#__PURE__*/React.createElement("span", {
    key: tid,
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 4,
      whiteSpace: "nowrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      color: threadColor(C, tid)
    }
  }, "\u25B6"), l.name))), /*#__PURE__*/React.createElement(SharedListing, {
    C: C,
    lines: listingLines,
    lang: cfg.lang || "cpp",
    wrap: !!cfg.wrapListing && narrow,
    marks: lanes.map((l, tid) => ({
      at: listingAt(l, tid),
      hue: threadColor(C, tid),
      active: !!l.ran,
      waiting: !!(l.ran && l.ran.waiting)
    }))
  })) : null, cfg.arrows === false ? null : /*#__PURE__*/React.createElement(FlowArrows, {
    C: C,
    boxRef: box,
    arrows: arrows,
    deps: [k, mode, narrow],
    obstacles: Object.entries(cellRefs.current).filter(([key]) => !key.endsWith(":card")).map(([, ref]) => ref)
  })), /*#__PURE__*/React.createElement(StepCaption, {
    C: C,
    lines: caption.lines,
    note: caption.note,
    reserve: captions
  }), /*#__PURE__*/React.createElement(StepNav, {
    s: s,
    labels: trace.map(x => x.t < 0 ? "before time 0" : `time ${x.t}`)
  }), /*#__PURE__*/React.createElement(TimeStrip, {
    C: C,
    trace: trace,
    k: k,
    onPick: s.set,
    names: names,
    label: cfg.strip || (r => r.key),
    mark: cfg.mark
  }), cfg.footer ? /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      lineHeight: 1.55
    }
  }, renderCaption(cfg.footer(mode))) : null);
}