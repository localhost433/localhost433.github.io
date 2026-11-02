import { mcq } from "@course";

/* Note 12 practice. Keyed to the places the deck and Rudin's notes are easiest to
   misread: the PSD test, a distance that is not a kernel, the size of slide 14's feature
   map, what a tiny Gaussian width does, Gaussian vs RBF on slide 15, the bias without w,
   what the representer theorem promises, the tanh kernel, differences of kernels, and
   the cost the trick saves. */

export default mcq({
  questions: [
    {
      stem: "Which condition makes a symmetric function $k(x, z)$ a valid kernel?",
      choices: [
        { text: "Every Gram matrix it produces is positive semidefinite", correct: true },
        { text: "Every Gram matrix it produces has only positive entries" },
        { text: "Every Gram matrix it produces is invertible" },
        { text: "Every Gram matrix it produces has ones on its diagonal" },
      ],
      why: "If $k(x, z) = \\Phi(x)^{\\mathsf T}\\Phi(z)$, then $c^{\\mathsf T}Kc = \\lVert \\sum_i c_i\\Phi(x^i)\\rVert^2 \\ge 0$ for every $c$, so $K$ is PSD. Conversely, a PSD Gram matrix factors as $V\\Lambda V^{\\mathsf T}$ with $\\lambda_t \\ge 0$, which gives a feature map. Positive entries are neither needed nor enough, a Gram matrix can be singular (repeat a point), and only kernels like the Gaussian have $k(x, x) = 1$.",
    },
    {
      stem: "Which of these is **not** a valid kernel on $\\mathbb R^m$?",
      choices: [
        { text: "$k(x, z) = \\lVert x - z\\rVert^2$", correct: true },
        { text: "$k(x, z) = (x^{\\mathsf T}z + 1)^2$" },
        { text: "$k(x, z) = e^{-\\lVert x - z\\rVert^2/2}$" },
        { text: "$k(x, z) = 3x^{\\mathsf T}z + (x^{\\mathsf T}z)^2$" },
      ],
      why: "For two distinct points with $D = \\lVert x - z\\rVert^2$, the squared distance gives $K = \\begin{bmatrix} 0 & D \\\\ D & 0 \\end{bmatrix}$, and $c = (1, -1)$ makes $c^{\\mathsf T}Kc = -2D < 0$. The others are built by the closure rules: the polynomial kernel, the Gaussian, and a non-negative combination of the linear kernel and its square.",
    },
    {
      stem: "The lecture writes $(1 + x^{\\mathsf T}z)^2$ for $x, z \\in \\mathbb R^2$ as $\\Phi(x)^{\\mathsf T}\\Phi(z)$. How many coordinates does $\\Phi$ have?",
      choices: [
        { text: "6", correct: true },
        { text: "3" },
        { text: "4" },
        { text: "9" },
      ],
      why: "$\\Phi(x) = (1, x_1^2, \\sqrt2\\,x_1x_2, x_2^2, \\sqrt2\\,x_1, \\sqrt2\\,x_2)$: one coordinate per monomial of degree at most 2 in two variables, $\\binom{2+2}{2} = 6$. Three is the degree-2 part alone, the map for $(x^{\\mathsf T}z)^2$; 4 is Rudin's map that lists $x_1x_2$ and $x_2x_1$ separately, and 9 is his version for three input dimensions.",
    },
    {
      stem: "You train a Gaussian-kernel SVM with a very small width $\\sigma$. What do you expect?",
      choices: [
        { text: "Zero training error, nearly every point a support vector, high test error", correct: true },
        { text: "High training error, few support vectors, a boundary close to a straight line" },
        { text: "Zero training error, few support vectors, the lowest test error of any width" },
        { text: "The same boundary as any other width, since $\\sigma$ only rescales $\\alpha$" },
      ],
      why: "As $\\sigma \\to 0$, $k(x^i, x^j) \\to 0$ for distinct points, the Gram matrix approaches the identity, and $g$ becomes a spike at each training point. Every training point is fit, nearly all become support vectors, and new points far from every spike get $g \\approx b$. In the demo, $\\sigma = 0.1$ on the rings gives 0% training error, 72 of 80 support vectors and 15.8% test error. A boundary close to a line is the large-$\\sigma$ end.",
    },
    {
      stem: "The lecture lists a Gaussian kernel $\\exp(-\\lVert x - x'\\rVert^2/2\\sigma^2)$ and an RBF kernel $\\exp(-\\gamma\\lVert x - x'\\rVert^2)$. How are they related?",
      choices: [
        { text: "They are the same kernel, with $\\gamma = 1/(2\\sigma^2)$", correct: true },
        { text: "They are the same kernel, with $\\gamma = 2\\sigma^2$" },
        { text: "RBF is the Gaussian with its normalizing constant restored" },
        { text: "RBF is the limit of the Gaussian as $\\sigma \\to \\infty$" },
      ],
      why: "Match the exponents: $\\gamma\\lVert x - x'\\rVert^2 = \\lVert x - x'\\rVert^2/2\\sigma^2$ gives $\\gamma = 1/(2\\sigma^2)$. A large $\\gamma$ is a narrow bump. Kernels need no normalizing constant, since scaling a kernel by a positive number keeps it a kernel. Rudin's notes use $\\sigma^2$ without the 2, so the same $\\sigma$ is a different width there.",
    },
    {
      stem: "With a Gaussian kernel, $w^\\ast$ lives in an infinite-dimensional feature space. How do you get the bias $b^\\ast$?",
      choices: [
        { text: "$b^\\ast = y^s - \\sum_i \\alpha_i^\\ast y^i k(x^i, x^s)$ at a margin support vector $s$", correct: true },
        { text: "$b^\\ast = y^s - w^{\\ast\\mathsf T}x^s$ at any training point $s$, after computing $w^\\ast$" },
        { text: "$b^\\ast = 0$, since the Gaussian kernel already contains a constant feature" },
        { text: "$b^\\ast = \\sum_i \\alpha_i^\\ast y^i$, which is the bias term of the dual" },
      ],
      why: "A support vector with $0 < \\alpha_s < C$ lies on the margin, $y^s g(x^s) = 1$, and $g(x^s) = \\sum_i \\alpha_i^\\ast y^i k(x^i, x^s) + b^\\ast$. Solve for $b^\\ast$ using $1/y^s = y^s$. Forming $w^\\ast$ is impossible here, and the point must be on the margin, not any training point. $\\sum_i \\alpha_i^\\ast y^i$ is 0 by the dual's constraint.",
    },
    {
      stem: "Rudin's representer theorem minimizes $\\sum_i \\ell(f(x^i), y^i) + \\Omega(\\lVert f\\rVert^2)$ over an RKHS. What does it guarantee about a minimizer $f^\\ast$?",
      choices: [
        { text: "It is a combination of $k(x^i, \\cdot)$ over the training points", correct: true },
        { text: "It is a combination of $k(x^i, \\cdot)$ over the support vectors" },
        { text: "It is a combination of the Mercer eigenfunctions $\\psi_j$" },
        { text: "It is a linear function $w^{\\mathsf T}x + b$ of the input" },
      ],
      why: "Split $f$ into a part in the span of the $k(x^i, \\cdot)$ and a perpendicular part. By the reproducing property the perpendicular part is 0 at every training point, so the loss ignores it while the penalty only grows with it: the minimizer drops it. That holds for any loss, so the theorem says training points, not support vectors; for the hinge loss many of the $\\alpha_i$ then happen to be 0.",
    },
    {
      stem: "The lecture lists $k(x, x') = \\tanh(\\alpha x^{\\mathsf T}x' + b)$. Take $b = -1$. Why is it not a valid kernel?",
      choices: [
        { text: "$k(0, 0) = \\tanh(-1) < 0$, and a kernel needs $k(x, x) \\ge 0$", correct: true },
        { text: "$\\tanh$ is bounded, and a kernel must grow with $x^{\\mathsf T}x'$" },
        { text: "$\\tanh$ is odd, and a kernel must be an even function" },
        { text: "It is valid; the lecture lists only valid kernels" },
      ],
      why: "The Gram matrix of the single point $x = 0$ is the $1 \\times 1$ matrix $[\\tanh(b)]$, and $\\tanh(-1) \\approx -0.76$, so it is not PSD. $k(x, x) = \\lVert\\Phi(x)\\rVert^2$ can never be negative. Boundedness is fine (the Gaussian is bounded), and nothing requires a kernel to be even in its argument. The tanh kernel is used in practice but is PSD only for some $\\alpha$ and $b$.",
    },
    {
      stem: "$k_1$ and $k_2$ are kernels. Which of these is guaranteed to be a kernel?",
      choices: [
        { text: "$k_1(x, z)\\,k_2(x, z)$", correct: true },
        { text: "$k_1(x, z) - k_2(x, z)$" },
        { text: "$k_1(x, z) / k_2(x, z)$" },
        { text: "$-k_1(x, z)$" },
      ],
      why: "The elementwise product of PSD matrices is PSD (the Schur product theorem), so products of kernels are kernels; that is how the Gaussian is built. Only non-negative combinations are safe. $k_1 - k_2$ fails with $k_2 = 2k_1$, $-k_1$ fails whenever $k_1(x, x) > 0$, and ratios are not covered by any closure rule.",
    },
    {
      stem: "For $x, z \\in \\mathbb R^{100}$, $(x^{\\mathsf T}z + 1)^3 = \\Phi(x)^{\\mathsf T}\\Phi(z)$ with $\\Phi$ of dimension $\\binom{103}{3} = 176{,}851$. What does computing it through the kernel cost?",
      choices: [
        { text: "About 100 multiplications, an addition and a cube", correct: true },
        { text: "About 176,851 multiplications, one per feature" },
        { text: "About $100^3$ multiplications, one per cubic term" },
        { text: "Nothing at training time; it is cached once per point" },
      ],
      why: "The kernel needs only $x^{\\mathsf T}z$ (100 multiplications), then $+1$ and a cube. Forming $\\Phi$ and taking its dot product costs 176,851 multiplications, for each of the $N^2$ Gram-matrix entries. Kernel values depend on pairs of points, so they cannot be cached per point.",
    },
  ],
});
