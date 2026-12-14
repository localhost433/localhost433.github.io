---
title: "21 - Clustering: k-means, Hierarchical Clustering & Gaussian Mixtures"
date: "2026-12-01"
---

## What is hidden in unlabelled data?

A journalist wants to write about how machine learning research has changed over thirty years.
A database of every published paper in the field is available, and the plan is to track how the
mix of topics shifts from year to year. Nobody has said what the topics are, though, and no paper
comes labelled with one.

A biologist has hours of video of an animal species going about its day in different settings
and wants a short description of its behaviour: foraging, grooming, resting. The list of
behaviours is not known in advance either. A household with a high energy bill has a time series
of its total consumption and would like to split it into the fridge, the washing machine and the
rest, without knowing which appliances are running or even how many there are.

Each case is **unsupervised learning**: the training set is only the inputs,
$D = \{x_1, \dots, x_N\}$ with $x_n \in \mathbb{R}^d$, with no labels at all. The goal is the
structure behind the data, and that structure is usually hidden. When everything about the data is
explained by the variables provided, the task is **density estimation**, finding the probability
density function the data came from. If some of the variables that explain the data are never
observed, such as the topic of a paper or the appliance behind a spike in consumption, they are
**latent variables**, and the tools are latent variable models: clustering, Gaussian mixture
models, latent Dirichlet allocation. Dimensionality reduction from notes 19 and 20 was one kind of
unsupervised learning; clustering is the next.

**Clustering** groups together similar instances. For image data it can break a picture into
regions that look alike, which is called segmentation; for news articles it can sort them into
sports, health and politics.

## What makes two points similar?

Grouping similar points needs a definition of similar, and the same points can be grouped in very
different ways depending on it. The usual choice is a distance $D(A, B)$ between two points, with
small distances meaning similar. Three properties make a distance behave the way the word suggests:

- **Symmetry**, $D(A, B) = D(B, A)$. Without it, A could look like B while B does not look
  like A.
- **Positivity and self-similarity**, $D(A, B) \ge 0$, with $D(A, B) = 0$ exactly when $A = B$.
  Without it, different objects could be impossible to tell apart.
- **The triangle inequality**, $D(A, B) + D(B, C) \ge D(A, C)$. Without it, A could be like B
  and B like C while A is not at all like C.

The most popular choice in practice is the squared Euclidean distance,
$D(A, B) = \lVert A - B \rVert^2$.

<details>
<summary><b>Answer</b>: does the squared Euclidean distance have all three properties?</summary>

It is symmetric and positive, and zero only when $A = B$, but it breaks the triangle inequality.
Take the points $0$, $1$ and $2$ on a line: $D(0, 1) + D(1, 2) = 1 + 1 = 2$, while
$D(0, 2) = 4$. The plain Euclidean distance $\lVert A - B \rVert$ has all three properties;
squaring it gives up the triangle inequality, and k-means uses the squared form anyway, because
the mean of a set of points is what minimizes their total squared distance.

</details>

Clustering methods come in two kinds. **Flat clustering** returns a single partition of the data:
the news articles go into sports, health and politics, and that is all. k-means, mixtures of
Gaussians and spectral clustering, which works from the eigenvectors of a matrix of similarities
between the points, are flat. **Hierarchical clustering** returns nested groups, so sports can
split further into football, basketball and baseball, and politics into international and
domestic. It is built either bottom-up, by merging (**agglomerative**), or top-down, by splitting
(**divisive**).

## k-means

### The algorithm

k-means is the most popular flat clustering algorithm. It is iterative:

1. **Initialization.** Pick the number of clusters $K$, and place $K$ cluster centres at random
   points of the space.
2. **Repeat:**
   - **Step 1.** Assign every point to the cluster whose centre is closest to it, by the chosen
     distance.
   - **Step 2.** Move every cluster centre to the average of the points assigned to it.
3. **Stop** when no point changes its assignment.

One pass through the two steps is called an iteration, or a round.

### What does k-means minimize?

The two steps look like a sensible heuristic, but both optimize one objective. Give every point
$x_n$ a binary indicator $r_{n,k} \in \{0, 1\}$ for each cluster $k$, equal to 1 when $x_n$ is
assigned to cluster $k$, so that exactly one $r_{n,k}$ per point is 1. With centres
$\mu_1, \dots, \mu_K$, k-means minimizes

