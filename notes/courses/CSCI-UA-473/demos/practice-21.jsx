import { mcq } from "@course";

/* Note 21 practice. Keyed to what is easiest to misread or most likely to be tested: the three
   properties of a distance and the one squared Euclidean distance breaks, the two k-means steps and
   their cost, why k-means stops and why it can stop badly, why L cannot choose K, what k-means
   cannot separate, the three linkages, reading and cutting a dendrogram, the bits behind the
   segmentation percentages, what hard assignments miss, and the Gaussian mixture part: contour
   axes from Sigma, the maximum-likelihood covariance, the posterior by Bayes' rule, Gaussian naive
   Bayes as a diagonal Sigma, the parameter count and why the mixture likelihood has no closed
   form. Every number was computed from the formulas in the note. */

export default mcq({
  questions: [
    {
      stem: "Take the squared Euclidean distance $D(A, B) = \\lVert A - B \\rVert^2$ on the points $0$, $1$ and $2$ of a line. Which property of a distance does it break?",
      choices: [
        { text: "The triangle inequality, $D(A, C) \\le D(A, B) + D(B, C)$", correct: true },
        { text: "Symmetry, $D(A, B) = D(B, A)$" },
        { text: "$D(A, B) = 0$ only when $A = B$" },
        { text: "None of them; it is a proper distance" },
      ],
      why: "$D(0, 2) = 4$ but $D(0, 1) + D(1, 2) = 1 + 1 = 2$, so $D(0, 2) > D(0, 1) + D(1, 2)$. Squaring keeps symmetry and positivity. k-means uses it anyway, because the mean minimizes a sum of squared distances.",
    },
    {
      stem: "After the assignment step, a cluster holds the points $(1, 2)$, $(3, 4)$ and $(5, 0)$. Where does the update step put its centre?",
      choices: [
        { text: "$(3, 2)$", correct: true },
        { text: "$(3, 3)$" },
        { text: "$(9, 6)$" },
        { text: "$(3, 4)$" },
      ],
      why: "Setting $\\partial L / \\partial \\mu_k = 0$ gives the mean of the cluster's points: $((1 + 3 + 5)/3, (2 + 4 + 0)/3) = (3, 2)$. $(9, 6)$ is the sum without dividing by 3, and $(3, 4)$ is the middle point, not the mean.",
    },
    {
      stem: "One-dimensional points $0, 2, 4, 10$ and centres $\\mu_1 = 2$, $\\mu_2 = 10$. After the assignment step, what is $L = \\sum_n \\sum_k r_{n,k} \\lVert x_n - \\mu_k \\rVert^2$?",
      choices: [
        { text: "$8$", correct: true },
        { text: "$4$" },
        { text: "$40$" },
        { text: "$72$" },
      ],
      why: "$0, 2, 4$ go to $\\mu_1 = 2$ and $10$ to $\\mu_2$, so $L = 4 + 0 + 4 + 0 = 8$. $4$ forgets to square, $40$ sends $4$ to $\\mu_2$ ($4 + 0 + 36 + 0$), and $72$ puts every point in one cluster around $\\mu_1$.",
    },
    {
      stem: "With $N = 10{,}000$ points and $K = 5$ centres, how many point-to-centre distances does one assignment step compute?",
      choices: [
        { text: "$50{,}000$", correct: true },
        { text: "$10{,}000$" },
        { text: "$10^8$" },
        { text: "$2{,}000$" },
      ],
      why: "Every point is compared with every centre, $KN = 5 \\times 10{,}000$, which is the $O(KN)$ cost of step 1. $10^8$ would be all pairs of points, the cost of a full distance matrix that k-means never builds.",
    },
    {
      stem: "Why is k-means guaranteed to stop after finitely many iterations?",
      choices: [
        { text: "Neither step raises $L$, and assignments are finite", correct: true },
        { text: "The centres move by a shrinking step size each time" },
        { text: "Each iteration halves the distance to the global minimum" },
        { text: "It stops after $K$ iterations, one for each centre" },
      ],
      why: "Step 1 picks the best $r_{n,k}$ for fixed centres and step 2 the best centres for fixed $r_{n,k}$, so $L$ never goes up. There are at most $K^N$ assignments, and an assignment that lowered $L$ cannot come back, so the run ends. Nothing promises the end is the global minimum.",
    },
    {
      stem: "Two runs of k-means with the same $K$ on the same data end with $L = 65.5$ and $L = 262.3$. What should you do?",
      choices: [
        { text: "Run from several starts and keep the lowest $L$", correct: true },
        { text: "Keep running the second until its $L$ also drops" },
        { text: "Average the two runs' centres to get a better start" },
        { text: "Use the larger $L$, since it fits the data less tightly" },
      ],
      why: "The second run stopped in a local minimum: no assignment changes, so more iterations leave it where it is. Restarting from different centres and keeping the run with the smallest $L$ is the standard fix.",
    },
    {
      stem: "Why can $L$ not be used to choose the number of clusters $K$?",
      choices: [
        { text: "Its best value only falls as $K$ grows, to $0$ at $K = N$", correct: true },
        { text: "It is not defined when $K$ is larger than the dimension $d$" },
        { text: "It is lowest at $K = 2$ for every data set" },
        { text: "It depends on the start, so it carries no information" },
      ],
      why: "With one more centre, the old solution plus a centre on any point is at least as good, so the best $L$ never rises with $K$, and $K = N$ puts a centre on every point for $L = 0$. Picking the smallest $L$ always picks the largest $K$.",
    },
    {
      stem: "Points lie in a small disc at the origin and in a ring of radius 3 around it. Why does k-means with $K = 2$ on $(x, y)$ never separate the disc from the ring?",
      choices: [
        { text: "Its two clusters are always split by a straight line", correct: true },
        { text: "The disc has fewer points, so its centre is never chosen" },
        { text: "The ring's mean is at the origin, which ends the run at once" },
        { text: "Squared distances are too large for points on the ring" },
      ],
      why: "Each point goes to the nearer of two centres, and the points nearer $\\mu_1$ than $\\mu_2$ form a half-plane. No line has the disc on one side and the whole ring on the other. On (radius, angle) features the two groups differ in radius and k-means separates them.",
    },
    {
      stem: "Clusters $A = \\{0, 1\\}$ and $B = \\{3, 9\\}$ lie on a line. What is their distance under complete linkage?",
      choices: [
        { text: "$9$", correct: true },
        { text: "$2$" },
        { text: "$5.5$" },
        { text: "$8$" },
      ],
      why: "Complete linkage takes the farthest pair across the clusters, $0$ and $9$. The closest pair, $1$ and $3$, gives the single-link distance $2$, and the mean of the four cross distances $3, 9, 2, 8$ gives the average-link distance $5.5$.",
    },
    {
      stem: "On two blobs joined by a thin bridge of points, which linkage is most likely to merge everything through the bridge before splitting the blobs?",
      choices: [
        { text: "Single linkage", correct: true },
        { text: "Complete linkage" },
        { text: "Average linkage" },
        { text: "All three equally" },
      ],
      why: "Single linkage only needs one close pair, so each bridge point links the next and the two blobs join at a small height: chaining. Its dendrogram is unbalanced, and cutting it at two clusters splits off a stray point. Complete and average linkage look at every pair and keep the blobs apart.",
    },
    {
      stem: "In a dendrogram, leaves C and D sit side by side, while B sits two leaves away from C. What does that say about the distances between the points?",
      choices: [
        { text: "Nothing; only the height where branches join does", correct: true },
        { text: "C is closer to D than to B, as the order shows" },
        { text: "B is farther from C than any pair of adjacent leaves" },
        { text: "C and D were the first pair of points to merge" },
      ],
      why: "Leaf order is fixed by how the tree is drawn, and each subtree can be flipped without changing the clustering. Closeness is read from the height of the merge that first joins two leaves, and even that height is a distance between clusters, not between the two points.",
    },
    {
      stem: "An image stores 24 bits per pixel. After k-means with $K = 10$ on the pixel colours, each pixel stores only the index of its centre. Ignoring the 10 centre colours, about what share of the original size remains?",
      choices: [
        { text: "$17\\%$", correct: true },
        { text: "$42\\%$" },
        { text: "$10\\%$" },
        { text: "$4\\%$" },
      ],
      why: "An index into 10 centres needs $\\lceil \\log_2 10 \\rceil = 4$ bits, and $4/24 \\approx 17\\%$. $K = 2$ needs 1 bit ($4\\%$) and $K = 3$ needs 2 bits ($8\\%$). $10\\%$ is $K$ divided by 100, and $42\\%$ is $10/24$.",
    },
    {
      stem: "Which situation do hard assignments, one cluster per point, handle worst?",
      choices: [
        { text: "A narrow cluster sitting inside a wide one", correct: true },
        { text: "Three round clusters of equal size, far apart" },
        { text: "Two clusters that differ only in their mean" },
        { text: "A data set with many more points than clusters" },
      ],
      why: "Points in the overlap could belong to either cluster, and a wider cluster reaches farther than its distance to the centre suggests. Probabilistic clustering gives each point a share of every cluster and lets clusters have different widths, which leads to Gaussian mixture models.",
    },
    {
      stem: "A two-dimensional Gaussian has $\\Sigma = \\begin{pmatrix} 4 & 0 \\\\ 0 & 1 \\end{pmatrix}$. On the contour where $(x - \\mu)^\\top \\Sigma^{-1} (x - \\mu) = 1$, how long are the ellipse's semi-axes?",
      choices: [
        { text: "4 along $x_1$ and 1 along $x_2$" },
        { text: "2 along $x_1$ and 1 along $x_2$", correct: true },
        { text: "1/2 along $x_1$ and 1 along $x_2$" },
        { text: "1 along $x_1$ and 2 along $x_2$" },
      ],
      why: "The quadratic form is $x_1^2 / 4 + x_2^2 / 1$ (taking $\\mu = 0$), which equals 1 at $x_1 = \\pm 2$ and at $x_2 = \\pm 1$. The semi-axes are $\\lambda_i^{1/2}$, the standard deviations, not the variances, so 4 is wrong; 1/2 comes from inverting instead of taking the root, and 1 along $x_1$ with 2 along $x_2$ swaps the axes.",
    },
    {
      stem: "The points $(0, 0)$, $(2, 0)$ and $(1, 3)$ are fitted by one Gaussian by maximum likelihood. What is $\\Sigma_{ML}$?",
      choices: [
        { text: "$\\begin{pmatrix} 1 & 0 \\\\ 0 & 3 \\end{pmatrix}$" },
        { text: "$\\begin{pmatrix} 2 & 0 \\\\ 0 & 6 \\end{pmatrix}$" },
        { text: "$\\begin{pmatrix} 2/3 & 0 \\\\ 0 & 2 \\end{pmatrix}$", correct: true },
        { text: "$\\begin{pmatrix} 2/3 & 2/3 \\\\ 2/3 & 2 \\end{pmatrix}$" },
      ],
      why: "$\\mu_{ML} = (1, 1)$, and the deviations are $(-1, -1)$, $(1, -1)$ and $(0, 2)$. The sums of their products are $2$ for $x_1 x_1$, $0$ for $x_1 x_2$ and $6$ for $x_2 x_2$; dividing by $N = 3$ gives the answer. Dividing by $N - 1 = 2$ gives $\\operatorname{diag}(1, 3)$, not dividing gives $\\operatorname{diag}(2, 6)$, and the off-diagonal entry is $(1 - 1 + 0)/3 = 0$.",
    },
    {
      stem: "A mixture has $\\pi_1 = 0.2$ and $\\pi_2 = 0.8$. At a point $x$ the component densities are $\\mathcal{N}(x \\mid \\mu_1, \\Sigma_1) = 0.5$ and $\\mathcal{N}(x \\mid \\mu_2, \\Sigma_2) = 0.1$. What is $P(y = 1 \\mid x)$?",
      choices: [
        { text: "$0.83$" },
        { text: "$0.20$" },
        { text: "$0.44$" },
        { text: "$0.56$", correct: true },
      ],
      why: "Bayes' rule: $0.2 \\cdot 0.5 / (0.2 \\cdot 0.5 + 0.8 \\cdot 0.1) = 0.10 / 0.18 \\approx 0.56$. Ignoring the mixing coefficients gives $0.5 / 0.6 \\approx 0.83$, the prior alone is $0.20$, and $0.44$ is $P(y = 2 \\mid x)$.",
    },
    {
      stem: "Gaussian naive Bayes models each class with a Gaussian. Which covariance matrix does it assume for every class?",
      choices: [
        { text: "A diagonal matrix, one variance per feature", correct: true },
        { text: "The identity matrix, equal variances" },
        { text: "Any symmetric positive semidefinite matrix" },
        { text: "One full matrix shared by all classes" },
      ],
      why: "Naive Bayes assumes the features are independent given the class, which for a Gaussian means a diagonal covariance: contours are ellipses along the axes, with a separate variance per feature. The identity also forces equal variances, and a full matrix allows correlated features, which the naive assumption rules out.",
    },
    {
      stem: "A Gaussian mixture in $d = 2$ dimensions has $K = 3$ components, each with its own full covariance matrix. How many free parameters does it have?",
      choices: [
        { text: "$18$" },
        { text: "$17$", correct: true },
        { text: "$20$" },
        { text: "$14$" },
      ],
      why: "Mixing coefficients: 2, since the three sum to 1. Means: $3 \\times 2 = 6$. Covariances: a symmetric $2 \\times 2$ matrix has 3 free entries, so $3 \\times 3 = 9$. Total $17$. $18$ counts all three weights, $20$ counts all four covariance entries, and $14$ is the count for diagonal covariances.",
    },
    {
      stem: "Setting the gradient of $\\ln p(D)$ to zero gives the mean in closed form for one Gaussian but not for a mixture. Why?",
      choices: [
        { text: "The mixing weights must add up to exactly one" },
        { text: "The log sits outside a sum over the components", correct: true },
        { text: "A mixture's covariance matrices cannot be inverted" },
        { text: "The Gaussian density has no gradient at its mean" },
      ],
      why: "$\\ln p(D) = \\sum_n \\ln \\sum_k \\pi_k \\mathcal{N}(x_n \\mid \\mu_k, \\Sigma_k)$, and the log of a sum does not split into separate terms. The gradient for $\\mu_k$ weights each point by its posterior, which depends on all the parameters at once. With the components known the log would apply to one term per point and each Gaussian could be fitted alone. The constraint on the weights is easy to handle, the covariances are invertible, and the density is smooth.",
    },
  ],
});
