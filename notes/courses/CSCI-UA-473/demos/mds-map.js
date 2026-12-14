/* AUTO-GENERATED from mds-map.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, useWidth, btn, readoutStyle, Plot, Predict } from "@course";
import { rng, haversineKm, mdsStress, mdsStep } from "@course/logic";

// readout phrases never break inside, only at the separators between them
const Seg = ({
  children
}) => /*#__PURE__*/React.createElement("span", {
  style: {
    whiteSpace: "nowrap"
  }
}, children);

/* Multidimensional scaling from a table of distances (note 20).

   Two data sets, each given only as dissimilarities. "15 US cities": great-circle distances in
   thousands of km. "4 points, all 1 apart": the corners of a regular tetrahedron, which no flat
   layout can reproduce. MDS starts from random positions and moves every point at once by the
   SMACOF update, which never raises the stress. The layout, the stress and the step count are
   drawn; for the four points the six drawn distances are listed. The layout stays hidden until
   the reader guesses what MDS makes of the city table. */

const CITIES = [["New York", 40.71, -74.01], ["Los Angeles", 34.05, -118.24], ["Chicago", 41.88, -87.63], ["Houston", 29.76, -95.37], ["Phoenix", 33.45, -112.07], ["San Diego", 32.72, -117.16], ["Dallas", 32.78, -96.8], ["Seattle", 47.61, -122.33], ["Denver", 39.74, -104.99], ["Miami", 25.76, -80.19], ["Boston", 42.36, -71.06], ["Atlanta", 33.75, -84.39], ["Minneapolis", 44.98, -93.27], ["San Francisco", 37.77, -122.42], ["Salt Lake City", 40.76, -111.89]];
// short names for narrow screens, where the full names overlap
const SHORT = ["NYC", "LA", "CHI", "HOU", "PHX", "SD", "DAL", "SEA", "DEN", "MIA", "BOS", "ATL", "MSP", "SF", "SLC"];
const SETS = {
  cities: {
    label: "15 US cities",
    names: CITIES.map(c => c[0]),
    short: SHORT,
    D: CITIES.map(a => CITIES.map(b => haversineKm([a[1], a[2]], [b[1], b[2]]) / 1000)),
    spread: 4
  },
  tetra: {
    label: "4 points, all 1 apart",
    names: ["A", "B", "C", "D"],
    short: ["A", "B", "C", "D"],
    D: [[0, 1, 1, 1], [1, 0, 1, 1], [1, 1, 0, 1], [1, 1, 1, 0]],
    spread: 1
  }
};
const STEPS = 60,
  WMAX = 560;
