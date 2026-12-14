/* AUTO-GENERATED from gaussian-shapes.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useClassColors, useWidth, Figure, PlotFigure, renderCaption } from "@course";
import { mvnContour, covFromEig } from "@course/logic";

/* Three covariance matrices and the contours they give (note 21), after the lecture's sketch.

   Each panel draws the contours (x - mu)^T Sigma^{-1} (x - mu) = r^2 for r = 1, 2, 3 around the
   origin. Sigma = I gives circles; a diagonal Sigma = diag(1, 0.36) gives ellipses along the axes;
   Sigma with eigenvalues 1.44 and 0.36 along axes turned by 35 degrees gives turned ellipses. The third
   panel marks the eigenvector axes y1, y2 and the semi-axes of the r = 1 ellipse, which have
   lengths lambda_1^{1/2} = 1.2 and lambda_2^{1/2} = 0.6. Static: nothing here needs a control. */

const D = [-3.6, 3.6];
const TH = 35 * Math.PI / 180;
const PANELS = [{
  cov: [[1, 0], [0, 1]],
  tex: "\\Sigma = I",
  sub: "circles"
}, {
  cov: [[1, 0], [0, 0.36]],
  tex: "\\Sigma \\text{ diagonal}",
  sub: "ellipses along the axes"
}, {
  cov: covFromEig(1.44, 0.36, TH),
  tex: "\\Sigma \\text{ general}",
  sub: "turned ellipses; the solid segments are $\\lambda_1^{1/2}$ and $\\lambda_2^{1/2}$",
  aria: "turned ellipses",
  eig: true
}];
function draw(p, C, panel) {
  p.axes({
    atY: 0,
    atX: 0
  });
  [3, 2, 1].forEach(r => p.polyline(mvnContour([0, 0], panel.cov, r), {
    color: C.acc,
    width: r === 1 ? 2.25 : 1.5
  }));
  if (panel.eig) {
    const u = [Math.cos(TH), Math.sin(TH)],
      v = [-Math.sin(TH), Math.cos(TH)];
    p.polyline([[-3.4 * u[0], -3.4 * u[1]], [3.4 * u[0], 3.4 * u[1]]], {
      color: C.pos,
      width: 1.5,
      dash: [5, 4]
    });
    p.polyline([[-1.8 * v[0], -1.8 * v[1]], [1.8 * v[0], 1.8 * v[1]]], {
      color: C.pos,
      width: 1.5,
      dash: [5, 4]
    });
    // the two semi-axes of the r = 1 ellipse
    p.polyline([[0, 0], [1.2 * u[0], 1.2 * u[1]]], {
      color: C.fg,
      width: 3
    });
    p.polyline([[0, 0], [0.6 * v[0], 0.6 * v[1]]], {
      color: C.fg,
      width: 3
    });
    p.dot(0, 0, {
      color: C.fg,
      r: 3.5
    });
  }
}
function Panel({
  C,
  panel,
  w
}) {
  const TH2 = TH;
  const labels = [{
    tex: panel.tex,
    at: [D[0], D[1]],
    dx: 4,
    dy: 2,
    anchor: "start",
    baseline: "top",
    size: 13,
    color: C.fg
  }, {
    tex: "x_1",
    at: [D[1], 0],
    dx: -4,
    dy: -3,
    anchor: "end",
    size: 12,
    color: C.muted
  }, {
    tex: "x_2",
    at: [0, D[1]],
    dx: 5,
    dy: 2,
    anchor: "start",
    baseline: "top",
    size: 12,
    color: C.muted
  }];
  if (panel.eig) {
    const u = [Math.cos(TH2), Math.sin(TH2)],
      v = [-Math.sin(TH2), Math.cos(TH2)];
    labels.push({
      tex: "y_1",
      at: [3.3 * u[0], 3.3 * u[1]],
      dx: -6,
      dy: -2,
      anchor: "end",
      baseline: "bottom",
      size: 12,
      color: C.pos
    }, {
      tex: "y_2",
      at: [1.75 * v[0], 1.75 * v[1]],
      dx: -4,
      anchor: "end",
      baseline: "middle",
      size: 12,
      color: C.pos
    });
  }
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: w,
      display: "flex",
      flexDirection: "column",
      gap: "4px"
    }
  }, /*#__PURE__*/React.createElement(PlotFigure, {
    width: w,
    height: w,
    draw: p => draw(p, C, panel),
    labels: labels,
    ariaLabel: `Contours of a two-dimensional Gaussian: ${panel.aria || panel.sub}.`,
    plotOpts: {
      xDomain: D,
      yDomain: D,
      pad: 6,
      padTop: 6,
      padRight: 6
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center",
      fontSize: "13px",
      color: C.muted
    }
  }, renderCaption(panel.sub)));
}
export default function GaussianShapes() {
  const C = useClassColors();
  const ref = React.useRef(null);
  const W = useWidth(ref, 720);
  const row = W >= 540;
  const pw = row ? Math.min(236, Math.floor((W - 24) / 3)) : Math.min(W, 230);
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Contours of a two-dimensional Gaussian for three kinds of covariance matrix: circles when the covariance is the identity, ellipses along the axes when it is diagonal, and turned ellipses in general, whose axes are the eigenvectors of the covariance.",
    caption: "Each panel draws the contours at 1, 2 and 3 in the units the covariance sets, around the mean at the origin. In the third, the dashed lines are the eigenvector directions of `\u03A3`, and the two solid segments from the centre are the semi-axes of the innermost ellipse."
  }, /*#__PURE__*/React.createElement("div", {
    ref: ref,
    style: {
      width: "100%",
      display: "flex",
      gap: "12px",
      flexWrap: "wrap",
      justifyContent: "center"
    }
  }, PANELS.map((panel, i) => /*#__PURE__*/React.createElement(Panel, {
    key: `${i}-${pw}`,
    C: C,
    panel: panel,
    w: pw
  }))));
}