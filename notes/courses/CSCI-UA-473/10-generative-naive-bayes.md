---
title: "10 - Probabilistic Interpretation 2: Generative Models & Naive Bayes"
date: "2026-10-08"
---

## Model the boundary or model the classes?

To tell apples from oranges, there are two routes. One finds the boundary between the classes
and checks which side a new $x^0$ falls on (**discriminative**). The other models what each
class looks like and picks the class that best explains $x^0$ (**generative**).

### Discriminative learning

Model the conditional $P(y \mid x;\, \theta)$ directly and fit $\theta$ by
maximizing the **conditional likelihood** of the training labels. Logistic regression from
[note 7](note.html?course=CSCI-UA-473&note=07-linear-classification) is the lecture's example.

The lecture's objective is

$$
\max_\theta\ \log \prod_{i=1}^{N} \frac{1}{1 + e^{-\theta^{\mathsf T}x^i}},
$$

which has no $y^i$ in it. That is an error: each factor is $P(y = 1 \mid x^i;\, \theta)$, whatever the
label of example $i$ is, so maximizing it pushes every training point toward class 1.
With a bias feature the product approaches its supremum of 1 as $\theta_0 \to \infty$,
which predicts class 1 everywhere. The labels have to appear. With $y \in \{0, 1\}$:

$$
\max_\theta \sum_{i=1}^{N} \Big[y^i \log \sigma(\theta^{\mathsf T}x^i) + (1 - y^i)\log\big(1 - \sigma(\theta^{\mathsf T}x^i)\big)\Big],
$$

and with note 7's $\pm 1$ labels it is $\max_\theta \sum_i \log \sigma(y^i\,\theta^{\mathsf T}x^i)$,
the negative of note 7's cross-entropy.

### Generative learning

Model the **joint** distribution instead, factored as class-conditional times
class prior:

$$
P(x, y;\, \theta) = P(x \mid y;\, \theta)\,P(y).
$$

Classify with Bayes' rule, the decision theory from
[note 7](note.html?course=CSCI-UA-473&note=07-linear-classification):

$$
P(y \mid x) = \frac{P(x \mid y;\, \theta)\,P(y)}{P(x)},
\qquad
P(x) = P(x \mid y = 1;\, \theta)\,P(y = 1) + P(x \mid y = 0;\, \theta)\,P(y = 0).
$$

The lecture never says how $\theta$ is fit. The answer is maximum likelihood again, on the
**joint** likelihood:

$$
\max_\theta \sum_{i=1}^{N} \log P(x^i, y^i;\, \theta)
= \max_\theta \sum_{i=1}^{N} \Big[\log P(x^i \mid y^i;\, \theta) + \log P(y^i)\Big].
$$

When each class has its own parameters, this sum splits by class: class 1's model is fit
to the class-1 examples alone, class 0's to the class-0 examples alone, and the prior to
the label counts. No class ever sees the other's data during training. The two classes
only meet at prediction time, inside Bayes' rule.

Note 7 already called Bayesian decision theory generative, and the lecture now names it. The
lecture writes $P(y)$ without parameters, but the class prior is estimated from data too;
the naive Bayes section below gives it a parameter $\theta_y$.

### Is the boundary where the two curves cross?

The lecture's figure shows two hand-drawn class-conditional densities, $P(x \mid y = 0)$ and
$P(x \mid y = 1)$, over one feature, with the decision boundary where they cross. A
generative model learns the two curves, and the boundary comes out of them. Suppose class 1
turns out to be three times as common as class 0. Does the boundary stay where the curves cross?

<details>
<summary><b>Answer</b></summary>

No. That crossing is the boundary only when the classes are equally likely. The rule compares
$P(x \mid y)\,P(y)$, so the boundary is where

$$
P(x \mid y = 1)\,P(y = 1) = P(x \mid y = 0)\,P(y = 0).
$$

</details>

Drag $P(y = 1)$ and watch the solid boundary move away from the dashed line where the
unweighted curves cross. The box in the figure asks how many boundary points the lecture's curves have at 3 : 1.

```artifact src=demos/prior-boundary.jsx
```

- **Equal priors.** The boundary is that crossing, and the error is the same either
  way.
- **3 : 1 for class 1.** Class 1's curve grows, the boundary moves into class 0's
  territory, and class 1's small left bump wins a region of its own: three boundary points.
  Keeping the equal-prior crossing here costs about 5 points of error.
