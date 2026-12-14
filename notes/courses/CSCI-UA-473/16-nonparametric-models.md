---
title: "16 - Non-Parametric Models: Nearest Neighbors & Decision Trees"
date: "2026-11-05"
---

## How many parameters does a model need?

Every model in the course so far has a size fixed before it sees any data. A linear model
$y = w^{\mathsf T}x + b$ on $d$ features has $d + 1$ numbers to learn whether the training set holds
fifty examples or fifty million, and the same is true of the perceptron, the multi-layer perceptron
of [note 13](note.html?course=CSCI-UA-473&note=13-neural-networks), and the convolutional and
recurrent networks of notes 14 and 15. Such a model is **parametric**: it assumes the data can be
described by a distribution, or a function, from a family with a fixed set of parameters, and
training picks one member of that family. More data makes the estimate of those parameters better.
It does not make the model bigger.

A **non-parametric** model drops that assumption. Its size grows with the training set, and
learning, loosely, means storing the training data in a form that is quick to use. To predict the
target of a new example, the model consults the stored examples directly. This note covers the two
oldest members of the family, **nearest-neighbour** methods and **decision trees**; random forests,
which combine many trees, are a third.

Consulting stored examples only works under two assumptions:

- outputs vary smoothly with inputs, so that examples close to a new point say something about it;
- the training data lives in a low-dimensional subspace of a high-dimensional input space, so that
  "close" examples exist at all.

> **Beyond the lecture.** The second assumption is what the **curse of dimensionality** is about.
> Spread data uniformly in the unit cube $[0, 1]^d$ and ask for a neighbourhood, a smaller cube,
> holding 1% of it. Its edge has to be $0.01^{1/d}$ long: $0.1$ in two dimensions, but $0.63$ in
> ten, so the "neighbourhood" spans almost two thirds of every coordinate's range and its points are
> not near the query in any useful sense. Images live in thousands of dimensions and nearest
> neighbours still work on them because real images occupy a tiny, structured part of that space.
> The example follows Hastie, Tibshirani and Friedman's *Elements of Statistical Learning*.

## Nearest neighbours: classify by the closest example

Take the binary problem of telling images of apples from images of oranges, each image a point
$x \in \mathbb{R}^d$. The **nearest-neighbour** (NN) classifier keeps the whole training set and,
given a test example $x_0$, measures its distance to every training example. With the Euclidean
distance,

$$
d(x_a, x_b) = \lVert x_a - x_b \rVert_2 = \sqrt{\sum_{j=1}^{d} (x_{aj} - x_{bj})^2},
$$

it finds the closest one,

$$
x^* = \arg\min_{x_i} d(x_0, x_i),
$$

and returns its label: $y_0 = y^*$. No parameters are fitted, and for a regression target the same rule
returns the target of the nearest example, or with $k$ neighbours (below) their average.

The classifier never writes down a decision boundary, but it has one. Give each training point the
region of the plane that is closer to it than to any other training point. These regions are the
cells of the **Voronoi diagram** of the training set: convex polygons, bounded by the perpendicular
bisectors between neighbouring points, that tile the plane. Every test point in a cell gets that
cell's label, so the decision boundary is made of the cell edges that separate points of different
classes. The "1-NN cells" button in the demo below draws them.

### What does one mislabelled point do?

Training labels are not always right. A test point that lands near a training example with the
wrong label, an outlier, inherits the wrong label, and every test point in that example's cell
does the same. The NN classifier copies the noise in its labels exactly.

The fix is to smooth the decision by asking more than one neighbour. Find the $k$
training examples $\{x_1, \dots, x_k\}$ closest to $x_0$ and give $x_0$ the majority class among
them. This is the **$k$-nearest-neighbour** classifier ($k$-NN). With two classes, an odd $k$ rules
out ties. The demo puts 120 training points on the unit square, splits them by a wavy curve, and then
flips about one label in ten. Click anywhere to place a query point and see its $k$ neighbours.

