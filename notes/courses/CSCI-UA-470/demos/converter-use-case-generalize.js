/* AUTO-GENERATED from converter-use-case-generalize.jsx by `npm run build:artifacts`. Do not edit. */
import { useCaseWalkthrough, converterUseCase, converterUseCaseSteps } from "@course";

/* Note 14: first move of the iterative design loop. The unit converter's two goals
   are drawn as two use cases, the repeated shape is named, then generalization folds
   them under one parameterized `Convert(amount, targetUnit)`. Deleting a use case
   here removes a sequence diagram, then a method, then code. The settled result is
   the static figure in converter-use-case-final. */

export default useCaseWalkthrough({
  title: "Unit Converter use cases, generalized",
  spec: converterUseCase,
  steps: converterUseCaseSteps
});