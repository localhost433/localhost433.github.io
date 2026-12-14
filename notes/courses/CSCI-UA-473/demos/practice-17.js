/* AUTO-GENERATED from practice-17.jsx by `npm run build:artifacts`. Do not edit. */
import { mcq } from "@course";

/* Note 17 practice. Keyed to what is easiest to misread or most likely to be tested: what
   bagging changes in the bias-variance trade-off, bootstrap sampling and its 63.2% / 36.8%
   split, the vote against the averaged probability, out-of-bag error, what random forests
   change and why, the m = P special case, and what adding trees does. Every number was computed
   in Python. */

export default mcq({
  questions: [{
    stem: "Limiting a tree's depth and bagging deep trees both reduce overfitting. What is the difference?",
    choices: [{
      text: "A depth limit trades variance for bias; bagging lowers variance alone",
      correct: true
    }, {
      text: "A depth limit lowers variance alone; bagging trades it for more bias"
    }, {
      text: "Both lower the bias of the tree and leave its variance just as it was"
    }, {
      text: "Both trade variance for bias, but bagging does it more cheaply"
    }],
    why: "A shallower tree varies less but cannot follow the data as closely, so its bias rises. Bagging averages deep trees: the average has roughly the bias of one deep tree and less variance, because the part of the error that differs between trees cancels."
  }, {
    stem: "A bootstrap sample is drawn from a training set of $N = 5$ examples. What is the probability that a given example is left out?",
    choices: [{
      text: "$(4/5)^5 \\approx 0.328$",
      correct: true
    }, {
      text: "$1/5 = 0.200$"
    }, {
      text: "$1/e \\approx 0.368$"
    }, {
      text: "$(1/5)^5 \\approx 0.0003$"
    }],
    why: "Each of the 5 draws misses the example with probability $4/5$, and the draws are independent, so it is missed by all of them with probability $(4/5)^5 = 0.328$. $1/e$ is the limit as $N$ grows, reached closely only for larger $N$; $1/5$ is one draw picking it, and $(1/5)^5$ is every draw picking it."
  }, {
    stem: "A bootstrap sample is drawn from $N = 1{,}000$ examples. Roughly how many **distinct** examples does it contain?",
    choices: [{
      text: "About 632",
      correct: true
    }, {
      text: "Exactly 1,000"
    }, {
      text: "About 368"
    }, {
      text: "About 500"
    }],
    why: "Each example is left out with probability $(1 - 1/1000)^{1000} \\approx 0.368$, so about $632$ distinct examples appear. The sample still has $1{,}000$ entries; the other $368$ slots hold repeats. About $368$ examples are the out-of-bag ones."
  }, {
    stem: "Three trees give class-1 probabilities $0.9$, $0.4$ and $0.45$ at a point, in a two-class problem. What do the two ways of combining them predict?",
    choices: [{
      text: "The vote picks class 0; the averaged probability picks class 1",
      correct: true
    }, {
      text: "The vote picks class 1; the averaged probability picks class 0"
    }, {
      text: "Both pick class 1, since one tree is very confident in it"
    }, {
      text: "Both pick class 0, since two of the three trees prefer it"
    }],
    why: "Two trees are below $0.5$, so the vote is 2 to 1 for class 0. The average is $(0.9 + 0.4 + 0.45)/3 = 0.583$, so the averaged probability picks class 1: the two trees that prefer class 0 are close to undecided."
  }, {
    stem: "How is a forest's out-of-bag prediction for training example $x_i$ formed?",
    choices: [{
      text: "By a vote of the trees whose sample left $x_i$ out",
      correct: true
    }, {
      text: "By a vote of all the trees, on a held-out copy of $x_i$"
    }, {
      text: "By a vote of the trees whose sample included $x_i$"
    }, {
      text: "By refitting the forest on every example except $x_i$"
    }],
    why: "Only trees that never saw $x_i$ can give an honest prediction for it; there are about $0.37B$ of them. Trees that trained on $x_i$ would be graded on their own training data, and refitting per example is leave-one-out cross-validation, the cost the OOB estimate avoids."
  }, {
    stem: "What does a random forest change compared with bagging?",
    choices: [{
      text: "Each node chooses its split from a random subset of the features",
      correct: true
    }, {
      text: "Each tree is grown on a random subset of the features, fixed per tree"
    }, {
      text: "Each tree is grown on the full training set instead of a bootstrap sample"
    }, {
      text: "Each split threshold is drawn at random instead of chosen by gain"
    }],
    why: "A fresh random subset of $m$ features is drawn **at every node**, and the best split among them is used; the bootstrap samples stay. A fixed feature subset per tree is a different method (the random subspace method), and random thresholds are what extremely randomized trees use."
  }, {
    stem: "Why does trying fewer features per node help a forest, even though it makes each tree worse?",
    choices: [{
      text: "The trees become less correlated, so averaging removes more",
      correct: true
    }, {
      text: "The trees become shallower, which lowers each tree's variance"
    }, {
      text: "The trees become more accurate on the out-of-bag examples"
    }, {
      text: "The trees ignore noisy features, so their bias goes down"
    }],
    why: "The variance of an average of $B$ predictions with variance $\\sigma^2$ and pairwise correlation $\\rho$ is $\\rho\\sigma^2 + (1 - \\rho)\\sigma^2/B$. More trees only shrink the second term; a smaller $m$ lowers $\\rho$, which is the floor. The trees are still grown deep, and individually they get worse, not better."
  }, {
    stem: "A data set has $P = 16$ features. Which setting of $m$ turns a random forest into plain bagging, and which is the usual starting point?",
    choices: [{
      text: "$m = 16$ is bagging; $m = 4$ is the usual start",
      correct: true
    }, {
      text: "$m = 1$ is bagging; $m = 4$ is the usual start"
    }, {
      text: "$m = 16$ is bagging; $m = 8$ is the usual start"
    }, {
      text: "$m = 4$ is bagging; $m = 16$ is the usual start"
    }],
    why: "With $m = P = 16$ every feature is a candidate at every node, which is bagging. The common default for classification is $m \\approx \\sqrt P = 4$. $m = 1$ picks a single random feature per node, the most randomized forest."
  }, {
    stem: "Bagged trees on a noisy data set reach 16% test error at 50 trees. What happens with 500 trees?",
    choices: [{
      text: "About the same, since the error levels off",
      correct: true
    }, {
      text: "Worse; the forest overfits once it has too many trees"
    }, {
      text: "Much better; it approaches the best possible error"
    }, {
      text: "Unpredictable; each new tree can move the error far"
    }],
    why: "Adding trees averages away only the part of the error that differs between trees, so the error settles to a limit and does not turn back up. The part the trees share, because they all come from one training set, stays, so the limit sits above the best possible error."
  }]
});