import React from "react";
import { useClassColors, useWidth, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { rng, gradBoost1d, regTreePredict, boostPredict1d } from "@course/logic";

/* Gradient boosting with regression trees on one feature (note 18).

   Forty noisy points around y = sin(2 pi x) + 0.6 x, noise standard deviation 0.35. The model
   starts at the mean of the targets; every round fits a small regression tree to the residuals
   y - F_t(x) and adds eta times it. Left: the data, the true curve (dashed) and F_t. Middle: the
   residuals of F_t with the tree that the next round fits to them. Below: training and test mean
   squared error against the number of trees, with the noise variance as the floor. The test curve
   stays hidden until the reader guesses its shape. */

const NTR = 40, NTE = 1500, SD = 0.35, T = 80, WMAX = 700;
const truth = (x) => Math.sin(2 * Math.PI * x) + 0.6 * x;
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const GRID = Array.from({ length: 401 }, (_, i) => i / 400);

function sample(n, r) {
  const xs = [], ys = [];
  for (let i = 0; i < n; i++) { const x = r(); xs.push(x); ys.push(truth(x) + SD * gauss(r)); }
  return { xs, ys };
}

function FitPanel({ C, width, height, data, model, t }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const p = new Plot(cv, { width, height, pad: 30, padTop: 10, padRight: 10, xDomain: [0, 1], yDomain: [-2.2, 2.6], colors: C });
    cv.style.height = `${height}px`;
    p.grid({ yTicks: 4, edges: false }).axes({ atY: 0 });
    p.curve(truth, { color: C.muted, width: 1.5, dash: [5, 4] });
    p.polyline(GRID.map((x) => [x, boostPredict1d(model, t, x)]), { color: C.acc, width: 2.25 });
    for (let i = 0; i < NTR; i++) p.dot(data.xs[i], data.ys[i], { color: C.fg, r: 2.6, halo: true });
    for (const v of [-2, 0, 2]) p.label(String(v), p.left - 4, p.y(v) + 4, { align: "right", size: 10 });
    p.label("x", p.right - 4, p.y(0) + 14, { align: "right", size: 11 });
  });
  return <canvas ref={ref} style={{ display: "block", width: `${width}px`, maxWidth: "100%" }}
    aria-label={`Training data, the true curve, and the boosted model after ${t} trees`} />;
}

function ResidPanel({ C, width, height, data, model, t }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const p = new Plot(cv, { width, height, pad: 30, padTop: 10, padRight: 10, xDomain: [0, 1], yDomain: [-1.6, 1.6], colors: C });
    cv.style.height = `${height}px`;
    p.grid({ yTicks: 4, edges: false }).axes({ atY: 0 });
    const res = data.xs.map((x, i) => data.ys[i] - boostPredict1d(model, t, x));
    for (let i = 0; i < NTR; i++) p.dot(data.xs[i], Math.max(-1.6, Math.min(1.6, res[i])), { color: C.fg, r: 2.6 });
    if (t < T) p.polyline(GRID.map((x) => [x, regTreePredict(model.trees[t], x)]), { color: C.neg, width: 2.25 });
    for (const v of [-1, 0, 1]) p.label(String(v), p.left - 4, p.y(v) + 4, { align: "right", size: 10 });
  });
  return <canvas ref={ref} style={{ display: "block", width: `${width}px`, maxWidth: "100%" }}
    aria-label={`Residuals after ${t} trees and the next tree fitted to them`} />;
}

function ErrPanel({ C, width, curves, t, answered }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const height = 170;
    const p = new Plot(cv, { width, height, pad: 40, padTop: 12, padRight: 12, xDomain: [0, T], yDomain: [0, 0.6], colors: C });
    cv.style.height = `${height}px`;
    p.grid({ yTicks: 3, edges: false }).axes();
    p.polyline([[0, SD * SD], [T, SD * SD]], { color: C.muted, width: 1.25, dash: [5, 4] });
    p.polyline(curves.train.map((v, k) => [k, Math.min(0.6, v)]), { color: C.fg, width: 1.5, dash: [2, 3] });
    if (answered) p.polyline(curves.test.map((v, k) => [k, Math.min(0.6, v)]), { color: C.acc, width: 2 });
    p.vline(t, { color: C.fg, width: 1, dash: [2, 3] });
    if (answered) p.dot(t, Math.min(0.6, curves.test[t]), { color: C.acc, r: 4 });
    for (const v of [0, 0.2, 0.4, 0.6]) p.label(v.toFixed(1), p.left - 4, p.y(v) + 4, { align: "right", size: 10 });
    for (const k of [0, 20, 40, 60, 80]) p.label(String(k), p.x(k), p.bottom + 13, { align: "center", size: 10 });
    p.label("number of trees", (p.left + p.right) / 2, p.bottom + 29, { align: "center", size: 11 });
    if (!answered) p.label("test error appears once you answer above", (p.left + p.right) / 2, p.top + 14, { align: "center", size: 11 });
  });
  return <canvas ref={ref} style={{ display: "block", width: `${width}px`, maxWidth: "100%" }}
    aria-label="Training and test mean squared error against the number of trees" />;
}

