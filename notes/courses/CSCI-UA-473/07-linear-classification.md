---
title: "7 - Linear Models for Classification: Logistic Regression"
date: "2026-09-29"
---

## A bank with three questions

A bank receives thousands of credit card applications a day. Each one is a feature vector
$x$: education, employment, credit score, income, criminal record, whether the applicant owns
a house or a car. With the bias folded in as $x_0 = 1$, as in
[L3](note.html?course=CSCI-UA-473&note=03-components-of-learning), a linear model reads all of
it through one signal:

$$
s = \sum_{i=0}^{d} w_i x_i = w^{\mathsf T}x,
\qquad w = [w_0, w_1, \dots, w_d],\quad x = [1, x_1, \dots, x_d].
$$

The bank wants to ask that signal several questions. Step through them; the third stays blank
for one step, so take a moment with it.

```artifact src=demos/bank-questions.jsx
```

The first question, whether to extend credit at all, has a yes/no answer: the output is
$\pm 1$ and the model is $h(x) = \operatorname{sign}(s)$. That is classification, trained with
PLA in L3. The second, how much credit to extend, has a real-number answer, so the model is
$h(x) = s$ itself: regression, with squared loss and a closed-form solution in L5.

The question in between is the probability that this person defaults. Its answer is a real
number, like regression's, but it must lie between 0 and 1, like a probability. This question is
the subject of the lecture.

## Why not just use regression?

The probability of default is a number, and L5 already knows how to fit numbers. Regression
still fails here, twice.

It needs the target value at every training point, and the bank never sees a
probability of default. Its records say only whether each past customer **did** default, a
$\pm 1$ label. There is nothing to put on the right-hand side of the squared loss.

Regressing on the $\pm 1$ labels themselves fails a second way: a line is unbounded, so its
outputs leave $[0, 1]$ and cannot be read as probabilities.

So we need two things:

1. a model whose output is always a probability, and
2. a way to train it when all we see are yes/no outcomes.

The next two sections build them in that order. Here is where the three questions end up:

| Question | Output | Model | Loss | Training |
|---|---|---|---|---|
| Extend credit? | $\pm 1$ | $h(x) = \operatorname{sign}(s)$ | classification (0-1) | PLA, L3 |
| How much credit? | real number | $h(x) = s$ | squared | closed form, L5 |
| **Probability of default?** | in $[0, 1]$ | $h(x) = \sigma(s)$ | cross-entropy | gradient descent, **this lecture** |

## Turning a signal into a probability

What we want to learn is

$$
f(x) = \mathbb P[y = +1 \mid x],
$$

but $f$ never appears in the data. Each label is a single draw from the **noisy target**

$$
P(y \mid x) =
\begin{cases}
f(x) & y = +1,\\
1 - f(x) & y = -1.
\end{cases}
$$

Two customers with the same $x$ can have different labels, and neither label is wrong.

The signal $s$ can be any real number. We need a function that takes it to something positive,
continuous and bounded between 0 and 1. The **logistic function** does exactly that:

$$
\sigma(s) = \frac{e^{s}}{1 + e^{s}} = \frac{1}{1 + e^{-s}},
$$

and the model is $h_w(x) = \sigma(w^{\mathsf T}x)$.

$\sigma$ is called a **soft threshold**. Like $\operatorname{sign}$ it tends to 1 as
$s \to \infty$ and to 0 as $s \to -\infty$, but near $s = 0$ it passes smoothly through
$\tfrac12$. Far from the boundary the model is confident; near it, it hedges.

The noisy target here is L5's, with a coin flip in place of Gaussian noise. "Logistic" and
"sigmoid" name the same function.

## Training from yes/no outcomes

We have a model but no target values to compare it to. What we can score $w$ against is the
labels themselves: how probable would the labels we *did* observe be, if $h_w$ were the true
target? A good $w$ makes the actual history of defaults look likely.

If $h_w$ were the target, the probability of label $y$ at $x$ would be
$\sigma(w^{\mathsf T}x)$ for $y = +1$ and $1 - \sigma(w^{\mathsf T}x)$ for $y = -1$. One
identity merges the two cases:

$$
\sigma(-s) = \frac{1}{1 + e^{s}} = 1 - \frac{e^{s}}{1 + e^{s}} = 1 - \sigma(s),
$$

so that

$$
P(y \mid x) = \sigma(y \cdot w^{\mathsf T}x).
$$

The training points are drawn i.i.d., so the likelihood of the whole training set factors:

$$
P(Y \mid X) = \prod_{i=1}^{N} P(y_i \mid x_i) = \prod_{i=1}^{N} \sigma(y_i\, w^{\mathsf T}x_i).
$$

