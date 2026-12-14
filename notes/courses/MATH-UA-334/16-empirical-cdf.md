---
title: Empirical CDF and BootStrap
date: 2026-03-25
---

## 1. Empirical CDF

Suppose $X_1, \dots, X_n$ are i.i.d. observations and we would like to summarize the data without first imposing a parametric model on the underlying distribution. Recall that the distribution of a random variable can be described through:

- Its Cumulative Distribution Function (CDF), Probability Mass Function (pmf), or Probability Density Function (pdf).
- Important functionals such as the mean, median, quartiles, and so on.

### 1.1 Definition and Interpretation

For a random variable $X$ with distribution function $F$, the true CDF is defined as:
$$
    F(t) = \prob(X \le t)
$$
This function is non-decreasing, ranges from $0$ to $1$, and is right-continuous.

Given a set of observations $X_1, \dots, X_n$, the **empirical CDF** is defined by counting the proportion of data points that fall below or equal to a threshold $t$:
$$
    F_n(t) = \frac{1}{n} \# \{i : X_i \le t \}
$$
Equivalently, with indicator functions:
$$
    F_n(t) = \frac{1}{n} \sum_{i=1}^n \mathbf{1}\{X_i \le t\}
$$

The distribution that puts probability mass $1/n$ on each observed data point $X_i$ is the **empirical distribution**, and $F_n(t)$ is its CDF.

### 1.2 Pointwise Analysis

Fix a specific point $t \in \mathbb{R}$. For each observation, the indicator variable $1\{X_i \le t\}$ is an independent Bernoulli random variable with success probability $F(t)$:
$$
    \mathbf{1}\{X_i \le t\} \sim \text{Ber}(F(t))
$$
This gives the pointwise properties of $F_n(t)$.

**Mean:**
$$
    \E[F_n(t)] = \frac{1}{n} \sum_{i=1}^n \E[\mathbf{1}\{X_i \le t\}] = \frac{1}{n} \sum_{i=1}^n \prob(X_i \le t) = F(t)
$$
So $F_n(t)$ is an unbiased estimator of $F(t)$.

**Variance:**
The observations are independent, so the variance of the sum is the sum of the variances:
$$
    \Var{F_n(t)} = \frac{1}{n^2} \sum_{i=1}^n \Var{\mathbf{1}\{X_i \le t\}} = \frac{1}{n} F(t)(1 - F(t))
$$
The parabola $x(1-x)$ on $[0, 1]$ has maximum $1/4$, so the variance is at most $\frac{1}{4n}$. The typical pointwise deviation $|F_n(t) - F(t)|$ is of order $n^{-1/2}$.

**Covariance:**
For two points $s, t \in \mathbb{R}$, observations with $i \neq j$ are independent, so their cross-covariance terms vanish:
$$
    \begin{align*}
        \Cov{F_n(s)}{F_n(t)}
        &= \frac{1}{n^2} \sum_{i=1}^n \Cov{\mathbf{1} \{X_i \le s\}}{\mathbf{1}\{X_i \le t\}} \\
        &= \frac{1}{n} \left( \E[\mathbf{1}\{X_i \le s\} \mathbf{1}\{X_i \le t\}] - F(s)F(t) \right) \\
        &= \frac{1}{n} \left( F(\min\{s, t\}) - F(s)F(t) \right)
    \end{align*}
$$

### 1.3 Uniform Law of Large Numbers

The pointwise analysis shows $F_n(t) \to F(t)$ for any *single* fixed $t$. Nonparametric statistics often needs $F_n$ to converge to $F$ uniformly, across all $t$ at once. The largest vertical distance between the two is the **Kolmogorov-Smirnov (KS) distance**:
$$
    d_{KS}(F_n, F) = \sup_{x \in \mathbb{R}} |F_n(x) - F(x)|
$$