```artifact src=demos/knn-k.jsx
```

The two error curves move in opposite directions at first. Training error is zero at $k = 1$,
because a training point is its own nearest neighbour, and it can only be a misleading score there.
Error on fresh points is high at $k = 1$, since every flipped label owns a cell, and falls as $k$
grows and outliers get outvoted. Push $k$ too far, though, and the "neighbours" are no longer near:
at $k = 119$ every query consults almost the whole training set and returns its majority class,
whatever side of the curve the query sits on, and the test error is close to a coin flip. Choose $k$ by cross-validation
([note 6](note.html?course=CSCI-UA-473&note=06-overfitting-validation)); a rule of
thumb is $k < \sqrt{n}$ for $n$ training examples. Here $\sqrt{120} \approx 11$, and across the samples
the demo draws, the lowest test error sat between $k = 3$ and $k = 29$, and at 15 or below in five samples of six.

> **Beyond the lecture.** The test error at $k = 1$ comes out near 20%, about twice the 10% of
> flipped labels. That matches a classic result of Cover and Hart (1967): as the training set grows,
> the error of the 1-NN rule approaches at most twice the best achievable error. With 10% label
> noise the best achievable is 10%, and the asymptotic 1-NN error is $2 \cdot 0.1 \cdot 0.9 = 18\%$.

### Features on different scales

Press "x1 × 20" in the demo. The button measures the first feature in units twenty times smaller, so its
values are twenty times larger; think of a weight recorded in grams next to a length in metres.
The points do not move, but the distance is now almost entirely $x_1$, the ring around the query
becomes a tall thin ellipse, and the decision regions turn into vertical stripes that ignore $x_2$.
A feature with large values is treated as more important, whether or not it is.

The remedy is to **normalize** the features before measuring distance. Either rescale each feature
to the range $[0, 1]$,

$$
x_j \leftarrow \frac{x_j - \min_j}{\max_j - \min_j},
$$

or **standardize** it, subtracting its mean and dividing by its standard deviation, so that every
feature has mean 0 and variance 1:

$$
x_j \leftarrow \frac{x_j - \mu_j}{\sigma_j}.
$$

> **Beyond the lecture.** Standardizing divides by the standard deviation $\sigma_j$, the
> square root of the variance. Dividing by $\sigma_j$ leaves a dimensionless number; dividing by
> $\sigma_j^2$ would leave units of one over the feature's unit, so the scales would still
> disagree. Standardized data is sometimes described as arranged "on a unit sphere centred at
> the origin"; standardizing centres each feature and gives it unit variance, but the points do
> not end up on a sphere.

Two more problems come from the features themselves:

- **Irrelevant or correlated features.** A feature that carries no information about the label
  still adds to every distance, as noise. Remove it, or give each feature a weight in the distance.
- **Non-Euclidean features.** Some features are categories, such as a colour or a country, for which
  a difference of squares means nothing. Use a distance suited to them, such as the **Hamming
  distance**, the number of positions at which two vectors differ, combined with the Euclidean
  distance on the numeric features.

### What does a prediction cost?

Training a $k$-NN classifier costs nothing: it stores the data. The cost moves to test time.
Classifying one $x_0$ means computing its distance to all $N$ training points, $d$
coordinates each, which is usually quoted as $O(k \cdot d \cdot N)$. Parametric models
are the other way round: expensive to train, then a single pass through fixed weights per
prediction. Four ways to cut the cost:

- use a subset of the dimensions;
- store the data in a structure built for fast search, such as a **kd-tree**, which splits space
  along one coordinate at a time so that most training points can be ruled out without computing
  their distance;
- compute approximate distances that are cheaper to evaluate;
- remove redundant training examples, such as points deep inside a region of their own class, which
  never change a vote.