Learning means choosing $w$ to make this as large as possible: **maximum likelihood
estimation**. In practice you minimize the negative log likelihood $-\frac1N \log P(Y \mid X)$
instead. The lecture's reason is "computational stability", and the two are equivalent because
$-\log$ is decreasing.

The raw product really is unstable. Take $N = 1100$ examples, each predicted at probability
$\tfrac12$. The product is $2^{-1100}$, below the smallest positive double (about $2^{-1074}$),
so it rounds to 0 and every $w$ ties. The log turns the product into a sum of moderate numbers,
and the $\frac1N$ is a positive constant that does not move the minimizer.

The $\pm 1$ labels are what made the two cases merge: multiplying by $y$ flips the sign
of the signal exactly when the label is negative. The product $y\,w^{\mathsf T}x$ is the
**margin**, the horizontal axis of
[L4](note.html?course=CSCI-UA-473&note=04-feasibility-of-learning)'s loss figure. It is
positive when $h$ classifies the example correctly and grows with confidence.

## What the loss charges

Carrying out the log:

$$
E_{\text{in}}(w) = -\frac1N \log \prod_{i=1}^{N} \sigma(y_i\, w^{\mathsf T}x_i)
= \frac1N \sum_{i=1}^{N} \log \frac{1}{\sigma(y_i\, w^{\mathsf T}x_i)}
= \frac1N \sum_{i=1}^{N} \log\big(1 + e^{-y_i\, w^{\mathsf T}x_i}\big).
$$

The last step uses $1/\sigma(t) = (1 + e^{t})/e^{t} = 1 + e^{-t}$.

In plain words, the loss charges $-\log$ of the probability the model gave to the label that
actually occurred. Each term depends only on the margin $m = y_i\,w^{\mathsf T}x_i$:

| margin $m$ | situation | loss term |
|---|---|---|
| $3$ | correct, confident | $0.049$ |
| $0$ | on the boundary | $\log 2 = 0.693$ |
| $-3$ | wrong, confident | $3.049$ |

A confident right answer is nearly free, and a confident wrong one is expensive, growing
roughly linearly in $-m$. Minimizing the loss pushes every point to the correct side, with a
penalty proportional to how badly it is missed.

The lecture also writes the loss in its better-known form, **binary cross-entropy**:

$$
E_{\text{in}}(w) = -\sum_{i=1}^{N} \Big[y_i \log \sigma(w^{\mathsf T}x_i) + (1 - y_i)\log\big(1 - \sigma(w^{\mathsf T}x_i)\big)\Big].
$$

> **Beyond the lecture.** The two losses above disagree in two ways.
>
> 1. **The labels change.** The second form only makes sense for $y_i \in \{0, 1\}$: with
>    $y_i = -1$, the factor $(1 - y_i) = 2$ doubles the second term, and the first term
>    turns into a reward. The rest of the lecture uses $\pm 1$. Substitute
>    $t_i = (1 + y_i)/2$, which maps $-1 \mapsto 0$ and $+1 \mapsto 1$, and the two
>    forms agree term by term. When $t_i = 1$ the bracket is $\log \sigma(s)$, and when
>    $t_i = 0$ it is $\log(1 - \sigma(s)) = \log \sigma(-s)$. Both equal
>    $-\log(1 + e^{-y_i s})$. L4's loss table already wrote cross-entropy with $0/1$ labels.
> 2. **The $\frac1N$ is missing** from the second form. It does not change the minimizer,
>    but the two displayed losses are not equal as written.

L4's [loss-shapes figure](note.html?course=CSCI-UA-473&note=04-feasibility-of-learning) drew
this curve next to the 0-1 step.

## Can we solve for $w$ directly?

Linear regression set the gradient to zero and solved: $\hat w = (X^{\mathsf T}X)^{-1}X^{\mathsf T}y$.
Try the same here. The gradient of the logistic loss is

$$
\nabla E_{\text{in}}(w) = -\frac1N \sum_{i=1}^{N} \frac{y_i\, x_i}{1 + e^{\,y_i\, w^{\mathsf T}x_i}}
= -\frac1N \sum_{i=1}^{N} y_i\, x_i\ \sigma(-y_i\, w^{\mathsf T}x_i).
$$

Setting it to zero gives $d + 1$ equations, but $w$ sits inside the $\sigma$'s. They are
transcendental, and there is no formula for the solution. PLA does not help either: it is built
for the hard threshold.

With no formula, the only option left is to *search*: start somewhere and keep improving.