**Theorem 16.1 (Glivenko-Cantelli Theorem):**
As the sample size $n \to \infty$, the Kolmogorov-Smirnov distance converges to $0$ almost surely:
$$
    d_{KS}(F_n, F) \xrightarrow{\text{a.s.}} 0
$$

**Proof Sketch:**
By the probability integral transform, we may assume $F$ is the CDF of the uniform distribution on $[0, 1]$, so $F(x) = x$. Fix $\epsilon > 0$ and take the finite grid $x_i = i\epsilon$. By the pointwise Law of Large Numbers, $F_n$ converges to $F$ at each grid point. Both $F_n$ and $F$ are non-decreasing, so the error at any $x \in [x_i, x_{i+1}]$ is bounded by the errors at the two neighboring grid points plus the grid width $\epsilon$. Eventually the maximum deviation over all $x$ is at most about $\epsilon$. Since $\epsilon$ is arbitrary, the supremum goes to $0$.

### 1.4 A Distributional Limit and Two Consequences

If the true CDF $F$ is continuous, scaling the KS distance by $\sqrt{n}$ gives an asymptotic limit:
$$
    \sqrt{n} d_{KS}(F_n, F) \xrightarrow{d} K
$$
where $K$ follows the **Kolmogorov distribution**. This limit is **distribution-free**: it does not depend on the shape or parameters of $F$, provided $F$ has no jumps.

**Consequence 1: Confidence Bands**
Let $K(\alpha)$ be the critical value with $\prob(K > K(\alpha)) = \alpha$. Then an asymptotic $(1-\alpha)$ confidence band for the entire CDF is:
$$
    \prob\left( F_n(x) - \frac{K(\alpha)}{\sqrt{n}} \le F(x) \le F_n(x) + \frac{K(\alpha)}{\sqrt{n}} \quad \forall x \in \mathbb{R} \right) \to 1 - \alpha
$$

**Consequence 2: Kolmogorov-Smirnov Test**
To test $H_0: X_1, \dots, X_n \sim F$, compute the KS distance and reject $H_0$ if the scaled distance exceeds the critical value:
$$
    \sqrt{n} d_{KS}(F_n, F) > K(\alpha)
$$
This gives a nonparametric one-sample goodness-of-fit test.

---

## 2. Bootstrap

The bootstrap is a resampling method for estimating the uncertainty of an estimator $\hat{\theta}_n$. It can approximate standard errors, estimate bias, and construct confidence intervals when a direct derivation is unavailable or inconvenient.

### 2.1 Motivation

The classical way to quantify uncertainty is to derive an asymptotic variance formula. For a Maximum Likelihood Estimator (MLE), the formula comes from the Cramer-Rao framework:
$$
    \Var{\hat{\theta}_n} \approx \frac{1}{n I(\theta)}
$$
where $I(\theta)$ is the Fisher Information.

This approach has two practical problems:

1. The true parameter $\theta$ is unknown (plugging in $\hat{\theta}_n$ is a partial fix).
2. Even if $\theta$ were known, deriving the variance function $V(\theta)$ or $I(\theta)$ can be intractable for complex estimators such as the sample median.

### 2.2 If $\theta$ Were Known: Monte Carlo Simulation

Suppose the true parameter $\theta$ were known. Then the variance of $\hat{\theta}_n$ could be found by Monte Carlo simulation:

1. Simulate $B$ independent datasets of size $n$ from the true generating distribution $P_\theta$.
2. Compute the chosen estimator on each simulated dataset to obtain independent copies $\theta^*_1, \dots, \theta^*_B$.
3. Compute the empirical variance of these generated copies:

$$
    \frac{1}{B} \sum_{j=1}^B (\theta^*_j - \overline{\theta}^*)^2 \xrightarrow{p} \Var{\hat{\theta}_n}
$$

### 2.3 Nonparametric Bootstrap

In practice the true distribution $F$ is unknown. The **Nonparametric Bootstrap** replaces $F$ with the empirical distribution $F_n$ of the single dataset we have.

