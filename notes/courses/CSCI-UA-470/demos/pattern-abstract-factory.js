/* AUTO-GENERATED from pattern-abstract-factory.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { patternFigure, patternTree } from "@course";

/* Note 19: Abstract Factory as L18 draws it, the note 19 Factory figure repeated once
   per family (Shapes, Vehicles, Animals). Cards carry no members, so the three rows
   read as the same shape. The dashed fourth subclass in each row is the newly added
   product, which no client sees. GoF's version (one factory interface, one concrete
   factory per family) is in the note's prose, not drawn here. */

const kid = title => ({
  title,
  sections: []
});
const kids = (names, extra) => [...names.map(kid), {
  ...kid(extra),
  dashed: true
}];
const FAMILIES = [{
  factory: "ShapeFactory",
  type: "Shape",
  get: "getShape(type)",
  rand: "getRandomShape()",
  names: ["Circle", "Rect", "Triangle"],
  extra: "Cylinder"
}, {
  factory: "VehicleFactory",
  type: "Vehicle",
  get: "getVehicle(type)",
  rand: "getRandomVehicle()",
  names: ["Car", "Flight", "Bike"],
  extra: "Truck"
}, {
  factory: "AnimalFactory",
  type: "Animal",
  get: "getAnimal(type)",
  rand: "getRandomAnimal()",
  names: ["Cat", "Dog", "Fish"],
  extra: "Bird"
}];
const rows = FAMILIES.map(f => patternTree({
  contextW: 224,
  gapX: 42,
  edge: "depend",
  context: {
    title: f.factory,
    sections: [{
      rows: [`+ ${f.get} : ${f.type}`, `+ ${f.rand} : ${f.type}`]
    }]
  },
  parent: {
    title: f.type,
    abstract: true,
    sections: []
  },
  children: kids(f.names, f.extra),
  cardW: 102,
  gap: 12
}));
const W = Math.max(...rows.map(r => r.width));
const H = rows.reduce((a, r) => a + r.height, 0);
let y = 0;
const placed = rows.map((r, i) => {
  const at = y;
  y += r.height;
  return /*#__PURE__*/React.createElement(React.Fragment, {
    key: i
  }, i > 0 ? /*#__PURE__*/React.createElement("line", {
    x1: 14,
    y1: at,
    x2: W - 14,
    y2: at,
    style: {
      stroke: "var(--mm-gap-bd)",
      strokeWidth: 1,
      strokeDasharray: "3 4"
    }
  }) : null, /*#__PURE__*/React.createElement("g", {
    transform: `translate(0, ${at})`
  }, r.node));
});
export default patternFigure({
  title: "Abstract Factory",
  intent: "[produce a family of related objects without specifying their concrete class]",
  good: {
    width: W,
    height: H,
    viewBox: `0 0 ${W} ${H}`,
    maxWidth: 760,
    node: /*#__PURE__*/React.createElement("g", null, placed),
    ariaLabel: "Three stacked copies of the Factory structure, one per product family. ShapeFactory depends on an abstract Shape with subclasses Circle, Rect, Triangle and a dashed Cylinder. VehicleFactory depends on Vehicle with Car, Flight, Bike and a dashed Truck. AnimalFactory depends on Animal with Cat, Dog, Fish and a dashed Bird. Every row has the same shape.",
    note: "Members are stripped from the product cards deliberately: the lesson is the **repetition**. Read down the left column and you see three factories with the same two operations; read across a row and you see one Factory pattern."
  },
  goodTag: "three families",
  client: {
    lang: "java",
    label: "client code",
    code: `// programmer-1
Shape s;
s = ShapeFactory.getShape(criteria);

// programmer-2
Shape s;
s = ShapeFactory.getRandomShape();

// programmer-3
Animal a;
a = AnimalFactory.getRandomAnimal();`,
    note: "programmer-3 has never seen the Shape family and does not need to. Each family has its own factory with the same operations, so knowing one factory means knowing all of them."
  },
  caption: {
    cols: [{
      tag: "factory",
      kind: "cpp",
      children: /*#__PURE__*/React.createElement(React.Fragment, null, "Answers ", /*#__PURE__*/React.createElement("em", null, "which concrete class"), " inside ", /*#__PURE__*/React.createElement("strong", null, "one"), " hierarchy. There is one product type, and the client holds it.")
    }, {
      tag: "abstract f.",
      kind: "int",
      children: /*#__PURE__*/React.createElement(React.Fragment, null, "Answers the same question ", /*#__PURE__*/React.createElement("strong", null, "across several related hierarchies"), ". Add a family and you add a factory; you do not touch the existing ones.")
    }],
    punch: "The difference is the count: one product hierarchy behind the factory means Factory; several related ones, each with its own matching factory, means Abstract Factory."
  }
});