> **Beyond the lecture.** Two facts decide how well that search can go here.
>
> - **$E_{\text{in}}$ is convex.** Differentiating once more gives the Hessian
>   $\frac1N \sum_i \sigma(s_i)\big(1 - \sigma(s_i)\big)\, x_i x_i^{\mathsf T}$, with
>   $s_i = w^{\mathsf T}x_i$. Every term is a non-negative number times $x_i x_i^{\mathsf T}$,
>   which is positive semi-definite. So there are no spurious local minima: wherever the
>   search starts, if it converges it converges to a global minimum. Talk of "local minima"
>   in the gradient descent picture below is moot for this loss.
> - **On linearly separable data there is no minimizer at all.** Take $w^\ast$ with
>   $y_i\,w^{\ast\mathsf T}x_i > 0$ for every $i$. Scaling $w^\ast$ by a growing $c$ sends every
>   margin to $+\infty$ and $E_{\text{in}}(c\,w^\ast)$ to 0, but no finite $w$ reaches 0. The
>   search then runs $\|w\|$ off to infinity, and $\sigma$ hardens toward PLA's step. This is
>   one reason to regularize: the $\lambda\|w\|^2$ of L5 and L6 restores a minimizer. It also
>   affects the circle example in the section on non-linear boundaries, which *is* separable
>   after the transform.

## Which way is downhill?

Picture $E_{\text{in}}$ as a bowl over the weights. Start at $w(0)$, find a direction $\hat v$
in which the loss decreases, and step along it:

$$
w(1) = w(0) + \eta\,\hat v .
$$

$\eta$ is the **learning rate**. Each step rolls the point downhill. The question is which
direction to roll.

A first-order Taylor expansion gives the change in loss for a unit vector $\hat v$:

$$
\Delta E_{\text{in}} = E_{\text{in}}\big(w(0) + \eta\hat v\big) - E_{\text{in}}\big(w(0)\big)
= \eta\, \nabla E_{\text{in}}\big(w(0)\big)^{\mathsf T}\hat v + O(\eta^2)
\approx \eta\, \nabla E_{\text{in}}\big(w(0)\big)^{\mathsf T}\hat v .
$$

We want the $\hat v$ that makes this most negative. By Cauchy-Schwarz, for a unit $\hat v$,

$$
\nabla E_{\text{in}}^{\mathsf T}\hat v \ \ge\ -\|\nabla E_{\text{in}}\|,
$$

with equality exactly when $\hat v$ points opposite the gradient:

$$
\hat v = -\frac{\nabla E_{\text{in}}\big(w(0)\big)}{\big\|\nabla E_{\text{in}}\big(w(0)\big)\big\|}
\qquad\text{(direction of steepest descent).}
$$

The argument is first-order, so it holds only while steps are small enough for the linear
approximation to be good, which makes the step size the next question.

### How big a step?

*Learning from Data* (LFD) draws three bowl-shaped $E_{\text{in}}$ curves against $w$, each with a different step size:

| $\eta$ | What happens |
|---|---|
| too small | many tiny steps: it gets there, slowly |
| too large | the step overshoots the bottom, lands on the far wall, and bounces; it can diverge |
| variable | large steps far from the minimum, small steps near it |

The variable behaviour is what we want. One way to get it: make the step length proportional
to the slope, $\eta_t = \eta\,\|\nabla E_{\text{in}}(w(t))\|$. Substituting into the update
with the unit direction $\hat v$:

$$
w(t+1) = w(t) + \eta\,\|\nabla E_{\text{in}}\|\cdot\left(-\frac{\nabla E_{\text{in}}}{\|\nabla E_{\text{in}}\|}\right)
= w(t) - \eta\,\nabla E_{\text{in}}\big(w(t)\big).
$$

The norms cancel, which is why this is called a **fixed learning rate** algorithm. Only the
rate on the *gradient* is fixed: the step length $\eta\|\nabla E_{\text{in}}\|$ still shrinks as
the slope flattens near the minimum, which is exactly the variable behaviour.

> **Beyond the lecture.** The lecture summarizes the fixed-rate step as
> $\Delta w = \eta\,\nabla E_{\text{in}}$, dropping the minus sign, which would step uphill.
> The correct update is $\Delta w = -\eta\,\nabla E_{\text{in}}$, and the algorithm below
> uses it.

### The algorithm

Logistic regression, trained by gradient descent:

1. Initialize the weights at $t = 0$ to $w(0)$.
2. For $t = 0, 1, 2, \dots$:
   1. Compute the gradient
      $g_t = -\frac1N \sum_{i=1}^{N} \dfrac{y_i\, x_i}{1 + e^{\,y_i\, w(t)^{\mathsf T}x_i}}$.
   2. Set the direction $v_t = -g_t$.
   3. Update $w(t+1) = w(t) + \eta\, v_t$.