> **Beyond the lecture.** The $k$ in that bound is loose. Computing the $N$ distances
> costs $O(dN)$, and picking the $k$ smallest of them costs $O(N \log k)$ with a heap, so the total
> is $O(dN + N \log k)$, dominated by $O(dN)$ whenever $\log k < d$.

### Where on earth was this photo taken?

Given a photograph, say a cathedral front, a narrow street of old buildings or a beach below a
forested hill, predict the country or the GPS coordinates where it was taken. How would you solve
this with $k$-NN?

<details>
<summary><b>Answer</b></summary>

Collect a very large set of photographs that already carry GPS tags, such as the geotagged
photos people upload to photo-sharing sites. Describe each image by a feature vector (colour
histograms, texture and edge statistics, a tiny downsampled copy of the image), and use a distance
between those vectors. Then find a new photo's $k$ nearest neighbours in the collection and
predict a location from theirs: the location of the closest one, or the place where most of the
$k$ neighbours cluster on the map.

Hays and Efros did this in 2008 ("im2gps") with several million geotagged Flickr photos. The method
works because the collection is so large that a new photo of a famous place usually has near-duplicates,
and even an ordinary street or coastline tends to resemble photos taken in the same region. The problem is
also a case where no parametric model of "where things are" is needed: the training set is the
model.

</details>

## Decision trees: a sequence of questions

Decision trees have a long history in machine learning and statistics; the first popular
algorithm for learning them, Quinlan's ID3, dates to 1979, and descendants of it are still common
solutions to real problems. They are easy to understand and to build because they follow the way
people make decisions: consider the relevant factors, ask a question about one of them, and let the
answer decide which question comes next, until a conclusion is reached.

A standard example predicts whether a car engine has good or poor mileage (in miles per gallon)
from seven input features: number of cylinders, displacement, horsepower, weight, acceleration,
model year, and maker (country of origin). A tree for it might read:

- **cylinders** = 3: good
- **cylinders** = 4: ask **maker**
  - US: bad
  - Asia: good
  - Europe: good
- **cylinders** = 5: bad
- **cylinders** = 6: bad
- **cylinders** = 8: ask **horsepower**
  - low: bad
  - medium: good
  - high: bad

The parts have names. Each **internal node** tests a single attribute; for a discrete attribute
there is one **branch** per value; each **leaf** assigns a class. To classify an input, start at
the root and follow the branches its feature values select until a leaf is reached; the leaf's
class is the prediction. Continuous attributes such as horsepower get a different treatment, below.

### Which functions can a tree represent?

Any function of discrete input attributes, and in particular every Boolean function. Given the
function's truth table, build one root-to-leaf path per row: test the first input, then the second,
and so on, and put that row's output in the leaf. For $A \text{ XOR } B$:

| $A$ | $B$ | $A$ XOR $B$ |
|---|---|---|
| F | F | F |
| F | T | T |
| T | F | T |
| T | T | F |

the tree tests $A$ at the root and $B$ on both branches, and its four leaves read F, T, T, F from
left to right. The construction has a price. A function of $n$ Boolean inputs can need a path for
every one of its $2^n$ rows, so a tree that represents it may be exponentially large. Parity, the
XOR of all $n$ inputs, is the standard case: no test can be skipped on any path, so every tree for
it has all $2^n$ leaves.

### Why not search for the smallest tree?

Since a tree can represent anything, the question is which tree to prefer, and the usual answer
is the smallest one consistent with the data. That is Occam's razor, and it guards against
overfitting: a large tree can encode the noise in the training set along with the signal. (A tree
is readable by people, but the questions it asks need not follow human logic.)

Finding the smallest tree is NP-complete, a result due to Hyafil and Rivest (1976), so in practice
trees are built by a **greedy algorithm**, which usually finds a good tree, if not the smallest:

1. Start with an empty tree.
2. Select the best variable to split on, and give the node one child per value of that variable.
3. Partition the samples by their value of the variable and send each to its child.
4. Recurse on each child, until all the samples at a node belong to the same class.