$$
L = \sum_{n=1}^{N} \sum_{k=1}^{K} r_{n,k} \, \lVert x_n - \mu_k \rVert^2 ,
$$

the total squared distance from each point to its own centre. There are two sets of variables to
optimize over, the assignments $r_{n,k}$ and the centres $\mu_k$, and k-means optimizes one set at
a time while holding the other fixed.

**Step 1** fixes the centres and optimizes $L$ over the $r_{n,k}$. Each point contributes one term,
$\lVert x_n - \mu_k \rVert^2$ for whichever $k$ it is assigned to, so the best choice is the
closest centre:

$$
r_{n,k} = \begin{cases} 1 & \text{if } k = \arg\min_j \lVert x_n - \mu_j \rVert^2, \\ 0 & \text{otherwise.} \end{cases}
$$

**Step 2** fixes the assignments and optimizes over the centres. $L$ is quadratic in $\mu_k$, so it
is minimized where the derivative is zero:

$$
\frac{\partial L}{\partial \mu_k} = -2 \sum_{n=1}^{N} r_{n,k} \, (x_n - \mu_k) = 0
\quad\Longrightarrow\quad
\mu_k = \frac{\sum_n r_{n,k} \, x_n}{\sum_n r_{n,k}} ,
$$

which is the mean of the points in cluster $k$.

### Why does k-means stop?

Minimizing over one set of variables with the other held fixed is called alternating
minimization. Neither step can raise $L$: step 1 picks the best assignments for the current
centres, and step 2 the best centres for the current assignments. There are only finitely many
ways, at most $K^N$, to assign $N$ points to $K$ clusters. $L$ goes down every time an assignment
changes, so no assignment can come back, and k-means is guaranteed to converge in a finite number
of iterations.

One iteration is cheap. Step 1 compares every point with every centre, $O(KN)$ distance
computations, and step 2 adds up each point once, $O(N)$; both grow by a factor $d$ in
$\mathbb{R}^d$.

### Can k-means stop in the wrong place?

A run that stops has not necessarily found the best clustering. The figure has three blobs and
$K = 3$, with a start that puts two centres in the left blob and the third between the two blobs
on the right. Guess where the run ends before stepping through it:

```artifact src=demos/kmeans-steps.jsx math
```

From that start k-means stops after four rounds with $L = 262.3$, four times the $65.5$ of one
centre per blob. The left blob's points are always closer to one of its own two centres than to
the centre on the right, so nothing ever moves a centre across, and the run ends in a **local
minimum**: no single step improves it, although a better clustering exists. k-means is a
heuristic, and its success depends on the initial choices. Random starts that pick three of the
data points as centres end stuck almost half the time here. The usual remedy, as with MDS in
note 20, is to run k-means from several starts and keep the run with the smallest $L$.

> **Beyond the lecture.** The algorithm is often called Lloyd's algorithm (Lloyd, 1957, published
> 1982). The standard way to choose the starts is k-means++ (Arthur and Vassilvitskii, 2007): the
> first centre is a random data point, and each next centre is a data point drawn with probability
> proportional to its squared distance from the nearest centre chosen so far. Spread-out starts
> like these make a stuck run much less likely, and the expected $L$ is provably within a factor
> $O(\log K)$ of the best possible.

### Features that hide the clusters

Switch the figure to the disc and ring, with $K = 2$. Run on the coordinates $(x, y)$, k-means
never separates them, whatever the start. The points closer to $\mu_1$ than to $\mu_2$ form a
half-plane, so the two clusters of k-means are always separated by a straight line, and no line
has the disc on one side and the whole ring on the other. Sometimes the original feature space is
not suited to k-means while a transformed one is. In the features (radius, angle), the disc and
the ring differ in the first coordinate alone, and k-means separates them; the second panel maps
the result back to $(x, y)$.

The angle in the figure is divided by $\pi$ so that it runs from $-1$ to $1$. Measured in radians
it spans $2\pi$, and then a split by angle into an upper and a lower half has $L \approx 137$,
lower than the $L \approx 187$ of separating the disc from the ring. Most runs end in that split,
which is the better solution of the objective k-means minimizes even though it is not the grouping
that was wanted. Rescaling a feature changes the distances and with them the clusters, as
rescaling one feature changed the neighbours of $k$-NN in note 16.

### How many clusters?

The number of clusters $K$ is an input to k-means, and nothing in the algorithm chooses it.

