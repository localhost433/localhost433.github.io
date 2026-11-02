---
title: "12 - Kernels: Feature Maps, Valid Kernels & the Representer Theorem"
date: "2026-10-15"
---

## Can we get a feature map's benefit without computing the features?

Data that no hyperplane separates can become separable after a non-linear
**feature map** $\Phi : \mathbb R^m \to \mathbb R^M$ with $M \gg m$. The lecture's picture
is a cluster of one class surrounded by the other, lifted onto a bump so that the cluster rises above
a flat plane, the decision surface.
[Note 7](note.html?course=CSCI-UA-473&note=07-linear-classification)'s feature transform
did the same in two dimensions: the circle in $x$-space became a line in $z$-space.

Here is that picture with the rings data from the demo further down, lifted by
one new coordinate, a Gaussian bump $z = 2e^{-(x_1^2 + x_2^2)/2}$ like the one in the
lecture's picture. Drag the lift from 0 to 1 and watch which class rises, then see where the
flat plane meets the floor:

```artifact src=demos/kernel-lift-3d.jsx
```

Because $z$ depends only on the radius, a flat plane in $(x_1, x_2, z)$ is a circle back on
the floor.

The map that makes every polynomial of degree at most $d$ available as a linear function
needs one coordinate per monomial of degree $\le d$. Take inputs with $m = 100$ and a cubic
map, $d = 3$. How many coordinates is that, and what does it do to the SVM's dual, which
needs a dot product for each of the $N^2$ pairs of training points?

<details>
<summary><b>Answer</b></summary>

The count is

$$
M = \binom{m + d}{d},
$$

which for $m = 100$ and $d = 3$ is 176,851 (for $m = 2$ and $d = 2$ it is only 6). Every dot
product in the dual would cost that many multiplications, for each of the $N^2$ entries of
the Gram matrix.

</details>

The rest of the note avoids that cost. First, where does the SVM use its inputs at all?

## Where does the SVM use its inputs?

After training, the SVM predicts with

$$
g(x^0) = \sum_{i=1}^{N} \alpha_i^\ast y^i\,\big(x^{i\mathsf T}x^0\big) + b^\ast,
$$

and trains by maximizing the dual

$$
\begin{gathered}
\max_{\alpha}\ \sum_{i=1}^{N}\alpha_i - \tfrac12\sum_{i,j=1}^{N} \alpha_i\alpha_j y^i y^j\,\big(x^{i\mathsf T}x^j\big) \\
\text{such that}\quad 0 \le \alpha_i \le C,\quad \sum_{i=1}^{N}\alpha_i y^i = 0.
\end{gathered}
$$

The inputs appear in both only through dot products. Training needs the $N \times N$
table of them, the **Gram matrix** $K_{ij} = x^{i\mathsf T}x^j$, and prediction needs the
dot products of $x^0$ with the support vectors. Nothing else about the inputs is ever
used, so dot products are the whole interface between the data and the SVM.

## The kernel trick: $\Phi(x)^{\mathsf T}\Phi(z)$ without forming $\Phi$

Run the SVM on $\Phi(x)$ instead of $x$. Every $x^{i\mathsf T}x^j$ becomes
$\Phi(x^i)^{\mathsf T}\Phi(x^j)$. The trick is to compute that number directly from
$x^i$ and $x^j$, through a function

$$
k(x, z) = \Phi(x)^{\mathsf T}\Phi(z),
$$

the **kernel**, without ever forming $\Phi$. Training and prediction become

$$
\begin{gathered}
\max_{\alpha}\ \sum_{i}\alpha_i - \tfrac12\sum_{i,j} \alpha_i\alpha_j y^i y^j\, k(x^i, x^j) \\
\text{such that}\quad 0 \le \alpha_i \le C,\ \ \sum_i \alpha_i y^i = 0, \\[4pt]
g(x^0) = \sum_{i} \alpha_i^\ast y^i\, k(x^i, x^0) + b^\ast.
\end{gathered}
$$

