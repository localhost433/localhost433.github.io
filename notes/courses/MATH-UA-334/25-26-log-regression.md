---
title: "25/26 - Logistic Regression"
date: 2026-04-27/29
---

## Roadmap

This note covers logistic regression for binary and multi-class classification. It explains why OLS fails for binary outcomes, introduces the logistic (sigmoid) function and the log-odds interpretation, and derives the MLE through the gradient and Hessian. Decision boundaries and linear separability come next, then statistical inference (Fisher Information, Wald tests, confidence intervals). The last section generalizes to multinomial logistic regression through the Softmax and the cross-entropy loss.

---

## 1. Introduction to Classification

So far the regression models have assumed the response $Y$ is a real number ($Y \in \mathbb{R}$). Many problems instead predict a **categorical** outcome.

When the outcome is binary, $Y_i \in \{0, 1\}$.

- **Examples:** Clicking an ad vs. not clicking; an image being a dog vs. a cat; a medical treatment succeeding vs. failing.

### 1.1 The Failure of Ordinary Least Squares

Ordinary Least Squares (OLS) applied to a binary response has two problems.

1. **Range Violation:** OLS models the expected value $\E[Y_i | x_i] = x_i^T \beta$. Since $Y_i \in \{0, 1\}$, this expectation is a probability and must stay in $[0, 1]$. But $x_i^T \beta$ is linear in $x_i$ and goes to negative or positive infinity as $x_i$ grows, giving impossible predicted probabilities.
2. **Heteroskedasticity:** $Y_i$ is a Bernoulli random variable, so its variance is tied to its mean: $\Var{Y_i | x_i} = p_i(1 - p_i)$. Since $p_i$ varies with $x_i$, the variance changes across the dataset, which breaks the homoscedasticity assumption OLS needs for efficiency.

---

## 2. The Logistic Regression Model

To fix both problems, we map the linear predictor $x^T \beta$ smoothly into $[0, 1]$ with the **Logistic (Sigmoid) Function**:
$$
    \sigma(t) = \frac{1}{1 + e^{-t}}
$$

**Properties of the Sigmoid Function:**

- It is bounded: $\lim_{t \to -\infty} \sigma(t) = 0$ and $\lim_{t \to \infty} \sigma(t) = 1$.
- It is symmetric around the center: $\sigma(0) = 0.5$.
- It is strictly increasing.

The model for Logistic Regression is:
$$
    Y_i \sim \text{Bern}(p(x_i)) \quad \text{where } p(x_i) = \sigma(x_i^T \beta) = \frac{1}{1 + e^{-x_i^T \beta}}
$$

### 2.1 The Log-Odds Interpretation

The odds of a positive outcome are the ratio of the probability of success to the probability of failure, $\frac{p(x)}{1 - p(x)}$. In this model:
$$
    \frac{p(x)}{1 - p(x)} = e^{x^T \beta}
$$
Taking the natural logarithm of both sides gives the **log-odds**:
$$
    \log \left( \frac{p(x)}{1 - p(x)} \right) = x^T \beta
$$
The probabilities follow a nonlinear curve, but the log-odds of success are linear in the predictors $x$.

---

## 3. Maximum Likelihood Estimation

Because the variance is heteroskedastic, we drop least squares and use **Maximum Likelihood Estimation (MLE)** to find $\beta$.

For a dataset of $n$ independent observations $(x_i, y_i)$, the joint likelihood function is:
$$
    L(\beta) = \prod_{i=1}^n p(x_i)^{y_i} (1 - p(x_i))^{1 - y_i}
$$

The log-likelihood is:
$$
    \begin{align*}
        \ell(\beta) &= \sum_{i=1}^n \left[ y_i \log p(x_i) + (1 - y_i) \log(1 - p(x_i)) \right] \\
        &= \sum_{i=1}^n \left[ y_i \log \left( \frac{p(x_i)}{1 - p(x_i)} \right) + \log(1 - p(x_i)) \right] \\
        &= \sum_{i=1}^n \left[ y_i x_i^T \beta - \log(1 + e^{x_i^T \beta}) \right]
    \end{align*}
$$

### 3.1 Optimization and the Gradient

Unlike linear regression, setting the derivative of this log-likelihood to zero does **not** give a closed-form expression, so it is solved numerically.

The gradient (first derivative vector) is:
$$
    \nabla \ell(\beta) = \sum_{i=1}^n \left( y_i - \sigma(x_i^T \beta) \right) x_i
$$
The Hessian matrix (second derivative matrix) is:
$$
    \nabla^2 \ell(\beta) = -\sum_{i=1}^n \sigma(x_i^T \beta)(1 - \sigma(x_i^T \beta)) x_i x_i^T
$$
Because $p(1-p)$ is always positive and each $x_i x_i^T$ is positive semi-definite, the Hessian is negative semi-definite everywhere, so the log-likelihood is concave. Optimization algorithms such as Newton-Raphson or Iteratively Reweighted Least Squares therefore converge to a global maximum (unique when $X$ has full column rank and the data are not separable).

---

## 4. Decision Boundaries and Separability

Given $\hat{\beta}$, a new data point $x$ is predicted as $\hat{Y} = 1$ if the estimated probability $p(x) > 0.5$.

Because $\sigma(0) = 0.5$, the rule reduces to the sign of the linear combination:

- Predict $1$ if $x^T \hat{\beta} > 0$
- Predict $0$ if $x^T \hat{\beta} < 0$

The **decision boundary** is therefore the hyperplane $x^T \hat{\beta} = 0$.

### 4.1 Linear Separability

If the training data is **linearly separable**, the unregularized logistic-regression MLE need not exist as a finite vector. The data is linearly separable if there is a vector $v \in \mathbb{R}^p$ whose hyperplane divides the classes:

- $y_i = 1 \implies x_i^T v > 0$
- $y_i = 0 \implies x_i^T v < 0$

If such a vector exists, the maximum likelihood estimator does not exist. The optimization algorithm keeps scaling $v$ toward infinity ($c \cdot v$ as $c \to \infty$) to push the probabilities to $1$ and $0$, so the parameters diverge and the computation overflows. In practice, $L_2$ regularization (a Ridge penalty) on the logistic objective avoids this.

---

## 5. Statistical Inference in Logistic Regression

A point estimate is not enough for scientific work. Confidence intervals and hypothesis tests show whether a feature really influences the predicted probabilities.

Logistic regression has no closed-form formula for $\hat{\beta}$, so exact finite-sample results such as the Student's t-distribution are unavailable. Inference rests on the **asymptotic theory of the MLE** instead.

### 5.1 The Fisher Information Matrix

By asymptotic MLE theory, for large $n$ the estimator is approximately Normal, centered at the true parameter $\beta$:
$$
    I(\beta)^{1/2} (\hat{\beta}_n - \beta) \xrightarrow{d} \mathcal{N}(0, I_p)
$$
where $I(\beta)$ is the expected **Fisher Information matrix**.

For logistic regression, the Fisher Information matrix is the negative expected Hessian of the log-likelihood at the true parameter. The Hessian from Section 3.1 is:
$$
    \nabla^2 \ell(\beta) = -\sum_{i=1}^n \sigma(x_i^T \beta)(1 - \sigma(x_i^T \beta)) x_i x_i^T
$$
It does not contain the random variable $y_i$ (only the fixed design points $x_i$ and the parameters), so its expectation is itself:
$$
    I(\beta) = \E[-\nabla^2 \ell(\beta)] = \sum_{i=1}^n \sigma(x_i^T \beta)(1 - \sigma(x_i^T \beta)) x_i x_i^T
$$

### 5.2 Wald Tests and Confidence Intervals

The true parameter $\beta$ is unknown, so we plug in $\hat{\beta}$ to get the empirical Fisher Information matrix $I(\hat{\beta})$. The estimated covariance matrix of the coefficients is its inverse:
$$
    \widehat{\text{Cov}}(\hat{\beta}) = I(\hat{\beta})^{-1}
$$

To test $H_0: \beta_j = 0$ (the $j$-th feature has no effect on the log-odds), take the standard error of $\hat{\beta}_j$ from the $j$-th diagonal entry of the inverse Fisher Information matrix:
$$
    SE(\hat{\beta}_j) = \sqrt{ \left[ I(\hat{\beta})^{-1} \right]_{jj} }
$$
The **Wald test statistic** asymptotically follows a standard normal distribution under the null hypothesis:
$$
    Z_j = \frac{\hat{\beta}_j}{SE(\hat{\beta}_j)} \sim \mathcal{N}(0, 1)
$$
It gives p-values, and an approximate $95\%$ confidence interval is: $\left[ \hat{\beta}_j - 1.96 \cdot SE(\hat{\beta}_j), \quad \hat{\beta}_j + 1.96 \cdot SE(\hat{\beta}_j) \right]$.

---

## 6. Multinomial Logistic Regression

The standard logistic model handles binary outcomes. It extends to multi-class outcomes, where the response $Y_i \in \{0, 1, \dots, K-1\}$.

- **Examples:** Classifying an image into one of $K$ digit classes (0 through 9); predicting a patient's condition as 'healthy', 'mild', or 'severe'.

### 6.1 The Softmax Formulation

We need a model that maps a linear predictor vector to a valid probability distribution over the $K$ categories: positive probabilities that sum to $1$.

The exponential function guarantees positivity, and dividing by the total sum normalizes. This is the **Softmax** function.

Class $0$ is the baseline reference class. Every other class $j \in \{1, \dots, K-1\}$ gets its own parameter vector $\beta_j$. The probability of class $j$ given the input $x$ is:
$$
    p_j(x) = \prob(Y = j \mid x) = \frac{e^{x^T \beta_j}}{1 + \sum_{l=1}^{K-1} e^{x^T \beta_l}} \quad \text{for } j = 1, \dots, K-1
$$
The probabilities sum to $1$, so the baseline class $0$ gets the remainder:
$$
    p_0(x) = \prob(Y = 0 \mid x) = \frac{1}{1 + \sum_{l=1}^{K-1} e^{x^T \beta_l}}
$$
*(This is the same as fixing the parameter vector of the baseline class at zero, $\beta_0 = 0$.)*

### 6.2 The Multinomial Log-Likelihood

We encode the response with **one-hot encoding**: $y_i$ becomes a $K$-dimensional indicator vector $\vec{y}_i$ whose $j$-th element is $1$ if the observation belongs to class $j$ and $0$ otherwise.

The likelihood is the product of the class probabilities raised to their one-hot indicators:
$$
    L(\beta) = \prod_{i=1}^n \prod_{j=0}^{K-1} p_j(x_i)^{1(y_i = j)}
$$

Taking the logarithm turns the product into the **multinomial log-likelihood**:
$$
    \ell(\beta) = \sum_{i=1}^n \sum_{j=0}^{K-1} 1(y_i = j) \log p_j(x_i)
$$
In deep learning, the negative of this log-likelihood is called the **Cross-Entropy Loss**. Multi-class neural network classifiers are trained by minimizing it with gradient methods.

---

## References

1. Rice, J. A. (2007). *Mathematical Statistics and Data Analysis* (3rd ed.). Thomson Brooks/Cole.
2. Han, Y. (2026). Lecture 25: Logistic Regression I.
3. Han, Y. (2026). Lecture 26: Logistic Regression II.
