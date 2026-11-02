---
title: "11 - Support Vector Machines: Margins, Hinge Loss & the Dual"
date: "2026-10-13"
---

## Many lines separate the data: which one?

The perceptron from
[note 3](note.html?course=CSCI-UA-473&note=03-components-of-learning) finds a separating
hyperplane whenever one exists and stops at the first one it reaches. Many lines separate
the same training set, and nothing says the first one found is the best. The lecture asks
whether there is a best linear separator, which is the gap note 3 left open.

The SVM picks the line that classifies every training point correctly **and** is as far as
possible from the closest of them. That distance is the **margin**: no training point lies
closer to the line.

Three ideas carry the note. A large margin should generalize better. Finding it
is a convex optimization problem with an efficient solver. And the solution uses the data
only through dot products, which is what makes kernels work. The dual section shows where
the dot products appear, and the last section uses them.

The lecture asserts the first idea ("clean theory") without giving the theory. One version,
from VC theory (named in
[note 4](note.html?course=CSCI-UA-473&note=04-feasibility-of-learning) and not covered in
this course): if every input lies in a ball of radius $R$, the hyperplanes that separate
the data with margin at least $\gamma$ have VC dimension at most about
$R^2/\gamma^2 + 1$, however large the input dimension $d$ is. A wide margin acts like a
small hypothesis set, even in a huge feature space.

## How far is a point from a hyperplane?

Measuring a margin needs a distance. The notation is: labels $y \in \{-1, +1\}$, parameters
$\theta = [w, b]$ with the bias kept separate from $w$, and the classifier
$h(x) = \operatorname{sign}(w^{\mathsf T}x + b)$. The hyperplane is
$H = \{x : w^{\mathsf T}x + b = 0\}$.

The vector $w$ is perpendicular to $H$: for any two points $x_a, x_b \in H$,
$w^{\mathsf T}(x_a - x_b) = (-b) - (-b) = 0$. So the shortest path from a point $x$ to $H$
runs along $w$, and its foot on $H$ is $x^0 = x - \alpha w$ for some number $\alpha$.
Since $x^0$ lies on $H$,

$$
w^{\mathsf T}(x - \alpha w) + b = 0
\quad\Longrightarrow\quad
\alpha = \frac{w^{\mathsf T}x + b}{w^{\mathsf T}w},
$$

and the distance is the length of $\alpha w$:

$$
\lVert x - x^0\rVert_2 = \lvert\alpha\rvert\,\lVert w\rVert_2 = \frac{\lvert w^{\mathsf T}x + b\rvert}{\lVert w\rVert_2}.
$$

For $w = (3, 4)$, $b = -5$ and $x = (3, 4)$: $w^{\mathsf T}x + b = 20$ and
$\lVert w\rVert = 5$, so the distance is $4$. The foot is $x^0 = x - 0.8\,w = (0.6, 0.8)$,
and $3(0.6) + 4(0.8) - 5 = 0$ confirms it is on $H$.

Dropping the absolute value and multiplying by the label gives the **signed** distance,
$y(w^{\mathsf T}x + b)/\lVert w\rVert$, positive exactly when $x$ is on its own class's
side. Two quantities are easy to confuse here, and the lecture confuses them when it interprets
the optimization problem below:

| | Formula | Changes if $(w, b)$ is scaled by $\beta > 0$? |
|---|---|---|
| functional margin | $y(w^{\mathsf T}x + b)$ | yes, by the factor $\beta$ |
| geometric margin (a distance) | $y(w^{\mathsf T}x + b)/\lVert w\rVert$ | no |

The functional margin is the "margin" in
[note 7](note.html?course=CSCI-UA-473&note=07-linear-classification)'s loss, with the bias
written out.

## The margin of a hyperplane

The margin of $(w, b)$ on the data set $D$ is the distance to the closest
point:

$$
\gamma(w, b) = \min_{x \in D} \frac{\lvert w^{\mathsf T}x + b\rvert}{\lVert w\rVert_2}.
$$

