---
title: "20 - Non-Linear Dimensionality Reduction: MDS, t-SNE & Autoencoders"
date: "2026-11-24"
---

## Where does PCA run out?

PCA, NMF and LDA from [note 19](note.html?course=CSCI-UA-473&note=19-dimensionality-reduction) all
compute new features as linear combinations of the old ones, $y = Wx$. Two limits of PCA matter
here. The projection is linear: when the data lie on a curved surface, a flat subspace can
approximate the surface but not follow it. The model is also parametric: what it learns is a
finite matrix $W$, fixed in size by $d$ and $p$, and every point goes through the same matrix.

Two families of methods drop one assumption or the other.

**Non-parametric methods** do not learn a map at all. They build a new low-dimensional space and
place each data point in it directly, so that what matters about the points in the original
space, their distances, their neighbours or their similarities, is preserved as well as
possible. Multidimensional scaling (MDS) and stochastic neighbour embedding (SNE, and its
variant t-SNE) work this way. Unlike PCA, which has an exact solution, they move the points step
by step, so finding the solution takes longer.

**Non-linear parametric methods** keep a learned map but let it bend. Kernel PCA from note 19 is
one; autoencoders, neural networks trained to reproduce their own input, are the other one
covered here.

## Multidimensional scaling

### How does MDS place points from distances alone?

Given a data set $D = \{x_1, \dots, x_N\}$, MDS turns it into a **dissimilarity matrix**
$M \in \mathbb{R}^{N \times N}$, whose entry $d_{ij}$ measures how different points $i$ and $j$
are. When the $x_i$ are vectors in $\mathbb{R}^d$, $d_{ij}$ can be any of the usual distances:
Euclidean, Manhattan, cosine. The $x_i$ need not be vectors, though. Dissimilarities between
words, people or proteins may come from judgments or measurements that are not a proper metric,
and may even break the triangle inequality. MDS only assumes that the $d_{ij}$ are given or can
be computed; after that it never looks at the $x_i$ again.

Each point then gets a position $z_i \in \mathbb{R}^p$ with $p < d$, usually $p = 2$ for a plot.
The positions start at random. Write $\hat d_{ij} = \lVert z_i - z_j \rVert$ for the Euclidean
distance between two placed points. The goal is $\hat d_{ij} \approx d_{ij}$ for every pair, and
the **stress** measures how far the layout is from it:

$$
\text{Stress} = \frac{\sum_{i \ne j} \big(d_{ij} - \hat d_{ij}\big)^2}{\sum_{i \ne j} d_{ij}^2} .
$$

The denominator makes the stress a pure number, the same whether distances are measured in
kilometres or miles. From the random start, the points move a little at a time in a direction
that lowers the stress, and the iteration stops once the stress falls below a threshold.

A classic test gives MDS the distances between cities and asks for a map. The figure does this
for 15 US cities, with great-circle distances in thousands of kilometres. Before running it,
guess what comes out:

```artifact src=demos/mds-map.jsx math
```

A run that ends with the stress near zero draws a correct map, often mirrored or turned. The
stress depends only on the distances $\hat d_{ij}$, and those do not change when the whole layout
is reflected, rotated or shifted by a constant, $z_i \to z_i + c$. There are therefore infinitely
many equally good answers, differing only in orientation and position, and which one MDS returns
depends on where the points started.

The start matters in a second way. Restart the figure a few times: about one run in three stops
with the stress between $0.007$ and $0.012$ and a few cities in the wrong place, and running it
longer does not help. Every step lowers the stress, so a run can settle in a **local minimum**, a
layout that no small move improves although a better one exists. MDS is therefore run from
several starts, keeping the layout with the lowest stress.

> **Beyond the lecture.** The figure moves the points with SMACOF (de Leeuw, 1977), which replaces
> every $z_i$ at once by $\frac1N \sum_{j \ne i} d_{ij}\, (z_i - z_j) / \hat d_{ij}$. Such a
> step provably never raises the stress, so no step size has to be tuned. Classical MDS
> (Torgerson, 1952) avoids iterating altogether: it double-centres the matrix of squared
> distances and takes its top eigenvectors. For Euclidean distances between the $x_i$, the result
> is exactly the PCA projection.

### Why does MDS not scale?

The matrix $M$ has $N^2$ entries, and every step of the iteration touches all of them, so MDS
works only for small data sets.

<details>
<summary><b>Answer</b>: how much memory does $M$ need for the 60,000 MNIST training images, at 8 bytes per entry?</summary>

