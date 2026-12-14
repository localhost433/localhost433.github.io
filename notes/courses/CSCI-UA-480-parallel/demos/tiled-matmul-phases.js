/* AUTO-GENERATED from tiled-matmul-phases.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useColors, Figure, useWidth, useSteps, StepNav, SharedListing, StepCaption, threadColor, MONO, FS } from "@course";
import { tiledPhaseRun, MATMUL_M, MATMUL_N, MATMUL_W } from "@course/logic";

/* The shared-memory MatrixMulKernel of note 19 with Width = 4 and TILE_WIDTH = 2: four
   blocks of 2 x 2 threads, two phases each. The figure follows one block (pick it by
   clicking a cell of Pd); its four threads run in step, so one snapshot covers all of
   them. tiledPhaseRun in _logic.mjs gives every snapshot: the collaborative load, the
   first barrier, one step per k of the inner loop, the second barrier, and the store.
   Matrices are drawn as in notes 17 and 18, Nd above Pd and Md to its left; Mds and Nds,
   the block's shared memory, sit to the right (below on a phone). A cell a thread copies
   in a load step is tinted with that thread's hue in both places; the column of Mds and
   the row of Nds read in a k step are the accent. Values are the small integers of
   note 17's figure, so every sum can be checked by eye. */

const W = MATMUL_W,
  T = 2;