<details>
<summary><b>Answer</b>: why not run k-means for several values of $K$ and keep the one with the smallest $L$?</summary>

The best $L$ can only go down as $K$ grows. A solution with $K$ centres plus one extra centre
placed on any data point is at least as good, and at $K = N$ every point has its own centre and
$L = 0$. The smallest $L$ therefore always picks the largest $K$.

</details>

> **Beyond the lecture.** A common heuristic plots the best $L$ against $K$ and picks the
> "elbow", where adding a cluster stops paying off much. Others score each $K$ by how much closer
> points are to their own cluster than to the next one (the silhouette), or treat the clustering
> as a probabilistic model and let a penalized likelihood choose.

### Segmenting an image with k-means

Segmentation partitions an image into regions, each of fairly uniform appearance. k-means does
this by treating every pixel as a point in colour space, three numbers for red, green and blue,
clustering those points, and repainting each pixel with the colour of its centre. With $K = 2$ the
picture becomes two flat colours; $K = 3$ and $K = 10$ keep progressively more detail. Bishop's
*Pattern Recognition and Machine Learning* shows one photograph this way and gives the size of each
result as a share of the original: $4\%$, $8\%$ and $17\%$.

<details>
<summary><b>Answer</b>: where do those percentages come from, if the original stores 24 bits per pixel?</summary>

After clustering, a pixel only has to store which centre it belongs to. An index into $K$ centres
needs $\lceil \log_2 K \rceil$ bits: 1 bit for $K = 2$, 2 bits for $K = 3$ and 4 bits for
$K = 10$. Against 24 bits that is $1/24 \approx 4\%$, $2/24 \approx 8\%$ and
$4/24 \approx 17\%$. The $K$ centre colours themselves cost only $24K$ bits for the whole image.
Compressing data by replacing each point with the nearest of a few centres is called vector
quantization.

</details>

## Hierarchical clustering

### Agglomerative clustering

Agglomerative clustering merges very similar instances first and builds larger clusters out of
smaller ones:

1. Start with every instance in a cluster of its own.
2. Repeat: pick the two closest clusters and merge them into one.
3. Stop when only one cluster is left.

There is no $K$ to choose in advance and no random start. The algorithm produces a whole family
of clusterings, one for every number of clusters from $N$ down to 1, drawn as a tree called a
**dendrogram**.

### How far apart are two clusters?

Merging needs the distance between two clusters, and a cluster with several points has no single
position. The common choices, called **linkages**, are:

- **single linkage**: the distance of the closest pair of points across the two clusters;
- **complete linkage**: the distance of the farthest pair across the two clusters;
- **average linkage**: the average distance over all pairs across the two clusters.

The choice changes the result a great deal. The figure's first data set has eight points: 1 and 2
side by side at the top left, 3 and 4 below them, and 5, 6, 7, 8 the same shape to the right.
Points in a pair are 1 apart, the top and bottom rows are 2 apart, and the gap between the left
and right pairs in a row is 1.5. Guess what single and complete linkage do with them before
looking:

```artifact src=demos/linkage-dendrogram.jsx math
```

Single linkage ends with the two rows: the closest pair across $\{1, 2\}$ and $\{5, 6\}$ is 2
and 5, only 1.5 apart, closer than anything across the 2 units between the rows. Complete linkage
ends with the two columns: across $\{1, 2\}$ and $\{5, 6\}$ the farthest pair, 1 and 6, is 3.5
apart, while across $\{1, 2\}$ and $\{3, 4\}$ it is the diagonal from 1 to 4,
$\sqrt{5} \approx 2.24$. Average linkage agrees with complete linkage here.

On the second data set, two blobs joined by a thin bridge, single linkage shows its typical
weakness. One close pair is enough to merge two clusters, so the bridge links the blobs one point
at a time and every merge happens at about the same small height. This is called **chaining**,
and a cut into two clusters splits off a single stray point instead of separating the blobs.
Complete and average linkage look at every pair, keep compact clusters apart, and put a large
jump in height before the last merge.

### Reading a dendrogram

In a dendrogram, every merge is drawn at a height equal to the distance between the two clusters it
joins, so the vertical axis is the merge distance. The leaves along the bottom are the data points.