$M$ has $60{,}000^2 = 3.6 \times 10^9$ entries, so $2.88 \times 10^{10}$ bytes, about 29 GB.
Storing only one triangle of the symmetric matrix halves that to about 14 GB, still far more
than a laptop holds.

</details>

A layout that matches every distance may also not exist in $p$ dimensions.
Switch the figure to the four points that are all 1 apart. They are the corners of a regular
tetrahedron, which needs three dimensions; in the plane, MDS settles on a square with four sides
of $0.85$ and two diagonals of $1.21$, and the stress stays at $0.029$ however long it runs or
wherever it starts. Data in hundreds of dimensions have far more such constraints, and a
two-dimensional layout has to break many of them.

## Stochastic neighbour embedding

Stochastic neighbour embedding (Hinton and Roweis, 2002) answers both problems by asking for
less. Instead of preserving every distance, it preserves each point's **neighbourhood**: which
points are close to it, and how close. Far-away points matter little, so the layout no longer has
to honour large distances that the plane cannot hold. Data are usually visualized with a
variant called t-SNE (van der Maaten and Hinton, 2008).

### Why do PCA and t-SNE draw digits so differently?

MNIST holds 70,000 grey images of handwritten digits, 60,000 of them for training, each of
$28 \times 28 = 784$ pixels. Projected onto its first two principal components, the data form one
large blob in which the ten digits overlap, with a few such as 0 and 1 pulled toward opposite
edges. The first two principal components keep the directions of largest variance, which is the
**global** structure of the data: how the whole cloud is spread. A t-SNE embedding of the same
images shows ten mostly separate islands, one per digit, and within each island similar ways of
writing the digit sit together. t-SNE keeps the **local** structure: who is near whom.

### Neighbours as probabilities

SNE describes the neighbourhood of each point $x_i$ by a probability distribution. Put a
Gaussian centred at $x_i$ and let $x_i$ pick a neighbour $x_j$ with probability proportional to
the Gaussian's density at $x_j$:

$$
P_{j|i} = \frac{\exp\!\big(-\lVert x_i - x_j \rVert^2 / 2\sigma_i^2\big)}{\sum_{k \ne i} \exp\!\big(-\lVert x_i - x_k \rVert^2 / 2\sigma_i^2\big)} .
$$

A point close to $x_i$ gets a high probability, a point far away a probability near zero, and the
$P_{j|i}$ sum to 1 over $j$. Each point has its own width $\sigma_i$: a small $\sigma_i$ makes a
tight neighbourhood that puts nearly all the probability on the closest few points, and a large
$\sigma_i$ spreads it more evenly. The results depend heavily on these widths.

The low-dimensional positions $z_i$ get neighbour probabilities of the same form,

$$
Q_{j|i} = \frac{\exp\!\big(-\lVert z_i - z_j \rVert^2\big)}{\sum_{k \ne i} \exp\!\big(-\lVert z_i - z_k \rVert^2\big)} ,
$$

with the variance fixed at $\tfrac12$ for every point, which removes the factor 2 from the
exponent. The positions $z_i$ are what SNE learns: it looks for the layout in which every
$Q_{\cdot|i}$ matches the corresponding $P_{\cdot|i}$.

### How wide should each neighbourhood be?

Choosing $N$ widths by hand is impossible, so SNE asks for something easier to state. The
**perplexity** of point $i$'s distribution is

$$
\text{Perp}(P_i) = 2^{H(P_i)}, \qquad H(P_i) = -\sum_j P_{j|i} \log_2 P_{j|i} ,
$$

where $H$ is the entropy in bits. If $P_{\cdot|i}$ spreads evenly over $k$ points, $H = \log_2 k$
and the perplexity is exactly $k$, so the perplexity reads as the effective number of neighbours.
The user sets one perplexity, a hyperparameter; 30 is a common default. A binary search then
finds, for each point, the $\sigma_i$ that gives its distribution that perplexity.

<details>
<summary><b>Answer</b>: a point gives probability $\tfrac12$ to one neighbour and $\tfrac14$ to each of two others. What is its perplexity?</summary>

$H = \tfrac12 \log_2 2 + 2 \cdot \tfrac14 \log_2 4 = 0.5 + 1 = 1.5$ bits, so the perplexity is
$2^{1.5} \approx 2.83$: a little under three neighbours, since the three are not equally likely.

</details>

The figure marks one point and draws every other point with an area proportional to its
probability of being picked. Guess which point needs the widest Gaussian when all share a
perplexity of 10:

