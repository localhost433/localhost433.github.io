---
title: "6 - Overfitting, Validation & Bias-Variance"
date: "2026-09-22"
---

## Does a better fit always predict better?

The lecture's first picture: the target is a **2nd-degree** polynomial, five noisy
points are drawn from it, and a **4th-degree** polynomial is fitted to them. A quartic has
five coefficients, so with five points the design matrix is square and the fit
interpolates: $E_{\text{in}} = 0$ exactly, whatever the noise was. Between the points the
curve swings far from the parabola.

That is **overfitting**: fitting the data more than the data can support. Past some
point a better fit to the sample stops predicting a lower $E_{\text{out}}$, and can
predict a higher one. It happens when the model is more complex than the problem needs.

Two experiments from *Learning from Data* (LFD) each fit a 2nd-order and a 10th-order polynomial
to the same small sample ($\mathbb H_q$ is the set of polynomials of order up to $q$):

| Target | Fit | $E_{\text{in}}$ | $E_{\text{out}}$ |
|---|---|---|---|
| 10th-order polynomial **+ noise** | 2nd order | 0.050 | 0.127 |
| | 10th order | 0.034 | **9.00** |
| 50th-order polynomial, **no noise** | 2nd order | 0.029 | 0.120 |
| | 10th order | $10^{-5}$ | **7680** |

In the top half the target $f$ is itself a 10th-order polynomial, so $\mathbb H_{10}$ contains
$f$ and $\mathbb H_2$ does not. Which would you expect to win? In the bottom half there
is no noise at all. Does the 10th-order fit still have anything to chase?

<details>
<summary><b>Answer</b></summary>

- **Top half.** The simpler $\mathbb H_2$ wins, and $\mathbb H_{10}$ loses badly even though
  it contains $f$. Containing the target is no help when the sample is too small to find it.
- **Bottom half.** The 10th-order fit overfits catastrophically with no noise. From
  $\mathbb H_{10}$'s point of view, whatever part of a 50th-order target it cannot represent
  is indistinguishable from noise: the fit chases it exactly as it would chase random
  error. LFD calls this *deterministic noise*. The lecture shows the effect without naming
  it.


</details>

### What makes overfitting worse

The lecture summarizes the causes in a table:

| Increase this | Overfitting |
|---|---|
| Number of data points $N$ | goes **down** |
| Noise in the data | goes **up** |
| Target complexity | goes **up** |

The third row is the deterministic noise from the bottom half of the experiment table.

Here is the same experiment with the three rows on sliders ($Q_f$ is the order of the target polynomial). The bar counts, over 250
fresh targets and samples, how often the degree-10 fit ends up worse than the degree-2 fit. It opens on a
guess about the first row; after that, press each of the two experiment buttons and drag one slider at a time.

```artifact src=demos/overfitting-causes.jsx
```

Up to $Q_f = 10$, $\mathbb H_{10}$ contains the target, and with the noise at zero the
degree-10 fit almost never loses (0 or 1 draws in 250 at $N = 15$, depending on the seed). The "target complexity" row is about targets *beyond*
what the bigger model can represent: there, turning up $Q_f$ with no noise at all still makes things worse.

The first row is L4's Hoeffding story, and the second is L5's noisy targets. The third
looks like it contradicts L4 (resolved at the end of the note).

## Regularization: penalizing complexity directly

Ridge again, now written the LFD way:

$$
\operatorname{RSS}(\lambda) = (y - Xw)^{\mathsf T}(y - Xw) + \frac{\lambda}{N}\ w^{\mathsf T}w
= E_{\text{in}}(w) + \frac{\lambda}{N}\ w^{\mathsf T}w .
$$

The lecture calls it **weight decay**.

The lecture refits the five-point example above with $\lambda = 0,\ 0.0001,\ 0.01,\ 1$: the
wild quartic at $\lambda = 0$, a near-perfect parabola already at $\lambda = 0.0001$, and a curve
too flat to follow the data by $\lambda = 1$. The fix takes *little* regularization. L5's
[coefficient paths](note.html?course=CSCI-UA-473&note=05-linear-regression) show the same
knob from the coefficients' side.

