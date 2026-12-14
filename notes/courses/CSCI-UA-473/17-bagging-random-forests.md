---
title: "17 - Bagging & Random Forests"
date: "2026-11-10"
---

## Can a tree's variance be cut without adding bias?

A decision tree grown until its leaves are pure fits any training set exactly
([note 16](note.html?course=CSCI-UA-473&note=16-nonparametric-models)). In the terms of
[note 6](note.html?course=CSCI-UA-473&note=06-overfitting-validation) it has almost no bias and a
lot of variance: change a few training points and the tree that comes out can be completely
different, and its error on new data is high for that reason.

The fixes from note 16 all work by making the tree smaller: cap its depth, or demand a minimum
number of samples in each leaf. A smaller tree varies less, but it can no longer follow the data as
closely, so it pays for the lower variance with higher bias. That is the usual trade-off, a move
along the curve of test error against model complexity, from the high-variance end toward the
high-bias end. The question for this note is whether the variance can be reduced while the bias
stays where it is. It can, and the method is called **bagging**.

## Why does averaging reduce variance?

Averaging independent measurements makes them steadier. If $X_1, \dots, X_N$ are independent and
each has variance $\sigma^2$, their mean has variance

$$
\operatorname{Var}(\bar X) = \frac{\sigma^2}{N},
$$

while its expected value is the same as each $X_i$'s. Cross-validation uses the same idea: a single
validation set gives one estimate of the out-of-sample error, and a noisy one, while $K$-fold
cross-validation averages $K$ estimates and gives a steadier number.

Applied to models, the idea reads: train many models, average their predictions, and the average
keeps the bias of a single model while its variance shrinks. Each model must be trained on its own
training set, drawn independently from the same distribution, and in practice there is only one
training set.

## Bootstrap sampling: where do more training sets come from?

The **bootstrap**, an old idea from statistics (Efron, 1979), manufactures more training sets out
of the one available. Given the training set

$$
D = \{(x_1, y_1), (x_2, y_2), \dots, (x_N, y_N)\},
$$

draw $N$ examples from $D$ uniformly at random **with replacement**, and call the result $D_1$.
Repeat to get $D_2, \dots, D_B$. Each $D_b$ has $N$ examples, like $D$, but because the draws are
with replacement some examples appear in it several times and others not at all. The bootstrap uses
the data's empirical distribution, the one that puts probability $1/N$ on each training example, as
a stand-in for the unknown distribution the data came from: sampling from it is the closest thing
to collecting a fresh training set.

How much of $D$ does one bootstrap sample miss? Guess, then draw a few:

```artifact src=demos/bootstrap-draw.jsx math
```

A single draw picks a given example with probability $1/N$ and misses it with probability
$1 - 1/N$. The $N$ draws are independent, so the example is missed by all of them with probability

$$
P(\text{example not chosen}) = \left(1 - \frac1N\right)^{N} \;\longrightarrow\; \frac1e \approx 0.368
\quad\text{as } N \to \infty,
$$

and chosen at least once with probability about $1 - 1/e \approx 0.632$. So a bootstrap sample holds
about 63.2% of the distinct training examples, with the rest of its $N$ slots filled by repeats.
The limit arrives quickly: $(1 - 1/N)^N$ is already $0.349$ at $N = 10$ and $0.366$ at $N = 100$.

## Bagging: bootstrap, grow, vote

**Bagging**, short for **b**ootstrap **agg**regat**ing** (Breiman, 1996), averages models trained
on bootstrap samples. With classification trees, it draws $B$ bootstrap samples
$D_1, \dots, D_B$, each of size $N$, grows a classification tree $g_b^{\text{tree}}$ on each
$D_b$, and classifies a new example $x_0$ by a plurality vote over the $B$ trees:

$$
\hat y_{x_0}^{\text{bagging}} = \arg\max_{k = 1, \dots, K} \; \sum_{b=1}^{B} \mathbb{I}\big(g_b^{\text{tree}}(x_0) = k\big),
$$

where $\mathbb{I}$ is the indicator function, 1 when its condition holds and 0 otherwise. The $B$
trees together are a **forest**.

