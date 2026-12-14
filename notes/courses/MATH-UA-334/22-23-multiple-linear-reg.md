---
title: "22/23 - Multiple Linear Regression"
date: 2026-04-15/20
---

## Roadmap

This note generalizes linear regression to multiple predictors. It derives the OLS estimator in matrix form, shows it is unbiased, finds its covariance matrix, and studies the projection matrix. Then come the residual variance and inference for individual coefficients. The second half covers practical extensions: heteroskedasticity (with Weighted Least Squares as the fix), high-dimensional settings (Ridge and LASSO regularization), and cross-validation for model and hyperparameter selection.

---

## 1. The Multiple Linear Regression Model

Now let several variables predict the response $y$: there are $p-1$ explanatory variables (features). The standard linear model is:
$$
    y_i = \beta_0 + \beta_1 x_{i1} + \beta_2 x_{i2} + \dots + \beta_{p-1} x_{i,p-1} + e_i \quad \text{for } i = 1, \dots, n
$$

Vector-matrix notation avoids the long sums.
Let $Y \in \mathbb{R}^n$ be the vector of responses, $e \in \mathbb{R}^n$ the vector of random errors, $\beta \in \mathbb{R}^p$ the parameter vector, and $X \in \mathbb{R}^{n \times p}$ the **Design Matrix** (whose first column is all ones, for the intercept $\beta_0$).

The model is:
$$
    Y = X\beta + e
$$
**Standard Assumptions:**

1. $\E[e] = 0$ (The zero vector).
2. $\text{Cov}(e) = \sigma^2 I_n$ (The errors are uncorrelated and share a constant variance $\sigma^2$).

---

## 2. Ordinary Least Squares (OLS) Estimator

We seek the parameter vector $\hat{\beta}$ that minimizes the sum of squared residuals $\lVert Y - X\beta \rVert^2$. Differentiating with respect to the vector $\beta$ and setting the result to zero gives the Normal Equations:
$$
    (X^T X) \hat{\beta} = X^T Y
$$
If $X^T X$ is invertible (which requires the columns of $X$ to be linearly independent), the unique solution is the **OLS Estimator**:
$$
    \hat{\beta} = (X^T X)^{-1} X^T Y
$$

---

## 3. Statistical Properties of the OLS Estimator

Since $Y$ is a random vector, $\hat{\beta}$ is also a random vector. Its expectation and covariance matrix follow from the linear transformation rules for random vectors (Section 9.1 of the simple regression note).

### 3.1 Bias

Substitute the true model $Y = X\beta + e$ into the estimator:
$$
    \begin{align*}
        \E[\hat{\beta}] &= \E[(X^T X)^{-1} X^T Y] \\
        &= \E[(X^T X)^{-1} X^T (X\beta + e)] \\
        &= \E[\beta + (X^T X)^{-1} X^T e] \\
        &= \beta + (X^T X)^{-1} X^T \E[e]
    \end{align*}
$$
Because $\E[e] = 0$, the second term vanishes, so $\E[\hat{\beta}] = \beta$: the OLS estimator is unbiased.

### 3.2 Covariance Matrix

We apply the covariance transformation rule $\text{Cov}(AZ) = A \text{Cov}(Z) A^T$:
$$
    \begin{align*}
        \text{Cov}(\hat{\beta}) &= \text{Cov}(\beta + (X^T X)^{-1} X^T e) \\
        &= \text{Cov}((X^T X)^{-1} X^T e) \\
        &= ((X^T X)^{-1} X^T) \text{Cov}(e) ((X^T X)^{-1} X^T)^T \\
        &= (X^T X)^{-1} X^T (\sigma^2 I_n) X (X^T X)^{-1} \\
        &= \sigma^2 (X^T X)^{-1} (X^T X) (X^T X)^{-1} \\
        &= \sigma^2 (X^T X)^{-1}
    \end{align*}
$$

---

## 4. The Projection Matrix and Residuals

The fitted values are $\hat{Y} = X\hat{\beta}$. Substituting the OLS formula:
$$
    \hat{Y} = X(X^T X)^{-1} X^T Y = P Y
$$
The matrix $P = X(X^T X)^{-1} X^T$ is known as the **Projection Matrix** (or Hat matrix, because it puts the "hat" on $Y$).

**Properties of $P$:**