- **Equal-width bells.** For $\mathcal N(-1, 1)$ and $\mathcal N(1, 1)$ the boundary is always one point, at
  $\tfrac12\log\frac{P(y = 0)}{P(y = 1)}$, and the posterior is a sigmoid in $x$. The last
  section of this note explains why.

A cost matrix moves the boundary the same way a prior does (note 7's $\theta^\ast$).

### Side by side, for reference

| | Discriminative | Generative |
|---|---|---|
| Models | $P(y \mid x;\, \theta)$, or just a boundary | $P(x \mid y;\, \theta)$ and $P(y)$ |
| Fit by maximizing | $\prod_i P(y^i \mid x^i;\, \theta)$ | $\prod_i P(x^i, y^i;\, \theta)$ |
| Predicts with | the model directly | Bayes' rule |
| Can sample new $x$ | no | yes: draw $y$, then $x$ given $y$ |
| Example | logistic regression | naive Bayes |

The "generative" name comes from the fourth row: a model of $P(x \mid y)$ can produce new
inputs.

> **Beyond the lecture.** Ng and Jordan (2001): naive Bayes gets close to its best error with fewer
> training examples than logistic regression, but when its assumptions are wrong, logistic
> regression reaches a lower error given enough data.

The lecture says "the separating hyperplane", but a discriminative boundary need not be
linear. What makes a model discriminative is that it never models the inputs themselves.
The perceptron and the SVMs coming next week are also discriminative, because they find a
boundary, but they output no probability at all, so they fall outside the definition above (a probability model of $P(y \mid x)$).

## Can we model all the features at once?

With $d$ features, $x = [x_1, \ldots, x_d]$, the generative recipe needs
$P(x \mid y)$, a joint distribution over all $d$ features at once. For binary features,
$x \in \{0, 1\}^d$, that is a table with $2^d$ entries per class. Most of
the $2^d$ possible inputs never appear in any training set, so their entries could not be
estimated even if they could be stored.

The lecture counts $2^d$ parameters. The entries sum to 1, so a class needs $2^d - 1$ free
ones, and with two classes plus the prior the full model has $2(2^d - 1) + 1$.

## The naive Bayes assumption

Naive Bayes avoids the table by assuming the features are **conditionally independent given the
class**. The chain rule always holds:

$$
P(x_1, \ldots, x_d \mid y) = P(x_1 \mid y)\,P(x_2 \mid x_1, y)\cdots P(x_d \mid x_1, \ldots, x_{d-1}, y),
$$

and the assumption deletes everything after the bar except $y$:

$$
P(x \mid y) = \prod_{i=1}^{d} P(x_i \mid y),
\qquad
P(x, y) = \Big(\prod_{i=1}^{d} P(x_i \mid y)\Big)\,P(y).
$$

The lecture's figure (from Cornell's CS4780) shows what the assumption buys. Two classes
in 2D are modelled one coordinate at a time: a 1D density for $x_1$ given each class,
another for $x_2$, and each class's 2D model is the product of the two. Below, each 1D
density is a Gaussian, $P(x_i \mid y = c) = \mathcal N(\mu_{i,c}, \sigma_{i,c}^2)$, fitted
to that class's points: **Gaussian naive Bayes**, the usual choice for continuous features.

Switch between the three data sets and compare the solid boundary with the dashed best boundary. The box in the figure asks which data set hurts naive Bayes most.

```artifact src=demos/naive-bayes-2d.jsx
```

- **Independent features.** The assumption is true, and naive Bayes nearly matches the
  best boundary. The small gap is sampling noise and closes as points are added.
- **Correlated features.** Each class lies along a diagonal, but a product of per-axis
  densities cannot represent a correlation, so each class model is an axis-aligned
  ellipse. The best boundary runs along the diagonal between the classes; naive Bayes
  cuts across it, at 15.4% against 4.3% on the default sample. Other samples of 60 points per class give between 5.4% and 17.3%, so redraw a few times.
- **Opposite tilts.** The two classes differ only in the sign of their correlation, so
  every per-feature fit is the same for both and naive Bayes does no better than a coin.
  Adding data does not help: the error is the model's, not the sample's.