const LISTING = [{
  t: "__global__ void MatrixMulKernel(float* Md, float* Nd, float* Pd, int Width)"
}, {
  t: "{"
}, {
  t: "   __shared__ float Mds[TILE_WIDTH][TILE_WIDTH];"
}, {
  t: "   __shared__ float Nds[TILE_WIDTH][TILE_WIDTH];"
}, {
  t: "   int bx = blockIdx.x;  int by = blockIdx.y;"
}, {
  t: "   int tx = threadIdx.x; int ty = threadIdx.y;"
}, {
  t: "   int Row = by * TILE_WIDTH + ty;",
  keys: ["init"]
}, {
  t: "   int Col = bx * TILE_WIDTH + tx;",
  keys: ["init"]
}, {
  t: "   float Pvalue = 0;",
  key: "init"
}, {
  t: "   for (int m = 0; m < Width/TILE_WIDTH; ++m) {"
}, {
  t: "      Mds[ty][tx] = Md[Row*Width + (m*TILE_WIDTH + tx)];",
  key: "load"
}, {
  t: "      Nds[ty][tx] = Nd[(m*TILE_WIDTH + ty)*Width + Col];",
  keys: ["load"]
}, {
  t: "      __syncthreads();",
  key: "sync1"
}, {
  t: "      for (int k = 0; k < TILE_WIDTH; ++k)"
}, {
  t: "         Pvalue += Mds[ty][k] * Nds[k][tx];",
  key: "k"
}, {
  t: "      __syncthreads();",
  key: "sync2"
}, {
  t: "   }"
}, {
  t: "   Pd[Row*Width + Col] = Pvalue;",
  key: "store"
}, {
  t: "}"
}];
const THREADS = [[0, 0], [1, 0], [0, 1], [1, 1]]; // (tx, ty) in thread-ID order
const tid = (tx, ty) => ty * T + tx;
function captionFor(st, b) {
  const r0 = b.by * T,
    c0 = b.bx * T;
  const span = a => `${a} and ${a + 1}`;
  if (st.key === "init") {
    return [`Block (${b.bx}, ${b.by}) computes the tile of \`Pd\` in rows ${span(r0)} and columns ${span(c0)}. Each of its four threads works out \`Row\` and \`Col\` and sets \`Pvalue = 0\`.`];
  }
  if (st.key === "load") {
    const mc = st.m * T;
    return [`Phase ${st.m}: each thread copies one element of \`Md\` (rows ${span(r0)}, columns ${span(mc)}) and one of \`Nd\` (rows ${span(mc)}, columns ${span(c0)}) into shared memory.`, `Global loads by this block so far: ${st.loads}.`];
  }
  if (st.key === "sync1") {
    return ["First `__syncthreads()`: no thread starts multiplying until all four have written their elements of `Mds` and `Nds`."];
  }
  if (st.key === "k") {
    return [`\`k = ${st.k}\`: every thread adds \`Mds[ty][${st.k}] * Nds[${st.k}][tx]\`, reading column ${st.k} of \`Mds\` and row ${st.k} of \`Nds\`. Both come from shared memory; no global load.`];
  }
  if (st.key === "sync2") {
    return st.m < st.phases - 1 ? ["Second `__syncthreads()`: no thread copies the next phase's elements over `Mds` and `Nds` until all four have finished reading them."] : ["Second `__syncthreads()`: after the last phase nothing is overwritten, so this barrier only holds the store back."];
  }
  return [`Each thread stores its \`Pvalue\` in \`Pd[Row*Width + Col]\`. The block loaded ${st.loads} elements from global memory; without shared memory its four threads would load ${st.untiled}.`];
}
export default function TiledMatmulPhases() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [b, setB] = React.useState({
    bx: 1,
    by: 0
  });
  const steps = React.useMemo(() => tiledPhaseRun({
    ...b,
    W,
    T
  }), [b]);
  const s = useSteps(steps.length);
  const st = steps[s.i];
  const pickBlock = (bx, by) => {
    setB({
      bx,
      by
    });
    s.set(0);
  };
  const cell = narrow ? 28 : 34,
    g = 2,
    M4 = W * (cell + g),
    S2 = T * (cell + g);
  const lab = 22,
    topY = 24;
  const mdX = lab,
    ndX = lab + M4 + (narrow ? 14 : 22);
  const pY = topY + M4 + 22;
  const shX = narrow ? null : ndX + M4 + 44;
  const shNdY = narrow ? pY + M4 + 28 : topY + (M4 - S2) / 2;
  const shMdY = narrow ? shNdY : pY + (M4 - S2) / 2;
  const shMdX = narrow ? mdX + M4 - S2 : shX,
    shNdX = narrow ? ndX : shX;
  const VW = narrow ? ndX + M4 + 26 : shX + S2 + 30;
  const VH = narrow ? shNdY + S2 + 6 : pY + M4 + 6;
  const mono = {
    fontFamily: MONO
  };
  const hue = (tx, ty) => threadColor(C, tid(tx, ty));
  const loadedBy = (grid, r, c) => {
    if (!grid) return null;
    for (const row of grid) for (const x of row) if (x && x.r === r && x.c === c) return x;
    return null;
  };
  const isLoad = st.key === "load";
  const inPhase = st.m != null;
  const matCell = (x0, y0, r, c, v, {
    fill,
    op,
    stroke
  } = {}) => /*#__PURE__*/React.createElement("g", {
    key: `${x0}-${y0}-${r}-${c}`
  }, /*#__PURE__*/React.createElement("rect", {
    x: x0 + c * (cell + g),
    y: y0 + r * (cell + g),
    width: cell,
    height: cell,
    rx: 3,
    fill: fill || C.fg,
    fillOpacity: op != null ? op : 0.05,
    stroke: stroke || "none",
    strokeWidth: 1.6
  }), /*#__PURE__*/React.createElement("text", {
    x: x0 + c * (cell + g) + cell / 2,
    y: y0 + r * (cell + g) + cell / 2 + 4.5,
    textAnchor: "middle",
    fontSize: FS.code,
    fill: v == null ? C.muted : C.fg,
    style: mono
  }, v == null ? "–" : v));
  const globalMat = (name, x0, y0, vals, grid, side) => /*#__PURE__*/React.createElement("g", null, side ? /*#__PURE__*/React.createElement("text", {
    x: x0 + M4 + 4,
    y: y0 + 14,
    fontSize: FS.small,
    fill: C.muted,
    style: mono
  }, name) : /*#__PURE__*/React.createElement("text", {
    x: x0 + M4 - g,
    y: y0 - 6,
    textAnchor: "end",
    fontSize: FS.small,
    fill: C.muted,
    style: mono
  }, name), Array.from({
    length: W * W
  }, (_, idx) => {
    const r = Math.floor(idx / W),
      c = idx % W;
    const own = inPhase ? loadedBy(grid, r, c) : null;
    const look = own ? isLoad ? {
      fill: hue(own.tx, own.ty),
      op: 0.4
    } : {
      fill: C.acc,
      op: 0.1
    } : {};
    return matCell(x0, y0, r, c, vals[idx], look);
  }));
  const shared = (name, x0, y0, grid, readK, isM) => /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("text", {
    x: x0,
    y: y0 - 6,
    fontSize: FS.small,
    fill: C.muted,
    style: mono
  }, name), Array.from({
    length: T * T
  }, (_, idx) => {
    const r = Math.floor(idx / T),
      c = idx % T;
    const x = grid ? grid[r][c] : null;
    const read = readK != null && (isM ? c === readK : r === readK);
    const look = isLoad && x ? {
      fill: hue(x.tx, x.ty),
      op: 0.4
    } : read ? {
      fill: C.acc,
      op: 0.22,
      stroke: C.acc
    } : {};
    return matCell(x0, y0, r, c, x ? x.v : null, look);
  }));
  const stored = st.key === "store";
  const kRead = st.key === "k" ? st.k : null;
  const card = ([tx, ty]) => {
    const term = st.key === "k" ? st.terms[ty][tx] : null;
    const status = st.key === "sync1" || st.key === "sync2" ? "at the barrier" : term ? `+= ${term.a} * ${term.b}` : isLoad ? "copied 2" : stored ? "stored" : "";
    return /*#__PURE__*/React.createElement("div", {
      key: `${tx}${ty}`,
      style: {
        background: `color-mix(in srgb, ${hue(tx, ty)} 6%, transparent)`,
        borderTop: `3px solid ${hue(tx, ty)}`,
        padding: "6px 8px",
        display: "flex",
        flexDirection: "column",
        gap: 2,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: FS.small,
        color: C.muted,
        ...mono
      }
    }, `thread (${tx}, ${ty})`), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: FS.code,
        ...mono
      }
    }, "Pvalue ", /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: FS.value
      }
    }, st.Pvalue[ty][tx])), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: FS.small,
        color: C.muted,
        ...mono,
        minHeight: "1.4em"
      }
    }, status));
  };
  const asCaption = x => captionFor(x, b).map(t => [null, t]);
  const reserve = steps.map(x => ({
    lines: asCaption(x)
  }));
  const label = x => x.key === "init" ? "Pvalue = 0" : x.key === "load" ? `load m = ${x.m}` : x.key === "k" ? `k = ${x.k}` : x.key === "store" ? "store" : "sync";
  return /*#__PURE__*/React.createElement(Figure, {
    title: "The shared-memory matrix multiplication kernel with Width 4 and TILE_WIDTH 2: one block's two phases, each a collaborative load into Mds and Nds, a barrier, two steps of partial dot products from shared memory, and a second barrier.",
    caption: "Click a cell of `Pd` to follow the block that computes it. In a load step each element is tinted with the hue of the thread that copies it; in a `k` step the accent marks what the threads read from shared memory."
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "The phases of the tiled matrix multiplication"), /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: `0 0 ${VW} ${VH}`,
    role: "img",
    style: {
      width: VW,
      maxWidth: "100%",
      height: "auto",
      display: "block",
      fontFamily: "var(--font-prose)"
    },
    "aria-label": `Block ${b.bx}, ${b.by}: ${captionFor(st, b).join(" ")}`
  }, globalMat("Nd", ndX, topY, MATMUL_N, st.Nds, true), globalMat("Md", mdX, pY, MATMUL_M, st.Mds, false), /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("text", {
    x: ndX + M4 + 4,
    y: pY + 14,
    fontSize: FS.small,
    fill: C.muted,
    style: mono
  }, "Pd"), Array.from({
    length: W * W
  }, (_, idx) => {
    const r = Math.floor(idx / W),
      c = idx % W;
    const mine = Math.floor(r / T) === b.by && Math.floor(c / T) === b.bx;
    const v = mine && stored ? st.Pvalue[r % T][c % T] : null;
    return matCell(ndX, pY, r, c, v, mine ? {
      fill: C.acc,
      op: stored ? 0.22 : 0.1,
      stroke: stored ? C.acc : "none"
    } : {});
  }), Array.from({
    length: W * W
  }, (_, idx) => {
    const r = Math.floor(idx / W),
      c = idx % W;
    const bx = Math.floor(c / T),
      by = Math.floor(r / T);
    return /*#__PURE__*/React.createElement("rect", {
      key: "pick" + idx,
      x: ndX + c * (cell + g),
      y: pY + r * (cell + g),
      width: cell,
      height: cell,
      fill: "transparent",
      role: "button",
      tabIndex: 0,
      "aria-label": `block ${bx}, ${by}`,
      style: {
        cursor: "pointer"
      },
      onClick: () => pickBlock(bx, by),
      onKeyDown: e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          pickBlock(bx, by);
        }
      }
    });
  })), shared("Nds", shNdX, shNdY, st.Nds, kRead, false), shared("Mds", shMdX, shMdY, st.Mds, kRead, true), narrow ? /*#__PURE__*/React.createElement("text", {
    x: mdX,
    y: shNdY + S2 / 2 + 4,
    fontSize: FS.small,
    fill: C.muted
  }, "shared") : /*#__PURE__*/React.createElement("text", {
    x: shX,
    y: topY - 8,
    fontSize: FS.small,
    fill: C.muted
  }, "shared memory"))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: narrow ? "repeat(2, minmax(0, 1fr))" : "repeat(4, minmax(0, 1fr))",
      gap: 6
    }
  }, THREADS.map(card)), /*#__PURE__*/React.createElement(SharedListing, {
    C: C,
    lines: LISTING,
    lang: "cpp",
    marks: [{
      at: st.key,
      hue: C.acc,
      active: true
    }]
  }), /*#__PURE__*/React.createElement(StepCaption, {
    C: C,
    lines: asCaption(st),
    reserve: reserve
  }), /*#__PURE__*/React.createElement(StepNav, {
    s: s,
    labels: steps.map(label)
  }));
}