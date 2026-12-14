---
title: "19 - Dimensionality Reduction: PCA, NMF & LDA"
date: "2026-11-19"
---

## What is there to learn without labels?

Every method so far was trained on pairs $(x_i, y_i)$ and judged by how well it predicted $y$.
**Unsupervised learning** trains on the inputs alone,

$$
D = \{x_1, x_2, \dots, x_N\}, \qquad x_i \in \mathbb{R}^d ,
$$

and there is no $y$ to predict. The structure of the inputs themselves can still be
learned. Two tasks make up most of the field:

- **Dimensionality reduction** looks for a representation of the data in fewer dimensions. Choosing
  which features to keep is one way to do it.
- **Clustering** looks for groups in the data, so that later decisions can act on the group a
  new point falls into.

High-dimensional data are the normal case. A grey face image of $100 \times 100$ pixels is a
point in $\mathbb{R}^{10{,}000}$. A news article stored as word counts over a vocabulary of about
20,000 words is a point in $\mathbb{R}^{20{,}000}$. Gene expression arrays and MEG brain
recordings measure thousands of quantities per sample.

Fewer dimensions mean fewer parameters to fit, which saves memory and time and usually helps a
model generalize from the same amount of data. Two or three dimensions can be plotted and looked
at. A compact description of normal data also makes the points that do not fit it stand out,
which is how many anomaly detectors work. Behind all of these sits the curse of dimensionality:
data in many dimensions behave in ways that intuition from two or three dimensions does not
predict.

## Where does the volume of a high-dimensional ball sit?

The volume of a ball of radius $r$ in $d$ dimensions is

$$
V_d(r) = \frac{2\pi^{d/2}\, r^d}{d\, \Gamma(d/2)} ,
$$

where $\Gamma$ is the gamma function, $\Gamma(x) = (x-1)!$ for a positive integer $x$. The
constant in front does not matter here; what matters is that the volume grows as $r^d$. Take the
outer shell of thickness $\epsilon$, everything between radius $r - \epsilon$ and $r$. Its share
of the volume is

$$
\delta_d = \frac{V_d(r) - V_d(r - \epsilon)}{V_d(r)} = \frac{r^d - (r-\epsilon)^d}{r^d} = 1 - \left(1 - \frac{\epsilon}{r}\right)^{d} .
$$

In one dimension a shell of $5\%$ of the radius holds $5\%$ of the length. Before moving the
sliders, guess its share in 100 dimensions:

```artifact src=demos/shell-volume.jsx math
```

Since $1 - \epsilon/r < 1$, the power $(1 - \epsilon/r)^d$ goes to zero as $d$ grows, and the
shell's share goes to 1 for any thickness. In high dimensions almost all of the volume sits in a
thin layer near the surface, and the centre of the ball is nearly empty. The same holds for
a cube, and so for data spread uniformly over one: most points lie near the boundary, and a small
neighbourhood around any point contains few of the others.

Bellman named this the **curse of dimensionality** in 1961. The term covers the whole family of
problems that come with analysing data in many dimensions, of which the empty interior is one.

> **Beyond the lecture.** $\Gamma(x) = (x-1)!$ covers even $d$, where $d/2$ is an integer. Odd $d$
> needs $\Gamma$ at half-integers, from $\Gamma(1/2) = \sqrt{\pi}$ and $\Gamma(x+1) = x\,\Gamma(x)$;
> the formula then gives $V_1 = 2r$, $V_2 = \pi r^2$, $V_3 = \tfrac43 \pi r^3$ as it should. The
> unit ball's volume itself rises to about $5.26$ at $d = 5$ and then falls toward zero: $2.55$ at
> $d = 10$ and $0.026$ at $d = 20$, while the cube around it, of side 2, has volume $2^d$.

## How much data does a simple classifier need as features are added?

Consider a three-class problem and the simplest classifier one can build from data:

1. divide the feature space into equal bins;
2. in each bin, count the training examples of each class;
3. label each bin with its majority class;
4. for a new example $x_0$, find its bin;
5. give $x_0$ that bin's label.

Start with one feature, cut into 3 bins, and 9 training examples, 3 per bin on average. The
classes overlap too much along that one feature, so add a second one and keep the same 3 cuts
per axis. The plane now has $3^2 = 9$ bins, and a choice has to be made. Keeping the density at 3
examples per bin needs 27 examples. Keeping the 9 examples leaves one example per bin on average,
and many bins with none, so most bins have no majority to report. A third feature makes it
worse: $3^3 = 27$ bins, and 81 examples to keep the same density. With $d$ features the
classifier needs $3^{d+1}$ examples, a number that grows exponentially in $d$.

The binned classifier is crude, and better methods suffer less, but no method escapes the effect
entirely. Three remedies help:

- **prior knowledge** built into the model, as a convolutional network builds in that the same
  local pattern matters anywhere in an image
  ([note 14](note.html?course=CSCI-UA-473&note=14-convolutional-networks));
- **a smoother target function**, so that one example says something about a larger region
  around it;
- **dimensionality reduction**.

In practice the curse means that for a fixed number of training examples there is a number of
features beyond which a classifier gets worse rather than better as features are added. The
information lost by dropping dimensions is then more than paid back by a more accurate fit in
the smaller space.

## When can dimensions be dropped without losing much?

Reducing dimension works when the data occupy a lower-dimensional space than the one they
are written in. Points in the plane ($d = 2$) that lie close to one line are described almost
fully by one number, their position along it ($k = 1$). Points in space ($d = 3$) that lie close
to a plane are described by two. The **intrinsic dimension** $k$ is the number of coordinates the
data need.

Take a data set of images of the digit 3, each $64 \times 64 = 4096$ pixels. All of them were made
from one image of a 3, by translating it and rotating it. What is the intrinsic dimension of the
data set?

<details>
<summary><b>Answer</b></summary>

Three: a horizontal shift, a vertical shift and an angle determine every image, so the 4096-pixel
images lie on a three-dimensional surface in $\mathbb{R}^{4096}$. The surface is curved: the
pixel values of a shifted or rotated image are not a linear function of the shift or the angle.
A linear method can only approximate it with a flat subspace, which needs more than three
dimensions to fit well.

</details>

## Selecting features or building new ones

There are two ways to get from $d$ dimensions to $p < d$.

**Feature selection** keeps $p$ of the original features and drops the rest:

$$
\begin{bmatrix} x_1 \\ x_2 \\ \vdots \\ x_d \end{bmatrix} \longrightarrow
\begin{bmatrix} x_{i_1} \\ x_{i_2} \\ \vdots \\ x_{i_p} \end{bmatrix}, \qquad p < d .
$$

**Feature extraction** maps the whole feature space to a new one of lower dimension,

$$
\begin{bmatrix} x_1 \\ x_2 \\ \vdots \\ x_d \end{bmatrix} \longrightarrow
f\!\left(\begin{bmatrix} x_1 \\ x_2 \\ \vdots \\ x_d \end{bmatrix}\right) =
\begin{bmatrix} y_1 \\ y_2 \\ \vdots \\ y_p \end{bmatrix},
$$

chosen so that the new features keep most of the information in the old ones. The methods below
are linear: PCA and LDA use a map $y = Wx$ with $W \in \mathbb{R}^{p \times d}$, so each new
feature is a weighted sum of the old ones, and NMF approximates each point by a weighted sum of a
few learned vectors. Non-linear maps exist too, among them kernel PCA, which applies the kernel
idea of [note 12](note.html?course=CSCI-UA-473&note=12-kernels) to PCA.

The methods differ in what the map is asked to preserve.

- **Signal representation**: the lower-dimensional space should preserve as much of the
  original signal in the data as possible. Principal component analysis (PCA) is the standard
  example.