```artifact src=demos/sne-perplexity.jsx math
```

The isolated point gets $\sigma \approx 1.70$, against $0.59$ for a point in the tight group.
A common perplexity asks every point for about the same number of effective neighbours, so a
point in a sparse region needs a wider Gaussian to reach them. With its own $\sigma_i$, each
neighbourhood adapts to the local density of the data.

### Matching the two sets of probabilities

The **Kullback-Leibler divergence** compares two distributions,

$$
D_{KL}(P \,\|\, Q) = \sum_x P(x) \log \frac{P(x)}{Q(x)} ,
$$

which is zero when $P = Q$ and positive otherwise. Unlike a distance, it is not symmetric,
$D_{KL}(P \,\|\, Q) \ne D_{KL}(Q \,\|\, P)$ in general, so it is not a metric. SNE sums it
over all points,

$$
C = \sum_i D_{KL}(P_i \,\|\, Q_i) = \sum_i \sum_j P_{j|i} \log \frac{P_{j|i}}{Q_{j|i}} ,
$$

treats the positions $z_i$ as the parameters, and minimizes $C$ by gradient descent, moving the
points around until the two sets of probabilities agree.

The order of the arguments decides what the layout preserves. When two points are neighbours in
the original space but far apart in the layout, $P_{j|i}$ is large and $Q_{j|i}$ small, and the
term $P_{j|i}\log(P_{j|i}/Q_{j|i})$ is large. Two distant points that end up close in the layout
have a tiny $P_{j|i}$, and their term is small whatever $Q_{j|i}$ is. Breaking up a neighbourhood is
expensive and squeezing distant points together is cheap, so SNE keeps local structure and lets
global structure go. Written with the arguments swapped, $\sum Q \log(Q/P)$, the cost would
punish the opposite mistake.

The layout also depends on where the points start. From a random start, SNE is unlikely to
preserve the global arrangement of the data, so the usual recommendation is to start from the
PCA projection.

## What is the crowding problem?

A point in many dimensions has room for many neighbours at about the same distance; in a plane
there is no room for them all.

<details>
<summary><b>Answer</b>: at most how many points can be at the same distance from each other in the plane? In $\mathbb{R}^p$?</summary>

Three in the plane, the corners of an equilateral triangle; a fourth point cannot be equally far
from all three. In $\mathbb{R}^p$ the answer is $p + 1$, the corners of a regular simplex. Data in
50 dimensions can give a point 51 equally close neighbours, and a two-dimensional layout cannot
show them that way.

</details>

In a two-dimensional SNE layout, points that were at a moderate distance cannot all stay at that
distance. To keep the many near neighbours close, the layout pulls everything toward the centre,
and separate clusters end up pressed together with no gaps between them. This is the **crowding
problem**, one of the biggest issues with SNE.

**t-SNE** fixes it by changing the low-dimensional kernel, replacing the Gaussian in $Q$ by a
Student-t distribution with one degree of freedom,

$$
q_{ij} = \frac{\big(1 + \lVert z_i - z_j \rVert^2\big)^{-1}}{\sum_{k \ne l} \big(1 + \lVert z_k - z_l \rVert^2\big)^{-1}} ,
$$

while the high-dimensional $P$ stays Gaussian. The Student-t has heavy tails: its density falls
like $1/r^2$ instead of $e^{-r^2}$. A pair of points with a moderate probability $p_{ij}$ can
therefore be matched by placing the points much farther apart in the layout than a Gaussian
would allow, and the extra room separates the clusters.

The Student-t is a family of densities. With location $\mu$, scale $s > 0$ and $\nu > 0$
degrees of freedom,

$$
p(x \mid \mu, s, \nu) = \frac{\Gamma\!\left(\frac{\nu + 1}{2}\right)}{\Gamma\!\left(\frac{\nu}{2}\right) \sqrt{\nu \pi}\, s} \left(1 + \frac{(x - \mu)^2}{\nu s^2}\right)^{-\frac{\nu + 1}{2}} ,
$$

against the Gaussian's
$p(x \mid \mu, \sigma) = \frac{1}{\sigma \sqrt{2\pi}} \exp\!\big(-\frac{(x - \mu)^2}{2\sigma^2}\big)$.
The smaller $\nu$, the heavier the tails; as $\nu$ grows the Student-t approaches the Gaussian.
With $\nu = 1$ it is the Cauchy distribution, whose kernel $(1 + r^2)^{-1}$ is the one in
$q_{ij}$ above.

