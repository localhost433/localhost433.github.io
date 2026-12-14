/* AUTO-GENERATED from vector-cu-memory.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, btn, labelStyle, useWidth, useSteps, StepNav, SharedListing, StepCaption, Reserve, MONO, FS, renderCaption } from "@course";
import { vectorCuRun, VECTOR_CU_VARIANTS } from "@course/logic";

/* The course's vector.cu (note 17), one statement of main per step: host memory and
   device memory as two 10 x 10 grids of ints. vectorCuRun in _logic.mjs runs the kernel's
   arithmetic (device[i] = i with i = threadIdx.x + blockDim.x * blockIdx.x, no bounds
   test) and the copy of `bytes` bytes. Variants: the file as written (<<<10,10>>>, 400
   bytes), five blocks, a 40-byte copy, and a launch with the file's unused BLKS and
   THREADSPBLKS (4 blocks of 256 threads, 924 of them past the 100 ints). The listing is
   main with the declarations, the first print loop's body and the second loop cut;
   only the launch and the copy change between variants.
   Device memory fresh from cudaMalloc is uninitialized and drawn "?"; a "?" copied to the
   host is drawn in neg, since the program prints whatever bytes were there. The cells a
   step writes are tinted with the accent (a fill, not 100 outlines). The row label beside
   the device grid is the block whose threads wrote that row. */

