// Pure, dependency-free maths for the CSCI-UA-473 figures. Kept out of _kit.jsx
// so it can run under `node --test`; registered into the artifact iframe as
// "@course/logic" by note.js. No DOM, no React, no randomness that is not
// injected.

/* ---- Perceptron ---- */

// w is [b, w1, w2]; the bias is the weight on a constant x0 = 1 coordinate.
export const dot = (w, p) => w[0] + w[1] * p.a + w[2] * p.b;

// The <= 0 convention means w = 0 counts every point as misclassified, which is
// what makes the "Reset w to 0" state read correctly.
export const misclassified = (pts, w) =>
  pts.reduce((m, p, i) => (p.y * dot(w, p) <= 0 && m.push(i), m), []);

// One update. `pick(candidates)` chooses an index into the misclassified list.
// Returns null when nothing is misclassified, else { w, last }.
export function perceptronStep(pts, w, pick) {
  const M = misclassified(pts, w);
  if (!M.length) return null;
  const i = M[pick(M)];
  const p = pts[i], x = [1, p.a, p.b], before = p.y * dot(w, p);
  const next = w.map((v, k) => v + p.y * x[k]);
  return {
    w: next,
    last: { i, y: p.y, before, after: p.y * dot(next, p), n2: 1 + p.a * p.a + p.b * p.b },
  };
}

// Points labelled by a hidden separator `ws`, kept clear of the boundary so the
// sample is separable with a margin. `n` points; the separator is returned so a
// second draw (a test set) can be labelled by the same rule.
function labelledSample(ws, n, rand) {
  const pts = [];
  while (pts.length < n) {
    const p = { a: (rand() * 2 - 1) * 4.5, b: (rand() * 2 - 1) * 4.5 };
    const s = dot(ws, p);
    if (Math.abs(s) < 0.12) continue;
    p.y = s > 0 ? 1 : -1;
    pts.push(p);
  }
  return pts;
}

function separableSample(rand) {
  for (;;) {
    const th = rand() * 2 * Math.PI;
    const ws = [(rand() - 0.5) * 3, Math.cos(th), Math.sin(th)];
    const pts = labelledSample(ws, 20, rand);
    const np = pts.filter((p) => p.y > 0).length;
    if (np >= 3 && np <= 17) return { pts, ws };
  }
}

// kind is "sep" | "non" | "empty". `rand` is a () => [0,1) generator.
export function generate(kind, rand) {
  return generateSplit(kind, rand, 0).pts;
}

/* The same draw, plus `nTest` further points labelled by the same hidden separator.
   PLA converges to zero training error on any separable sample, whatever the
   initial w; the test set is what tells two such runs apart, and it has to come from
   the same rule the training labels came from or the comparison means nothing. */
export function generateSplit(kind, rand, nTest = 40) {
  if (kind === "empty") return { pts: [], test: [] };
  const { pts, ws } = separableSample(rand);
  const test = nTest > 0 ? labelledSample(ws, nTest, rand) : [];
  if (kind === "non") {
    // Plant the midpoint of the two furthest same-class points, labelled the
    // other way: no line can separate it, so the run provably never converges.
    const c = pts[0].y, same = pts.filter((p) => p.y === c);
    let best = [same[0], same[1]], bd = -1;
    for (let i = 0; i < same.length; i++)
      for (let j = i + 1; j < same.length; j++) {
        const d = (same[i].a - same[j].a) ** 2 + (same[i].b - same[j].b) ** 2;
        if (d > bd) { bd = d; best = [same[i], same[j]]; }
      }
    pts.push({ a: (best[0].a + best[1].a) / 2, b: (best[0].b + best[1].b) / 2, y: -c, planted: true });
  }
  return { pts, test };
}

// Multiply every input by k. Labels stay; the separator's orientation stays; only
// the scale of the geometry changes, which is what the "double the inputs" question
// is about.
export const scalePoints = (pts, k) => pts.map((p) => ({ ...p, a: p.a * k, b: p.b * k }));

// Fraction of `pts` on the wrong side of w, under the same <= 0 convention as
// `misclassified`. Used for the held-out error readout.
export const errorRate = (pts, w) => (pts.length ? misclassified(pts, w).length / pts.length : 0);

/* ---- No Free Lunch on the Boolean cube ---- */

// The 8 vertices of {0,1}^3, in the nesting order the figure draws them.
export const VERTICES = (() => {
  const V = [];
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) V.push([a, b, c]);
  return V;
})();

// A hypothesis is a mask in [0, 256): bit i is the label at VERTICES[i].
export const labelOf = (mask, i) => ((mask >> i) & 1) ? 1 : -1;

// The linear threshold functions, derived rather than tabulated. Sweeping
// half-integer weights and thresholds over [-3, 3] finds all 104; the count is
// the known number of threshold functions of three variables.
let THR = null;
export function thresholdFns() {
  if (THR) return THR;
  THR = new Set();
  const R = []; for (let i = -6; i <= 6; i++) R.push(i / 2);
  for (const w0 of R) for (const w1 of R) for (const w2 of R) for (const t of R) {
    let mask = 0, ok = true;
    for (let i = 0; i < 8; i++) {
      const v = VERTICES[i], s = w0 * v[0] + w1 * v[1] + w2 * v[2] - t;
      if (s === 0) { ok = false; break; }   // a vertex on the plane is undefined
      if (s > 0) mask |= 1 << i;
    }
    if (ok) THR.add(mask);
  }
  return THR;
}

// D maps vertex index -> observed label. Returns the hypothesis set, the subset
// consistent with D, and for each unseen vertex the fraction of consistent
// hypotheses voting +1 (null when nothing is consistent).
export function analyzeNFL(D, linearOnly) {
  const thr = linearOnly ? thresholdFns() : null;
  const H = [];
  for (let m = 0; m < 256; m++) if (!thr || thr.has(m)) H.push(m);
  const seen = Object.keys(D).map(Number);
  const C = H.filter((m) => seen.every((i) => labelOf(m, i) === D[i]));
  const vote = {};
  for (let i = 0; i < 8; i++)
    if (!(i in D)) vote[i] = C.length ? C.filter((m) => labelOf(m, i) === 1).length / C.length : null;
  return { H, C, vote };
}

/* ---- Bias absorption: lifting 2D inputs onto the x0 = 1 shelf ---- */

// The fixed demo cloud, labelled by the plane 0.8*a - b + 0.9 = 0.
export const LIFT_POINTS = [
  [-1.5, 1.2], [-0.5, 1.5], [0.5, 1.8], [1.2, 1.5], [-1.7, 0.2], [-1.0, 0.6],
  [0.0, -0.5], [1.0, -1.2], [-0.8, -1.5], [1.6, 0.3], [0.3, 0.4], [-1.8, -1.2],
].map(([a, b]) => ({ a, b, y: 0.8 * a - b + 0.9 > 0 ? 1 : -1 }));

// Sutherland-Hodgman: clip a convex polygon to the half-space f(p) >= 0, adding
// the crossing points where an edge changes sign.
export function clipHalfPlane(poly, f) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], fp = f(p), fq = f(q);
    if (fp >= 0) out.push(p);
    if (fp * fq < 0) {
      const t = fp / (fp - fq);
      out.push(p.map((v, k) => v + t * (q[k] - v)));
    }
  }
  return out;
}

/* ---- Ridge vs. lasso constraint regions (note 05) ----

   The lecture's closing ridge-vs-lasso picture draws the same elliptical error contours against two
   feasible regions, an L1 diamond and an L2 circle, and asserts that the diamond's
   corners are what produce exact zeros. These solve the constrained problem for real
   so the claim can be checked rather than asserted.

   Loss is the quadratic bowl around the unconstrained least-squares solution,
       loss(w) = (w - what)' A (w - what),
   with A symmetric positive definite. That IS the RSS up to an additive constant:
   expanding (y - Xw)'(y - Xw) around what = (X'X)^-1 X'y gives A = X'X. So the
   picture is not a cartoon of regression, it is regression in two parameters. */

// loss(w) for the quadratic form A centred at what. A is [a11, a12, a22].
export function ellipseLoss(A, what, w) {
  const dx = w[0] - what[0], dy = w[1] - what[1];
  return A[0] * dx * dx + 2 * A[1] * dx * dy + A[2] * dy * dy;
}

// Minimize loss along the segment p -> q, in closed form.
// g(s) = loss(p + s(q-p)) is a parabola in s; g'(s) = 0 gives s*, clamped to [0,1].
// Clamping to an endpoint is what puts the lasso solution exactly on a corner.
function minOnSegment(A, what, p, q) {
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const ex = p[0] - what[0], ey = p[1] - what[1];
  // g(s) = A0(ex+s dx)^2 + 2A1(ex+s dx)(ey+s dy) + A2(ey+s dy)^2
  const quad = A[0] * dx * dx + 2 * A[1] * dx * dy + A[2] * dy * dy;
  const lin = 2 * (A[0] * ex * dx + A[1] * (ex * dy + ey * dx) + A[2] * ey * dy);
  let s = quad <= 0 ? 0 : -lin / (2 * quad);
  s = Math.max(0, Math.min(1, s));
  const w = [p[0] + s * dx, p[1] + s * dy];
  return { w, loss: ellipseLoss(A, what, w) };
}

export const l1norm = (w) => Math.abs(w[0]) + Math.abs(w[1]);
export const l2norm = (w) => Math.hypot(w[0], w[1]);

/* Lasso: minimize loss subject to |w1| + |w2| <= t.
   Inside the diamond the unconstrained solution wins; otherwise the minimum is on the
   boundary, which is four segments, each solved exactly above. Returns the point and
   whether a coordinate came out exactly zero. */
export function lassoFit(A, what, t) {
  if (l1norm(what) <= t) return { w: what.slice(), active: false, zeros: 0 };
  const V = [[t, 0], [0, t], [-t, 0], [0, -t]];
  let best = null;
  for (let i = 0; i < 4; i++) {
    const r = minOnSegment(A, what, V[i], V[(i + 1) % 4]);
    if (!best || r.loss < best.loss) best = r;
  }
  const zeros = (best.w[0] === 0 ? 1 : 0) + (best.w[1] === 0 ? 1 : 0);
  return { w: best.w, active: true, zeros };
}

/* Ridge: minimize loss subject to ||w||_2 <= t.
   On the circle there is no corner to land on, so the boundary is scanned by angle and
   then refined by golden section. The scan is deliberate: it makes the "never exactly
   zero" property an observed outcome of the geometry rather than a special case. */
export function ridgeFit(A, what, t, steps = 1440) {
  if (l2norm(what) <= t) return { w: what.slice(), active: false, zeros: 0 };
  const at = (th) => ellipseLoss(A, what, [t * Math.cos(th), t * Math.sin(th)]);
  let bi = 0, bv = Infinity;
  for (let i = 0; i < steps; i++) {
    const v = at((i / steps) * 2 * Math.PI);
    if (v < bv) { bv = v; bi = i; }
  }
  const step = (2 * Math.PI) / steps;
  let lo = (bi - 1) * step, hi = (bi + 1) * step;
  const phi = (Math.sqrt(5) - 1) / 2;
  let c = hi - phi * (hi - lo), d = lo + phi * (hi - lo);
  for (let k = 0; k < 60; k++) {
    if (at(c) < at(d)) { hi = d; d = c; c = hi - phi * (hi - lo); }
    else { lo = c; c = d; d = lo + phi * (hi - lo); }
  }
  const th = (lo + hi) / 2;
  const w = [t * Math.cos(th), t * Math.sin(th)];
  const zeros = (w[0] === 0 ? 1 : 0) + (w[1] === 0 ? 1 : 0);
  return { w, active: true, zeros };
}

/* ---- Seeded randomness (notes 04) ----
   Figures that sample must be reproducible: the prose cites what you see, and a
   screenshot has to come back the same. Every draw runs through an injected
   generator, never Math.random. */

export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

// Box-Muller, so the noisy-sine figure gets real Gaussian noise rather than a
// uniform that only looks like noise.
export function gauss(rand) {
  let u = 0, v = 0;
  while (u === 0) u = rand();
  while (v === 0) v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/* ---- Hoeffding (note 04) ---- */

// The bound itself. Note it never reads mu: that independence is the whole point
// of the figure, and stating it as code makes it checkable.
export const hoeffding = (eps, N) => Math.min(1, 2 * Math.exp(-2 * eps * eps * N));

// Draw `trials` samples of N Bernoulli(mu) draws; return each sample's nu.
export function sampleNus(mu, N, trials, rand) {
  const out = new Array(trials);
  for (let t = 0; t < trials; t++) {
    let red = 0;
    for (let i = 0; i < N; i++) if (rand() < mu) red++;
    out[t] = red / N;
  }
  return out;
}

// Fraction of samples that missed by more than eps: the quantity the bound bounds.
// "More than eps away", with a tolerance: in floating point 0.45 - 0.35 is
// 0.10000000000000003, so a bare `> eps` counted a sample exactly eps away as a miss
// on one side of mu and not the other.
export const FAR_TOL = 1e-9;
export const missRate = (nus, mu, eps) =>
  nus.reduce((n, v) => n + (Math.abs(v - mu) > eps + FAR_TOL ? 1 : 0), 0) / nus.length;

// The union bound over M hypotheses, and the smallest M at which it says nothing.
export const unionBound = (eps, N, M) => Math.min(1, M * hoeffding(eps, N));
export const vacuousAt = (eps, N) => Math.ceil(1 / hoeffding(eps, N));

/* ---- Polynomial least squares (notes 04, 05) ---- */

// Vandermonde row for degree M.
const vand = (x, M) => Array.from({ length: M + 1 }, (_, j) => Math.pow(x, j));

// Solve the normal equations by Gaussian elimination with partial pivoting.
// Ridge-style lambda on the diagonal keeps M = 9 on 10 points from blowing up
// numerically; at lambda = 0 it is plain least squares.
export function polyFit(xs, ys, M, lambda = 0) {
  const n = M + 1;
  const A = Array.from({ length: n }, () => new Array(n).fill(0));
  const b = new Array(n).fill(0);
  for (let i = 0; i < xs.length; i++) {
    const p = vand(xs[i], M);
    for (let r = 0; r < n; r++) {
      b[r] += p[r] * ys[i];
      for (let c = 0; c < n; c++) A[r][c] += p[r] * p[c];
    }
  }
  for (let r = 0; r < n; r++) A[r][r] += lambda;
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    if (Math.abs(A[piv][col]) < 1e-12) continue;
    [A[col], A[piv]] = [A[piv], A[col]];
    [b[col], b[piv]] = [b[piv], b[col]];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = A[r][col] / A[col][col];
      for (let c = col; c < n; c++) A[r][c] -= f * A[col][c];
      b[r] -= f * b[col];
    }
  }
  return A.map((row, r) => (Math.abs(row[r]) < 1e-12 ? 0 : b[r] / row[r]));
}

export const polyEval = (w, x) => w.reduce((s, c, j) => s + c * Math.pow(x, j), 0);

export const rmse = (w, xs, ys) =>
  Math.sqrt(xs.reduce((s, x, i) => s + Math.pow(polyEval(w, x) - ys[i], 2), 0) / xs.length);

/* The lecture's example: ten points from a sine with Gaussian noise. `target` is the
   noise-free curve, so E_out can be measured against the thing that generated the
   data rather than against a second noisy sample. */
export const TARGET = (x) => Math.sin(2 * Math.PI * x);

export function sineSample(N, sigma, rand) {
  const xs = Array.from({ length: N }, (_, i) => (N === 1 ? 0.5 : i / (N - 1)));
  return { xs, ys: xs.map((x) => TARGET(x) + sigma * gauss(rand)) };
}

// E_out approximated on a dense grid against the noise-free target.
export function outOfSample(w, grid = 200) {
  let s = 0;
  for (let i = 0; i <= grid; i++) {
    const x = i / grid;
    s += Math.pow(polyEval(w, x) - TARGET(x), 2);
  }
  return Math.sqrt(s / (grid + 1));
}

/* E_out as note 04 defines it: error against the distribution, which still contains
   the noise. With y = TARGET(x) + eps and eps independent of x,
     E[(h - y)^2] = E[(h - TARGET)^2] + sigma^2,
   so the irreducible noise floor has to be added back. Without it E_out can come out
   BELOW E_in - the fit beats the noisy sample it was trained on - and the U-curve's
   generalization gap goes negative, which is an artefact of measuring against the
   clean curve rather than a real effect. */
export const eoutNoisy = (w, sigma, grid = 200) =>
  Math.sqrt(Math.pow(outOfSample(w, grid), 2) + sigma * sigma);

