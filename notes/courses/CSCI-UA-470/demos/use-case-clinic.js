/* AUTO-GENERATED from use-case-clinic.jsx by `npm run build:artifacts`. Do not edit. */
import { useCaseDiagram } from "@course";

/* Note 12, the canonical use-case diagram, built in the lecture's three steps: an
   actor (Receptionist) outside the system, a use case (Make Appointment) oval inside
   the boundary, and the association line between them. `showRoles` tags each of the
   three parts. */

export default useCaseDiagram({
  system: "Medical Clinic",
  actors: [{
    id: "recep",
    label: "Receptionist"
  }],
  cases: ["Make Appointment"],
  showRoles: true
});