Scaling $(w, b)$ by any $\beta \ne 0$ changes neither $H$ nor $\gamma$, as the lecture says.
A negative $\beta$ flips every prediction, though, and $\gamma$ cannot see that because of
the absolute value. Correct classification therefore has to be a separate constraint
(next section).

The lecture's last claim is that the maximum-margin hyperplane sits exactly halfway between
the two classes. If it were closer to one class, shifting it toward the other class would
increase its distance to the nearer one, so $\gamma$ was not maximal.

## Maximum margin as an optimization problem

Assume $D$ is linearly separable. Maximize the margin over the hyperplanes
that classify every point correctly:

$$
\begin{gathered}
\max_{w, b}\ \frac{1}{\lVert w\rVert_2}\,\min_{i} \lvert w^{\mathsf T}x^i + b\rvert \\
\text{such that}\quad y^i(w^{\mathsf T}x^i + b) \ge 0 \ \ \forall i.
\end{gathered}
$$

The nested max and min are awkward. Since scaling does not change the hyperplane, choose
the scale with $\min_i \lvert w^{\mathsf T}x^i + b\rvert = 1$. The objective becomes
$1/\lVert w\rVert$.

Maximizing $1/\lVert w\rVert$ has the same optimizer as minimizing
$\lVert w\rVert$, and as minimizing $w^{\mathsf T}w$. The lecture chains the three with
"$=$":

$$
\max_{w, b}\gamma(w, b) = \max_{w, b}\frac{1}{\lVert w\rVert_2}\cdot 1 = \min_{w, b}\lVert w\rVert_2 = \min_{w, b} w^{\mathsf T}w,
$$

but the optimal values differ; only the optimizer is shared. The square is
there because $w^{\mathsf T}w$ is a smooth quadratic, while $\lVert w\rVert$ has a kink
at $0$.

The lecture then says "one can show" that the problem reduces to

$$
\min_{w, b}\ w^{\mathsf T}w
\quad\text{such that}\quad y^i(w^{\mathsf T}x^i + b) \ge 1 \ \ \forall i.
$$

The argument takes two steps. A pair that classifies every point correctly with
$\min_i \lvert w^{\mathsf T}x^i + b\rvert = 1$ has
$y^i(w^{\mathsf T}x^i + b) = \lvert w^{\mathsf T}x^i + b\rvert \ge 1$ for every $i$, so it
is feasible here. Conversely, at the optimum of this problem some constraint holds with
equality (the argument in the next section), so $\min_i \lvert w^{\mathsf T}x^i + b\rvert = 1$
and the solution is feasible for the original problem. The two problems have the same
solution.

The lecture's commentary on this problem needs two corrections:

- It reads the solution as putting every point "at least 1 unit away from the
  hyperplane". What the constraint bounds by 1 is the *functional* margin. Distances are
  at least $1/\lVert w\rVert$, so the optimal margin is $\gamma = 1/\lVert w^\ast\rVert$,
  and the empty band between the lines $w^{\mathsf T}x + b = \pm 1$ is
  $2/\lVert w^\ast\rVert$ wide.
- It says the problem has "a unique solution". That holds when both classes are present.
  Strict convexity of the objective in $w$ makes $w^\ast$ unique, and $b^\ast$ is pinned
  down because each class has a point on its margin line. This is a **quadratic
  program**, a quadratic objective under linear constraints. General solvers handle it,
  and so does SMO, a specialized algorithm that the demo below uses.

### A worked example: six points

Six points, three in each class:

| Point | $x$ | $y$ |
|---|---|---|
| A | $(3, 1)$ | $+1$ |
| B | $(3, -1)$ | $+1$ |
| C | $(4, 0)$ | $+1$ |
| D | $(1, 0)$ | $-1$ |
| E | $(0, 1)$ | $-1$ |
| F | $(0, -1)$ | $-1$ |

Which line is the maximum-margin separator, and which points end up on its margin lines?

<details>
<summary><b>Answer</b></summary>

The two classes come closest between D and the segment AB, a gap of 2, so the best line
is $x_1 = 2$, halfway between. Scaled so the closest points have functional margin 1,
that is $w^\ast = (1, 0)$ and $b^\ast = -2$, with margin $\gamma = 1/\lVert w^\ast\rVert = 1$.
A, B and D lie on the margin lines; C, E and F are farther out.