3. Return the final $w$.

The lecture gives no stopping rule; LFD's is to stop when the gradient is small, when a
maximum number of iterations is reached, or both. The first alone is unreliable on flat
regions, and the second ignores convergence. On separable data the gradient only approaches
zero as $\|w\| \to \infty$, so only the iteration cap stops it.

Look at $g_t$ once more and a familiar algorithm appears. Each example contributes $-y_i x_i$,
which is PLA's update direction with the sign flipped for descent, weighted by
$\sigma(-y_i\,w^{\mathsf T}x_i)$. That weight is the probability the model currently gives to
the *wrong* label. Badly misclassified points weigh nearly 1, confidently correct ones nearly 0.
PLA is the extreme case: weight 1 for one misclassified point at a time, 0 for all the others.

## Does every step need all $N$ examples?

Each step above averages the gradient over the whole training set, so one step costs $N$
gradient evaluations. With millions of examples that is slow, so the variants look at fewer.

| Variant | $g$ averages over | Gradient evaluations per update | Updates per pass over the data |
|---|---|---|---|
| **Batch** | all $N$ | $N$ | 1 |
| **Stochastic** (SGD) | 1 example, picked at random | 1 | $N$ |
| **Mini-batch** | $M$ examples, picked at random | $M$ | $N/M$ |

All three use the update $w \leftarrow w - \eta\, g$. SGD's single-example gradient is
$\nabla e_i(w) = -\dfrac{y_i x_i}{1 + e^{\,y_i\, w^{\mathsf T}x_i}}$, one term of the batch sum.

Before any theory, guess in the figure which method gets further when each does the same work. The left panel draws the paths over the contours of $E_{\text{in}}$; the right panel's
horizontal axis is **epochs** (gradient evaluations divided by $N$), the fair comparison, because
one batch step costs as much as $N$ SGD steps.

```artifact src=demos/logistic-gd.jsx
```

Why should following one example's gradient work at all? With $i$ uniform on
$\{1, \dots, N\}$,

$$
\mathbb E_i\big[\nabla e_i(w)\big] = \frac1N \sum_{i=1}^{N} \nabla e_i(w) = \nabla E_{\text{in}}(w).
$$

Each SGD step is a noisy but **unbiased** estimate of the batch step. A mini-batch averages
$M$ such terms: same mean, variance falling like $1/M$.

The noise has two consequences, both visible in the figure above. Batch descent follows the
true gradient and heads straight downhill, while SGD follows a noisy estimate and zigzags
(mini-batch zigzags less). And at the minimum the batch gradient is zero but the individual
$\nabla e_i$ are not, so SGD with a constant $\eta$ never settles: it keeps jittering in a cloud
around $w^\ast$ whose size scales with $\eta$. The fix is to decay $\eta$ over time, which this
lecture does not cover.

What SGD buys is cheapness: in the time batch descent takes one careful step, SGD takes $N$
rough ones, and early in training rough is good enough.

Once all twelve epochs run, starting at $E_{\text{in}} = 1.48$ with a minimum of $0.50$, the
figure shows four regimes:

- Early on, the cheap steps win. At the default $\eta = 0.5$, one epoch brings batch descent
  to 1.28, while mini-batch and SGD usually land between 0.5 and 0.9: forty rough steps cover
  more ground than one careful one.
- Later, the noise costs. At $\eta = 2$, batch descent reaches the minimum within twelve
  epochs, while SGD stalls above it (usually 0.6 to 1.1), because a step sized for the average
  gradient is too big for a single example's.
- When $\eta$ is too large, batch descent still converges at $\eta = 8$. From $\eta = 12$ up,
  its path bounces from wall to wall across the valley, the "too large" row of the step-size
  table (the "Overshoot" button).
- On separable data no $w^\ast$ exists: $E_{\text{in}}$ keeps falling and $\|w\|$ keeps
  growing, faster for larger $\eta$.

> **Beyond the lecture.** The lecture writes the mini-batch gradient as
> $g_B = -\frac1M \sum_{(x_j, y_i) \in B} \frac{y_j x_j}{1 + e^{\,y_j w^{\mathsf T}x_j}}$ over the
> batch $B = (x_i, y_i), \dots, (x_{i+M}, y_{i+M})$, with update $w(t+1) \leftarrow w(t) - \eta\, g_B$.
> Two notation slips: the sum should run over $(x_j, y_j) \in B$, and the listed batch has
> $M + 1$ examples where $M$ is intended.

The unbiasedness argument is L6's validation argument
($\mathbb E[E_{\text{val}}] = E_{\text{out}}$) applied to gradients, and the $1/M$ variance is
$E_{\text{val}}$'s $1/K$ again. This $M$ is a **batch size**; L4's $M$ counted hypotheses and
L6's counted models.