/* ---- Random-x sine samples, and validation (notes 04, 06) ---- */

// Same generator as `sineSample`, but with x drawn uniformly rather than on a grid.
// A validation or test set has to be a fresh draw from the same P(x), and a second
// copy of the same grid is not a draw at all.
export function sineSampleRandom(N, sigma, rand) {
  const xs = Array.from({ length: N }, () => rand());
  return { xs, ys: xs.map((x) => TARGET(x) + sigma * gauss(rand)) };
}

// Index of the smallest entry: the degree (or lambda) a validation curve picks.
export const argmin = (arr) => arr.reduce((b, v, i) => (v < arr[b] ? i : b), 0);

/* ---- Bias and variance (note 06) ----
   K datasets of N points each, all from the same target and noise. Fit degree M to
   every one. gbar is the average fit; bias^2 measures how far gbar is from the
   target, variance how far the individual fits scatter around gbar. Both are
   averaged over a grid of x, against the noise-free target, so they are the
   quantities in the decomposition and not a noisy estimate of them.

   Two details that the E_in / E_out curves depend on:
   - The design is the midpoint grid x_i = (i + 1/2) / N, not sineSample's
     endpoint grid. E_out averages over [0, 1], and the midpoint grid averages a
     sine the same way (the endpoint grid, which puts two of ten points on zeros
     of the sine, does not), so E_in and E_out measure the same thing and the gap
     E_out - E_in comes out positive, as the theory says it should in expectation.
     With the endpoint grid it was negative at M = 1.
   - The fit is done in u = 2x - 1, on [-1, 1]. The degree-9 Vandermonde on [0, 1]
     is ill-conditioned enough that the interpolating fit missed its own points
     (E_in 0.004 instead of 0). `bvEval` evaluates a fit at x. */
export const bvEval = (w, x) => polyEval(w, 2 * x - 1);

export function biasVariance(M, { K = 40, N = 10, sigma = 0.2, grid = 100, lambda = 0 } = {}, rand) {
  const xs = Array.from({ length: N }, (_, i) => (i + 0.5) / N);
  const us = xs.map((x) => 2 * x - 1);
  const fits = [], samples = [];
  let ein = 0;   // mean training MSE, each fit on its own noisy sample
  for (let k = 0; k < K; k++) {
    const ys = xs.map((x) => TARGET(x) + sigma * gauss(rand));
    const w = polyFit(us, ys, M, lambda);
    fits.push(w); samples.push({ xs, ys });
    ein += xs.reduce((s, x, i) => s + Math.pow(bvEval(w, x) - ys[i], 2), 0) / N;
  }
  const gx = Array.from({ length: grid + 1 }, (_, i) => i / grid);
  const preds = fits.map((w) => gx.map((x) => bvEval(w, x)));
  const gbar = gx.map((_, i) => preds.reduce((s, p) => s + p[i], 0) / K);
  let bias2 = 0, variance = 0;
  gx.forEach((x, i) => {
    bias2 += Math.pow(gbar[i] - TARGET(x), 2);
    variance += preds.reduce((s, p) => s + Math.pow(p[i] - gbar[i], 2), 0) / K;
  });
  // E_out against noisy labels: bias^2 + variance + sigma^2, exactly, because
  // bias^2 + variance is the fits' mean squared distance from the target.
  bias2 /= gx.length; variance /= gx.length;
  return { fits, samples, gx, gbar, bias2, variance, ein: ein / K, eout: bias2 + variance + sigma * sigma };
}

/* Which side of the U a degree is on, from the decomposition rather than from the
   position of the minimum: the bottom of the U is flat enough that its argmin moves
   with the seed. Bias-dominated degrees are "bias"; degrees whose E_out has climbed
   more than `slack` above the best and whose excess is mostly variance are
   "variance"; the rest are the flat bottom. */
export function regimeOf(r, best, slack = 1.5) {
  if (r.bias2 > r.variance) return "bias";
  return r.eout > slack * best ? "variance" : "balanced";
}

/* ---- Dense linear algebra for the regularization path (note 05) ---- */

// Solve A x = b by Gaussian elimination with partial pivoting. Inputs are copied.
// A singular pivot leaves that coordinate at 0 rather than throwing: the callers
// draw a picture, and a picture with one missing coefficient is more useful than
// no picture.
export function solve(A0, b0) {
  const n = b0.length;
  const A = A0.map((r) => r.slice()), b = b0.slice();
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    if (Math.abs(A[piv][col]) < 1e-12) continue;
    [A[col], A[piv]] = [A[piv], A[col]];
    [b[col], b[piv]] = [b[piv], b[col]];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = A[r][col] / A[col][col];
      for (let c = col; c < n; c++) A[r][c] -= f * A[col][c];
      b[r] -= f * b[col];
    }
  }
  return A.map((row, r) => (Math.abs(row[r]) < 1e-12 ? 0 : b[r] / row[r]));
}

/* A regression problem for the coefficient-path figure. N rows, d columns, the first
   two columns correlated (rho) so that ridge and lasso disagree about them: ridge
   splits the shared signal between the pair, lasso hands it to one and zeroes the
   other. Columns are standardized and y centred, so there is no intercept to
   penalize and the picture is about the d slopes only. */
export function regressionSample({ N = 60, trueW = [4, 0, -3, 0, 2, 0], sigma = 1.5, rho = 0.9 } = {}, rand) {
  const d = trueW.length;
  const X = [];
  for (let i = 0; i < N; i++) {
    const row = Array.from({ length: d }, () => gauss(rand));
    row[1] = rho * row[0] + Math.sqrt(1 - rho * rho) * row[1];
    X.push(row);
  }
  // standardize columns
  for (let j = 0; j < d; j++) {
    const m = X.reduce((s, r) => s + r[j], 0) / N;
    const sd = Math.sqrt(X.reduce((s, r) => s + (r[j] - m) ** 2, 0) / N) || 1;
    X.forEach((r) => { r[j] = (r[j] - m) / sd; });
  }
  let y = X.map((r) => r.reduce((s, v, j) => s + v * trueW[j], 0) + sigma * gauss(rand));
  const ym = y.reduce((s, v) => s + v, 0) / N;
  y = y.map((v) => v - ym);
  return { X, y, trueW };
}

const gram = (X) => {
  const d = X[0].length;
  const G = Array.from({ length: d }, () => new Array(d).fill(0));
  for (const r of X) for (let a = 0; a < d; a++) for (let b = 0; b < d; b++) G[a][b] += r[a] * r[b];
  return G;
};
const xty = (X, y) => X[0].map((_, j) => X.reduce((s, r, i) => s + r[j] * y[i], 0));

// Ridge in closed form: (X'X + lambda I)^-1 X'y, on the bare-RSS convention of the
// lecture. lambda = 0 is ordinary least squares.
export function ridgeSolve(X, y, lambda) {
  const G = gram(X);
  for (let j = 0; j < G.length; j++) G[j][j] += lambda;
  return solve(G, xty(X, y));
}

// Lasso has no closed form; this is coordinate descent on RSS + lambda * ||w||_1.
// For coordinate j the objective is a parabola plus |w_j|, and its minimizer is the
// soft threshold below - the operation that produces exact zeros, which is the whole
// reason the lasso is taught.
export function lassoSolve(X, y, lambda, { iters = 300, w0 = null } = {}) {
  const N = X.length, d = X[0].length;
  const w = w0 ? w0.slice() : new Array(d).fill(0);
  const norm2 = X[0].map((_, j) => X.reduce((s, r) => s + r[j] * r[j], 0));
  const resid = y.map((v, i) => v - X[i].reduce((s, x, j) => s + x * w[j], 0));
  for (let it = 0; it < iters; it++) {
    let moved = 0;
    for (let j = 0; j < d; j++) {
      let rho = 0;
      for (let i = 0; i < N; i++) rho += X[i][j] * (resid[i] + X[i][j] * w[j]);
      const wj = Math.sign(rho) * Math.max(0, Math.abs(rho) - lambda / 2) / norm2[j];
      if (wj !== w[j]) {
        for (let i = 0; i < N; i++) resid[i] += X[i][j] * (w[j] - wj);
        moved = Math.max(moved, Math.abs(wj - w[j]));
        w[j] = wj;
      }
    }
    if (moved < 1e-9) break;
  }
  return w;
}

// Coefficient vectors along a grid of lambdas, warm-started for the lasso so the path
// is smooth. `kind` is "ridge" | "lasso".
export function regPath(X, y, lambdas, kind) {
  const out = [];
  let prev = null;
  for (const lam of lambdas) {
    prev = kind === "ridge" ? ridgeSolve(X, y, lam) : lassoSolve(X, y, lam, { w0: prev });
    out.push(prev);
  }
  return out;
}

// Log-spaced lambdas from 10^lo to 10^hi.
export const logSpace = (lo, hi, n) =>
  Array.from({ length: n }, (_, i) => Math.pow(10, lo + ((hi - lo) * i) / (n - 1)));

/* ---- Overfitting, validation, bias-variance (note 06) ---- */