> **Beyond the lecture.** The lecture states the assumption pairwise, as $P(x_i \mid y, x_j) = P(x_i \mid y)$ for every
$i \ne j$. That is too weak: the lecture's $d = 3$ derivation uses
$P(x_1 \mid x_2, x_3, y) = P(x_1 \mid y)$, which conditions on two features at once. (It also
writes $n = 3$ where it means $d$.) Pairwise independence does not imply the product. Within one class, let $x_1$ and $x_2$ be
independent fair bits and $x_3 = x_1 \oplus x_2$. Every pair is independent, but $x_3$ is
fixed once $x_1$ and $x_2$ are known: the true $P(x \mid y)$ is $\tfrac14$ on the four
consistent triples and 0 on the other four, while the product of the marginals is $\tfrac18$
on all eight. Naive Bayes needs each feature independent of **all** the others given $y$,
which is exactly the product formula.

## How many parameters does the assumption save?

For binary features, each $P(x_i \mid y = c)$ is a Bernoulli with its own
parameter $\theta_{i \mid y = c} = P(x_i = 1 \mid y = c)$. That is $d$ parameters per
class, $2d$ in total, plus the prior's $\theta_y = P(y = 1)$:

| Model of $P(x \mid y)$ | Parameters, binary $x$, two classes | At $d = 30$ |
|---|---|---|
| Full joint table | $2(2^d - 1) + 1$ | $2{,}147{,}483{,}647$ |
| Naive Bayes | $2d + 1$ | $61$ |

Exponential becomes linear in $d$. The lecture's "2d" leaves out $\theta_y$.

## The classifier

Bayes' decision rule, then the assumption, then logs:

$$
\begin{aligned}
h_\theta(x) &= \arg\max_y P(y \mid x) = \arg\max_y P(x \mid y)\,P(y) \\
&= \arg\max_y \prod_{i=1}^{d} P(x_i \mid y)\,P(y) = \arg\max_y \Big[\sum_{i=1}^{d} \log P(x_i \mid y) + \log P(y)\Big].
\end{aligned}
$$

The first step drops $P(x)$, which does not depend on $y$. The last step is allowed because
$\log$ is increasing, as the lecture says, but the reason to take it is numerical. A product
of 1,000 probabilities near 0.01 is about $10^{-2000}$, far below the smallest positive
double (about $10^{-308}$), so it rounds to 0 for every class and the argmax is
meaningless. The sum of logs is about $-4605$ and is fine.

## Fitting naive Bayes

The lecture stops at the classifier. Fitting it is maximum likelihood on the joint, as in the
generative section, and the joint log-likelihood splits into one independent Bernoulli
problem per (feature, class) pair plus one for the prior. Each is note 9's coin, so each
The maximum likelihood estimate (MLE) is a fraction of counts:

$$
\hat\theta_y = \frac{N_1}{N},
\qquad
\hat\theta_{i \mid y = c} = \frac{\#\{\text{class-}c\text{ examples with } x_i = 1\}}{N_c},
$$

where $N_c$ is the number of training examples in class $c$. Training is one pass of
counting, with no gradient descent.

### Can one missing word veto an email?

Ten training emails, 4 spam ($y = 1$) and 6 not ($y = 0$), with three binary features:

| Feature | Spam with feature | Not-spam with feature |
|---|---|---|
| $x_1$: contains "free" | 3 of 4 | 1 of 6 |
| $x_2$: contains "meeting" | 0 of 4 | 3 of 6 |
| $x_3$: contains a link | 3 of 4 | 2 of 6 |

A new email has all three, $x = (1, 1, 1)$. Use the MLEs from the table, with priors $0.4$
and $0.6$. How likely is it to be spam?

<details>
<summary><b>Answer</b></summary>

Exactly 0. The MLEs give

$$
P(x \mid \text{spam}) = \tfrac34 \cdot 0 \cdot \tfrac34 = 0,
\qquad
P(x \mid \text{not}) = \tfrac16 \cdot \tfrac36 \cdot \tfrac26 = \tfrac{1}{36}.
$$

No spam email in training mentioned a meeting, so one word overrules the other two features
and the prior, and no amount of "free" could change it. In log form, $\log 0 = -\infty$.

</details>

Rare features hit this all the time: with a vocabulary of thousands of words, almost every
test email contains some word that one class never showed in training.

### Fixing the zero: Laplace smoothing

The fix is to add one to every count, in both outcomes:

$$
\hat\theta_{i \mid y = c} = \frac{\#\{\text{class-}c\text{ with } x_i = 1\} + 1}{N_c + 2}.
$$

This is **Laplace smoothing**, and it is note 9 again. Under a $\text{Beta}(a, b)$ prior
the MAP of a Bernoulli parameter is $(N_H + a - 1)/(N + a + b - 2)$, so with
$a = b = 2$ it is $(N_H + 1)/(N + 2)$: the formula above. (It is also the posterior mean
under the uniform $\text{Beta}(1, 1)$.)

Redo the example with smoothing (leaving the prior at $0.4$ and $0.6$):

| | $P(x_1 = 1 \mid y)$ | $P(x_2 = 1 \mid y)$ | $P(x_3 = 1 \mid y)$ | $P(x \mid y)\,P(y)$ |
|---|---|---|---|---|
| Spam | $4/6$ | $1/6$ | $4/6$ | $0.0741 \times 0.4 = 0.0296$ |
| Not spam | $2/8$ | $4/8$ | $3/8$ | $0.0469 \times 0.6 = 0.0281$ |

The posterior probability of spam is $0.0296/(0.0296 + 0.0281) = 0.513$. "Meeting" still
counts against spam, but it no longer overrides the other two features: the same email
without it, $x = (1, 0, 1)$, scores $0.840$.

## Is naive Bayes secretly logistic regression?

This section is not in the lecture. Write the Bernoulli likelihood as
$P(x_i \mid y = c) = \theta_{i \mid c}^{x_i}(1 - \theta_{i \mid c})^{1 - x_i}$ and take
the **log-odds** of the two classes, $\log\frac{P(y = 1 \mid x)}{P(y = 0 \mid x)}$ (positive
means class 1 is more likely). Every term is linear in $x_i$:

$$
\log\frac{P(y = 1 \mid x)}{P(y = 0 \mid x)} = \sum_{i=1}^{d} w_i x_i + b,
\qquad
w_i = \log\frac{\theta_{i \mid 1}(1 - \theta_{i \mid 0})}{\theta_{i \mid 0}(1 - \theta_{i \mid 1})},
$$

$$
b = \sum_{i=1}^{d} \log\frac{1 - \theta_{i \mid 1}}{1 - \theta_{i \mid 0}} + \log\frac{\theta_y}{1 - \theta_y}.
$$

In words, $w_i$ is how far switching feature $i$ on moves the log-odds toward spam: the log
of the ratio between its odds of appearing in a spam email and its odds of appearing in a
not-spam one. Present features add their $w_i$; absent ones add nothing beyond $b$. So
$P(y = 1 \mid x) = \sigma(w^{\mathsf T}x + b)$, exactly the form of logistic
regression, with a hyperplane for a decision boundary. In the smoothed spam example,
$w = (\log 6,\ \log\tfrac15,\ \log\tfrac{10}{3}) \approx (1.79, -1.61, 1.20)$ and
$b \approx -1.33$, and $\sigma(1.79 - 1.61 + 1.20 - 1.33) = 0.513$, as before.

The two models have the same form and differ only in how $w$ is chosen:

- **Naive Bayes** reads each $w_i$ off counts for feature $i$ alone, in closed form.
- **Logistic regression** fits all of $w$ jointly by maximizing the conditional
  likelihood, by gradient descent.

The difference shows when features are correlated. Copy the "free" feature three times: naive
Bayes treats the copies as independent evidence and gives each the full $\log 6$, tripling
its effect. Logistic regression can split one weight across the three copies, because it
fits them together.

Gaussian naive Bayes, from the 2D demo, has $4d + 1$ parameters. Its log-odds is
quadratic in $x$ in general, and linear when each feature's variance is shared by the two
classes.

## Practice

Questions keyed to the places the lecture is easiest to misread.

```artifact src=demos/practice-10.jsx math
```

---

> **About this note.** The lecture has five parts: recap of Bayesian parameter estimation,
> prediction with Bayesian models, MAP estimation, Bayesian linear regression, and then
> generative vs discriminative models and naive Bayes. Only the last two are new. The first four
> repeat the previous lecture, and
> [note 9](note.html?course=CSCI-UA-473&note=09-probabilistic-interpretation) covers them,
> including two slips that are still there: the $\tfrac1N$ in front of the log-likelihood and a
> $w$ that should be $\theta$. The lecture never says how a generative model is fit, so this
> note adds that, plus the zero-count problem and its fix: note 9's Beta prior again.
>
> Next up: margin-based classifiers on 10/13 and 10/15, starting with support vector
> machines, the hinge loss and kernels. Lab 4 on 10/09 revisits linear regression from a Bayesian perspective and builds a naive
> Bayes classifier on the datasets from labs 1 and 2.