## What if no line separates the classes?

Everything so far draws a straight boundary. Here is a dataset where no straight line works:
one class inside a circle, the other outside. Step through the figure before reading on; the
right panel stays blank until the step that answers whether a linear model is stuck.

```artifact src=demos/feature-transform.jsx
```

LFD's example uses the circle $x_1^2 + x_2^2 = 0.6$. Logistic regression is not stuck, because
the hypothesis

$$
h(x) = \operatorname{sign}\big(-0.6 + x_1^2 + x_2^2\big)
$$

separates it perfectly, giving $+1$ outside the circle and $-1$ inside. It is not linear in
$x$, but it *is* linear in new features. Define

$$
z = \Phi(x) = [1,\ x_1^2,\ x_2^2],
\qquad
\tilde w = [-0.6,\ 1,\ 1],
$$

and $h(x) = \operatorname{sign}(\tilde w^{\mathsf T}z)$. In $z$-space the circle becomes the
line $z_1 + z_2 = 0.6$, and every tool applies unchanged: PLA, logistic regression, gradient
descent. The model only has to be linear in the *weights*, and it still is.

If three features fixed the circle, more features might seem better still, but they have a
price. Take a dataset where a linear fit misclassifies a couple of points, $E_{\text{in}} > 0$,
and apply the full fourth-order polynomial transform:

$$
\Phi(x) = [1,\ x_1,\ x_2,\ x_1^2,\ x_1x_2,\ x_2^2,\ x_1^3,\ x_1^2x_2,\ x_1x_2^2,\ x_2^3,\ x_1^4,\ x_1^3x_2,\ x_1^2x_2^2,\ x_1x_2^3,\ x_2^4],
$$

which has 15 features in all ($1 + 2 + 3 + 4 + 5$). It reaches $E_{\text{in}} = 0$, with a boundary that
wraps little islands around individual points. That is
[L6](note.html?course=CSCI-UA-473&note=06-overfitting-validation)'s lesson again: balance
hypothesis-set complexity against the data rather than taking whatever transform separates the
sample. Going from 3 weights to 15 is the kind of jump L6 made from $\mathbb H_2$ to
$\mathbb H_{10}$.

Two rules for choosing $\Phi$:

- **Choose the transformation before looking at the data.** If you see a circle in the scatter
  and pick $\Phi$ to match, your three-parameter model does not have a three-parameter
  generalization bound: the hypothesis set you actually searched includes every transform you
  considered while looking. That is
  [L4](note.html?course=CSCI-UA-473&note=04-feasibility-of-learning)'s $M$ growing unwritten,
  and LFD calls it **data snooping**.
- **Domain knowledge is allowed.** Knowledge that does not come from *this* $D$ does not
  enlarge the search, so it costs nothing in the bound.

> **Beyond the lecture.** The lecture's feature list prints $x_1^3x_2$ twice and omits
> $x_1x_2^3$; the list above is the corrected one.

The transform is [L5](note.html?course=CSCI-UA-473&note=05-linear-regression)'s basis
expansion, used for classification.

## From a probability to a decision

Once trained, logistic regression outputs a probability for a new input $x'$,
$P(y \mid x') = \sigma(w^{\mathsf T}x')$. To act on it, pick a **threshold** $\theta$: predict
one class above it and the other below.

The obvious choice is $0.5$. The lecture calls it "not necessarily optimal". Which threshold is
right? The last section, "Which threshold is right?", answers it.

First, a way to see what any threshold does. Picture two distributions of the model's output,
one for the truly negative examples and one for the truly positive ones, overlapping in the
middle. A vertical threshold cuts both, and the four pieces are the four outcomes:

- positives above it are **true positives** (TP),
- negatives above it are **false positives** (FP),
- positives below it are **false negatives** (FN),
- negatives below it are **true negatives** (TN).

Moving the threshold right shrinks FP and grows FN; moving it left does the reverse. Shrinking
both at once takes a better model, one that pulls the two distributions apart.

## Is a 99.9% accurate detector good?

A pneumothorax detector is advertised as 99.9% accurate. The condition has a **prevalence**
(the fraction of patients who have it) of 0.1%. Is it a good detector?

<details>
<summary><b>Answer</b></summary>

You can't tell, and it might be useless. The classifier that answers "no pneumothorax" for
everyone scores exactly $1 - 0.001 = 99.9\%$ without looking at a single X-ray. Its recall is
0, its precision is $0/0$ (it never predicts positive), and its MCC (Matthews correlation coefficient, defined below) is undefined. Accuracy
hides the prevalence.

