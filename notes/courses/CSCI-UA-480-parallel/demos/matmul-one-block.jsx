import React from "react";
import { useColors, Figure, useWidth, useSteps, StepNav, SharedListing, StepCaption, MONO, FS } from "@course";
import { matmulThreadRun, matmulProduct, MATMUL_M, MATMUL_N, MATMUL_W } from "@course/logic";

/* The one-block MatrixMulKernel of note 17 with Width = 4: sixteen threads in one 4 x 4
   block, thread (tx, ty) computing Pd[ty * Width + tx]. The figure follows one thread
   (pick it by clicking a cell of Pd) through Pvalue = 0, the four trips of the k loop and
   the store; matmulThreadRun in _logic.mjs gives the indices and values, and the
   matrices are small integers so the sums can be checked by eye. The matrices are drawn
   as in the note, Nd above Pd and Md to the left of Pd, so a row of Md and a column of Nd
   meet at the element they produce; under them, Md and Nd as the row-major arrays the
   kernel indexes. At the store every thread writes its own element, so all of Pd fills. */

const W = MATMUL_W;
const LISTING = [
  { t: "__global__ void MatrixMulKernel(float* Md, float* Nd, float* Pd, int Width)" },
  { t: "{" },
  { t: "   int tx = threadIdx.x;", keys: ["init"] },
  { t: "   int ty = threadIdx.y;", keys: ["init"] },
  { t: "   float Pvalue = 0;", key: "init" },
  { t: "   for (int k = 0; k < Width; ++k) {" },
  { t: "      float Mdelement = Md[ty * Width + k];", key: "k" },
  { t: "      float Ndelement = Nd[k * Width + tx];", keys: ["k"] },
  { t: "      Pvalue += Mdelement * Ndelement;", keys: ["k"] },
  { t: "   }" },
  { t: "   Pd[ty * Width + tx] = Pvalue;", key: "store" },
  { t: "}" },
];