export default function GradientBoost() {
  const C = useClassColors();
  const [t, setT] = React.useState(0);
  const [depth, setDepth] = React.useState(2);
  const [eta, setEta] = React.useState(1);
  const [seed, setSeed] = React.useState(1);
  const [answered, setAnswered] = React.useState(false);
  const wrap = React.useRef(null);
  const w = useWidth(wrap, WMAX);
  const narrow = w < 560;
  const half = narrow ? Math.min(w, 420) : Math.floor((w - 16) / 2);

  const data = React.useMemo(() => {
    const r = rng(seed * 31 + 7);
    return { train: sample(NTR, r), test: sample(NTE, r) };
  }, [seed]);

  const { model, curves } = React.useMemo(() => {
    const m = gradBoost1d(data.train.xs, data.train.ys, T, { depth, eta });
    const run = ({ xs, ys }) => {
      const F = xs.map(() => m.f0), out = [];
      const mse = () => F.reduce((a, f, i) => a + (ys[i] - f) ** 2, 0) / xs.length;
      out.push(mse());
      for (const h of m.trees) {
        for (let i = 0; i < xs.length; i++) F[i] += eta * regTreePredict(h, xs[i]);
        out.push(mse());
      }
      return out;
    };
    return { model: m, curves: { train: run(data.train), test: run(data.test) } };
  }, [data, depth, eta]);

  const best = curves.test.reduce((b, v, k) => (v < curves.test[b] ? k : b), 0);
  const row = { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" };
  const head = { ...labelStyle(C), textAlign: "center", margin: "0 0 4px" };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px", color: C.fg }}>
      <h2 className="sr-only">Gradient boosting with small regression trees on forty noisy points: the boosted model after each tree, the residuals the next tree is fitted to, and training and test error against the number of trees.</h2>
      <Predict
        stem="Each round adds a depth-2 regression tree fitted to the residuals, with $\eta = 1$. As the rounds go from 1 to 80, what does the error on fresh data do?"
        choices={[
          { text: "It keeps falling toward the noise level" },
          { text: "It falls, then levels off as in bagging" },
          { text: "It falls for a few rounds, then climbs", correct: true },
        ]}
        why={depth === 2 && eta === 1
          ? `It falls, then climbs: from ${curves.test[0].toFixed(3)} to its lowest, ${curves.test[best].toFixed(3)}, after ${best} trees, and back up to ${curves.test[T].toFixed(3)} after 80, while the training error falls to ${curves.train[T].toFixed(3)}. Once the trees have taken the signal, the residuals are mostly noise, and the next trees fit that noise.`
          : "It falls for a few rounds and then climbs: once the trees have taken the signal, the residuals are mostly noise, and the next trees fit that noise."}
        onReveal={() => { setAnswered(true); setT(T); }}
      />
      <div style={row}>
        <span style={{ ...labelStyle(C), minWidth: "3.6em" }}>trees</span>
        <input type="range" min="0" max={T} step="1" value={t} onChange={(e) => setT(+e.target.value)}
          aria-label="Number of trees added" style={{ flex: "1 1 160px", minWidth: "120px", accentColor: C.acc }} />
        <span style={{ ...readoutStyle(C), margin: 0, minWidth: "2em" }}>{t}</span>
        <button type="button" {...btn(undefined, t >= T)} onClick={() => setT((v) => Math.min(T, v + 1))}>add a tree</button>
      </div>
      <div style={row}>
        <span style={{ ...labelStyle(C), minWidth: "3.6em" }}>depth</span>
        {[1, 2, 3].map((d) => <button key={d} type="button" {...btn(depth === d)} onClick={() => setDepth(d)} aria-label={`tree depth ${d}`}>{d}</button>)}
        <span style={{ ...labelStyle(C), marginLeft: "8px" }}>η</span>
        {[1, 0.3].map((e) => <button key={e} type="button" {...btn(eta === e)} onClick={() => setEta(e)} aria-label={`learning rate ${e}`}>{e}</button>)}
        <button type="button" {...btn()} onClick={() => setSeed((v) => v + 1)}>new sample</button>
      </div>
      <div ref={wrap} style={{ width: "100%", maxWidth: WMAX, alignSelf: "center", display: "flex", flexDirection: narrow ? "column" : "row", gap: "16px", alignItems: "center" }}>
        <div>
          <p style={head}>the model F after {t} {t === 1 ? "tree" : "trees"}</p>
          <FitPanel C={C} width={half} height={220} data={data.train} model={model} t={t} />
        </div>
        <div>
          <p style={head}>{t < T ? <>residuals y − F(x), and tree {t + 1} fitted to them</> : <>residuals after all {T} trees</>}</p>
          <ResidPanel C={C} width={half} height={220} data={data.train} model={model} t={t} />
        </div>
      </div>
      <div style={{ ...labelStyle(C), display: "flex", flexWrap: "wrap", gap: "4px 16px", justifyContent: "center" }}>
        <span>● training point</span>
        <span><span style={{ color: C.muted }}>- -</span> true curve</span>
        <span><span style={{ color: C.acc }}>―</span> boosted model F</span>
        <span><span style={{ color: C.neg }}>―</span> next tree</span>
      </div>
      <div style={{ width: "100%", maxWidth: WMAX, alignSelf: "center" }}>
        <ErrPanel C={C} width={Math.min(w, WMAX)} curves={curves} t={t} answered={answered} />
      </div>
      <div style={{ ...labelStyle(C), display: "flex", flexWrap: "wrap", gap: "4px 16px", justifyContent: "center" }}>
        <span><span style={{ color: C.fg }}>···</span> training error</span>
        <span><span style={{ color: C.muted }}>- -</span> noise level, the best possible</span>
        {answered && <span><span style={{ color: C.acc }}>―</span> test error</span>}
      </div>
      <div style={{ ...readoutStyle(C), margin: 0, textAlign: "center" }}>
        after {t} {t === 1 ? "tree" : "trees"}: training error {curves.train[t].toFixed(3)}
        {answered ? <><br />test error {curves.test[t].toFixed(3)}, lowest {curves.test[best].toFixed(3)} after {best}</> : null}
      </div>
    </div>
  );
}