Penalizing weights helps because of the bound behind everything so far, which has the shape

$$
E_{\text{out}}(h) \le E_{\text{in}}(h) + \Omega(\mathbb H) \qquad \text{for all } h \in \mathbb H,
$$

a generalization bound, which the lecture attributes to VC theory. L4's finite-$\mathbb H$
Hoeffding bound is an instance: with probability at least $1-\delta$,
$\Omega = \sqrt{\frac{1}{2N}\ln\frac{2M}{\delta}}$. The penalty belongs to the whole set,
not to any one hypothesis. Regularization replaces it with a measure $\Omega(h)$ of the
complexity of an *individual* hypothesis and minimizes $E_{\text{in}}(h) + \Omega(h)$.
Pushing every chosen $h$ toward low complexity shrinks the part of $\mathbb H$ that
learning actually visits, which is what lowers the effective complexity of the set.

The lecture is candid that choosing $\Omega(h)$ is as much art as science. [Note 00](note.html?course=CSCI-UA-473&note=00)'s regularized ERM objective is this
construction written in general form.

> **Beyond the lecture.** The lecture writes the two lines above as equal. That is an error in
> the factor of $N$: they agree only
> if $E_{\text{in}}(w) = \frac1N (y - Xw)^{\mathsf T}(y - Xw)$ (LFD's definition), so the first
> line should carry a $\frac1N$ on the residual term. Corrected, the objective is L5's
> $\operatorname{RSS} + \lambda w^{\mathsf T}w$ divided by $N$: same minimizer, same $\lambda$.
> Read literally, the first line makes this lecture's $\lambda$ $N$ times L5's. State the
> convention in quiz answers.

## Regularization or validation?

For any hypothesis,

$$
E_{\text{out}}(h) = E_{\text{in}}(h) + \text{overfit penalty}.
$$

This is a definition, not a theorem: the penalty is whatever makes the equation hold. The
two tools attack it from opposite ends:

| Tool | What it estimates |
|---|---|
| **Regularization** | the penalty term, via a stand-in $\Omega(h)$ |
| **Validation** | the left-hand side, $E_{\text{out}}(h)$, directly |

The picture for validation is L4's three-way split: $D_{\text{train}}$,
$D_{\text{val}}$, $D_{\text{test}}$. L4 gave the rules; this lecture asks what the validation error estimates, and how well.

## Validation: how good is the estimate?

Carve out $D_{\text{val}}$ with $K$ of the $N$ examples, train on the remaining $N-K$, and
call the result $g^-$ (the minus is for "trained on less than all of $D$"). Then

$$
E_{\text{val}}(g^-) = \frac1K \sum_{x_n \in D_{\text{val}}} e\big(g^-(x_n),\  y_n\big).
$$

**The mean.** Average over the draw of the validation set:

$$
\mathbb E_{D_{\text{val}}}\big[E_{\text{val}}(g^-)\big]
= \frac1K \sum_{x_n \in D_{\text{val}}} \mathbb E_{D_{\text{val}}}\big[e(g^-(x_n), y_n)\big]
= \frac1K \sum_{x_n \in D_{\text{val}}} E_{\text{out}}(g^-)
= E_{\text{out}}(g^-).
$$

So $E_{\text{val}}(g^-)$ is an **unbiased** estimate of $E_{\text{out}}(g^-)$. The middle
equality is the one that uses something: each $(x_n, y_n)$ is a fresh draw that $g^-$ never
saw, so the expected error on it is by definition $E_{\text{out}}(g^-)$. If $g^-$ had been
trained on even one validation point, that step would fail for that point.

This is L4's one-bin situation: $g^-$ is fixed before $D_{\text{val}}$ is looked at, so
checking it is *verification*, and Hoeffding applies without a union bound (with 0-1 error,
and $K$ in place of $N$).

**The variance.** With the $K$ validation points independent,

$$
\operatorname{Var}\big[E_{\text{val}}(g^-)\big]
= \frac{1}{K^2}\sum_{x_n \in D_{\text{val}}} \operatorname{Var}\big[e(g^-(x_n), y_n)\big]
= \frac{\sigma^2(g^-)}{K},
$$

where $\sigma^2(g^-)$ is the variance of the pointwise error. The lecture sums the variances
without comment; that step is where independence is used. So

$$
E_{\text{out}}(g^-) \le E_{\text{val}}(g^-) + O\left(\frac{\sigma(g^-)}{\sqrt K}\right).
$$

> **Beyond the lecture.** Read this as a *high-probability* statement. The lecture writes a bare $\le$, but the variance
> gives you Chebyshev: the chance that $E_{\text{val}}$ misses by more than $t\ \sigma/\sqrt K$
> is at most $1/t^2$. What counts is the dependence on $K$: quadrupling the validation set halves the error bar.

### Why not make $K$ as large as possible?

Because $K$ comes out of $N$: a large $K$ leaves little for $D_{\text{train}}$, and
$g^-$ gets worse. The LFD figure plots expected $E_{\text{val}}$ against $K$ with a band
showing its spread. Here it is rebuilt from fits: forty noisy sine points per dataset, a cubic
trained on $N - K$ and validated on $K$, a thousand datasets at every $K$. It adds two
curves the original leaves out: the mean of $E_{\text{out}}(g^-)$, which lies on top of
the mean of $E_{\text{val}}(g^-)$ because the estimate is unbiased, and
$E_{\text{out}}(g)$ after folding back, flat because it never depended on $K$. Guess
the left end of the band, then walk $K$ from 1 to 30.

```artifact src=demos/validation-size.jsx
```

The two failure modes are at opposite ends:

| $K$ | What goes wrong |
|---|---|
| small | $E_{\text{val}}$ is an average of few terms: an honest estimate, but a noisy one (wide band on the left) |
| large | $g^-$ was trained on few points, so it is a poor hypothesis: the curve rises, and the band widens again because $g^-$ itself now varies a lot from sample to sample |

**Rule of thumb:** 20% of $D$ for validation, 80% for training.

Read the band, not the curve. With the default datasets, the standard deviation of
$E_{\text{val}}$ at $K = 1$ is 0.15, larger than the mean of 0.105. By $K = 8$ (the 20% rule)
it is down to 0.06, and $g^-$ is still nearly as good as $g$ (0.111 against 0.107). Past
$K \approx 20$ both curves climb and the band opens up again: a precise estimate of a bad
hypothesis. At the far right the mean climbs out of the band, because a few datasets whose $g^-$
went wild drag the average up. That is $\sigma(g^-)$ in the variance bound getting large.

### Fold back in

The tradeoff can be partly sidestepped:

1. Split $D$ into $D_{\text{train}}$ and $D_{\text{val}}$.
2. Train on $D_{\text{train}}$, and pick the hyperparameters whose $g^-$ has the best
   $E_{\text{val}}(g^-)$.
3. Fold the $K$ validation examples back in, recovering all of $D$.
4. Retrain on $D$ with those hyperparameters **fixed**, giving the final $g$.

You ship $g$ and report $E_{\text{val}}(g^-)$. The report is an unbiased estimate for
$g^-$, not for $g$. It carries over to $g$ under the *learning-curve* assumption that
training on more data does not make $E_{\text{out}}$ worse in expectation. If
$E_{\text{out}}(g) \le E_{\text{out}}(g^-)$, the reported number is, if anything,
pessimistic about what you shipped. That is the sense in which the lecture says the tradeoff
is sidestepped without giving up the guarantee: it survives, in the direction that is safe.

### Model selection

Take $M$ hypothesis sets $\mathbb H_1, \dots, \mathbb H_M$. Train each on $D_{\text{train}}$
to get $g_m^-$, compute every $E_{\text{val}}(g_m^-)$, pick the best $\mathbb H_{m^{\ast}}$,
and retrain it on $D$.

The lecture says the validation set can be reused this way with the guarantee intact. That
needs one qualification. Picking the smallest of $M$ validation errors is L4's $M$-bins
problem one level up: the winner's $E_{\text{val}}$ is the best-looking of $M$ noisy
estimates, so it is **optimistic**. The guarantee weakens with the number of candidates, roughly as

$$
E_{\text{out}}(g_{m^{\ast}}^-) \le E_{\text{val}}(g_{m^{\ast}}^-) + O\left(\sqrt{\frac{\ln M}{K}}\right).
$$

The weakening is only logarithmic, which is why choosing among a handful of degrees or
$\lambda$ values costs little. It is also why the test set has to stay out of this loop:
once $D_{\text{val}}$ has been used to *choose*, its error is no longer an unbiased
estimate of the winner's $E_{\text{out}}$, and only an untouched set can supply one.

$M$ here counts **models**, as it counted hypotheses in L4. In the
polynomial demos $M$ is a **degree**. Neither is related to the $\mathbb H_0$, $\mathbb H_1$ subscripts of the $\sin(\pi x)$ example below.

## Cross-validation: validating without losing training data

The choice of $K$ is a push-pull between two approximations in the chain

$$
E_{\text{out}}(g) \quad\approx\quad E_{\text{out}}(g^-) \quad\approx\quad E_{\text{val}}(g^-).
$$

The first $\approx$ wants $D_{\text{train}}$ large, so $K$ small. The second wants
$D_{\text{val}}$ large, so $K$ large. Cross-validation stops choosing between them.

**Leave-one-out.** Take $K = 1$, but do it $N$ times. For each $j$, train on $D$ minus
$(x_j, y_j)$ to get $g_j^-$, and score it on the point you left out:

$$
e_j = e\big(g_j^-(x_j),\  y_j\big),
\qquad
E_{\text{cv}} = \frac1N \sum_{j=1}^{N} e_j .
$$

Every training set has $N-1$ points, so the first $\approx$ is nearly exact, and the
average is over $N$ terms rather than one. Each $e_j$ is an unbiased estimate of
$E_{\text{out}}(g_j^-)$, so $E_{\text{cv}}$ is an unbiased estimate of the expected
$E_{\text{out}}$ of a model trained on $N-1$ points. The $e_j$ are not independent (any two
training sets share $N-2$ points), so $\sigma^2/N$ is the wrong variance. Still, an average of
$N$ correlated errors is far steadier than one held-out point. The price is $N$ trainings.

**K-fold.** The affordable approximation. Split $D$ into $K$ equal parts. In
phase $j$, part $j$ is the validation set and the other $K-1$ parts are the training set.
Train, record $E_{\text{val}}^{j}$, and average:

$$
E_{\text{kcv}} = \frac1K \sum_{j=1}^{K} E_{\text{val}}^{j}.
$$

Every point is validated exactly once. Leave-one-out is the special case $K = N$; K-fold
costs $K$ trainings instead of $N$. (The figure below draws $K = 5$; the lecture's example uses ten parts.)

**Model selection with CV.** This is the procedure L5 could not supply for
choosing $\lambda$:

1. Define $M$ candidate models by varying the knob: $(\mathbb H, \lambda_1), \dots, (\mathbb H, \lambda_M)$.
2. For each, run cross-validation to get $E_{\text{cv}}$.
3. Pick the $\lambda^{\ast}$ with the smallest $E_{\text{cv}}$.
4. Train $(\mathbb H, \lambda^{\ast})$ on the entire $D$ to get the final hypothesis.

The whole procedure, from the phases to the shipped hypothesis:

```artifact src=demos/cv-folds.jsx static math
```

The same loop chooses a polynomial degree or a feature subset. L4's
[measured U-curve](note.html?course=CSCI-UA-473&note=04-feasibility-of-learning) is what one
validation set gives; CV replaces that one noisy curve with the average of $K$ of them.

$K$ changes meaning across the note:

| Where | $K$ is |
|---|---|
| Validation (above) | the **size** of $D_{\text{val}}$ |
| K-fold and model selection with CV | the **number of folds** (each has $N/K$ points) |
| Bias-variance, simulated datasets | the number of simulated datasets |

## Bias and variance

Regularization gave a knob on complexity, and validation a way to set it. The
knob balances lowering $E_{\text{in}}$ (training) against bounding the
$E_{\text{in}}$-$E_{\text{out}}$ gap (generalization). Both tools assume $\mathbb H$ has
already been chosen and say nothing about $\mathbb H$ itself.

Restated, the tension is that a complex $\mathbb H$ has a better chance of
approximating $f$ *in-sample* and a simple one has a better chance of generalizing
*out-of-sample*. Bias-variance splits $E_{\text{out}}$ into two terms, one for each:

- how well $\mathbb H$ can approximate $f$ at all, and
- how well you can home in on a good $h \in \mathbb H$ given the particular $D$ you got.

There are three ways to measure the complexity of $\mathbb H$, each for a different
setting:

| Tool | Setting |
|---|---|
| Hoeffding with the union bound ($M$) | finite, discrete $\mathbb H$ |
| VC dimension | continuous $\mathbb H$, discrete outputs (classification) |
| **Bias-variance** | continuous $\mathbb H$, real-valued outputs (regression), **squared error only** |

VC dimension is named here and not developed in the course so far.

### The derivation: splitting the error in two

In words: **var** is how much your fit wobbles from one dataset to
the next, and **bias** is how far off the *average* fit is. The derivation shows that
expected error is exactly their sum. First make the dependence on the dataset explicit: write
$g^{(D)}$ for the hypothesis learned from $D$. For one dataset, with squared error and a
deterministic target,

$$
E_{\text{out}}\big(g^{(D)}\big) = \mathbb E_x\Big[\big(g^{(D)}(x) - f(x)\big)^2\Big].
$$

That number depends on the draw, so average it over datasets. The integrand is
non-negative, so the two expectations can be swapped:

$$
\mathbb E_D\Big[E_{\text{out}}\big(g^{(D)}\big)\Big]
= \mathbb E_x\Big[\mathbb E_D\big[(g^{(D)}(x) - f(x))^2\big]\Big]
= \mathbb E_x\Big[\mathbb E_D\big[g^{(D)}(x)^2\big] - 2\ \mathbb E_D\big[g^{(D)}(x)\big]f(x) + f(x)^2\Big].
$$

The middle expectation gets a name, the **average hypothesis**:

$$
\bar g(x) = \mathbb E_D\big[g^{(D)}(x)\big] \approx \frac1K \sum_{k=1}^{K} g^{(D_k)}(x),
$$

the pointwise average of the hypotheses learned from many independent datasets
$D_1, \dots, D_K$. You only ever get one $D$, so this is a thought experiment. Substitute, then
add and subtract $\bar g(x)^2$,

$$
\mathbb E_D\Big[E_{\text{out}}\big(g^{(D)}\big)\Big]
= \mathbb E_x\Big[\mathbb E_D\big[g^{(D)}(x)^2\big] - \bar g(x)^2 + \bar g(x)^2 - 2\ \bar g(x) f(x) + f(x)^2\Big],
$$

and regroup into two pieces:

$$
\mathbb E_D\Big[E_{\text{out}}\big(g^{(D)}\big)\Big]
= \mathbb E_x\Big[\underset{\operatorname{var}(x)}{\underbrace{\mathbb E_D\big[(g^{(D)}(x) - \bar g(x))^2\big]}} +
\underset{\operatorname{bias}(x)}{\underbrace{\big(\bar g(x) - f(x)\big)^2}}\Big].
$$

The first piece is the variance identity
$\mathbb E[Z^2] - (\mathbb E Z)^2 = \mathbb E[(Z - \mathbb E Z)^2]$ with $Z = g^{(D)}(x)$; the second is a
perfect square. So

$$
\mathbb E_D\Big[E_{\text{out}}\big(g^{(D)}\big)\Big]
= \mathbb E_x\big[\operatorname{bias}(x) + \operatorname{var}(x)\big]
= \textbf{bias} + \textbf{var}.
$$

| Term | Measures |
|---|---|
| **var** | how far the hypothesis learned from *your* $D$ strays from the average hypothesis $\bar g$ |
| **bias** | how far the average hypothesis strays from the target: how far the learning model is biased away from $f$ |

> **Beyond the lecture.** Three points where the lecture's conventions differ from other sources:
>
> 1. **The lecture's bias is already squared.** $\operatorname{bias}(x) = (\bar g(x) - f(x))^2$.
>    *The Elements of Statistical Learning* (ESL), most other texts, and the demo below call the same quantity $\text{bias}^2$. Same
>    number, different name.
> 2. **There is no noise term**, because the target here is deterministic, $y = f(x)$. With
>    L5's noisy targets, $y = f(x) + \varepsilon$ where $\mathbb E[\varepsilon] = 0$,
>    $\operatorname{Var}(\varepsilon) = \sigma^2$, and $\varepsilon$ is independent of the
>    training data. Expanding $(g - f - \varepsilon)^2$ leaves a cross term with zero
>    expectation and one extra term, $\sigma^2$:
>    $\mathbb E_D[E_{\text{out}}] = \textbf{bias} + \textbf{var} + \sigma^2$. That $\sigma^2$
>    is the floor no choice of $\mathbb H$ gets under.
> 3. **Variance does not need noise.** The $\sin(\pi x)$ example below is noiseless, and its variance
>    still reaches 1.68. The spread comes from *which $x$'s* were drawn, not only from what
>    noise landed on them.

### The picture

ESL plots prediction error against model complexity. Training error
falls monotonically. Test error falls, then rises. The left end is labeled **high bias, low
variance** and the right end **low bias, high variance**. It is the same U as L4's
complexity-versus-error curve, now with its two sides named.

Here is that picture, measured, with the mechanism beside it. Set $M$ to 1
and then to 9, and compare how much the forty fits disagree with each other and how far their
average sits from the dashed target.

```artifact src=demos/bias-variance.jsx
```

The left panel is forty
datasets from the same noisy sine, a degree-$M$ fit to each, and their average $\bar g$ in
bold. One of the forty is drawn solid, with its own ten points, so $E_{\text{in}}$ is
something you can see. The right panel repeats the experiment at every degree and plots
training error $E_{\text{in}}$ and test error
$E_{\text{out}} = \textbf{bias} + \textbf{var} + \sigma^2$, with the two terms dashed
underneath. The shading marks where each failure dominates.

Similar test error can hide opposite problems, so use these two signatures as a diagnostic. **High bias:** $E_{\text{in}}$ is high
and close to $E_{\text{out}}$; the fits agree with each other and are wrong together.
More data does not help, but a bigger $\mathbb H$ (or less regularization) does.
**High variance:** $E_{\text{in}}$ is low, often below the noise floor $\sigma^2$, which
means the fit is reproducing noise, and the gap to $E_{\text{out}}$ is large; the fits
disagree with each other. More data, regularization, or a smaller $\mathbb H$ help. In
the figure, $M = 1$ and $M = 7$ have test errors of about 0.25 and 0.19, and they fail in
these two opposite ways.

The minimum of $\textbf{bias} + \textbf{var}$ is where the two
**slopes cancel**, with bias falling exactly as fast as variance rises. It is not in
general where the curves cross. A counterexample: if
$\operatorname{bias}(M) = 1/M^2$ and $\operatorname{var}(M) = M/8$, the curves cross at
$M = 2$, where the sum is $0.5$, but the sum keeps falling to about $0.47$ at
$M = 16^{1/3} \approx 2.52$.

One difference from the lecture's $\mathbb E_D$: this demo keeps the ten $x$ positions fixed
and redraws only the noise, so its variance is entirely noise-driven. Redrawing the $x$'s
too sends the high-degree variances past $10^3$, which a forty-sample average cannot
display. The lecture's own example, next, is the other extreme: random $x$'s, no noise.

## Which is better with two points: a constant or a line?

The target is $f(x) = \sin(\pi x)$ on $[-1, 1]$, with no noise, and $x$ drawn
uniformly (LFD's setting; the lecture leaves $P(x)$ implicit). You get **two** training
examples. Two candidate hypothesis sets:

$$
\mathbb H_0:\ h(x) = b,
\qquad
\mathbb H_1:\ h(x) = ax + b.
$$

**With unlimited data**, each set's best member:

| | Best hypothesis | $E_{\text{out}}$ |
|---|---|---|
| $\mathbb H_0$ | $b = 0$ | $\mathbb E[\sin^2(\pi x)] = 0.50$ |
| $\mathbb H_1$ | $a = 3/\pi \approx 0.955$, $b = 0$ | $\tfrac12 - \tfrac{3}{\pi^2} \approx 0.20$ |

(The line comes from least squares against the whole function:
$a = \mathbb E[x\sin(\pi x)]/\mathbb E[x^2] = (1/\pi)/(1/3)$.) On approximation alone,
$\mathbb H_1$ wins easily. With only two points, which would you pick?

<details>
<summary><b>Answer</b></summary>

$\mathbb H_0$ wins, by a wide margin:

| | bias | var | $\mathbb E_D[E_{\text{out}}]$ |
|---|---|---|---|
| $\mathbb H_0$ | 0.50 | 0.25 | **0.75** |
| $\mathbb H_1$ | 0.21 | 1.69 | 1.90 |

The lecture's closing banner: "Match the model complexity to
the data resources and not the target complexity."

</details>

The next figure repeats the experiment over many datasets, one canvas per hypothesis set, with $N$ on a
slider. At $N = 2$ compare how wide the two bands are, then raise $N$ and watch the $\mathbb H_1$ band collapse:

```artifact src=demos/h0-vs-h1.jsx
```

With two points, $\mathbb H_0$ fits the average of the two $y$'s, and
$\mathbb H_1$ fits the line through both points. Repeat over many datasets.
$\mathbb H_0$'s horizontal lines cluster in a narrow band around $\bar g \approx 0$.
$\mathbb H_1$'s lines fan out across the whole panel, and its $\bar g$ is a tilted line
inside a very wide band. The spread does not come from steep lines. A line through two points of
the curve has slope $f'(\xi) = \pi\cos(\pi\xi)$ for some $\xi$ between them, by the mean
value theorem, so no fitted slope exceeds $\pi$. What makes the variance large is a slope
of up to $\pi$ carried across an interval of width 2, far from the two points that fixed
it.

For $\mathbb H_1$, numerical integration over the two $x$'s gives bias
0.207 and variance 1.676, so the lecture's 1.69 is a simulation estimate running slightly
high; the verdict does not change. $\mathbb H_0$'s numbers are exact by hand:
$\bar g = \mathbb E[b] = 0$, so bias $= \mathbb E[\sin^2(\pi x)] = \tfrac12$; and $b$ is the
mean of $N$ values each with variance $\tfrac12$, so var $= \tfrac{1}{2N}$.

Two details from the tables:

- $\mathbb H_1$'s bias (0.21) is *not* its best-in-class error (0.20). $\bar g$ is the
  average of what learning produces, not the best line in the set, and the two need not
  coincide.
- **The winner depends on $N$** (the slider above). The table was computed for this note,
  not taken from the lecture. The $\mathbb H_0$ column is exact, $\tfrac12 + \tfrac{1}{2N}$;
  the $\mathbb H_1$ column is simulated (two million datasets at small $N$), with bias near 0.20 throughout.

| $N$ | $\mathbb H_0$: $\mathbb E_D[E_{\text{out}}]$ | $\mathbb H_1$: $\mathbb E_D[E_{\text{out}}]$ | Winner |
|---|---|---|---|
| 2 | 0.750 | 1.88 | $\mathbb H_0$ |
| 3 | 0.667 | 0.91 | $\mathbb H_0$ |
| 4 | 0.625 | 0.55 | $\mathbb H_1$ |
| 10 | 0.550 | 0.26 | $\mathbb H_1$ |
| 20 | 0.525 | 0.22 | $\mathbb H_1$ |

Bias hardly moves with $N$; variance is what falls. $\mathbb H_1$ takes over at $N = 4$,
without anything changing about $f$.

### Does a harder target need a bigger model?

L4 said a more complex $f$ forces a more complex $\mathbb H$. This lecture says
target complexity makes overfitting *worse* (the third row of the causes table), and the banner says to match the
model to the data, not the target. These are not in conflict. Both describe where the
minimum of $\textbf{bias} + \textbf{var}$ sits, and that minimum depends on $f$ *and* on
$N$:

- A harder $f$ raises the bias of a small $\mathbb H$, which pushes the best choice toward
  bigger sets. That is L4's statement.
- A small $N$ raises the variance of a big $\mathbb H$, which pushes the best choice back
  toward smaller ones. That is this lecture's statement, and at $N = 2$ it wins by a wide margin.
- That third row is a claim about a *fixed* $\mathbb H$. The part of a harder target
  that $\mathbb H$ cannot represent acts like noise, so the same fit overfits more. It
  does not say which $\mathbb H$ to switch to.

L4's schematic drew its complexity penalty at one fixed $N$, which hid the second bullet.

## Practice

Questions on overfitting, ridge, validation and cross-validation, telling high bias from high variance, and the $\sin(\pi x)$ example.

```artifact src=demos/practice-06.jsx math
```

---

> **About this note.** Driving $E_{\text{in}}$ to zero is not the goal; a low $E_{\text{out}}$ is. Even
> the linear hypothesis set overfits once the features are expanded with higher-order terms.
> [L4](note.html?course=CSCI-UA-473&note=04-feasibility-of-learning)'s Hoeffding bound says the
> gap closes as $N$ grows and $M$ shrinks, and L5's ridge and lasso shrink the effective $M$.
> This lecture adds the new tool, validation, in three parts: overfitting and its causes;
> regularization, validation and cross-validation; and the bias and variance of a hypothesis space.
>
> Nearly all of the lecture is adapted from *Learning from Data* (LFD; Abu-Mostafa, Magdon-Ismail and
> Lin), plus one figure from *Elements of Statistical Learning* (ESL). Where this lecture and
> [L5](note.html?course=CSCI-UA-473&note=05-linear-regression) disagree on notation, the
> two source books are usually why.
>
> Note 05 previewed this lecture before the lecture was given. The lecture differs in four ways:
>
> - **Vocabulary.** The lecture says **bias** for the preview's $\text{bias}^2$. Same quantity.
> - **Noise.** The preview wrote $E_{\text{out}} = \text{bias}^2 + \text{variance} + \sigma^2$;
>   the lecture's derivation is noiseless. Both are right, for different targets.
> - **The minimum.** The preview said it sits where the curves cross. That was wrong: it
>   is where the slopes cancel.
> - **New in the lecture:** validation as an estimator (mean and variance), fold back, the
>   $\ln M$ cost of model selection, and the $\sin(\pi x)$ example, which carries the lecture's conclusion.
>
> Next up: quiz 1 on 09/24, then on 09/29 linear models for classification (logistic
> regression, and loss functions for binary and multi-class problems). Cross-entropy from
> [L4](note.html?course=CSCI-UA-473&note=04-feasibility-of-learning)'s loss table is about
> to become the main loss rather than a table entry.