The horizontal order of the leaves says much less than it seems to. Any merge can be drawn with its
two branches swapped without changing the clustering, so two leaves that sit side by side are not
necessarily closer than two leaves farther apart. Only the height of the merge that joins two
leaves says how far apart they are, and that height is a distance between clusters, not between
the two points.

A flat clustering comes from **cutting** the dendrogram with a horizontal line: every branch the
line crosses becomes one cluster, with all the leaves below it. Moving the line down gives more,
smaller clusters. A rule of thumb, and only that, is to cut where the gap between successive merge
heights is largest, since a long vertical stretch with no merges means the clusters below it stay
far apart; the figure's readout reports where that gap is.

The linkage also shows in the shape of the tree. On real data, such as a set of tumour microarray
measurements from Hastie, Tibshirani and Friedman, average and complete linkage
give fairly balanced trees, while single linkage gives an unbalanced one, a long staircase of
points joining one large cluster one at a time, which is chaining again.

> **Beyond the lecture.** Run as written, agglomerative clustering recomputes the distances
> between all pairs of clusters at each of its $N - 1$ merges, which costs $O(N^3)$ time and
> $O(N^2)$ memory for the table of point distances; this limits it to data sets of moderate size.
> Single linkage has a neat equivalent: build the minimum spanning tree of the points and delete
> its $K - 1$ longest edges. The divisive, top-down version is usually done by repeated splitting,
> for example with k-means at $K = 2$ (bisecting k-means).

## Gaussian mixture models

### Why give each point only one cluster?

Both k-means and the dendrogram cut make **hard assignments**: each point belongs to exactly one
cluster. Real clusters are not always that tidy. They can overlap, so that points in the overlap
could belong to either. Some clusters are wider than others, so a point that is closer to the
centre of a narrow cluster may still belong to the wide one around it. And distances, especially
in a two-dimensional projection of the data, can mislead.

Probabilistic clustering handles all three by letting each point belong to a cluster only in a
probabilistic sense. The same point can then belong to several clusters in different proportions,
and clusters can overlap and have different sizes and widths. The figure shows the difference on
three overlapping groups: with hard assignment every point gets one colour, and with soft
assignment a point's colour is mixed from all three in proportion to how strongly it belongs to
each.

```artifact src=demos/hard-vs-soft.jsx static math
```

The model behind it tells a **generative story** of how the data came about: first decide which
cluster $y$ a point comes from, then draw the point from that cluster's distribution. The
probability of a point is then

$$
p(x) = \sum_{k=1}^{K} P(y = k) \, p(x \mid y = k) .
$$

The parameters of each cluster's distribution have to be estimated without knowing which cluster
any point came from, since $y$ is a latent variable. With a Gaussian for each $p(x \mid y = k)$
this is a **Gaussian mixture model**, the soft counterpart of k-means.

### The multivariate Gaussian

The multivariate Gaussian on $x \in \mathbb{R}^d$ has a mean vector $\mu \in \mathbb{R}^d$ and a
$d \times d$ covariance matrix $\Sigma$:

$$
\mathcal{N}(x \mid \mu, \Sigma) = \frac{1}{(2\pi)^{d/2} \, \lvert \Sigma \rvert^{1/2}} \exp\!\Big(-\tfrac{1}{2} (x - \mu)^\top \Sigma^{-1} (x - \mu)\Big) .
$$

The fraction in front is the normalization that makes the density integrate to 1, with
$\lvert \Sigma \rvert$ the determinant, and the shape comes from the exponent. The density is
constant wherever the quadratic form $(x - \mu)^\top \Sigma^{-1} (x - \mu)$ is constant, so its
contours are ellipses in the plane, and ellipsoids in more dimensions, centred on $\mu$. The entry
$\Sigma_{ij}$ measures how much $x_i$ and $x_j$ vary together, and $\Sigma_{ii}$ is the variance
of $x_i$.

The form of $\Sigma$ decides the shape of the contours:

- $\Sigma = I$, or more generally $\Sigma = \sigma^2 I$: circles. A Gaussian like this is called
  **isotropic**, or spherical; it spreads the same amount in every direction.
- $\Sigma$ diagonal: ellipses with their axes along the coordinate axes. The coordinates are then
  independent, which is the Gaussian naive Bayes model of note 10.
- $\Sigma$ any symmetric positive definite matrix: ellipses turned to any angle. A covariance
  matrix is always positive semidefinite; the density needs $\Sigma^{-1}$, so here it must also be
  invertible.

