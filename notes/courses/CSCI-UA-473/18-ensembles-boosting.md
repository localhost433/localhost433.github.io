---
title: "18 - Ensemble Learning: AdaBoost & Gradient Boosting"
date: "2026-11-17"
---

## Can weak models add up to a strong one?

A decision stump, a tree with a single split, may get only 70% of a two-class problem right. A
linear classifier on data that no line separates does little better. The aim here is to turn a
model of that quality into a strong one without designing a new learning algorithm, just by
training several of them and combining what they say.

An **ensemble** is a set of models trained for the same task whose answers are combined into one
answer for each test point. The plainest recipe, for classification, chooses a model class, for
example linear classifiers, and trains several classifiers from that class independently on the
same task. At test time it asks each classifier for its decision on the test point and outputs the
class that most of them chose.

Bagged trees and random forests
([note 17](note.html?course=CSCI-UA-473&note=17-bagging-random-forests)) are ensembles of this
kind. The recipe has a gap, though. Trained the same way on the same data, the classifiers come out
identical, and a vote among identical classifiers returns the answer of any one of them. The
members have to differ, and in practice that is easy to arrange. Models end up different when they
are trained

- on different subsets of the training data, like the bootstrap samples of bagging;
- on different weights over the training examples, as in boosting below;
- from different random initial parameters, which is enough for neural networks, since gradient
  descent from different starting points stops in different minima;
- with different architectures.

A majority vote is the simplest way to combine the answers. Weighted votes and averages are common
too, and the methods below use them.

## Three ways to build an ensemble

Ensemble methods differ along two lines: how the individual models are trained, and how their
answers are combined. Three families are common.

- **Parallel training on different data sets** fits each model separately on its own data set;
  the data sets overlap, and the trained models' predictions are aggregated for a new point.
  Bagging is the standard example.
- **Sequential training** fits the models one at a time, each on a version of the training set
  weighted by the errors of the models before it. This is the idea behind boosting.
- **Joint training** fits the models together under one objective that rewards a division of
  labour between them. In a **mixture of experts**, a gating model looks at each input and decides
  how much each expert's output counts there, so each expert can specialize in one part of the input
  space.

The members are usually weak models: decision stumps, small trees or linear classifiers.
Combining them can lower variance, bias, or both. Averaging models trained on different data
reduces **variance**, because the average depends less on any single training point; bagging relies
on this. Combining weak models also enlarges what the ensemble can represent. A weighted vote of
stumps can draw boundaries that no single stump can, so the combination has more capacity, and
less **bias**, than any of its members. This second effect is what boosting is built on.

## When does a majority vote beat its members?

Suppose each of $N$ models has error rate $\epsilon$, the probability that it gets an input wrong,
and that the models make their errors independently of each other. The number of models that get a
new point $x_0$ wrong is then binomial:

$$
P(\#\text{errors} = k) = \binom{N}{k}\, \epsilon^k (1-\epsilon)^{N-k}, \qquad k = 0, 1, \dots, N .
$$

With $N$ odd, the majority vote is wrong exactly when more than half of the models are wrong,
$k > N/2$, so the ensemble's error rate is the upper tail of this distribution. Take 21 models with
$\epsilon = 0.3$ and guess the size of that tail before moving the sliders:

```artifact src=demos/majority-vote.jsx math
```

The number of wrong models averages $N\epsilon = 6.3$, and the vote fails only when 11 or more are
wrong. The tail from 11 to 21 holds $0.026$ of the probability, about a tenth of one model's $0.3$.
More models thin the tail further: at $\epsilon = 0.3$ the vote of 11 models is wrong with
probability $0.078$, and the vote of 121 with probability about $2 \times 10^{-6}$.

The argument leaned on two properties of the members. The first is **accuracy**: on a given input,
each model does better than a random guess. At $\epsilon = 0.49$, barely better than a coin flip,
the tail shrinks slowly: $0.473$ for 11 models, $0.413$ for 121, and $0.023$ only at 10,001.
Cutting the margin over one half by a factor of 10 takes 100 times as many models for the same
tail: at $\epsilon = 0.499$ the vote of 10,001 models is still wrong with probability $0.421$, and
it reaches $0.023$ at a million. At exactly $\epsilon = 0.5$ a vote of any odd number of models is
wrong half the time, and past $0.5$ the tail grows with $N$: at $\epsilon = 0.501$ a million
models vote wrong with probability $0.977$, worse than any one of the members. The presets under
the error slider jump to these cases, and the models slider runs on a log scale to ten million.

The second is **diversity**: the models make different kinds of errors. Independence is the
strongest form of it, and the "errors shared" slider takes some of it away by making all $N$ models
answer alike on a share of the inputs. The error rate of each model stays $\epsilon$, but on those
inputs the vote is wrong with probability $\epsilon$ however many models there are, so the vote's
error can never fall below $\epsilon$ times that share.

> **Beyond the lecture.** This argument is Condorcet's jury theorem (1785), first stated for a jury
> voting on a verdict. Models trained on the same data are never fully independent, which is why
> the bagging curve in note 17 levels off; the correlated-average formula there,
> $\rho\sigma^2 + (1-\rho)\sigma^2/B$, states the same limit in terms of variance.

## Boosting: train the next model on the last one's mistakes

Bagging trains its models independently and needs each one to have low bias, which is why it grows
deep trees. Boosting works the other way round. It trains a sequence of **weak learners**,
classifiers only a little better than 50% accurate, such as a stump or a linear classifier, and
each one is trained on a version of the training data shaped by the errors of the learners before
it. Each round gives every training example a weight based on how the previous weak learner did on
it, trains another weak learner on the newly weighted training set, and adds that learner to the
ensemble with a weight of its own.

Two choices are left open: how to reweight the examples, and how much each learner counts in the
final vote. Every boosting algorithm makes them in its own way.

### AdaBoost

**AdaBoost**, short for adaptive boosting (Freund and Schapire, 1997), makes both choices with one
number per round. Take $n$ training examples $(x_i, y_i)$ with labels $y_i \in \{-1, +1\}$, and
$R$ rounds.

1. Start with uniform weights, $w_1(i) = 1/n$ for $i = 1, \dots, n$.
2. For $r = 1, \dots, R$:
   - normalize the weights to sum to 1, $w_r(i) \leftarrow w_r(i) / \sum_j w_r(j)$;
   - fit a weak learner $h_r$ to the training set weighted by $w_r$;
   - compute its **weighted error** $\epsilon_r = \sum_i w_r(i)\, \mathbb{I}\big(h_r(x_i) \ne y_i\big)$,
     and stop if $\epsilon_r > 1/2$;
   - give it the say $\alpha_r = \tfrac12 \ln\big((1-\epsilon_r)/\epsilon_r\big)$;
   - reweight: $w_{r+1}(i) = w_r(i)\, e^{-\alpha_r}$ where $h_r(x_i) = y_i$, and
     $w_{r+1}(i) = w_r(i)\, e^{\alpha_r}$ where $h_r(x_i) \ne y_i$.
3. Predict with the weighted vote $H(x) = \operatorname{sign}\big(\sum_{r=1}^{R} \alpha_r h_r(x)\big)$.

With more than two classes the vote reads $\arg\max_j \sum_r \alpha_r\, \mathbb{I}\big(h_r(x) = j\big)$,
which for two classes is the same rule. The say $\alpha_r$ is large when the learner's error is
small, and it falls to 0 as the error approaches $1/2$: a learner at exactly $1/2$ is a coin flip
and gets no say. Past $1/2$ it would turn negative, which is where the loop stops. Because
$y_i h_r(x_i)$ is $+1$ for a correct answer and $-1$ for a mistake, the reweighting is one formula,
$w_{r+1}(i) = w_r(i)\, e^{-\alpha_r y_i h_r(x_i)}$. Mistakes are multiplied by $e^{\alpha_r} > 1$
and correct answers by $e^{-\alpha_r} < 1$, so the next learner is pulled toward the examples the
current one got wrong.

The figure runs AdaBoost with stumps on thirty points, class $+1$ inside a circle. A stump splits
on one coordinate, so it can never draw the circle by itself. Before stepping through the rounds,
predict what the reweighting does to the stump that was just added:

```artifact src=demos/adaboost-stumps.jsx math
```

The two groups of points come out of the reweighting with equal weight. The mistakes held
$\epsilon_r$ and are multiplied by $e^{\alpha_r} = \sqrt{(1-\epsilon_r)/\epsilon_r}$; the correct
answers held $1 - \epsilon_r$ and are multiplied by $\sqrt{\epsilon_r/(1-\epsilon_r)}$; both
products equal $\sqrt{\epsilon_r(1-\epsilon_r)}$. After normalizing, the stump just added is a coin
flip under the new weights, so the next round has no reason to pick it again and has to find a
split that does well where it did badly.

The same fact explains the bars at the bottom of the figure. Every stump's weighted error on the
first sample stays between 23% and 37%: each round's weights are built to make the previous stump
useless, so no stump gets an easy problem. The vote's training error falls anyway, from 8 of 30
points after one round to none from round 13 on. Several rounds pick the constant stump that
predicts $-1$ everywhere, which shifts the whole vote toward the outside class, the way an
intercept would. The vote is a weighted sum of steps along $x_1$ and steps along $x_2$, so its $+1$
region is built from rectangles; with enough steps it separates all thirty points, as a blocky
shape around the circle.

The stopping rule $\epsilon_r > 1/2$ never fires with stumps on a two-class problem. What keeps the
best stump at or below $1/2$?

<details>
<summary><b>Answer</b></summary>

Every stump has a twin that uses the same threshold and predicts the opposite class on each side.
The twin is wrong exactly where the original is right, so its weighted error is $1 - \epsilon$. The
search over stumps tries both, so the best one has $\epsilon \le 1/2$. A weak learner without such a
twin needs the check.

</details>

> **Beyond the lecture.** Freund and Schapire also proved that the training error of the vote after
> $R$ rounds is at most $\prod_{r=1}^{R} 2\sqrt{\epsilon_r(1-\epsilon_r)}$, which is below
> $e^{-2\gamma^2 R}$ when every learner beats chance by at least $\gamma$ ($\epsilon_r \le 1/2 - \gamma$):
> the training error falls exponentially in the number of rounds. Friedman, Hastie and Tibshirani
> (2000) showed that AdaBoost adds one term at a time to minimize the exponential loss
> $\sum_i e^{-y_i F(x_i)}$, with $F = \sum_r \alpha_r h_r$, which links it to the gradient boosting
> below. The same exponential is a weakness: a mislabelled point is a mistake in every round, its
> weight grows each time, and later learners spend their effort on it.

### Viola-Jones: boosting at work

Viola and Jones (2001) used boosting to build a face detector fast enough to scan a large image for
faces at every position and scale. Until deep networks took over, it was one of the most widely
used face detectors, and it was light enough to run on low-powered devices such as digital cameras.

Each weak learner compares the total intensity of two neighbouring rectangles in the image window
and thresholds the difference. On a face, the band across the eyes is darker than the cheeks below
it, and the bridge of the nose is lighter than the eyes on either side, so a few such comparisons
already separate faces from much of the background. A precomputed table, the integral image
(below), gives the total intensity of any rectangle in a handful of operations, so each weak learner
is cheap to evaluate, and the detector can use a great many of them without its running time
exploding. AdaBoost adds them greedily, choosing in each round the comparison that does best on the
weighted training windows.

Two changes to the standard algorithm made it practical. First, the weak learners are fixed in
advance: every rectangle pair and threshold is enumerated once, so each round only selects the best
one from the list, and learning reduces to selection, which is fast. Second, the loss is adjusted
because the two errors do not cost the same: a false positive, a background window flagged as a
face, is cheaper than a false negative, a face that is missed.

The **integral image** $I$ of a grey picture holds, at each pixel, the sum of all pixels above and
to the left of it, inclusive. One pass over the picture builds it. Given $I$, how many of its
entries does the sum over an arbitrary rectangle need?

<details>
<summary><b>Answer</b></summary>

Four lookups are enough. Read the integral image at the rectangle's bottom-right pixel ($D$), just
above its top-right pixel ($B$), just left of its bottom-left pixel ($C$), and diagonally outside its
top-left pixel ($A$). $D$ counts everything above and to the left of the bottom-right corner;
subtracting $B$ removes the strip above the rectangle, subtracting $C$ removes the strip to its
left, and the block above and to the left of both has then been removed twice, so $A$ is added
back:

$$
\text{sum} = D - B - C + A .
$$

The cost is the same for a rectangle of four pixels and of four thousand, and a two-rectangle
feature needs at most six lookups, since the rectangles share two corners.

</details>

## Gradient boosting: what should the next model add?

The same idea, adding a model that repairs what the earlier ones got wrong, also works for
regression. Take a training set $D = \{(x_1, y_1), \dots, (x_n, y_n)\}$, and suppose you are
handed a model $F$ that fits it well but makes mistakes. The goal is an ensemble, starting from $F$, with a smaller squared loss on $D$.
The rules of the game are strict: nothing in $F$ may be deleted and none of its parameters may
change, and the only move allowed is to add a new model $h$, giving
$F_{\text{new}}(x) = F(x) + h(x)$.

The ideal $h$ would fix every training point at once, $F(x_i) + h(x_i) = y_i$ for
$i = 1, \dots, n$, or equivalently

$$
h(x_i) = y_i - F(x_i), \qquad i = 1, \dots, n .
$$

The right-hand sides are the **residuals** of $F$, the part of each target that $F$ gets wrong.
A small regression tree ([note 16](note.html?course=CSCI-UA-473&note=16-nonparametric-models))
cannot match $n$ arbitrary numbers exactly, but it can approximate them: fit a new regression tree
to the training set

$$
D' = \big\{ \big(x_1,\, y_1 - F(x_1)\big),\ \big(x_2,\, y_2 - F(x_2)\big),\ \dots,\ \big(x_n,\, y_n - F(x_n)\big) \big\}.
$$

The tree $h$ is trained to compensate for what $F$ does badly, and the new model is $F + h$. If
the fit is still not good enough, the same step adds another tree to the residuals of $F + h$, and
so on until the fit is satisfactory.

### Why "gradient"?

Write the loss on one example as $L\big(y, F(x)\big) = \tfrac12\big(y - F(x)\big)^2$ and the total
as $\mathcal{L} = \sum_{i=1}^{n} L\big(y_i, F(x_i)\big)$. Minimizing $\mathcal{L}$ means adjusting
the values $F(x_1), F(x_2), \dots, F(x_n)$, and these are just $n$ numbers, so they can be treated
as parameters. Only the $i$-th term of the sum depends on $F(x_i)$, so

$$
\frac{\partial \mathcal{L}}{\partial F(x_i)} = \frac{\partial L\big(y_i, F(x_i)\big)}{\partial F(x_i)} = -\big(y_i - F(x_i)\big).
$$

The residual is the negative gradient of the loss with respect to the model's prediction. Adding a
tree that matches the residuals therefore updates every prediction as

$$
F_{t+1}(x_i) = F_t(x_i) + h(x_i) \approx F_t(x_i) + \big(y_i - F_t(x_i)\big) = F_t(x_i) - \frac{\partial \mathcal{L}}{\partial F_t(x_i)},
$$

which is the gradient descent step $\theta_i \leftarrow \theta_i - \eta\, \partial\mathcal{L}/\partial\theta_i$
with $\eta = 1$, taken on the predictions instead of on the weights of a model. The tree is what
turns a step defined at the $n$ training points into a function defined everywhere. The whole
algorithm:

1. Define the negative gradient
   $-g(x_i) = -\partial L\big(y_i, F(x_i)\big) / \partial F(x_i) = y_i - F(x_i)$.
2. Start with a constant model, $F_1(x) = \frac1n \sum_{i=1}^{n} y_i$.
3. Until the fit stops improving:
   - compute the negative gradients $-g(x_i)$ under the current model $F_t$;
   - fit a regression tree $h$ to the pairs $\big(x_i, -g(x_i)\big)$;
   - update $F_{t+1} = F_t + \eta h$, with $\eta = 1$.

Writing the method in terms of gradients makes it work for other loss functions too: replace the
residuals by the negative gradient of the chosen loss, and every other step stays the same.

Suppose the loss is the absolute error $L = \lvert y - F(x) \rvert$, which is less sensitive to
outliers. What does each tree get fitted to?

<details>
<summary><b>Answer</b></summary>

The negative gradient is $-\partial \lvert y_i - F(x_i)\rvert / \partial F(x_i) = \operatorname{sign}\big(y_i - F(x_i)\big)$,
so each tree is fitted to $+1$ for points the model underpredicts and $-1$ for points it
overpredicts. Every point pulls with the same strength whatever the size of its residual, which is
where the robustness to outliers comes from.

</details>

The figure boosts depth-2 regression trees on forty noisy points around a smooth curve, starting
from the mean. The second panel shows the residuals of the current model and the tree the next
round fits to them. A bagged forest's test error levels off as trees are added and then stays put.
Predict what boosting does:

```artifact src=demos/gradient-boost.jsx math
```

Each added tree lowers the training error or at worst leaves it unchanged, since the tree is fitted
to reduce exactly that error. The test error behaves differently. On the first sample it falls from
$0.453$ to $0.180$ after four trees, against a noise variance of $0.1225$ that no model can beat,
then climbs to about $0.28$ within a dozen more trees and stays there while the training error goes
to zero. The first few trees take the shape of the curve; after that the residuals are mostly
noise, and every later tree fits some of it. Adding trees cannot make bagging overfit, because each
tree is fitted to the data and the average only cuts variance. In boosting, every tree is fitted to
what the earlier ones left, so every round adds capacity, and the number of rounds becomes a
complexity setting to choose on validation data, like the depth of a single tree.

Shallower trees and a smaller step slow the fit down. With stumps and $\eta = 0.3$, the test error
on the same sample bottoms out at $0.153$ after 38 trees and is still only $0.165$ after 80, so the
best stopping point is both better and less sharp.

> **Beyond the lecture.** The squared loss is often written without the $\tfrac12$, as
> $\big(y - F(x)\big)^2$; its derivative is then $-2\big(y_i - F(x_i)\big)$, twice the residual, and
> the factor of 2 is absorbed into $\eta$. Friedman (2001), who named the method, found that a
> small step, $\eta \approx 0.1$ or less, with correspondingly more trees, generalizes better than
> $\eta = 1$; he called it shrinkage. Libraries such as XGBoost and LightGBM implement gradient
> boosted trees with these and further regularizers, and they are a standard first choice for
> tabular data.

## Bagging against boosting

The two families answer the same question, how to combine trees, from opposite ends.

| | Bagging and random forests | Boosting |
|---|---|---|
| Training | parallel, each model independent of the others | sequential, each model depends on the earlier ones |
| What each model sees | a bootstrap sample of the data | all the data, reweighted (AdaBoost) or with residual targets (gradient boosting) |
| Base model | deep tree: low bias, high variance | weak learner: stump or shallow tree, high bias |
| What combining reduces | variance | bias, by adding capacity each round |
| Combination | equal votes or a plain average | votes weighted by $\alpha_r$, or a sum of steps of size $\eta$ |
| Adding models | test error levels off | training error keeps falling, test error can rise |
| Label noise | averaged out | AdaBoost raises the weight of every mislabelled point |

In practice, bagging and random forests are the safer default when the data are noisy and little
tuning is possible, since more trees never hurt. Boosting usually reaches a lower error when the
number of rounds, the tree size and $\eta$ are tuned on validation data.

## Practice

```artifact src=demos/practice-18.jsx math
```
