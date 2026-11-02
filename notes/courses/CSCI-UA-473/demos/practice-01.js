/* AUTO-GENERATED from practice-01.jsx by `npm run build:artifacts`. Do not edit. */
import { mcq } from "@course";

/* Note 01 practice. Keyed to misreadings the intro invites: which definition is
   operational, what separates the two fruit-sorter designs, what the stock slide says
   about data, where the course map files mixture models, and the lesson of the
   failures slides. */

export default mcq({
  questions: [{
    stem: "Which of the lecture's four definitions says how you would check that a system has learned?",
    choices: [{
      text: "Mitchell: performance on a task improves with data",
      correct: true
    }, {
      text: "Samuel: computers learn without explicit programming"
    }, {
      text: "Bourke: computers are used to find patterns in data"
    }, {
      text: "Deisenroth: algorithms automatically extract information from data"
    }],
    why: "Mitchell's is the only **operational** one: it names a task, a performance measure, and an improvement after seeing data, so you can measure it. The other three describe what learning is like (no explicit program, patterns, automatic extraction) but give no criterion you could test."
  }, {
    stem: "In the fruit sorter, what separates the hand-written program from the learned model?",
    choices: [{
      text: "Who authors the decision rule: a person or a fitting procedure",
      correct: true
    }, {
      text: "Only the learned model is a hypothesis about apples and oranges"
    }, {
      text: "Only the learned model needs a person to choose any design"
    }, {
      text: "Only the hand-written program is run on the camera images"
    }],
    why: "Both are hypotheses and both run on the camera feed. The difference is **who writes the rule**: a person enumerating conditions, or an algorithm selecting from a family the person chose. The learned route still needs human choices (the family, the dataset), which is why the course keeps returning to hypothesis spaces."
  }, {
    stem: "The stock price example adds a remark the other example problems lack. What is it?",
    choices: [{
      text: "Which dataset to collect depends on the problem and is the designer's job",
      correct: true
    }, {
      text: "The training set should contain only that stock's own price history"
    }, {
      text: "The dataset is fixed by the model family once that is chosen"
    }, {
      text: "Collecting the dataset is the data engineer's job, not the designer's"
    }],
    why: "The lecture says the dataset type depends on the problem and is **part of the ML designer's job**. The example itself lists other stocks' prices as possible inputs, so the first option fails. Dataset design is a modeling decision made before any fitting."
  }, {
    stem: "On the lecture's course map, where are nearest neighbors, decision trees and mixture models filed?",
    choices: [{
      text: "Non-parametric models, under supervised learning",
      correct: true
    }, {
      text: "Parametric models, under supervised learning"
    }, {
      text: "Clustering models, under unsupervised learning"
    }, {
      text: "Ensemble models, under supervised learning"
    }],
    why: "The course map lists all three under **non-parametric supervised models**. Mixture models are the surprising one, since you may associate them with clustering, but the map files them here and puts only dimensionality reduction, clustering models and auto-encoders under unsupervised. Ensembles (random forests, boosting, bagging) are a separate bullet."
  }, {
    stem: "What lesson does the lecture draw from its examples of ML failures?",
    choices: [{
      text: "Powerful models need great care in building and use",
      correct: true
    }, {
      text: "Deep neural networks should never be used in medicine"
    }, {
      text: "Failures come from training sets that are far too small"
    }, {
      text: "Failures vanish once a model matches human experts"
    }],
    why: "The lecture states it directly: one needs to be **very careful when developing and deploying** these powerful models. The skin-cancer case that follows is a dermatologist-level classifier, so the lecture is not telling you to avoid the technology, and it makes no claim about dataset size."
  }]
});