```artifact src=demos/gaussian-shapes.jsx static math
```

The general case reduces to the diagonal one by a change of basis. Write $\Sigma = U \Lambda U^\top$,
with the eigenvectors $u_1, \dots, u_d$ of $\Sigma$ as the columns of $U$ and the eigenvalues
$\lambda_1, \dots, \lambda_d$ on the diagonal of $\Lambda$. In the rotated coordinates
$y = U^\top (x - \mu)$ the quadratic form becomes $\sum_i y_i^2 / \lambda_i$. The eigenvectors
therefore give the directions of the ellipse's axes, and the eigenvalues their relative
elongations: on the contour where the form equals 1, the semi-axis along $u_i$ has length
$\lambda_i^{1/2}$. This is the same eigen-decomposition that gave the principal components in
note 19.

### Fitting one Gaussian

Given data $D = \{x_1, \dots, x_N\}$, the maximum likelihood estimates of the two parameters are
the sample mean and the sample covariance,

$$
\mu_{ML} = \frac{1}{N} \sum_{n=1}^{N} x_n , \qquad
\Sigma_{ML} = \frac{1}{N} \sum_{n=1}^{N} (x_n - \mu_{ML})(x_n - \mu_{ML})^\top .
$$

$\Sigma_{ML}$ is the covariance matrix of note 19, computed after centring the data at $\mu_{ML}$.

Old Faithful, a geyser in Yellowstone, is a classic example. A record is one eruption:
how long it lasted, and how long the wait before it was. The figure uses 272 eruptions drawn to
look like those records, and fits them first with one Gaussian, then with a mixture of two.

```artifact src=demos/geyser-one-vs-two.jsx static math
```

The eruptions fall into two clumps: short ones of about 2 minutes after a wait of about 54, and
long ones of about 4 minutes after a wait of about 80. A single Gaussian cannot follow that. The
fitted mean lands at 3.4 minutes and 71 minutes of waiting, in the gap between the clumps, where
hardly any eruption falls, and its contours spread over the empty space between them. Two
Gaussians, one per clump, fit much better: the log-likelihood of the data rises from $-1290.5$ to
$-1128.8$.

### Mixing several Gaussians

A **Gaussian mixture model** adds up $K$ Gaussians, each with its own weight:

$$
p(x) = \sum_{k=1}^{K} \pi_k \, \mathcal{N}(x \mid \mu_k, \Sigma_k) ,
\qquad \pi_k \ge 0 \ \text{ for every } k , \qquad \sum_{k=1}^{K} \pi_k = 1 .
$$

Every $\mathcal{N}(x \mid \mu_k, \Sigma_k)$ is a **component**, and $\pi_k$ is its **mixing
coefficient**. The constraints on the $\pi_k$ make $p(x)$ a density: it is non-negative, and it
integrates to $\sum_k \pi_k = 1$. Given enough components, and their means, covariances and
weights adjusted, a mixture of simple Gaussians can model almost any continuous density.

```artifact src=demos/mixture-1d.jsx static math
```

The mixing coefficients are the prior probabilities of the components, $\pi_k = P(y = k)$, and
the components are the conditional densities, $\mathcal{N}(x \mid \mu_k, \Sigma_k) = p(x \mid y = k)$,
so the mixture is the generative story above with Gaussians filled in.

### Which component did a point come from?

Bayes' rule turns the generative story around. Given a point $x$, the posterior probability that
it came from component $k$ is

$$
P(y = k \mid x) = \frac{\pi_k \, \mathcal{N}(x \mid \mu_k, \Sigma_k)}{\sum_{j=1}^{K} \pi_j \, \mathcal{N}(x \mid \mu_j, \Sigma_j)} .
$$

These $K$ numbers are the point's **soft assignment**: they are non-negative and sum to 1 over the
components. A point deep inside one cluster gets a posterior near 1 for that cluster, and a point
where two clusters overlap gets a share of each. Taking the most probable component recovers a
hard assignment. These are the numbers that mixed the colours in the soft-assignment panel of
the three-group figure above, fitted there with $K = 3$.

The next figure marks a new eruption on the two-component fit of the geyser data, away from both
clumps. Guess which component claims it:

```artifact src=demos/gmm-new-eruption.jsx math
```