The bias has to be computed through the kernel too, since $w^\ast$ is never formed. Any
support vector $s$ with $0 < \alpha_s < C$ lies on the margin, so

$$
b^\ast = y^s - \sum_{i} \alpha_i^\ast y^i\, k(x^i, x^s).
$$

The SVM is still a linear classifier, in the feature space. In the input space its
boundary $g(x) = 0$ is curved.

> **Beyond the lecture.** The lecture writes the dual with only $\alpha_i \ge 0$, the
> hard-margin constraint; with slack it is $0 \le \alpha_i \le C$, as in Rudin's notes. It
> also leaves the bias as $b$ without saying how to compute it; the formula above does.

### A kernel that is cheap: the polynomial

For $x = (x_1, x_2)$, take $k(x, z) = (1 + x^{\mathsf T}z)^2$. Expanding,

$$
\begin{aligned}
(1 + x_1z_1 + x_2z_2)^2 &= 1 + x_1^2z_1^2 + 2x_1x_2z_1z_2 + x_2^2z_2^2 + 2x_1z_1 + 2x_2z_2 \\
&= \Phi(x)^{\mathsf T}\Phi(z), \\
\Phi(x) &= \big(1,\ x_1^2,\ \sqrt2\,x_1x_2,\ x_2^2,\ \sqrt2\,x_1,\ \sqrt2\,x_2\big).
\end{aligned}
$$

So the kernel is a dot product in 6 dimensions, $\binom{2+2}{2} = 6$ as counted above.
With $x = (1, 2)$ and $z = (3, 1)$: $x^{\mathsf T}z = 5$, so $k = 36$. Through the
features, $\Phi(x) = (1, 1, 2\sqrt2, 4, \sqrt2, 2\sqrt2)$ and
$\Phi(z) = (1, 9, 3\sqrt2, 1, 3\sqrt2, \sqrt2)$, and the dot product is
$1 + 9 + 12 + 4 + 6 + 4 = 36$.

The kernel took two multiplications, an addition and a square. In general
$(x^{\mathsf T}z + c)^d$ costs $m$ multiplications and a power, however large
$\binom{m+d}{d}$ is. The constant $c \ge 0$ sets the weight of the lower-degree terms:
with $c = 0$, the lecture's table form $(x^{\mathsf T}z)^d$, only the degree-$d$ monomials
remain, which is the kernel of [note 11](note.html?course=CSCI-UA-473&note=11-support-vector-machines)'s example.

> **Beyond the lecture.** The lecture writes the example as $(1 + x^ix^j)^2$, with no
> transpose. That is a notation slip; it means the dot product $(1 + x^{i\mathsf T}x^j)^2$.

## Which functions are kernels?