const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const median = (a) => {
  const s = [...a].sort((p, q) => p - q), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// Midpoints of 400 equal cells on [-1, 1]. Every E_out on that interval is a mean over
// this grid. Midpoints rather than a grid that includes the endpoints: P_50 has its
// largest values at x = +-1, and counting those at full weight overstated E_x[f^2] by 7%.
export const GRID_PM1 = Array.from({ length: 400 }, (_, i) => -1 + (2 * i + 1) / 400);

// P_0 .. P_Q at x, by Bonnet's recurrence.
export function legendreAll(Q, x) {
  const p = [1, x];
  for (let q = 2; q <= Q; q++) p.push(((2 * q - 1) * x * p[q - 1] - (q - 1) * p[q - 2]) / q);
  return p.slice(0, Q + 1);
}

/* The overfitting-experiment targets, built the way LFD builds them: a Legendre series of degree Q
   with Gaussian coefficients, rescaled so E_x[f^2] = 1 for x uniform on [-1, 1]. The
   scaling uses E[P_q^2] = 1/(2q+1), so it is exact rather than estimated, and targets
   of every complexity have the same size - otherwise "more complex" would also mean
   "bigger", and the slider would be measuring two things. */
export function legendreTarget(Q, rand) {
  const a = Array.from({ length: Q + 1 }, () => gauss(rand));
  const z = Math.sqrt(a.reduce((s, v, q) => s + (v * v) / (2 * q + 1), 0));
  return (x) => legendreAll(Q, x).reduce((s, p, q) => s + a[q] * p, 0) / z;
}

// One draw of that experiment: a target of complexity Q, N noisy points, and the degree-2 and
// degree-10 least-squares fits. E_out is squared error against the distribution, so it
// includes the noise floor sigma^2, as E_in does.
export function overfitTrial({ N = 15, sigma = 0.5, Q = 10 } = {}, rand) {
  const f = legendreTarget(Q, rand);
  const xs = Array.from({ length: N }, () => 2 * rand() - 1);
  const ys = xs.map((x) => f(x) + sigma * gauss(rand));
  const fGrid = GRID_PM1.map(f);
  const out = { f, xs, ys, w: {}, ein: {}, eout: {} };
  for (const M of [2, 10]) {
    const w = polyFit(xs, ys, M);
    out.w[M] = w;
    out.ein[M] = mean(xs.map((x, i) => (polyEval(w, x) - ys[i]) ** 2));
    out.eout[M] = mean(GRID_PM1.map((x, i) => (polyEval(w, x) - fGrid[i]) ** 2)) + sigma * sigma;
  }
  return out;
}

/* Many draws, new target and new data each time. Two summaries, because the excess
   E_out of the degree-10 fit is heavy-tailed at small N (one draw in the hundreds
   drags a mean anywhere): how often degree 10 loses, and the median amount by which
   it loses. Both are LFD's "overfit measure" E_out(g10) - E_out(g2), read robustly. */
export function overfitSummary({ N = 15, sigma = 0.5, Q = 10, trials = 300 } = {}, rand) {
  const excess = [];
  for (let t = 0; t < trials; t++) {
    const o = overfitTrial({ N, sigma, Q }, rand);
    excess.push(o.eout[10] - o.eout[2]);
  }
  return { worse: excess.filter((d) => d > 1e-9).length / trials, median: median(excess) };
}

/* LFD's validation-size figure. For every validation size K, many datasets of N points from the noisy
   sine: train degree M on the first N - K, validate on the last K. The x's are i.i.d.,
   so which points land in which part is already random. Returns the mean and spread
   of E_val(g-) across datasets, the mean of E_out(g-) (the curve E_val is unbiased
   for - the two should overlap), and E_out(g) for the fold-back hypothesis trained on
   all N, which does not depend on K. Squared error throughout. */
// m_j = integral over [0, 1] of x^j TARGET(x), by Simpson's rule on 4000 cells, once.
const SINE_MOMENTS = (() => {
  const n = 4000, out = [];
  for (let j = 0; j <= 12; j++) {
    let s = 0;
    for (let i = 0; i <= n; i++) {
      const x = i / n, c = i === 0 || i === n ? 1 : i % 2 ? 4 : 2;
      s += c * Math.pow(x, j) * TARGET(x);
    }
    out.push(s / (3 * n));
  }
  return out;
})();

/* E_out of a polynomial against the noisy sine, in closed form: with x uniform on
   [0, 1], integral (g - f)^2 = sum_jk w_j w_k / (j+k+1) - 2 sum_j w_j m_j + 1/2.
   Exact where `outOfSample` samples a grid, and O(M^2) instead of 200 evaluations,
   which is what lets the validation figure redo 30,000 fits on a slider move. */
export function eoutSineExact(w, sigma = 0) {
  let gg = 0, gf = 0;
  for (let j = 0; j < w.length; j++) {
    gf += w[j] * SINE_MOMENTS[j];
    for (let k = 0; k < w.length; k++) gg += (w[j] * w[k]) / (j + k + 1);
  }
  return Math.max(0, gg - 2 * gf + 0.5) + sigma * sigma;
}

export function validationCurve({ N = 40, M = 3, sigma = 0.3, Ks, trials = 1000 } = {}, rand) {
  const data = Array.from({ length: trials }, () => sineSampleRandom(N, sigma, rand));
  const eoutOf = (w) => eoutSineExact(w, sigma);
  const full = mean(data.map((d) => eoutOf(polyFit(d.xs, d.ys, M))));
  /* Prefix sums of the normal equations: the fit on the first n points needs
     sum_{i<n} v_i v_i^T and sum_{i<n} v_i y_i, and every K reuses the same prefixes,
     so each fit is one small in-place solve instead of a rebuild. */
  const d1 = M + 1, stride = d1 * (d1 + 1);
  const prefix = data.map(({ xs, ys }) => {
    const P = new Float64Array((N + 1) * stride);
    for (let i = 0; i < N; i++) {
      const o = i * stride, o2 = o + stride;
      let p = 1;
      const v = new Float64Array(d1);
      for (let r = 0; r < d1; r++) { v[r] = p; p *= xs[i]; }
      for (let r = 0; r < d1; r++) {
        for (let c = 0; c < d1; c++) P[o2 + r * (d1 + 1) + c] = P[o + r * (d1 + 1) + c] + v[r] * v[c];
        P[o2 + r * (d1 + 1) + d1] = P[o + r * (d1 + 1) + d1] + v[r] * ys[i];
      }
    }
    return P;
  });
  const aug = new Float64Array(stride);
  const fitFirst = (k, n) => {
    aug.set(prefix[k].subarray(n * stride, (n + 1) * stride));
    const w = new Array(d1).fill(0), row = d1 + 1;
    for (let col = 0; col < d1; col++) {
      let piv = col;
      for (let r = col + 1; r < d1; r++) if (Math.abs(aug[r * row + col]) > Math.abs(aug[piv * row + col])) piv = r;
      if (Math.abs(aug[piv * row + col]) < 1e-12) continue;
      if (piv !== col) for (let c = 0; c < row; c++) { const t = aug[col * row + c]; aug[col * row + c] = aug[piv * row + c]; aug[piv * row + c] = t; }
      for (let r = 0; r < d1; r++) {
        if (r === col) continue;
        const f = aug[r * row + col] / aug[col * row + col];
        for (let c = col; c < row; c++) aug[r * row + c] -= f * aug[col * row + c];
      }
    }
    for (let r = 0; r < d1; r++) { const a = aug[r * row + r]; w[r] = Math.abs(a) < 1e-12 ? 0 : aug[r * row + d1] / a; }
    return w;
  };
  const rows = Ks.map((K) => {
    const ev = [], eo = [];
    for (let k = 0; k < trials; k++) {
      const d = data[k], n = N - K;
      const w = fitFirst(k, n);
      let s = 0;
      for (let i = n; i < N; i++) {
        let g = 0;
        for (let j = M; j >= 0; j--) g = g * d.xs[i] + w[j];
        s += (g - d.ys[i]) * (g - d.ys[i]);
      }
      ev.push(s / K);
      eo.push(eoutOf(w));
    }
    const m = mean(ev), sorted = [...ev].sort((p, q) => p - q);
    const at = (f) => sorted[Math.round(f * (sorted.length - 1))];
    // the middle 68% as well as the sd: one wild g- among a thousand moves the sd a lot
    // and the percentiles not at all, and the figure draws the percentiles
    return { K, meanVal: m, sdVal: Math.sqrt(mean(ev.map((v) => (v - m) ** 2))),
      lo: at(0.16), hi: at(0.84), meanOut: mean(eo) };
  });
  return { rows, eoutFull: full, first: data[0] };
}

/* The lecture's H0 vs H1 example: f(x) = sin(pi x) on [-1, 1], no noise, N points drawn uniformly.
   H0 fits the constant mean(y); H1 fits the least-squares line (for N = 2, the line
   through both points). Bias and variance are exact functions of the fits, averaged
   over a grid of x and over T datasets; `keep` fits are returned for drawing.

   H1's variance is large but not heavy-tailed. The slope of a line through two points
   on the curve is f'(xi) for some xi between them, so it never exceeds pi in size;
   what makes the variance 1.69 is a slope of up to pi carried across an interval of
   width 2. */
export const SINPI = (x) => Math.sin(Math.PI * x);

export function linesExperiment(N, { T = Math.round(600000 / N), grid = 100, keep = 60 } = {}, rand) {
  /* Every fit is a line a x + b, so the grid average has a closed form: for x uniform
     on [-1, 1], E_x[x] = 0 and E_x[x^2] = 1/3, which gives
       variance = Var(a) / 3 + Var(b)
       bias     = E[a]^2 / 3 + E[b]^2 - 2 E[a] E_x[x sin(pi x)] + E_x[sin^2(pi x)]
                = E[a]^2 / 3 + E[b]^2 - 2 E[a] / pi + 1/2.
     So a dataset costs five running sums instead of a pass over a grid, and T can be
     large enough that the answer is not Monte Carlo noise: at 20,000 datasets H1's
     variance at N = 2 wandered between 1.64 and 1.69 with the seed. The default keeps
     N * T fixed, since the variance being estimated shrinks like 1/N. For reference,
     quadrature over the two x's gives H1 at N = 2 bias 0.207 and variance 1.676; the
     lecture's 1.69 is LFD's own simulation, a little high. */
  const gx = Array.from({ length: grid }, (_, i) => -1 + (2 * i + 1) / grid);
  const S = { h0: [0, 0, 0, 0, 0], h1: [0, 0, 0, 0, 0] };   // sums of a, b, a^2, b^2, ab
  const fits = { h0: [], h1: [] };
  const xs = new Float64Array(N);
  for (let t = 0; t < T; t++) {
    let xm = 0, ym = 0;
    for (let i = 0; i < N; i++) { xs[i] = 2 * rand() - 1; xm += xs[i]; }
    xm /= N;
    let sxy = 0, sxx = 0, ys = 0;
    for (let i = 0; i < N; i++) { const y = SINPI(xs[i]); ys += y; }
    ym = ys / N;
    for (let i = 0; i < N; i++) { const dx = xs[i] - xm; sxy += dx * (SINPI(xs[i]) - ym); sxx += dx * dx; }
    const a = sxx > 0 ? sxy / sxx : 0;
    const lines = { h0: [0, ym], h1: [a, ym - a * xm] };
    for (const k of ["h0", "h1"]) {
      const [sl, ic] = lines[k], A = S[k];
      A[0] += sl; A[1] += ic; A[2] += sl * sl; A[3] += ic * ic; A[4] += sl * ic;
      if (t < keep) fits[k].push(lines[k]);
    }
  }
  const out = { gx };
  for (const k of ["h0", "h1"]) {
    const [sa, sb, saa, sbb, sab] = S[k].map((v) => v / T);
    const va = Math.max(0, saa - sa * sa), vb = Math.max(0, sbb - sb * sb), cab = sab - sa * sb;
    out[k] = {
      fits: fits[k], meanLine: [sa, sb],
      gbar: gx.map((x) => sa * x + sb),
      sd: gx.map((x) => Math.sqrt(Math.max(0, va * x * x + 2 * cab * x + vb))),
      bias: (sa * sa) / 3 + sb * sb - (2 * sa) / Math.PI + 0.5,
      variance: va / 3 + vb,
    };
  }
  return out;
}

/* ---- Logistic regression and gradient descent (note 07) ----
   One input plus the bias, so w = [w0, w1] and E_in is a surface over a plane the
   figure can draw as contours. The labels are drawn from a logistic target, which
   is the lecture's noisy-target story made literal: y = +1 with probability
   sigma(wTrue . x). */

export const sigmoid = (s) => (s >= 0 ? 1 / (1 + Math.exp(-s)) : Math.exp(s) / (1 + Math.exp(s)));

// log(1 + e^{-m}) for a margin m = y w.x, without overflowing e^{-m} when m << 0.
export const logLoss = (m) => (m > 0 ? Math.log1p(Math.exp(-m)) : -m + Math.log1p(Math.exp(m)));

export function logisticSample(N, wTrue, rand, span = 2) {
  const pts = [];
  for (let i = 0; i < N; i++) {
    const x = span * (2 * rand() - 1);
    pts.push({ x, y: rand() < sigmoid(wTrue[0] + wTrue[1] * x) ? 1 : -1 });
  }
  return pts;
}

export const logisticEin = (w, pts) =>
  pts.reduce((s, p) => s + logLoss(p.y * (w[0] + w[1] * p.x)), 0) / pts.length;

/* The logistic-regression gradient, -(1/|B|) sum y x / (1 + e^{y w.x}), written with
   1 / (1 + e^{t}) = sigma(-t). `idx` picks the examples: all of them for batch
   descent, one for SGD, M for a mini-batch. */
export function logisticGrad(w, pts, idx = null) {
  const I = idx || pts.map((_, i) => i);
  let g0 = 0, g1 = 0;
  for (const i of I) {
    const p = pts[i];
    const k = -p.y * sigmoid(-p.y * (w[0] + w[1] * p.x));
    g0 += k; g1 += k * p.x;
  }
  return [g0 / I.length, g1 / I.length];
}

/* With one input, the data are separable exactly when some threshold on x puts
   every +1 on one side. Then E_in has no minimizer: scaling a separating w up
   drives every margin to +infinity and E_in to 0 without reaching it. */
export function separable1D(pts) {
  const s = [...pts].sort((a, b) => a.x - b.x);
  const flips = s.reduce((n, p, i) => n + (i && p.y !== s[i - 1].y ? 1 : 0), 0);
  return flips <= 1;
}

// Newton's method, for the reference minimizer the descent paths are chasing.
export function logisticNewton(pts, iters = 60) {
  let w = [0, 0];
  for (let t = 0; t < iters; t++) {
    const g = logisticGrad(w, pts);
    let a = 0, b = 0, c = 0;
    for (const p of pts) {
      const s = sigmoid(w[0] + w[1] * p.x), v = s * (1 - s);
      a += v; b += v * p.x; c += v * p.x * p.x;
    }
    a /= pts.length; b /= pts.length; c /= pts.length;
    const det = a * c - b * b;
    if (!(det > 1e-12)) break;
    w = [w[0] - (c * g[0] - b * g[1]) / det, w[1] - (-b * g[0] + a * g[1]) / det];
  }
  return w;
}

/* Batch, stochastic and mini-batch descent. Every variant takes w <- w - eta g; they differ only in how many
   examples g is averaged over (N, 1 or M) and so in how many updates one pass over
   the data buys. `trace` is indexed by epochs (gradient evaluations / N), the fair
   x-axis: per update, batch descent does N times the work of SGD. SGD picks its
   example uniformly with replacement, as the lecture says; a mini-batch is M distinct
   examples. */
export function descend(pts, { method = "batch", eta = 1, epochs = 20, batch = 8, w0 = [0, 0] } = {}, rand) {
  const N = pts.length;
  const size = method === "batch" ? N : method === "sgd" ? 1 : Math.min(batch, N);
  const perEpoch = Math.max(1, Math.round(N / size));
  let w = w0.slice(), evals = 0;
  const path = [w.slice()], trace = [[0, logisticEin(w, pts)]];
  const all = pts.map((_, i) => i);
  for (let e = 0; e < epochs; e++) {
    for (let s = 0; s < perEpoch; s++) {
      let idx = null;
      if (method === "sgd") idx = [Math.floor(rand() * N)];
      else if (method !== "batch") {
        const a = all.slice();
        for (let i = 0; i < size; i++) {
          const j = i + Math.floor(rand() * (N - i));
          [a[i], a[j]] = [a[j], a[i]];
        }
        idx = a.slice(0, size);
      }
      const g = logisticGrad(w, pts, idx);
      w = [w[0] - eta * g[0], w[1] - eta * g[1]];
      evals += size;
      path.push(w.slice());
      trace.push([evals / N, logisticEin(w, pts)]);
      if (!Number.isFinite(w[0] + w[1])) return { path, trace, w, diverged: true };
    }
  }
  return { path, trace, w, diverged: false };
}

/* ---- Thresholds, the confusion matrix and ROC (note 07) ----
   The scores s = w.x of the two classes are modelled as unit-variance normals at
   -d/2 (negatives) and +d/2 (positives), the standard "binormal" ROC. The model
   outputs sigma(s), so a threshold theta on the probability is the threshold
   t = log(theta / (1 - theta)) on the score. */

// Abramowitz and Stegun 7.1.26: |error| < 1.5e-7, plenty for a figure.
export function normCdf(z) {
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t
    * Math.exp(-(z * z) / 2);
  return z >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}

export const logit = (p) => Math.log(p / (1 - p));

export const binormalRates = (d, t) => ({ tpr: 1 - normCdf(t - d / 2), fpr: 1 - normCdf(t + d / 2) });

// P(score of a random positive > score of a random negative): the difference of
// the two is N(d, 2), so the probability is Phi(d / sqrt 2).
export const binormalAuc = (d) => normCdf(d / Math.SQRT2);

// Each rate lives inside one column of the confusion matrix, so prevalence only
// rescales the columns. That is the lecture's "independent of the class distribution".
export const confusionCounts = ({ prev, tpr, fpr, total = 10000 }) => ({
  TP: total * prev * tpr, FN: total * prev * (1 - tpr),
  FP: total * (1 - prev) * fpr, TN: total * (1 - prev) * (1 - fpr),
});

// NaN marks a 0/0 (precision with no positive predictions, MCC with an empty
// row or column), which the figure prints as "undefined" rather than as a number.
export function classMetrics({ TP, FP, FN, TN }) {
  const div = (a, b) => (b > 0 ? a / b : NaN);
  const precision = div(TP, TP + FP), recall = div(TP, TP + FN);
  const den = Math.sqrt((TP + FP) * (TP + FN) * (TN + FP) * (TN + FN));
  return {
    accuracy: div(TP + TN, TP + TN + FP + FN),
    precision, recall, specificity: div(TN, TN + FP),
    f1: div(2 * TP, 2 * TP + FP + FN),
    mcc: div(TP * TN - FP * FN, den),
  };
}

// Empirical AUC by counting pairs, ties as one half. Used to test binormalAuc.
export function aucFromScores(pos, neg) {
  let s = 0;
  for (const a of pos) for (const b of neg) s += a > b ? 1 : a === b ? 0.5 : 0;
  return s / (pos.length * neg.length);
}

// ---- note 09: Beta prior, Bernoulli likelihood (note 09) ----

// Lanczos log-gamma (g = 7, nine coefficients), good to about 1e-15 for x > 0.
const LANCZOS = [0.99999999999980993, 676.5203681218851, -1259.1392167224028,
  771.32342877765313, -176.61502916214059, 12.507343278686905,
  -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
export function lgamma(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x);
  x -= 1;
  let s = LANCZOS[0];
  for (let i = 1; i < 9; i++) s += LANCZOS[i] / (x + i);
  const t = x + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(s);
}

// (k - 1) log t with the 0 * log 0 = 0 convention, so Beta(1, b) is finite at t = 0.
const xlogy = (k, t) => (k === 0 ? 0 : k * Math.log(t));

export const betaLogPdf = (t, a, b) =>
  xlogy(a - 1, t) + xlogy(b - 1, 1 - t) - (lgamma(a) + lgamma(b) - lgamma(a + b));

// Mode of Beta(a, b) for a, b >= 1; NaN for the flat Beta(1, 1), which has none.
export const betaMode = (a, b) => (a + b > 2 ? (a - 1) / (a + b - 2) : NaN);

// t^(a-1) (1-t)^(b-1), scaled so its maximum is 1. The figure draws prior, likelihood
// and posterior on one axis, and only their shapes are comparable: the likelihood is
// not a density in theta at all.
export function betaShape(a, b) {
  const m = betaMode(a, b);
  const peak = Number.isNaN(m) ? 0 : xlogy(a - 1, m) + xlogy(b - 1, 1 - m);
  return (t) => Math.exp(xlogy(a - 1, t) + xlogy(b - 1, 1 - t) - peak);
}

// The lecture's coin carried through: posterior Beta(NH + a, NT + b), and the three numbers
// one could report from it. The posterior mean is also the posterior predictive
// P(next flip is heads | D), the lecture's integral done in closed form.
export function betaCoin({ a, b, NH, NT }) {
  const pa = NH + a, pb = NT + b, N = NH + NT;
  return { pa, pb, mle: N > 0 ? NH / N : NaN, map: betaMode(pa, pb), mean: pa / (pa + pb) };
}

/* ---- Generative classifiers: the prior moves the boundary (note 10) ---- */

export const normalPdf = (x, m, s) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));

// comps is [[weight, mean, sd], ...] with weights summing to 1.
export const mixturePdf = (comps) => (x) => comps.reduce((t, [w, m, s]) => t + w * normalPdf(x, m, s), 0);

// Sign changes of f on [lo, hi], each refined by bisection. A grid of n cells finds
// every root at least (hi - lo) / n apart, which is plenty for these curves.
export function crossings(f, lo, hi, n = 2000) {
  const out = [];
  let a = lo, fa = f(a);
  for (let i = 1; i <= n; i++) {
    const b = lo + ((hi - lo) * i) / n, fb = f(b);
    if (fa === 0) out.push(a);
    else if (fa * fb < 0) {
      let l = a, r = b, fl = fa;
      for (let k = 0; k < 50; k++) {
        const m = (l + r) / 2, fm = f(m);
        if (fl * fm <= 0) r = m; else { l = m; fl = fm; }
      }
      out.push((l + r) / 2);
    }
    a = b; fa = fb;
  }
  return out;
}

/* The lecture's two-class figure under a prior pi1 = P(y = 1). The Bayes rule labels x class 1 where
   pi1 p1(x) > (1 - pi1) p0(x); the lecture's boundary is where the bare p1 and p0
   cross, which is the same rule only at pi1 = 1/2. Both error rates are integrals
   over [lo, hi] (midpoint rule): the Bayes error is the area under the lower of the
   two weighted curves, and no rule does better. */
export function priorBoundary(p0, p1, pi1, lo, hi, n = 4000) {
  const pi0 = 1 - pi1, dx = (hi - lo) / n;
  let errBayes = 0, errBare = 0;
  for (let i = 0; i < n; i++) {
    const x = lo + (i + 0.5) * dx, a = pi0 * p0(x), b = pi1 * p1(x);
    errBayes += Math.min(a, b);
    errBare += p1(x) > p0(x) ? a : b;
  }
  return {
    bayes: crossings((x) => pi1 * p1(x) - pi0 * p0(x), lo, hi),
    bare: crossings((x) => p1(x) - p0(x), lo, hi),
    errBayes: errBayes * dx,
    errBare: errBare * dx,
  };
}

/* ---- Gaussian naive Bayes in two dimensions (note 10) ---- */

// n draws from N(mean, cov) for a 2x2 covariance [[s11, s12], [s12, s22]], by Cholesky.
export function sampleGauss2(mean, cov, n, rand) {
  const a = Math.sqrt(cov[0][0]), b = cov[0][1] / a, c = Math.sqrt(cov[1][1] - b * b);
  return Array.from({ length: n }, () => {
    const z1 = gauss(rand), z2 = gauss(rand);
    return [mean[0] + a * z1, mean[1] + b * z1 + c * z2];
  });
}