- **Discriminatory ability**: the lower-dimensional space should keep as much of the information
  that separates the classes as possible. Linear discriminant analysis (LDA) is the standard
  example, and it needs labels.

## Principal component analysis

Given $n$ points $x_i \in \mathbb{R}^d$, the aim is to reduce them to $p < d$ dimensions with a
linear map. Choose $p$ directions $u_1, \dots, u_p$, unit vectors orthogonal to each other,

$$
\lVert u_j \rVert = 1, \qquad u_i^T u_j = 0 \ \text{ for } i \ne j ,
$$

an **orthonormal basis** of a $p$-dimensional subspace. The coordinate of $x$ along $u_j$ is its
projection $z_j = u_j^T x$, and $x$ is represented by the $p$ numbers

$$
z = \begin{bmatrix} z_1 \\ \vdots \\ z_p \end{bmatrix} = \begin{bmatrix} u_1^T x \\ \vdots \\ u_p^T x \end{bmatrix} = U^T x,
\qquad
U = \begin{bmatrix} \vert & & \vert \\ u_1 & \cdots & u_p \\ \vert & & \vert \end{bmatrix} \in \mathbb{R}^{d \times p} .
$$

### What makes a subspace good?

The matrix $U$ does two jobs. It **encodes**, $z = U^T x$, and it **decodes**,
$\tilde x = Uz = \sum_{j=1}^{p} z_j u_j$, a point of the subspace that stands in for $x$. A good
$U$ loses little in the round trip: the total squared **reconstruction error** should be small,

$$
\min_{U \in \mathbb{R}^{d \times p}} \sum_{i=1}^{n} \lVert x_i - \tilde x_i \rVert^2
= \min_{U} \sum_{i=1}^{n} \lVert x_i - U z_i \rVert^2
= \min_{U} \sum_{i=1}^{n} \lVert x_i - UU^T x_i \rVert^2 .
$$

Another reasonable demand is that the projections keep the data spread out. For any function
$f$ of the data, write the empirical mean and variance as

$$
\hat{\mathbb{E}}[f(x)] = \frac1n \sum_{i=1}^{n} f(x_i), \qquad
\hat{\mathbb{V}}[f(x)] = \hat{\mathbb{E}}[f(x)^2] - \hat{\mathbb{E}}[f(x)]^2 .
$$

Centre the data first, subtracting the mean from every point, which can always be done. Then
every projection $u^T x$ has mean zero and its variance is $\hat{\mathbb{E}}[(u^T x)^2]$. This
objective asks to **maximize the variance of the projected data**,

$$
\max_{U \in \mathbb{R}^{d \times p},\ U^T U = I} \hat{\mathbb{E}}\big[\lVert U^T x \rVert^2\big] .
$$

The figure takes forty centred points and one direction $u$ ($p = 1$). Each point is split into
its projection onto the line and the residual left over. Turning $u$ changes both the variance of
the projections and the reconstruction error. How does their sum change?

```artifact src=demos/pca-two-objectives.jsx math
```

The residual $x - uu^Tx$ is perpendicular to $u$, so each point is the hypotenuse of a right
triangle whose legs are the projection and the residual:

$$
\lVert x \rVert^2 = (u^T x)^2 + \lVert x - uu^T x \rVert^2 .
$$

Averaged over the data, the variance along $u$ plus the mean squared reconstruction error equals
$\hat{\mathbb{E}}[\lVert x \rVert^2]$, which does not depend on $u$. The same holds for $p$
directions, with $\lVert U^T x \rVert^2$ in place of $(u^T x)^2$. So the direction that keeps the
most variance is the direction that loses the least in reconstruction, and the two objectives
are one problem. On the figure's points the variance peaks at $4.06$ when $u$ points at about
$33°$, and the error bottoms out there at $0.46$; the two add up to $4.51$ at every angle.