```artifact src=demos/student-t-tails.jsx static math
```

Near the centre the curves differ little; the Cauchy peak is $1/\pi \approx 0.32$ against the
Gaussian's $0.40$. The log scale shows the difference that matters for the layout. At $x = 6$ the
Gaussian density is about $6 \times 10^{-9}$ and the Cauchy density about $0.009$, a million times
more. Points six units apart in a t-SNE layout still have a small but non-negligible
$q_{ij}$, so a pair with a moderate $p_{ij}$ can be matched at that distance.

The next figure embeds six clusters of 25 points from 20 dimensions, with the same $P$ matched once
by a Gaussian and once by a Student-t. Guess the difference before running them:

```artifact src=demos/tsne-crowding.jsx math
```

With the Gaussian the clusters stay loose and close together, their centres about 6 cluster
radii apart, barely more than in the PCA projection. The Student-t instead contracts each cluster
to a tight island and opens the gaps to about 17 or 18 radii, nearly three times as far.

### Reading a t-SNE picture

t-SNE is faster than MDS but still slow: the original algorithm costs $O(N^2)$ per iteration,
since every pair of points enters $Q$. It keeps local structure and gives up global structure,
the reverse of PCA. Distances between clusters and the sizes of clusters in a t-SNE plot carry
little meaning, and changing the perplexity can change the picture a great deal; Wattenberg,
Viégas and Johnson (2016) give many examples of plots that are easy to misread.

t-SNE also provides no mapping function, only positions for the given points; a new point
cannot be placed without rerunning the whole optimization. It suits looking at a data set, and it
cannot supply features that a later model computes on new inputs.

> **Beyond the lecture.** SNE's gradient has a physical reading,
> $\partial C / \partial z_i = 2 \sum_j (P_{j|i} - Q_{j|i} + P_{i|j} - Q_{i|j})(z_i - z_j)$: each
> pair acts as a spring along $z_i - z_j$, pulling the points together when they are less likely
> neighbours in the layout than in the data and pushing them apart in the opposite case. t-SNE also
> symmetrizes the input probabilities, $p_{ij} = (P_{j|i} + P_{i|j}) / 2N$, and normalizes $q_{ij}$
> over all pairs rather than per point, so a single divergence $D_{KL}(P \,\|\, Q)$ replaces the sum
> over points and the gradient becomes
> $4 \sum_j (p_{ij} - q_{ij})(z_i - z_j)\big(1 + \lVert z_i - z_j \rVert^2\big)^{-1}$. Early
> exaggeration multiplies every $p_{ij}$ by about 4 during the first iterations, which forms tight
> clusters while the layout can still rearrange; the crowding figure uses both changes. The
> Barnes-Hut approximation (van der Maaten, 2014) groups distant points and brings the cost per
> iteration to $O(N \log N)$, which makes t-SNE practical for hundreds of thousands of points. UMAP
> (McInnes, Healy and Melville, 2018) follows the same neighbourhood idea, runs faster still, and
> keeps more of the global arrangement.

## Autoencoders

### How can a network train without labels?

A fully connected network from note 13 maps an input $x$ to an output $y$ and learns by
backpropagating the error between its output and a label. Dimensionality reduction has no labels,
only the $x_i$. An **autoencoder** uses the input itself as the target: it is trained to output a
copy of $x$.

Copying is trivial for a network that can pass $x$ through unchanged, so the architecture forbids
it. The middle layer, the **bottleneck**, has $p < d$ units. The first half of the network, the
**encoder**, maps $x \in \mathbb{R}^d$ to a code $z \in \mathbb{R}^p$; the second half, the
**decoder**, maps $z$ back to a reconstruction $\hat x \in \mathbb{R}^d$. Training minimizes a
reconstruction loss, usually the squared error

$$
L = \lVert x - \hat x \rVert^2 ,
$$

averaged over the data, with backpropagation as before. To reconstruct $x$ well, the code $z$ must
keep whatever information about $x$ matters most, and $z$ is the reduced representation. The
space of codes is called the **latent space**.

### Is a linear autoencoder just PCA?

Take an autoencoder with one hidden layer and no non-linearities: $z = W_1 x$ with
$W_1 \in \mathbb{R}^{p \times d}$, and $\hat x = W_2 z$ with $W_2 \in \mathbb{R}^{d \times p}$. Its
loss is

$$
L = \lVert x - \hat x \rVert^2 = \lVert x - W_2 z \rVert^2 = \lVert x - W_2 W_1 x \rVert^2 ,
$$

