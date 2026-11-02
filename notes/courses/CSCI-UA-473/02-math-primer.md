---
title: "2 - Math Primer: Linear Algebra & Probability"
date: "2026-09-08"
---

## What is a vector, and what can you do with two of them?

A vector has magnitude and direction. Magnitude is written $|x|$ or
$\|x\|$. Vectors are columns by default,
$$
x = \begin{bmatrix} x_1 \\ x_2 \end{bmatrix},
\qquad
x^{\mathsf T} = [x_1, x_2],
$$
and the transpose flips between row and column, keeping elements and order.

Basic operations, for $x = [x_1, x_2]$, $y = [y_1, y_2]$ and scalar $a$:

$$
x + y = [x_1 + y_1,\; x_2 + y_2],
\qquad
x - y = [x_1 - y_1,\; x_2 - y_2],
\qquad
ax = [ax_1,\; ax_2],
$$

where scalar multiplication changes length but not direction (a negative $a$ flips it).
The dot product $x \cdot y = x_1 y_1 + x_2 y_2$ is a scalar.

## Norms: how long is a vector?

Length is
$\|x\| = \sqrt{x_1^2 + x_2^2}$, equivalently $\|x\|^2 = x \cdot x$. This is the $L_2$ or
Euclidean norm, the default meaning of $|x|$ in this course.

In general, for $p \ge 1$,

$$
\lVert x \rVert_p = \left( \sum_{i=1}^{n} |x_i|^p \right)^{1/p}.
$$

So $\|x\|_1 = \sum_i |x_i|$ (sum of absolute values) and $\|x\|_2 = \sqrt{\sum_i x_i^2}$.
$L_1$ and $L_2$ return as the two standard regularizers, so learn the shape of each unit
ball ($\{w : \|w\|_p \le 1\}$): a diamond for $p=1$, a circle for $p=2$.

Drag the $p$ slider from 1 to large and compare how much of the ball's boundary sits on the axes.

```artifact src=demos/norm-balls.jsx
```

As $p \to \infty$, $\|x\|_\infty = \max_i |x_i|$ (the sup
norm) and the ball becomes a square. The square has corners too but produces no sparsity,
so corners alone do not explain it. The $L_1$ argument in L5 turns on where the
corners are: on the axes, where a coefficient is exactly zero.

## Dot product and angle

The dot product is the product of the two lengths times the cosine of the angle
between the vectors:
$$
x^{\mathsf T} y = |x|\,|y| \cos\theta,
\qquad
\cos\theta = \frac{x \cdot y}{|x|\,|y|}.
$$

| $\cos\theta$ | Meaning |
|---|---|
| $=1$ | $\theta = 0$, same direction |
| $=0$ | $\theta = 90^\circ$, perpendicular (orthogonal) |
| $>0$ | acute |
| $<0$ | obtuse |

Example: $x=[1,2]$, $y=[2,-1]$ gives $x\cdot y = 2-2 = 0$, so they are orthogonal.

The table settles every "which side of the boundary" question in L3: $w^{\mathsf T}x > 0$
means the angle between $w$ and $x$ is acute.

## Unit vectors

When only direction matters, normalize. A unit vector has $\|u\| = 1$; any $v$
becomes one by dividing by its length,
$$
\hat v = \frac{v}{\|v\|} = \frac{v}{\sqrt{v^{\mathsf T}v}}
$$
(the scale factor is $\lambda = 1/\sqrt{v^{\mathsf T}v}$). Example: $v = [3,4]$ has
$\|v\| = 5$, so $\hat v = [0.6, 0.8]$.

## Vector projections

Project a data point $x$ onto the line spanned by $a$, losing as little
information as possible. Any point on the line is $p = \alpha a$, and the closest one is
where the residual $x - \alpha a$ is orthogonal to $a$:
$$
a^{\mathsf T}(x - \alpha a) = 0
\;\Longrightarrow\;
a^{\mathsf T}x = \alpha\, a^{\mathsf T}a
\;\Longrightarrow\;
\alpha = \frac{a^{\mathsf T}x}{a^{\mathsf T}a},
$$
giving
$$
\operatorname{proj}_a(x) = \frac{a^{\mathsf T}x}{a^{\mathsf T}a}\,a.
$$

If $a$ is a unit vector the denominator is 1 and $\operatorname{proj}_a(x) = (a^{\mathsf T}x)\,a$.
Example: $x = [2,3]$, $a = [1,0]$ gives $\alpha = 2$, projection $[2,0]$, residual $[0,3]$,
which is orthogonal to $a$.

Drag the point and watch the residual stay at a right angle to $a$.

```artifact src=demos/projection-2d.jsx
```

The same orthogonality condition (residual perpendicular to what you project onto) holds for
a plane or a hyperplane. It is the geometric content of least squares, so it will return.

## Vector spaces and subspaces