### Principal components as eigenvectors

Collect the centred points as the columns of $X = [x_1 \cdots x_n] \in \mathbb{R}^{d \times n}$.
For one direction the objective is

$$
\max_{\lVert u \rVert = 1} \hat{\mathbb{E}}\big[(u^T x)^2\big]
= \max_{\lVert u \rVert = 1} \frac1n \sum_{i=1}^{n} (u^T x_i)^2
= \max_{\lVert u \rVert = 1} \frac1n \lVert u^T X \rVert^2
= \max_{\lVert u \rVert = 1} u^T \Big(\frac1n XX^T\Big) u .
$$

The matrix $C = \frac1n XX^T$ is the **covariance matrix** of the data, and the maximum is its
largest eigenvalue, reached at the matching eigenvector. A Lagrange multiplier shows why. At the
best $u$ the gradient of $u^T C u - \lambda(u^T u - 1)$ vanishes, so $2Cu - 2\lambda u = 0$:
$Cu = \lambda u$, and $u$ is an eigenvector of $C$. The objective at an eigenvector is
$u^T C u = \lambda u^T u = \lambda$, so the best of them is the one with the largest eigenvalue.

The first **principal component** is the top eigenvector of the covariance matrix, and its
eigenvalue is the variance the data have along it. The next direction, orthogonal to the first,
is the second eigenvector, and so on: the top $p$ eigenvectors of $C$ form the best $U$. In
full:

1. put the data in a $d \times n$ matrix $X$, one point per column;
2. centre it, subtracting the mean $\bar x$ from every column: $X_c = X - \bar x \mathbf{1}^T$;
3. compute the covariance matrix $C = \frac1n X_c X_c^T$;
4. find the eigenvalues and eigenvectors of $C$;
5. keep the $p$ eigenvectors with the largest eigenvalues as the principal components.

The number $p$ is a hyperparameter, usually chosen by looking at the eigenvalues. Each eigenvalue
is the variance captured along its direction, so $\lambda_1 + \dots + \lambda_p$ over the sum of
all of them is the share of the variance the first $p$ components keep. High-dimensional data
often lie close to a linear subspace, and noise adds only small variability in the remaining
directions. The eigenvalues then fall off sharply after the first few, as they do for collections
of face images, and dropping the directions with small eigenvalues costs little.

## Computing PCA with the SVD

The covariance matrix is $d \times d$, and forming it takes $O(nd^2)$ time. Finding all of its
eigenvectors is just as expensive when $d$ is large. For $256 \times 256$ images,
$d = 65{,}536$ and $C$ has more than four billion entries.

The **singular value decomposition** (SVD) of the data matrix avoids forming $C$ at all:

$$
X = U_{d \times d}\, \Sigma_{d \times n}\, V_{n \times n}^T, \qquad U^T U = I_{d}, \quad V^T V = I_{n},
$$

with $\Sigma$ diagonal, holding the **singular values** $\sigma_1 \ge \sigma_2 \ge \dots \ge 0$.
The left singular vectors of $X$, the columns of $U$, are the principal components of
$C = \frac1n XX^T$, and the top $p$ of them can be computed in $O(ndp)$ operations. Why are the
left singular vectors of $X$ the eigenvectors of $C$?

<details>
<summary><b>Answer</b></summary>

Substitute the SVD into $C$ and use $V^T V = I$:

$$
XX^T = U\Sigma V^T V \Sigma^T U^T = U\, \Sigma\Sigma^T\, U^T,
\qquad\text{so}\qquad
C = U \left(\frac{\Sigma\Sigma^T}{n}\right) U^T .
$$

$\Sigma\Sigma^T$ is diagonal with entries $\sigma_j^2$, so this is an eigendecomposition of $C$:
the columns of $U$ are its eigenvectors, with eigenvalues $\lambda_j = \sigma_j^2 / n$. The largest
singular values give the largest eigenvalues, in the same order.