</details>

To see what a detector actually does, count its two kinds of mistakes separately. That is the
job of the confusion matrix.

## The confusion matrix

The four counts from the threshold picture, as a table for a pneumonia detector. Rows are the
prediction and columns are reality.

| | pneumonia present | pneumonia absent |
|---|---|---|
| **predicted present** | TP | FP: **Type 1 error**, false alarm, overestimation |
| **predicted absent** | FN: **Type 2 error**, missed, underestimation | TN |

Which mistake matters more depends on the use. The lecture's advice is to "set the threshold
that will best serve your purpose".

The orientation matches L4's cost matrices, where rows were $h$ and
columns $f$. L4's fingerprint example used the same matrix under other names: a **false
accept** is a false positive and a **false reject** a false negative. The supermarket feared FN
and the CIA feared FP. "Serve your purpose" is L4's "the error measure is defined by the user".

## Metrics from the confusion matrix

The standard metrics, all computed from the four counts:

| Metric | Formula | Question it answers |
|---|---|---|
| **Precision** | $\dfrac{TP}{TP + FP}$ | of the patients flagged, what fraction are sick? |
| **Recall** = **sensitivity** = true positive rate (TPR) | $\dfrac{TP}{TP + FN}$ | of the sick patients, what fraction are flagged? |
| **Specificity** | $\dfrac{TN}{TN + FP}$ | of the healthy people, what fraction are cleared? |
| **F1** | $\dfrac{2\,TP}{2\,TP + FP + FN}$ | harmonic mean of precision and recall |
| **MCC** | $\dfrac{TP\cdot TN - FP\cdot FN}{\sqrt{(TP+FP)(TP+FN)(TN+FP)(TN+FN)}}$ | a correlation between prediction and truth, in $[-1, 1]$ |

A worked case: 100 patients, of whom 12 are sick. The detector gives TP $= 8$, FP $= 2$,
FN $= 4$, TN $= 86$.

| precision | recall | specificity | F1 | MCC | accuracy |
|---|---|---|---|---|---|
| $8/10 = 0.80$ | $8/12 = 0.67$ | $86/88 = 0.98$ | $16/22 = 0.73$ | $0.70$ | $0.94$ |

Accuracy looks best, because the 88 healthy people dominate it: the pneumothorax problem again,
in a milder form.

Where F1 comes from: with $P = TP/(TP+FP)$ and $R = TP/(TP+FN)$,

$$
\frac{2}{1/P + 1/R} = \frac{2}{\frac{TP + FP}{TP} + \frac{TP + FN}{TP}} = \frac{2\,TP}{2\,TP + FP + FN}.
$$

The harmonic mean is dragged toward the smaller of the two, so maxing one and ignoring the
other does not give a high F1. F1 never looks at TN. MCC uses all four cells symmetrically:
swap which class is called positive and MCC is unchanged, while precision, recall and F1 are
not.

The metrics read the table in different directions, which explains the rest of the note.
Sensitivity and specificity each stay inside one *column* (one true class).
Precision stays inside one *row* (one prediction), so it mixes the two classes and depends on
how common each is.

## A description that ignores prevalence: ROC and AUC

Precision changes when the disease gets rarer, even if the model doesn't. Describing the model alone takes
fractions that never mix the two columns.

The **receiver operating characteristic** curve plots

$$
\text{TPR} = \text{sensitivity} = \frac{TP}{TP + FN}
\quad\text{against}\quad
\text{FPR} = 1 - \text{specificity} = \frac{FP}{FP + TN}
$$

as the threshold sweeps from one end to the other (FPR is the false positive rate). A strict
threshold sits at $(0, 0)$ and flags nobody; a lenient one sits at $(1, 1)$ and flags everybody. Every curve joins those
corners, and a random classifier lies on the diagonal. (The name comes from WW2 radar
operators, who had to judge whether blips were enemy planes.)

"The shape of the curve is independent of the class distribution." TPR comes from the
positive column alone and FPR from the negative column alone, so changing the prevalence
rescales each column but leaves each within-column fraction unchanged. Precision, a row
fraction, does change. The ROC curve describes the model; precision describes the model
*deployed at a given prevalence*.

**Choosing a threshold from the ROC.** Fix the requirement first, for example "sensitivity
0.95: I can afford to miss only 5% of sick patients." Then move along the curve to the point
with TPR 0.95 and the lowest FPR. That point is the **operating point**, and the threshold that
produces it is your threshold.

The **area under the curve** summarizes all thresholds in one number, and it has a direct
reading: AUC is the probability that the model scores a randomly chosen positive above a
randomly chosen negative. It depends only on how the model *ranks* examples, so it is
**scale-invariant** (any increasing function of the scores leaves it unchanged) and
**threshold-invariant** (it never picks a threshold).