function start(set, seed) {
  const r = rng(seed * 7919 + 11),
    s = SETS[set].spread;
  return SETS[set].names.map(() => [s * (r() - 0.5), s * (r() - 0.5)]);
}
function MapPanel({
  C,
  size,
  set,
  Z,
  answered
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    // equal scale on both axes, with room on the right for the names drawn beside each dot
    const xs = Z.map(z => z[0]),
      ys = Z.map(z => z[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2,
      cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const span = 1.15 * Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1e-6);
    const narrow = size < 420;
    const padR = set === "cities" ? narrow ? 36 : 100 : 40,
      inW = size - 16 - padR,
      inH = size - 32;
    const k = Math.min(inW, inH) / span,
      hx = inW / 2 / k,
      hy = inH / 2 / k;
    const p = new Plot(cv, {
      width: size,
      height: size,
      pad: 16,
      padTop: 16,
      padRight: padR,
      xDomain: [cx - hx, cx + hx],
      yDomain: [cy - hy, cy + hy],
      colors: C
    });
    cv.style.height = `${size}px`;
    if (!answered) {
      p.label("appears once you answer above", size / 2, size / 2, {
        align: "center",
        size: 11
      });
      return;
    }
    const g = p.g,
      names = narrow ? SETS[set].short : SETS[set].names;
    if (set === "tetra") {
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
        // label() strokes its halo in the background colour, so reset the stroke for every edge
        g.strokeStyle = C.muted;
        g.lineWidth = 1.25;
        g.beginPath();
        g.moveTo(p.x(Z[i][0]), p.y(Z[i][1]));
        g.lineTo(p.x(Z[j][0]), p.y(Z[j][1]));
        g.stroke();
      }
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
        // a third of the way along each edge, so the two diagonals' labels do not meet at the centre
        const d = Math.hypot(Z[i][0] - Z[j][0], Z[i][1] - Z[j][1]);
        const mx = (2 * Z[i][0] + Z[j][0]) / 3,
          my = (2 * Z[i][1] + Z[j][1]) / 3;
        p.label(d.toFixed(2), p.x(mx) + 4, p.y(my) - 4, {
          size: 11,
          color: C.fg
        });
      }
    }
    Z.forEach(z => p.dot(z[0], z[1], {
      color: C.acc,
      r: 4.5
    }));
    // Place each name right, left, above or below its dot, whichever first clears every other
    // name and dot; nearby cities (Boston and New York, the California three) otherwise collide.
    g.font = "11px Georgia, serif";
    const dots = Z.map(z => [p.x(z[0]), p.y(z[1])]),
      boxes = [];
    const hits = b => boxes.some(o => b[0] < o[2] && o[0] < b[2] && b[1] < o[3] && o[1] < b[3]) || dots.some(([x, y]) => x + 5 > b[0] && x - 5 < b[2] && y + 5 > b[1] && y - 5 < b[3]) || b[0] < 0 || b[2] > size || b[1] < 0 || b[3] > size;
    names.forEach((name, i) => {
      const [x, y] = dots[i],
        w = g.measureText(name).width;
      const spots = [[x + 7, y + 4, "left", [x + 7, y - 8, x + 7 + w, y + 5]], [x - 7, y + 4, "right", [x - 7 - w, y - 8, x - 7, y + 5]], [x, y - 9, "center", [x - w / 2, y - 21, x + w / 2, y - 7]], [x, y + 17, "center", [x - w / 2, y + 5, x + w / 2, y + 19]]];
      const s = spots.find(c => !hits(c[3])) || spots[0];
      boxes.push(s[3]);
      p.label(name, s[0], s[1], {
        size: 11,
        color: C.fg,
        align: s[2]
      });
    });
  });
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      display: "block",
      width: `${size}px`,
      maxWidth: "100%"
    },
    "aria-label": answered ? `Positions placed by MDS for ${SETS[set].label}` : "Positions placed by MDS, hidden until you answer"
  });
}
export default function MdsMap() {
  const C = useClassColors();
  const [set, setSet] = React.useState("cities");
  const [seed, setSeed] = React.useState(1);
  const [Z, setZ] = React.useState(() => start("cities", 1));
  const [step, setStep] = React.useState(0);
  const [running, setRunning] = React.useState(false);
  const [answered, setAnswered] = React.useState(false);
  const wrap = React.useRef(null);
  const w = useWidth(wrap, WMAX);
  const size = Math.min(w, 440);
  const D = SETS[set].D;
  React.useEffect(() => {
    if (!running) return;
    if (step >= STEPS) {
      setRunning(false);
      return;
    }
    const t = setTimeout(() => {
      setZ(z => mdsStep(D, z));
      setStep(s => s + 1);
    }, 70);
    return () => clearTimeout(t);
  }, [running, step, D]);
  const restart = (s, k) => {
    setSet(s);
    setSeed(k);
    setZ(start(s, k));
    setStep(0);
    setRunning(true);
  };
  const stress = mdsStress(D, Z);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "Multidimensional scaling places points in a plane from nothing but their pairwise distances: fifteen US cities, and four points that are all the same distance apart."), /*#__PURE__*/React.createElement(Predict, {
    stem: "MDS gets only the table of distances between 15 US cities and starts from random positions in a plane. What does it draw?",
    choices: [{
      text: "A map of the cities, possibly mirrored or turned",
      correct: true
    }, {
      text: "A map with north at the top and Boston in the east"
    }, {
      text: "No map, since distances cannot fix where the cities go"
    }],
    why: "A map, but in no fixed orientation. Turning, mirroring or shifting the whole layout leaves every distance unchanged, so the stress cannot prefer the usual orientation, and the random start decides which one comes out. Restarting gives different ones, and now and then a run stops at a higher stress with some cities misplaced.",
    onReveal: () => {
      setAnswered(true);
      restart("cities", seed);
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "8px",
      flexWrap: "wrap",
      justifyContent: "center"
    }
  }, Object.entries(SETS).map(([k, v]) => /*#__PURE__*/React.createElement("button", _extends({
    type: "button",
    key: k
  }, btn(answered && set === k, !answered), {
    onClick: () => restart(k, seed)
  }), v.label)), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(undefined, !answered), {
    onClick: () => restart(set, seed + 1)
  }), "Restart from random positions")), /*#__PURE__*/React.createElement("div", {
    ref: wrap,
    style: {
      width: "100%",
      maxWidth: WMAX,
      alignSelf: "center",
      display: "flex",
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement(MapPanel, {
    C: C,
    size: size,
    set: set,
    Z: Z,
    answered: answered
  })), answered && /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement(Seg, null, "step ", step, " of ", STEPS), " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "stress ", stress < 1e-5 ? "below 0.00001" : stress.toFixed(5)), " · ", /*#__PURE__*/React.createElement(Seg, null, set === "cities" ? "distances in thousands of km" : "every target distance is 1")));
}