Because the vote takes care of variance, each tree can be grown deep and left unpruned: the
accuracy of any one tree matters less than it did in note 16. Deep trees have low bias, and their
high variance is exactly what the average removes.

The figure bags trees on two classes split by a circle, with one label in ten flipped, so that no
rule can do better than 10% error. Each tree is grown to full depth on its own bootstrap sample.

```artifact src=demos/bagging-disc.jsx
```

Two things stand out. A single bagged tree is worse than one tree grown on the whole training set,
because a bootstrap sample holds only about 63% of the distinct points. And the test error stops
improving after a few dozen trees. Toggle "one tree" to compare: the single tree carves the plane
into hard rectangles, while the bagged forest shades a smooth disc whose edge follows the true
circle more closely and is pale where the trees split close to evenly.

The curve flattens because the trees are not independent. Every bootstrap sample is drawn from the
same 200 points, so every tree inherits the same quirks of those points, and an average cannot
remove an error that all the trees share.

> **Beyond the lecture.** The variance of an average of correlated predictions makes this exact.
> If each of $B$ identically distributed predictions has variance $\sigma^2$ and every pair has
> correlation $\rho$, their average has variance
> $$
> \rho\,\sigma^2 + \frac{1 - \rho}{B}\,\sigma^2 .
> $$
> The second term vanishes as $B$ grows and the first does not: with $\sigma^2 = 1$ and
> $\rho = 0.5$, ten trees give $0.55$, a hundred give $0.505$, and no number of trees gets below
> $0.5$. Adding trees attacks only the second term; lowering $\rho$ is the only way to reach the
> first, and that is what random forests do (below). The formula is from Hastie, Tibshirani and
> Friedman's *Elements of Statistical Learning*.

### Averaging probabilities instead of votes

A tree can report more than a class. Each leaf holds training examples, and the share of class $k$
among them is the tree's estimate $\hat p_{bk}(x_0)$ of the probability of class $k$ at $x_0$.
Instead of counting votes, bagging can average these estimates,

$$
\hat p_k^{\text{bagging}}(x_0) = \frac1B \sum_{b=1}^{B} \hat p_{bk}(x_0), \qquad k = 1, \dots, K,
$$

and predict the class with the largest average,
$\hat y_{x_0}^{\text{bagging}} = \arg\max_k \hat p_k^{\text{bagging}}(x_0)$. This form is
generally preferred: it gives class probabilities along with the decision, and it behaves better
because a tree that is unsure counts for less than a tree that is sure.

Three trees give $\hat p_{b1}(x_0) = 0.9$, $0.4$ and $0.45$ for class 1, in a two-class problem.
Which class does the vote pick, and which does the average of probabilities pick?

<details>
<summary><b>Answer</b></summary>

The vote counts one tree for class 1 (the one at $0.9$) and two for class 0, so it picks class 0.
The average is $(0.9 + 0.4 + 0.45)/3 = 0.583$ for class 1, so it picks class 1. The two trees
voting for class 0 were close to undecided, and the average lets the confident tree outweigh them.

With fully grown trees the two rules almost always agree, because nearly every leaf is pure and
its estimate is 0 or 1; that is why the figure above has no switch for them. They part ways when the leaves are allowed
to hold mixed classes, as with a minimum leaf size.

</details>

## Out-of-bag error: a validation set for free

A bootstrap sample leaves out about 37% of the training examples. Those examples played no part in
growing that tree, so for that tree they are as good as test data. They are called
**out-of-bag** (OOB) examples, and they give an estimate of the test error without setting any data
aside:

1. For each training example $x_i$, find the trees whose bootstrap sample left $x_i$ out. There
   are about $0.37B$ of them, roughly a third of the forest.
2. Predict $y_i$ by a vote of those trees only.
3. The OOB error is the error of these predictions, averaged over all training examples.

Every prediction in step 2 is made by trees that never saw the example, so the OOB error is an honest
estimate of the error on new data, and it comes free with the forest: no validation split, no
cross-validation loop. The "out-of-bag error" switch in the figure above draws it. It follows the
test error, but it is the noisier of the two: it rests on the 200 training points instead of 2,000
fresh ones, and each example is judged by a forest about a third the size of the full one.