export function gauss2Pdf(mean, cov) {
  const [[s11, s12], [, s22]] = cov, det = s11 * s22 - s12 * s12;
  const k = 1 / (2 * Math.PI * Math.sqrt(det));
  return (x1, x2) => {
    const d1 = x1 - mean[0], d2 = x2 - mean[1];
    return k * Math.exp(-0.5 * (s22 * d1 * d1 - 2 * s12 * d1 * d2 + s11 * d2 * d2) / det);
  };
}

/* Maximum-likelihood Gaussian naive Bayes: per class, a prior from the label counts and
   one mean and one variance per feature, fitted to that class's points alone. No
   covariance is estimated at all; that omission is the naive assumption. pts is
   [{ x: [x1, x2], y: 0 | 1 }]. */
export function gaussNBFit(pts) {
  const fit = (c) => {
    const xs = pts.filter((p) => p.y === c).map((p) => p.x), n = xs.length;
    const mu = [0, 1].map((i) => xs.reduce((t, x) => t + x[i], 0) / n);
    const v = [0, 1].map((i) => Math.max(1e-6, xs.reduce((t, x) => t + (x[i] - mu[i]) ** 2, 0) / n));
    return { n, mu, v };
  };
  const c0 = fit(0), c1 = fit(1), N = c0.n + c1.n;
  return { prior: [c0.n / N, c1.n / N], mu: [c0.mu, c1.mu], v: [c0.v, c1.v] };
}

// log P(y=1 | x) / P(y=0 | x) under the fitted model: a sum of one term per feature
// plus the prior's, which is the naive Bayes classifier in log-odds form.
export function gaussNBLogOdds(m, x1, x2) {
  let s = Math.log(m.prior[1] / m.prior[0]);
  [x1, x2].forEach((x, i) => {
    for (const [c, sign] of [[1, 1], [0, -1]]) {
      const v = m.v[c][i];
      s += sign * (-0.5 * Math.log(2 * Math.PI * v) - ((x - m.mu[c][i]) ** 2) / (2 * v));
    }
  });
  return s;
}

/* The zero level set of f on an n x n grid over the box, by marching squares with
   linear interpolation along cell edges. Returns segments [x1, y1, x2, y2]. The
   saddle cases (diagonal corners agree) are split by the cell-centre value. */
export function zeroContour(f, [x0, x1], [y0, y1], n = 120) {
  const hx = (x1 - x0) / n, hy = (y1 - y0) / n, v = [];
  for (let j = 0; j <= n; j++) { const row = []; for (let i = 0; i <= n; i++) row.push(f(x0 + i * hx, y0 + j * hy)); v.push(row); }
  const segs = [];
  const lerp = (a, b, fa, fb) => a + (b - a) * (fa / (fa - fb));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const xa = x0 + i * hx, xb = xa + hx, ya = y0 + j * hy, yb = ya + hy;
    const a = v[j][i], b = v[j][i + 1], c = v[j + 1][i + 1], d = v[j + 1][i];
    const pts = [];
    if ((a > 0) !== (b > 0)) pts.push([lerp(xa, xb, a, b), ya]);
    if ((b > 0) !== (c > 0)) pts.push([xb, lerp(ya, yb, b, c)]);
    if ((c > 0) !== (d > 0)) pts.push([lerp(xb, xa, c, d), yb]);
    if ((d > 0) !== (a > 0)) pts.push([xa, lerp(yb, ya, d, a)]);
    // A zero on (or within rounding of) a grid corner puts both ends of a piece at that
    // corner; drop those, or they split the curve when the pieces are chained.
    const add = (p, q) => { if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-9 * (hx + hy)) segs.push([...p, ...q]); };
    if (pts.length === 2) add(pts[0], pts[1]);
    else if (pts.length === 4) {
      const ctr = f(xa + hx / 2, ya + hy / 2) > 0;
      const pair = ctr === (a > 0) ? [[0, 3], [1, 2]] : [[0, 1], [2, 3]];
      for (const [p, q] of pair) add(pts[p], pts[q]);
    }
  }
  return segs;
}

/* Error of the rule "class 1 where score > 0" on the true distribution
   pi0 p0 + pi1 p1, by a midpoint sum over the box. The box must hold nearly all of
   both densities' mass. */
export function ruleError(score, p0, p1, pi1, [x0, x1], [y0, y1], n = 200) {
  const hx = (x1 - x0) / n, hy = (y1 - y0) / n;
  let e = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = x0 + (i + 0.5) * hx, b = y0 + (j + 0.5) * hy;
    e += score(a, b) > 0 ? (1 - pi1) * p0(a, b) : pi1 * p1(a, b);
  }
  return e * hx * hy;
}

/* Joins zeroContour's per-cell segments into polylines, so a dash pattern runs along
   the whole curve instead of restarting in every cell (which draws a dashed line
   solid). Shared endpoints come from the same edge interpolated from either side, so
   they agree to rounding; keys are rounded to 1e-7. */
export function chainSegments(segs) {
  const key = (x, y) => `${Math.round(x * 1e7)},${Math.round(y * 1e7)}`;
  const ends = new Map(), used = new Array(segs.length).fill(false);
  segs.forEach(([a, b, c, d], i) => {
    for (const k of [key(a, b), key(c, d)]) { if (!ends.has(k)) ends.set(k, []); ends.get(k).push(i); }
  });
  const next = (x, y) => (ends.get(key(x, y)) || []).find((i) => !used[i]);
  const extend = (line) => {
    for (;;) {
      const [x, y] = line[line.length - 1], i = next(x, y);
      if (i === undefined) return line;
      used[i] = true;
      const [a, b, c, d] = segs[i];
      line.push(key(a, b) === key(x, y) ? [c, d] : [a, b]);
    }
  };
  const lines = [];
  segs.forEach(([a, b, c, d], i) => {
    if (used[i]) return;
    used[i] = true;
    const fwd = extend([[a, b], [c, d]]);
    const back = extend([[a, b]]).slice(1).reverse();
    lines.push([...back, ...fwd]);
  });
  return lines;
}

/* ---- Support vector machines (note 11) ---- */

/* Soft-margin linear SVM by Platt's SMO: maximize the dual
     sum_i a_i - 1/2 sum_ij a_i a_j y_i y_j (x_i . x_j)
   subject to 0 <= a_i <= C and sum_i a_i y_i = 0, two multipliers at a time.
   pts is [{ x: [x1, x2], y: -1 | +1 }]. Returns { w, b, alpha, iters } with
   w = sum_i a_i y_i x_i and the rule sign(w . x + b). Deterministic: the only
   choices are argmax and fixed-order sweeps. A large C is the hard margin when the
   data is separable. */
export function svmFit(pts, C, { tol = 1e-4, eps = 1e-10, maxSweeps = 4000 } = {}) {
  const n = pts.length, X = pts.map((p) => p.x), Y = pts.map((p) => p.y);
  const K = (i, j) => X[i][0] * X[j][0] + X[i][1] * X[j][1];
  const alpha = new Array(n).fill(0), w = [0, 0];
  let b = 0;
  const err = (i) => w[0] * X[i][0] + w[1] * X[i][1] + b - Y[i];
  const free = (a) => a > eps && a < C - eps;

  function step(i1, i2) {
    if (i1 === i2) return false;
    const a1 = alpha[i1], a2 = alpha[i2], y1 = Y[i1], y2 = Y[i2], s = y1 * y2;
    const E1 = err(i1), E2 = err(i2);
    const L = s < 0 ? Math.max(0, a2 - a1) : Math.max(0, a1 + a2 - C);
    const H = s < 0 ? Math.min(C, C + a2 - a1) : Math.min(C, a1 + a2);
    if (H - L < eps) return false;
    const k11 = K(i1, i1), k22 = K(i2, i2), k12 = K(i1, i2), eta = k11 + k22 - 2 * k12;
    let n2;
    if (eta > eps) n2 = Math.min(H, Math.max(L, a2 + (y2 * (E1 - E2)) / eta));
    else {
      // Duplicate inputs: the dual is linear along the segment, so take the better end.
      const f1 = y1 * (E1 + Y[i1] - b) - a1 * k11 - s * a2 * k12;
      const f2 = y2 * (E2 + Y[i2] - b) - s * a1 * k12 - a2 * k22;
      const obj = (t) => { const u = a1 + s * (a2 - t); return u + t - 0.5 * (u * u * k11 + t * t * k22 + 2 * s * u * t * k12) - u * f1 - t * f2; };
      n2 = obj(L) > obj(H) + eps ? L : obj(H) > obj(L) + eps ? H : a2;
    }
    if (Math.abs(n2 - a2) < eps * (n2 + a2 + eps)) return false;
    const n1 = a1 + s * (a2 - n2), d1 = y1 * (n1 - a1), d2 = y2 * (n2 - a2);
    const b1 = b - E1 - d1 * k11 - d2 * k12, b2 = b - E2 - d1 * k12 - d2 * k22;
    b = free(n1) ? b1 : free(n2) ? b2 : (b1 + b2) / 2;
    for (const k of [0, 1]) w[k] += d1 * X[i1][k] + d2 * X[i2][k];
    alpha[i1] = n1; alpha[i2] = n2;
    return true;
  }

  // KKT for the dual: a = 0 needs y f >= 1, 0 < a < C needs y f = 1, a = C needs y f <= 1.
  function examine(i2) {
    const r2 = err(i2) * Y[i2], a2 = alpha[i2];
    if (!((r2 < -tol && a2 < C - eps) || (r2 > tol && a2 > eps))) return false;
    const E2 = err(i2), cand = [];
    for (let i = 0; i < n; i++) if (free(alpha[i])) cand.push(i);
    if (cand.length > 1) {
      let best = -1, gap = -1;
      for (const i of cand) { const g = Math.abs(err(i) - E2); if (g > gap) { gap = g; best = i; } }
      if (step(best, i2)) return true;
    }
    for (const i of cand) if (step(i, i2)) return true;
    for (let k = 0; k < n; k++) if (step((i2 + 1 + k) % n, i2)) return true;
    return false;
  }

  let all = true, changed = 0, iters = 0;
  while ((changed > 0 || all) && iters < maxSweeps) {
    changed = 0;
    for (let i = 0; i < n; i++) if (all || free(alpha[i])) changed += examine(i) ? 1 : 0;
    if (all) all = false; else if (changed === 0) all = true;
    iters++;
  }
  // b from the free multipliers (each one sits exactly on the margin), which is the
  // stable estimate; SMO's running b is only as good as the last pair it touched.
  const fr = alpha.map((a, i) => i).filter((i) => free(alpha[i]));
  if (fr.length) b = fr.reduce((t, i) => t + Y[i] - (w[0] * X[i][0] + w[1] * X[i][1]), 0) / fr.length;
  return { w, b, alpha, iters };
}

// The hinge loss as a function of the margin m = y (w . x + b).
export const hinge = (m) => Math.max(0, 1 - m);

/* What the fit means for each point: its margin m = y (w . x + b), its slack
   xi = max(0, 1 - m), and whether it is a support vector (a > 0). Plus the primal
   objective 1/2 |w|^2 + C sum xi and the dual objective, equal at the optimum. */
export function svmSummary(pts, fit, C, eps = 1e-7) {
  const { w, b, alpha } = fit;
  const rows = pts.map((p, i) => {
    const m = p.y * (w[0] * p.x[0] + w[1] * p.x[1] + b);
    return { m, xi: hinge(m), sv: alpha[i] > eps, atC: alpha[i] > C - eps };
  });
  const ww = w[0] * w[0] + w[1] * w[1], slack = rows.reduce((t, r) => t + r.xi, 0);
  let quad = 0;
  pts.forEach((p, i) => pts.forEach((q, j) => { quad += alpha[i] * alpha[j] * p.y * q.y * (p.x[0] * q.x[0] + p.x[1] * q.x[1]); }));
  return {
    rows, norm: Math.sqrt(ww), margin: 1 / Math.sqrt(ww), slack,
    errors: rows.filter((r) => r.m <= 0).length,
    nsv: rows.filter((r) => r.sv).length,
    primal: 0.5 * ww + C * slack,
    dual: alpha.reduce((t, a) => t + a, 0) - 0.5 * quad,
  };
}

/* ---- Kernel SVM (note 12) ---- */

// Kernels on 2D points. Gaussian uses the lecture's exp(-|x - z|^2 / (2 sigma^2)).
export const kernels = {
  linear: () => (a, b) => a[0] * b[0] + a[1] * b[1],
  poly: (d, c = 1) => (a, b) => Math.pow(a[0] * b[0] + a[1] * b[1] + c, d),
  gauss: (sigma) => (a, b) => Math.exp(-((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) / (2 * sigma * sigma)),
};

/* The soft-margin dual of note 11 with x_i . x_j replaced by K(x_i, x_j): Platt's SMO
   over a precomputed Gram matrix, with an error cache E_i = f(x_i) - y_i. Same contract
   as svmFit, but returns { alpha, b, iters } and no w: with a kernel, w lives in the
   feature space and is never formed. Predict with svmDecision. */
export function svmFitKernel(pts, C, kernel, { tol = 1e-4, eps = 1e-10, maxSweeps = 3000 } = {}) {
  const n = pts.length, Y = pts.map((p) => p.y);
  const K = pts.map((p) => pts.map((q) => kernel(p.x, q.x)));
  const alpha = new Array(n).fill(0), E = Y.map((y) => -y);
  let b = 0;
  const free = (a) => a > eps && a < C - eps;

  function step(i1, i2) {
    if (i1 === i2) return false;
    const a1 = alpha[i1], a2 = alpha[i2], y1 = Y[i1], y2 = Y[i2], s = y1 * y2, E1 = E[i1], E2 = E[i2];
    const L = s < 0 ? Math.max(0, a2 - a1) : Math.max(0, a1 + a2 - C);
    const H = s < 0 ? Math.min(C, C + a2 - a1) : Math.min(C, a1 + a2);
    if (H - L < eps) return false;
    const k11 = K[i1][i1], k22 = K[i2][i2], k12 = K[i1][i2], eta = k11 + k22 - 2 * k12;
    let n2;
    if (eta > eps) n2 = Math.min(H, Math.max(L, a2 + (y2 * (E1 - E2)) / eta));
    else {
      // The dual is linear along the segment: evaluate it at both ends.
      const f1 = y1 * (E1 + y1 - b) - a1 * k11 - s * a2 * k12, f2 = y2 * (E2 + y2 - b) - s * a1 * k12 - a2 * k22;
      const obj = (t) => { const u = a1 + s * (a2 - t); return u + t - 0.5 * (u * u * k11 + t * t * k22 + 2 * s * u * t * k12) - u * f1 - t * f2; };
      n2 = obj(L) > obj(H) + eps ? L : obj(H) > obj(L) + eps ? H : a2;
    }
    if (Math.abs(n2 - a2) < eps * (n2 + a2 + eps)) return false;
    const n1 = a1 + s * (a2 - n2), d1 = y1 * (n1 - a1), d2 = y2 * (n2 - a2);
    const b1 = b - E1 - d1 * k11 - d2 * k12, b2 = b - E2 - d1 * k12 - d2 * k22;
    const nb = free(n1) ? b1 : free(n2) ? b2 : (b1 + b2) / 2;
    for (let k = 0; k < n; k++) E[k] += d1 * K[i1][k] + d2 * K[i2][k] + (nb - b);
    b = nb; alpha[i1] = n1; alpha[i2] = n2;
    return true;
  }

  function examine(i2) {
    const r2 = E[i2] * Y[i2], a2 = alpha[i2];
    if (!((r2 < -tol && a2 < C - eps) || (r2 > tol && a2 > eps))) return false;
    const cand = [];
    for (let i = 0; i < n; i++) if (free(alpha[i])) cand.push(i);
    if (cand.length > 1) {
      let best = -1, gap = -1;
      for (const i of cand) { const g = Math.abs(E[i] - E[i2]); if (g > gap) { gap = g; best = i; } }
      if (step(best, i2)) return true;
    }
    for (const i of cand) if (step(i, i2)) return true;
    for (let k = 0; k < n; k++) if (step((i2 + 1 + k) % n, i2)) return true;
    return false;
  }

  let all = true, changed = 0, iters = 0;
  while ((changed > 0 || all) && iters < maxSweeps) {
    changed = 0;
    for (let i = 0; i < n; i++) if (all || free(alpha[i])) changed += examine(i) ? 1 : 0;
    if (all) all = false; else if (changed === 0) all = true;
    iters++;
  }
  // b from the margin support vectors, as in svmFit: b = y_s - sum_i a_i y_i K(x_i, x_s).
  const fr = alpha.map((a, i) => i).filter((i) => free(alpha[i]));
  if (fr.length) {
    b = fr.reduce((t, s) => t + Y[s] - alpha.reduce((u, a, i) => u + a * Y[i] * K[i][s], 0), 0) / fr.length;
  }
  return { alpha, b, iters };
}

// g(x) = sum_i a_i y_i K(x_i, x) + b, summed over the support vectors only.
export function svmDecision(fit, pts, kernel) {
  const sv = pts.map((p, i) => [p, fit.alpha[i]]).filter(([, a]) => a > 1e-9);
  return (x) => sv.reduce((t, [p, a]) => t + a * p.y * kernel(p.x, x), fit.b);
}

/* Toy 2D data sets for the kernel demo, labels +1 / -1, from an injected generator.
   rings: a disc of +1 inside a ring of -1 (the lecture's lifting picture); xor: four blobs labelled
   by the sign of x1 x2; moons: two interleaved half circles. */
export function kernelData(kind, n, rand) {
  const pts = [];
  const g = () => gauss(rand);
  for (let i = 0; i < n; i++) {
    const y = i % 2 ? 1 : -1;
    if (kind === "rings") {
      const r = y > 0 ? Math.abs(0.9 * rand()) + 0.15 * g() : 2.1 + 0.3 * g(), t = 2 * Math.PI * rand();
      pts.push({ x: [r * Math.cos(t), r * Math.sin(t)], y });
    } else if (kind === "xor") {
      const sx = rand() < 0.5 ? -1 : 1, sy = y * sx;
      pts.push({ x: [1.5 * sx + 0.6 * g(), 1.5 * sy + 0.6 * g()], y });
    } else {
      const t = Math.PI * rand();
      const x = y > 0 ? [1.6 * Math.cos(t) - 0.8, 1.6 * Math.sin(t) - 0.4] : [1.6 - 1.6 * Math.cos(t) - 0.8, 0.4 - 1.6 * Math.sin(t)];
      pts.push({ x: [x[0] + 0.25 * g(), x[1] + 0.25 * g()], y });
    }
  }
  return pts;
}

/* ---- non-parametric models: k nearest neighbours and decision trees (note 16) ----
   Points are { x: [x1, x2], y } with y in {0, 1}. */

/* Two classes on the unit square split by a wavy curve, with a fraction `flip` of the labels
   flipped after the fact: those are the outliers that a 1-NN classifier copies. */
export const wavyTruth = (x) => (x[1] > 0.5 + 0.22 * Math.sin(2 * Math.PI * x[0]) ? 1 : 0);

export function noisySample(truth, n, flip, rand) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const x = [rand(), rand()], clean = truth(x), noisy = rand() < flip;
    pts.push({ x, y: noisy ? 1 - clean : clean, flipped: noisy });
  }
  return pts;
}