1. **Symmetric:** $P^T = P$
2. **Idempotent:** $P^2 = P$ (Projecting a vector that is already projected changes nothing).
3. **Trace:** $\text{Tr}(P) = p$. So the trace of $(I_n - P)$ is $n - p$.

The vector of residuals is:
$$
    \hat{e} = Y - \hat{Y} = (I_n - P)Y
$$
Since $(I_n - P)X = X - X = 0$, substituting $Y = X\beta + e$ shows the residuals depend only on the true errors:
$$
    \hat{e} = (I_n - P)(X\beta + e) = (I_n - P)e
$$

---

## 5. Estimating the Residual Variance

To estimate $\sigma^2$, we compute the expected value of the sum of squared residuals, $\lVert \hat{e} \rVert^2$.
Since $\E[\hat{e}] = (I_n - P)\E[e] = 0$, the trace property applies: $\E[\lVert Z \rVert^2] = \text{Tr}(\Sigma_{ZZ})$:
$$
    \begin{align*}
        \E[\lVert \hat{e} \rVert^2] &= \text{Tr}(\text{Cov}(\hat{e})) \\
        &= \text{Tr}(\text{Cov}((I_n - P)e)) \\
        &= \text{Tr}((I_n - P) \text{Cov}(e) (I_n - P)^T) \\
        &= \text{Tr}((I_n - P) (\sigma^2 I_n) (I_n - P)) \\
        &= \sigma^2 \text{Tr}((I_n - P)^2)
    \end{align*}
$$
Because $(I_n - P)$ is also idempotent, $(I_n - P)^2 = (I_n - P)$.
$$
    \E[\lVert \hat{e} \rVert^2] = \sigma^2 \text{Tr}(I_n - P) = \sigma^2 (n - p)
$$
So the unbiased estimator for the error variance divides by $n-p$:
$$
    S^2 = \frac{1}{n-p} \lVert \hat{e} \rVert^2
$$

---

## 6. Inference and Confidence Intervals

With $S^2$ in hand, the estimated variance of a coefficient $\hat{\beta}_j$ comes from the diagonal of the covariance matrix:
$$
    S_{\hat{\beta}_j}^2 = S^2 [(X^T X)^{-1}]_{jj}
$$

If the errors $e_i$ are normally distributed, the test statistic follows a Student's t-distribution with $n-p$ degrees of freedom:
$$
    \frac{\hat{\beta}_j - \beta_j}{S_{\hat{\beta}_j}} \sim t_{n-p}
$$
Even if normality fails, the Central Limit Theorem gives asymptotic normality as $n \to \infty$. An approximate $95\%$ confidence interval for any parameter is:
$$
    \beta_j \in \left[ \hat{\beta}_j - 1.96 S_{\hat{\beta}_j}, \quad \hat{\beta}_j + 1.96 S_{\hat{\beta}_j} \right]
$$
This is the basis of the standard regression output in R or Python, which reports the Estimate, Standard Error, t-value, and the $P(>|t|)$ p-value.

---

## 7. Heteroskedasticity in Linear Regression

The standard model assumes homoscedasticity: the error variance is the same for all observations, $\Var{e_i} = \sigma^2$ for all $i$.

In many datasets the error variance changes from observation to observation. This is **heteroskedasticity**.

The model becomes:
$$
    Y = X\beta + e
$$
where $Y \in \mathbb{R}^n$, $X \in \mathbb{R}^{n \times p}$, $\beta \in \mathbb{R}^p$, and $e \in \mathbb{R}^n$.
The assumptions become:

1. $\E[e] = 0$
2. $\Cov{e}{e} = \Omega = \text{diag}(\sigma_1^2, \sigma_2^2, \dots, \sigma_n^2)$

Here $\Omega$ is a diagonal matrix whose entry $\sigma_i^2$ is the variance of the error $e_i$.

### 7.1 Properties of the OLS Estimator under Heteroskedasticity

Applying the standard Ordinary Least Squares (OLS) estimator $\hat{\beta}_{\text{OLS}} = (X^T X)^{-1} X^T Y$ anyway has these consequences.

**Bias:**
The OLS estimator remains unbiased. Because $\E[e] = 0$ still holds, the same derivation as before gives $\E[\hat{\beta}_{\text{OLS}}] = \beta$.

**Variance:**
The covariance matrix of the OLS estimator changes, because it now involves the error covariance matrix $\Omega$:
$$
    \Cov{\hat{\beta}_{\text{OLS}}}{\hat{\beta}_{\text{OLS}}} = (X^T X)^{-1} X^T \Omega X (X^T X)^{-1}
