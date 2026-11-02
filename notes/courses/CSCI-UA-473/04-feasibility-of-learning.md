---
title: "4 - Feasibility of Learning: Hoeffding & Error Measures"
date: "2026-09-15"
---

## Does fitting the training data tell us anything about new data?

The lecture opens by recapping [L3](note.html?course=CSCI-UA-473&note=03-components-of-learning)
and adding an **unseen data point** next to the learned PLA boundary, under the question *what
are the guarantees that the learned decision boundary will generalize to new unseen data?*
The rest of the lecture answers it.

Start with the worst case. Let $f : \mathcal X \to \mathcal Y$ be a Boolean
target function on three Boolean variables, so $\mathcal X = \{0,1\}^3$ has exactly 8 points
and $\mathcal Y = \{0,1\}$. The training set is 5 of them:

$$
D_{\text{Tr}} = \{([000],0),\; ([001],1),\; ([010],1),\; ([011],0),\; ([100],1)\}.
$$

The remaining three inputs ($101$, $110$, $111$) are unseen. Take $\mathbb H$ to be
**all** Boolean functions on three Boolean variables. How many hypotheses are there, how many
of them agree with $D_{\text{Tr}}$, and what do they say about the three unseen inputs?

<details>
<summary><b>Answer</b></summary>

| Quantity | Value | Why |
|---|---|---|
| $\lvert\mathbb H\rvert$ | $2^{2^3} = 256$ | one bit of output per each of the 8 inputs |
| Consistent with $D_{\text{Tr}}$ | $2^3 = 8$ | the 5 seen outputs are pinned; the 3 unseen ones are free |

The eight survivors agree perfectly on everything seen and **completely disagree with each
other** on everything unseen.

</details>

The consequence, as the lecture states it:

> No matter what hypothesis space or the function within it you choose based on its
> performance on $D_{\text{Tr}}$, it makes no difference whatsoever as far as the
> performance outside of $D_{\text{Tr}}$ is concerned. Yet, all we care about is the
> performance of the chosen hypothesis outside of $D_{\text{Tr}}$!

This proves something narrower than "learning is impossible": **with no assumptions,
the training data constrains nothing off the training set.** Every fix in the rest of the
lecture is an assumption added back. The argument is the No Free Lunch argument from
[L3](note.html?course=CSCI-UA-473&note=03-components-of-learning) with concrete numbers; its
`nfl-boolean-cube` figure draws exactly this 256-function grid.

## Is learning impossible, then?

The lecture asks whether this means learning is doomed and answers "No!", provided we make
assumptions. It lists four:

- How are the data samples drawn?
- What hypothesis set to choose from?
- What can the chosen hypothesis accomplish?
- How to find the best hypothesis?

The lecture's way out: **probability is the savior here.** What a sample can say about the
rest of a population, with no knowledge of the population, is the subject of the next section.

The price of that move, in the lecture's words (the true/false questions are built from it):

> No matter what we do, we cannot claim that we have found a function $g$ which
> **deterministically** replicates the performance of $f$. We can only give probability
> estimates: "$g$ approximates the behavior of $f$ on unseen examples with a certain
> probability, so long as the unseen examples are drawn in the same way as the seen
> examples."

Two hedges: *with a certain probability*, and *so long as drawn the same way*. Drop the
first and you claim a guarantee that does not exist; drop the second and the bound below is
false.

## Hoeffding's inequality: what a sample says about the bin

A bin holds red and blue balls, in proportions

$$
\mathbb P(\text{red}) = \mu, \qquad \mathbb P(\text{blue}) = 1 - \mu,
$$

with $\mu$ **fixed but unknown**. Draw a ball at random, record its color, replace it,
repeat $N$ times. Let $\nu$ be the fraction of red balls in the sample. We know $\nu$; we
want $\mu$.

Three scenarios:

| Sample | Possible? | Likely? |
|---|---|---|
| all red, $\nu = 1$ | yes | highly unlikely |
| all blue, $\nu = 0$ | yes | highly unlikely |
| sample proportions resemble bin proportions | yes | highly likely |

How unlikely is "unlikely"? The figure below draws 500 samples of 100 balls each from a single bin;
before it shows them, guess how many land more than 0.10 away from the bin's true fraction.

```artifact src=demos/hoeffding-bin.jsx
```

Formally, the **Hoeffding inequality**:

$$
\boxed{\;\mathbb P\big[\,\lvert \nu - \mu \rvert > \epsilon\,\big] \le 2e^{-2\epsilon^2 N}\;}
$$