A vector space is a set with addition $+ : V \times V \to V$ and scalar
multiplication $\cdot : \mathbb R \times V \to V$, satisfying closure, associativity,
distributivity, a zero, and additive inverses. Example: $\mathbb R^2$.

A subspace is a subset that is itself a vector space under the same operations, which
reduces to three conditions: it contains the zero vector, and is closed under addition and
under scalar multiplication. Example: $\{(x,0)\} \subset \mathbb R^2$, the $x$-axis. A line
that misses the origin is not a subspace.

## Matrices

$A \in \mathbb R^{n \times m}$ has $n$ rows and $m$ columns, entries
$a_{ij} \in \mathbb R$. The named types:

| Type | Condition |
|---|---|
| Square | $n = m$ |
| Symmetric | $A^{\mathsf T} = A$ |
| Diagonal | all off-diagonal entries zero |
| Identity $I$ | diagonal, with all diagonal entries 1 |
| Orthogonal | square, rows and columns are orthonormal, $A^{-1} = A^{\mathsf T}$ |

## What does multiplying by a matrix do?

In $Ax = y$, matrices act as linear transformations: multiplying stretches and
rotates the vector. Dimensions must match: $A \in \mathbb R^{n \times m}$ requires
$x \in \mathbb R^{m \times 1}$, and the result $y$ has $n$ entries.

The lecture's example has $A = \begin{bmatrix} 2&4\\1&5\\3&5\\2&7 \end{bmatrix}$, where each row is a company, column 1 counts desktops bought and column 2 laptops, and $x = [1000, 3000]$ holds the unit prices. Then $y = Ax = [14000, 16000, 18000, 23000]$ is each company's total IT spending, so $A$ has transformed unit prices into total spending. This reads the product across rows: each entry of $y$ is a row of $A$ (units bought) dotted with $x$ (unit prices).

The other reading goes down columns: $Ax = \sum_i x_i a_i$ is a linear combination of the columns $a_i$ of $A$ with the entries of $x$ as
coefficients. The demo shows both readings on the same numbers:

```artifact src=demos/matvec-column-view.jsx static math
```