/* The k training points closest to x, nearest first. `scale` multiplies each coordinate
   before the distance is taken, which is what measuring a feature in other units does. */
export function kNearest(train, x, k, scale = [1, 1]) {
  const d = train.map((p, i) => [((p.x[0] - x[0]) * scale[0]) ** 2 + ((p.x[1] - x[1]) * scale[1]) ** 2, i]);
  d.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return d.slice(0, k).map(([, i]) => i);
}

// Majority vote over the k nearest; k is odd in every caller, so two classes never tie.
export function knnPredict(train, x, k, scale) {
  const idx = kNearest(train, x, k, scale);
  const ones = idx.reduce((t, i) => t + train[i].y, 0);
  return { y: 2 * ones > idx.length ? 1 : 0, idx, ones };
}

export const knnError = (train, test, k, scale) =>
  test.filter((p) => knnPredict(train, p.x, k, scale).y !== p.y).length / test.length;

/* Neighbour order of every query point, computed once so that any k is a prefix: the figures
   recount votes for a new k without sorting again. */
export function knnOrders(train, queries, scale = [1, 1]) {
  return queries.map((x) => kNearest(train, x, train.length, scale));
}

// Error at each k in ks, from precomputed orders; prefix sums of class-1 votes along each order.
export function knnErrCurve(train, orders, ys, ks) {
  const err = ks.map(() => 0);
  orders.forEach((ord, q) => {
    let ones = 0, j = 0;
    for (let m = 0; m < ord.length && j < ks.length; m++) {
      ones += train[ord[m]].y;
      while (j < ks.length && ks[j] === m + 1) {
        if ((2 * ones > ks[j] ? 1 : 0) !== ys[q]) err[j]++;
        j++;
      }
    }
  });
  return err.map((e) => e / orders.length);
}

/* The 1-NN cell of each training point, clipped to the unit square: the points nearer to it
   than to any other, under the same per-feature scale as the distance. */
export function voronoiCells(train, scale = [1, 1]) {
  const sq = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const d2 = (p, q) => ((p[0] - q[0]) * scale[0]) ** 2 + ((p[1] - q[1]) * scale[1]) ** 2;
  return train.map((a, i) => train.reduce((poly, b, j) =>
    (j === i || poly.length < 3 ? poly : clipHalfPlane(poly, (p) => d2(p, b.x) - d2(p, a.x))), sq));
}

// Binary entropy in bits, with 0 log 0 = 0.
export const h2 = (p) => (p <= 0 || p >= 1 ? 0 : -p * Math.log2(p) - (1 - p) * Math.log2(1 - p));

// Entropy of a label histogram, any number of classes.
export function entropy(counts) {
  const n = counts.reduce((a, b) => a + b, 0);
  return n ? counts.reduce((t, c) => (c ? t - (c / n) * Math.log2(c / n) : t), 0) : 0;
}

/* H(Y | X) for a split into `groups`, each a label histogram: the entropy of each child,
   weighted by the share of the examples it receives. */
export function condEntropy(groups) {
  const n = groups.reduce((t, g) => t + g.reduce((a, b) => a + b, 0), 0);
  return groups.reduce((t, g) => t + (g.reduce((a, b) => a + b, 0) / n) * entropy(g), 0);
}

export function infoGain(groups) {
  const parent = groups[0].map((_, k) => groups.reduce((t, g) => t + g[k], 0));
  return entropy(parent) - condEntropy(groups);
}

/* Every candidate threshold on one real feature: the midpoints between consecutive distinct
   values, each with its gain and whether the labels change across it (a "boundary" cut:
   mixed labels on either value, or two different pure labels). */
export function thresholdScan(xs, ys) {
  const order = xs.map((x, i) => i).sort((a, b) => xs[a] - xs[b]);
  const vals = [], lab = [];
  for (const i of order) {
    if (!vals.length || xs[i] !== vals[vals.length - 1]) { vals.push(xs[i]); lab.push([0, 0]); }
    lab[lab.length - 1][ys[i]]++;
  }
  const total = [0, 0];
  for (const c of lab) { total[0] += c[0]; total[1] += c[1]; }
  const out = [], left = [0, 0];
  for (let j = 0; j + 1 < vals.length; j++) {
    left[0] += lab[j][0]; left[1] += lab[j][1];
    const right = [total[0] - left[0], total[1] - left[1]];
    const pure = (c) => (c[0] === 0 ? 1 : c[1] === 0 ? 0 : -1);
    const a = pure(lab[j]), b = pure(lab[j + 1]);
    out.push({
      t: (vals[j] + vals[j + 1]) / 2,
      left: [...left], right,
      gain: infoGain([[...left], right]),
      boundary: a < 0 || b < 0 || a !== b,
    });
  }
  return out;
}

/* Greedy tree on real features with binary threshold splits, chosen by information gain.
   A node stops when it is pure, when no feature has two distinct values (identical inputs),
   at maxDepth, or when a split would leave fewer than minLeaf points on a side. A split with
   zero gain is still taken: on XOR every first split gains nothing and the second gains all.
   With `mtry` and `rand` set, each node draws a fresh random subset of mtry features and splits
   on the best of those, as a random forest does; if none of them can split, it tries the rest. */
export function growTree(pts, opts = {}, depth = 0, parentY = 0) {
  const { maxDepth = 6, minLeaf = 1, mtry = 0, rand = null } = opts;
  const counts = [0, 0];
  for (const p of pts) counts[p.y]++;
  const y = counts[1] > counts[0] ? 1 : counts[0] > counts[1] ? 0 : parentY;
  const leaf = { leaf: true, counts, y, depth };
  if (!counts[0] || !counts[1] || depth >= maxDepth || pts.length < 2 * minLeaf) return leaf;
  const P = pts[0].x.length, all = Array.from({ length: P }, (_, f) => f);
  let order = all;
  if (mtry && mtry < P && rand) {
    order = [...all];
    for (let i = P - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  }
  const ys = pts.map((p) => p.y);
  const bestOf = (feats) => {
    let best = null;
    for (const f of feats) {
      for (const c of thresholdScan(pts.map((p) => p.x[f]), ys)) {
        const nl = c.left[0] + c.left[1], nr = c.right[0] + c.right[1];
        if (nl < minLeaf || nr < minLeaf) continue;
        if (!best || c.gain > best.gain + 1e-12) best = { f, t: c.t, gain: c.gain };
      }
    }
    return best;
  };
  const k = mtry && mtry < P && rand ? mtry : P;
  const best = bestOf(order.slice(0, k)) || (k < P ? bestOf(order.slice(k)) : null);
  if (!best) return leaf;
  const L = pts.filter((p) => p.x[best.f] < best.t), R = pts.filter((p) => p.x[best.f] >= best.t);
  return {
    leaf: false, f: best.f, t: best.t, gain: best.gain, counts, y, depth,
    lo: growTree(L, opts, depth + 1, y),
    hi: growTree(R, opts, depth + 1, y),
  };
}

// The share of class 1 in the leaf that x falls into.
export function treeProba(node, x) {
  while (!node.leaf) node = x[node.f] < node.t ? node.lo : node.hi;
  return node.counts[1] / (node.counts[0] + node.counts[1]);
}

export const treePredict = (node, x) => (node.leaf ? node.y : treePredict(x[node.f] < node.t ? node.lo : node.hi, x));

export const treeError = (tree, pts) => pts.filter((p) => treePredict(tree, p.x) !== p.y).length / pts.length;

export function treeLeaves(node, box = [[0, 1], [0, 1]], out = []) {
  if (node.leaf) { out.push({ box, y: node.y, counts: node.counts }); return out; }
  const lo = box.map((r) => [...r]), hi = box.map((r) => [...r]);
  lo[node.f][1] = node.t; hi[node.f][0] = node.t;
  treeLeaves(node.lo, lo, out); treeLeaves(node.hi, hi, out);
  return out;
}

// Split segments with their depth, for drawing the partition one level at a time.
export function treeSplits(node, box = [[0, 1], [0, 1]], out = []) {
  if (node.leaf) return out;
  const o = 1 - node.f;
  out.push({ f: node.f, t: node.t, from: box[o][0], to: box[o][1], depth: node.depth });
  const lo = box.map((r) => [...r]), hi = box.map((r) => [...r]);
  lo[node.f][1] = node.t; hi[node.f][0] = node.t;
  treeSplits(node.lo, lo, out); treeSplits(node.hi, hi, out);
  return out;
}

/* Truth functions for the tree demo. boxes: two axis-aligned rectangles of class 1, the shape
   a tree draws exactly. xor: a 2 x 2 checkerboard, where no first split helps on its own.
   diagonal: class 1 above x2 = x1, which a tree can only approximate with a staircase. */
export const TREE_TRUTHS = {
  boxes: (x) => ((x[0] < 0.42 && x[1] > 0.52) || (x[0] > 0.6 && x[1] > 0.12 && x[1] < 0.48) ? 1 : 0),
  xor: (x) => ((x[0] < 0.5) !== (x[1] < 0.5) ? 1 : 0),
  diagonal: (x) => (x[1] > x[0] ? 1 : 0),
};

/* ---- bagging and random forests (note 17) ---- */

// A bootstrap sample: n indices drawn uniformly with replacement from 0..n-1.
export const bootstrap = (n, rand) => Array.from({ length: n }, () => Math.floor(rand() * n));

/* B trees, each grown deep on its own bootstrap sample. mtry = 0 (or the feature count) is
   bagging; a smaller mtry is a random forest. `inBag[b]` marks which training points tree b saw. */
export function growForest(train, B, { mtry = 0, maxDepth = 30, minLeaf = 1 } = {}, rand) {
  const trees = [], inBag = [];
  for (let b = 0; b < B; b++) {
    const idx = bootstrap(train.length, rand), seen = new Uint8Array(train.length);
    for (const i of idx) seen[i] = 1;
    trees.push(growTree(idx.map((i) => train[i]), { maxDepth, minLeaf, mtry, rand }));
    inBag.push(seen);
  }
  return { trees, inBag };
}

/* Every tree's output on every point, computed once: vote[b][i] is tree b's class for point i and
   prob[b][i] its leaf share of class 1. The error at any number of trees then needs no tree walks. */
export function forestTable(trees, xs) {
  return {
    vote: trees.map((t) => Uint8Array.from(xs, (x) => treePredict(t, x))),
    prob: trees.map((t) => Float32Array.from(xs, (x) => treeProba(t, x))),
  };
}

/* Test error of the first b trees, for b = 1..B, combined by plurality vote ("vote", ties broken by
   the averaged probability) or by averaging the class probabilities ("prob"). */
export function forestErrCurve(table, ys, mode = "vote") {
  const B = table.vote.length, n = ys.length;
  const votes = new Float64Array(n), probs = new Float64Array(n), out = [];
  for (let b = 0; b < B; b++) {
    let wrong = 0;
    for (let i = 0; i < n; i++) {
      votes[i] += table.vote[b][i]; probs[i] += table.prob[b][i];
      const v = 2 * votes[i] - (b + 1), pr = probs[i] / (b + 1);
      const yhat = mode === "prob" ? (pr > 0.5 ? 1 : 0) : v > 0 ? 1 : v < 0 ? 0 : pr > 0.5 ? 1 : 0;
      if (yhat !== ys[i]) wrong++;
    }
    out.push(wrong / n);
  }
  return out;
}

/* Out-of-bag error of the first b trees: each training point is voted on only by the trees whose
   bootstrap sample left it out, and points no such tree has reached yet are skipped. */
export function oobErrCurve(table, inBag, ys) {
  const B = table.vote.length, n = ys.length;
  const votes = new Float64Array(n), cnt = new Float64Array(n), probs = new Float64Array(n), out = [];
  for (let b = 0; b < B; b++) {
    let wrong = 0, seen = 0;
    for (let i = 0; i < n; i++) {
      if (!inBag[b][i]) { votes[i] += table.vote[b][i]; probs[i] += table.prob[b][i]; cnt[i]++; }
      if (!cnt[i]) continue;
      seen++;
      const v = 2 * votes[i] - cnt[i];
      const yhat = v > 0 ? 1 : v < 0 ? 0 : probs[i] / cnt[i] > 0.5 ? 1 : 0;
      if (yhat !== ys[i]) wrong++;
    }
    out.push(seen ? wrong / seen : NaN);
  }
  return out;
}

/* How often two trees disagree: the share of points on which trees b and b+1 predict different
   classes, averaged over the pairs (0,1), (2,3), ... A measure of how different the trees are. */
export function treeDisagreement(table) {
  const V = table.vote; let tot = 0, pairs = 0;
  for (let b = 0; b + 1 < V.length; b += 2) {
    let d = 0;
    for (let i = 0; i < V[b].length; i++) d += V[b][i] !== V[b + 1][i];
    tot += d / V[b].length; pairs++;
  }
  return tot / pairs;
}

// Mean error of the individual trees, each on its own.
export const meanTreeError = (table, ys) =>
  table.vote.reduce((t, v) => t + v.reduce((a, vi, i) => a + (vi !== ys[i]), 0) / ys.length, 0) / table.vote.length;

/* Ten features uniform on [0, 1]; the class is 1 when the first five sum to more than 2.5, and the
   last five carry nothing. A fraction `flip` of labels is flipped afterwards. */
export function copiesSample(n, flip, rand) {
  return Array.from({ length: n }, () => {
    const z = Array.from({ length: 5 }, rand);
    const x = [...z, ...z.map((v) => v + 0.15 * (rand() + rand() + rand() - 1.5))];
    const c = z.reduce((a, v) => a + v, 0) > 2.5 ? 1 : 0;
    return { x, y: rand() < flip ? 1 - c : c };
  });
}

export function sumSample(n, flip, rand, P = 10, k = 5) {
  return Array.from({ length: n }, () => {
    const x = Array.from({ length: P }, rand);
    const c = x.slice(0, k).reduce((a, v) => a + v, 0) > k / 2 ? 1 : 0;
    return { x, y: rand() < flip ? 1 - c : c };
  });
}

// Variance of the average of B identically distributed variables with variance s2 and pairwise correlation rho.
export const avgVariance = (s2, rho, B) => rho * s2 + ((1 - rho) * s2) / B;

/* ---- ensembles: majority vote, AdaBoost, gradient boosting (note 18) ---- */

/* P(exactly k of N independent models are wrong), each wrong with probability eps, computed in
   logs so that N = 10001 does not underflow. */
export function binomPmf(N, k, eps) {
  if (eps <= 0) return k === 0 ? 1 : 0;
  if (eps >= 1) return k === N ? 1 : 0;
  return Math.exp(lgamma(N + 1) - lgamma(k + 1) - lgamma(N - k + 1) + k * Math.log(eps) + (N - k) * Math.log(1 - eps));
}

/* Regularized incomplete beta I_x(a, b), the CDF of Beta(a, b) at x, by the continued fraction of
   Numerical Recipes (modified Lentz). The fraction converges fast for x < (a + 1) / (a + b + 2);
   beyond that the symmetry I_x(a, b) = 1 - I_{1-x}(b, a) is used. The iteration count grows like
   sqrt(max(a, b)), so the cap scales with it: a = 5 million needs a few thousand steps. */
function betaCf(a, b, x) {
  const TINY = 1e-300, cap = 200 + 20 * Math.ceil(Math.sqrt(Math.max(a, b)));
  let c = 1, d = 1 - ((a + b) * x) / (a + 1);
  if (Math.abs(d) < TINY) d = TINY;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= cap; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((a + m2 - 1) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < TINY) d = TINY;
    c = 1 + aa / c; if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d; h *= d * c;
    aa = (-(a + m) * (a + b + m) * x) / ((a + m2) * (a + m2 + 1));
    d = 1 + aa * d; if (Math.abs(d) < TINY) d = TINY;
    c = 1 + aa / c; if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  return h;
}

export function betaInc(x, a, b) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const lnFront = lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log1p(-x);
  if (x < (a + 1) / (a + b + 2)) return (Math.exp(lnFront) * betaCf(a, b, x)) / a;
  return 1 - (Math.exp(lnFront) * betaCf(b, a, 1 - x)) / b;
}

