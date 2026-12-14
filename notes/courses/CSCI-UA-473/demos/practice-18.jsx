import { mcq } from "@course";

/* Note 18 practice. Keyed to what is easiest to misread or most likely to be tested: the binomial
   argument for a majority vote and its two conditions (better than chance, different mistakes),
   AdaBoost's say and reweighting with real numbers, what separates boosting from bagging, the
   residual as a negative gradient, other losses, overfitting as rounds grow, and learning as
   selection in Viola-Jones. Every number was computed from the formulas in the note. */

export default mcq({
  questions: [
    {
      stem: "Three models are each wrong on 30% of inputs, independently of each other. How often is their majority vote wrong?",
      choices: [
        { text: "$0.216$", correct: true },
        { text: "$0.300$" },
        { text: "$0.189$" },
        { text: "$0.027$" },
      ],
      why: "The vote is wrong when two or three models are wrong: $3(0.3)^2(0.7) + (0.3)^3 = 0.189 + 0.027 = 0.216$. $0.189$ counts only exactly two wrong, $0.027$ only all three.",
    },
    {
      stem: "Every model in an ensemble is wrong on 55% of inputs, independently of the others. What happens to the majority vote's error as models are added?",
      choices: [
        { text: "It climbs to 100%, since each model is usually wrong", correct: true },
        { text: "It falls toward 0%, since the errors are independent" },
        { text: "It stays at 55%, since each model's rate is unchanged" },
        { text: "It falls toward 45%, since the vote flips the models" },
      ],
      why: "With $\\epsilon > 1/2$ the expected number of wrong models, $0.55N$, sits above $N/2$, and the binomial concentrates around it as $N$ grows, so the vote is wrong more and more often. Independence helps only when each model beats a coin flip.",
    },
    {
      stem: "Twenty-five copies of the same trained network vote on every input. Compared with one copy, the vote's error is:",
      choices: [
        { text: "The same, since the copies make identical mistakes", correct: true },
        { text: "Lower, since the vote averages twenty-five answers" },
        { text: "Higher, since copies amplify each other's mistakes" },
        { text: "Lower, but only if each copy beats a coin flip" },
      ],
      why: "Identical models are perfectly correlated: on every input they are all right or all wrong together, so the vote returns exactly the single model's answer. The binomial argument needs diversity, models whose mistakes fall on different inputs.",
    },
    {
      stem: "An AdaBoost round's weak learner has weighted error $\\epsilon_r = 0.25$. What is its say $\\alpha_r$?",
      choices: [
        { text: "$\\tfrac12 \\ln 3 \\approx 0.549$", correct: true },
        { text: "$\\ln 3 \\approx 1.099$" },
        { text: "$1 - 0.25 = 0.750$" },
        { text: "$\\tfrac12 \\ln \\tfrac13 \\approx -0.549$" },
      ],
      why: "$\\alpha_r = \\tfrac12 \\ln\\frac{1-\\epsilon_r}{\\epsilon_r} = \\tfrac12 \\ln\\frac{0.75}{0.25} = \\tfrac12 \\ln 3 \\approx 0.549$. Dropping the $\\tfrac12$ gives $1.099$; inverting the ratio gives the negative value, the say of a learner worse than chance.",
    },
    {
      stem: "A weak learner has weighted error $\\epsilon_r = 0.2$. Before the weights are renormalized, AdaBoost multiplies each point's weight by:",
      choices: [
        { text: "2 if misclassified, 1/2 if correct", correct: true },
        { text: "4 if misclassified, 1/4 if correct" },
        { text: "2 if misclassified, 1 if correct" },
        { text: "1/2 if misclassified, 2 if correct" },
      ],
      why: "$\\alpha_r = \\tfrac12 \\ln 4 = \\ln 2$, so $e^{\\alpha_r} = 2$ for mistakes and $e^{-\\alpha_r} = 1/2$ for the rest. The mistakes then hold $0.2 \\times 2 = 0.4$ and the rest $0.8 \\times 0.5 = 0.4$: equal halves after normalizing. $4$ and $1/4$ are what you get without the $\\tfrac12$ in $\\alpha_r$.",
    },
    {
      stem: "A weak learner has weighted error exactly $\\epsilon_r = 1/2$. What does AdaBoost do with it?",
      choices: [
        { text: "Gives it say $\\alpha_r = 0$, so it adds nothing", correct: true },
        { text: "Gives it say $\\alpha_r = 1/2$, half of a full vote" },
        { text: "Gives it a negative say, which flips its answers" },
        { text: "Gives it say $\\alpha_r = 1$, like any other learner" },
      ],
      why: "$\\ln\\frac{1 - 1/2}{1/2} = \\ln 1 = 0$, and the reweighting factors $e^{\\pm 0} = 1$ leave the weights unchanged. A learner no better than a coin flip carries no information about the labels.",
    },
    {
      stem: "Which description fits boosting and not bagging?",
      choices: [
        { text: "Models are trained one after another on reweighted data", correct: true },
        { text: "Models are trained independently on resampled data" },
        { text: "Deep models are averaged with equal votes to cut variance" },
        { text: "Adding models never makes the ensemble's test error rise" },
      ],
      why: "Boosting is sequential: each weak learner sees weights set by the mistakes of the ones before it, and the vote weights each by its say. The other three describe bagging, which trains deep trees independently on bootstrap samples, averages them equally, and levels off as trees are added.",
    },
    {
      stem: "Gradient boosting with loss $\\tfrac12(y - F)^2$: a training point has $y_i = 5$ and current prediction $F(x_i) = 3.5$. What target does the next tree get for this point?",
      choices: [
        { text: "$1.5$", correct: true },
        { text: "$-1.5$" },
        { text: "$1.125$" },
        { text: "$5$" },
      ],
      why: "The next tree is fitted to the negative gradient, $-\\partial L/\\partial F = y_i - F(x_i) = 5 - 3.5 = 1.5$, the residual. $-1.5$ is the gradient itself, $1.125$ is the loss, and $5$ is the original target, which the first model already used.",
    },
    {
      stem: "Gradient boosting is run with the absolute loss $L = \\lvert y - F \\rvert$ instead. What does each tree get fitted to?",
      choices: [
        { text: "The sign of each residual, $+1$ or $-1$", correct: true },
        { text: "The residual $y - F$, as with squared error" },
        { text: "The absolute residual $\\lvert y - F \\rvert$" },
        { text: "The squared residual $(y - F)^2$" },
      ],
      why: "$-\\partial \\lvert y - F\\rvert / \\partial F = \\operatorname{sign}(y - F)$. Each point pulls the model up or down by the same amount whatever its residual's size, which is why the absolute loss is less sensitive to outliers than squared error.",
    },
    {
      stem: "Boosted depth-2 trees with $\\eta = 1$ reach near-zero training error after 40 rounds on noisy data. Which change most directly protects the test error?",
      choices: [
        { text: "Choose the number of rounds on validation data", correct: true },
        { text: "Grow deeper trees so each round fits more closely" },
        { text: "Raise $\\eta$ above 1 so fewer rounds are needed" },
        { text: "Keep adding rounds until the training error is 0" },
      ],
      why: "Unlike bagging, boosting keeps fitting the residuals, and once the signal is used up those residuals are noise. Stopping at the round with the lowest validation error is the direct guard; a smaller $\\eta$ and shallower trees slow the fit down and make that stopping point less sharp.",
    },
    {
      stem: "In the Viola-Jones detector, every rectangle comparison and threshold is listed before training starts. What does each boosting round then do?",
      choices: [
        { text: "Picks the listed one with the least weighted error", correct: true },
        { text: "Fits a new rectangle comparison by gradient descent" },
        { text: "Retrains every listed comparison on the new weights" },
        { text: "Drops the listed comparison with the highest error" },
      ],
      why: "With the weak learners fixed in advance, learning reduces to selection: each round scores every listed comparison on the current weights and adds the best one, with its say $\\alpha_r$, to the vote. Nothing is fitted, which kept training fast over a very large list.",
    },
  ],
});