Orthogonal matrices only rotate or reflect, preserving lengths and angles. An
example is the 2D rotation
$A = \begin{bmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{bmatrix}$.

Note 05 uses the column reading.

## Linear independence and rank

$\{x_1, \dots, x_n\} \subset \mathbb R^m$ is linearly independent if no vector is
a linear combination of the others; dependent if some $x_n = \sum_{i=1}^{n-1}\alpha_i x_i$.

Column rank is the size of the largest linearly independent subset of columns, row rank the
same for rows. The two are equal, and the common value is the rank. Rank is how many independent directions $Ax$ can reach. Example:
$\begin{bmatrix}1&2\\2&4\end{bmatrix}$ has rank 1, since column 2 is twice column 1.

## Probability basics

Sample space $\Omega$ (all outcomes of a random experiment, e.g.
$\{1,\dots,6\}$ for a die), event space $\mathcal F$ whose elements $A \subseteq \Omega$
are events (e.g. the evens $\{2,4,6\}$), and a probability measure
$P : \mathcal F \to \mathbb R$ satisfying the axioms:

1. $P(A) \ge 0$ for all $A \in \mathcal F$
2. $P(\Omega) = 1$
3. countable additivity: for disjoint $A_1, A_2, \dots$, $P(\cup_i A_i) = \sum_i P(A_i)$

Derived properties: $A \subseteq B \Rightarrow P(A) \le P(B)$;
$P(A \cap B) \le \min(P(A), P(B))$; $P(A \cup B) \le P(A) + P(B)$;
$P(\Omega \setminus A) = 1 - P(A)$; and for disjoint $A_1,\dots,A_k$ covering $\Omega$,
$\sum_{i=1}^k P(A_i) = 1$.

Conditional probability, for $P(B) \ne 0$:
$$
P(A \mid B) = \frac{P(A \cap B)}{P(B)},
$$
the measure of $A$ after observing $B$. If $A$ and $B$ are independent then
$P(A \cap B) = P(A)P(B)$, hence $P(A \mid B) = P(A)$.

## Random variables

A random variable is a real-valued function of outcomes,
$X : \Omega \to \mathbb R$, written uppercase and not bold. Lowercase $x$ is
usually a feature vector in this course, so keep the two apart.

Discrete: $P(X = k) = P(\{\omega : X(\omega) = k\})$.
Continuous: $P(a \le X \le b) = P(\{\omega : a \le X(\omega) \le b\})$.

The distribution of $X$ can be specified three ways:

| Object | Definition | Applies to |
|---|---|---|
| CDF $F_X : \mathbb R \to [0,1]$ | $F_X(x) \triangleq P(X \le x)$ | both |
| PMF $p_X$ | $p_X(x) \triangleq P(X = x)$ | discrete (finite value set) |
| PDF $f_X$ | $f_X(x) \triangleq \dfrac{dF_X(x)}{dx}$ | continuous, where $F_X$ is differentiable |

A density is not a probability: $f_X(x) \ne P(X = x)$ at a given point. Can $f_X(x)$ then exceed 1?

<details>
<summary><b>Answer</b></summary>

It can: Uniform$(0, 0.5)$ has density 2 on its support. What a density gives is relative
likelihood, $P(x \le X \le x + \Delta x) \approx f_X(x)\,\Delta x$. A PDF need not exist if
$F_X$ is not differentiable everywhere.

</details>

## Expectation and variance

For $g : \mathbb R \to \mathbb R$, the expectation of $g(X)$ is the average of
$g$ weighted by the distribution:
$$
\mathbb E[g(X)] \triangleq \sum_x g(x)\,p_X(x)
\qquad\text{(discrete)},
\qquad
\mathbb E[g(X)] \triangleq \int_{-\infty}^{\infty} g(x)\,f_X(x)\,dx
\qquad\text{(continuous)}.
$$

Taking $g(x) = x$ recovers the mean (a fair die: $3.5$). Variance measures concentration about the mean:
$$
\operatorname{Var}[X] \triangleq \mathbb E\big[(X - \mathbb E[X])^2\big] = \mathbb E[X^2] - \mathbb E[X]^2.
$$
For the die, $\mathbb E[X^2] = 91/6$, so $\operatorname{Var}[X] = 91/6 - 3.5^2 = 35/12 \approx 2.92$.

The general $\mathbb E[g(X)]$ form matters more than $\mathbb E[X]$: the empirical-risk
construction in [note 00](note.html?course=CSCI-UA-473&note=00) takes the expectation of a
loss function of the data, and that loss is the $g$.

## Common distributions

Discrete:

| Distribution | Parameters | pmf | Models |
|---|---|---|---|
| Bernoulli$(p)$ | $0 \le p \le 1$ | $p$ if $x=1$, $1-p$ if $x=0$ | one flip of a coin with heads probability $p$ |
| Binomial$(n,p)$ | $0 \le p \le 1$ | $\binom{n}{x} p^x (1-p)^{n-x}$ | heads in $n$ independent flips |
| Geometric$(p)$ | $0 < p \le 1$ | $p(1-p)^{x-1}$ | flips until the first heads |
| Poisson$(\lambda)$ | $\lambda > 0$ | $e^{-\lambda}\lambda^x / x!$ | frequency of rare events over the nonnegative integers |

Continuous:

| Distribution | Parameters | pdf |
|---|---|---|
| Uniform$(a,b)$ | $a < b$ | $1/(b-a)$ on $[a,b]$, else 0 |
| Exponential$(\lambda)$ | $\lambda > 0$ | $\lambda e^{-\lambda x}$ for $x \ge 0$, else 0 |
| Normal$(\mu, \sigma^2)$ | $\sigma > 0$ | $\dfrac{1}{\sqrt{2\pi}\,\sigma}\exp\!\left(-\dfrac{(x-\mu)^2}{2\sigma^2}\right)$ |

## Two random variables

Joint CDF $F_{XY}(x,y) \triangleq P(X \le x, Y \le y)$, from which any
event involving $X$ and $Y$ can be computed. Marginals come from limits,
$F_X(x) = \lim_{y \to \infty} F_{XY}(x,y)$.

Watch the table fill in, tracking which direction each sum runs and what happens to the middle row once it is conditioned on.

```artifact src=demos/joint-marginal-grid.jsx static math
```

Joint, marginal and conditional are three operations on one table: the marginal sums a
row or column, the conditional rescales one row or column to sum to 1.

Joint and marginal pmf / pdf:
$$
p_{XY}(x,y) \triangleq P(X = x, Y = y),
\qquad
p_X(x) = \sum_y p_{XY}(x,y),
$$
$$
f_{XY}(x,y) = \frac{\partial^2 F_{XY}(x,y)}{\partial x\, \partial y},
\qquad
f_X(x) = \int_{-\infty}^{\infty} f_{XY}\,dy.
$$

Conditionals:
$$
p_{Y|X}(y \mid x) = \frac{p_{XY}(x,y)}{p_X(x)}
\quad (p_X(x) \ne 0),
\qquad
f_{Y|X}(y \mid x) = \frac{f_{XY}(x,y)}{f_X(x)}
\quad (f_X(x) \ne 0).
$$
The continuous case is delicate because
$P(X = x) = 0$ exactly, so conditioning on $X = x$ is defined through densities rather than
by dividing probabilities. The discrete expectation is
$\mathbb E[g(X,Y)] = \sum_x\sum_y g(x,y)\,p_{XY}(x,y)$.

## Practice

```artifact src=demos/practice-02.jsx math
```

---

> **About this note.** The lecture covers linear algebra and then probability. Vector calculus
> did not fit; the optimization lectures assume it, so fill it in when it is covered.
>
> None of this is new (MATH-UA 148, 333, 334). The note is for reconciling notation, since a
> convention mismatch gets paid for later, in the gradient derivations.