| AUC | Meaning |
|---|---|
| 1 | every positive ranked above every negative |
| 0.5 | ranking no better than a coin flip |
| 0 | every positive ranked *below* every negative |

AUC 0 is perfect ranking, reversed: flip the output and the AUC becomes 1. An AUC below 0.5 means the signal was learned backwards, which is more
useful than learning nothing.

The figure below puts it together: the two score humps and the threshold, the confusion matrix
counted over 10,000 people, and the ROC curve with its operating point. It opens with a question
about what happens when prevalence drops to the pneumothorax example's 0.1%. The "flag no one" preset
approximates that classifier with $\theta = 0.99$, so its counts are fractions of a person and
its precision is a ratio of two tiny numbers.

```artifact src=demos/roc-threshold.jsx
```

In the figure, the ROC curve, AUC, sensitivity and specificity do not move when prevalence
changes, while precision collapses. Accuracy is
$\pi\cdot\text{sensitivity} + (1 - \pi)\cdot\text{specificity}$, with $\pi$ the prevalence:
a prevalence-weighted average of the two column rates, so as positives get rarer it drifts toward specificity and says less
about the positives. (Where sensitivity equals specificity it does not move at all.)

## Probabilistic interpretation

### You tested positive. Do you have it?

1% of the population has COVID. A test comes back positive for 90% of people who have it and
for 10% of people who don't. If you test positive, how likely is it that you have COVID?

<details>
<summary><b>Answer</b></summary>

About 8%. With $A$ testing positive and $B$ having COVID, **Bayes' theorem** comes from
factoring the joint distribution two ways, $P(A, B) = P(A \mid B)P(B) = P(B \mid A)P(A)$:

$$
P(B \mid A) = \frac{P(A \mid B)\,P(B)}{P(A)} = \frac{P(A \mid B)\,P(B)}{P(A \mid B)\,P(B) + P(A \mid \bar B)\,P(\bar B)} .
$$

With the numbers:

$$
P(B \mid A) = \frac{0.9 \times 0.01}{0.9 \times 0.01 + 0.1 \times 0.99} = \frac{0.009}{0.108} = \frac{1}{12} \approx 0.083 .
$$

</details>

This is the precision calculation from the ROC section in disguise: sensitivity 0.9,
specificity 0.9, prevalence 1%. In general,

$$
\text{precision} = \frac{\pi\cdot\text{TPR}}{\pi\cdot\text{TPR} + (1 - \pi)\cdot\text{FPR}},
$$

which is Bayes' theorem with the ROC coordinates plugged in. That is why
precision moved in the figure and the ROC did not. The figure's "COVID test" button builds
this test (both rates 0.90 at $\theta = 0.5$, prevalence 1%), and precision reads 0.083.

### Making the decision itself probabilistic

A robot sorts apples from oranges on a conveyor belt. The approach so far: collect 100,000
images of each, train logistic regression, run the model on each new image. Can the
*decision* itself be put on a probabilistic footing?

The vocabulary:

| Symbol | Name | Meaning |
|---|---|---|
| $c_1, c_2$ | states of nature | apple, orange |
| $P(c_1), P(c_2)$ | **priors** | how common each is, before looking at the image |
| $x$ | feature | a measurement from the image, e.g. object size |
| $P(x \mid c_1), P(x \mid c_2)$ | **class-conditional densities** | how the feature is distributed within each class |

Given a new observation $\hat x$, Bayes' rule turns these into the **posterior**:

$$
P(c_j \mid \hat x) = \frac{P(\hat x \mid c_j)\,P(c_j)}{P(\hat x)},
\qquad
P(\hat x) = \sum_{i=1}^{2} P(\hat x \mid c_i)\,P(c_i),
$$

read as posterior = likelihood × prior / evidence. A **frequentist** takes the probabilities
only from actual experiments; a **Bayesian** reads them as degrees of belief, which can rest on
opinion.

**The decision rule.** Assigning $\hat x$ to $c_2$ is an error with probability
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

The lecture illustrates this with the classic Duda-Hart pair of plots: class-conditional
densities on the left, posteriors (summing to 1 at every $x$) on the right. The curve tags read
"$P(c_1)$" and "$P(c_2)$" in both plots, but they only name the class; the axis labels
$P(\hat x \mid c_j)$ and $P(c_j \mid \hat x)$ say what is plotted. Comparing the plots shows the
priors at work: near $x \approx 10.5$ the left plot favours $c_1$ (red is higher) but the right
plot favours $c_2$, because a larger prior on $c_2$ outweighed a likelihood ratio that pointed
the other way.