The posterior gives the marked eruption to the short eruptions with probability 0.999, although
in minutes it is four times closer to the long eruptions' centre. Each component measures
distance through its own $\Sigma^{-1}$, in standard deviations along each direction, and the
eruptions spread about 6 minutes in waiting time but only 15 to 23 seconds in length. A wait of 75
minutes is unusual for a short eruption; a length of 2.2 minutes is far more unusual for a long
one. k-means measures every direction in the same units and has no way to learn that one feature
varies more than another. Its boundary between two centres is also always a straight line, while
the boundary where two mixture components have equal posterior is curved whenever their
covariances differ, since the log of the ratio of two Gaussians is quadratic in $x$.

### Why is fitting a mixture hard?

Maximum likelihood has the closed form above for one Gaussian. A mixture's likelihood of
the data is a product over the points of a sum over the components,

$$
p(D \mid \pi, \mu, \Sigma) = \prod_{n=1}^{N} \sum_{k=1}^{K} \pi_k \, \mathcal{N}(x_n \mid \mu_k, \Sigma_k) ,
$$

and its logarithm is

$$
\ln p(D \mid \pi, \mu, \Sigma) = \sum_{n=1}^{N} \ln \Big[ \sum_{k=1}^{K} \pi_k \, \mathcal{N}(x_n \mid \mu_k, \Sigma_k) \Big] .
$$

The logarithm sits outside the inner sum and cannot be moved inside it. A single Gaussian's log
density is a quadratic in $\mu$, and setting the gradient to zero gives the sample mean
directly. Here the gradient with respect to $\mu_k$ weights each point by its posterior
$P(y_n = k \mid x_n)$, which itself depends on every mean, covariance and weight, and setting it
to zero gives no closed-form solution.

If the component $y_n$ of every point were known, the problem would fall apart into easy pieces.
The inner sum would be replaced by the single term for the known component, the log-likelihood
would become a sum of separate Gaussian terms, and each component would be fitted to its own
points by the formulas for one Gaussian, with $\pi_k$ the share of points in component $k$. The
**expectation maximization** (EM) algorithm builds on this: it fills in the unknown components
with their posteriors and alternates between that step and refitting the Gaussians.

> **Beyond the lecture.** EM parallels k-means step for step. The first step computes the
> posterior $P(y_n = k \mid x_n)$ of every point under the current parameters, a soft version of
> assigning each point to its nearest centre. The second step refits every component with each
> point weighted by its posterior: $\mu_k$ becomes the weighted mean of all the points, $\Sigma_k$
> the weighted covariance, and $\pi_k$ the average posterior. No round lowers the
> log-likelihood, and like k-means it can stop at a local maximum, so it is run from several starts.
> The likelihood also has a trap that k-means
> lacks: a component that shrinks onto a single data point has a density at that point that grows
> without bound as its variance goes to zero, so the likelihood has no maximum at all, and
> implementations keep a small floor under the variances.

## k-means, hierarchical clustering or a mixture?

| | k-means | Agglomerative clustering | Gaussian mixture |
|---|---|---|---|
| Output | one partition into $K$ clusters | a dendrogram: every number of clusters from $N$ to 1 | a posterior for every point and cluster, and a density $p(x)$ |
| Must choose | $K$ and the starting centres | the linkage, and where to cut | $K$ and the starting parameters |
| Objective | minimizes $L = \sum_n \sum_k r_{n,k} \lVert x_n - \mu_k \rVert^2$ | none; greedy merges of the closest clusters | maximizes $\ln p(D)$ |
| Randomness | different starts, different results; local minima | deterministic | different starts, different results |
| Cost | $O(KN)$ per iteration | $O(N^2)$ memory, $O(N^3)$ time as written | more per iteration than k-means: a covariance per cluster |
| Cluster shape | always separated by straight boundaries, roughly round, similar sizes | single: long chains; complete and average: compact groups | ellipses of any size, shape and weight; curved boundaries |

For a large data set with roughly round clusters of similar size and a reasonable guess at $K$,
k-means is fast and simple; run it from several starts and keep the smallest $L$. If the clusters
only separate after a change of features, change the features first. When the number of clusters
is unknown, the data set is small, or nested groups are of interest, agglomerative clustering
shows every level at once, and the linkage decides what kind of cluster it finds. When clusters
overlap or differ in width, shape or size, a Gaussian mixture fits the data better than either and
gives each point a probability for every cluster.

## Practice

```artifact src=demos/practice-21.jsx math
```