| Point | $x$ | $y$ | $y(w^{\ast\mathsf T}x + b^\ast)$ |
|---|---|---|---|
| A | $(3, 1)$ | $+1$ | $1$ |
| B | $(3, -1)$ | $+1$ | $1$ |
| C | $(4, 0)$ | $+1$ | $2$ |
| D | $(1, 0)$ | $-1$ | $1$ |
| E | $(0, 1)$ | $-1$ | $2$ |
| F | $(0, -1)$ | $-1$ | $2$ |

</details>

The next two sections reuse this example.

```artifact src=demos/svm-six-points.jsx static math
```

> **Beyond the lecture.** The constraint $\ge 0$ in the first formulation admits
> $w = 0, b = 0$ (where $\gamma$ is $0/0$) and lines
> through a training point; classifying correctly means $> 0$. On separable data the
> maximum margin is positive, so the optimizer never goes near those cases and the slip is
> harmless.

## Support vectors: which points the solution depends on

In the six-point example only A, B and D sit on the margin lines. At the optimum some
constraints hold with equality, $y^i(w^{\mathsf T}x^i + b) = 1$ (**active**, or tight), and
the rest hold strictly (**inactive**). At least one must be active: if all were strict,
dividing $(w, b)$ by $\min_i y^i(w^{\mathsf T}x^i + b) > 1$ would keep every constraint
satisfied and lower $w^{\mathsf T}w$. In fact each class has an active point. If only one
class did, moving the hyperplane slightly away from that class would make every constraint
strict, and the same rescaling would lower the objective.

The points with active constraints lie on the two margin lines. They are the **support
vectors**, the points circled in the lecture's figure of a separating line and its margin.

### The Lagrangian and the KKT conditions

To see exactly how much each point matters, attach a multiplier $\alpha_i$ to each
constraint. The conditions that characterize the optimum are the Karush-Kuhn-Tucker (KKT)
conditions. The lecture first writes the Lagrangian for $\min_{w,b} w^{\mathsf T}w$ as

$$
\min_{w, b, \alpha} L(\alpha, w, b) = \min_{w, b, \alpha}\Big[w^{\mathsf T}w - \sum_{i=1}^{N} \alpha_i\big(y^i(w^{\mathsf T}x^i + b) - 1\big)\Big],
$$

with $\nabla_w L = w - \sum_i \alpha_i y^i x^i = 0 \Rightarrow w^\ast = \sum_i \alpha_i^\ast y^i x^i$
and $\nabla_b L = -\sum_i \alpha_i y^i = 0$. It redoes this later (in the dual section) with
the conventional factor of $\tfrac12$, and that version is the one to use:

$$
L(w, b, \alpha) = \tfrac12\,w^{\mathsf T}w - \sum_{i=1}^{N} \alpha_i\big(y^i(w^{\mathsf T}x^i + b) - 1\big),
\qquad \alpha_i \ge 0.
$$

Setting the gradients to zero:

$$
\begin{gathered}
\nabla_w L = w - \sum_i \alpha_i y^i x^i = 0 \ \Longrightarrow\ w^\ast = \sum_{i=1}^{N} \alpha_i^\ast y^i x^i, \\
\nabla_b L = -\sum_i \alpha_i y^i = 0.
\end{gathered}
$$

The lecture's "complimentarity condition" (sic) is **complementary slackness**. At the optimum,

$$
\alpha_i^\ast\,\big[y^i(w^{\ast\mathsf T}x^i + b^\ast) - 1\big] = 0 \quad \forall i.
$$

Each product is zero, so an inactive constraint forces $\alpha_i^\ast = 0$. The lecture
also states the converse, that an active constraint means $\alpha_i \ne 0$ (these points are the
support vectors), and that does not follow. Add a seventh positive point G $= (3, 0)$ to the example, on the margin line
between A and B. The solution $w^\ast = (1, 0)$, $b^\ast = -2$ does not change, and both
$(\alpha_A, \alpha_B, \alpha_D, \alpha_G) = (\tfrac14, \tfrac14, \tfrac12, 0)$ and
$(0, 0, \tfrac12, \tfrac12)$ satisfy every KKT condition. In the first, G is active with
$\alpha_G = 0$; in the second, A and B are. Only one direction holds:

$$
\begin{gathered}
\alpha_i^\ast > 0 \;\Longrightarrow\; \text{point } i \text{ is on the margin}, \\
\text{point } i \text{ is off the margin} \;\Longrightarrow\; \alpha_i^\ast = 0.
\end{gathered}
$$

The usual definition of a support vector is a point with $\alpha_i^\ast > 0$.

For the original six points the multipliers are unique. $w^\ast = (1, 0)$ requires
$\alpha_A(3, 1) + \alpha_B(3, -1) - \alpha_D(1, 0) = (1, 0)$, and $\sum_i \alpha_i y^i = 0$
requires $\alpha_A + \alpha_B = \alpha_D$. The second coordinate gives
$\alpha_A = \alpha_B$, then $6\alpha_A - 2\alpha_A = 1$, so $\alpha_A = \alpha_B = \tfrac14$
and $\alpha_D = \tfrac12$. C, E and F get 0.

Since $w^\ast$ is a combination of the support vectors alone, deleting every other
training point and retraining gives back the same hyperplane. In logistic regression, by
contrast, every point contributes to the gradient however far it is from the line.

The lecture skips one consequence. Removing a non-support vector from the training set
changes nothing, so the retrained model still classifies that point correctly. Only
support vectors can be misclassified when held out, and the leave-one-out error of
[note 6](note.html?course=CSCI-UA-473&note=06-overfitting-validation) is at most
$\#\text{support vectors}/N$.

> **Beyond the lecture.** The first Lagrangian above differs from the second in three places:
>
> 1. Its objective is $w^{\mathsf T}w$ without the $\tfrac12$. With gradient $2w$, its
>    $w^\ast$ should be $\tfrac12\sum_i \alpha_i y^i x^i$. Since the factor only rescales
>    the $\alpha_i$, the later version repairs it silently.
> 2. It writes $\min_{w, b, \alpha} L$. The multipliers are maximized: the problem is
>    $\min_{w,b}\max_{\alpha \ge 0} L$. For fixed $(w, b)$, the inner max is
>    $\tfrac12 w^{\mathsf T}w$ if every constraint holds and $+\infty$ otherwise, which is
>    the original problem. Minimizing over $\alpha$ would send the multiplier of every
>    strictly satisfied constraint to $+\infty$, and $L$ to $-\infty$.
> 3. It leaves out $\alpha_i \ge 0$, which the inner max in item 2 depends on.

## Prediction

A new point $x^0$ gets $\operatorname{sign}(g)$ with
$g = w^{\ast\mathsf T}x^0 + b^\ast$. Substituting $w^\ast = \sum_i \alpha_i^\ast y^i x^i$:

$$
g = \sum_{i=1}^{N} \alpha_i^\ast y^i\,(x^{i\mathsf T}x^0) + b^\ast,
$$

where only the support vectors contribute. The lecture never says how to get $b^\ast$. Any
support vector $s$ satisfies $y^s(w^{\ast\mathsf T}x^s + b^\ast) = 1$, so
$b^\ast = y^s - w^{\ast\mathsf T}x^s$ (using $1/y^s = y^s$). In the example, D gives
$b^\ast = -1 - 1 = -2$. Solvers average this over the support vectors for numerical
stability.

For $x^0 = (2.5, 3)$, the three support vectors give
$\tfrac14(7.5 + 3) + \tfrac14(7.5 - 3) - \tfrac12(2.5) - 2 = 0.5$, so class $+1$, matching
$w^{\ast\mathsf T}x^0 + b^\ast = 2.5 - 2$.

The lecture calls the sum "a better, more efficient way". For a plain linear SVM it is
slower: $w^\ast$ is computed once, after which each prediction costs $d$
multiplications, against $d$ for **each** support vector in the sum. The sum is worth
having because it uses the inputs only through the dot products $x^{i\mathsf T}x^0$, so it
still works when $w^\ast$ lives in a feature space too large to store. That is the kernel
section.

