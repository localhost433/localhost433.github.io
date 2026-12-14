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
const fmt = (v) => v.toLocaleString("en-US");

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
  const bad = (what) => chk.broken.some((b) => b.what.startsWith(what));
  const mono = { fontFamily: MONO };

  const code = ver === "one"
    ? [`dim3 dimGrid(1, 1);`, `dim3 dimBlock(Width, Width);          // (${W}, ${W})`]
    : [`dim3 dimGrid(Width/TILE_WIDTH, Width/TILE_WIDTH);   // (${cfg.grid[0]}, ${cfg.grid[1]})`, `dim3 dimBlock(TILE_WIDTH, TILE_WIDTH);   // (16, 16)`];
  code.push("MatrixMulKernel<<<dimGrid, dimBlock>>>(Md, Nd, Pd, Width);");

  const rows = [
    { name: "threads per block", got: fmt(chk.threads), limit: `max threads per block: ${lim.maxThreadsPerBlock}`, bad: bad("maxThreadsPerBlock") },
    { name: "dimBlock", got: `(${cfg.block.join(", ")})`, limit: `max thread dim x:${lim.maxThreadsDim[0]} y:${lim.maxThreadsDim[1]} z:${lim.maxThreadsDim[2]}`, bad: bad("maxThreadsDim") },
    { name: "dimGrid", got: `(${cfg.grid.join(", ")})`, limit: `max grid size x:${lim.maxGridSize[0]} y:${lim.maxGridSize[1]} z:${lim.maxGridSize[2]}`, bad: bad("maxGridSize") },
  ];
  const verdict = chk.ok
    ? `Launches: ${fmt(chk.blocks)} block${chk.blocks > 1 ? "s" : ""} of ${fmt(chk.threads)} threads, one thread for each of the ${fmt(W * W)} elements of \`Pd\`.`
    : `Does not launch: ${chk.broken.map((b) => `${fmt(b.got)} is over \`${b.what}\` = ${fmt(b.max)}`).join("; ")}. No thread runs, \`Pd\` is never written, and \`cudaGetLastError()\` would return "invalid configuration argument".`;

  const group = (label, items, cur, set, codeLabel) => (
    <span style={{ display: "inline-flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
      <span style={labelStyle(C)}>{codeLabel ? <code style={mono}>{label}</code> : label}</span>
      {items.map(([k, t, isCode]) => (
        <button key={k} type="button" aria-label={`${label} ${t}`} {...btn(cur === k)} onClick={() => set(k)}>
          {isCode ? <code style={mono}>{t}</code> : t}
        </button>
      ))}
    </span>
  );

  return (
    <Figure
      title="Whether the one-block and the tiled matrix multiplication launches fit the limits settings.cu reports, for a compute capability 1.3 device and for compute capability 3.0 and later, at several matrix widths."
      caption="For each limit, the value the launch asks for and the line `settings.cu` prints for the device. A launch over any one limit does not run at all."
    >
      <span data-artifact-title hidden>Launch limits for matrix multiplication</span>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {group("device", [["cc13", "compute capability 1.3"], ["cc30", "3.0 and later"]], dev, setDev)}
        {group("kernel", [["one", "one block"], ["tiled", "16 × 16 tiles"]], ver, setVer)}
        {group("Width", WIDTHS.map((w) => [w, String(w)]), W, setW, true)}
      </div>
      <pre className="mm-code" style={{ margin: 0, padding: "6px 10px", fontFamily: MONO, fontSize: FS.code, overflowX: "auto", whiteSpace: "pre" }}>{code.join("\n")}</pre>
      <div ref={box} style={{ minWidth: 0 }}>
        {narrow ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span style={{ fontSize: FS.small, color: C.muted }}>the launch, then what <code style={mono}>settings.cu</code> prints</span>
            {rows.map((r) => (
              <div key={r.name} style={{ display: "flex", flexDirection: "column", gap: 1, borderTop: `1px solid ${C.border}`, paddingTop: 4 }}>
                <span style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span style={{ fontSize: FS.small, color: C.muted, ...(r.name === "threads per block" ? {} : mono) }}>{r.name}</span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6, ...mono, fontSize: FS.code }}>
                    {r.bad ? <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 5, background: C.neg }} /> : null}
                    {r.got}{r.bad ? <span className="sr-only"> (over the limit)</span> : null}
                  </span>
                </span>
                <span style={{ ...mono, fontSize: FS.small, color: r.bad ? C.fg : C.muted, overflowWrap: "anywhere" }}>{r.limit}</span>
              </div>
            ))}
          </div>
        ) : (
      <div style={{ overflowX: "auto" }}>
          <table style={{ borderCollapse: "collapse", fontSize: FS.code }}>
            <thead>
              <tr style={{ color: C.muted, textAlign: "left" }}>
                <th style={{ padding: "2px 12px 4px 0", fontWeight: 500, fontSize: FS.small }} />
                <th style={{ padding: "2px 12px 4px 0", fontWeight: 500, fontSize: FS.small }}>the launch</th>
                <th style={{ padding: "2px 0 4px 0", fontWeight: 500, fontSize: FS.small }}><code style={mono}>settings.cu</code> prints</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} style={{ borderTop: `1px solid ${C.border}` }}>
                  <td style={{ padding: "4px 12px 4px 0", whiteSpace: "nowrap", color: C.muted, fontSize: FS.small }}>{r.name === "threads per block" ? r.name : <code style={mono}>{r.name}</code>}</td>
                  <td style={{ padding: "4px 12px 4px 0", whiteSpace: "nowrap", ...mono }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 5, background: r.bad ? C.neg : "transparent" }} />
                      {r.got}{r.bad ? <span className="sr-only"> (over the limit)</span> : null}
                    </span>
                  </td>
                  <td style={{ padding: "4px 0", ...mono, color: r.bad ? C.fg : C.muted, fontSize: FS.small }}>{r.limit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
      </div>
      <div style={{ borderLeft: `3px solid ${chk.ok ? C.border : C.neg}`, padding: "2px 0 2px 12px", fontSize: FS.text, lineHeight: 1.5, minHeight: 66 }}>
        {renderCaption(verdict)}
      </div>
    </Figure>
  );
}