Three readings of it:

- For large $N$, the probability that $\mu$ and $\nu$ are close is high.
- Sample size and closeness trade off through the exponent $\epsilon^2 N$: halving $\epsilon$
  costs four times the data.
- **The bound does not depend on $\mu$**, whose value we still do not know.

That last bullet is the whole trick, and the one most often mis-stated. The bound says "$\nu$
is close to $\mu$" without needing $\mu$, which is exactly learning's situation. Whether it
carries over to a learned hypothesis depends on one condition, that the hypothesis is fixed
before looking at the data. The section on verification below returns to it.

The randomness is in the **sample**, not in $\mu$. $\mu$ is a fixed number; $\nu$ is the
random variable. "$\mu$ has a 95% chance of lying near $\nu$" is a Bayesian reading, not
what this says.

In the figure above, drag $\mu$ and the bound sits still; the two presets show what the
$\epsilon^2 N$ exponent costs.

## How does the bin become learning?

The translation table, element by element:

| Bin experiment | Learning |
|---|---|
| unknown $\mu$ | unknown $f : \mathcal X \to \mathcal Y$ |
| a ball | a data point $x \in \mathcal X$ |
| the bin | the entire input space $\mathcal X$ |
| ball is **red** | $h(x) \ne f(x)$ |
| ball is **blue** | $h(x) = f(x)$ |
| the drawn sample | the training set, drawn independently from some distribution $P$ on $\mathcal X$ |
| $\nu$ | fraction of training points where $h$ differs from $f$ |

which renames the two quantities:

$$
\mu = \mathbb P[h(x) \ne f(x)] \equiv E_{\text{out}}(h)
\qquad \text{(out-of-sample error)},
$$
$$
\nu = \frac{1}{N}\sum_{i=1}^{N} \big[h(x_i) \ne f(x_i)\big] \equiv E_{\text{in}}(h)
\qquad \text{(in-sample error)}.
$$

Substituting into Hoeffding:

$$
\mathbb P\big[\,\lvert E_{\text{in}}(h) - E_{\text{out}}(h) \rvert > \epsilon\,\big]
\le 2e^{-2\epsilon^2 N},
$$

which holds under two conditions: **for a hypothesis $h$ fixed
before looking at the data**, and **so long as the data points are drawn independently
using some probability distribution $P$**.

$E_{\text{out}}$ is the error on the *whole input space*, the probability of disagreement
under $P$. It is not the test-set error and not the training error: the test set is a finite
sample used to *estimate* $E_{\text{out}}$, which you never observe.

The correspondence, picture included:

```artifact src=demos/bin-to-learning-map.jsx static math
```

## Is checking one hypothesis learning?

The bound above is for a **single, fixed** $h$. But we have a hypothesis *set*
$\mathbb H$, and the learning algorithm *chooses* from it after seeing the data. The
lecture's phrasing:

> With a single given hypothesis, it's more like "verification" than "learning".

This is the hinge of the lecture. Fixing $h$ in advance and checking it on data
is verification. Learning *selects* $g$ using $D$, so $g$ is not fixed before the data and
the theorem's condition fails. Worse, the selection searches for a hypothesis that looks
good in-sample, which is a search for a bin that came up unusually blue.

## What if there are $M$ hypotheses?

One bin per hypothesis: $M$ bins, each with its own $E_{\text{in}}(h_m)$
and $E_{\text{out}}(h_m)$. In the figure below every bin has the same $\mu$, so every
difference between bins is luck. Before raising $M$, guess how low the best-looking bin's
$\nu$ (its $E_{\text{in}}$) gets among 40 of them.

```artifact src=demos/union-bound-bins.jsx
```

We want the guarantee to cover whichever $g \in \{h_1, \dots,
h_M\} = \mathbb H$ the algorithm lands on, so the bound is paid $M$ times over (a union
bound):

$$
\boxed{\;\mathbb P\big[\,\lvert E_{\text{in}}(g) - E_{\text{out}}(g) \rvert > \epsilon\,\big]
\le 2M e^{-2\epsilon^2 N}\;}
$$

The lecture states the factor of $M$ without deriving it. The derivation is four lines, and
two of its steps are loose. That slack is why VC dimension exists.