</details>

### Compressing a picture

A grey picture is itself a matrix, and its SVD $X = U\Sigma V^T$ can be truncated. Keep the top
$k$ singular values: the first $k$ columns of $U$ ($U'$), the top $k$ diagonal entries of
$\Sigma$ ($\Sigma'$) and the first $k$ rows of $V^T$ ($V'^T$), and rebuild

$$
X' = U' \Sigma' V'^T .
$$

Smaller $k$ means more compression. Among all matrices of rank $k$, $X'$ is the one closest to
$X$ in squared error, and that error is the sum of the squared singular values that were
dropped, $\lVert X - X' \rVert_F^2 = \sum_{j > k} \sigma_j^2$; Eckart and Young proved this in
1936. The figure truncates a $102 \times 48$ picture of the Eiffel Tower, with its 48 singular
values on the right. Before moving the slider, guess what rank 1 looks like:

```artifact src=demos/svd-image.jsx math
```

The first singular value is far larger than the rest, because most of the picture's sum of
squares is its overall brightness: rank 1 keeps $93.9\%$ of it and still looks like bands. The
shape of the tower is spread over the smaller singular values, which decline slowly, so it comes
back gradually as $k$ grows.

Storing $X'$ takes $k(m + n + 1)$ numbers for an $m \times n$ picture, against $mn$ for the
picture itself. This small picture saves little, and the saving runs out early: past $k = 32$,
$151k$ exceeds the $4{,}896$ pixels. Large photographs save far more. Take a grey photo of
$3224 \times 4867$ pixels. How large can $k$ be while the rank-$k$ version still takes under a
tenth of the space?

<details>
<summary><b>Answer</b></summary>

The picture has $3224 \times 4867 = 15{,}691{,}208$ pixels, and a tenth of that is about
$1{,}569{,}121$. Rank $k$ needs $k(3224 + 4867 + 1) = 8092k$ numbers, which stays below the tenth
up to $k = 193$ ($1{,}561{,}756$ numbers); $k = 194$ needs $1{,}569{,}848$.

Whether 193 components are enough depends on the photo. A photo of the Washington Monument at
this size, in an example by Pascal Wallisch, is recognizable but streaky with 20 or 40
components and close to the original at 320. Rank 320 stores $8092 \times 320 = 2{,}589{,}440$
numbers, $16.5\%$ of the pixels, a saving of about $83\%$.

</details>

## PCA at work

**Eigenfaces.** Turk and Pentland (1991) ran PCA on a collection of face images. The principal
components, reshaped back into images, look like ghostly faces and are called eigenfaces. Every
face is the mean face plus a weighted sum of eigenfaces, with the weights obtained by projecting
the face onto each eigenvector. The more components are used, the closer the sum comes to the
image; in one example, 13 components already give a near copy. A face can then be stored,
compared and recognized through a short vector of weights instead of thousands of pixels.

**Text: latent semantic analysis.** Let $v_1, \dots, v_d$ be the words of a corpus's vocabulary
and $x_1, \dots, x_N$ its documents. Represent each document as a vector $x_i \in \mathbb{R}^d$
whose $j$-th entry counts how many times word $v_j$ appears in it, an even simpler representation
than TF-IDF. A truncated SVD, which is PCA without the centring, factors the $d \times N$ count
matrix as

$$
X_{d \times N} \approx U_{d \times k}\, Z_{k \times N} ,
$$

so each document gets a short vector $z_i$ of $k$ numbers. A document about markets has large
counts for "stocks" and "chairman", one about sport for "wins" and "game", and words like "the"
are large in every document. Each column of $U$ weights words that tend to occur together, so the
$z_i$ describe documents by topic rather than by exact wording. These representations are useful
downstream: the similarity $z_1^T z_2$ of two documents is usually a better measure than the raw
$x_1^T x_2$, since two articles about the same subject can share few exact words. Deerwester and
colleagues (1990) introduced the method for information retrieval as **latent semantic
analysis**.

Both uses work because faces and documents lie close to a flat subspace of their huge spaces.
When the data lie on a curved surface, as the rotated and shifted 3s do, PCA needs more
components than the intrinsic dimension, since a flat subspace can only approximate the curve.
Kernel PCA replaces the inner products by a kernel and can follow such curved structure.

## Non-negative matrix factorization

The reconstruction objective of PCA can be written as a factorization: find $W$ and $Z$ that
minimize

$$
\operatorname*{arg\,min}_{W, Z}\ \lVert X - WZ \rVert_F^2 ,
$$

where $W \in \mathbb{R}^{d \times p}$ plays the role of the projection matrix and
$Z \in \mathbb{R}^{p \times n}$ holds the low-dimensional codes of the data, one column per point;
in PCA both can take positive or negative values. **Non-negative matrix factorization** (NMF) adds
one constraint: every entry of both factors is non-negative,

$$
\operatorname*{arg\,min}_{W, Z}\ \lVert X - WZ \rVert_F^2
\qquad \text{subject to} \qquad W \ge 0, \ Z \ge 0 .
$$

The data matrix has to be non-negative too, since a product of non-negative matrices cannot have
a negative entry. Pixel intensities and word counts qualify.

### Why insist on non-negative factors?

Read the columns $w_1, \dots, w_p$ of $W$ as the elements of a dictionary. Every point $x$ is then
approximated by a combination of the elements, with weights from its code $z$:

$$
\hat x = w_1 z_1 + w_2 z_2 + \dots + w_p z_p .
$$

With $w, z \ge 0$ the combination can only add elements, never subtract them, which makes the
pieces easier to interpret. If the dictionary holds a nose, lips, eyes and ears, a face is built
by adding those parts with different weights. Without the constraint, as in PCA, coefficients and
dictionary elements can both be negative: a face is built by adding some components and cancelling
others, and what any one component means is harder to say.

Lee and Seung (1999) showed the difference on face images. The PCA basis images are whole faces,
each with light and dark regions everywhere. The NMF basis images are localized parts: one is
mostly a nose, another a pair of eyebrows, another a mouth.

NMF is harder to compute than PCA, which has an exact solution through the SVD: the NMF problem
has no closed form and needs a constrained optimization algorithm. Standard libraries such as
scikit-learn implement one.

> **Beyond the lecture.** Lee and Seung's algorithm alternates two multiplicative updates, entry by
> entry: $Z \leftarrow Z \odot \frac{W^T X}{W^T W Z}$ and
> $W \leftarrow W \odot \frac{X Z^T}{W Z Z^T}$. Both multiply by a non-negative ratio, so a
> non-negative start stays non-negative without any projection step, and neither update increases
> $\lVert X - WZ \rVert_F^2$. Unlike PCA, the result depends on the starting point.

## Linear discriminant analysis

Neither PCA nor NMF uses labels. Maximizing the variance of the projections, as PCA does, makes
sense when the goal is to keep as much of the original information as possible. Labels change
the goal: the projection should keep the classes apart. Fisher (1936) posed this as linear
discriminant analysis (LDA), also called Fisher discriminant analysis.

The direction of largest variance can be a poor choice for that purpose. When each class is long
and thin and the classes sit side by side along their narrow direction, the variance is largest
along the classes' length, and projecting onto it piles both classes on top of each other.

### Measuring separation

Let $x_i \in \mathbb{R}^d$ be the data and $f(x_i) = w^T x_i$ its projection onto a line, and take
two classes $C_1$ and $C_2$ with $N_1$ and $N_2$ points. Write $\mu_c$ for a class mean in the
original space and $\tilde\mu_c$ for its mean after projecting:

$$
\mu_c = \frac{1}{N_c} \sum_{x_j \in C_c} x_j, \qquad
\tilde\mu_c = \frac{1}{N_c} \sum_{x_j \in C_c} w^T x_j = w^T \mu_c .
$$

One possible measure of separation is the distance between the projected means,

$$
L(w) = \lvert \tilde\mu_1 - \tilde\mu_2 \rvert = \lvert w^T(\mu_1 - \mu_2) \rvert .
$$

Among unit vectors $w$, this distance is largest when $w$ points along $\mu_1 - \mu_2$, the line
through the two class means. The figure has two classes, each tilted at $45°$, with that line as
the starting direction. Guess how the classes come out when projected onto it:

```artifact src=demos/fisher-vs-pca.jsx math
```

The distance between the means ignores how widely each class spreads along $w$. Here each class
is wide along the line of the means, so the projections overlap and the best threshold still
misclassifies 19 of the 80 points. The PCA direction does worse, 27, since the classes are
longest along it.

### Fisher's criterion

Define the **scatter** of a projected class as its sum of squared deviations from its projected
mean,

$$
\tilde s_c^2 = \sum_{x_j \in C_c} \big(w^T x_j - \tilde\mu_c\big)^2 ,
$$

and the **within-class scatter** as $\tilde s_1^2 + \tilde s_2^2$. Fisher's criterion divides the
squared distance between the projected means by the within-class scatter:

$$
J(w) = \frac{(\tilde\mu_1 - \tilde\mu_2)^2}{\tilde s_1^2 + \tilde s_2^2} .
$$

Maximizing $J$ looks for a direction along which examples of the same class project close
together while the projected means lie far apart. The Fisher direction in the figure, at about
$134°$, runs across the narrow side of both classes. The projected means end up closer than on
the line of the means, $1.44$ against $1.71$, but each class shrinks far more, and a threshold
separates all 80 points.

> **Beyond the lecture.** The criterion is sometimes written with
> $\lvert\tilde\mu_1 - \tilde\mu_2\rvert$ in the numerator. Squaring the gap makes $J$ independent
> of the length of $w$, so only its direction matters; without the square, $J$ grows as $w$ shrinks
> and the maximum needs the constraint $\lVert w \rVert = 1$. The within-class scatter equals
> $w^T S_W w$, where $S_W = \sum_c \sum_{x_j \in C_c} (x_j - \mu_c)(x_j - \mu_c)^T$ is the
> within-class scatter matrix, and setting the gradient of $J$ to zero gives the solution in closed
> form, $w \propto S_W^{-1}(\mu_1 - \mu_2)$. The line of the means is optimal only when $S_W$ is a
> multiple of the identity, that is, when every class spreads equally in every direction. LDA
> extends to $K$ classes and then finds up to $K - 1$ directions.

## PCA, NMF or LDA?

| | PCA | NMF | LDA |
|---|---|---|---|
| Uses labels | no | no | yes |
| Criterion | most variance, or least reconstruction error | least reconstruction error with $W, Z \ge 0$ | largest $J(w)$: means far apart, classes tight |
| Data | any, centred first | non-negative entries | labelled, two or more classes |
| Solution | top eigenvectors of $C$, or SVD of $X$, exact | iterative constrained optimization, depends on the start | closed form, $S_W^{-1}(\mu_1 - \mu_2)$ for two classes |
| Components | orthogonal, signed | non-negative parts, added only | at most $K - 1$ directions |
| Typical use | compression, denoising, visualization, eigenfaces, LSA | parts-based features for images, topics for text | features before a classifier |

PCA is the default for compressing or visualizing data, and the first thing to try before a
model that struggles with many features. NMF suits non-negative data where interpretable parts
matter more than the last bit of reconstruction error. LDA is the choice when labels exist and
the reduced features feed a classifier: PCA may throw away exactly the low-variance direction
that separates the classes.

## Practice

```artifact src=demos/practice-19.jsx math
```