/* P(X >= m) for X ~ Binomial(N, eps), which equals I_eps(m, N - m + 1). One call, however large N
   is, so the vote figure can go to ten million models. */
export function binomUpperTail(N, m, eps) {
  if (m <= 0) return 1;
  if (m > N) return 0;
  if (eps <= 0) return 0;
  if (eps >= 1) return 1;
  return Math.min(1, Math.max(0, betaInc(eps, m, N - m + 1)));
}

/* The share of wrong models, k / N, grouped into bars for drawing, under the same `shared` model
   as voteErrorsPmf. Without shared errors the bars cover only a window of k, six standard
   deviations either side of the mean and three either side of N/2, so a million models still show
   their bell curve and its tail past one half; with shared errors the window is all of 0..N, since
   the shared mass sits at k = 0 and k = N. Up to `perK` values of k in the window every k gets its
   own bar; above that the k < N/2 part and the k > N/2 part of the window are cut into about
   `bins` bars of whole k between them, so no bar straddles the vote's threshold. Returns
   { bars, lo, hi }: each bar is { lo, hi, mass, wrong } with its range as shares of N, its
   probability and whether the vote is wrong there; lo and hi are the window as shares of N. */
export function voteShareBars(N, eps, shared = 0, { perK = 150, bins = 100 } = {}) {
  const m = Math.floor(N / 2) + 1, sd = Math.sqrt(N * eps * (1 - eps));
  let a = 0, b = N;
  if (shared === 0) {
    a = Math.max(0, Math.floor(Math.min(N * eps - 6 * sd, N / 2 - 3 * sd)));
    b = Math.min(N, Math.ceil(Math.max(N * eps + 6 * sd, N / 2 + 3 * sd)));
    if (b - a > 0.6 * N) { a = 0; b = N; }
  }
  const out = [];
  if (b - a + 1 <= perK) {
    const pmf = N <= perK ? voteErrorsPmf(N, eps, shared) : null;
    for (let k = a; k <= b; k++) {
      const v = pmf ? pmf[k] : (1 - shared) * (binomUpperTail(N, k, eps) - binomUpperTail(N, k + 1, eps));
      out.push({ lo: (k - 0.4) / N, hi: (k + 0.4) / N, mass: v, wrong: k >= m });
    }
    return { bars: out, lo: (a - 0.5) / N, hi: (b + 0.5) / N };
  }
  const mass = (s, e) => (1 - shared) * (binomUpperTail(N, s, eps) - binomUpperTail(N, e + 1, eps));
  const cut = (s0, e0, n, wrong) => {
    for (let i = 0; i < n; i++) {
      const s = s0 + Math.round(((e0 - s0 + 1) * i) / n), e = s0 + Math.round(((e0 - s0 + 1) * (i + 1)) / n) - 1;
      if (e >= s) out.push({ lo: s / N, hi: (e + 1) / N, mass: Math.max(0, mass(s, e)), wrong });
    }
  };
  const left = Math.max(0, m - a), right = Math.max(0, b - m + 1);
  const nl = Math.min(left, Math.max(1, Math.round((bins * left) / (left + right))));
  const nr = Math.min(right, Math.max(1, bins - nl));
  if (left) cut(a, m - 1, nl, false);
  if (right) cut(m, b, nr, true);
  out[0].mass += shared * (1 - eps);
  out[out.length - 1].mass += shared * eps;
  return { bars: out, lo: a / N, hi: (b + 1) / N };
}

/* P(a majority vote of N models is wrong): more than N/2 of them wrong. `shared` is the share of
   inputs on which all N models give the same answer (each still wrong with probability eps), a
   simple way to make the errors correlated without changing any one model's error rate. */
export function majorityWrong(N, eps, shared = 0) {
  return shared * eps + (1 - shared) * binomUpperTail(N, Math.floor(N / 2) + 1, eps);
}

/* The distribution of the number of wrong models, k = 0..N, under the same `shared` model: on the
   shared inputs all N are right together (k = 0) or wrong together (k = N). */
export function voteErrorsPmf(N, eps, shared = 0) {
  const out = Array.from({ length: N + 1 }, (_, k) => (1 - shared) * binomPmf(N, k, eps));
  out[0] += shared * (1 - eps);
  out[N] += shared * eps;
  return out;
}

/* The decision stump with the smallest weighted error: predict s when x[f] >= t, else -s.
   Labels are +1 / -1. Thresholds are the midpoints between consecutive distinct values, plus
   -Infinity, the constant stump that predicts s everywhere. */
export function fitStump(pts, w) {
  const P = pts[0].x.length;
  let best = null;
  for (let f = 0; f < P; f++) {
    const order = pts.map((_, i) => i).sort((a, b) => pts[a].x[f] - pts[b].x[f]);
    // error of s = +1 with every point on the ">= t" side: the weight of the -1 points
    let errPos = 0;
    for (const i of order) if (pts[i].y < 0) errPos += w[i];
    const consider = (t, e) => {
      for (const [s, err] of [[1, e], [-1, 1 - e]]) {
        if (!best || err < best.err - 1e-12) best = { f, t, s, err };
      }
    };
    consider(-Infinity, errPos);
    for (let j = 0; j < order.length; j++) {
      const i = order[j];
      // point i moves to the "< t" side, where s = +1 predicts -1
      errPos += pts[i].y > 0 ? w[i] : -w[i];
      const a = pts[i].x[f], b = j + 1 < order.length ? pts[order[j + 1]].x[f] : null;
      if (b !== null && b > a) consider((a + b) / 2, errPos);
    }
  }
  return best;
}

export const stumpPredict = (st, x) => (x[st.f] >= st.t ? st.s : -st.s);

/* AdaBoost with decision stumps, y in {+1, -1}. Round r records the normalized weights the stump
   was fitted on, the stump, its weighted error eps, its say alpha = (1/2) ln((1 - eps)/eps), the
   points it gets wrong, and the training error of the vote over rounds 1..r. */
export function adaboost(pts, R) {
  const n = pts.length;
  let w = new Array(n).fill(1 / n);
  const score = new Array(n).fill(0), rounds = [];
  for (let r = 0; r < R; r++) {
    const tot = w.reduce((a, b) => a + b, 0);
    w = w.map((v) => v / tot);
    const st = fitStump(pts, w);
    const pred = pts.map((p) => stumpPredict(st, p.x));
    const eps = Math.max(1e-10, pts.reduce((a, p, i) => a + (pred[i] !== p.y ? w[i] : 0), 0));
    if (eps > 0.5) break;
    const alpha = 0.5 * Math.log((1 - eps) / eps);
    pred.forEach((h, i) => { score[i] += alpha * h; });
    const trainErr = pts.filter((p, i) => Math.sign(score[i]) !== p.y).length / n;
    rounds.push({ w: [...w], stump: st, eps, alpha, miss: pred.map((h, i) => h !== pts[i].y), trainErr });
    w = w.map((v, i) => v * Math.exp(-alpha * pts[i].y * pred[i]));
  }
  return rounds;
}

// The boosted vote's score after the first r rounds; its sign is the class.
export const boostScore = (rounds, r, x) => rounds.slice(0, r).reduce((a, q) => a + q.alpha * stumpPredict(q.stump, x), 0);

/* A regression tree on one real feature, grown greedily by squared error to depth `depth`:
   every leaf predicts the mean of its targets. Returned as a sorted list of cut points and the
   leaf values between them, which is all a 1-D tree is. */
export function fitRegTree1d(xs, ys, depth, minLeaf = 1) {
  const idx = xs.map((_, i) => i).sort((a, b) => xs[a] - xs[b]);
  const grow = (ids, d) => {
    const mean = ids.reduce((a, i) => a + ys[i], 0) / ids.length;
    if (d === 0 || ids.length < 2 * minLeaf) return { cuts: [], vals: [mean] };
    let s = 0, s2 = 0;
    for (const i of ids) { s += ys[i]; s2 += ys[i] * ys[i]; }
    let best = null, ls = 0, ls2 = 0;
    for (let j = 0; j + 1 < ids.length; j++) {
      ls += ys[ids[j]]; ls2 += ys[ids[j]] ** 2;
      const nl = j + 1, nr = ids.length - nl;
      if (nl < minLeaf || nr < minLeaf || xs[ids[j + 1]] === xs[ids[j]]) continue;
      const sse = ls2 - ls * ls / nl + (s2 - ls2) - (s - ls) ** 2 / nr;
      if (!best || sse < best.sse - 1e-12) best = { j, sse };
    }
    if (!best) return { cuts: [], vals: [mean] };
    const t = (xs[ids[best.j]] + xs[ids[best.j + 1]]) / 2;
    const L = grow(ids.slice(0, best.j + 1), d - 1), Rt = grow(ids.slice(best.j + 1), d - 1);
    return { cuts: [...L.cuts, t, ...Rt.cuts], vals: [...L.vals, ...Rt.vals] };
  };
  return grow(idx, depth);
}

export function regTreePredict(tree, x) {
  let k = 0;
  while (k < tree.cuts.length && x >= tree.cuts[k]) k++;
  return tree.vals[k];
}

/* Gradient boosting for squared error on one feature. F_1 is the mean of the targets; round t
   fits a regression tree h_t to the residuals y_i - F_t(x_i), the negative gradient of
   (1/2)(y_i - F)^2, and sets F_{t+1} = F_t + eta * h_t. */
export function gradBoost1d(xs, ys, T, { depth = 1, eta = 1, minLeaf = 1 } = {}) {
  const f0 = ys.reduce((a, b) => a + b, 0) / ys.length;
  const F = xs.map(() => f0), trees = [], resid = [];
  for (let t = 0; t < T; t++) {
    const r = ys.map((y, i) => y - F[i]);
    const h = fitRegTree1d(xs, r, depth, minLeaf);
    resid.push(r);
    trees.push(h);
    for (let i = 0; i < xs.length; i++) F[i] += eta * regTreePredict(h, xs[i]);
  }
  return { f0, trees, resid, eta };
}

// The boosted model after the first t trees (t = 0 is the constant start).
export const boostPredict1d = (m, t, x) => m.trees.slice(0, t).reduce((a, h) => a + m.eta * regTreePredict(h, x), m.f0);

/* ---- Note 19: dimensionality reduction ---- */

// Share of a d-dimensional ball's volume that lies within e of its surface, e given as a
// fraction of the radius: (r^d - (r - e r)^d) / r^d.
export const shellFraction = (d, e) => 1 - Math.pow(1 - e, d);

// Volume of the unit ball in d dimensions, pi^{d/2} / Gamma(d/2 + 1), built up two dimensions at a
// time with V_d = V_{d-2} * 2 pi / d from V_0 = 1 and V_1 = 2.
export function unitBallVolume(d) {
  let v = d % 2 === 0 ? 1 : 2;
  for (let k = d % 2 === 0 ? 2 : 3; k <= d; k += 2) v *= (2 * Math.PI) / k;
  return v;
}

// n points of a 2-D Gaussian with standard deviations sx, sy along axes turned by `angle`, around m.
export function gaussCloud2(n, { sx = 1, sy = 1, angle = 0, m = [0, 0] } = {}, rand) {
  const c = Math.cos(angle), s = Math.sin(angle), out = [];
  for (let i = 0; i < n; i++) {
    const a = sx * gauss(rand), b = sy * gauss(rand);
    out.push([m[0] + c * a - s * b, m[1] + s * a + c * b]);
  }
  return out;
}

export const mean2 = (pts) => {
  const n = pts.length || 1;
  return [pts.reduce((t, p) => t + p[0], 0) / n, pts.reduce((t, p) => t + p[1], 0) / n];
};

export const center2 = (pts) => {
  const m = mean2(pts);
  return pts.map((p) => [p[0] - m[0], p[1] - m[1]]);
};

// Covariance with the 1/n of the note: C = (1/n) sum (x - mean)(x - mean)^T, as [a, b, d] for [[a, b], [b, d]].
export function cov2(pts) {
  const m = mean2(pts), n = pts.length || 1;
  let a = 0, b = 0, d = 0;
  for (const p of pts) {
    const x = p[0] - m[0], y = p[1] - m[1];
    a += x * x; b += x * y; d += y * y;
  }
  return [a / n, b / n, d / n];
}

// Eigen-decomposition of the symmetric [[a, b], [b, d]]: l1 >= l2 and the angle in [0, pi) of the
// eigenvector that belongs to l1.
export function eig2([a, b, d]) {
  const h = (a + d) / 2, r = Math.hypot((a - d) / 2, b);
  let t = 0.5 * Math.atan2(2 * b, a - d);
  if (t < 0) t += Math.PI;
  return { l1: h + r, l2: h - r, theta: t };
}

// Projection of centred points onto the unit vector at angle theta: the mean squared projection
// (the variance along u), the mean squared reconstruction error ||x - u u^T x||^2, and the mean
// squared norm, which is their sum.
export function projStats2(pts, theta) {
  const u = [Math.cos(theta), Math.sin(theta)], n = pts.length || 1;
  let v = 0, e = 0, t = 0;
  for (const p of pts) {
    const z = u[0] * p[0] + u[1] * p[1];
    const rx = p[0] - z * u[0], ry = p[1] - z * u[1];
    v += z * z; e += rx * rx + ry * ry; t += p[0] * p[0] + p[1] * p[1];
  }
  return { variance: v / n, error: e / n, total: t / n };
}

// Two labelled classes projected onto the unit vector at angle theta: the gap between projected
// means, each class's scatter (sum of squared deviations from its projected mean), Fisher's
// J = gap^2 / (s1^2 + s2^2), the variance of all points together, and the fewest training points
// any threshold on the projection gets wrong.
export function fisherStats2(A, B, theta) {
  const u = [Math.cos(theta), Math.sin(theta)];
  const pa = A.map((p) => u[0] * p[0] + u[1] * p[1]), pb = B.map((p) => u[0] * p[0] + u[1] * p[1]);
  const avg = (v) => v.reduce((s, x) => s + x, 0) / (v.length || 1);
  const ma = avg(pa), mb = avg(pb);
  const sa = pa.reduce((s, x) => s + (x - ma) ** 2, 0), sb = pb.reduce((s, x) => s + (x - mb) ** 2, 0);
  const all = [...pa, ...pb], m = avg(all);
  const variance = all.reduce((s, x) => s + (x - m) ** 2, 0) / (all.length || 1);
  const gap = Math.abs(ma - mb);
  // sweep a threshold through the sorted projections, both orientations
  const lab = [...pa.map((x) => [x, 0]), ...pb.map((x) => [x, 1])].sort((p, q) => p[0] - q[0]);
  let leftB = 0, leftA = 0, errors = Math.min(A.length, B.length);
  for (let i = 0; i <= lab.length; i++) {
    // left of the cut: i points, leftA of class A and leftB of class B
    const e1 = leftB + (A.length - leftA), e2 = leftA + (B.length - leftB);
    errors = Math.min(errors, e1, e2);
    if (i < lab.length) { if (lab[i][1] === 0) leftA++; else leftB++; }
  }
  return { gap, scatterA: sa, scatterB: sb, J: (gap * gap) / (sa + sb || 1), variance, errors };
}