> Write $B_m$ for the event that hypothesis $h_m$ is *bad on this sample*:
>
> $$
> B_m \;=\; \big\{\, \lvert E_{\text{in}}(h_m) - E_{\text{out}}(h_m) \rvert > \epsilon \,\big\}.
> $$
>
> The algorithm's output $g$ is one of the $h_m$, but *which* one depends on $D$, so $g$ is
> not fixed in advance and Hoeffding does not apply to it directly. What is true is that if
> $g$ is bad, then some $h_m$ is bad:
>
> $$
> \begin{aligned}
> \mathbb P\big[\,\lvert E_{\text{in}}(g) - E_{\text{out}}(g) \rvert > \epsilon \,\big]
>   &\le \mathbb P\!\left[\, \bigcup_{m=1}^{M} B_m \right]
>      && \text{the bad-}g\text{ event is contained in the union} \\[2pt]
>   &\le \sum_{m=1}^{M} \mathbb P[B_m]
>      && \text{union bound: no independence assumed} \\[2pt]
>   &\le \sum_{m=1}^{M} 2 e^{-2\epsilon^2 N}
>      && \text{Hoeffding on each } h_m,\ \text{which } \textit{is} \text{ fixed} \\[2pt]
>   &= 2M e^{-2\epsilon^2 N}.
> \end{aligned}
> $$
>
> The two loose steps are the point. The union bound assumes nothing about
> how the $B_m$ overlap, and in a real $\mathbb H$ they overlap enormously: two nearly
> identical hypotheses are bad on nearly the same samples, so the sum double-counts almost
> everything. And the containment in the first line is generous: it charges you for every
> hypothesis that *could* have been chosen, not the one that was. VC dimension is the repair
> for the first; nothing in this course repairs the second.

The lecture's annotations on this bound:

- **The bound gets loose by $M$ times.**
- $M$ can be seen as the **complexity of the hypothesis space**.
- The bound is valid **only when $\mathbb H$ is finite**.
- For infinite $\mathbb H$ (usually the case) complexity is measured by the **VC
  dimension**, a generalization of this idea.

Take $N = 1000$ and $\epsilon = 0.05$, so $2e^{-2\epsilon^2 N} = 2e^{-5}
\approx 0.013$. For one fixed $h$ that is a 1.3% chance the gap exceeds 0.05. What does the
bound say once the algorithm chooses among $M = 100$ hypotheses?

<details>
<summary><b>Answer</b></summary>

The bound becomes $100 \times 0.01348 \approx 1.35$, above 1, so it says nothing. The perceptron
has $w \in \mathbb R^d$, hence $M = \infty$ and the same vacuity; perceptrons can still
generalize; this bounding technique just ran out, and VC dimension fixes that.

</details>

## What the chain of assumptions guarantees

The lecture's recap is a chain of assumptions:

1. The goal of learning is to approximate the behavior of the unknown $f$.
2. We are given a finite set of examples respecting $f$, the training set.
3. **Assumption 1:** each example is drawn independently from the sample space under some
   probability distribution $P$, i.i.d.
4. We identify $\mathbb H$ and pick $g$ from it, wanting $g \approx f$ on unseen data.
5. **Assumption 2:** the unseen samples are drawn with the *same* $P$ as the seen ones.
6. Under these, $\mathbb P[\lvert E_{\text{in}}(g) - E_{\text{out}}(g)\rvert > \epsilon]
   \le 2Me^{-2\epsilon^2 N}$.
7. So if we can drive $E_{\text{in}}$ towards zero, we can *probabilistically* guarantee
   $E_{\text{out}}$ will not be large either: $g$ probabilistically approximates $f$.

Step 7 needs two things: *if* $E_{\text{in}}$ is small **and** the gap is small, *then*
$E_{\text{out}}$ is small. Hoeffding delivers only the gap. Nothing here makes $E_{\text{in}}$
small, which the next section separates out.

## Does a small gap mean a small error?

The lecture splits the problem into two questions, and the rest of the course is organized by them:

> 1. Can we make sure that $E_{\text{in}}(g)$ is close to $E_{\text{out}}(g)$?
> 2. Can we make $E_{\text{in}}(g)$ small enough?

**Hoeffding only addresses the first.** The second is addressed by actually choosing a
hypothesis set, running the learning algorithm, and seeing how low $E_{\text{in}}(g)$ goes.

And the two questions pull $\mathbb H$ in opposite directions:

| | Effect of a more complex $\mathbb H$ |
|---|---|
| Question 2 | a complex $\mathbb H$ lets you pick a complex $g$, raising the chance of $E_{\text{in}}(g) \approx 0$, **helps** |
| Question 1 | a complex $\mathbb H$ raises $M$, making $2Me^{-2\epsilon^2 N}$ loose, so the $E_{\text{in}}$-$E_{\text{out}}$ gap can be large, **hurts** |

The lecture draws this as the standard U: complexity of $\mathbb H$ on the $x$-axis, error on
the $y$-axis, $E_{\text{in}}$ falling monotonically, $E_{\text{out}}$ falling then rising,
and an optimum complexity $d^\star$ where the two effects balance. Alongside it, a second axis the
lecture is careful to keep separate: the **complexity of $f$**. A more complex $f$ is harder
to learn, needs a more complex $g$, and hence a more complex $\mathbb H$; it acts on
question 2, not on the bound.

Keep the two complexities apart. $M$ belongs to the *hypothesis set you chose*; the
complexity of $f$ belongs to the *world*, which you cannot control or observe. The curve is
drawn over the first. In the figure below the second is a slider; before reading on, drag it
right and watch which curves move and where the minimum of the orange sum goes.

```artifact src=demos/complexity-tradeoff.jsx
```

Three things happen as the slider moves right. In-sample error rises at every
complexity of $\mathbb H$, since a harder target is harder to fit (question 2 worse). The
model-complexity curve stays put, because $2Me^{-2\epsilon^2 N}$ contains $M$ and $N$ and
nothing about $f$. Their sum bottoms out further right, the lecture's conclusion: **a more
complex $f$ forces a more complex $\mathbb H$.** Two further points:

- The optimum also moves **up**. Extra capacity does not recover what the harder target
  cost you; it only stops you being underpowered as well. No choice of $\mathbb H$ gets under
  this floor, and the next lecture's bias-variance decomposition names it.
- The move is forced, not chosen. You cannot observe the complexity of $f$, so you cannot
  read $d^\star$ off the picture in practice. The remedy (see the validation split below) is to hold out data and
  find the minimum empirically.

The same shape, measured: polynomials of degree $M$ fitted to ten points (the polynomial
example below). The green curve is question two, the shaded gap is question one. Walk $M$
from 0 to 9: $E_{\text{in}}$ keeps improving while the fitted polynomial stops describing
the data around $M = 5$.

```artifact src=demos/complexity-ucurve.jsx
```

## Measuring the complexity of $\mathbb H$

The lecture names two tools. **VC dimension** is not covered in this course; the lecture
recommends reading on your own, so it is examinable only as "the generalization of $M$ to
infinite hypothesis sets." **Bias-variance** is covered in the next lecture and gets the real
treatment.

## Too much complexity: polynomial regression

A concrete case, borrowed from Bishop. Dataset: 10 $(x,y)$ points
generated from a sine function with noise added to the $y_i$, and the lecture flags that *of
course we do not know the data came from a sine.* Both $x_i$ and $y_i$ are real, so
$\mathcal X = \mathcal Y = \mathbb R$ and the task is regression.

Let $\mathbb H$ be all polynomials of degree $M$, for some fixed $M$. Then **the complexity
of $\mathbb H$ is defined by $M$**. The four panels shown are $M = 0, 1, 3, 9$:

| $M$ | Fit |
|---|---|
| 0 | flat line, misses the sine entirely |
| 1 | straight line, still far off |
| 3 | tracks the underlying sine closely |
| 9 | passes through **all 10 points** exactly, wild between them |

$M = 9$ is the lecture's labeled **example of overfitting**: with 10 free coefficients and 10
points, $E_{\text{in}} = 0$ exactly, and $E_{\text{out}}$ is terrible. The accompanying
learning curve plots the root-mean-square error $E_{\text{RMS}}$ against $M$ with two traces: training falling
monotonically to zero, validation/test falling then turning sharply up, which is the same
U as above, now measured rather than asserted.

At $M=9$ question 2 is answered perfectly and question 1 fails completely. Zero training
error is evidence about $E_{\text{in}}$ alone, not evidence of learning.

The U-curve figure above is the four panels made continuous in $M$: push its slider
to 9 and compare the two error numbers. It also carries a third curve the lecture does not
draw, the error on ten held-out **validation** points, the only one you can compute without
the target. The button lets it pick $M$; compare its error there with a fresh test sample.
The validation number is usually smaller, because you chose the degree that made it small.
That is the next section's reason for three splits rather than two.

Here $M$ is the polynomial degree, not the hypothesis count of the earlier sections; the
lecture reuses the letter, so read it from context.

