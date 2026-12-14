/* AUTO-GENERATED from practice-14-classbox-aggregate.jsx by `npm run build:artifacts`. Do not edit. */
// notes/courses/CSCI-UA-470/demos/practice-14-classbox-aggregate.jsx
import { classBuild } from "@course";

/* Note 14 practice, the other half of the diamond trap. The composition box
   (Window/TitleBar) drew a filled diamond because the part died with the whole.
   Here a Team has Players, but a player can be traded and outlive the team, so it is
   aggregation: a hollow diamond, again at the whole (Team) end. Same position,
   opposite fill. */

export default classBuild({
  prompt: "Build the Team class box, then pick the line to Player. A Team has players, but a player can be traded and outlive the team: the part does not die with the whole. Which diamond is that, filled or hollow?",
  className: "Team",
  abstract: false,
  attributes: [{
    vis: "-",
    name: "name",
    type: "String",
    whyVis: "`name` is hidden data → `-` private.",
    whyType: "Type after the colon: `name : String`, not `String name`, the reverse of Java/C++."
  }, {
    vis: "-",
    name: "roster",
    type: "List",
    whyVis: "`roster` is internal state → `-` private.",
    whyType: "The type goes after the colon: `roster : List`. Holding the players in a list is the has-a made concrete."
  }],
  operations: [{
    vis: "+",
    name: "addPlayer()",
    ret: null,
    whyVis: "`addPlayer()` is part of the interface callers use → `+` public."
  }, {
    vis: "+",
    name: "size()",
    ret: "int",
    whyVis: "`size()` is a public query → `+`.",
    whyType: "The return type follows the colon: `size() : int`."
  }],
  typeDistractors: ["double", "boolean", "Player"],
  relationship: {
    to: "Player",
    kind: "aggregate",
    parentAbstract: false,
    parentSections: [{
      rows: []
    }, {
      rows: [{
        text: "+ getName() : String"
      }]
    }],
    why: "A Team has players but does not own their lifetime (a traded player outlives the team) so this is aggregation: a hollow diamond (◇), at the whole (Team) end. Contrast composition (the filled diamond ◆), where the part dies with the whole, as a Window's TitleBar does. Same diamond, same end; only the fill changes, and the lifetime rule decides it."
  }
});