With $B = 100$ trees, roughly how many trees vote on each example's OOB prediction, and with
$B = 3$, how likely is it that some example has no OOB tree at all?

<details>
<summary><b>Answer</b></summary>

Each tree leaves a given example out with probability about $0.368$, so with $B = 100$ about
$37$ trees vote on it. With $B = 3$, the example is in all three bootstrap samples with probability
about $0.632^3 \approx 0.25$, so about a quarter of the training examples have no OOB prediction
yet. The OOB estimate needs a forest of some size before it covers every example.

</details>

## Random forests: why do bagged trees look alike?

Suppose one feature is a much stronger predictor of the class than the rest. Then almost every
bootstrap sample will pick it for the first split, and the trees will share the same top levels and
make many of the same mistakes. Their predictions are strongly correlated, and as the formula above
showed, correlation puts a floor under what averaging can achieve. The same happens when several
features carry the same information: every tree reaches for whichever copy is cleanest.

A **random forest** (Breiman, 2001) adds a second source of randomness to decorrelate the trees.
Each tree is still grown on a bootstrap sample, but at every node the split is chosen from a random
subset of the features only:

1. For $b = 1, \dots, B$:
   - draw a bootstrap sample of size $N$ from the training data;
   - grow a tree $T_b$ on it, repeating at each node until the node holds fewer than a minimum
     number of examples $n_{\min}$: select $m$ of the $P$ features at random, pick the best
     feature and split point among those $m$, and split the node in two.
2. Output the forest $\{T_b\}_{b=1}^{B}$.

A fresh subset of $m$ features is drawn at every node, not once per tree. To predict at a new
point $x$, a regression forest averages the trees, $\hat f^{B}(x) = \frac1B \sum_{b=1}^{B} T_b(x)$,
and a classification forest takes the majority vote of the $B$ trees' classes. With $m = P$ every
feature is a candidate at every node and the random forest is plain bagging. A common choice is
$m \approx \sqrt P$.

Restricting the choice makes each tree worse: at many nodes the best feature is not among the $m$
on offer, so the tree splits on a weaker one. Individual trees in a random forest can look
idiosyncratic, splitting on features no sensible single tree would use first. What a forest of
weaker trees does as a whole is the question the next figure puts to data: ten features, five that
decide the class and a noisy copy of each, and for every $m$ from 1 to 10 a forest of 100 trees
grown on the same 200 training points.

```artifact src=demos/forest-m.jsx
```

As $m$ falls from 10 to 1, the trees get worse one at a time and disagree with each other more
often. On this data the disagreement wins at the smallest $m$, where the forest's error is below
bagging's, although the error does not fall steadily on the way there. The best $m$ depends on the
data: when few features matter, a small $m$ often offers a node only useless features, and the
trees can get too weak for the vote to rescue. The OOB error
is the natural way to choose $m$, since it costs no extra data.

> **Beyond the lecture.** Breiman recommended $m = \lfloor\sqrt P\rfloor$ and $n_{\min} = 1$ for
> classification, and $m = \lfloor P/3\rfloor$ with $n_{\min} = 5$ for regression. Adding trees
> does not make a random forest overfit: as $B$ grows its error settles to a limit, which is why
> both figures level off instead of turning back up. The trees themselves can still overfit,
> though, and on noisy data a modest minimum leaf size sometimes helps. The forest also ranks
> features for free: shuffling one feature's values among the OOB examples and measuring how much
> the OOB error rises gives that feature's **permutation importance**.

## Before growing a forest

The parts of this note fit together into a short recipe.

- **The trees** are grown deep, with no pruning; bias is kept low on purpose, and the averaging
  handles the variance.
- **The number of trees** $B$ is raised until the OOB error stops improving. More trees cost time,
  not accuracy.
- **The features per node** $m$ start at about $\sqrt P$ and are compared by OOB error; $m = P$
  gives plain bagging as a baseline.
- **Probabilities**, when the application needs them, come from averaging the trees' leaf
  shares instead of counting votes.

## Practice

```artifact src=demos/practice-17.jsx math
```