On the mileage data the root holds 40 records, 22 with bad mileage and 18 with good. Splitting on
cylinders sends them to five children:

| cylinders | 3 | 4 | 5 | 6 | 8 |
|---|---|---|---|---|---|
| bad | 0 | 4 | 1 | 8 | 9 |
| good | 0 | 17 | 0 | 0 | 1 |

Three children are pure already, or empty. The algorithm then recurses: it builds a tree from the
21 four-cylinder records alone (the next split there is on maker, and then a further one inside
the seven records from Asian makers), and another from the ten eight-cylinder records, and so on
down, until each leaf is pure or cannot be split. Two choices in that loop need a rule: which
variable to split on, and when to stop.

## Which variable should the node split on?

A split is good if the class is more certain after it than before. The best possible split sends
all positive examples to one child and all negative ones to the other. The worst leaves each child
with the same class mix as its parent, a split that teaches nothing. Most splits fall in between,
and measuring "in between" needs a number. Information theory supplies it.

### Entropy

The **entropy** of a discrete random variable $X$ taking $k$ values is

$$
H(X) = -\sum_{i=1}^{k} P(X = x_i) \log_2 P(X = x_i),
$$

where $0 \log_2 0$ is taken as 0. Entropy measures uncertainty: a flat, uniform-like distribution has high
entropy, and a value drawn from it is hard to predict; a distribution with high peaks and low
valleys has low entropy, and its draws are predictable. In information theory, $H(X)$ is the
expected number of bits needed to encode a randomly drawn value of $X$ under the most efficient
code. For a coin with probability $p$ of heads, the entropy is

$$
H(p) = -p \log_2 p - (1 - p) \log_2 (1 - p),
$$

which is 0 for a coin that always lands the same way and peaks at 1 bit for a fair coin.

A running example has two Boolean inputs and a Boolean label:

| $X_1$ | $X_2$ | $Y$ |
|---|---|---|
| T | T | T |
| T | F | T |
| T | T | T |
| T | F | T |
| F | T | T |
| F | F | F |

Five labels in six are T, so

$$
H(Y) = -\tfrac56 \log_2 \tfrac56 - \tfrac16 \log_2 \tfrac16 = 0.650 \text{ bits}.
$$

### Conditional entropy and information gain

The uncertainty left after a split is the **conditional entropy**: the entropy of $Y$ within each
child, weighted by the probability of reaching that child. If $X$ takes $v$ values and $Y$ takes
$k$,

$$
H(Y \mid X) = -\sum_{j=1}^{v} P(X = x_j) \sum_{i=1}^{k} P(Y = y_i \mid X = x_j) \log_2 P(Y = y_i \mid X = x_j).
$$

Split the six rows on $X_1$. The four rows with $X_1 = $ T all have $Y = $ T, entropy 0. The two
rows with $X_1 = $ F have one T and one F, entropy 1. So

$$
H(Y \mid X_1) = \tfrac46 \cdot 0 + \tfrac26 \cdot 1 = 0.333.
$$

The **information gain** of a split is the drop in entropy it produces,

$$
IG(X) = H(Y) - H(Y \mid X),
$$

here $IG(X_1) = 0.650 - 0.333 = 0.317$ bits. The greedy algorithm splits on the variable with the
largest gain,

$$
\arg\max_i \, IG(X_i) = \arg\max_i \, \big[ H(Y) - H(Y \mid X_i) \big],
$$

and a split is worth making only if its gain is above zero. What is the gain of splitting the same
six rows on $X_2$, and which variable does the algorithm choose?

<details>
<summary><b>Answer</b></summary>

$X_2 = $ T in rows 1, 3 and 5, all with $Y = $ T, entropy 0. $X_2 = $ F in rows 2, 4 and 6, with
labels T, T, F, entropy $H(\tfrac23) = 0.918$. So

