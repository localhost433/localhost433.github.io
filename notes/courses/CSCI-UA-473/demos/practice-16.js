/* AUTO-GENERATED from practice-16.jsx by `npm run build:artifacts`. Do not edit. */
import { mcq } from "@course";

/* Note 16 practice. Keyed to what the lecture is easiest to misread or most likely to test:
   what makes a model non-parametric, what k does at its extremes, feature scaling and the
   standardization formula, entropy and information gain by hand, the zero-gain trap, threshold
   candidates on a continuous feature, and how trees are kept from overfitting. Every number was
   computed in Python. */

export default mcq({
  questions: [{
    stem: "Which of these models is **non-parametric** in the lecture's sense?",
    choices: [{
      text: "A k-nearest-neighbour classifier",
      correct: true
    }, {
      text: "Logistic regression on ten features"
    }, {
      text: "A convolutional network for MNIST"
    }, {
      text: "An Elman RNN language model"
    }],
    why: "A $k$-NN classifier keeps the whole training set, so its size grows with the data. The other three have a number of weights fixed by their architecture, the same for a hundred examples or a million: they are parametric, however many weights that is."
  }, {
    stem: "A $k$-NN classifier has $n = 500$ training points, 300 of class A and 200 of class B. What does it predict when $k = 499$?",
    choices: [{
      text: "Class A almost everywhere, as with no features",
      correct: true
    }, {
      text: "The class of the single nearest training point"
    }, {
      text: "Whatever the local majority is near the query"
    }, {
      text: "Class B, the smaller class, to balance the vote"
    }],
    why: "With 499 of 500 neighbours, every query sees nearly the whole training set, so the vote is about 300 to 200 for A wherever the query sits. The \"neighbours\" are no longer near, which is the lecture's warning about large $k$. Choose $k$ by cross-validation; the rule of thumb is $k < \\sqrt{n} \\approx 22$."
  }, {
    stem: "Customers are described by income in dollars (about 20,000 to 200,000) and age in years (18 to 90). Without normalizing, what decides a $k$-NN classifier's neighbours?",
    choices: [{
      text: "Almost only income, whose numbers are far larger",
      correct: true
    }, {
      text: "Almost only age, since it has the narrower range"
    }, {
      text: "Both equally, since the distance adds the two terms"
    }, {
      text: "Neither, since Euclidean distance ignores the units"
    }],
    why: "Income differences run to tens of thousands and age differences to tens, so the squared income term swamps the age term and two customers of very different ages count as close. Rescale each feature to $[0, 1]$, or standardize it, before measuring distance."
  }, {
    stem: "Heights have mean 170 cm and standard deviation 10 cm. What does standardizing turn a height of 180 cm into?",
    choices: [{
      text: "$1.0$",
      correct: true
    }, {
      text: "$0.1$"
    }, {
      text: "$10$"
    }, {
      text: "$0.5$"
    }],
    why: "Standardizing is $(x - \\mu)/\\sigma = (180 - 170)/10 = 1.0$: one standard deviation above the mean. Dividing by the variance, $100$, as the lecture's wording suggests, gives $0.1$ and leaves units of one over centimetres. $0.5$ is what scaling to $[0, 1]$ might give with a range of 20, which is a different normalization."
  }, {
    stem: "A label takes three values with probabilities $\\tfrac14$, $\\tfrac14$ and $\\tfrac12$. What is its entropy?",
    choices: [{
      text: "$1.5$ bits",
      correct: true
    }, {
      text: "$1$ bit"
    }, {
      text: "$2$ bits"
    }, {
      text: "$0.5$ bits"
    }],
    why: "$H = -\\tfrac14\\log_2\\tfrac14 - \\tfrac14\\log_2\\tfrac14 - \\tfrac12\\log_2\\tfrac12 = \\tfrac12 + \\tfrac12 + \\tfrac12 = 1.5$ bits. Two bits would need four equally likely values, and one bit two of them; this distribution sits between, since one value is more likely than the others."
  }, {
    stem: "A node holds 4 positive and 4 negative examples. Split A sends (4 pos, 1 neg) left and (0 pos, 3 neg) right. Split B sends (3, 1) left and (1, 3) right. Which is true?",
    choices: [{
      text: "A gains about 0.55 bits and B about 0.19, so A wins",
      correct: true
    }, {
      text: "B gains more, since its two children are the same size"
    }, {
      text: "Both gain 0.5 bits, since each moves half the examples"
    }, {
      text: "A gains 1 bit, since its right child is perfectly pure"
    }],
    why: "The parent has $H = 1$. For A, $H(Y \\mid A) = \\tfrac58 H(\\tfrac45) + \\tfrac38 \\cdot 0 = \\tfrac58(0.722) = 0.451$, a gain of $0.549$. For B, both children have entropy $H(\\tfrac34) = 0.811$, a gain of $0.189$. A pure child helps only in proportion to its size, so A's gain is well short of 1 bit."
  }, {
    stem: "At some node, every variable's best split has an information gain of exactly 0 on the training data. What does the lecture recommend?",
    choices: [{
      text: "Split anyway; a later split can still gain a lot",
      correct: true
    }, {
      text: "Stop; a split without gain cannot help any tree"
    }, {
      text: "Stop and predict the class seen at the parent"
    }, {
      text: "Drop the variables and restart from the root"
    }],
    why: "XOR is the example: on $Y = A \\text{ XOR } B$, both $IG(A)$ and $IG(B)$ are 0, yet splitting on $A$ and then on $B$ classifies every row. The usual strategy is to over-split and then prune, not to stop at the first zero gain."
  }, {
    stem: "One continuous feature, sorted, with labels: $1\\,(+)$, $2\\,(+)$, $3\\,(-)$, $4\\,(-)$, $5\\,(+)$. How many thresholds must be scored to find the best split?",
    choices: [{
      text: "2, the gaps where the label changes",
      correct: true
    }, {
      text: "4, one at each midpoint between values"
    }, {
      text: "5, one at each value of the feature"
    }, {
      text: "1, the gap nearest the median value"
    }],
    why: "The midpoints are 1.5, 2.5, 3.5 and 4.5, but the gain is largest at a gap where the class changes, so only 2.5 (between + and −) and 4.5 (between − and +) need scoring. On this data 2.5 wins: it splits off a pure pair of positives, a gain of $0.420$ bits against $0.171$ at 4.5."
  }, {
    stem: "A tree grown until every leaf is pure has 0% training error and 18% test error. Which change targets the problem directly?",
    choices: [{
      text: "Require at least 20 samples in every leaf",
      correct: true
    }, {
      text: "Allow more thresholds per variable at each node"
    }, {
      text: "Grow the same tree again with a deeper limit"
    }, {
      text: "Use one branch per value of each continuous feature"
    }],
    why: "Zero training error with much higher test error is overfitting, and a tree overfits by cutting leaves down to single examples, flipped labels included. A minimum leaf size (or a depth limit, or an ensemble) adds the bias toward simpler trees that the algorithm lacks. The other three make the tree more flexible, and one branch per continuous value fits any data set exactly."
  }]
});