The lecture lists five kernels and defines a kernel as a function that "corresponds to a
scalar product $\Phi(x)^{\mathsf T}\Phi(x')$ in some feature space $\mathbb R^M$":

| Name | Kernel function |
|---|---|
| Linear | $K(x, x') = x^{\mathsf T}x'$ |
| Polynomial | $K(x, x') = (x^{\mathsf T}x')^d$ |
| Gaussian | $K(x, x') = \exp\!\big(-\lVert x - x'\rVert^2 / 2\sigma^2\big)$ |
| Hyperbolic tangent | $K(x, x') = \tanh(\alpha x^{\mathsf T}x' + b)$ |
| Radial basis function (RBF) | $K(x, x') = \exp\!\big(-\gamma\lVert x - x'\rVert_2^2\big)$ |

That definition is hard to check, because nothing says how to find a $\Phi$ from a formula.
Rudin's notes replace it with a test on finite sets of points.

### The test: positive semidefinite Gram matrices

If $k(x, z) = \Phi(x)^{\mathsf T}\Phi(z)$, then for any points $x^1, \ldots, x^n$ and any
real numbers $c_1, \ldots, c_n$,

$$
c^{\mathsf T}Kc = \sum_{i,j} c_i c_j\, \Phi(x^i)^{\mathsf T}\Phi(x^j) = \Big\lVert \sum_i c_i \Phi(x^i) \Big\rVert^2 \ge 0.
$$

So every Gram matrix of a kernel is symmetric and **positive semidefinite** (PSD): all its
eigenvalues are $\ge 0$. Rudin's notes turn this into the definition. A function $k$ is a
kernel if it is symmetric and, for every finite set of points, its Gram matrix is PSD.

The converse holds too, which is what makes the test useful. On a finite set of points,
diagonalize $K = V\Lambda V^{\mathsf T}$ and set
$\Phi(x^i) = \big(\sqrt{\lambda_1}\,v_1^{(i)}, \ldots, \sqrt{\lambda_n}\,v_n^{(i)}\big)$,
where $v_t^{(i)}$ is the $i$-th entry of eigenvector $t$. Then
$\Phi(x^i)^{\mathsf T}\Phi(x^j) = (V\Lambda V^{\mathsf T})_{ij} = K_{ij}$, and the square
roots exist exactly because $\lambda_t \ge 0$. If some $\lambda_s < 0$, the point
$\sum_i v_s^{(i)}\Phi(x^i)$ would have squared length $v_s^{\mathsf T}Kv_s = \lambda_s < 0$,
which no feature space allows.

Two consequences, both from Gram matrices of one or two points:

- $k(x, x) \ge 0$ for every $x$.
- $k(x, z)^2 \le k(x, x)\,k(z, z)$, the Cauchy-Schwarz inequality.

Now try the test on a candidate. The squared distance $k(x, z) = \lVert x - z\rVert^2$ looks
like a similarity score. Take two distinct points and write down the $2 \times 2$ Gram matrix. Is
it PSD?

<details>
<summary><b>Answer</b></summary>

No, so it is not a kernel. For two distinct points with $D = \lVert x - z\rVert^2$, the Gram
matrix is $\begin{bmatrix} 0 & D \\ D & 0 \end{bmatrix}$, and $c = (1, -1)$ gives
$c^{\mathsf T}Kc = -2D < 0$.

</details>

The **hyperbolic tangent** kernel in the lecture's table, $\tanh(\alpha x^{\mathsf T}x' + b)$, fails the
test too, for some parameter settings. With $b < 0$, the one-point Gram matrix at $x = 0$ is
$\tanh(b) < 0$. It is used in practice, borrowed from neural networks, but only some
settings of $\alpha$ and $b$ give PSD Gram matrices, so the SVM's guarantees can fail.

### Building kernels from kernels

Rather than check the PSD condition for every new formula, Rudin builds kernels from ones
already known. If $k_1$ and $k_2$ are kernels, so are:

| Construction | Why |
|---|---|
| $\alpha k_1 + \beta k_2$, with $\alpha, \beta \ge 0$ | stack $\sqrt\alpha\,\Phi_1$ and $\sqrt\beta\,\Phi_2$ into one feature vector |
| $k_1\,k_2$ | the elementwise product of PSD matrices is PSD (the Schur product theorem) |
| $k_1(h(x), h(z))$ for any map $h$ | the feature map $\Phi_1(h(x))$ |
| $g(x)\,g(z)$ for any $g : \mathbb R^m \to \mathbb R$ | a one-dimensional feature map, $g(x)$ |
| $p(k_1)$, $p$ a polynomial with non-negative coefficients | the first two rows, applied term by term |
| $\exp(k_1)$ | the limit of those polynomials, its Taylor series |

The polynomial kernel is the fifth row applied to the linear kernel. The Gaussian kernel
takes three rows. Since
$\lVert x - z\rVert^2 = \lVert x\rVert^2 + \lVert z\rVert^2 - 2x^{\mathsf T}z$,

$$
\exp\!\Big(-\frac{\lVert x - z\rVert^2}{2\sigma^2}\Big)
= \underbrace{e^{-\lVert x\rVert^2/2\sigma^2}\, e^{-\lVert z\rVert^2/2\sigma^2}}_{g(x)\,g(z)}
\cdot \underbrace{\exp\!\Big(\frac{x^{\mathsf T}z}{\sigma^2}\Big)}_{\exp(\text{linear kernel})},
$$

a product of two kernels. Its Taylor series has terms of every degree, so its feature
space has infinitely many coordinates. So the lecture's "some feature space
$\mathbb R^M$" is too narrow: for the Gaussian, the feature space is infinite-dimensional
(a Hilbert space), and only the kernel can be computed.

> **Beyond the lecture.** The lecture's table lists **Gaussian** and **RBF** as two
> kernels, but they are one kernel with $\gamma = 1/(2\sigma^2)$. Also, Rudin writes the
> Gaussian as $\exp(-\lVert x - z\rVert^2/\sigma^2)$, with $\sigma^2$ where the lecture has
> $2\sigma^2$, so the same symbol $\sigma$ means a different width in the two sources. This
> note uses the lecture's convention.

## How wiggly should the Gaussian boundary be?

Each training point contributes a bump $\alpha_i y^i\,k(x^i, \cdot)$ of width about
$\sigma$ to $g$, so $\sigma$ sets how wiggly the boundary can be. The Gram matrix of forty
rings points at three widths comes first. At which width does the matrix still tell inner points from outer ones?

```artifact src=demos/gram-heatmaps.jsx static
```

$\sigma$ and $C$ are hyperparameters, chosen on validation data as in note 6. Here is the
whole SVM on the same data. The prediction box at the top asks what happens when $\sigma$
shrinks, and the sliders and data sets let you test the answer on moons and XOR as well:

```artifact src=demos/kernel-svm.jsx
```

The two extremes of $\sigma$:

- **$\sigma \to 0$.** Distinct points stop interacting, $K \to I$, and $g$ becomes a sum
  of narrow spikes, one per training point. Every training point is classified correctly
  and nearly all become support vectors. This is memorization, the overfitting of
  [note 6](note.html?course=CSCI-UA-473&note=06-overfitting-validation). Rudin's last page
  says it directly: don't make $\sigma^2$ too small.
- **$\sigma \to \infty$.** Every entry of $K$ approaches 1, the bumps flatten, and the
  boundary loses its curvature; on the rings it does no better than a line.

Training error always favors the smallest $\sigma$, so it cannot choose $\sigma$.

On the **rings** data, at $C = 1$:

| Kernel | Training error | Test error | Support vectors (of 80) |
|---|---|---|---|
| linear | 28.7% | 35.4% | 73 |
| polynomial, $d = 2$ | 1.3% | 0.6% | 8 |
| Gaussian, $\sigma = 0.1$ | 0% | 15.8% | 72 |
| Gaussian, $\sigma = 1$ | 1.3% | 0.5% | 16 |
| Gaussian, $\sigma = 5$ | 28.7% | 34.1% | 80 |

- **Degree 2 suits rings** because a circle is a degree-2 curve,
  $x_1^2 + x_2^2 = r^2$, so it is a hyperplane in the six features of the polynomial example above. The 1.3% left
  is one point that $C = 1$ gives up for a wider margin; at $C = 100$ the training error
  is 0.
- **Moons needs degree 3.** Degree 2 can only draw conics, and stays at 12.6% test error;
  degree 3 reaches 1.7%.
- **The number of support vectors is a warning sign.** The memorizing $\sigma = 0.1$ uses
  72 of 80 points, against 16 for $\sigma = 1$. By note 11's leave-one-out bound, 72
  support vectors means the bound is $72/80 = 0.9$, which promises nothing.

## The RKHS and the representer theorem

This part of Rudin's notes is the theory behind the kernel trick, beyond the lecture's
scope. Two results matter here.

### A feature space built from $k$

Map each point to a function,
$\Phi(x) = k(\cdot, x)$: for the Gaussian, a bump centered at $x$. Linear combinations
$f = \sum_i \alpha_i k(\cdot, x^i)$ form a vector space, and defining
$\langle k(\cdot, x), k(\cdot, z)\rangle = k(x, z)$ makes it an inner product space. The
PSD condition is exactly what makes $\langle f, f\rangle \ge 0$. The resulting space has
the **reproducing property** $f(x) = \langle f, k(\cdot, x)\rangle$: evaluating a function
at $x$ is an inner product with the bump at $x$. After completion it is called the
**reproducing kernel Hilbert space** (RKHS) of $k$. Mercer's theorem gives a second description: under
continuity conditions, $k(x, z) = \sum_j \lambda_j \psi_j(x)\psi_j(z)$ with
$\lambda_j \ge 0$, the infinite-dimensional version of the eigendecomposition above.

### The representer theorem

Take any loss, any non-decreasing penalty $\Omega$, and minimize over the whole RKHS:

$$
\min_{f}\ \sum_{i=1}^{N} \ell\big(f(x^i), y^i\big) + \Omega\big(\lVert f\rVert^2\big).
$$

Every minimizer has the form $f^\ast = \sum_{i=1}^{N} \alpha_i\, k(x^i, \cdot)$: a
combination of bumps at the training points only, even though the search space may be
infinite-dimensional. The proof is one projection. Split $f$ into its part $f_s$ in the
span of the $k(x^i, \cdot)$ and a perpendicular part $f_\perp$. By the reproducing
property $f_\perp(x^i) = 0$ at every training point, so the loss does not see $f_\perp$,
while the penalty does: $\lVert f\rVert^2 = \lVert f_s\rVert^2 + \lVert f_\perp\rVert^2$.
The minimizer drops it.

For the SVM ($\ell$ the hinge, $\Omega$ a multiple of $\lVert f\rVert^2$) this is the dual
solution $g = \sum_i \alpha_i y^i k(x^i, \cdot)$ again, plus the bias, which is left out of
the penalty. The theorem itself is more general than SVMs: any regularized method whose
solution depends on the data through inner products can be kernelized the same way, which
is Rudin's opening point that the trick "applies much more broadly than SVM". Ridge
regression from [note 5](note.html?course=CSCI-UA-473&note=05-linear-regression) becomes
**kernel ridge regression**: with the squared loss and $\lambda\lVert f\rVert^2$, the
coefficients have the closed form $\alpha = (K + \lambda I)^{-1}y$, and the prediction is
$f(x^0) = \sum_i \alpha_i\, k(x^i, x^0)$.

## Practice

Questions keyed to the places the lecture and the reading are easiest to misread.

```artifact src=demos/practice-12.jsx math
```

---

> **About this note.** The first part of the lecture repeats the previous one: support
> vectors and the KKT conditions, prediction, the soft margin, the hinge loss and the dual,
> and the point that the dot product is the key operation.
> [Note 11](note.html?course=CSCI-UA-473&note=11-support-vector-machines) covers them,
> including the slips that are still there: the missing $\tfrac12$, $\min$ over $\alpha$,
> and "active means $\alpha_i \ne 0$". The new material starts with the feature-map
> motivation at the top of this note.
>
> The lecture stops at a table of kernels and hands the theory to Cynthia Rudin's
> Duke notes on kernels, posted under Resources the same day as supplementary reading. This
> note covers both: the lecture's motivation and polynomial example, then Rudin's answer to the
> question the lecture leaves open, which functions are kernels at all.
>
> Next up: programming assignment 2 is due 10/20 at 11:59 pm ET. Last year's quiz 2 is
> under Resources for calibration.