$$
H(Y \mid X_2) = \tfrac36 \cdot 0 + \tfrac36 \cdot 0.918 = 0.459, \qquad
IG(X_2) = 0.650 - 0.459 = 0.191.
$$

$X_1$ gains $0.317$ bits against $X_2$'s $0.191$, so the root splits on $X_1$. Both splits leave
one pure child; $X_1$'s pure child is the larger one, which is what earns it the larger gain.

</details>

Back on the mileage data, the root holds 22 bad and 18 good records. Work out the information gain
of the split on cylinders in the table above.

<details>
<summary><b>Answer</b></summary>

$H(Y) = H(\tfrac{18}{40}) = 0.993$ bits. The pure children (5 and 6 cylinders) and the empty one
(3 cylinders) contribute nothing. The 4-cylinder child holds 21 records with 17 good,
$H(\tfrac{17}{21}) = 0.702$; the 8-cylinder child holds 10 with 1 good, $H(\tfrac{1}{10}) = 0.469$.
Weighted by size,

$$
H(Y \mid \text{cyl}) = \tfrac{21}{40}(0.702) + \tfrac{10}{40}(0.469) = 0.486,
\qquad IG(\text{cyl}) = 0.993 - 0.486 = 0.507 \text{ bits}.
$$

The split removes about half of the root's uncertainty.

</details>

> **Beyond the lecture.** The information gain is never negative. The entropy curve $H(p)$ bends
> downward (it is concave), the parent's class share is the size-weighted average of the
> children's shares, and a weighted average of points on a concave curve lies on or below the curve
> at the averaged position. The second demo below draws exactly that chord. Entropy is not the only
> impurity measure in use: CART, the other classic tree algorithm (Breiman and colleagues, 1984),
> scores splits with the **Gini impurity** $1 - \sum_i p_i^2$, which usually picks the same splits.

## Continuous variables: where should the threshold go?

One branch per value of the variable works for cylinders, which take five values. Horsepower
and weight are real numbers, and nearly every record has a value of its own, so one branch per
value would send each record to its own leaf: a split with a huge branching factor fits any data
set perfectly and generalizes not at all.

Instead the node picks a **threshold** $t$ and asks one yes-or-no question,

$$
\text{branch 1: } X < t, \qquad \text{branch 2: } X \ge t,
$$

so every split is binary; a one-split tree of this kind is a **decision stump**. A single
threshold is coarse, so the same variable may be split again further down the path with a
different threshold. A path can ask "year $< 78$?" and then, on the "yes" branch, "year $< 70$?",
cutting the years into three ranges.

A threshold is scored by the conditional entropy of its two branches,

$$
H(Y \mid X \lessgtr t) = P(X < t)\, H(Y \mid X < t) + P(X \ge t)\, H(Y \mid X \ge t),
$$

and its gain is $IG(Y \mid X \lessgtr t) = H(Y) - H(Y \mid X \lessgtr t)$. The variable as a whole
scores the gain of its best threshold,

$$
IG^*(Y \mid X) = \max_t \, IG(Y \mid X \lessgtr t).
$$

The search over $t$ looks hopeless, since $t$ is a real number, but it is finite. Sort the data by
$X$ into $X_1 \le X_2 \le \dots \le X_m$. Moving $t$ within the gap between two neighbouring values
moves no example from one branch to the other, so the gain is constant there, and it is enough to
try one point per gap, the midpoints

$$
t_i = X_i + \frac{X_{i+1} - X_i}{2}.
$$

Twelve cars sorted by weight, six with good mileage, give eleven gaps. Drag the threshold:

```artifact src=demos/split-gain.jsx
```

The search can be cut further. Only the gaps where the class changes from one car to the next can
hold the best threshold, so on the cars five of the eleven need to be scored, and on real data the
candidates are usually far fewer than the distinct values. Inside a run of cars of one class,
sliding $t$ along the run moves cars of a single class from one branch to the other, and the gain
grows toward one end of the run; the right-hand panel shows why, as the child points slide along
the concave entropy curve.