## What if the classes overlap?

Everything so far assumed a separable $D$. With overlapping classes, no $(w, b)$ satisfies
every constraint $y^i(w^{\mathsf T}x^i + b) \ge 1$. The lecture says "all the constraints
get violated by $w, b, \alpha$", which overstates it: the constraints cannot all hold **at
once**, most points can still be classified correctly, and $\alpha$ is not part of the
constraints.

### Why not just count the mistakes?

The obvious fix is to minimize the number of training mistakes, the 0-1 loss
$\sum_i \ell_{0,1}(y^i, w^{\mathsf T}x^i + b)$. The lecture's first version, minimizing
the number of mistakes subject to $y^i(w^{\mathsf T}x^i + b) \ge 1$, contradicts itself, since every
constraint holding would mean no mistakes to count. Its second version, the 0-1 loss with
no constraints, is the intended one. Minimizing it is NP-hard in the worst case, and the
flat steps in
[note 4](note.html?course=CSCI-UA-473&note=04-feasibility-of-learning)'s loss figure show
why gradient methods cannot help: the gradient is zero almost everywhere.

### Slack variables: breaking the rules, for a price

Give each point a **slack** $\xi_i \ge 0$, the amount by which it may
violate its constraint, and charge for it:

$$
\begin{gathered}
\min_{w, b, \xi}\ w^{\mathsf T}w + C\sum_{i=1}^{N}\xi_i \\
\text{such that}\quad y^i(w^{\mathsf T}x^i + b) \ge 1 - \xi_i,\quad \xi_i \ge 0.
\end{gathered}
$$

This is the **soft-margin** SVM. The lecture says "let's ignore that we are looking for the
largest margin classifier", yet the $w^{\mathsf T}w$ term is still the margin term. What
changes is that the margin may be violated, at a price of $C$ per unit of slack.

| $\xi_i$ | Where point $i$ is |
|---|---|
| $0$ | on or beyond its own margin line |
| between $0$ and $1$ | inside the band, still on the correct side |
| $1$ | on the decision boundary |
| greater than $1$ | on the wrong side: a training error |

So $\sum_i \xi_i$ is at least the number of training errors. $C$ sets the trade-off:

- Large $C$ makes violations expensive. On separable data, a large enough $C$ gives back
  the hard-margin solution, whatever the margin costs.
- Small $C$ lets $\lVert w\rVert$ dominate, so the margin widens and more points sit
  inside it or across it.

As $C$ grows, the margin $1/\lVert w^\ast\rVert$ never widens and the total slack never
grows. The lecture does not prove this, and the proof is two inequalities: the optimum at
$C_1 < C_2$ is no worse than the optimum at $C_2$ under $C_1$'s objective, and vice
versa. Adding the two gives the slack claim, and the first then gives the margin claim.

### The hinge loss

At the optimum each $\xi_i$ is as small as its constraints allow:
$\xi_i = 0$ if $y^i(w^{\mathsf T}x^i + b) \ge 1$, and
$\xi_i = 1 - y^i(w^{\mathsf T}x^i + b)$ otherwise. Together,

$$
\xi_i = \max\big[0,\ 1 - y^i(w^{\mathsf T}x^i + b)\big],
$$

the **hinge loss** of the functional margin $m_i = y^i(w^{\mathsf T}x^i + b)$.
Substituting it removes the constraints:

$$
\min_{w, b}\ w^{\mathsf T}w + C\sum_{i=1}^{N} \max\big[0,\ 1 - y^i(w^{\mathsf T}x^i + b)\big].
$$

The lecture still writes $\min_{w, b, \xi_i}$ for this last problem, but $\xi$ has been
eliminated; the problem is over $w$ and $b$ only.

Divide by $C$ and this is **regularized empirical risk minimization**, the form of
[note 0](note.html?course=CSCI-UA-473&note=00): the summed hinge loss plus
$\lambda\lVert w\rVert^2$ with $\lambda = 1/C$ (or $1/(CN)$ for the average loss). That
penalty is the ridge penalty of
[note 5](note.html?course=CSCI-UA-473&note=05-linear-regression), so a large $C$ means
weak regularization. The SVM is a linear classifier with a particular loss and an L2
penalty, and L2-regularized logistic regression is the same model with the log loss in
place of the hinge. The figure draws the 0-1 loss, the hinge and the log loss against the
margin $m$. Follow each curve to the right of $m = 1$ and see which of them reach zero.