Logistic regression is **discriminative**: it
models the posterior $P(y \mid x)$ directly, with no priors or class-conditionals. Bayesian
decision theory here is **generative**: it builds the posterior from those pieces. They can
describe the same thing. With Gaussian class-conditionals sharing a covariance matrix,
$\log\frac{P(c_1 \mid x)}{P(c_2 \mid x)}$ is linear in $x$, so the posterior is *exactly*
$\sigma(w^{\mathsf T}x)$ for some $w$ (a standard result, not derived in this lecture).
Thresholding logistic regression at 0.5 is then the decision rule above.

> **Beyond the lecture.** The apples-and-oranges training set is balanced, so the model learns
> posteriors under priors of $\tfrac12$. If apples are rarer on the belt, the learned
> probabilities are off by exactly the prior ratio. Posterior odds are likelihood ratio times
> prior odds, so the correction is to add $\log\frac{P(c_1)}{P(c_2)}$ to $w^{\mathsf T}x$,
> assuming each class looks the same in training as on the belt.

### Which threshold is right?

Now the threshold question from the error-metrics part can be answered.

The general setting: observations $x \in \mathbb R^d$; classes $\{c_1, \dots, c_k\}$; actions
$\{\alpha_1, \dots, \alpha_a\}$, which can include something other than classifying, such as
**rejection** (refusing to decide and handing the case to a human); and a loss
$\lambda(\alpha_i \mid c_j) = \lambda_{ij}$ for taking action $\alpha_i$ when the truth is
$c_j$. The **conditional risk** of an action is its expected loss given what was observed:

$$
R(\alpha_i \mid x) = \sum_{j=1}^{k} \lambda(\alpha_i \mid c_j)\,P(c_j \mid x).
$$

The sum averages $\lambda_{ij}$ over the true state, weighted by the posterior. For a rule
$\alpha(x)$, the **overall risk** is $R = \int R(\alpha(x) \mid x)\,P(x)\,dx$. The **Bayes
decision rule** computes $R(\alpha_i \mid x)$ for every action and takes the smallest,
pointwise, which minimizes $R$. No rule does better.

Take two classes and two actions, with zero loss for correct decisions. Write
$p = P(c_1 \mid x)$, and let $\lambda_{12}$ be the cost of choosing $c_1$ when the truth is
$c_2$ (a false positive, if $c_1$ is the positive class) and $\lambda_{21}$ the cost of a false
negative. Then

$$
R(\alpha_1 \mid x) = \lambda_{12}(1 - p),
\qquad
R(\alpha_2 \mid x) = \lambda_{21}\,p,
$$

and choosing $c_1$ has lower risk exactly when

$$
p > \theta^\ast = \frac{\lambda_{12}}{\lambda_{12} + \lambda_{21}} .
$$

With equal costs, $\theta^\ast = \tfrac12$. So the obvious threshold is correct only when the
two errors cost the same. Apply this to L4's cost matrices, with $c_1$ = "it's you":

| | false accept costs | false reject costs | accept when $P(\text{you} \mid x) >$ |
|---|---|---|---|
| Supermarket | 1 | 10 | $\tfrac{1}{11} \approx 0.09$ |
| CIA | 1000 | 10 | $\tfrac{1000}{1010} \approx 0.99$ |

The same model and probabilities give thresholds of 0.09 and 0.99, L4's "opposite" operating
points with numbers on them. The formula holds only if $\sigma(w^{\mathsf T}x)$ is a
well-calibrated probability. When it is not, reading the operating point off a validation ROC
is the practical substitute.

## Practice

```artifact src=demos/practice-07.jsx math
```

---

> **About this note.** The lecture's outline has four parts: logistic regression, gradient
> descent (batch, stochastic, mini-batch), non-linear transformations, and error measures. It
> runs past that outline into the probabilistic interpretation (Bayes' theorem, Bayesian
> decision theory). The syllabus splits the material over 09/29 (logistic regression,
> optimization), 10/01 (error metrics) and 10/06 (probabilistic interpretation). It also lists
> **multi-class** losses under 09/29, which the lecture never covers; softmax first appears in
> Lab 3 (10/02). The gradient descent and non-linear transform material, and the logistic loss
> derivation, are adapted from *Learning from Data* (LFD), as in L6.
>
> Next up: Lecture 9 reopens with the Bayesian decision theory above and goes on to MAP and
> Bayesian linear regression:
> [note 9](note.html?course=CSCI-UA-473&note=09-probabilistic-interpretation). Lab 3 on 10/02
> codes logistic regression and softmax, and PA 1 is due that day.