> **Beyond the lecture.** The claim that the best cut lies where the class changes is a theorem,
> proved for information gain by Fayyad and Irani (1992), who called those cut points *boundary
> points*. The demos' code checks it on thousands of random data sets.

## When should the tree stop growing?

The first split looks good, but the recursion has to end somewhere, and the bias toward small
trees argues for ending it early. Two base cases end it unconditionally:

1. Don't split a node whose records all have the same output value: it is already pure.
2. Don't split a node whose records are identical on every remaining attribute: no test can tell
   them apart, so the node becomes a leaf predicting their majority class.

A third rule looks natural, stop when no split has positive information gain, and it is a trap.
Take the XOR table above, with output $Y = A \text{ XOR } B$. At the root, $Y$ is T half the time.
On either branch of $A$ it is still T half the time, and the same holds for $B$, so

$$
IG(A) = H(Y) - H(Y \mid A) = 1 - 1 = 0, \qquad IG(B) = 0.
$$

Neither variable gains anything on its own, and a tree that stopped here would be a single leaf
that is wrong half the time. Yet the tree that splits on $A$ and then on $B$ classifies every row
correctly. A good split can be invisible until the next one is made, which is why the usual
strategy is to over-split and then **prune** the tree back.

### Trees overfit

Left to run until every leaf is pure, the greedy algorithm drives the training error to zero on
any data set without two identical inputs with different labels, because a leaf can always be cut
down to a single example. A decision tree has no learning bias of its own to stop this. It does
have high variance: a slight change in the training set can produce a completely different tree.
So some bias toward simpler trees has to be added on purpose. Three ways:

- an upper bound on the depth of the tree;
- a lower bound on the number of samples in a leaf;
- **ensembling**, averaging many trees, as random forests do.

The demo grows a tree on 300 points with about one label in twelve flipped, one depth level at a
time. Each split is a threshold on $x_1$ or $x_2$, so each leaf is a rectangle.

```artifact src=demos/tree-depth.jsx
```

A shallow tree finds the two rectangles of the boxes data, and the test error bottoms out near
depth 4 or 5. Past that depth the new splits fence off flipped labels, the training error heads to 0,
and the test error rises: the depth limit is a complexity knob, chosen by validation like $k$ in
$k$-NN. The diagonal is not a union of rectangles, so even the best tree is a
staircase. The xor data repeats the case from above: its gain is a few hundredths of a bit
wherever it lands, the greedy choice is close to arbitrary, and on some samples (try "new sample"
a few times) the first cut lands far from the middle and the tree needs several more levels before
its test error drops.

> **Beyond the lecture.** Pruning grows the full
> tree and then removes splits from the bottom up while a validation set's error does not get
> worse (reduced-error pruning), or minimizes training error plus a penalty per leaf
> (CART's cost-complexity pruning, a regularizer in the sense of
> [note 5](note.html?course=CSCI-UA-473&note=05-linear-regression)). Random forests (Breiman,
> 2001; [note 17](note.html?course=CSCI-UA-473&note=17-bagging-random-forests)) attack the variance directly: each tree is grown deep on a bootstrap resample of the
> training set, considering a random subset of the features at each split, and the forest predicts
> by majority vote. The individual trees overfit in different directions, and the vote averages
> much of that away.

## Trees for regression

Nothing in the greedy recursion depends on the target being a class. When the target is real-valued,
each leaf predicts the average of the training targets that fall into it, so a regression tree is
a piecewise constant function, one constant per rectangle. Entropy has no meaning for a real
target, so the split criterion changes too. The usual choice is the reduction in squared error
around each child's mean.

Trees are popular in practice because they are easy to understand, implement and use, and
cheap to train and to evaluate. Left alone they overfit, so they need limits on depth or on
leaf size, or an ensemble.

## Practice

```artifact src=demos/practice-16.jsx math
```