```artifact src=demos/hinge-vs-log.jsx static math
```

The same three losses at five margins:

| Margin $m$ | $-1$ | $0$ | $0.5$ | $1$ | $2$ |
|---|---|---|---|---|---|
| 0-1 loss | $1$ | $1$ | $0$ | $0$ | $0$ |
| hinge, $\max(0, 1 - m)$ | $2$ | $1$ | $0.5$ | $0$ | $0$ |
| log loss, $\log(1 + e^{-m})$ | $1.313$ | $0.693$ | $0.474$ | $0.313$ | $0.127$ |

The hinge and the log loss are both convex, and both bound the 0-1 loss from above (the
log loss after switching to base 2, so that it equals 1 at $m = 0$). They differ on the
right. The hinge is **exactly
zero** from $m = 1$ on, so a point safely past the margin contributes nothing, which is
where the sparsity of support vectors comes from. The log loss is never zero, so every
point keeps pulling on $w$. The hinge also has a kink at $m = 1$, so gradient descent on it
uses a subgradient: $-y^i x^i$ for points with $m_i < 1$ and $0$ for the rest.

The demo fits the soft-margin SVM to three small data sets, with $C$ on a slider. The
perceptron button draws note 3's answer on the same data. The question at the top of the
demo is about what shrinking $C$ does to the support vectors.

```artifact src=demos/svm-margin.jsx
```

- **Separable.** From about $C = 0.8$ upward the solution is the hard margin: three
  support vectors and a margin of $0.823$. The perceptron stops after two updates, at a
  line whose closest point is only $0.619$ away. Both lines classify every training
  point correctly.
- **One outlier.** A single positive point among the negatives, placed so the data stays
  separable. From about $C = 32$ the boundary tilts to separate it and the margin drops to
  $0.138$. Near $C = 0.3$ the outlier is a training error and the margin is $1.07$. One
  point moves a hard-margin SVM this far because it becomes a support vector, which is a
  reason to keep $C$ moderate even on separable data.
- **Overlapping.** No $C$ removes every error. Lowering $C$ widens the band, and every
  point inside the band or past it becomes a support vector with $\alpha_i = C$.

## The dual problem

Back in the separable case, with the $\tfrac12$, substitute $w = \sum_i \alpha_i y^i x^i$
into the Lagrangian:

$$
L = \sum_{i=1}^{N}\alpha_i - \tfrac12\sum_{i,j=1}^{N} \alpha_i\alpha_j y^i y^j\,(x^{i\mathsf T}x^j) - b\sum_{i=1}^{N}\alpha_i y^i.
$$

The last term vanishes because $\sum_i \alpha_i y^i = 0$. The lecture still calls the
result $L(\alpha, w, b)$, but $w$ and $b$ are gone: it is a function of $\alpha$ alone,
the **dual function**. The **dual problem** maximizes it:

$$
\begin{gathered}
\max_{\alpha}\ \sum_{i=1}^{N}\alpha_i - \tfrac12\sum_{i,j=1}^{N} \alpha_i\alpha_j y^i y^j\,(x^{i\mathsf T}x^j) \\
\text{such that}\quad \alpha_i \ge 0,\quad \sum_{i=1}^{N}\alpha_i y^i = 0.
\end{gathered}
$$

The lecture calls the dot product "the key to SVM optimization and inference", and that is
why the dual matters here. The training data enter the dual **only** through the dot
products $x^{i\mathsf T}x^j$, and prediction (above) only through $x^{i\mathsf T}x^0$.

For a convex quadratic program like this one, the primal and dual optima are equal. In
the six-point example the primal value is $\tfrac12\lVert w^\ast\rVert^2 = \tfrac12$, and
the dual value is $\sum_i\alpha_i - \tfrac12\lVert w^\ast\rVert^2 = 1 - \tfrac12 = \tfrac12$.

