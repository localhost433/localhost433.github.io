import React from "react";
import { useColors, Figure, FigureSvg, Sym, btn, labelStyle, readoutStyle, useWidth, MONO } from "@course";
import { falseSharingRun } from "@course/logic";

/* False sharing (note 03; book §2.3.5, L5 slide 29). Two 8-byte variables, x written
   only by core 0 and y written only by core 1, placed anywhere in the first 256
   bytes. The strip shows which cache line each lands in for the chosen block size;
   below it, eight alternating writes and what each costs. The rules are
   falseSharingRun in _logic.mjs; cache size and associativity do not appear because
   they do not change which line an address belongs to. */

const BYTES = 256, CELL = 8, N = BYTES / CELL;
const LEFT = 14, TOP = 30, H = 34;
const BLOCKS = [16, 32, 64, 128];
const PRESETS = {
  book: { label: "Book: y[3] and y[4]", x: 24, y: 32, block: 64 },
  apart: { label: "64 bytes apart", x: 24, y: 88, block: 64 },
};
const n = (k, one, many = one + "s") => `${k} ${k === 1 ? one : many}`;
const KIND = { hit: "hit", cold: "cold miss", coherence: "coherence miss" };

export default function FalseSharing() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const W = narrow ? 10 : 17;
  const [ax, setAx] = React.useState(24);
  const [ay, setAy] = React.useState(32);
  const [block, setBlock] = React.useState(64);
  const r = falseSharingRun({ addrX: ax, addrY: ay, block, writes: 8 });
  const nLines = BYTES / block;
  const xAt = (addr) => LEFT + (addr / CELL) * W;
  const preset = Object.keys(PRESETS).find((k) => PRESETS[k].x === ax && PRESETS[k].y === ay && PRESETS[k].block === block);
  const slider = (label, value, set, other, color) => (
    <label style={{ ...labelStyle(C), display: "flex", alignItems: "center", gap: 8, flex: "1 1 240px" }}>
      <span style={{ width: 10, height: 10, borderRadius: 5, background: color, flex: "0 0 auto" }} aria-hidden="true" />
      <span style={{ fontFamily: MONO, minWidth: 92 }}>{label} at {value}</span>
      <input type="range" min={0} max={BYTES - CELL} step={CELL} value={value} style={{ flex: 1, minWidth: 0 }}
        aria-label={`address of ${label}`}
        onChange={(e) => { const v = +e.target.value; if (v !== other) set(v); }} />
    </label>
  );

  return (
    <Figure
      title="Two variables written by two different cores, placed at chosen addresses; the figure shows which cache line each falls in and what eight alternating writes cost."
      caption="Each small cell is 8 bytes (one long or double); the shaded bands are cache lines. A line holds block-size bytes, and address a is in line floor(a / block size), so whether x and y share a line depends only on their addresses and the block size, not on the cache's total size or associativity. In the same line, every write takes the line away from the other core and invalidates its copy, although neither core ever reads the other's variable. A cold miss is the first touch of a line; a coherence miss fetches a line the other core took away. The results are still correct; only the time goes."
    >
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
        <span style={labelStyle(C)}>block size</span>
        {BLOCKS.map((b) => (
          <button key={b} type="button" {...btn(block === b)} aria-pressed={block === b} onClick={() => setBlock(b)}>{b} bytes</button>
        ))}
        <span style={{ width: 6 }} />
        {Object.entries(PRESETS).map(([k, p]) => (
          <button key={k} type="button" {...btn(preset === k)} aria-pressed={preset === k}
            onClick={() => { setAx(p.x); setAy(p.y); setBlock(p.block); }}>{p.label}</button>
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 18px" }}>
        {slider("x", ax, setAx, ay, C.T[0])}
        {slider("y", ay, setAy, ax, C.T[1])}
      </div>

      <div ref={box}>
      <FigureSvg viewBox={`0 0 ${LEFT * 2 + N * W} ${TOP + H + 40}`} maxWidth={600} align="left"
        ariaLabel={`x at byte ${ax} is in line ${r.lines[0]}, y at byte ${ay} is in line ${r.lines[1]}, with ${block}-byte lines: ${r.sameLine ? "the same line" : "different lines"}.`}>
        {Array.from({ length: nLines }, (_, L) => (
          <g key={L}>
            <rect x={xAt(L * block)} y={TOP - 6} width={(block / CELL) * W} height={H + 12}
              fill={C.fg} opacity={L % 2 ? 0.04 : 0.11} />
            {(block / CELL) * W >= 30 || L % 2 === 0
              ? <Sym x={xAt(L * block) + 3} y={TOP + H + 22} text={(block / CELL) * W >= 60 ? `line ${L}` : String(L)} size={10.5} fill={C.muted} />
              : null}
          </g>
        ))}
        {Array.from({ length: N }, (_, i) => (
          <rect key={i} x={xAt(i * CELL) + 1} y={TOP} width={W - 2} height={H} rx={2}
            fill={i * CELL === ax ? C.T[0] : i * CELL === ay ? C.T[1] : "none"}
            stroke={C.border} strokeWidth="1" />
        ))}
        <Sym x={xAt(ax) + W / 2} y={TOP + H / 2 + 5} text="x" size={narrow ? 9 : 13} fill={C.ink} anchor="middle" weight={700} mono />
        <Sym x={xAt(ay) + W / 2} y={TOP + H / 2 + 5} text="y" size={narrow ? 9 : 13} fill={C.ink} anchor="middle" weight={700} mono />
        {[0, 64, 128, 192].map((a) => (
          <Sym key={a} x={xAt(a)} y={TOP - 12} text={String(a)} size={10.5} fill={C.muted} anchor={a ? "middle" : "start"} />
        ))}
        <Sym x={xAt(BYTES)} y={TOP - 12} text="256" size={10.5} fill={C.muted} anchor="end" />
      </FigureSvg>
      </div>

      <p style={{ margin: 0, fontSize: 14 }}>
        {`x is in line ${r.lines[0]} (${ax} / ${block}), y in line ${r.lines[1]} (${ay} / ${block}): `}
        <strong>{r.sameLine ? "the same line, so the two cores fight over it" : "different lines, so the cores never interfere"}</strong>.
      </p>

      <div style={{ overflowX: "auto" }}>
        <table style={{ borderCollapse: "collapse", fontSize: 13, width: narrow ? "100%" : "auto" }}>
          <thead>
            <tr style={{ color: C.muted, textAlign: "left" }}>
              <th style={{ padding: "2px 10px 2px 0", fontWeight: 500 }}>write</th>
              <th style={{ padding: "2px 10px", fontWeight: 500 }}>core</th>
              <th style={{ padding: "2px 10px", fontWeight: 500 }}>line</th>
              <th style={{ padding: "2px 10px", fontWeight: 500 }}>result</th>
            </tr>
          </thead>
          <tbody>
            {r.steps.map((s, k) => (
              <tr key={k} style={{ borderTop: `1px solid ${C.border}` }}>
                <td style={{ padding: "2px 10px 2px 0", fontFamily: MONO }}>{s.variable}++</td>
                <td style={{ padding: "2px 10px" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 5, background: C.T[s.core] }} />{s.core}
                  </span>
                </td>
                <td style={{ padding: "2px 10px", fontFamily: MONO }}>{s.line}</td>
                <td style={{ padding: "2px 10px" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 2, flex: "0 0 auto",
                      background: s.kind === "hit" ? C.pos : s.kind === "cold" ? C.mid : C.neg }} />
                    {KIND[s.kind]}{s.invalidated !== null ? `, invalidates core ${s.invalidated}` : ""}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ ...readoutStyle(C), margin: 0 }}>
        {`8 writes: ${n(r.hits, "hit")}, ${n(r.cold, "cold miss", "cold misses")}, ${n(r.coherence, "coherence miss", "coherence misses")}`}
      </p>
    </Figure>
  );
}
