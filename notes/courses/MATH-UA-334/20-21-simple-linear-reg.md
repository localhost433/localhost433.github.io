---
title: "20/21 - Simple Linear Regression"
date: 2026-04-08/13
---

## Roadmap

This note develops simple linear regression from first principles. It derives the least squares estimators, their properties (unbiasedness, variance), an estimate of the error variance, and hypothesis tests for the coefficients. The second half assesses model fit with residuals and correlation, introduces the coefficient of determination $R^2$, and sets up the random vector tools needed for multiple regression.

---

## 1. Introduction to Simple Linear Regression

A common goal is **prediction**. Given an independent (explanatory or predictor) variable $x$, we want to predict a dependent (response or outcome) variable $y$.

Before any probabilistic assumptions, the starting idea is that $y$ can be approximated by some function of $x$:
$$
    y \approx f(x)
$$

### 1.1 Parametric Modeling

To use this, we guess the "shape" of $f$, which is parametric modeling. A scatter plot of the data suggests candidate forms:

- **Linear:** $f(x) = \beta_0 + \beta_1 x$
- **Polynomial:** $f(x) = \sum_{k=0}^d a_k x^k$
- **Exponential:** $f(x) = C_0 e^{C_1 x}$

This note covers only **Simple Linear Regression**, where the relationship between predictor and response is assumed to be a straight line.

---

## 2. Least Squares Estimation

Given a dataset of $n$ observations $(x_1, y_1), \dots, (x_n, y_n)$, we need a method to find the parameters $\beta_0$ (the intercept) and $\beta_1$ (the slope).

The usual approach, dating back to Carl Friedrich Gauss, is the **Method of Least Squares**: choose the parameters that minimize the sum of the squared vertical deviations between the observed responses and the fitted line. The objective function is:
$$
    Q(\beta_0, \beta_1) = \sum_{i=1}^n (y_i - (\beta_0 + \beta_1 x_i))^2
$$

### 2.1 Deriving the Estimators

To find the minimum, we set the partial derivatives of $Q$ with respect to both parameters to zero.

**Step 1: Derivative with respect to $\beta_0$**
$$
    \begin{align*}
        \frac{\partial Q}{\partial \beta_0} &= -2 \sum_{i=1}^n (y_i - \beta_0 - \beta_1 x_i) = 0 \\
        \sum_{i=1}^n y_i &= n \beta_0 + \beta_1 \sum_{i=1}^n x_i \\
        \frac{1}{n} \sum_{i=1}^n y_i &= \beta_0 + \beta_1 \frac{1}{n} \sum_{i=1}^n x_i \\
        \bar{y} &= \beta_0 + \beta_1 \bar{x}
    \end{align*}
$$
This gives the estimator for the intercept:
$$
    \hat{\beta}_0 = \bar{y} - \hat{\beta}_1 \bar{x}
$$

**Step 2: Derivative with respect to $\beta_1$**
$$
    \begin{align*}
        \frac{\partial Q}{\partial \beta_1} &= -2 \sum_{i=1}^n x_i (y_i - \beta_0 - \beta_1 x_i) = 0 \\
        \sum_{i=1}^n x_i y_i &= \beta_0 \sum_{i=1}^n x_i + \beta_1 \sum_{i=1}^n x_i^2
    \end{align*}
$$
Substituting $\beta_0 = \bar{y} - \beta_1 \bar{x}$ and solving gives:
$$
    \hat{\beta}_1 = \frac{\sum_{i=1}^n (x_i - \bar{x})(y_i - \bar{y})}{\sum_{i=1}^n (x_i - \bar{x})^2}
$$

---

## 3. The Standard Statistical Model

To study the bias and variance of the estimators, we need a model of how the data are generated. The standard simple linear regression model is:
$$
    y_i = \beta_0 + \beta_1 x_i + e_i \quad \text{for } i = 1, \dots, n
$$
Where:

- $x_i$ are fixed constants (not random variables).
- $\beta_0, \beta_1$ are the true, unknown population parameters.
- $e_i$ are independent and identically distributed (i.i.d.) random error terms.

**Error Assumptions:**

1. $\E[e_i] = 0$ (The errors are centered at zero).
2. $\Var{e_i} = \sigma^2$ (Homoscedasticity: the variance is constant across all $x_i$).
3. Often, for exact inference, we further assume $e_i \sim \mathcal{N}(0, \sigma^2)$.

---

## 4. Statistical Properties of the Estimators

Because $y_i$ is a linear combination of a fixed constant and a random error $e_i$, $y_i$ is itself a random variable with $\E[y_i] = \beta_0 + \beta_1 x_i$ and $\Var{y_i} = \sigma^2$. Since $\hat{\beta}_0$ and $\hat{\beta}_1$ are linear functions of $y_i$, they are also random variables.

