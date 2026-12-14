import { mcq } from "@course";

/* Note 09 practice. Keyed to the places the lecture is easiest to misread: what each
   school treats as random, the lecture's unanswered coin question, MLE on tiny samples, why
   MAP drops P(D), the Gaussian prior as ridge, the uniform prior as MLE, conjugacy,
   the 1/N in the MAP objective, the posterior covariance, and what averaging over the posterior
   does to a logistic prediction. */

export default mcq({
  questions: [
    {
      stem: "The lecture contrasts the frequentist and Bayesian schools. Which pairing of what is random and what is fixed is the Bayesian one?",
      choices: [
        { text: "The data are fixed; the parameters $\\theta$ are a random variable", correct: true },
        { text: "The data are random; the parameters $\\theta$ are fixed but unknown" },
        { text: "Both the data and the parameters $\\theta$ are random variables" },
        { text: "Neither is random; only the noise term $\\epsilon$ is a random variable" },
      ],
      why: "The Bayesian treats $D$ as **given and complete** and puts the uncertainty on $\\theta$, which gets a prior and then a posterior. The second option is the **frequentist** column, which is why MLE returns one number and not a distribution. The noise $\\epsilon$ is part of the likelihood model in both schools.",
    },
    {
      stem: "The lecture's coin: 55 heads and 45 tails, with a uniform prior $\\text{Beta}(1, 1)$. What is the posterior probability that the next flip is heads?",
      choices: [
        { text: "$56/102 \\approx 0.549$", correct: true },
        { text: "$55/100 = 0.550$" },
        { text: "$55/102 \\approx 0.539$" },
        { text: "$56/100 = 0.560$" },
      ],
      why: "The posterior is $\\text{Beta}(N_H + a,\\ N_T + b) = \\text{Beta}(56, 46)$, and $P(\\text{heads} \\mid D) = \\int \\theta\\, P(\\theta \\mid D)\\, d\\theta$ is its **mean**, $56/(56 + 46) = 56/102$. The value $0.55$ is both the MLE and, under a uniform prior, the MAP: the posterior's peak, not its average. The lecture stops at the posterior and never computes this number.",
    },
    {
      stem: "A coin lands heads 3 times out of 3. With a $\\text{Beta}(2, 2)$ prior, what are the MLE and the MAP estimate of $\\theta = P(\\text{heads})$?",
      choices: [
        { text: "MLE $= 1$, MAP $= 0.8$", correct: true },
        { text: "MLE $= 1$, MAP $= 1$" },
        { text: "MLE $= 0.8$, MAP $= 0.714$" },
        { text: "MLE $= 0.75$, MAP $= 0.8$" },
      ],
      why: "MLE $= N_H/N = 3/3 = 1$, which says tails is **impossible**. The posterior is $\\text{Beta}(5, 2)$, whose mode is $(5 - 1)/(5 + 2 - 2) = 0.8$. The prior acts like one extra head and one extra tail. $5/7 \\approx 0.714$ is the posterior mean. The lecture's remark that the schools differ most when events are rare is this case.",
    },
    {
      stem: "The lecture drops the evidence $P(D)$ when it maximizes the posterior over $\\theta$. Why is that allowed?",
      choices: [
        { text: "$P(D)$ does not depend on $\\theta$, so it cannot move the argmax", correct: true },
        { text: "$P(D)$ equals 1, because the data have already been observed" },
        { text: "$P(D)$ is intractable, so it is approximated by a constant" },
        { text: "$P(D)$ cancels against the prior once the likelihood is i.i.d." },
      ],
      why: "$P(D) = \\int P(D \\mid \\theta)P(\\theta)\\,d\\theta$ has had $\\theta$ integrated out, so it is a positive constant as far as the maximization is concerned, and dividing by a positive constant does not change where the maximum is. Intractability is a separate issue. It is why the *full* posterior is hard, and it does not justify dropping a term. In both of the lecture's examples the evidence can be computed in closed form.",
    },
    {
      stem: "Linear regression with noise $\\epsilon \\sim \\mathcal N(0, \\sigma^2)$ and prior $\\theta \\sim \\mathcal N(0, \\tau^2 I)$. The MAP estimate equals which L5 estimator?",
      choices: [
        { text: "Ridge regression with $\\lambda = \\sigma^2/\\tau^2$", correct: true },
        { text: "Ridge regression with $\\lambda = \\tau^2/\\sigma^2$" },
        { text: "Lasso regression with $\\lambda = \\sigma^2/\\tau^2$" },
        { text: "Least squares, since a zero-mean prior adds no penalty" },
      ],
      why: "The log posterior is $-\\frac{1}{2\\sigma^2}\\|Y - X\\theta\\|^2 - \\frac{1}{2\\tau^2}\\|\\theta\\|^2 + \\text{const}$. Multiply by $-2\\sigma^2$ and it is L5's ridge objective $\\|Y - X\\theta\\|^2 + \\lambda\\|\\theta\\|^2$ with $\\lambda = \\sigma^2/\\tau^2$. A **tighter** prior (small $\\tau^2$) means **more** shrinkage. A Laplace prior would give the lasso. The zero mean does not make the penalty vanish, because the penalty comes from the prior's variance.",
    },
    {
      stem: "With a uniform prior over a range that contains the MLE, how does the MAP estimate compare with the MLE?",
      choices: [
        { text: "They coincide, because $\\log P(\\theta)$ is constant there", correct: true },
        { text: "MAP sits halfway between the MLE and the range's midpoint" },
        { text: "MAP is the posterior mean, so it differs from the MLE" },
        { text: "MAP is undefined, because a uniform prior carries no information" },
      ],
      why: "$\\theta_{\\text{MAP}} = \\arg\\max_\\theta\\, [\\log P(D \\mid \\theta) + \\log P(\\theta)]$, and a uniform prior makes the second term constant on its support, so only the likelihood is left. That is the sense in which MAP is MLE plus a prior term. The 55-heads coin with $\\text{Beta}(1, 1)$ is an example: MAP $=$ MLE $= 0.55$. The posterior *mean*, $56/102$, still differs.",
    },
    {
      stem: "The lecture calls a prior **conjugate** to a likelihood when what holds?",
      choices: [
        { text: "The posterior is in the same family of distributions as the prior", correct: true },
        { text: "The posterior is in the same family of distributions as the likelihood" },
        { text: "The prior is uniform over the whole range of the parameters" },
        { text: "The prior and the likelihood both have their maximum at the same $\\theta$" },
      ],
      why: "Conjugacy is about the prior and the **posterior** being in the same family. The lecture's example is the Gaussian prior for linear regression (Gaussian in, Gaussian out). The coin is a second one it does not name: Beta prior, Bernoulli likelihood, Beta posterior. In both cases the evidence integral has a closed form, which is what conjugacy is used for.",
    },
    {
      stem: "The lecture puts a $\\tfrac1N$ in front of the log-likelihood, giving $-\\frac{1}{2N\\sigma^2}\\sum_i(\\cdots)^2$. If you keep it in the log posterior, what changes?",
      choices: [
        { text: "The prior's weight grows $N$-fold, so the MAP is over-shrunk", correct: true },
        { text: "Nothing: a positive constant factor never moves an argmax" },
        { text: "The data's weight grows $N$-fold, so the MAP ignores the prior" },
        { text: "The posterior is no longer Gaussian, so $\\mu$ has no closed form" },
      ],
      why: "The log of a product of $N$ likelihoods is a **sum**, with no $\\tfrac1N$. Scaling only the likelihood term by $\\tfrac1N$ is not harmless, because the prior term is not scaled with it, so the effective ridge penalty becomes $N\\sigma^2/\\tau^2$. The posterior would still be Gaussian, just centred in the wrong place. The lecture's matrix form silently drops the $N$, and its later formulas are right without it.",
    },
    {
      stem: "In Bayesian linear regression, $\\Sigma^{-1} = \\sigma^{-2}X^{\\mathsf T}X + S^{-1}$. What happens to the posterior covariance $\\Sigma$ as more training points are added?",
      choices: [
        { text: "It shrinks, since every point adds to the precision $\\Sigma^{-1}$", correct: true },
        { text: "It grows, since each new point adds noise of variance $\\sigma^2$" },
        { text: "It stays at the prior covariance $S$, whatever the data show" },
        { text: "It shrinks, but only if the new points have larger targets" },
      ],
      why: "$X^{\\mathsf T}X = \\sum_i x_i x_i^{\\mathsf T}$, so every point adds a positive semi-definite term to the **precision** $\\Sigma^{-1}$, and the covariance can only shrink. The targets $y$ enter only the mean $\\mu$, never $\\Sigma$. With no data, $\\Sigma = S$. With lots of data, the $S^{-1}$ term is negligible and $\\mu$ approaches least squares.",
    },
    {
      stem: "For logistic regression, the lecture's predictive integral averages $\\sigma(\\theta^{\\mathsf T}x_0)$ over the posterior. Compared with plugging in one point estimate $\\hat\\theta$, the averaged probability is:",
      choices: [
        { text: "Closer to $\\tfrac12$, because uncertain $\\theta$ blurs the decision", correct: true },
        { text: "Further from $\\tfrac12$, because averaging adds the evidence of all $\\theta$" },
        { text: "Exactly the same, because $\\sigma$ is applied to an average of linear terms" },
        { text: "Exactly $\\tfrac12$, because the posterior is symmetric about its mean" },
      ],
      why: "$\\sigma$ is not linear, so the average of $\\sigma(\\theta^{\\mathsf T}x_0)$ is not $\\sigma$ of the average. If $\\theta^{\\mathsf T}x_0$ has posterior mean $m$ and variance $s^2$, the standard approximation is $\\sigma(\\kappa m)$ with $\\kappa = (1 + \\pi s^2/8)^{-1/2} < 1$. For $m = 2$, $s = 3$, it gives about 0.72 where the plug-in gives 0.88. Points where the posterior is unsure get **moderated** toward $\\tfrac12$. This is not in the lecture.",
    },
  ],
});