// Fisher's direction w = S_W^{-1} (m_A - m_B), with S_W the summed within-class scatter matrix;
// returned as an angle in [0, pi), alongside the direction of the mean difference.
export function fisherDirection2(A, B) {
  const ma = mean2(A), mb = mean2(B);
  let a = 0, b = 0, d = 0;
  for (const [P, m] of [[A, ma], [B, mb]]) {
    for (const p of P) {
      const x = p[0] - m[0], y = p[1] - m[1];
      a += x * x; b += x * y; d += y * y;
    }
  }
  const det = a * d - b * b, dx = ma[0] - mb[0], dy = ma[1] - mb[1];
  const w = [(d * dx - b * dy) / det, (-b * dx + a * dy) / det];
  const ang = (v) => { let t = Math.atan2(v[1], v[0]); if (t < 0) t += Math.PI; if (t >= Math.PI) t -= Math.PI; return t; };
  return { theta: ang(w), meanTheta: ang([dx, dy]), w };
}

// Eigen-decomposition of a symmetric matrix (array of rows) by cyclic Jacobi rotations.
// Returns values in decreasing order and the matching unit eigenvectors.
export function jacobiEigen(M, { sweeps = 60, tol = 1e-12 } = {}) {
  const n = M.length, A = M.map((r) => r.slice());
  const V = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let s = 0; s < sweeps; s++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p][q] * A[p][q];
    if (off < tol) break;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-300) continue;
        const th = (A[q][q] - A[p][p]) / (2 * A[p][q]);
        const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1), sn = t * c;
        for (let k = 0; k < n; k++) {
          const akp = A[k][p], akq = A[k][q];
          A[k][p] = c * akp - sn * akq; A[k][q] = sn * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = A[p][k], aqk = A[q][k];
          A[p][k] = c * apk - sn * aqk; A[q][k] = sn * apk + c * aqk;
        }
        for (let k = 0; k < n; k++) {
          const vkp = V[k][p], vkq = V[k][q];
          V[k][p] = c * vkp - sn * vkq; V[k][q] = sn * vkp + c * vkq;
        }
      }
    }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => A[j][j] - A[i][i]);
  return { values: order.map((i) => A[i][i]), vectors: order.map((i) => V.map((r) => r[i])) };
}

// Thin SVD of an h x w matrix X (h >= w), stored row-major in a flat array, through the eigenvectors
// of X^T X: X v_j = sigma_j u_j. Returns sigma, the right singular vectors v_j (length w) and the
// products X v_j = sigma_j u_j (length h), which is all a rank-k reconstruction needs.
export function svdByGram(X, h, w) {
  const G = Array.from({ length: w }, () => new Array(w).fill(0));
  for (let r = 0; r < h; r++) {
    for (let i = 0; i < w; i++) {
      const xi = X[r * w + i];
      if (xi === 0) continue;
      for (let j = i; j < w; j++) G[i][j] += xi * X[r * w + j];
    }
  }
  for (let i = 0; i < w; i++) for (let j = 0; j < i; j++) G[i][j] = G[j][i];
  const { values, vectors } = jacobiEigen(G);
  const sigma = values.map((l) => Math.sqrt(Math.max(0, l)));
  const XV = vectors.map((v) => {
    const out = new Float64Array(h);
    for (let r = 0; r < h; r++) { let s = 0; for (let c = 0; c < w; c++) s += X[r * w + c] * v[c]; out[r] = s; }
    return out;
  });
  return { sigma, V: vectors, XV };
}

// The best rank-k approximation X_k = sum_{j<k} sigma_j u_j v_j^T = sum_{j<k} (X v_j) v_j^T.
export function rankK(svd, h, w, k) {
  const out = new Float64Array(h * w);
  for (let j = 0; j < k && j < svd.V.length; j++) {
    const p = svd.XV[j], v = svd.V[j];
    for (let r = 0; r < h; r++) { const pr = p[r]; if (pr === 0) continue; for (let c = 0; c < w; c++) out[r * w + c] += pr * v[c]; }
  }
  return out;
}

// Numbers stored by a rank-k SVD of an m x n matrix: k columns of U, k singular values, k rows of V^T.
export const svdStorage = (m, n, k) => k * (m + n + 1);

/* ---- Note 20: non-linear dimensionality reduction ---- */

// Squared Euclidean distances between all rows of X (an array of equal-length arrays).
export function sqDists(X) {
  const n = X.length, D = Array.from({ length: n }, () => new Float64Array(n));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let s = 0;
      for (let k = 0; k < X[i].length; k++) { const t = X[i][k] - X[j][k]; s += t * t; }
      D[i][j] = D[j][i] = s;
    }
  }
  return D;
}

// Great-circle distance in km between two [lat, lon] pairs in degrees.
export function haversineKm([la1, lo1], [la2, lo2]) {
  const r = Math.PI / 180, a = Math.sin(((la2 - la1) * r) / 2) ** 2
    + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin(((lo2 - lo1) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
}

// The normalized stress of the note: sum_{i != j} (d_ij - dhat_ij)^2 / sum_{i != j} d_ij^2, with
// dhat_ij = ||z_i - z_j|| and D the matrix of target dissimilarities.
export function mdsStress(D, Z) {
  let num = 0, den = 0;
  for (let i = 0; i < Z.length; i++) {
    for (let j = 0; j < Z.length; j++) {
      if (i === j) continue;
      const dh = Math.hypot(Z[i][0] - Z[j][0], Z[i][1] - Z[j][1]);
      num += (D[i][j] - dh) ** 2; den += D[i][j] ** 2;
    }
  }
  return num / den;
}

// One move of every point at once, by the Guttman transform of SMACOF: z_i <- (1/n) sum_{j != i}
// d_ij (z_i - z_j) / dhat_ij. It never increases the stress, so no step size has to be tuned, and the result is centred.
export function mdsStep(D, Z) {
  const n = Z.length;
  return Z.map((zi, i) => {
    let x = 0, y = 0;
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const dx = zi[0] - Z[j][0], dy = zi[1] - Z[j][1], dh = Math.hypot(dx, dy);
      if (dh < 1e-12) continue;
      x += (D[i][j] * dx) / dh; y += (D[i][j] * dy) / dh;
    }
    return [x / n, y / n];
  });
}

// SNE's neighbour distribution of point i, from its row of squared distances d2 (d2[i] ignored):
// P_{j|i} = exp(-d2_j / 2 sigma^2) / sum_{k != i} exp(-d2_k / 2 sigma^2).
export function condP(d2, i, sigma) {
  const n = d2.length, p = new Float64Array(n);
  let m = Infinity;
  for (let j = 0; j < n; j++) if (j !== i && d2[j] < m) m = d2[j];
  let s = 0;
  for (let j = 0; j < n; j++) {
    if (j === i) continue;
    p[j] = Math.exp(-(d2[j] - m) / (2 * sigma * sigma)); // shifting by the nearest cancels in the ratio
    s += p[j];
  }
  for (let j = 0; j < n; j++) p[j] /= s;
  return p;
}

// Entropy in bits and perplexity 2^H of a distribution.
export function entropyBits(p) {
  let h = 0;
  for (const v of p) if (v > 0) h -= v * Math.log2(v);
  return h;
}
export const perplexity = (p) => 2 ** entropyBits(p);

// The sigma_i whose neighbour distribution has the requested perplexity, by bisection on log sigma
// (perplexity grows with sigma, from 1 for a tiny sigma to n - 1 for a huge one).
export function sigmaForPerplexity(d2, i, target, iters = 60) {
  let lo = -20, hi = 20;
  for (let t = 0; t < iters; t++) {
    const mid = (lo + hi) / 2;
    if (perplexity(condP(d2, i, Math.exp(mid))) < target) lo = mid; else hi = mid;
  }
  return Math.exp((lo + hi) / 2);
}

// The symmetric joint P used by t-SNE: p_ij = (P_{j|i} + P_{i|j}) / 2n, each row calibrated to the
// same perplexity. Returns P and the sigma of every point.
export function jointP(X, perp) {
  const D = sqDists(X), n = X.length, P = Array.from({ length: n }, () => new Float64Array(n));
  const sigmas = [];
  for (let i = 0; i < n; i++) {
    const s = sigmaForPerplexity(D[i], i, perp);
    sigmas.push(s);
    const c = condP(D[i], i, s);
    for (let j = 0; j < n; j++) P[i][j] = c[j];
  }
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const v = (P[i][j] + P[j][i]) / (2 * n);
      P[i][j] = P[j][i] = v;
    }
    P[i][i] = 0;
  }
  return { P, sigmas };
}

// Low-dimensional affinities, normalized over all pairs: Gaussian exp(-||z_i - z_j||^2) for symmetric
// SNE, Student-t (1 + ||z_i - z_j||^2)^-1 for t-SNE. W holds the unnormalized kernel values.
export function lowQ(Z, kernel) {
  const n = Z.length, W = Array.from({ length: n }, () => new Float64Array(n));
  let s = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const d = (Z[i][0] - Z[j][0]) ** 2 + (Z[i][1] - Z[j][1]) ** 2;
      const w = kernel === "t" ? 1 / (1 + d) : Math.exp(-d);
      W[i][j] = W[j][i] = w; s += 2 * w;
    }
  }
  return { W, s };
}

// KL(P || Q) = sum_ij p_ij log(p_ij / q_ij), the cost both variants minimize.
export function klPQ(P, Z, kernel) {
  const { W, s } = lowQ(Z, kernel);
  let c = 0;
  for (let i = 0; i < P.length; i++) {
    for (let j = 0; j < P.length; j++) {
      if (i === j || P[i][j] <= 0) continue;
      c += P[i][j] * Math.log(P[i][j] / Math.max(W[i][j] / s, 1e-300));
    }
  }
  return c;
}

// Gradient of KL(P || Q) with respect to every z_i:
//   Gaussian:  4 sum_j (p_ij - q_ij)(z_i - z_j)
//   Student-t: 4 sum_j (p_ij - q_ij)(z_i - z_j) / (1 + ||z_i - z_j||^2)
// `exag` multiplies P, the early-exaggeration trick of t-SNE.
export function tsneGrad(P, Z, kernel, exag = 1) {
  const { W, s } = lowQ(Z, kernel), n = Z.length;
  return Z.map((zi, i) => {
    let gx = 0, gy = 0;
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const m = (exag * P[i][j] - W[i][j] / s) * (kernel === "t" ? W[i][j] : 1);
      gx += m * (zi[0] - Z[j][0]); gy += m * (zi[1] - Z[j][1]);
    }
    return [4 * gx, 4 * gy];
  });
}

// Gradient descent with momentum, the schedule of the t-SNE paper scaled down: early exaggeration
// for the first `exagIters` steps, momentum 0.5 then 0.8. Returns a snapshot of Z every `every` steps.
export function runTsne(P, Z0, { kernel = "t", iters = 400, lr = 100, exag = 4, exagIters = 60, every = 10 } = {}) {
  let Z = Z0.map((z) => z.slice()), V = Z.map(() => [0, 0]);
  const frames = [Z.map((z) => z.slice())];
  for (let t = 0; t < iters; t++) {
    const g = tsneGrad(P, Z, kernel, t < exagIters ? exag : 1), mom = t < exagIters ? 0.5 : 0.8;
    V = V.map((v, i) => [mom * v[0] - lr * g[i][0], mom * v[1] - lr * g[i][1]]);
    Z = Z.map((z, i) => [z[0] + V[i][0], z[1] + V[i][1]]);
    const m = mean2(Z);
    Z = Z.map((z) => [z[0] - m[0], z[1] - m[1]]);
    if ((t + 1) % every === 0) frames.push(Z.map((z) => z.slice()));
  }
  return frames;
}

// Top two principal components of X by power iteration with deflation; returns the 2-D projections
// of the centred data.
export function pca2d(X, rand = rng(1)) {
  const n = X.length, d = X[0].length, mu = new Array(d).fill(0);
  for (const x of X) for (let k = 0; k < d; k++) mu[k] += x[k] / n;
  const Xc = X.map((x) => x.map((v, k) => v - mu[k]));
  const Cm = Array.from({ length: d }, () => new Array(d).fill(0));
  for (const x of Xc) for (let a = 0; a < d; a++) for (let b = 0; b < d; b++) Cm[a][b] += (x[a] * x[b]) / n;
  const comps = [];
  for (let c = 0; c < 2; c++) {
    let v = Array.from({ length: d }, () => rand() - 0.5);
    for (let it = 0; it < 500; it++) {
      let w = Cm.map((row) => row.reduce((t, r, k) => t + r * v[k], 0));
      for (const u of comps) { const pr = w.reduce((t, x, k) => t + x * u[k], 0); w = w.map((x, k) => x - pr * u[k]); }
      const nr = Math.hypot(...w);
      v = w.map((x) => x / nr);
    }
    comps.push(v);
  }
  return Xc.map((x) => comps.map((u) => x.reduce((t, v, k) => t + v * u[k], 0)));
}

// Clusters of Gaussian points in d dimensions: k centres drawn with spread `sep`, `per` points
// around each with unit spread. Returns the points and their cluster labels.
export function gaussClusters(k, per, d, sep, rand) {
  const X = [], y = [];
  for (let c = 0; c < k; c++) {
    const ctr = Array.from({ length: d }, () => sep * gauss(rand));
    for (let i = 0; i < per; i++) { X.push(ctr.map((m) => m + gauss(rand))); y.push(c); }
  }
  return { X, y };
}

// Ratio of the mean distance between cluster centroids to the mean distance of a point from its own
// centroid in a 2-D embedding: large when the clusters are tight and far apart.
export function clusterSeparation(Z, y) {
  const k = Math.max(...y) + 1, cent = Array.from({ length: k }, () => [0, 0, 0]);
  Z.forEach((z, i) => { cent[y[i]][0] += z[0]; cent[y[i]][1] += z[1]; cent[y[i]][2]++; });
  cent.forEach((c) => { c[0] /= c[2]; c[1] /= c[2]; });
  let within = 0;
  Z.forEach((z, i) => { within += Math.hypot(z[0] - cent[y[i]][0], z[1] - cent[y[i]][1]); });
  within /= Z.length;
  let between = 0, pairs = 0;
  for (let a = 0; a < k; a++) for (let b = a + 1; b < k; b++) { between += Math.hypot(cent[a][0] - cent[b][0], cent[a][1] - cent[b][1]); pairs++; }
  return between / pairs / within;
}

// A linear autoencoder with a one-number bottleneck on 2-D data: z = w1 . x, xhat = w2 z, trained by
// gradient descent on the mean of ||x - w2 w1^T x||^2. Returns the weights and loss every step.
export function trainLinearAE(pts, { steps = 300, lr = 0.05, w1 = [0.3, -0.8], w2 = [0.5, 0.2] } = {}) {
  const n = pts.length, hist = [];
  let a = w1.slice(), b = w2.slice();
  const loss = () => pts.reduce((t, x) => {
    const z = a[0] * x[0] + a[1] * x[1];
    return t + (x[0] - b[0] * z) ** 2 + (x[1] - b[1] * z) ** 2;
  }, 0) / n;
  for (let s = 0; s <= steps; s++) {
    hist.push({ w1: a.slice(), w2: b.slice(), loss: loss() });
    if (s === steps) break;
    let ga = [0, 0], gb = [0, 0];
    for (const x of pts) {
      const z = a[0] * x[0] + a[1] * x[1], r = [x[0] - b[0] * z, x[1] - b[1] * z];
      const rb = r[0] * b[0] + r[1] * b[1];
      ga = [ga[0] - (2 / n) * rb * x[0], ga[1] - (2 / n) * rb * x[1]];
      gb = [gb[0] - (2 / n) * r[0] * z, gb[1] - (2 / n) * r[1] * z];
    }
    a = [a[0] - lr * ga[0], a[1] - lr * ga[1]];
    b = [b[0] - lr * gb[0], b[1] - lr * gb[1]];
  }
  return hist;
}

