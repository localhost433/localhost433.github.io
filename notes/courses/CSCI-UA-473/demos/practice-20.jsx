import { mcq } from "@course";

/* Note 20 practice. Keyed to what is easiest to misread or most likely to be tested: the stress
   formula and what leaves it unchanged, local minima, what MDS needs and why it does not scale, perplexity as an
   effective number of neighbours and how sigma_i follows density, the direction of SNE's KL cost,
   the start from PCA, the crowding problem and t-SNE's one change of kernel, what a t-SNE plot can
   and cannot say, linear autoencoders as PCA, bottleneck sizes and pre-training. Every number was
   computed from the formulas in the note. */

export default mcq({
  questions: [
    {
      stem: "Three objects have target dissimilarities $d_{12} = 3$, $d_{13} = 4$, $d_{23} = 5$. An MDS layout places them at distances $3$, $4$ and $4$. What is its stress, $\\sum_{i \\ne j} (d_{ij} - \\hat d_{ij})^2 / \\sum_{i \\ne j} d_{ij}^2$?",
      choices: [
        { text: "$0.02$", correct: true },
        { text: "$0.04$" },
        { text: "$0.20$" },
        { text: "$0.14$" },
      ],
      why: "Only the third pair is off, by 1. Summing over ordered pairs counts every pair twice in both sums, so the factor cancels: $1/(9 + 16 + 25) = 1/50 = 0.02$. $0.04$ counts the error twice but the distances once; $0.20$ divides by the largest distance, 5; $0.14$ is the square root of the answer.",
    },
    {
      stem: "Which change to a finished MDS layout always leaves its stress unchanged?",
      choices: [
        { text: "Mirroring the whole layout in a line", correct: true },
        { text: "Doubling every point's coordinates" },
        { text: "Swapping the positions of two points" },
        { text: "Moving one point to the layout's centre" },
      ],
      why: "The stress depends only on the distances $\\hat d_{ij}$, and a reflection, a rotation or a shift of the whole layout keeps every distance. Doubling the coordinates doubles every $\\hat d_{ij}$; swapping two points or moving one changes the distances to the others.",
    },
    {
      stem: "Two runs of MDS on the same table of city distances end with stress $0.009$ and $0.00001$. What explains the difference?",
      choices: [
        { text: "The first run stopped in a local minimum", correct: true },
        { text: "The first run needed more iterations to finish" },
        { text: "The first map is a mirror image of the second" },
        { text: "The distances changed between the two runs" },
      ],
      why: "Every step lowers the stress, so a run can settle in a layout that no small move improves, with a few cities in the wrong place; running it longer leaves it there. A mirror image has exactly the same stress, and the distances are fixed. MDS is therefore run from several starts, keeping the lowest stress.",
    },
    {
      stem: "What does MDS need as input?",
      choices: [
        { text: "A dissimilarity for every pair of objects", correct: true },
        { text: "A feature vector in $\\mathbb{R}^d$ for every object" },
        { text: "A class label for at least some of the objects" },
        { text: "A distance that obeys the triangle inequality" },
      ],
      why: "MDS works from the matrix of $d_{ij}$ alone and never looks at the objects themselves, which need not be vectors. The dissimilarities may come from judgments or measurements that are not a proper metric, triangle inequality included.",
    },
    {
      stem: "How many dissimilarities does the full MDS matrix hold for $N = 10{,}000$ points?",
      choices: [
        { text: "$10^8$", correct: true },
        { text: "$10^4$" },
        { text: "$2 \\times 10^4$" },
        { text: "$10^{12}$" },
      ],
      why: "$M$ is $N \\times N$, so $10^4 \\times 10^4 = 10^8$ entries, and every step of the iteration touches them all. The quadratic growth is why MDS works only for small data sets.",
    },
    {
      stem: "Point $i$'s neighbour distribution $P_{\\cdot|i}$ spreads evenly over 16 points and is zero elsewhere. What is its perplexity?",
      choices: [
        { text: "$16$", correct: true },
        { text: "$4$" },
        { text: "$1/16$" },
        { text: "$8$" },
      ],
      why: "The entropy is $H = -\\sum 16 \\cdot \\tfrac1{16} \\log_2 \\tfrac1{16} = 4$ bits, and the perplexity is $2^H = 16$: for an even spread, perplexity counts the neighbours. $4$ is the entropy itself.",
    },
    {
      stem: "All points share a perplexity of 30. How does $\\sigma_i$ for a point in a dense region compare with $\\sigma_i$ for a point in a sparse one?",
      choices: [
        { text: "It is smaller, since close neighbours are many", correct: true },
        { text: "It is larger, since it must cover more points" },
        { text: "It is the same, since perplexity fixes $\\sigma_i$" },
        { text: "It is undefined until the layout is computed" },
      ],
      why: "A common perplexity asks every point for about 30 effective neighbours. In a dense region 30 points sit close by, so a narrow Gaussian reaches them; in a sparse region the Gaussian must widen. The $\\sigma_i$ are found by binary search before any layout exists.",
    },
    {
      stem: "SNE minimizes $\\sum_i \\sum_j P_{j|i} \\log (P_{j|i} / Q_{j|i})$. Which mistake in the layout costs the most?",
      choices: [
        { text: "Placing two close neighbours far apart", correct: true },
        { text: "Placing two distant points close together" },
        { text: "Turning the whole layout by a right angle" },
        { text: "Placing two clusters farther apart than needed" },
      ],
      why: "Close neighbours have a large $P_{j|i}$; far apart in the layout, $Q_{j|i}$ is small and the term $P \\log(P/Q)$ is large. Distant points have a tiny $P_{j|i}$, so their term stays small whatever $Q_{j|i}$ is. That asymmetry is why SNE keeps local structure. A rotation changes no distance at all.",
    },
    {
      stem: "Where should the low-dimensional points $z_i$ of SNE or t-SNE start, by the usual recommendation?",
      choices: [
        { text: "At the PCA projection of the data", correct: true },
        { text: "At random, so no structure is imposed" },
        { text: "All at the origin, so none is favoured" },
        { text: "At the first $p$ coordinates of each $x_i$" },
      ],
      why: "From a random start SNE is unlikely to preserve the global arrangement of the data, since its cost barely cares about large distances. Starting from PCA hands it that arrangement. Starting all points at one spot gives every pair the same $Q$ and no gradient to separate them.",
    },
    {
      stem: "At most how many points can all be at the same distance from one another in $\\mathbb{R}^3$?",
      choices: [
        { text: "$4$", correct: true },
        { text: "$3$" },
        { text: "$6$" },
        { text: "$8$" },
      ],
      why: "In $\\mathbb{R}^p$ the answer is $p + 1$, the corners of a regular simplex: a triangle in the plane, a tetrahedron in three dimensions. High-dimensional data can give a point many equally close neighbours that a two-dimensional layout cannot show, which is the crowding problem.",
    },
    {
      stem: "What does t-SNE change, compared with SNE, to fight the crowding problem?",
      choices: [
        { text: "A Student-t replaces the Gaussian in the layout only", correct: true },
        { text: "A Student-t replaces the Gaussian in both spaces" },
        { text: "A Student-t replaces the Gaussian in the data only" },
        { text: "A smaller perplexity is given to every point" },
      ],
      why: "The input probabilities stay Gaussian; only $q_{ij} \\propto (1 + \\lVert z_i - z_j \\rVert^2)^{-1}$ changes. Its heavy tails let moderately distant pairs sit much farther apart in the layout, which opens gaps between clusters.",
    },
    {
      stem: "In a t-SNE plot, clusters A and B are far apart and cluster C looks twice as large as A. What can be concluded?",
      choices: [
        { text: "Little: gaps and sizes between clusters are unreliable", correct: true },
        { text: "A and B are the two most different groups in the data" },
        { text: "C holds roughly twice as many points as cluster A does" },
        { text: "C has twice the spread of A in the original space" },
      ],
      why: "t-SNE preserves who is near whom, not distances between clusters or their sizes, and changing the perplexity can change both a great deal. A t-SNE plot shows which points group together; it does not measure how far apart the groups are.",
    },
    {
      stem: "A new data point arrives after a t-SNE embedding has been computed. How is it placed in the plot?",
      choices: [
        { text: "By rerunning t-SNE with the new point included", correct: true },
        { text: "By multiplying it with the learned projection matrix" },
        { text: "By passing it through the learned encoder network" },
        { text: "By projecting it onto the two top eigenvectors" },
      ],
      why: "t-SNE learns positions for the given points, not a function, so there is nothing to apply to a new input. PCA has a matrix and an autoencoder has an encoder; both map new points in one step.",
    },
    {
      stem: "An autoencoder without non-linearities, $\\hat x = W_2 W_1 x$ with a bottleneck of $p$ units, is trained on centred data to minimize $\\lVert x - \\hat x \\rVert^2$. What do the columns of $W_2$ span at the optimum?",
      choices: [
        { text: "The top $p$ eigenvectors of the covariance", correct: true },
        { text: "The bottom $p$ eigenvectors of the covariance" },
        { text: "A random subspace that depends on the start" },
        { text: "The span of the $p$ largest data points" },
      ],
      why: "The loss is PCA's reconstruction error for a rank-$p$ linear map, so the best map projects onto the principal subspace. The columns of $W_2$ need not be the eigenvectors themselves, since $W_2 A$ and $A^{-1} W_1$ give the same product for any invertible $A$, but they span the same subspace.",
    },
    {
      stem: "An autoencoder squeezes $28 \\times 28$ images through a bottleneck of 32 units. How many times fewer numbers describe each image?",
      choices: [
        { text: "$24.5$", correct: true },
        { text: "$752$" },
        { text: "$0.04$" },
        { text: "$28$" },
      ],
      why: "$28 \\times 28 = 784$ pixels become 32 code values: $784 / 32 = 24.5$. $752$ is the difference rather than the ratio, $0.04$ its reciprocal, and $28$ the side of the image.",
    },
    {
      stem: "A network is pre-trained as an autoencoder on many unlabelled X-rays, then trained on a few labelled ones. Which part carries over to the second stage?",
      choices: [
        { text: "The encoder, with a classifier put on top of it", correct: true },
        { text: "The decoder, with a classifier put in front of it" },
        { text: "Both halves, with the labels fed to the bottleneck" },
        { text: "Neither, only the reconstruction error is reused" },
      ],
      why: "The decoder is thrown away. The encoder keeps its pre-trained weights, whose features already carry enough information to reconstruct the images, and the whole model with a classifier on top is trained again on the labelled set.",
    },
  ],
});
