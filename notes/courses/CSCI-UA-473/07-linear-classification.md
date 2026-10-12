---
title: "7 - Linear Models for Classification: Logistic Regression"
date: "2026-09-29"
---

## Roadmap

*Slide 2.* Four parts: logistic regression, gradient descent (batch, stochastic, mini-batch),
non-linear transformations, and error measures. The deck runs past its outline with slides
34-40 on the **probabilistic interpretation** (Bayes' theorem, Bayesian decision theory).
The syllabus splits it over 09/29 (logistic regression, optimization), 10/01 (error metrics)
and 10/06 (probabilistic interpretation). It also lists **multi-class** losses under 09/29,
which the deck never covers; softmax first appears in Lab 3 (10/02).

The gradient descent and non-linear transform slides, and the logistic loss derivation, are
adapted from *Learning from Data* (LFD), as in L6.

## One applicant, three questions

*Slides 3-5.* A bank receives a credit card application with a feature vector $x$:
education, employment, credit score, income, criminal record, whether the applicant owns
a house or a car. With the bias folded in as $x_0 = 1$, as in
[L3](note.html?course=CSCI-UA-473&note=03-components-of-learning), the linear signal is

$$
s = \sum_{i=0}^{d} w_i x_i = w^{\mathsf T}x,
\qquad w = [w_0, w_1, \dots, w_d],\quad x = [1, x_1, \dots, x_d].
$$

The bank can ask three questions of that one signal, and the deck gives one lecture to each:

| Question | Output | Model | Loss | Training |
|---|---|---|---|---|
| Extend credit? | $\pm 1$ | $h(x) = \operatorname{sign}(s)$ | classification (0-1) | PLA, L3 |
| How much credit? | real number | $h(x) = s$ | squared | closed form, L5 |
| **Probability of default?** | in $[0, 1]$ | $h(x) = \sigma(s)$ | cross-entropy | gradient descent, **this lecture** |

The third row is the "something in the middle" of slide 5: a real number, like regression's,
but bounded like a probability. It is **not a regression problem**, because regression needs
the target value at each training point and the bank never observes a probability of default.
It only sees whether each past customer defaulted, a $\pm 1$ label. (Regressing on those
labels fails in a second way: a line is unbounded, so its outputs leave $[0, 1]$.)

## The model

*Slide 6.* The target is now a probability,

$$
f(x) = \mathbb P[y = +1 \mid x],
$$

but the data never contain a value of $f$. Each label is one draw from the **noisy target**

$$
P(y \mid x) =
\begin{cases}
f(x) & y = +1,\\
1 - f(x) & y = -1.
\end{cases}
$$

This is L5's noisy target with a coin flip in place of Gaussian noise. Two customers with the
same $x$ can have different labels, and neither label is wrong.

*Slide 7.* To turn the unbounded signal $s$ into something positive, continuous and
bounded between 0 and 1, pass it through the **logistic function**

$$
\sigma(s) = \frac{e^{s}}{1 + e^{s}} = \frac{1}{1 + e^{-s}},
$$

and model $f$ with $h_w(x) = \sigma(w^{\mathsf T}x)$. The deck calls $\sigma$ a **soft
threshold**: like $\operatorname{sign}$ it tends to 1 as $s \to \infty$ and to 0 as
$s \to -\infty$, but near $s = 0$ it passes smoothly through $\tfrac12$. Far from the
boundary the model is confident; near it, it hedges. "Logistic" and "sigmoid" are the same
function here.

## Likelihood

*Slide 8.* Suppose $h_w$ were the target. Then the probability of seeing label $y$ at
$x$ is $\sigma(w^{\mathsf T}x)$ for $y = +1$ and $1 - \sigma(w^{\mathsf T}x)$ for
$y = -1$. One identity merges the two cases:

$$
\sigma(-s) = \frac{1}{1 + e^{s}} = 1 - \frac{e^{s}}{1 + e^{s}} = 1 - \sigma(s),
$$

so that

$$
P(y \mid x) = \sigma(y \cdot w^{\mathsf T}x).
$$

This is why the deck labels classes $\pm 1$: multiplying by $y$ flips the sign of the signal
exactly when the label is negative. The product $y\,w^{\mathsf T}x$ is the **margin**, the
horizontal axis of
[L4](note.html?course=CSCI-UA-473&note=04-feasibility-of-learning)'s loss figure. It is
positive when $h$ classifies the example correctly and grows with confidence.

*Slide 9.* The training points are drawn i.i.d., so the likelihood of the whole training set
factors:

$$
P(Y \mid X) = \prod_{i=1}^{N} P(y_i \mid x_i) = \prod_{i=1}^{N} \sigma(y_i\, w^{\mathsf T}x_i).
$$

Learning means choosing $w$ to make this as large as possible: **maximum likelihood
estimation**. In practice you minimize the negative log likelihood $-\frac1N \log P(Y \mid X)$.
The deck says this is "for computational stability" and equivalent because $-\log$ is
decreasing. Both hold. For stability, take $N = 1100$ examples each predicted at probability
$\tfrac12$: the product is $2^{-1100}$, below the smallest positive double (about
$2^{-1074}$), so it rounds to 0 and every $w$ ties. The log turns the product into a sum of
moderate numbers. The $\frac1N$ is a positive constant and does not move the minimizer.

## The loss: cross-entropy

*Slide 10.* In plain words: the loss charges $-\log$ of the probability the model gave to
the label that actually occurred, so a confident wrong answer is expensive and a confident
right one nearly free. Carrying out the log:

$$
E_{\text{in}}(w) = -\frac1N \log \prod_{i=1}^{N} \sigma(y_i\, w^{\mathsf T}x_i)
= \frac1N \sum_{i=1}^{N} \log \frac{1}{\sigma(y_i\, w^{\mathsf T}x_i)}
= \frac1N \sum_{i=1}^{N} \log\big(1 + e^{-y_i\, w^{\mathsf T}x_i}\big).
$$

The last step uses $1/\sigma(t) = (1 + e^{t})/e^{t} = 1 + e^{-t}$. Each term is a
function of the margin $m = y_i\,w^{\mathsf T}x_i$ alone. At $m = 3$ (correct, confident) it is
$0.049$; at $m = 0$ (on the boundary) it is $\log 2 = 0.693$; at $m = -3$ (wrong, confident)
it is $3.049$, and it keeps growing roughly linearly in $-m$. So minimizing it pushes every
point to the correct side, with a penalty proportional to how badly it is missed. L4's
[loss-shapes figure](note.html?course=CSCI-UA-473&note=04-feasibility-of-learning) drew this
curve next to the 0-1 step.

The same slide also writes the loss in its better-known form, **binary cross-entropy**:

$$
E_{\text{in}}(w) = -\sum_{i=1}^{N} \Big[y_i \log \sigma(w^{\mathsf T}x_i) + (1 - y_i)\log\big(1 - \sigma(w^{\mathsf T}x_i)\big)\Big].
$$

The slide's two formulas disagree in two ways:

1. **The labels change.** This form only makes sense for $y_i \in \{0, 1\}$: with
   $y_i = -1$, the factor $(1 - y_i) = 2$ doubles the second term, and the first term
   turns into a reward. The rest of the deck uses $\pm 1$. Substitute
   $t_i = (1 + y_i)/2$, which maps $-1 \mapsto 0$ and $+1 \mapsto 1$, and the two
   forms agree term by term. When $t_i = 1$ the bracket is $\log \sigma(s)$, and when
   $t_i = 0$ it is $\log(1 - \sigma(s)) = \log \sigma(-s)$. Both equal
   $-\log(1 + e^{-y_i s})$. L4's loss table already wrote cross-entropy with $0/1$ labels.
2. **The $\frac1N$ is missing** from the second form. It does not change the minimizer,
   but the two lines on the slide are not equal as written.

## Why there is no closed form

*Slide 11.* Linear regression set the gradient to zero and solved: $\hat w =
(X^{\mathsf T}X)^{-1}X^{\mathsf T}y$. PLA had its own update rule. Neither applies here. The gradient of the logistic loss is

$$
\nabla E_{\text{in}}(w) = -\frac1N \sum_{i=1}^{N} \frac{y_i\, x_i}{1 + e^{\,y_i\, w^{\mathsf T}x_i}}
= -\frac1N \sum_{i=1}^{N} y_i\, x_i\ \sigma(-y_i\, w^{\mathsf T}x_i),
$$

and $w$ sits inside the $\sigma$'s. Setting it to zero gives $d + 1$ transcendental equations
in $w$ with no formula for the solution, and PLA is built for the hard threshold. That leaves
gradient descent.

Two facts the deck does not state decide what gradient descent can do here:

- **$E_{\text{in}}$ is convex.** Differentiating once more gives the Hessian
  $\frac1N \sum_i \sigma(s_i)\big(1 - \sigma(s_i)\big)\, x_i x_i^{\mathsf T}$, with
  $s_i = w^{\mathsf T}x_i$. Every term is a non-negative number times $x_i x_i^{\mathsf T}$,
  which is positive semi-definite. So there are no spurious local minima: wherever the
  descent starts, if it converges it converges to a global minimum. The deck's talk of "local
  minima" is moot for this loss.
- **On linearly separable data there is no minimizer at all.** Take $w^\ast$ with
  $y_i\,w^{\ast\mathsf T}x_i > 0$ for every $i$. Scaling $w^\ast$ by a growing $c$ sends every
  margin to $+\infty$ and $E_{\text{in}}(c\,w^\ast)$ to 0, but no finite $w$ reaches 0. Gradient
  descent then runs $\|w\|$ off to infinity, and $\sigma$ hardens toward PLA's step. This is
  one reason to regularize: the $\lambda\|w\|^2$ of L5 and L6 restores a minimizer. It also
  affects slide 21's example below, which *is* separable after the transform.

## Gradient descent

*Slide 12.* The algorithm in outline: start at $w(0)$, then repeatedly find a direction
$\hat v$ in which the loss decreases, and step along it,

$$
w(1) = w(0) + \eta\,\hat v .
$$

$\eta$ is the **learning rate**. Picture $E_{\text{in}}$ as a bowl over the weights; each step
rolls the point downhill.

*Slide 13.* Which direction? Take a first-order Taylor expansion of the change in loss for a
unit vector $\hat v$:

$$
\Delta E_{\text{in}} = E_{\text{in}}\big(w(0) + \eta\hat v\big) - E_{\text{in}}\big(w(0)\big)
= \eta\, \nabla E_{\text{in}}\big(w(0)\big)^{\mathsf T}\hat v + O(\eta^2)
\approx \eta\, \nabla E_{\text{in}}\big(w(0)\big)^{\mathsf T}\hat v .
$$

We want the $\hat v$ with the most negative change. The slide gives the answer without the
one-line reason, which is Cauchy-Schwarz: for a unit $\hat v$,

$$
\nabla E_{\text{in}}^{\mathsf T}\hat v \ \ge\ -\|\nabla E_{\text{in}}\|,
$$

with equality exactly when $\hat v$ points opposite the gradient:

$$
\hat v = -\frac{\nabla E_{\text{in}}\big(w(0)\big)}{\big\|\nabla E_{\text{in}}\big(w(0)\big)\big\|}
\qquad\text{(direction of steepest descent).}
$$

The argument is first-order, so it holds only for steps small enough that the linear
approximation is good. The next slide is about what happens when they are not.

### Choosing $\eta$

*Slides 14-15.* LFD's three panels:

| $\eta$ | What happens |
|---|---|
| too small | many tiny steps: it gets there, slowly |
| too large | the step overshoots the bottom, lands on the far wall, and bounces; it can diverge |
| variable | large steps far from the minimum, small steps near it |

The third panel comes from making the step length proportional to the slope,
$\eta_t = \eta\,\|\nabla E_{\text{in}}(w(t))\|$. Substituting into the update with the unit
direction $\hat v$:

$$
w(t+1) = w(t) + \eta\,\|\nabla E_{\text{in}}\|\cdot\left(-\frac{\nabla E_{\text{in}}}{\|\nabla E_{\text{in}}\|}\right)
= w(t) - \eta\,\nabla E_{\text{in}}\big(w(t)\big).
$$

The norms cancel, so the deck calls this a **fixed learning rate** algorithm. Only the rate
on the *gradient* is fixed: the step length $\eta\|\nabla E_{\text{in}}\|$ still shrinks as
the slope flattens near the minimum, which is the "variable" behaviour of panel three. The
slide writes $\Delta w = \eta\,\nabla E_{\text{in}}$, dropping the minus sign, which would
step uphill. The correct update is $\Delta w = -\eta\,\nabla E_{\text{in}}$, and slide 16
uses it.

### The algorithm

*Slide 16.* Logistic regression, trained by gradient descent:

1. Initialize the weights at $t = 0$ to $w(0)$.
2. For $t = 0, 1, 2, \dots$:
   1. Compute the gradient
      $g_t = -\frac1N \sum_{i=1}^{N} \dfrac{y_i\, x_i}{1 + e^{\,y_i\, w(t)^{\mathsf T}x_i}}$.
   2. Set the direction $v_t = -g_t$.
   3. Update $w(t+1) = w(t) + \eta\, v_t$.
3. Return the final $w$.

The slide gives no stopping rule. LFD's: stop when the gradient is small, when a maximum
number of iterations is reached, or both. The first alone is unreliable on flat regions, and
the second ignores convergence. On separable data the gradient only approaches zero as
$\|w\| \to \infty$, so only the iteration cap stops it.

You can read $g_t$ as a weighted PLA. Each example contributes $-y_i x_i$, which is
PLA's update direction with the sign flipped for descent, weighted by
$\sigma(-y_i\,w^{\mathsf T}x_i)$. That weight is the probability the model currently
gives to the *wrong* label. Badly misclassified points weigh nearly 1, confidently correct
ones nearly 0. PLA gives weight 1 to one misclassified point at a time and 0 to all the
others.

## Batch, stochastic and mini-batch

*Slides 17-19.* The three variants share the update $w \leftarrow w - \eta\, g$. They differ
only in how many examples $g$ averages over.

| Variant | $g$ averages over | Gradient evaluations per update | Updates per pass over the data |
|---|---|---|---|
| **Batch** (slide 17) | all $N$ | $N$ | 1 |
| **Stochastic** (SGD, slide 18) | 1 example, picked at random | 1 | $N$ |
| **Mini-batch** (slide 19) | $M$ examples, picked at random | $M$ | $N/M$ |

SGD's single-example gradient is
$\nabla e_i(w) = -\dfrac{y_i x_i}{1 + e^{\,y_i\, w^{\mathsf T}x_i}}$, one term of the batch
sum. Why following it works at all: with $i$ uniform on $\{1, \dots, N\}$,

$$
\mathbb E_i\big[\nabla e_i(w)\big] = \frac1N \sum_{i=1}^{N} \nabla e_i(w) = \nabla E_{\text{in}}(w).
$$

Each SGD step is an **unbiased** but noisy estimate of the batch step, L6's validation
argument ($\mathbb E[E_{\text{val}}] = E_{\text{out}}$) applied to gradients. A mini-batch
averages $M$ such terms: same mean, variance falling like $1/M$, as $E_{\text{val}}$'s did
with $K$.

Two consequences, both visible in slide 20 and the figure below:

- **The zigzag.** Batch descent follows the true gradient and heads straight downhill.
  SGD follows a noisy estimate and zigzags, and mini-batch zigzags less.
- **No settling down at a fixed $\eta$.** At the minimum the batch gradient is zero, but
  the individual $\nabla e_i$ are not. SGD with a constant $\eta$ keeps jittering in a
  cloud around $w^\ast$ whose size scales with $\eta$. The fix is to decay $\eta$ over
  time, which the deck does not cover.

What SGD buys is cheapness: in the time batch descent takes one careful step, SGD takes $N$
rough ones, and early in training rough is good enough.

Two notation slips on slide 19. The gradient's sum runs over "$(x_j, y_i) \in B$", which
should be $(x_j, y_j)$. The batch $B = (x_i, y_i), \dots, (x_{i+M}, y_{i+M})$ lists $M + 1$
examples; the intent is $M$. Also, this $M$ is a **batch size**; L4's $M$ counted hypotheses
and L6's counted models.

Try this: run all three at the default $\eta$, then raise $\eta$. The right panel's
horizontal axis is **epochs** (gradient evaluations divided by $N$), the fair comparison,
because one batch step costs as much as $N$ SGD steps.

```artifact src=demos/logistic-gd.jsx
```

What the figure shows, starting at $E_{\text{in}} = 1.48$ with a minimum of $0.50$:

- **Early, the cheap steps win.** At the default $\eta = 0.5$, one epoch brings batch descent
  to 1.28, while mini-batch and SGD usually land between 0.5 and 0.9. Forty rough steps beat
  one careful one.
- **Late, the noise costs.** At $\eta = 2$, batch descent reaches the minimum within twelve
  epochs, while SGD stalls above it (usually 0.6 to 1.1), because a step sized for the average
  gradient is too big for a single example's.
- **Too large.** Batch descent still converges at $\eta = 8$. From $\eta = 12$ up, its path
  bounces from wall to wall across the valley, slide 14's middle panel (the "Overshoot" button).
- **Separable data.** No $w^\ast$ exists: $E_{\text{in}}$ keeps falling and $\|w\|$ keeps
  growing, faster for larger $\eta$.

## Non-linear transformations

*Slides 21-22.* A dataset that no line separates: one class inside a circle, the other outside. LFD's example
uses $x_1^2 + x_2^2 = 0.6$ and the hypothesis

$$
h(x) = \operatorname{sign}\big(-0.6 + x_1^2 + x_2^2\big)
$$

separates it perfectly, giving $+1$ outside the circle and $-1$ inside. It is not linear in $x$, but it *is* linear in new features. Define

$$
z = \Phi(x) = [1,\ x_1^2,\ x_2^2],
\qquad
\tilde w = [-0.6,\ 1,\ 1],
$$

and $h(x) = \operatorname{sign}(\tilde w^{\mathsf T}z)$. In $z$-space the circle becomes the
line $z_1 + z_2 = 0.6$, and every tool applies unchanged: PLA, logistic regression, gradient descent. This is
[L5](note.html?course=CSCI-UA-473&note=05-linear-regression)'s basis expansion for
classification. The model stays linear in the weights, the only linearity the algorithms need.

Look at the pair: in the right panel one straight line separates the classes, and that line
is the circle on the left.

```artifact src=demos/feature-transform.jsx static
```

Slide 22 carries two warnings in red:

- **Choose the transformation before looking at the data.** If you see a circle in the
  scatter and pick $\Phi$ to match, your three-parameter model does not have a
  three-parameter generalization bound: the hypothesis set you actually searched includes
  every transform you considered while looking. That is
  [L4](note.html?course=CSCI-UA-473&note=04-feasibility-of-learning)'s $M$ growing unwritten,
  and LFD calls it **data snooping**.
- **Domain knowledge is allowed.** Knowledge that does not come from *this* $D$ does not
  enlarge the search, so it costs nothing in the bound.

*Slide 23.* The price of transforming. The left panel is a linear fit that misclassifies a
couple of points, $E_{\text{in}} > 0$. The right panel is the full fourth-order polynomial
transform,

$$
\Phi(x) = [1,\ x_1,\ x_2,\ x_1^2,\ x_1x_2,\ x_2^2,\ x_1^3,\ x_1^2x_2,\ x_1x_2^2,\ x_2^3,\ x_1^4,\ x_1^3x_2,\ x_1^2x_2^2,\ x_1x_2^3,\ x_2^4],
$$

15 features in all ($1 + 2 + 3 + 4 + 5$). It reaches $E_{\text{in}} = 0$ with a boundary
that wraps islands around individual points. The slide's list prints $x_1^3x_2$ twice
and omits $x_1x_2^3$; the version above is corrected. The slide's conclusion is
[L6](note.html?course=CSCI-UA-473&note=06-overfitting-validation)'s: balance hypothesis-set
complexity against the data rather than taking whatever transform separates the sample. Going
from 3 weights to 15 is the kind of jump L6 made from $\mathbb H_2$ to $\mathbb H_{10}$.

## From probabilities to classes

*Slide 24.* Once trained, logistic regression outputs a probability for a new input $x'$,
$P(y \mid x') = \sigma(w^{\mathsf T}x')$. To make a decision, pick a **threshold**
$\theta$: predict one class above it and the other below. The deck calls $0.5$ natural but
"not necessarily optimal". Slide 40, at the end of this note, derives the correct threshold
for given error costs.

*Slide 25.* The figure behind every metric that follows. It shows two distributions of the
model's output, one for the truly negative examples and one for the truly positive ones,
overlapping in the middle. A vertical threshold cuts both, and the four pieces are the four
outcomes: positives above it are true positives (TP), negatives above it false positives (FP),
positives below it false negatives (FN), negatives below it true negatives (TN). Moving the
threshold right shrinks FP and grows FN, and left does the reverse. Shrinking both at once
takes a better model, one that pulls the distributions apart.

## The confusion matrix

*Slide 26.* The same four counts as a table, for a pneumonia detector. Rows are the
prediction and columns are reality, the same orientation as L4's cost matrices, where rows
were $h$ and columns $f$.

| | pneumonia present | pneumonia absent |
|---|---|---|
| **predicted present** | TP | FP: **Type 1 error**, false alarm, overestimation |
| **predicted absent** | FN: **Type 2 error**, missed, underestimation | TN |

L4's fingerprint example used the same matrix under other names: a **false accept** is a
false positive and a **false reject** a false negative. The supermarket feared FN and the CIA
feared FP. The slide's "set the threshold that will best serve your purpose" is L4's "the
error measure is defined by the user".

## Metrics from the confusion matrix

*Slides 27-29.*

| Metric | Formula | Question it answers |
|---|---|---|
| **Precision** | $\dfrac{TP}{TP + FP}$ | of the patients flagged, what fraction are sick? |
| **Recall** = **sensitivity** = TPR | $\dfrac{TP}{TP + FN}$ | of the sick patients, what fraction are flagged? |
| **Specificity** | $\dfrac{TN}{TN + FP}$ | of the healthy people, what fraction are cleared? |
| **F1** | $\dfrac{2\,TP}{2\,TP + FP + FN}$ | harmonic mean of precision and recall |
| **MCC** | $\dfrac{TP\cdot TN - FP\cdot FN}{\sqrt{(TP+FP)(TP+FN)(TN+FP)(TN+FN)}}$ | a correlation between prediction and truth, in $[-1, 1]$ |

Where F1 comes from: with $P = TP/(TP+FP)$ and $R = TP/(TP+FN)$,

$$
\frac{2}{1/P + 1/R} = \frac{2}{\frac{TP + FP}{TP} + \frac{TP + FN}{TP}} = \frac{2\,TP}{2\,TP + FP + FN}.
$$

A worked case: 100 patients, of whom 12 are sick; the detector gives TP $= 8$, FP $= 2$,
FN $= 4$, TN $= 86$. Precision is $8/10 = 0.80$, recall $8/12 = 0.67$, specificity
$86/88 = 0.98$, F1 $= 16/22 = 0.73$, MCC $= 0.70$, accuracy $0.94$. Accuracy looks best
because the 88 healthy people dominate it.

The harmonic mean is dragged toward the smaller of the two, so maxing one and ignoring the
other does not give a high F1. F1 never looks at TN. MCC uses all four cells symmetrically:
swap which class is called positive and MCC is unchanged, while precision, recall and F1 are
not.

The point that explains slides 30-31: **the metrics divide along different directions of the
table.** Sensitivity and specificity each stay inside one *column* (one true class).
Precision stays inside one *row* (one prediction), so it mixes the two classes and depends on
how common each is.

## Why accuracy is not enough

*Slide 30.* Accuracy can mislead. The deck's example is a pneumothorax detector advertised as 99.9%
accurate, for a condition with prevalence 0.1%. The classifier that answers "no
pneumothorax" for everyone scores exactly $1 - 0.001 = 99.9\%$ without looking at an X-ray.
Its recall is 0, its precision is $0/0$ (it never predicts positive), and its MCC is
undefined. Accuracy hides the prevalence.

## ROC and AUC

*Slide 31.* The **receiver operating characteristic** curve comes from radar operators in
WW2, who had to judge whether blips were enemy planes. It plots

$$
\text{TPR} = \text{sensitivity} = \frac{TP}{TP + FN}
\quad\text{against}\quad
\text{FPR} = 1 - \text{specificity} = \frac{FP}{FP + TN}
$$

as the threshold sweeps from one end to the other. A strict threshold sits at $(0, 0)$ and
flags nobody; a lenient one sits at $(1, 1)$ and flags everybody. Every curve joins those
corners, and a random classifier lies on the diagonal.

"The shape of the curve is independent of the class distribution." TPR comes from the
positive column alone and FPR from the negative column alone, so changing the prevalence
rescales each column but leaves each within-column fraction unchanged. Precision, a row
fraction, does change. The ROC curve describes the model; precision describes the model
*deployed at a given prevalence*.

*Slide 32.* **Choosing a threshold from the ROC.** Fix the requirement first, for example
"sensitivity 0.95: I can afford to miss only 5% of sick patients." Then move along the
curve to the point with TPR 0.95 and the lowest FPR. That point is the **operating point**,
and the threshold that produces it is your threshold.

*Slide 33.* The **area under the curve** summarizes all thresholds in one number, and it has
a direct reading: AUC is the probability that the model scores a randomly chosen positive
above a randomly chosen negative. It depends only on how the model *ranks* examples, so it is
**scale-invariant** (any increasing function of the scores leaves it unchanged) and
**threshold-invariant** (it never picks a threshold).

| AUC | Meaning |
|---|---|
| 1 | every positive ranked above every negative |
| 0.5 | ranking no better than a coin flip |
| 0 | every positive ranked *below* every negative |

The last row needs a comment the slide omits. AUC 0 is perfect ranking, reversed: flip the
output and the AUC becomes 1. In general, an AUC below 0.5 means the signal was learned
backwards, which is more useful than learning nothing.

The figure below brings slides 25 and 30-33 together: the humps and threshold of slide 25,
the confusion matrix of slide 26 counted over 10,000 people, and the ROC curve and operating
point of slides 31-32. Move prevalence to slide 30's 0.1% and watch which numbers change.
The "flag no one" preset approximates slide 30's classifier with $\theta = 0.99$, so its
counts are fractions of a person and its precision is a ratio of two tiny numbers.

```artifact src=demos/roc-threshold.jsx
```

What to look for: the ROC curve, AUC, sensitivity and specificity do not move when
prevalence changes. Precision collapses. Accuracy is
$\pi\cdot\text{sensitivity} + (1 - \pi)\cdot\text{specificity}$, a prevalence-weighted
average of the two column rates, so as positives get rarer it slides toward specificity and
says less about the positives. (Where sensitivity equals specificity it does not move at all.)

## Probabilistic interpretation

### Bayes' theorem

*Slide 35.* The joint distribution can be factored two ways,
$P(A, B) = P(A \mid B)P(B) = P(B \mid A)P(A)$. Equating them gives

$$
P(B \mid A) = \frac{P(A \mid B)\,P(B)}{P(A)} = \frac{P(A \mid B)\,P(B)}{P(A \mid B)\,P(B) + P(A \mid \bar B)\,P(\bar B)} .
$$

The slide's example: 1% of the population has COVID; the test is positive for 90% of
people with COVID and for 10% of people without. $A$ is testing positive and $B$ is having
COVID. The slide sets it up and stops before the number:

$$
P(B \mid A) = \frac{0.9 \times 0.01}{0.9 \times 0.01 + 0.1 \times 0.99} = \frac{0.009}{0.108} = \frac{1}{12} \approx 0.083 .
$$

A positive result means about an 8% chance of having COVID. This is the precision
calculation from the previous section: sensitivity 0.9, specificity 0.9, prevalence 1%. In
general,

$$
\text{precision} = \frac{\pi\cdot\text{TPR}}{\pi\cdot\text{TPR} + (1 - \pi)\cdot\text{FPR}},
$$

with $\pi$ the prevalence: Bayes' theorem with the ROC coordinates plugged in. That is why
precision moved in the figure and the ROC did not. The figure's "COVID test" button builds
this test (both rates 0.90 at $\theta = 0.5$, prevalence 1%), and precision reads 0.083.

### Bayesian decision theory

*Slide 36.* A robot sorts apples from oranges on a conveyor belt. The approach so far: collect 100,000
images of each, train logistic regression, and run the model on each new image. The deck then
asks whether the *decision* itself can be formalized probabilistically.

*Slide 37.* The vocabulary:

| Symbol | Name | Meaning |
|---|---|---|
| $c_1, c_2$ | states of nature | apple, orange |
| $P(c_1), P(c_2)$ | **priors** | how common each is, before looking at the image |
| $x$ | feature | a measurement from the image, e.g. object size |
| $P(x \mid c_1), P(x \mid c_2)$ | **class-conditional densities** | how the feature is distributed within each class |

*Slide 38.* Given a new observation $\hat x$, Bayes' rule turns these into the **posterior**:

$$
P(c_j \mid \hat x) = \frac{P(\hat x \mid c_j)\,P(c_j)}{P(\hat x)},
\qquad
P(\hat x) = \sum_{i=1}^{2} P(\hat x \mid c_i)\,P(c_i),
$$

read as posterior = likelihood × prior / evidence. A **frequentist** takes the probabilities
only from actual experiments; a **Bayesian** reads them as degrees of belief, which can rest on
opinion.

*Slide 39.* **The decision rule.** Assigning $\hat x$ to $c_2$ is an error with probability
$P(c_1 \mid \hat x)$, and vice versa, so

$$
P(\text{error} \mid \hat x) = \min\big[P(c_1 \mid \hat x),\ P(c_2 \mid \hat x)\big],
$$

and the rule that minimizes it is to pick the larger posterior:

$$
\text{decide } c_1 \iff P(c_1 \mid \hat x) > P(c_2 \mid \hat x) \iff P(\hat x \mid c_1)\,P(c_1) > P(\hat x \mid c_2)\,P(c_2).
$$

The evidence $P(\hat x)$ cancels, since it is the same on both sides. The rule minimizes the
error at every $\hat x$ separately, so it also minimizes the overall error rate
$\int P(\text{error} \mid x)\,P(x)\,dx$.

The slide's two plots are the classic Duda-Hart pair: class-conditional densities on the
left, posteriors (summing to 1 at every $x$) on the right. The curve tags read "$P(c_1)$" and
"$P(c_2)$" in both plots, but they only name the class; the axis labels
$P(\hat x \mid c_j)$ and $P(c_j \mid \hat x)$ say what is plotted. Comparing the plots shows
the priors at work: near $x \approx 10.5$ the left plot favours $c_1$ (red is higher) but the
right plot favours $c_2$, because a larger prior on $c_2$ outweighed a likelihood ratio that
pointed the other way.

The link to logistic regression: it is **discriminative**, modelling the posterior
$P(y \mid x)$ directly without priors or class-conditionals, while Bayesian decision theory
here is **generative**, building the posterior from those pieces. They can describe the same
thing. With Gaussian class-conditionals sharing a covariance matrix,
$\log\frac{P(c_1 \mid x)}{P(c_2 \mid x)}$ is linear in $x$, so the posterior is *exactly*
$\sigma(w^{\mathsf T}x)$ for some $w$ (a standard result, not in the deck). Thresholding
logistic regression at 0.5 is then the rule on slide 39.

One catch in slide 36's setup, not in the deck. The training set is balanced, so the model
learns posteriors under priors of $\tfrac12$. If apples are rarer on the belt, the learned
probabilities are off by exactly the prior ratio. Posterior odds are likelihood ratio times
prior odds, so the correction is to add $\log\frac{P(c_1)}{P(c_2)}$ to $w^{\mathsf T}x$,
assuming each class looks the same in training as on the belt.

### Risk: the threshold, derived

*Slide 40.* The general version: observations $x \in \mathbb R^d$; classes
$\{c_1, \dots, c_k\}$; actions $\{\alpha_1, \dots, \alpha_a\}$, which can include
something other than classifying, such as **rejection** (refusing to decide and handing the
case to a human); and a loss $\lambda(\alpha_i \mid c_j) = \lambda_{ij}$ for taking action
$\alpha_i$ when the truth is $c_j$. The **conditional risk** of an action is its expected
loss given what was observed:

$$
R(\alpha_i \mid x) = \sum_{j=1}^{k} \lambda(\alpha_i \mid c_j)\,P(c_j \mid x).
$$

The sum averages $\lambda_{ij}$ over the true state, weighted by the posterior. For a rule
$\alpha(x)$, the **overall risk** is $R = \int R(\alpha(x) \mid x)\,P(x)\,dx$. The **Bayes
decision rule** computes $R(\alpha_i \mid x)$ for every action and takes the smallest,
pointwise, which minimizes $R$. No rule does better.

This answers slide 24's question: which threshold is correct? Take two classes and
two actions, with zero loss for correct decisions. Write $p = P(c_1 \mid x)$, and let
$\lambda_{12}$ be the cost of choosing $c_1$ when the truth is $c_2$ (a false positive, if
$c_1$ is the positive class) and $\lambda_{21}$ the cost of a false negative. Then

$$
R(\alpha_1 \mid x) = \lambda_{12}(1 - p),
\qquad
R(\alpha_2 \mid x) = \lambda_{21}\,p,
$$

and choosing $c_1$ has lower risk exactly when

$$
p > \theta^\ast = \frac{\lambda_{12}}{\lambda_{12} + \lambda_{21}} .
$$

With equal costs, $\theta^\ast = \tfrac12$. That is the deck's "natural" threshold, and it
is correct only when the two errors cost the same. Now apply this to L4's cost matrices, with
$c_1$ = "it's you":

| | false accept costs | false reject costs | accept when $P(\text{you} \mid x) >$ |
|---|---|---|---|
| Supermarket | 1 | 10 | $\tfrac{1}{11} \approx 0.09$ |
| CIA | 1000 | 10 | $\tfrac{1000}{1010} \approx 0.99$ |

Same model, same probabilities, thresholds at 0.09 and 0.99: L4's "opposite" operating
points with numbers on them. The formula holds only if $\sigma(w^{\mathsf T}x)$ is a
well-calibrated probability; when it is not, slide 32's method of reading the operating point
off a validation ROC is the practical substitute.

## Practice

```artifact src=demos/practice-07.jsx math
```

---

> Next up: the syllabus puts error metrics (from probabilities to classes, the confusion
> matrix, ROC and AUC) on 10/01. Lecture 9's deck reopens with slides 36-40 and goes on to
> MAP and Bayesian linear regression:
> [note 9](note.html?course=CSCI-UA-473&note=09-probabilistic-interpretation). Lab 3 on
> 10/02 codes logistic regression and softmax, and PA 1 is due that day.