Generate $B$ bootstrap samples of size $n$ by sampling from the observed data $X_1, \dots, X_n$ **uniformly at random with replacement**. On each bootstrap sample, compute the same estimator, giving bootstrap replicates $\theta^*_1, \dots, \theta^*_B$.

If the asymptotic variance of the estimator is $V(F)/n$, then for large $n$ and large $B$:
$$
    \frac{1}{B} \sum_{j=1}^B (\theta^*_j - \overline{\theta}^*)^2 \approx \frac{V(F_n)}{n} \approx \frac{V(F)}{n}
$$
This is the nonparametric bootstrap principle.

### 2.4 Parametric Bootstrap

When the data come from a parametric family $\{P_\theta : \theta \in \Theta\}$, we can replace the unknown parameter with its estimate $\hat{\theta}_n$ and draw bootstrap samples of size $n$ from the fitted density $f_{\hat{\theta}_n}(x)$. This is the **Parametric Bootstrap**.

### 2.5 Bias Estimation and Confidence Intervals

The bootstrap approximates the whole sampling distribution, not only the variance, so it also gives bias estimates and confidence sets.

**Bias Estimation:**
The bias of the estimator is $b(\theta) = \E[\hat{\theta}_n] - \theta$. The bootstrap estimates it by the expected deviation under the bootstrap distribution:
$$
    b(\hat{\theta}_n) \approx \E^*[\theta^*] - \hat{\theta}_n \approx \frac{1}{B} \sum_{j=1}^B \theta^*_j - \hat{\theta}_n
$$

**Confidence Intervals:**
Four standard bootstrap confidence intervals:

1. **Normal Interval:** If the estimator is asymptotically normal, compute the bootstrap standard error $\hat{\sigma}_{\text{boot}}$ and form:
    $$
        \left[ \hat{\theta}_n - z_{1-\alpha/2} \hat{\sigma}_{\text{boot}}, \quad \hat{\theta}_n + z_{1-\alpha/2} \hat{\sigma}_{\text{boot}} \right]
    $$

2. **Percentile Interval:** Let $q^*_p$ denote the empirical $p$-quantile of the bootstrap replicates $\theta^*_1, \dots, \theta^*_B$. The most intuitive interval is:
    $$
        \left[ q^*_{\alpha/2}, \quad q^*_{1-\alpha/2} \right]
    $$

3. **Reflected Interval:** This method mimics the pivot distribution: $\hat{\theta}_n - \theta \approx \theta^* - \hat{\theta}_n$.
    $$
        1 - \alpha \approx \prob(q^*_{\alpha/2} - \hat{\theta}_n \le \theta^* - \hat{\theta}_n \le q^*_{1-\alpha/2} - \hat{\theta}_n)
    $$

    Assuming the two error distributions match, replace $\theta^* - \hat{\theta}_n$ with the true deviation $\hat{\theta}_n - \theta$ and solve for $\theta$, which reflects the bounds around the center:

    $$
        \left[ 2\hat{\theta}_n - q^*_{1-\alpha/2}, \quad 2\hat{\theta}_n - q^*_{\alpha/2} \right]
    $$

    > Note: In practice the raw percentile interval is often preferred, because it is transformation-invariant and has the same first-order asymptotic accuracy.

4. **BCa Interval:** The Bias-Corrected and Accelerated (BCa) interval adjusts for skewness and bias, improving the error rate to second-order asymptotic accuracy.

### 2.6 The plug-in idea

The bootstrap is a general plug-in procedure: it substitutes resampling from an estimated distribution for a direct calculation under the unknown population distribution.

---

## References

1. Rice, J. A. (2007). *Mathematical Statistics and Data Analysis* (3rd ed.). Thomson Brooks/Cole.
2. Han, Y. (2026). Lecture 16: Empirical CDF, Bootstrap.