## Checking it in practice

Split the available dataset $D$ into three parts:

| Split | Symbol | Role |
|---|---|---|
| Training data | $D_{\text{Tr}}$ | tune the parameters of the model, i.e. search $\mathbb H$ for a hypothesis |
| Validation data | $D_{\text{Vl}}$ | test the goodness of the *running* hypothesis during training |
| Test data | $D_{\text{Te}}$ | measure final performance, **once** |

The lecture's own qualifications, each of which is a quiz sentence:

- Validation performance is a **surrogate** for performance on unseen examples, *so long
  as the validation set is drawn from the same distribution as the test set.*
- Throughout learning, you track performance on the validation set.
- Test data is used once you are happy with your chosen hypothesis. **There is no going
  back after this!** Otherwise you are cheating and all bets are off as to whether the
  model generalizes.
- The big assumption: the dataset you start with is representative of the real world.

Why three and not two: the moment you use a set to *choose* something (a degree $M$, a
regularization strength), you have selected a hypothesis using that set, and by the
verification-versus-learning argument above its error is no longer an unbiased estimate of
$E_{\text{out}}$. The validation set absorbs that bias so the test set can stay clean. It
is the $M$-bins problem one level up.

## Loss functions

$h$ only approximates $f$; the goodness of the approximation during training is
measured by a **loss function** $L(h,f)$, whose optimization guides training. Even when the
sample space is continuous, in almost every practical case the loss is defined
**point-wise** and summed:

$$
L(h,f) = \sum_{i=1}^{N} \ell\big(h(x_i),\, f(x_i)\big).
$$

The three the lecture names:

| Loss | Form | Used for |
|---|---|---|
| Binary classification (0-1) | $\ell(h,f) = [\,h(x) \ne f(x)\,]$ | classification; this is the $E_{\text{in}}$ of the bin experiment |
| Squared | $\ell(h,f) = (h(x) - f(x))^2$ | regression; the choice in the polynomial example |
| Cross-entropy | $-\big[y \log p_\theta(x) + (1-y)\log(1 - p_\theta(x))\big]$ | classification with label $y = f(x) \in \{0,1\}$ and $p_\theta(x)$ the predicted probability of the positive class |

The Hoeffding story is written in 0-1 loss: $E_{\text{in}}$ as the fraction misclassified
*is* the average 0-1 loss. Squared and cross-entropy are what you actually optimize, because
0-1 loss has zero gradient almost everywhere (the lecture does not say this, but it is the usual reason for preferring them).

```artifact src=demos/loss-shapes.jsx static math
```

## Error measures: what a mistake costs

The error measure differs from the loss:

- The **error measure** evaluates model performance, often in a **human-interpretable** way.
- It is **defined by the user**, and is **problem-dependent**: a numerical penalty for
  making a mistake.
- **Different error measures on the same task can lead to different hypotheses.**

The worked example is a fingerprint verifier: the model outputs $+1$ if it is you, $-1$ if
it is not, giving a $2 \times 2$ table of no-error / **false accept** / **false reject** /
no-error. The same confusion structure, costed two ways:

```artifact src=demos/error-cost-matrices.jsx static math
```

The supermarket fears **false rejects**: annoying a loyal customer costs 10 against a
false accept's 1, because a wrongly-denied discount loses a customer while a wrongly-given
one costs a few dollars. The bank fears **false accepts**: letting in an intruder costs
1000 against a false reject's 10. Same classifier architecture, same data, opposite
operating points.

That asymmetry is the content of "defined by the user, problem-dependent." The data does not
tell you the error measure; it encodes what a mistake costs in deployment, an assumption
imported by the ML designer like the choice of $\mathbb H$.

## Practice

Questions on the counterexample, Hoeffding in both forms, the two primary questions, validation, and the loss versus the cost matrices.

```artifact src=demos/practice-04.jsx math
```

---

> **About this note.** The lecture has six items, in causal order, each existing because the
> previous one left a hole:
>
> 1. Why is the feasibility of learning questionable?
> 2. The bin experiment
> 3. The Hoeffding inequality
> 4. Two primary questions in learning
> 5. How to answer these questions in practice
> 6. Error measures (loss functions)
>
> Next up: bias-variance (deferred to the next lecture), then linear models for regression. Note 00's
> [ERM and regularization](note.html?course=CSCI-UA-473&note=00) generalizes this lecture's
> $E_{\text{in}}$; ERM is entirely an attack on question 2.
