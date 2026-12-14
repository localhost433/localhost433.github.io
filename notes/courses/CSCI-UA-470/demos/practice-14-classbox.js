/* AUTO-GENERATED from practice-14-classbox.jsx by `npm run build:artifacts`. Do not edit. */
// notes/courses/CSCI-UA-470/demos/practice-14-classbox.jsx
import { classBuild } from "@course";

/* note 14 practice; build the class box the note's notation section describes.
   Checks the visibility symbol on the left, the type after the colon (the
   reverse of the Java/C++ order), the void rule (`describe()` returns nothing, so
   it carries no return type; UML omits `: void`), and which of the five lines joins
   Circle to Shape. `radius` is private data; `area()` and `describe()` are the
   public interface; a Circle is-a Shape, so the line is generalization (the hollow
   triangle pointing at the parent), not aggregation or association. */

export default classBuild({
  prompt: "Build the UML class box for Circle: stamp each member's visibility and drop each type after its colon. Note that describe() returns nothing, so it takes no return type at all. Then pick the line to Shape.",
  className: "Circle",
  abstract: false,
  attributes: [{
    vis: "-",
    name: "radius",
    type: "double",
    whyVis: "`radius` is hidden data, so it is `-` private.",
    whyType: "The type goes **after** the colon: `radius : double`. Java and C++ write the type first; UML writes it second."
  }],
  operations: [{
    vis: "+",
    name: "area()",
    ret: "double",
    whyVis: "`area()` is part of the interface callers use → `+` public.",
    whyType: "A UML operation writes its return type after the colon: `area() : double`."
  }, {
    vis: "+",
    name: "describe()",
    ret: null,
    whyVis: "`describe()` is a public operation → `+`."
  }],
  typeDistractors: ["int", "String", "boolean"],
  relationship: {
    to: "Shape",
    kind: "generalize",
    parentAbstract: true,
    parentSections: [{
      rows: []
    }, {
      rows: [{
        text: "+ area() : double",
        italic: true
      }]
    }],
    why: "A Circle IS-A Shape, so the line is generalization, a hollow triangle pointing at the parent. Aggregation/composition (the diamonds) are has-a; association is a plain use link."
  }
});