$$
This "sandwich" covariance means OLS is no longer the most efficient (lowest variance) estimator under heteroskedasticity.

### 7.2 Weighted Least Squares (WLS)

**Weighted Least Squares (WLS)** weights each observation by the inverse of its variance. Noisy observations get small weights and precise observations get large ones.

The WLS objective is the weighted sum of squared residuals:
$$
    Q_{\text{WLS}}(\beta) = (Y - X\beta)^T \Omega^{-1} (Y - X\beta) = \sum_{i=1}^n \frac{(y_i - x_i^T \beta)^2}{\sigma_i^2}
$$

Setting the derivative with respect to $\beta$ to zero gives the WLS estimator:
$$
    \hat{\beta}_{\text{WLS}} = (X^T \Omega^{-1} X)^{-1} X^T \Omega^{-1} Y
$$

Under heteroskedasticity this is the best linear unbiased estimator (BLUE), which restores the optimality of the Gauss-Markov theorem.

---

## 8. High-Dimensional Regression and Regularization

OLS breaks down when the number of features $p$ exceeds the number of observations $n$ ($p > n$). In this high-dimensional setting the design matrix $X$ is wide, and $X^T X$ is rank-deficient and not invertible.

**Regularization** fixes this by adding a controlled amount of bias to the estimator in exchange for a large reduction in variance.

### 8.1 Ridge Regression ($L_2$ Regularization)

Ridge regression adds an $L_2$ penalty (the squared Euclidean norm of the parameter vector) to the least squares objective:
$$
    \hat{\beta}_{\text{ridge}} = \arg\min_{\beta} \left( \lVert Y - X\beta \rVert^2 + \lambda \lVert \beta \rVert_2^2 \right)
$$
where $\lambda > 0$ is a tuning parameter that controls the regularization strength.

Setting the derivative to zero gives a closed-form solution:
$$
    \hat{\beta}_{\text{ridge}} = (X^T X + \lambda I_p)^{-1} X^T Y
$$
Adding the positive constant $\lambda$ to the diagonal of $X^T X$ makes the matrix positive definite, hence always invertible, so the case $p > n$ is handled.

### 8.2 LASSO Regression ($L_1$ Regularization)

The LASSO (Least Absolute Shrinkage and Selection Operator) method introduces an $L_1$ penalty instead:
$$
    \hat{\beta}_{\text{LASSO}} = \arg\min_{\beta} \left( \lVert Y - X\beta \rVert^2 + \lambda \sum_{j=0}^{p-1} |\beta_j| \right)
$$

**Key Properties of LASSO:**

1. **No Closed Form:** Unlike Ridge, LASSO has no closed-form solution, because the absolute value is not differentiable at zero. It is solved with convex optimization algorithms.
2. **Sparsity:** The geometry of the $L_1$ penalty forces many estimated coefficients $\hat{\beta}_j$ to be exactly zero. This is automatic feature selection, which helps when there are thousands of weak or irrelevant features.

---

## 9. Cross-Validation

To choose the hyperparameter $\lambda$ for Ridge or LASSO, or the best model among candidates $M_1, \dots, M_K$, we use **Cross-Validation**, a resampling technique that estimates the out-of-sample prediction error.

### 9.1 The K-Fold Cross-Validation Algorithm

1. **Split:** Randomly partition the dataset into $K$ roughly equal-sized, disjoint subsets (folds).
2. **Iterate:** For each fold $k = 1, \dots, K$:
    - Use fold $k$ as the **validation set**.
    - Merge the other $K-1$ folds into the **training set**.
    - Fit the model (e.g., LASSO with a fixed $\lambda$) on the training set only.
    - Evaluate its predictive performance (e.g., the Mean Squared Error) on the unseen validation set $k$.
3. **Aggregate:** Average the validation performance over all $K$ iterations to get the cross-validation score.
4. **Select:** Repeat for several candidate values of $\lambda$ and pick the $\lambda$ with the best average validation performance.

---

## References

1. Rice, J. A. (2007). *Mathematical Statistics and Data Analysis* (3rd ed.). Thomson Brooks/Cole.
2. Han, Y. (2026). Lecture 22: Multiple Linear Regression.
3. Han, Y. (2026). Lecture 23: More on linear regression.