The lecture leaves out the soft-margin dual. With the objective
$\tfrac12 w^{\mathsf T}w + C\sum_i \xi_i$, it is the same problem with one change,
$0 \le \alpha_i \le C$. (A multiplier $\mu_i \ge 0$ for each $\xi_i \ge 0$ gives
$C - \alpha_i - \mu_i = 0$ when the gradient in $\xi_i$ is set to zero.) The points then
come in three kinds: $\alpha_i = 0$ outside the band, $0 < \alpha_i < C$ exactly on a
margin line, and $\alpha_i = C$ inside the band or past it. The demo's solver works on
this dual, two multipliers at a time.

## Can a linear SVM draw a curved boundary?

To learn a non-linear boundary, map the inputs to a feature space,
$x \mapsto \Phi(x)$, and run the linear SVM there. That is the feature transform of
[note 7](note.html?course=CSCI-UA-473&note=07-linear-classification), where a circle in
$x$-space becomes a line in $z$-space. Everywhere above, $x^{i\mathsf T}x^j$ becomes
$\Phi(x^i)^{\mathsf T}\Phi(x^j)$. A **kernel** computes that dot product without
forming $\Phi$:

$$
K(x, z) = \Phi(x)^{\mathsf T}\Phi(z).
$$

In two dimensions, take $K(x, z) = (x^{\mathsf T}z)^2$. Is there a $\Phi$ whose dot product
gives exactly this?

<details>
<summary><b>Answer</b></summary>

Expanding,

$$
\begin{gathered}
(x_1 z_1 + x_2 z_2)^2 = x_1^2 z_1^2 + 2x_1x_2z_1z_2 + x_2^2z_2^2 = \Phi(x)^{\mathsf T}\Phi(z), \\
\Phi(x) = \big(x_1^2,\ \sqrt2\,x_1x_2,\ x_2^2\big).
\end{gathered}
$$

With $x = (1, 2)$ and $z = (3, 1)$: $x^{\mathsf T}z = 5$, so $K = 25$, and
$\Phi(x)^{\mathsf T}\Phi(z) = 1 \cdot 9 + 2\sqrt2 \cdot 3\sqrt2 + 4 \cdot 1 = 9 + 12 + 4 = 25$.

</details>

The saving grows quickly with the dimension. $(x^{\mathsf T}z)^3$ in $d = 100$ dimensions
is a dot product in the space of all degree-3 monomials, which has
$\binom{102}{3} = 171{,}700$ coordinates, and the kernel computes it with 100
multiplications and a cube. The Gaussian kernel $\exp(-\lVert x - z\rVert^2/2\sigma^2)$
corresponds to a $\Phi$ with infinitely many coordinates. There $w^\ast$ cannot be formed
at all, and the dual is the only way to train and predict:

$$
g(x^0) = \sum_{i} \alpha_i^\ast y^i\, K(x^i, x^0) + b^\ast.
$$

Which functions $K$ are valid kernels, and how to choose one, is
[note 12](note.html?course=CSCI-UA-473&note=12-kernels).

The lecture writes the kernel as $\Phi(x^i)\cdot\Phi(x^j) = K_\theta(x^i, x^j)$; the
subscript stands for the kernel's own settings, such as a polynomial degree.

## Practice

Questions keyed to the places the lecture is easiest to misread.

```artifact src=demos/practice-11.jsx math
```

---

> **About this note.** The lecture covers the max-margin idea, the distance from a point to a
> hyperplane, the margin, the optimization problem and its support vectors, prediction,
> non-separable data and the hinge loss. It ends by naming the kernel trick, which
> Prof. Chopra will cover in separate lecture notes marked "Required Reading". Those notes
> (Cynthia Rudin's, posted 10/15) and the 10/15 lecture are in
> [note 12](note.html?course=CSCI-UA-473&note=12-kernels); the last section here only sets
> up the idea. Cho's section 1.3.2 (see [note 0](note.html?course=CSCI-UA-473&note=00))
> derives the hinge-loss objective in about a page. The derivations have a few slips, mostly
> missing constants and quantifiers. Each one is flagged where it occurs.