a linear map of rank at most $p$ fitted to minimize the squared reconstruction error, the
objective of PCA. The figure trains such an autoencoder with a single bottleneck unit on the
centred points of note 19's PCA figure, starting with $w_2$ almost along the direction of least
spread. Guess where it ends up:

```artifact src=demos/linear-autoencoder.jsx math
```

After 300 steps of gradient descent, $w_2$ points at $33°$, the angle of the top eigenvector, and
the loss equals PCA's smallest reconstruction error, $0.45$.

> **Beyond the lecture.** The autoencoder recovers the principal subspace but not necessarily the
> principal components themselves. Any invertible $p \times p$ matrix $A$ gives the same product,
> $W_2 W_1 = (W_2 A)(A^{-1} W_1)$, so the columns of $W_2$ span the top-$p$ eigenvector subspace
> without having to be orthonormal or ordered by variance. For $p = 1$, $A$ is a number: the
> figure's $w_2$ ends with length $1.22$, $w_1$ compensates, and their dot product ends at exactly 1
> (Baldi and Hornik, 1989).

### Deeper encoders

Nothing limits the encoder and the decoder to one layer each. Both can stack several layers with
non-linearities before and after the bottleneck, and for images both can be convolutional
networks (note 14) rather than fully connected ones. The encoder is then a non-linear map from
$\mathbb{R}^d$ to $\mathbb{R}^p$ that can follow curved structure in the data.

One example by Pascal Wallisch compresses a photograph of 1 million pixels through bottlenecks of
three sizes:

| Bottleneck | Compression | Reconstruction MSE |
|---|---|---|
| 1,000 units | 1,000 : 1 | 557.5 |
| 100 units | 10,000 : 1 | 667.6 |
| 10 units | 100,000 : 1 | 691.9 |

A smaller code reconstructs less precisely. At a given code size, a non-linear autoencoder can
learn better codes than a linear one. Hinton and Salakhutdinov (2006) compressed MNIST digits to
30 numbers both ways: the deep autoencoder's reconstructions are nearly indistinguishable from
the originals, while those of 30-component PCA are visibly blurred.

Unlike t-SNE, an autoencoder learns a mapping. Once trained, its encoder computes the code of a
new input in one forward pass.

### Pre-training on unlabelled data

The encoder's features have another use. Suppose a hospital wants a large convolutional network,
with hundreds of millions of parameters, that diagnoses disease from chest X-rays. Radiologists'
labels are expensive, so only a small labelled set exists, while the hospital's archive holds a
very large number of unlabelled X-rays. Training the network on the labelled set alone is almost
guaranteed to overfit.

The unlabelled images can be used first:

1. Train an autoencoder to reconstruct the X-rays. This **pre-training** step needs no labels, so
   it can use the whole archive.
2. Discard the decoder. The encoder that remains has reasonable weights: its features carry
   enough information to reconstruct the images.
3. Put a classifier on top of the encoder, for example pneumonia against no pneumonia, and train
   the whole model again on the small labelled set.

The labelled data then only have to adjust features that already describe X-rays, rather than
learn them from scratch.

## PCA, MDS, t-SNE or an autoencoder?

| | PCA | MDS | t-SNE | Autoencoder |
|---|---|---|---|---|
| Kind | linear, parametric | non-parametric | non-parametric | non-linear, parametric |
| Preserves | variance, global structure | all pairwise distances | neighbourhoods, local structure | what the decoder needs to reconstruct $x$ |
| Input | vectors | any dissimilarities | vectors (or a distance matrix) | vectors, images |
| Solution | exact, eigenvectors or SVD | iterative, minimizes stress | iterative, minimizes $D_{KL}(P \,\|\, Q)$ | iterative, gradient descent |
| Cost | fast | $N^2$ distances, small $N$ only | $O(N^2)$ per iteration | training a network |
| New points | $W x$ | rerun | rerun | one encoder pass |
| Typical use | compression, preprocessing, eigenfaces | maps from distance tables | 2-D plots of clusters | learned features, pre-training |

Start with PCA: it is exact, fast and gives a map for new points. For a small data set given
only as dissimilarities, MDS fits. t-SNE is the usual choice for a two-dimensional picture of
clusters, as long as the picture is read for who is near whom and
not for distances between clusters. An autoencoder is the choice when the reduced features must
be computed for new inputs and the structure is too curved for a linear map, or when a large
unlabelled set can pre-train a network for a small labelled one.

## Practice

```artifact src=demos/practice-20.jsx math
```