const VARIANTS = [{
  key: "asis",
  label: "as written"
}, {
  key: "half",
  label: "<<<5, 10>>>"
}, {
  key: "bytes40",
  label: "copy 40 bytes"
}, {
  key: "macros",
  label: "<<<BLKS, THREADSPBLKS>>>"
}];
const STEP_LABELS = ["inhost = 0", "print inhost", "cudaMalloc", "kernel launch", "cudaMemcpy", "cudaFree", "print inhost"];
function listing(v) {
  const {
    blocks,
    threads,
    bytes
  } = VECTOR_CU_VARIANTS[v];
  const launch = v === "macros" ? "vecinitKernel<<<BLKS,THREADSPBLKS>>>(device);" : `vecinitKernel<<<${blocks},${threads}>>>(device);`;
  return [{
    t: "__global__ void vecinitKernel(int * device) {"
  }, {
    t: "  int i = threadIdx.x + (blockDim.x * blockIdx.x);",
    keys: ["launch"]
  }, {
    t: "  device[i] = i;",
    keys: ["launch"]
  }, {
    t: "}"
  }, {
    t: "int inhost[100]; int j; int * device;",
    elided: true
  }, {
    t: "for( j = 0; j < 100; j++) inhost[j] = 0;",
    key: "zero"
  }, {
    t: "for( j = 0; j < 100; j++) printf(\"inhost[%d] = %d\\n\", ...);",
    key: "print0"
  }, {
    t: "printf(\"---------\\n\");",
    keys: ["print0"]
  }, {
    t: "cudaMalloc(&device, 100*sizeof(int));",
    key: "malloc"
  }, {
    t: launch,
    key: "launch"
  }, {
    t: `cudaMemcpy(inhost, device, ${bytes}, cudaMemcpyDeviceToHost);`,
    key: "copy"
  }, {
    t: "cudaFree(device);",
    key: "free"
  }, {
    t: "for( j = 0; j < 100; j++) printf(\"inhost[%d] = %d\\n\", ...);",
    key: "print1"
  }];
}
function notes(v, run) {
  const {
    blocks,
    threads,
    bytes
  } = VECTOR_CU_VARIANTS[v];
  const end = run[run.length - 1];
  const garbage = end.host.filter(x => x == null).length;
  const launchText = {
    asis: "The launch starts 10 blocks of 10 threads. Thread `t` of block `b` computes `i = t + 10 * b` and stores `i` in `device[i]`, so block `b` fills row `b`: 100 threads, one per int. The host does not wait here; the launch returns at once.",
    half: "Only 5 blocks of 10 threads: 50 threads write `device[0]` to `device[49]`. Nothing writes `device[50]` to `device[99]`, which still hold whatever was there.",
    bytes40: "The launch starts 10 blocks of 10 threads, and every int of `device` gets its own index, as in the file.",
    macros: "4 blocks of 256 threads: 1024 threads for 100 ints, and the kernel has no `if (i < 100)`. Block 0's threads 0 to 99 fill the array; the other 924 threads store at `device[100]` to `device[1023]`, past the 400 bytes `cudaMalloc` returned."
  }[v];
  const copyText = {
    asis: "`cudaMemcpy` waits until the kernel has finished, then copies 400 bytes, all 100 ints, from device memory into `inhost`.",
    half: "`cudaMemcpy` copies all 400 bytes, including the 50 ints no thread wrote. They arrive in `inhost` as whatever bits were in device memory.",
    bytes40: "`cudaMemcpy` copies 40 bytes: 10 ints. `inhost[10]` to `inhost[99]` keep the zeros the host wrote; the count is bytes, not elements.",
    macros: "`cudaMemcpy` copies the 100 ints, which hold the right values. The 924 stray stores went to memory the program does not own: they may overwrite other data, or end the kernel with an illegal address error that this `cudaMemcpy` would return, and the program checks no return value."
  }[v];
  const printText = {
    asis: "The second loop prints `inhost[0] = 0` through `inhost[99] = 99`.",
    half: `The second loop prints \`inhost[0] = 0\` through \`inhost[49] = 49\`, then ${garbage} values that depend on what device memory held before.`,
    bytes40: "The second loop prints `inhost[0] = 0` through `inhost[9] = 9`, then 90 lines ending in `= 0`.",
    macros: "If the kernel ran to the end, the second loop prints `inhost[0] = 0` through `inhost[99] = 99`, the same as the file as written, although the program wrote 3,696 bytes it never allocated."
  }[v];
  return ["The host sets all 100 ints of `inhost` to 0. `inhost` lives in host memory; nothing is on the GPU yet.", "The first loop prints `inhost[0] = 0` through `inhost[99] = 0`, then the dashed line.", "`cudaMalloc` reserves 100 ints, 400 bytes, in the GPU's global memory and stores their address in the host variable `device`. The memory is not initialized.", launchText, copyText, "`cudaFree` returns the 400 bytes. `device` still holds the old address, which is no longer valid on the GPU.", printText];
}
function Grid({
  C,
  label,
  values,
  changed,
  writer,
  state,
  narrow,
  side
}) {
  const cell = narrow ? 25 : 27,
    gap = 2;
  const lab = side ? narrow ? 44 : 52 : 0;
  const w = lab + 10 * (cell + gap);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 4,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: FS.code,
      color: C.muted
    }
  }, renderCaption(label)), /*#__PURE__*/React.createElement("svg", {
    viewBox: `0 0 ${w} ${10 * (cell + gap)}`,
    style: {
      width: w,
      maxWidth: "100%",
      height: "auto",
      display: "block"
    },
    role: "img",
    "aria-label": state === "none" ? `${label}: not allocated` : state === "freed" ? `${label}: freed` : `${label}: ${values.slice(0, 10).map(x => x == null ? "?" : x).join(", ")} ...`
  }, state === "none" || state === "freed" ? /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("rect", {
    x: lab + 1,
    y: 1,
    width: 10 * (cell + gap) - 2,
    height: 10 * (cell + gap) - 2,
    rx: 5,
    fill: "none",
    stroke: C.border,
    strokeDasharray: "4 3"
  }), /*#__PURE__*/React.createElement("text", {
    x: lab + 5 * (cell + gap),
    y: 5 * (cell + gap) + 5,
    textAnchor: "middle",
    fontSize: FS.text,
    fill: C.muted
  }, state === "none" ? "not allocated" : "freed")) : Array.from({
    length: 100
  }, (_, i) => {
    const r = Math.floor(i / 10),
      c = i % 10;
    const x = lab + c * (cell + gap),
      y = r * (cell + gap);
    const v = values[i];
    const bad = v == null && !side;
    const ch = changed && changed[i];
    return /*#__PURE__*/React.createElement("g", {
      key: i
    }, /*#__PURE__*/React.createElement("rect", {
      x: x,
      y: y,
      width: cell,
      height: cell,
      rx: 3,
      fill: bad ? C.neg : v == null ? "none" : ch ? C.acc : C.fg,
      fillOpacity: bad ? 0.22 : v == null ? 0 : ch ? 0.2 : 0.08,
      stroke: v == null && side ? C.border : "none",
      strokeWidth: 1
    }), /*#__PURE__*/React.createElement("text", {
      x: x + cell / 2,
      y: y + cell / 2 + 4,
      textAnchor: "middle",
      fontSize: FS.small,
      fontFamily: MONO,
      fill: v == null ? C.muted : C.fg
    }, v == null ? "?" : v));
  }), side && state === "live" ? Array.from({
    length: 10
  }, (_, r) => {
    const b = writer ? writer[r * 10] : null;
    return b == null ? null : /*#__PURE__*/React.createElement("text", {
      key: "w" + r,
      x: 0,
      y: r * (cell + gap) + cell / 2 + 4,
      fontSize: FS.small,
      fill: C.muted
    }, "block ", /*#__PURE__*/React.createElement("tspan", {
      fontFamily: MONO
    }, b));
  }) : null));
}
export default function VectorCuMemory() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [v, setV] = React.useState("asis");
  const run = React.useMemo(() => vectorCuRun(v), [v]);
  const s = useSteps(run.length);
  const snap = run[s.i];
  const prev = s.i > 0 ? run[s.i - 1] : null;
  const choose = k => {
    setV(k);
    s.set(0);
  };
  const N = notes(v, run);
  const hostChanged = snap.key === "copy" ? snap.host.map((x, i) => i < snap.copied) : null;
  const devChanged = snap.key === "launch" ? snap.device.map((x, i) => x != null) : null;
  const devState = snap.device == null ? "none" : snap.freed ? "freed" : "live";
  const oobLine = snap.oob && (snap.key === "launch" || snap.key === "copy");
  const oobText = /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      whiteSpace: "nowrap"
    }
  }, "924 stores past the end,"), " ", /*#__PURE__*/React.createElement("span", {
    style: {
      whiteSpace: "nowrap"
    }
  }, /*#__PURE__*/React.createElement("code", {
    style: {
      fontFamily: MONO
    }
  }, "device[100]"), " to ", /*#__PURE__*/React.createElement("code", {
    style: {
      fontFamily: MONO
    }
  }, "device[1023]")));
  return /*#__PURE__*/React.createElement(Figure, {
    title: "vector.cu step by step: inhost in host memory, the array device in GPU global memory, the kernel launch and the cudaMemcpy back, for the file as written and three changed launches or copies.",
    caption: "Each grid is 100 ints in row order, `inhost` in host memory and `device` in the GPU's global memory; `?` is memory nobody has written. The label beside a row of `device` is the block whose threads wrote it."
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "vector.cu, host and device memory"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "run"), VARIANTS.map(x => /*#__PURE__*/React.createElement("button", _extends({
    key: x.key,
    type: "button"
  }, btn(v === x.key), {
    onClick: () => choose(x.key)
  }), x.key === "asis" || x.key === "bytes40" ? x.label : /*#__PURE__*/React.createElement("code", {
    style: {
      fontFamily: MONO
    }
  }, x.label)))), /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      display: "grid",
      gridTemplateColumns: narrow ? "1fr" : "auto auto",
      justifyContent: "start",
      gap: narrow ? 8 : 16,
      alignItems: "start",
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement(Grid, {
    C: C,
    label: "`inhost[100]`, host memory",
    values: snap.host,
    changed: hostChanged,
    state: "live",
    narrow: narrow
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 4,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement(Grid, {
    C: C,
    label: "`device`, GPU global memory",
    values: snap.device || [],
    changed: devChanged,
    writer: snap.writer,
    state: devState,
    narrow: narrow,
    side: true
  }), /*#__PURE__*/React.createElement(Reserve, {
    at: oobLine ? "o" : "n",
    items: [{
      key: "o",
      node: /*#__PURE__*/React.createElement("div", {
        style: {
          display: "flex",
          gap: 6,
          alignItems: "flex-start",
          fontSize: FS.small,
          lineHeight: 1.45
        }
      }, /*#__PURE__*/React.createElement("span", {
        "aria-hidden": "true",
        style: {
          width: 9,
          height: 9,
          borderRadius: 5,
          marginTop: 4,
          flex: "0 0 auto",
          background: C.neg
        }
      }), oobText)
    }, {
      key: "n",
      node: /*#__PURE__*/React.createElement("div", {
        style: {
          fontSize: FS.small
        }
      }, "\xA0")
    }]
  }))), /*#__PURE__*/React.createElement(SharedListing, {
    C: C,
    lines: listing(v),
    lang: "cpp",
    marks: [{
      at: snap.key,
      hue: C.acc,
      active: true
    }]
  }), /*#__PURE__*/React.createElement(StepCaption, {
    C: C,
    lines: [[null, N[s.i]]],
    note: v === "macros" && s.i === 3 ? {
      tone: "neg",
      text: ""
    } : null,
    reserve: VARIANTS.flatMap(x => notes(x.key, vectorCuRun(x.key)).map((t, k) => ({
      lines: [[null, t]],
      note: x.key === "macros" && k === 3 ? {
        tone: "neg",
        text: ""
      } : null
    })))
  }), /*#__PURE__*/React.createElement(StepNav, {
    s: s,
    labels: STEP_LABELS.map((l, k) => narrow ? `${k + 1} of ${STEP_LABELS.length}` : `${k + 1} of ${STEP_LABELS.length}: ${l}`)
  }));
}