### 4.1 Unbiasedness

Both estimators are unbiased.

For $\hat{\beta}_1$:
$$
    \begin{align*}
        \E[\hat{\beta}_1] &= \E\left[ \frac{\sum_{i=1}^n (x_i - \bar{x})(y_i - \bar{y})}{\sum_{i=1}^n (x_i - \bar{x})^2} \right] \\
        &= \frac{\sum_{i=1}^n (x_i - \bar{x}) \E[y_i]}{\sum_{i=1}^n (x_i - \bar{x})^2} \\
        &= \frac{\sum_{i=1}^n (x_i - \bar{x}) (\beta_0 + \beta_1 x_i)}{\sum_{i=1}^n (x_i - \bar{x})^2}
    \end{align*}
$$
Because $\sum (x_i - \bar{x}) \beta_0 = \beta_0 \sum (x_i - \bar{x}) = 0$, the first term vanishes, leaving:
$$
    \E[\hat{\beta}_1] = \frac{\beta_1 \sum_{i=1}^n (x_i - \bar{x}) x_i}{\sum_{i=1}^n (x_i - \bar{x})^2} = \beta_1
$$
So $\hat{\beta}_1$ is an unbiased estimator of the slope. Likewise, $\E[\hat{\beta}_0] = \E[\bar{y} - \hat{\beta}_1 \bar{x}] = \beta_0 + \beta_1 \bar{x} - \beta_1 \bar{x} = \beta_0$.

### 4.2 Variance and Covariance

Since the $y_i$ are independent, the variances are:
$$
    \Var{\hat{\beta}_1} = \frac{\sigma^2}{\sum_{i=1}^n (x_i - \bar{x})^2}
$$
$$
    \Var{\hat{\beta}_0} = \frac{\sigma^2 \sum_{i=1}^n x_i^2}{n \sum_{i=1}^n (x_i - \bar{x})^2}
$$
The covariance between the two estimators is:
$$
    \text{Cov}(\hat{\beta}_0, \hat{\beta}_1) = -\frac{\bar{x} \sigma^2}{\sum_{i=1}^n (x_i - \bar{x})^2}
$$

---

## 5. Estimating the Error Variance

The variance of the random errors, $\sigma^2$, is typically unknown and must be estimated from the data. We use the sum of the squared residuals.

Let the fitted value be $\hat{y}_i = \hat{\beta}_0 + \hat{\beta}_1 x_i$. The residual is $e_i = y_i - \hat{y}_i$.
An unbiased estimator for $\sigma^2$ is the sample residual variance $S^2$:
$$
    S^2 = \frac{1}{n-2} \sum_{i=1}^n (y_i - \hat{\beta}_0 - \hat{\beta}_1 x_i)^2
$$
We divide by $n-2$ instead of $n$ because estimating $\hat{\beta}_0$ and $\hat{\beta}_1$ uses up two degrees of freedom.

---

## 6. Hypothesis Testing for Coefficients

With $S^2$ in hand, we can test hypotheses about the coefficients. The standard error of $\hat{\beta}_1$ is:
$$
    S_{\hat{\beta}_1} = \frac{S}{\sqrt{\sum_{i=1}^n (x_i - \bar{x})^2}}
$$
If $e_i \sim \mathcal{N}(0, \sigma^2)$, the standardized statistic follows a Student's t-distribution:
$$
    \frac{\hat{\beta}_1 - \beta_1}{S_{\hat{\beta}_1}} \sim t_{n-2}
$$
This gives confidence intervals for $\beta_1$ and p-values for testing whether the slope differs from zero.

---

## 7. Assessing the Fit with Residuals

A best-fit line does not guarantee that a linear model suits the data. To check the standard model, we look at the **residuals**.

**Definition (Residual):**
The residual $\hat{e}_i$ for the $i$-th observation is the vertical distance between the observed value and the fitted value:
$$
    \hat{e}_i = y_i - \hat{y}_i = y_i - \hat{\beta}_0 - \hat{\beta}_1 x_i
$$
*(Note: Do not confuse the calculated residual $\hat{e}_i$ with the true, unobservable error term $e_i$.)*

### 7.1 Properties of Residuals

Under the standard regression assumptions, every residual has expectation zero:
$$
    \begin{align*}
        \E[\hat{e}_i] &= \E[y_i - \hat{\beta}_0 - \hat{\beta}_1 x_i] \\
        &= \E[y_i] - \E[\hat{\beta}_0] - \E[\hat{\beta}_1] x_i \\
        &= (\beta_0 + \beta_1 x_i) - \beta_0 - \beta_1 x_i \\
        &= 0
    \end{align*}
$$

### 7.2 Residual Plots

A scatter plot of the residuals $\hat{e}_i$ against the predictor values $x_i$ reveals violations of the model assumptions:

1. **Good Picture:** The residuals form a random scatter around the horizontal zero line. The linearity and homoscedasticity assumptions look valid.
2. **Bad Picture (Non-linearity):** The residuals show a curved or U-shaped trend. Then $\E[\hat{e}_i] \neq 0$ for some ranges of $x$, so the model is missing a polynomial or non-linear term.
3. **Bad Picture (Heteroskedasticity):** The vertical spread of the residuals widens or narrows as $x$ increases (e.g., a "megaphone" shape). This violates the assumption that $\Var{e_i} = \sigma^2$ is constant.

---

## 8. Correlation and the Coefficient of Determination

The slope $\hat{\beta}_1$ gives the expected change in $y$ for a one-unit change in $x$, but it does not measure the *strength* of the linear association, because its size depends on the units of $x$ and $y$.

### 8.1 The Correlation Coefficient

The true population correlation coefficient $\rho$ is unitless and defined as:
$$
    \rho = \Cor{X}{Y} = \frac{\text{Cov}(X, Y)}{\sqrt{\Var{X} \Var{Y}}}
$$
From sample data we compute the **sample correlation coefficient** $r$:
$$
    r = \frac{\sum_{i=1}^n (x_i - \bar{x})(y_i - \bar{y})}{\sqrt{\sum_{i=1}^n (x_i - \bar{x})^2 \sum_{i=1}^n (y_i - \bar{y})^2}}
$$
The sample correlation $r$ is linked to the estimated slope $\hat{\beta}_1$ by:
$$
    \hat{\beta}_1 = r \frac{S_y}{S_x}
$$
where $S_x$ and $S_y$ are the sample standard deviations.

### 8.2 The Coefficient of Determination ($R^2$)

To measure how well the linear model fits, the Analysis of Variance (ANOVA) decomposition splits the total variability in the response into two parts:
$$
    \text{SST} = \text{RSS} + \text{Explained SS}
$$

- **Total Sum of Squares (SST):** $\sum_{i=1}^n (y_i - \bar{y})^2$ (The baseline variability of $y$).
- **Residual Sum of Squares (RSS):** $\sum_{i=1}^n \hat{e}_i^2$ (The variability left unexplained by the model).
- **Explained Sum of Squares:** $\sum_{i=1}^n (\hat{y}_i - \bar{y})^2$ (The variability explained by the regression line).

The **Coefficient of Determination**, denoted $R^2$, is the proportion of the total variance in $y$ explained by $x$:
$$
    R^2 = \frac{\text{Explained SS}}{\text{SST}} = 1 - \frac{\text{RSS}}{\text{SST}}
$$
In simple linear regression, $R^2 = r^2$.

---

## 9. Introduction to Random Vectors

With several predictors (Multiple Linear Regression), scalar algebra becomes too tedious, so we switch to linear algebra and **Random Vectors**.

A random vector $Z = (Z_1, \dots, Z_n)^T$ is a column vector whose entries are random variables.

- **Expectation:** $\E[Z]$ is the vector of individual expectations.
- **Covariance Matrix:** The covariance matrix $\Sigma_{ZZ}$ is an $n \times n$ matrix capturing all pairwise covariances:
    $$
        (\Sigma_{ZZ})_{ij} = \text{Cov}(Z_i, Z_j)
    $$
    The diagonal elements are the variances $\Var{Z_i}$. The matrix is symmetric and positive semi-definite.

### 9.1 Linear Transformations of Random Vectors

For a fixed matrix $A \in \mathbb{R}^{m \times n}$ and $Y = AZ$, the moments transform as:
$$
    \E[Y] = \E[AZ] = A\E[Z]
$$
$$
    \Sigma_{YY} = \Var{AZ} = A \Sigma_{ZZ} A^T
$$

### 9.2 The Trace Property

The trace of a square matrix, denoted $\text{Tr}(A)$, is the sum of its diagonal elements. The expected squared norm of a random vector is the trace of its covariance matrix.
If $\E[Z] = 0$, then:
$$
    \begin{align*}
        \E[\lVert Z \rVert^2] &= \E\left[ \sum_{i=1}^n Z_i^2 \right] \\
        &= \sum_{i=1}^n \E[Z_i^2] \\
        &= \sum_{i=1}^n \Var{Z_i} \\
        &= \sum_{i=1}^n (\Sigma_{ZZ})_{ii} \\
        &= \text{Tr}(\Sigma_{ZZ})
    \end{align*}
$$
This identity is used to compute the expected residual error in multiple regression.

---

## References

1. Rice, J. A. (2007). *Mathematical Statistics and Data Analysis* (3rd ed.). Thomson Brooks/Cole.
2. Han, Y. (2026). Lecture 20: Simple Linear Regression.
3. Han, Y. (2026). Lecture 21: More on simple linear regression.
