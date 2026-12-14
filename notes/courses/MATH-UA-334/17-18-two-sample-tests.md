---
title: "17/18 - Two-Sample Tests"
date: 2026-03-30/04-01
---

## Roadmap

This note compares two populations. It starts with the parametric two-sample t-test (with its power analysis and Welch's variant for unequal variances), then turns to nonparametric alternatives that make no distributional assumptions: the Mann-Whitney U test for independent samples, and the Sign test and Wilcoxon Signed-Rank test for paired data.

---

## 1. Introduction to Two-Sample Testing

Often we want to compare two populations rather than study one. We observe two independent sets of data:
$$
    X_1, \dots, X_n \sim P
$$
$$
    Y_1, \dots, Y_m \sim Q
$$
where $P$ and $Q$ are the underlying probability distributions, and the two samples are mutually independent.

The basic question is whether the two populations are identical, which is the null hypothesis:
$$
    H_0: P = Q
$$

### 1.1 Motivating Examples

1. **Home Field Advantage in Sports:** Does a sports team perform better at its home stadium?
    - $X_1, \dots, X_n$: The outcomes or scores from home games.
    - $Y_1, \dots, Y_m$: The outcomes or scores from away games.
    - We test if the distribution of home scores is statistically different from the away scores.

2. **Treatment Effect in Medicine:** Does a new drug significantly improve patient outcomes compared to a placebo?
    - $X_1, \dots, X_n$: The clinical outcomes from the control (placebo) group.
    - $Y_1, \dots, Y_m$: The clinical outcomes from the treatment group.
    - We test if the treatment distribution represents a distinct improvement.

---

## 2. Parametric Test: Equality of Gaussian Means

A standard parametric assumption is that both populations are normal with the same unknown variance but possibly different means.

$$
    X_1, \dots, X_n \sim \mathcal{N}(\mu_X, \sigma^2)
$$
$$
    Y_1, \dots, Y_m \sim \mathcal{N}(\mu_Y, \sigma^2)
$$
Here, $\mu_X$, $\mu_Y$, and $\sigma^2$ are all unknown parameters.

We test equality of the means:
$$
    H_0: \mu_X = \mu_Y \quad \text{vs.} \quad H_1: \mu_X \neq \mu_Y
$$

### 2.1 The Test Statistic and the Generalized LR Test

The Generalized Likelihood Ratio (LR) test uses the ratio of the maximized likelihoods under $H_0$ and over the full parameter space. By Wilks' Theorem, $-2 \log LR \sim \chi^2_1$ asymptotically.

For finite samples in the Gaussian model, the LR test works out to the standard **Two-Sample t-test statistic**:
$$
    T = \frac{\overline{X}_n - \overline{Y}_m}{S_p \sqrt{\frac{1}{n} + \frac{1}{m}}}
$$
where $\overline{X}_n$ and $\overline{Y}_m$ are the sample means, and $S_p^2$ is the **pooled sample variance**, defined as:
$$
    S_p^2 = \frac{\sum_{i=1}^n (X_i - \overline{X}_n)^2 + \sum_{j=1}^m (Y_j - \overline{Y}_m)^2}{n + m - 2}
$$

Under the null hypothesis $H_0$, the statistic $T$ follows a Student's t-distribution with $n + m - 2$ degrees of freedom:
$$
    T \sim t_{n+m-2} \quad \text{under } H_0
$$
We reject $H_0$ at significance level $\alpha$ if $|T| > t_{n+m-2, \alpha/2}$.

---

## 3. Power Analysis of the t-test

In designing an experiment, the test needs enough **power** to detect a true difference if one exists.

To calculate the power, simplify: assume the variance $\sigma^2$ is known and the sample sizes are equal ($n = m$). Let $\Delta$ be the true difference in means:
$$
    H_0: \mu_X = \mu_Y \quad \text{vs.} \quad H_1: \mu_X - \mu_Y = \Delta
$$

Under these simplified assumptions, the test statistic is normally distributed:
$$
    T = \frac{\overline{X}_n - \overline{Y}_n}{\sigma \sqrt{\frac{2}{n}}}
$$
Under $H_0$, $T \sim \mathcal{N}(0, 1)$. We reject $H_0$ if $|T| > z_{\alpha/2}$.

Under the alternative hypothesis $H_1$, the true expected difference is $\E[\overline{X}_n - \overline{Y}_n] = \Delta$. The variance of this difference is $\Var{\overline{X}_n - \overline{Y}_n} = \frac{\sigma^2}{n} + \frac{\sigma^2}{n} = \frac{2\sigma^2}{n}$.
Standardizing gives:
$$
    \frac{\overline{X}_n - \overline{Y}_n - \Delta}{\sigma \sqrt{\frac{2}{n}}} \sim \mathcal{N}(0, 1)
$$
Rearranging, the distribution of $T$ under $H_1$ is:
$$
    T = \frac{\overline{X}_n - \overline{Y}_n}{\sigma \sqrt{\frac{2}{n}}} \sim \mathcal{N}\left( \sqrt{\frac{n}{2}} \frac{\Delta}{\sigma}, 1 \right)
$$

### 3.1 Calculating the Power

The power of the test is the probability of rejecting $H_0$ when $H_1$ is true:
$$
    \begin{align*}
        \text{Power} &= \prob(|T| > z_{\alpha/2} \mid H_1) \\
        &= \prob\left( \left| \mathcal{N}\left( \sqrt{\frac{n}{2}} \frac{\Delta}{\sigma}, 1 \right) \right| > z_{\alpha/2} \right) \\
        &= \prob\left( \mathcal{N}(0, 1) + \sqrt{\frac{n}{2}} \frac{\Delta}{\sigma} > z_{\alpha/2} \right) + \prob\left( \mathcal{N}(0, 1) + \sqrt{\frac{n}{2}} \frac{\Delta}{\sigma} < -z_{\alpha/2} \right) \\
        &= \prob\left( \mathcal{N}(0, 1) > z_{\alpha/2} - \sqrt{\frac{n}{2}} \frac{\Delta}{\sigma} \right) + \prob\left( \mathcal{N}(0, 1) < -z_{\alpha/2} - \sqrt{\frac{n}{2}} \frac{\Delta}{\sigma} \right) \\
        &= 1 - \Phi\left( z_{\alpha/2} - \sqrt{\frac{n}{2}} \frac{\Delta}{\sigma} \right) + \Phi\left( -z_{\alpha/2} - \sqrt{\frac{n}{2}} \frac{\Delta}{\sigma} \right)
    \end{align*}
$$
If $\Delta$ is positive and not small, the second term is negligible, so:
$$
    \text{Power} \approx 1 - \Phi\left( z_{\alpha/2} - \sqrt{\frac{n}{2}} \frac{\Delta}{\sigma} \right)
$$
Solving this for $n$ gives the sample size needed to reach a target power (e.g., $80\%$ or $90\%$) for a given minimal detectable effect size $\Delta / \sigma$.

---

## 4. Welch's t-test for Unequal Variances

If $X_i$ and $Y_j$ have different variances ($\sigma_X^2 \neq \sigma_Y^2$), the pooled variance $S_p^2$ is not a valid estimator. **Welch's t-test** uses the unpooled statistic instead:
$$
    T = \frac{\overline{X}_n - \overline{Y}_m}{\sqrt{\frac{S_X^2}{n} + \frac{S_Y^2}{m}}}
$$
Under $H_0$, this statistic does not follow a t-distribution exactly, but a t-distribution $t_{\nu}$ approximates it well, where the Welch-Satterthwaite equation gives the degrees of freedom $\nu$:
$$
    \nu \approx \frac{\left(\frac{S_X^2}{n} + \frac{S_Y^2}{m}\right)^2}{\frac{(S_X^2/n)^2}{n-1} + \frac{(S_Y^2/m)^2}{m-1}}
$$
With this adjustment the Type I error rate stays close to $\alpha$ even when the variances differ.

---

## 5. Motivation for Nonparametric Methods

The exact t-test relies on **Gaussianity** (the data are normally distributed). The Central Limit Theorem makes the t-statistic approximately $\mathcal{N}(0,1)$ for very large $n$ and $m$, but it does not help with **small, non-normal samples**.

When the data are clearly non-normal, skewed, or categorical, and the sample is small, **nonparametric tests** apply: they make no assumption about the parametric family of the underlying distributions.

---

## 6. (Wilcoxon) Mann-Whitney Test

The Mann-Whitney U test (also called the Wilcoxon Rank-Sum test) is a nonparametric alternative to the independent two-sample t-test.

Suppose we observe independent samples:
$$
    X_1, \dots, X_n \sim P
$$
$$
    Y_1, \dots, Y_m \sim Q
$$
The null hypothesis is that the two distributions are identical:
$$
    H_0: P = Q
$$

### 6.1 The Rank-Sum Idea

If $H_0$ is true, then the pooled sample of all observations $(X_1, \dots, X_n, Y_1, \dots, Y_m)$ consists of $n+m$ independent and identically distributed (i.i.d.) random variables. The two groups are indistinguishable, so the ranks of the $Y$ observations in the pooled, sorted sample form a uniformly random subset of size $m$ of the integers $\{1, 2, \dots, n+m\}$.

**Example Calculation:**
Suppose we observe $X = (1, 3)$ and $Y = (6, 2, 7)$.

1. The pooled sample is $(1, 3, 6, 2, 7)$.
2. We sort the pooled sample: $1, 2, 3, 6, 7$.
3. We assign ranks based on the sorted order:
   - Rank 1: $X$ (value 1)
   - Rank 2: $Y$ (value 2)
   - Rank 3: $X$ (value 3)
   - Rank 4: $Y$ (value 6)
   - Rank 5: $Y$ (value 7)
4. The test statistic $T_Y$ is the sum of the ranks of the $Y$ group:

$$
    T_Y = 2 + 4 + 5 = 11
$$

### 6.2 Distribution of $T_Y$ under $H_0$

Under the null hypothesis, $T_Y$ is distributed as the sum of $m$ distinct integers chosen uniformly at random without replacement from the set $\{1, 2, \dots, n+m\}$.

The expectation and variance of this random sum are:

- **Expectation:** The average rank in the pool is $\frac{n+m+1}{2}$. Since we select $m$ items, the expected sum is:
    $$
        \E[T_Y] = m \frac{n+m+1}{2}
    $$
- **Variance:** Using the variance formulas for sampling without replacement (which introduces a finite population correction factor):
    $$
        \Var{T_Y} = \frac{nm(n+m+1)}{12}
    $$

### 6.3 The Mann-Whitney $U$ Statistic

An equivalent way to formulate this test is via the Mann-Whitney $U$ statistic, which counts the pairs where a $Y$ observation exceeds an $X$ observation:
$$
    U = \sum_{i=1}^n \sum_{j=1}^m 1\{Y_j > X_i\}
$$
It is related to the rank-sum statistic $T_Y$ by:
$$
    U = T_Y - \frac{m(m+1)}{2}
$$
Under $H_0$, the expected value is $\E[U] = \frac{nm}{2}$. For large samples, $U$ (and correspondingly $T_Y$) converges to a normal distribution, so a Z-test based on these moments applies.

---

## 7. Nonparametric Tests for Paired Data

Often, data is collected in pairs $(X_i, Y_i)$ rather than independent groups. A classic example is a patient's blood pressure *before* ($X_i$) and *after* ($Y_i$) a treatment.

Because $X_i$ and $Y_i$ come from the same subject, they are dependent. We work with the differences:
$$
    D_i = Y_i - X_i \quad \text{for } i = 1, \dots, n
$$
The null hypothesis $H_0$ says the treatment has no effect, so the distribution of the $D_i$ is symmetric around $0$.

### 7.1 The Sign Test

The **Sign Test** ignores the magnitudes of the differences and looks only at their signs.

We define the test statistic $S$ as the sum of the signs:
$$
    S = \sum_{i=1}^n \text{sign}(D_i)
$$
where $\text{sign}(D_i)$ equals $+1$ if $D_i > 0$ and $-1$ if $D_i < 0$. Under $H_0$, each difference is equally likely to be positive or negative. So the number of positive differences is $\text{Binomial}(n, 1/2)$, and:
$$
    S = 2 \cdot \text{Bin}(n, 1/2) - n
$$
For large $n$, $S \approx \mathcal{N}(0, n)$. The Sign Test is robust but has low power, because it discards all magnitude information.

### 7.2 Wilcoxon Signed-Rank Test

The **Wilcoxon Signed-Rank Test** gains power by using both the sign and the rank of the magnitude of each difference.

**Procedure:**

1. Rank the absolute values $|D_i|$ from $1$ (smallest) to $n$ (largest).
2. Separate the positive differences from the negative ones.
3. Compute $W_+$, the sum of the ranks of the positive differences:

$$
    W_+ = \sum_{D_i > 0} \text{rank}(|D_i|)
$$

**Distribution under $H_0$:**
Under the symmetric null hypothesis, the magnitude $|D_i|$ and the sign of $D_i$ are independent. For the difference with rank $k$, define an indicator variable $I_k$ such that $I_k = 1$ if the original difference was positive, and $0$ otherwise.
Under $H_0$, $I_1, \dots, I_n \sim \text{Bern}(1/2)$ independently. The test statistic is:
$$
    W_+ = \sum_{k=1}^n k I_k
$$
The expectation is:
$$
    \E[W_+] = \sum_{k=1}^n k \E[I_k] = \sum_{k=1}^n k \left(\frac{1}{2}\right) = \frac{n(n+1)}{4}
$$
For $n \le 25$, critical values come from exact lookup tables. For larger $n$, the sum of these independent (though not identical) variables converges to a Normal distribution by the Lindeberg-Feller Central Limit Theorem.

---

## References

1. Rice, J. A. (2007). *Mathematical Statistics and Data Analysis* (3rd ed.). Thomson Brooks/Cole.
2. Han, Y. (2026). Lecture 17: two-sample t-test.
3. Han, Y. (2026). Lecture 18: Nonparametric Two-sample Tests.
