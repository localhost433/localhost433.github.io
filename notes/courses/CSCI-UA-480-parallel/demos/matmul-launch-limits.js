/* AUTO-GENERATED from matmul-launch-limits.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, btn, labelStyle, useWidth, MONO, FS, renderCaption } from "@course";
import { LAUNCH_LIMITS, matmulLaunch, launchCheck } from "@course/logic";

/* Note 18: the two matrix-multiplication launches against the three limits settings.cu
   prints (maxThreadsPerBlock, maxThreadsDim, maxGridSize), for a compute capability 1.3
   device and for compute capability 3.0 and later. matmulLaunch and launchCheck in
   _logic.mjs build the configuration and compare it field by field. The limit column is
   written the way settings.cu's printf lines print it. A launch over a limit does not
   run; the error ("invalid configuration argument") is only seen if the program asks,
   for example with cudaGetLastError, which the course files do not call. */

const WIDTHS = [16, 32, 64, 1024];
const fmt = v => v.toLocaleString("en-US");
export default function MatmulLaunchLimits() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [dev, setDev] = React.useState("cc13");
  const [ver, setVer] = React.useState("one");
  const [W, setW] = React.useState(32);
  const lim = LAUNCH_LIMITS[dev];
  const cfg = matmulLaunch(ver, W);
  const chk = launchCheck(lim, cfg);
  const bad = what => chk.broken.some(b => b.what.startsWith(what));
  const mono = {
    fontFamily: MONO
  };
  const code = ver === "one" ? [`dim3 dimGrid(1, 1);`, `dim3 dimBlock(Width, Width);          // (${W}, ${W})`] : [`dim3 dimGrid(Width/TILE_WIDTH, Width/TILE_WIDTH);   // (${cfg.grid[0]}, ${cfg.grid[1]})`, `dim3 dimBlock(TILE_WIDTH, TILE_WIDTH);   // (16, 16)`];
  code.push("MatrixMulKernel<<<dimGrid, dimBlock>>>(Md, Nd, Pd, Width);");
  const rows = [{
    name: "threads per block",
    got: fmt(chk.threads),
    limit: `max threads per block: ${lim.maxThreadsPerBlock}`,
    bad: bad("maxThreadsPerBlock")
  }, {
    name: "dimBlock",
    got: `(${cfg.block.join(", ")})`,
    limit: `max thread dim x:${lim.maxThreadsDim[0]} y:${lim.maxThreadsDim[1]} z:${lim.maxThreadsDim[2]}`,
    bad: bad("maxThreadsDim")
  }, {
    name: "dimGrid",
    got: `(${cfg.grid.join(", ")})`,
    limit: `max grid size x:${lim.maxGridSize[0]} y:${lim.maxGridSize[1]} z:${lim.maxGridSize[2]}`,
    bad: bad("maxGridSize")
  }];
  const verdict = chk.ok ? `Launches: ${fmt(chk.blocks)} block${chk.blocks > 1 ? "s" : ""} of ${fmt(chk.threads)} threads, one thread for each of the ${fmt(W * W)} elements of \`Pd\`.` : `Does not launch: ${chk.broken.map(b => `${fmt(b.got)} is over \`${b.what}\` = ${fmt(b.max)}`).join("; ")}. No thread runs, \`Pd\` is never written, and \`cudaGetLastError()\` would return "invalid configuration argument".`;
  const group = (label, items, cur, set, codeLabel) => /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 6,
      alignItems: "center",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, codeLabel ? /*#__PURE__*/React.createElement("code", {
    style: mono
  }, label) : label), items.map(([k, t, isCode]) => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button",
    "aria-label": `${label} ${t}`
  }, btn(cur === k), {
    onClick: () => set(k)
  }), isCode ? /*#__PURE__*/React.createElement("code", {
    style: mono
  }, t) : t)));
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Whether the one-block and the tiled matrix multiplication launches fit the limits settings.cu reports, for a compute capability 1.3 device and for compute capability 3.0 and later, at several matrix widths.",
    caption: "For each limit, the value the launch asks for and the line `settings.cu` prints for the device. A launch over any one limit does not run at all."
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "Launch limits for matrix multiplication"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 6
    }
  }, group("device", [["cc13", "compute capability 1.3"], ["cc30", "3.0 and later"]], dev, setDev), group("kernel", [["one", "one block"], ["tiled", "16 × 16 tiles"]], ver, setVer), group("Width", WIDTHS.map(w => [w, String(w)]), W, setW, true)), /*#__PURE__*/React.createElement("pre", {
    className: "mm-code",
    style: {
      margin: 0,
      padding: "6px 10px",
      fontFamily: MONO,
      fontSize: FS.code,
      overflowX: "auto",
      whiteSpace: "pre"
    }
  }, code.join("\n")), /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      minWidth: 0
    }
  }, narrow ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: FS.small,
      color: C.muted
    }
  }, "the launch, then what ", /*#__PURE__*/React.createElement("code", {
    style: mono
  }, "settings.cu"), " prints"), rows.map(r => /*#__PURE__*/React.createElement("div", {
    key: r.name,
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 1,
      borderTop: `1px solid ${C.border}`,
      paddingTop: 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: FS.small,
      color: C.muted,
      ...(r.name === "threads per block" ? {} : mono)
    }
  }, r.name), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 6,
      ...mono,
      fontSize: FS.code
    }
  }, r.bad ? /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      width: 9,
      height: 9,
      borderRadius: 5,
      background: C.neg
    }
  }) : null, r.got, r.bad ? /*#__PURE__*/React.createElement("span", {
    className: "sr-only"
  }, " (over the limit)") : null)), /*#__PURE__*/React.createElement("span", {
    style: {
      ...mono,
      fontSize: FS.small,
      color: r.bad ? C.fg : C.muted,
      overflowWrap: "anywhere"
    }
  }, r.limit)))) : /*#__PURE__*/React.createElement("div", {
    style: {
      overflowX: "auto"
    }
  }, /*#__PURE__*/React.createElement("table", {
    style: {
      borderCollapse: "collapse",
      fontSize: FS.code
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", {
    style: {
      color: C.muted,
      textAlign: "left"
    }
  }, /*#__PURE__*/React.createElement("th", {
    style: {
      padding: "2px 12px 4px 0",
      fontWeight: 500,
      fontSize: FS.small
    }
  }), /*#__PURE__*/React.createElement("th", {
    style: {
      padding: "2px 12px 4px 0",
      fontWeight: 500,
      fontSize: FS.small
    }
  }, "the launch"), /*#__PURE__*/React.createElement("th", {
    style: {
      padding: "2px 0 4px 0",
      fontWeight: 500,
      fontSize: FS.small
    }
  }, /*#__PURE__*/React.createElement("code", {
    style: mono
  }, "settings.cu"), " prints"))), /*#__PURE__*/React.createElement("tbody", null, rows.map(r => /*#__PURE__*/React.createElement("tr", {
    key: r.name,
    style: {
      borderTop: `1px solid ${C.border}`
    }
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      padding: "4px 12px 4px 0",
      whiteSpace: "nowrap",
      color: C.muted,
      fontSize: FS.small
    }
  }, r.name === "threads per block" ? r.name : /*#__PURE__*/React.createElement("code", {
    style: mono
  }, r.name)), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: "4px 12px 4px 0",
      whiteSpace: "nowrap",
      ...mono
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 6
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      width: 9,
      height: 9,
      borderRadius: 5,
      background: r.bad ? C.neg : "transparent"
    }
  }), r.got, r.bad ? /*#__PURE__*/React.createElement("span", {
    className: "sr-only"
  }, " (over the limit)") : null)), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: "4px 0",
      ...mono,
      color: r.bad ? C.fg : C.muted,
      fontSize: FS.small
    }
  }, r.limit))))))), /*#__PURE__*/React.createElement("div", {
    style: {
      borderLeft: `3px solid ${chk.ok ? C.border : C.neg}`,
      padding: "2px 0 2px 12px",
      fontSize: FS.text,
      lineHeight: 1.5,
      minHeight: 66
    }
  }, renderCaption(verdict)));
}