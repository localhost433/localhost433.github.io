import { mcq } from "@course";

/* Note 19 practice. Keyed to what is easiest to misread or most likely to be tested: the shell
   fraction and the bin count behind the curse of dimensionality, intrinsic dimension, selection
   against extraction, variance shares from eigenvalues, the two PCA objectives, centring, the
   link between SVD and the covariance eigenvalues, SVD storage, what NMF's constraint buys and
   needs, Fisher's criterion and its solution. Every number was computed from the formulas in
   the note. */

export default mcq({
  questions: [
    {
      stem: "A ball in 20 dimensions has radius $r$. What share of its volume lies within $0.1r$ of its surface?",
      choices: [
        { text: "$87.8\\%$", correct: true },
        { text: "$10.0\\%$" },
        { text: "$12.2\\%$" },
        { text: "$65.1\\%$" },
      ],
      why: "The share is $1 - (1 - 0.1)^{20} = 1 - 0.9^{20} = 0.878$. $12.2\\%$ is $0.9^{20}$, the share of the core rather than the shell; $65.1\\%$ is the answer for 10 dimensions; $10\\%$ is the one-dimensional answer.",
    },
    {
      stem: "A binned classifier splits each feature into 4 bins and wants 3 training examples per bin on average. How many examples does it need with 5 features?",
      choices: [
        { text: "$3072$", correct: true },
        { text: "$60$" },
        { text: "$1024$" },
        { text: "$375$" },
      ],
      why: "Five features with 4 bins each give $4^5 = 1024$ bins, and 3 examples per bin need $3 \\times 1024 = 3072$. $60 = 3 \\times 4 \\times 5$ treats the features as adding bins instead of multiplying them; $1024$ is the number of bins.",
    },
    {
      stem: "Each image in a data set is $128 \\times 128$ pixels and shows the same object shifted left or right and up or down, with nothing else changing. What is the data's intrinsic dimension?",
      choices: [
        { text: "$2$, the two shifts", correct: true },
        { text: "$16{,}384$, the pixels" },
        { text: "$128$, one image row" },
        { text: "$4$, the four moves" },
      ],
      why: "Two numbers, the horizontal and the vertical shift, determine every image, so the images lie on a two-dimensional surface inside $\\mathbb{R}^{16384}$. Left and right are the two signs of one number, not two separate dimensions. The surface is curved, so no linear method finds it exactly.",
    },
    {
      stem: "Out of 500 measured gene expressions, a team keeps the 20 that a test ranked most predictive and drops the rest. What did they do?",
      choices: [
        { text: "Feature selection: a subset of the original features", correct: true },
        { text: "Feature extraction: new features computed from old ones" },
        { text: "PCA: the 20 directions of largest variance in the data" },
        { text: "LDA: the 20 directions that best separate the classes" },
      ],
      why: "Keeping some coordinates and dropping the others is selection: each kept feature is one of the original measurements. Extraction, which includes PCA and LDA, builds new features $y = f(x)$, each usually a combination of all the original ones.",
    },
    {
      stem: "The covariance matrix of some three-dimensional data has eigenvalues 6, 3 and 1. What share of the variance do the first two principal components capture?",
      choices: [
        { text: "$90\\%$", correct: true },
        { text: "$60\\%$" },
        { text: "$75\\%$" },
        { text: "$67\\%$" },
      ],
      why: "The share is $(6 + 3)/(6 + 3 + 1) = 0.9$. Each eigenvalue is the variance along its eigenvector, and the eigenvalues sum to the total variance. $60\\%$ is the first component alone; $67\\%$ is the two kept components out of three counted as equal.",
    },
    {
      stem: "Centred data have mean squared norm $\\frac1n \\sum_i \\lVert x_i \\rVert^2 = 10$. The best single direction $u$ keeps variance 6. What is its mean squared reconstruction error?",
      choices: [
        { text: "$4$", correct: true },
        { text: "$6$" },
        { text: "$16$" },
        { text: "$0.6$" },
      ],
      why: "Each point splits at a right angle into its projection and its residual, so variance plus reconstruction error is the mean squared norm for every $u$: $10 - 6 = 4$. That is also why maximizing the variance and minimizing the error pick the same $u$.",
    },
    {
      stem: "Why does PCA subtract the mean from every point before computing $\\frac1n XX^T$?",
      choices: [
        { text: "Otherwise the top direction tends to point at the mean", correct: true },
        { text: "Otherwise the matrix $\\frac1n XX^T$ fails to be symmetric" },
        { text: "Otherwise the eigenvectors fail to be orthogonal to each other" },
        { text: "Otherwise the projections $u^T x$ would come out negative" },
      ],
      why: "The variance formula $\\hat{\\mathbb{V}}[f] = \\hat{\\mathbb{E}}[f^2]$ holds only when the mean is zero. For data far from the origin, $\\frac1n XX^T$ is dominated by $\\bar x \\bar x^T$, and its top eigenvector points from the origin to the cloud rather than along it. The matrix is symmetric, with orthogonal eigenvectors, either way.",
    },
    {
      stem: "The SVD of the centred $d \\times n$ data matrix is $X = U\\Sigma V^T$. How are the eigenvalues of $C = \\frac1n XX^T$ related to the singular values $\\sigma_j$?",
      choices: [
        { text: "$\\lambda_j = \\sigma_j^2 / n$", correct: true },
        { text: "$\\lambda_j = \\sigma_j / n$" },
        { text: "$\\lambda_j = \\sigma_j^2$" },
        { text: "$\\lambda_j = \\sqrt{\\sigma_j}$" },
      ],
      why: "$XX^T = U\\Sigma V^T V \\Sigma^T U^T = U \\Sigma\\Sigma^T U^T$, so $C = U \\big(\\Sigma\\Sigma^T / n\\big) U^T$: the left singular vectors are the eigenvectors of $C$, and each eigenvalue is a squared singular value divided by $n$.",
    },
    {
      stem: "A $1000 \\times 500$ grey picture is stored as its rank-50 SVD. What share of the original 500,000 numbers does that take?",
      choices: [
        { text: "$15.0\\%$", correct: true },
        { text: "$10.0\\%$" },
        { text: "$5.0\\%$" },
        { text: "$30.0\\%$" },
      ],
      why: "Rank 50 keeps 50 columns of $U$ (1000 numbers each), 50 rows of $V^T$ (500 each) and 50 singular values: $50 \\times (1000 + 500 + 1) = 75{,}050$, which is $15.0\\%$. $10\\%$ counts only $k/500$, $5\\%$ only $k/1000$.",
    },
    {
      stem: "Why are NMF's parts of faces easier to interpret than PCA's eigenfaces?",
      choices: [
        { text: "Its parts can only be added, so none cancels another", correct: true },
        { text: "Its parts are orthogonal, so each one is independent" },
        { text: "Its parts are eigenvectors, so each has a variance" },
        { text: "Its parts are learned from labels, so each has a name" },
      ],
      why: "With $W, Z \\ge 0$ every face is a sum of dictionary elements with non-negative weights, so an element has to look like a piece of a face: a nose, a pair of eyes. PCA's components are orthogonal eigenvectors with signed entries, and a face is built by adding some and subtracting others, which hides what each one is.",
    },
    {
      stem: "For which data matrix can NMF give an exact or near-exact factorization $X \\approx WZ$ with $W, Z \\ge 0$?",
      choices: [
        { text: "Word counts per document, all entries at least 0", correct: true },
        { text: "Centred measurements, with entries of either sign" },
        { text: "Any matrix, since the constraint is on $W$ and $Z$" },
        { text: "Only a square matrix, as for an eigendecomposition" },
      ],
      why: "A product of non-negative matrices has non-negative entries, so a matrix with negative entries cannot be matched there. Counts and pixel intensities fit; centred data, which PCA uses, do not. The matrix need not be square.",
    },
    {
      stem: "Projected onto $w$, class 1 has mean 3 and scatter $\\tilde s_1^2 = 2$, class 2 has mean 1 and scatter $\\tilde s_2^2 = 2$. What is Fisher's $J(w) = (\\tilde\\mu_1 - \\tilde\\mu_2)^2 / (\\tilde s_1^2 + \\tilde s_2^2)$?",
      choices: [
        { text: "$1$", correct: true },
        { text: "$0.5$" },
        { text: "$2$" },
        { text: "$4$" },
      ],
      why: "$J = (3 - 1)^2 / (2 + 2) = 4/4 = 1$. $0.5$ uses the gap without squaring it, $2$ is the gap alone, and $4$ is the squared gap before dividing by the scatter.",
    },
    {
      stem: "Why is the gap between projected class means, $\\lvert w^T(\\mu_1 - \\mu_2)\\rvert$, a poor criterion by itself?",
      choices: [
        { text: "It ignores how widely each class spreads along $w$", correct: true },
        { text: "It ignores which of the two classes has more points" },
        { text: "It is maximized by the PCA direction of the data" },
        { text: "It needs the class labels, which PCA does without" },
      ],
      why: "Two classes can have well-separated means and still overlap if each is wide along $w$. Fisher divides by the within-class scatter so that the chosen $w$ also keeps each class tight. The gap alone also grows without limit as $\\lVert w \\rVert$ grows, so it needs $\\lVert w \\rVert = 1$ to mean anything.",
    },
    {
      stem: "For two classes, which $w$ maximizes Fisher's criterion?",
      choices: [
        { text: "$w \\propto S_W^{-1}(\\mu_1 - \\mu_2)$", correct: true },
        { text: "$w \\propto (\\mu_1 - \\mu_2)$" },
        { text: "$w \\propto S_W(\\mu_1 - \\mu_2)$" },
        { text: "the top eigenvector of $C$" },
      ],
      why: "Setting the gradient of $J$ to zero gives $S_W w \\propto (\\mu_1 - \\mu_2)$, so $w \\propto S_W^{-1}(\\mu_1 - \\mu_2)$, with $S_W$ the summed within-class scatter matrix. The plain mean difference is the answer only when $S_W$ is a multiple of the identity, that is, when every class spreads equally in every direction.",
    },
    {
      stem: "Weight sharing in a convolutional network fights the curse of dimensionality. Which of the three remedies is it?",
      choices: [
        { text: "Building prior knowledge about images into the model", correct: true },
        { text: "Making the target function smoother across inputs" },
        { text: "Reducing the number of input dimensions to the model" },
        { text: "Collecting more examples to keep the bins well filled" },
      ],
      why: "A convolution assumes that the same local pattern matters wherever it appears, which is knowledge about images rather than something learned from data. It does not shrink the input: the network still sees every pixel.",
    },
  ],
});