export default function MatmulOneBlock() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [th, setTh] = React.useState({ tx: 2, ty: 1 });
  const steps = React.useMemo(() => matmulThreadRun(th), [th]);
  const P = React.useMemo(() => matmulProduct(), []);
  const s = useSteps(steps.length);
  const st = steps[s.i];
  const pickThread = (tx, ty) => { setTh({ tx, ty }); s.set(0); };

  // k values already used, for the faint trail along the row and column
  const done = steps.slice(1, s.i + 1).filter((x) => x.key === "k").map((x) => x.k);
  const cur = st.key === "k" ? st.k : null;

  const cell = narrow ? 28 : 38, g = 2, M4 = W * (cell + g);
  const lab = 22;
  const mdX = lab, ndX = lab + M4 + (narrow ? 14 : 22), topY = 18, pY = topY + M4 + 18;
  const stripCell = narrow ? 17 : 26;
  const stripY = pY + M4 + 30;
  const VW = Math.max(ndX + M4 + 26, lab + 16 * stripCell + 4);
  const VH = stripY + 58 + 46;
  const mono = { fontFamily: MONO };

  const mat = (name, x0, y0, vals, mark, side) => (
    <g>
      {side ? <text x={x0 + M4 + 4} y={y0 + 14} fontSize={FS.small} fill={C.muted} style={mono}>{name}</text>
        : <text x={x0 + M4 - g} y={y0 - 6} textAnchor="end" fontSize={FS.small} fill={C.muted} style={mono}>{name}</text>}
      {Array.from({ length: W * W }, (_, idx) => {
        const r = Math.floor(idx / W), c = idx % W;
        const m = mark(r, c);
        const v = vals ? vals[idx] : null;
        return (
          <g key={idx}>
            <rect x={x0 + c * (cell + g)} y={y0 + r * (cell + g)} width={cell} height={cell} rx={3}
              fill={m === "cur" || m === "trail" ? C.acc : C.fg} fillOpacity={m === "cur" ? 0.22 : m === "trail" ? 0.1 : 0.05}
              stroke={m === "cur" ? C.acc : "none"} strokeWidth={1.6} />
            <text x={x0 + c * (cell + g) + cell / 2} y={y0 + r * (cell + g) + cell / 2 + 4.5} textAnchor="middle"
              fontSize={FS.code} fill={v == null ? C.muted : C.fg} style={mono}>{v == null ? "–" : v}</text>
          </g>
        );
      })}
    </g>
  );

  const mdMark = (r, c) => (r !== th.ty ? null : c === cur ? "cur" : done.includes(c) ? "trail" : null);
  const ndMark = (r, c) => (c !== th.tx ? null : r === cur ? "cur" : done.includes(r) ? "trail" : null);
  const stored = st.key === "store";
  const pVals = P.map((v, idx) => (stored ? v : null));

  const strip = (name, y, vals, curIdx, trail) => (
    <g>
      <text x={lab} y={y - 6} fontSize={FS.small} fill={C.muted} style={mono}>{name}</text>
      {vals.map((v, i) => {
        const on = i === curIdx, tr = trail.includes(i);
        return (
          <g key={i}>
            <rect x={lab + i * stripCell + 1} y={y} width={stripCell - 2} height={22} rx={2}
              fill={on || tr ? C.acc : C.fg} fillOpacity={on ? 0.22 : tr ? 0.1 : 0.05} stroke={on ? C.acc : "none"} strokeWidth={1.4} />
            <text x={lab + i * stripCell + stripCell / 2} y={y + 15} textAnchor="middle" fontSize={FS.small} fill={C.fg} style={mono}>{v}</text>
            {on ? <text x={lab + i * stripCell + stripCell / 2} y={y + 36} textAnchor="middle" fontSize={FS.small} fill={C.fg} style={mono}>{i}</text> : null}
          </g>
        );
      })}
    </g>
  );
  const mTrail = done.map((k) => th.ty * W + k), nTrail = done.map((k) => k * W + th.tx);

  const lines = (x) => {
    if (x.key === "init") return [`thread (tx, ty) = (${th.tx}, ${th.ty}) of the one block; Pvalue = 0`];
    if (x.key === "store") return [`Pd[ty * Width + tx] = Pd[${th.ty} * 4 + ${th.tx}] = Pd[${th.ty * W + th.tx}] = ${x.Pvalue}`,
      "Every thread stores its own element at this point, so all of Pd is written."];
    const before = x.Pvalue - x.a * x.b;
    return [`Md[ty * Width + k] = Md[${th.ty} * 4 + ${x.k}] = Md[${x.mi}] = ${x.a}`,
      `Nd[k * Width + tx] = Nd[${x.k} * 4 + ${th.tx}] = Nd[${x.ni}] = ${x.b}`,
      `Pvalue = ${before} + ${x.a} * ${x.b} = ${x.Pvalue}`];
  };
  const asCaption = (x) => lines(x).map((t, i) => [null, i === 1 && x.key === "store" ? t : "`" + t + "`"]);
  // reserve: the longest caption any thread can produce
  const reserve = [{ lines: asCaption({ key: "k", k: 3, mi: 15, ni: 15, a: 22, b: 22, Pvalue: 222 }) },
    { lines: asCaption({ key: "store", Pvalue: 222 }) }];

  return (
    <Figure
      title="The one-block matrix multiplication kernel with Width 4: one thread's dot product of a row of Md and a column of Nd, step by step, with Md and Nd also drawn as the row-major arrays the kernel indexes."
      caption="Click a cell of `Pd` to follow the thread that computes it. The row of `Md` and the column of `Nd` it reads are tinted, darker for the current `k`; the strips below are the same matrices as stored, row after row."
    >
      <span data-artifact-title hidden>One thread of the matrix multiplication kernel</span>
      <div ref={box} style={{ minWidth: 0 }}>
        <svg viewBox={`0 0 ${VW} ${VH}`} role="img" style={{ width: VW, maxWidth: "100%", height: "auto", display: "block", fontFamily: "var(--font-prose)" }}
          aria-label={`Thread tx ${th.tx}, ty ${th.ty}: ${lines(st).join("; ")}`}>
          {mat("Nd", ndX, topY, MATMUL_N, ndMark, true)}
          {mat("Md", mdX, pY, MATMUL_M, mdMark)}
          {mat("Pd", ndX, pY, pVals, (r, c) => (r === th.ty && c === th.tx ? (stored ? "cur" : "trail") : null))}
          {/* tx along the top of Nd, ty down the left of Md */}
          {Array.from({ length: W }, (_, c) => (
            <text key={"tx" + c} x={ndX + c * (cell + g) + cell / 2} y={topY - 6} textAnchor="middle" fontSize={FS.small}
              fill={c === th.tx ? C.fg : C.muted} fontWeight={c === th.tx ? 700 : 400} style={mono}>{c}</text>
          ))}
          <text x={ndX - 8} y={topY - 6} fontSize={FS.small} fill={C.muted} style={mono} textAnchor="end">tx</text>
          <text x={mdX - 8} y={pY - 6} fontSize={FS.small} fill={C.muted} style={mono} textAnchor="end">ty</text>
          {Array.from({ length: W }, (_, r) => (
            <text key={"ty" + r} x={mdX - 8} y={pY + r * (cell + g) + cell / 2 + 4} textAnchor="end" fontSize={FS.small}
              fill={r === th.ty ? C.fg : C.muted} fontWeight={r === th.ty ? 700 : 400} style={mono}>{r}</text>
          ))}
          {/* Pd cells are the thread picker */}
          {Array.from({ length: W * W }, (_, idx) => {
            const r = Math.floor(idx / W), c = idx % W;
            return (
              <rect key={"pick" + idx} x={ndX + c * (cell + g)} y={pY + r * (cell + g)} width={cell} height={cell} fill="transparent"
                role="button" tabIndex={0} aria-label={`thread tx ${c}, ty ${r}`} style={{ cursor: "pointer" }}
                onClick={() => pickThread(c, r)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pickThread(c, r); } }} />
            );
          })}
          {strip("Md, row-major", stripY, MATMUL_M, cur != null ? th.ty * W + cur : null, mTrail)}
          {strip("Nd, row-major", stripY + 58, MATMUL_N, cur != null ? cur * W + th.tx : null, nTrail)}
        </svg>
      </div>
      <SharedListing C={C} lines={LISTING} lang="cpp" marks={[{ at: st.key, hue: C.acc, active: true }]} />
      <StepCaption C={C} lines={asCaption(st)} reserve={reserve} />
      <StepNav s={s} labels={steps.map((x, k) => (x.key === "init" ? "Pvalue = 0" : x.key === "store" ? "store" : `k = ${x.k}`))} />
    </Figure>
  );
}