/* ---- Note 21: clustering ---- */

const sq2 = (a, b) => { let s = 0; for (let k = 0; k < a.length; k++) { const t = a[k] - b[k]; s += t * t; } return s; };

// k-means step 1: each point goes to its nearest centre by squared Euclidean distance (ties to the
// lower index). Returns the cluster index of every point.
export function kmeansAssign(X, M) {
  return X.map((x) => {
    let best = 0, bd = Infinity;
    M.forEach((m, k) => { const d = sq2(x, m); if (d < bd) { bd = d; best = k; } });
    return best;
  });
}

// k-means step 2: each centre moves to the mean of its points. A centre that lost all its points
// stays where it is.
export function kmeansUpdate(X, r, M) {
  const dim = M[0].length;
  const s = M.map(() => new Array(dim).fill(0)), c = M.map(() => 0);
  X.forEach((x, n) => { c[r[n]]++; for (let j = 0; j < dim; j++) s[r[n]][j] += x[j]; });
  return M.map((m, k) => (c[k] ? s[k].map((v) => v / c[k]) : m.slice()));
}

// L = sum_n ||x_n - mu_{r_n}||^2.
export const kmeansLoss = (X, r, M) => X.reduce((t, x, n) => t + sq2(x, M[r[n]]), 0);

// Alternate assignment and update from the centres M0 until no assignment changes. Returns every
// half-step: { phase: "start" | "assign" | "update", M, r, loss }. The start has no assignment yet
// (r = null, loss = null).
export function runKmeans(X, M0, maxIter = 100) {
  const hist = [{ phase: "start", M: M0.map((m) => m.slice()), r: null, loss: null }];
  let M = M0.map((m) => m.slice()), r = null;
  for (let it = 0; it < maxIter; it++) {
    const r2 = kmeansAssign(X, M);
    const changed = !r || r2.some((v, n) => v !== r[n]);
    if (!changed) break;
    r = r2;
    hist.push({ phase: "assign", M: M.map((m) => m.slice()), r: r.slice(), loss: kmeansLoss(X, r, M) });
    M = kmeansUpdate(X, r, M);
    hist.push({ phase: "update", M: M.map((m) => m.slice()), r: r.slice(), loss: kmeansLoss(X, r, M) });
  }
  return hist;
}

// K distinct data points chosen at random as starting centres.
export function pickCentres(X, K, rand) {
  const idx = [];
  while (idx.length < K) {
    const i = Math.floor(rand() * X.length);
    if (!idx.includes(i)) idx.push(i);
  }
  return idx.map((i) => X[i].slice());
}

// [x, y] -> [radius, angle / pi]: the angle is scaled to [-1, 1] so that neither feature dwarfs the other.
export const toPolar = (X) => X.map(([x, y]) => [Math.hypot(x, y), Math.atan2(y, x) / Math.PI]);

// Agglomerative clustering with single, complete or average linkage on Euclidean distances. Clusters
// 0..N-1 are the points; merge t creates cluster N + t. Returns the N - 1 merges in order:
// { a, b, h, members }, where h is the linkage distance between clusters a and b.
export function agglomerate(X, linkage = "single") {
  const N = X.length;
  const d = X.map((x) => X.map((y) => Math.sqrt(sq2(x, y))));
  let active = X.map((_, i) => ({ id: i, members: [i] }));
  const merges = [];
  const link = (A, B) => {
    let lo = Infinity, hi = -Infinity, sum = 0;
    for (const i of A) for (const j of B) { const v = d[i][j]; if (v < lo) lo = v; if (v > hi) hi = v; sum += v; }
    return linkage === "single" ? lo : linkage === "complete" ? hi : sum / (A.length * B.length);
  };
  while (active.length > 1) {
    let bi = 0, bj = 1, bh = Infinity;
    for (let i = 0; i < active.length; i++) {
      for (let j = i + 1; j < active.length; j++) {
        const h = link(active[i].members, active[j].members);
        if (h < bh - 1e-12) { bh = h; bi = i; bj = j; }
      }
    }
    const A = active[bi], B = active[bj];
    const m = { a: A.id, b: B.id, h: bh, members: [...A.members, ...B.members] };
    merges.push(m);
    active = active.filter((_, k) => k !== bi && k !== bj);
    active.push({ id: N + merges.length - 1, members: m.members });
  }
  return merges;
}

// Cut the tree into k clusters by undoing the last k - 1 merges. Returns a cluster label per point,
// numbered in the order the clusters' first points appear.
export function cutTree(merges, N, k) {
  const keep = merges.slice(0, N - k);
  const parent = Array.from({ length: N + keep.length }, (_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  keep.forEach((m, t) => { parent[find(m.a)] = N + t; parent[find(m.b)] = N + t; });
  const roots = new Map(), lab = [];
  for (let i = 0; i < N; i++) {
    const r = find(i);
    if (!roots.has(r)) roots.set(r, roots.size);
    lab.push(roots.get(r));
  }
  return lab;
}

// Left-to-right leaf order of the dendrogram, and the x position (leaf slot) and height of every
// cluster id, for drawing.
export function dendrogramLayout(merges, N) {
  const kids = (id) => (id < N ? null : merges[id - N]);
  const order = [];
  const walk = (id) => { const m = kids(id); if (!m) { order.push(id); return; } walk(m.a); walk(m.b); };
  walk(N + merges.length - 1);
  const x = new Array(N + merges.length), h = new Array(N + merges.length).fill(0);
  order.forEach((leaf, k) => { x[leaf] = k; });
  merges.forEach((m, t) => { x[N + t] = (x[m.a] + x[m.b]) / 2; h[N + t] = m.h; });
  return { order, x, h };
}

/* ---- Note 21, second part: Gaussian mixtures ---- */

// Maximum-likelihood Gaussian for 2-D points: the mean and the covariance with 1/N.
export function mvnFit(X) {
  const N = X.length, mu = mean2(X);
  let a = 0, b = 0, c = 0;
  X.forEach(([x, y]) => { const u = x - mu[0], v = y - mu[1]; a += u * u; b += u * v; c += v * v; });
  return { mu, cov: [[a / N, b / N], [b / N, c / N]] };
}

// log N(x | mu, cov) in two dimensions.
export function mvnLogPdf(x, mu, cov) {
  const [[s11, s12], [, s22]] = cov, det = s11 * s22 - s12 * s12;
  const d1 = x[0] - mu[0], d2 = x[1] - mu[1];
  const q = (s22 * d1 * d1 - 2 * s12 * d1 * d2 + s11 * d2 * d2) / det;
  return -Math.log(2 * Math.PI) - 0.5 * Math.log(det) - 0.5 * q;
}

// Points on the contour (x - mu)^T cov^{-1} (x - mu) = r^2: an ellipse with semi-axes r sqrt(lambda).
export function mvnContour(mu, cov, r, n = 72) {
  const { l1, l2, theta } = eig2([cov[0][0], cov[0][1], cov[1][1]]);
  const a = r * Math.sqrt(l1), b = r * Math.sqrt(Math.max(l2, 0)), c = Math.cos(theta), s = Math.sin(theta);
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = (2 * Math.PI * i) / n, p = a * Math.cos(t), q = b * Math.sin(t);
    return [mu[0] + c * p - s * q, mu[1] + s * p + c * q];
  });
}

// Covariance with eigenvalues l1, l2 along axes turned by theta: R diag(l1, l2) R^T.
export function covFromEig(l1, l2, theta) {
  const c = Math.cos(theta), s = Math.sin(theta);
  return [[l1 * c * c + l2 * s * s, (l1 - l2) * c * s], [(l1 - l2) * c * s, l1 * s * s + l2 * c * c]];
}

// Posterior P(y = k | x) of each component under a mixture { pi, comps: [{ mu, cov }] }.
export function gmmPosterior(x, m) {
  const lp = m.comps.map((c, k) => Math.log(m.pi[k]) + mvnLogPdf(x, c.mu, c.cov));
  const top = Math.max(...lp), e = lp.map((v) => Math.exp(v - top)), s = e.reduce((t, v) => t + v, 0);
  return e.map((v) => v / s);
}

// ln p(X) = sum_n ln sum_k pi_k N(x_n | mu_k, cov_k).
export function gmmLogLik(X, m) {
  return X.reduce((t, x) => {
    const lp = m.comps.map((c, k) => Math.log(m.pi[k]) + mvnLogPdf(x, c.mu, c.cov));
    const top = Math.max(...lp);
    return t + top + Math.log(lp.reduce((s, v) => s + Math.exp(v - top), 0));
  }, 0);
}

// Fit a K-component mixture to 2-D points by expectation maximization from starting means M0, with
// every component starting at the data's covariance and equal weights. Used only to produce the
// fitted mixture that the figure shows. Returns { pi, comps, ll } after `iters` rounds or when the
// log-likelihood stops rising.
export function gmmFitEM(X, M0, iters = 200) {
  const N = X.length, K = M0.length, all = mvnFit(X).cov;
  let m = { pi: M0.map(() => 1 / K), comps: M0.map((mu) => ({ mu: mu.slice(), cov: all.map((r) => r.slice()) })) };
  let ll = gmmLogLik(X, m);
  for (let it = 0; it < iters; it++) {
    const R = X.map((x) => gmmPosterior(x, m));
    const comps = [], pi = [];
    for (let k = 0; k < K; k++) {
      const nk = R.reduce((t, r) => t + r[k], 0);
      const mu = [0, 1].map((j) => X.reduce((t, x, n) => t + R[n][k] * x[j], 0) / nk);
      let a = 0, b = 0, c = 0;
      X.forEach(([x, y], n) => { const u = x - mu[0], v = y - mu[1], w = R[n][k]; a += w * u * u; b += w * u * v; c += w * v * v; });
      comps.push({ mu, cov: [[a / nk, b / nk], [b / nk, c / nk]] });
      pi.push(nk / N);
    }
    m = { pi, comps };
    const ll2 = gmmLogLik(X, m);
    if (ll2 - ll < 1e-9) { ll = ll2; break; }
    ll = ll2;
  }
  return { ...m, ll };
}

// Eruptions drawn to look like the Old Faithful geyser data: duration of the eruption (minutes,
// rounded to the second) and waiting time before it (whole minutes), 97 short and 175 long ones,
// from the two-component fit usually reported for the real data.
export function geyserData() {
  const r = rng(7);
  return [
    ...sampleGauss2([2.04, 54.5], [[0.0692, 0.4348], [0.4348, 33.7]], 97, r),
    ...sampleGauss2([4.29, 79.97], [[0.17, 0.941], [0.941, 36.05]], 175, r),
  ].map(([a, b]) => [Math.round(a * 60) / 60, Math.round(b)]);
}

// Three overlapping, tilted groups in the unit square (220 points), for hard versus soft assignment.
export function threeGroups() {
  const r = rng(3);
  return [
    ...gaussCloud2(90, { sx: 0.11, sy: 0.05, angle: 0.75, m: [0.18, 0.36] }, r),
    ...gaussCloud2(70, { sx: 0.09, sy: 0.07, angle: -0.5, m: [0.47, 0.5] }, r),
    ...gaussCloud2(60, { sx: 0.1, sy: 0.045, angle: 0.6, m: [0.8, 0.66] }, r),
  ];
}
export const GEYSER_START = [[2, 55], [4.5, 80]];
export const THREE_START = [[0.2, 0.35], [0.5, 0.5], [0.8, 0.65]];

// Student-t density with location 0, scale s and nu degrees of freedom (nu = 1 is the Cauchy).
export function studentT(x, nu, s = 1) {
  const lg = (z) => { // log-gamma by Lanczos
    const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lg(1 - z);
    z -= 1; let a = c[0]; const t = z + g + 0.5;
    for (let i = 1; i < 9; i++) a += c[i] / (z + i);
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a);
  };
  return Math.exp(lg((nu + 1) / 2) - lg(nu / 2) - 0.5 * Math.log(nu * Math.PI) - Math.log(s) - ((nu + 1) / 2) * Math.log(1 + (x * x) / (nu * s * s)));
}

/* ---- Note 23: self-supervised learning ---- */

/* Four images, each described by three numbers: two that say what is in the picture and one,
   the exposure, that an augmentation changes freely. Every image appears as `per` augmented views
   with a random exposure in [-1.5, 1.5] and a little jitter on the content. */
export const SSL_CONTENT = [[0.9, 0.35], [-0.3, 0.95], [-0.9, -0.35], [0.3, -0.95]];
export function sslViews(per = 3, rand = rng(23), jit = 0.2) {
  const out = [];
  SSL_CONTENT.forEach((c, img) => {
    for (let v = 0; v < per; v++) {
      out.push({ img, x: [c[0] + jit * gauss(rand), c[1] + jit * gauss(rand), 3 * rand() - 1.5] });
    }
  });
  return out;
}

// z = W x for a 2 x 3 encoder W given as two rows.
export const sslEncode = (W, x) => [
  W[0][0] * x[0] + W[0][1] * x[1] + W[0][2] * x[2],
  W[1][0] * x[0] + W[1][1] * x[1] + W[1][2] * x[2],
];

/* The two contrastive losses on every pair of views. Similar pairs (two views of one image) pay
   D^2; dissimilar pairs pay max(0, m - D)^2. Each is averaged over its own pairs. */
export function sslLosses(W, views, margin = 1) {
  const Z = views.map((v) => sslEncode(W, v.x));
  let ls = 0, ld = 0, ns = 0, nd = 0;
  for (let i = 0; i < views.length; i++) {
    for (let j = i + 1; j < views.length; j++) {
      const D = Math.hypot(Z[i][0] - Z[j][0], Z[i][1] - Z[j][1]);
      if (views[i].img === views[j].img) { ls += D * D; ns++; } else { ld += Math.max(0, margin - D) ** 2; nd++; }
    }
  }
  return { sim: ls / ns, dsim: ld / nd };
}

/* Full-batch gradient descent on L_sim alone (push = false) or on L_sim + L_dsim. Records, at each
   step, W, both losses, the spread of the embeddings (mean distance from their centroid) and the
   length of W's exposure column. */
export function trainSiamese(views, { steps = 300, lr = 0.3, push = true, margin = 1, W0 } = {}) {
  let W = (W0 || [[0.55, 0.15, 0.6], [-0.1, 0.5, -0.55]]).map((r) => r.slice());
  const hist = [];
  const pairs = [];
  for (let i = 0; i < views.length; i++) for (let j = i + 1; j < views.length; j++) {
    pairs.push({ u: views[i].x.map((t, k) => t - views[j].x[k]), same: views[i].img === views[j].img });
  }
  const ns = pairs.filter((p) => p.same).length, nd = pairs.length - ns;
  for (let s = 0; s <= steps; s++) {
    const Z = views.map((v) => sslEncode(W, v.x));
    const c = [Z.reduce((t, z) => t + z[0], 0) / Z.length, Z.reduce((t, z) => t + z[1], 0) / Z.length];
    const spread = Z.reduce((t, z) => t + Math.hypot(z[0] - c[0], z[1] - c[1]), 0) / Z.length;
    const L = sslLosses(W, views, margin);
    hist.push({ W: W.map((r) => r.slice()), sim: L.sim, dsim: L.dsim, spread, expo: Math.hypot(W[0][2], W[1][2]) });
    if (s === steps) break;
    const G = [[0, 0, 0], [0, 0, 0]];
    for (const p of pairs) {
      const d = sslEncode(W, p.u), D = Math.hypot(d[0], d[1]);
      let f;
      if (p.same) f = 2 / ns; // d(D^2)/dW = 2 d u^T
      else if (push && D < margin && D > 1e-12) f = (-2 * (margin - D) / D) / nd; // d((m-D)^2)/dW
      else continue;
      for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) G[r][k] += f * d[r] * p.u[k];
    }
    W = W.map((row, r) => row.map((w, k) => w - lr * G[r][k]));
  }
  return hist;
}

/* InfoNCE for one view: the softmax over its 2N - 1 candidates of sim / tau. Returns the
   probability of each candidate (the positive first) and the loss -log p(positive). The gradient
   of the loss with respect to a negative's similarity is p_k / tau, so p_k is the share of the
   push that negative receives. */
export function infonce(simPos, simNegs, tau) {
  const s = [simPos, ...simNegs].map((v) => v / tau);
  const m = Math.max(...s), e = s.map((v) => Math.exp(v - m)), Z = e.reduce((a, b) => a + b, 0);
  const p = e.map((v) => v / Z);
  return { p, loss: -Math.log(p[0]) };
}
