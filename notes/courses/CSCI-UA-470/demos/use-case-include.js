/* AUTO-GENERATED from use-case-include.jsx by `npm run build:artifacts`. Do not edit. */
import { useCaseRelation } from "@course";

/* Note 12; «include»: the included use case always runs as part of the base; it
   factors out common behaviour several bases share. Example: both Update grades
   and Generate output «include» Verify student ID. */

export default useCaseRelation({
  kind: "include",
  focal: "Verify student ID",
  satellites: ["Update grades", "Generate output"],
  caption: "the included step always runs: shared, mandatory behaviour"
});