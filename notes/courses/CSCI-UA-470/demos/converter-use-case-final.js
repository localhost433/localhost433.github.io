/* AUTO-GENERATED from converter-use-case-final.jsx by `npm run build:artifacts`. Do not edit. */
import { useCaseDiagram, converterUseCase } from "@course";

/* Note 14: the generalized use-case diagram, for reference. The two conversions are
   children of one parameterized `Convert(amount, targetUnit)` under the hollow-triangle
   generalization arrow, as note 12 used for `Phone Order` / `Internet Order` →
   `Place Order`. Sibling of the stepped converter-use-case-generalize, as
   use-case-library is to its -steps. */

export default useCaseDiagram({
  ...converterUseCase,
  caption: {
    text: "the unit is a parameter: one Convert, two children",
    color: "--mm-muted"
  }
});