---
title: Local Linear Regression
date: 2026-04-22
---

## 1. Introduction to Nonparametric Regression

Simple linear regression assumes one linear relationship between the predictor $x$ and response $y$ across the modeled domain.

A relationship may be nonlinear globally while remaining approximately linear near a given point.

We formulate the **Nonparametric Regression** model as:
$$
    y_i = f(x_i) + e_i \quad \text{for } i = 1, \dots, n
$$
where:

- $f(x)$ is an unknown function.
- There is no parametric assumption about the global shape of $f(x)$, only that it is smooth (e.g., its second derivative is bounded: $|f''(x)| \le L$).
- $e_i$ is independent measurement noise, with $\E[e_i] = 0$ and $\Var{e_i} = \sigma^2$.

The target is to estimate $f(x_0)$ at a given point $x_0$.

---

## 2. Local Averaging and Kernels

If a data point $x_i$ is close to the target $x_0$, then $f(x_0) \approx f(x_i) = y_i - e_i$. So we average the $y$-values of the data points near $x_0$ and ignore the rest.

### 2.1 The Binning Estimator

The simplest version, the binning estimator, averages all observations within distance $h$ of $x_0$:
$$
    \hat{f}(x_0) = \frac{\sum_{i: |x_i - x_0| \le h} y_i}{\#\{i: |x_i - x_0| \le h\}}
$$
The parameter $h$ is the **bandwidth**.

- **Small bandwidth ($h \to 0$):** Small bias (we only use points almost identical to $x_0$), but large variance (we average very few points, so the noise $e_i$ matters).
- **Large bandwidth ($h \to \infty$):** Large bias (we average points from very different parts of the curve), but small variance.

### 2.2 Kernel Weighting

The binning estimator is abrupt: an observation just inside the boundary gets full weight, and one just outside gets zero.

Using a **smooth Kernel function** $K(u)$ fixes this: weights decay continuously with the distance from the target. One popular choice is the Gaussian kernel:
$$
    K_h(u) = \exp\left( -\frac{u^2}{2h^2} \right)
$$

### 2.3 Nadaraya-Watson Estimator

Replacing the binning indicator with the kernel gives the **Nadaraya-Watson** estimator:
$$
    \hat{f}_{\text{NW}}(x_0) = \frac{\sum_{i=1}^n K_h(x_i - x_0) y_i}{\sum_{i=1}^n K_h(x_i - x_0)}
$$
This is a locally weighted constant fit: it assumes the function is flat within the neighborhood.

---

## 3. Local Linear Regression

The Nadaraya-Watson estimator does poorly near the boundaries of the data or where the curve is steep, because it fits a flat constant. Fitting a local *straight line* instead of a constant improves this.

### 3.1 The Optimization Problem

For a target point $x_0$, assume that for points $x_i$ near $x_0$ the function is well approximated by a first-order Taylor expansion:
$$
    f(x_i) \approx \beta_0 + \beta_1 (x_i - x_0)
$$
We estimate the local parameters $\beta_0$ and $\beta_1$ by minimizing a kernel-weighted sum of squared residuals:
$$
    \min_{\beta_0, \beta_1} \sum_{i=1}^n \left[ y_i - (\beta_0 + \beta_1(x_i - x_0)) \right]^2 K_h(x_i - x_0)
$$
Once this is solved, the estimate of the function value at $x_0$ is the local intercept:
$$
    \hat{f}(x_0) = \hat{\beta}_0
$$

### 3.2 Matrix Formulation

This optimization problem is a Weighted Least Squares (WLS) problem, as in the multiple regression note.

Let $W$ be the diagonal weight matrix whose $i$-th diagonal entry is the kernel weight:
$$
    W_{ii} = K_h(x_i - x_0)
$$
Let $Y$ be the response vector, and let the local design matrix $X$ be:
$$
    X = \begin{bmatrix}
        1 & x_1 - x_0 \\
        1 & x_2 - x_0 \\
        \vdots & \vdots \\
        1 & x_n - x_0
    \end{bmatrix}
$$
Setting the derivative of the objective to zero gives the WLS solution:
$$
    \begin{bmatrix} \hat{\beta}_0 \\ \hat{\beta}_1 \end{bmatrix} = (X^T W X)^{-1} X^T W Y
$$

### 3.3 The Final Estimator

To pick out $\hat{f}(x_0) = \hat{\beta}_0$, multiply the resulting vector by $[1, 0]$:
$$
    \hat{f}(x_0) = [1, 0] (X^T W X)^{-1} X^T W Y
$$
This shows that local linear regression is a linear smoother: it can be written as $\sum_{i=1}^n w(x_0, x_i)y_i$, with weights determined by the design points and kernel.

---

## References

1. Rice, J. A. (2007). *Mathematical Statistics and Data Analysis* (3rd ed.). Thomson Brooks/Cole.
2. Han, Y. (2026). Lecture 24: Local linear regression.
