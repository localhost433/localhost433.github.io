/* AUTO-GENERATED from kernel-lift-3d.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useClassColors, useWidth, readoutStyle, labelStyle, Canvas3D } from "@course";
import { Slider } from "@kit";
import { kernelData, rng } from "@course/logic";

/* The lecture's lifting picture, live (note 12): the rings data lifted by one Gaussian bump.

   Each point (x1, x2) is raised to height z = t * 2 exp(-(x1^2 + x2^2) / 2), with t on
   the slider: the lecture's shape, where the inner disc rises and the ring stays low. At
   t = 0 the classes sit on the floor and only a circle separates them. At t = 1 the
   flat plane z = 2 exp(-r0^2 / 2) = 1.18 separates them (inner points sit at z >= 1.29,
   outer at z <= 1.07), and since z depends on r alone, the plane's trace on the floor is
   the circle r = r0.

   The data are the kernel demo's (seed 7, 60 points). Inner points reach radius 0.94
   and outer points start at 1.12, so r0 = 1.03 separates them exactly. */

const H = 340,
  AMP = 2,
  R0 = 1.03,
  EXT = 3.1,
  CIRC = 72;
const PTS = kernelData("rings", 60, rng(7));
function draw(s, t, C) {
  const floor = [[-EXT, -EXT, 0], [EXT, -EXT, 0], [EXT, EXT, 0], [-EXT, EXT, 0]];
  s.poly(floor, {
    fill: C.border,
    alpha: 0.08,
    stroke: C.border,
    width: 0.8
  });
  s.seg([-EXT, 0, 0], [EXT, 0, 0], {
    color: C.border,
    dash: [4, 4]
  });
  s.seg([0, -EXT, 0], [0, EXT, 0], {
    color: C.border,
    dash: [4, 4]
  });
  s.text("x₁", [EXT + 0.2, 0, 0], {
    color: C.muted
  });
  s.text("x₂", [0, EXT + 0.2, 0], {
    dx: 4,
    dy: -6,
    color: C.muted
  });

  // The separating circle on the floor: what the plane looks like back in input space.
  const ring = Array.from({
    length: CIRC + 1
  }, (_, k) => {
    const a = 2 * Math.PI * k / CIRC;
    return [R0 * Math.cos(a), R0 * Math.sin(a), 0];
  });
  for (let k = 0; k < CIRC; k++) s.seg(ring[k], ring[k + 1], {
    color: C.fg,
    width: 2
  });

  // Points below the plane first, then the plane, then the points above it, so the
  // painter's order puts the plane between the classes.
  const bump = r2 => AMP * Math.exp(-r2 / 2);
  const zOf = p => t * bump(p.x[0] ** 2 + p.x[1] ** 2);
  const zp = t * bump(R0 * R0);
  const mark = p => {
    const z = zOf(p),
      at = [p.x[0], p.x[1], z];
    if (z > 0.02) s.seg([p.x[0], p.x[1], 0], at, {
      color: C.border,
      width: 0.8
    });
    s.dot(at, {
      color: p.y > 0 ? C.pos : C.neg,
      r: 4.5,
      shape: p.y > 0 ? "square" : "circle"
    });
  };
  PTS.filter(p => zOf(p) <= zp).forEach(mark);
  if (t > 0.05) {
    const plane = floor.map(([a, b]) => [a, b, zp]);
    s.poly(plane, {
      fill: C.acc,
      alpha: 0.16,
      stroke: C.acc,
      width: 1
    });
  }
  PTS.filter(p => zOf(p) > zp).forEach(mark);
  s.seg([-EXT, -EXT, 0], [-EXT, -EXT, AMP + 0.3], {
    color: C.border,
    dash: [4, 4]
  });
  s.text("z", [-EXT, -EXT, AMP + 0.45], {
    color: C.muted
  });
}
export default function KernelLift() {
  const C = useClassColors();
  const [t, setT] = React.useState(1);
  // The plane spans about 8 scene units across at this yaw; shrink the scene with the
  // card so a phone shows the whole plane instead of clipping its far corner.
  const ref = React.useRef(null);
  const scale = Math.min(50, useWidth(ref, 760) / 9);
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "The rings data in 3D, lifted by a Gaussian bump, so that a flat plane separates the raised inner disc from the outer ring; the plane's trace on the floor is the separating circle."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "8px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "3em minmax(0, 1fr) 3em",
      gap: "8px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("label", {
    htmlFor: "kernel-lift-t",
    style: {
      ...labelStyle(C),
      margin: 0
    }
  }, "lift"), /*#__PURE__*/React.createElement(Slider, {
    id: "kernel-lift-t",
    min: 0,
    max: 1,
    step: 0.05,
    value: t,
    onChange: e => setT(Number(e.target.value))
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "right"
    }
  }, t.toFixed(2))), /*#__PURE__*/React.createElement("div", {
    ref: ref
  }, /*#__PURE__*/React.createElement(Canvas3D, {
    height: H,
    interactive: true,
    sway: {
      amp: 0.12,
      seconds: 14
    },
    initialView: {
      yaw: -0.75,
      pitch: 0.32
    },
    sceneOpts: {
      cy: H * 0.66,
      scale
    },
    ariaLabel: `Rings data lifted to height ${t.toFixed(2)} times a Gaussian bump, with the separating plane and its circular trace on the floor`,
    draw: s => draw(s, t, C)
  })), /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      lineHeight: 1.5
    }
  }, "Squares are the inner class (+1), circles the outer one (\u22121). Drag the lift to 0 and only the solid circle on the floor separates them; at 1 the disc has risen above the ring and the flat purple plane does the job. The plane's trace on the floor is that circle: a linear boundary in the feature space is a curved one in the input space. Drag the scene to turn it.")));
}