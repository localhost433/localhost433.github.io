import { mcq } from "@course";

/* Note 15 practice. Keyed to what the lecture is easiest to misread or most likely to
   test: the shapes of sequence problems, why the weights are shared, counting an Elman
   network's weights, the unrolled network as a feed-forward one, the order of the
   backward pass, how a shared weight's gradient is collected, the size of a long-range
   gradient, and what tanh does to it. Every number was computed in Python (see the
   note's report). */

export default mcq({
  questions: [
    {
      stem: "A vocabulary of $20{,}000$ words is one-hot coded. Why not feed each word's index, a number from 1 to $20{,}000$, as the input instead?",
      choices: [
        { text: "The index makes words look ordered and alike by their place in a list", correct: true },
        { text: "A single number cannot be multiplied by a weight inside a network" },
        { text: "The index takes more memory per word than the one-hot vector does" },
        { text: "One-hot vectors put similar words close together, which helps" },
      ],
      why: "An index says word 2 lies between words 1 and 3 and that word 3 is three times word 1, structure that comes from the list and not from the words. One-hot vectors are all $\\sqrt{2}$ apart, so they place **no** pair closer than another; putting similar words close together is what a learned embedding can do. A number can be weighted like any input, and one number is far smaller than a vector of $20{,}000$ entries.",
    },
    {
      stem: "A softmax output receives the scores $(1, 3, 0)$, giving $(0.114, 0.844, 0.042)$. What happens if every score is doubled, to $(2, 6, 0)$?",
      choices: [
        { text: "The largest probability grows and the others shrink toward 0", correct: true },
        { text: "Nothing changes, since the softmax ignores rescaling the scores" },
        { text: "Each probability doubles and is then rescaled, so nothing moves" },
        { text: "They move toward uniform, since the exponential saturates" },
      ],
      why: "The new probabilities are $(0.018, 0.980, 0.002)$: doubling widens the gaps between scores, and only the gaps matter, so the distribution sharpens. The softmax ignores **adding** a constant to every score, not multiplying by one. The exponential does not saturate; it grows faster as the score grows.",
    },
    {
      stem: "Which task is a **many to one** sequence problem?",
      choices: [
        { text: "Deciding if a review of any length is positive or negative", correct: true },
        { text: "Writing a caption of any length for a single input image" },
        { text: "Labelling each frame of a video with what happens in that frame" },
        { text: "Translating a French sentence into an English one of another length" },
      ],
      why: "A review is a sequence of words and the sentiment is **one label** for all of it. Captioning is one to many (one image in, a sentence out), per-frame labelling is many to many with one output per input, and translation is many to many with the output produced after the input, at a length of its own.",
    },
    {
      stem: "An Elman language model has a vocabulary of $5{,}000$ words, one-hot inputs and outputs of that length, and a state of $M = 50$ units. Leaving out biases, how many weights does it use on a 5-word sentence?",
      choices: [
        { text: "502,500", correct: true },
        { text: "2,512,500" },
        { text: "252,500" },
        { text: "500,000" },
      ],
      why: "$W_{xh}$ is $50 \\times 5{,}000$, $W_{hh}$ is $50 \\times 50$ and $W_{hy}$ is $5{,}000 \\times 50$: $250{,}000 + 2{,}500 + 250{,}000 = 502{,}500$. The weights are **shared across steps**, so the sentence length does not enter; $2{,}512{,}500$ counts a separate copy per word. $252{,}500$ forgets $W_{hy}$, and $500{,}000$ forgets the recurrent matrix $W_{hh}$.",
    },
    {
      stem: "What does sharing $W_1$ and $W_2$ across time steps buy over an MLP that reads a review padded to 200 words?",
      choices: [
        { text: "What is learned at one position is used at every position, any length", correct: true },
        { text: "Each position gets weights of its own, so it can specialize to its word" },
        { text: "The network sees the whole review at once, so it ignores the word order" },
        { text: "The gradient at each step is the same, so training cannot diverge" },
      ],
      why: "With one set of weights for every step, a pattern such as the word \"terrible\" is handled the same way wherever it appears, and a review of any length is processed by the same function. Separate weights per position are the padded MLP's weakness. An RNN reads the words **in order**, one per step, and shared weights are exactly what makes its long-range gradients vanish or explode.",
    },
    {
      stem: "An RNN is unrolled over a 50-word sentence. What is the unrolled network?",
      choices: [
        { text: "A feed-forward net of 50 hidden layers that all share the same weights", correct: true },
        { text: "A network with a cycle, which backpropagation cannot be applied to directly" },
        { text: "Fifty separate networks, one per word, each trained on its own position" },
        { text: "One hidden layer with fifty times as many units as the recurrent state" },
      ],
      why: "Copying the unit once per step turns the loop into a chain from $h_0$ to $h_{50}$. The chain has **no cycle**, so it is a feed-forward network, 50 layers deep, and note 13's backpropagation applies to it as is. The copies are not separate networks: they are tied to the same $W_1$ and $W_2$.",
    },
    {
      stem: "Why must the backward pass of backpropagation through time process the steps from last to first?",
      choices: [
        { text: "$h_t$ affects the loss through $h_{t+1}$, whose derivative must be known first", correct: true },
        { text: "The losses at late steps are larger, so they should update the weights first" },
        { text: "The forward pass discards early states, so only the late ones are still stored" },
        { text: "The first step has no loss, so the backward pass cannot begin there" },
      ],
      why: "$\\partial E/\\partial h_t = W_{hy}^{\\mathsf T}\\delta^{o}_t + W_{hh}^{\\mathsf T}\\delta_{t+1}$: the state at step $t$ feeds its own output and **every later state** through $h_{t+1}$, so $\\delta_{t+1}$ has to exist before $\\delta_t$ can be computed. The forward pass keeps every $h_t$, since the backward pass needs them, and every step, the first included, has a loss in the language model.",
    },
    {
      stem: "The deltas $\\delta_1, \\dots, \\delta_T$ of an Elman network are known. What is $\\partial E/\\partial W_{hh}$?",
      choices: [
        { text: "$\\sum_{t=1}^{T} \\delta_t\\,h_{t-1}^{\\mathsf T}$", correct: true },
        { text: "$\\delta_T\\,h_{T-1}^{\\mathsf T}$" },
        { text: "$\\frac{1}{T}\\sum_{t=1}^{T} \\delta_t\\,h_{t}^{\\mathsf T}$" },
        { text: "$\\prod_{t=1}^{T} \\delta_t\\,h_{t-1}^{\\mathsf T}$" },
      ],
      why: "$W_{hh}$ appears once per step. Each copy's gradient is note 13's \"delta at the receiving end times the value at the sending end\", $\\delta_t h_{t-1}^{\\mathsf T}$, and because a change to the shared matrix changes every copy at once, the gradient is the **sum** over copies. The last step alone ignores the rest of the sentence, averaging rescales the step and pairs $\\delta_t$ with the wrong state, and the copies' contributions add, not multiply.",
    },
    {
      stem: "In a scalar RNN, every factor $\\partial h_k/\\partial h_{k-1}$ equals $0.8$. What fraction of the gradient at step 20 reaches step 0?",
      choices: [
        { text: "About $0.012$", correct: true },
        { text: "About $0.168$" },
        { text: "About $0.040$" },
        { text: "About $86.7$" },
      ],
      why: "$\\partial h_{20}/\\partial h_0$ is the product of twenty factors: $0.8^{20} \\approx 0.0115$, about one percent. $0.168$ is $0.8^{8}$, $0.040$ is $0.8/20$ (dividing instead of multiplying), and $86.7$ is $1/0.8^{20}$, the size the gradient would grow by if each factor were $1.25$ instead.",
    },
    {
      stem: "A scalar tanh network $h_k = \\tanh(w\\,h_{k-1} + x_k)$ has $\\lvert w\\rvert < 1$. What happens to $\\partial h_T/\\partial h_t$ as $T - t$ grows?",
      choices: [
        { text: "Geometric shrinking, whatever the inputs are", correct: true },
        { text: "Explosion, if the inputs drive $h_k$ to $\\pm 1$" },
        { text: "Staying near 1, since tanh is near-linear at 0" },
        { text: "No general claim, since it depends on the loss" },
      ],
      why: "Each factor is $w(1 - h_k^2)$, and tanh's slope $1 - h_k^2$ lies in $(0, 1]$, so every factor is at most $\\lvert w\\rvert < 1$ in size and the product falls at least as fast as $\\lvert w\\rvert^{T-t}$. Driving $h_k$ toward $\\pm 1$ makes the slope smaller, not larger. The Jacobian product does not involve the loss at all.",
    },
  ],
});
