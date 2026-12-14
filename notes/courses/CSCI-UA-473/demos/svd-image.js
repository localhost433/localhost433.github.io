/* AUTO-GENERATED from svd-image.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useClassColors, useWidth, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { svdByGram, rankK, svdStorage } from "@course/logic";

// readout phrases never break inside, only at the separators between them
const Seg = ({
  children
}) => /*#__PURE__*/React.createElement("span", {
  style: {
    whiteSpace: "nowrap"
  }
}, children);

/* Compressing a grey picture with a truncated SVD (note 19).

   The picture is a 102 x 48 matrix of grey values (a public-domain photo of the Eiffel Tower by
   Benh LIEU SONG on Wikimedia Commons, downsampled; the same one as the convolution figure in
   note 14). Its SVD X = U Sigma V^T is computed once, and the slider keeps the top k singular
   values: X_k = U' Sigma' V'^T. Left: the original. Middle: X_k. Right: all 48 singular values on a
   log scale, the kept ones in the accent. The readout counts the numbers X_k needs, k(102 + 48 + 1),
   against the 4,896 of the picture. The reconstruction stays hidden until the reader guesses what
   rank 1 looks like. */

const PHOTO = "data:image/png;base64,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";
const W = 48,
  H = 102,
  WMAX = 720;
function paint(cv, vals, dispW, dispH) {
  if (!cv || !vals) return;
  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
  cv.width = Math.round(dispW * dpr);
  cv.height = Math.round(dispH * dpr);
  cv.style.width = `${dispW}px`;
  cv.style.height = `${dispH}px`;
  const ctx = cv.getContext("2d");
  const buf = document.createElement("canvas");
  buf.width = W;
  buf.height = H;
  const octx = buf.getContext("2d"),
    id = octx.createImageData(W, H);
  for (let p = 0; p < W * H; p++) {
    const g = Math.round(255 * vals[p]),
      q = 4 * p;
    id.data[q] = id.data[q + 1] = id.data[q + 2] = g < 0 ? 0 : g > 255 ? 255 : g;
    id.data[q + 3] = 255;
  }
  octx.putImageData(id, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(buf, 0, 0, cv.width, cv.height);
}
function SigmaPanel({
  C,
  width,
  height,
  sigma,
  k
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv || !sigma) return;
    const lo = Math.floor(Math.log10(Math.max(1e-3, sigma[sigma.length - 1]))),
      hi = Math.ceil(Math.log10(sigma[0]));
    const p = new Plot(cv, {
      width,
      height,
      pad: 38,
      padTop: 12,
      padRight: 10,
      xDomain: [0.5, sigma.length + 0.5],
      yDomain: [lo, hi],
      colors: C
    });
    cv.style.height = `${height}px`;
    p.grid({
      yTicks: hi - lo,
      edges: false
    }).axes();
    for (let e = lo; e <= hi; e++) p.label(String(+(10 ** e).toPrecision(1)), p.left - 4, p.y(e) + 4, {
      align: "right",
      size: 10
    });
    for (const j of [1, 12, 24, 36, 48]) p.label(String(j), p.x(j), p.bottom + 13, {
      align: "center",
      size: 10
    });
    p.label("singular values σ by index j", (p.left + p.right) / 2, p.bottom + 29, {
      align: "center",
      size: 11
    });
    const g = p.g,
      bw = Math.max(1, (p.x(2) - p.x(1)) * 0.7);
    sigma.forEach((s, j) => {
      const v = Math.log10(Math.max(1e-3, s));
      g.fillStyle = j < k ? C.acc : C.muted;
      g.globalAlpha = j < k ? 0.95 : 0.45;
      g.fillRect(p.x(j + 1) - bw / 2, p.y(v), bw, p.y(lo) - p.y(v));
    });
    g.globalAlpha = 1;
  });
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      display: "block",
      width: `${width}px`,
      maxWidth: "100%"
    },
    "aria-label": `The 48 singular values of the picture on a log scale, the top ${k} kept`
  });
}
export default function SvdImage() {
  const C = useClassColors();
  const [img, setImg] = React.useState(null);
  const [k, setK] = React.useState(1);
  const [answered, setAnswered] = React.useState(false);
  const wrap = React.useRef(null);
  const width = useWidth(wrap, WMAX);
  const narrow = width < 560;
  const inRef = React.useRef(null),
    outRef = React.useRef(null);

  // Decode the embedded PNG once into grey values in 0..1.
  React.useEffect(() => {
    if (typeof Image === "undefined") return;
    const im = new Image();
    im.onload = () => {
      const cv = document.createElement("canvas");
      cv.width = W;
      cv.height = H;
      const ctx = cv.getContext("2d");
      ctx.drawImage(im, 0, 0);
      const d = ctx.getImageData(0, 0, W, H).data,
        g = new Float64Array(W * H);
      for (let p = 0; p < W * H; p++) g[p] = d[4 * p] / 255;
      setImg(g);
    };
    im.src = PHOTO;
  }, []);
  const svd = React.useMemo(() => img ? svdByGram(img, H, W) : null, [img]);
  const approx = React.useMemo(() => svd ? rankK(svd, H, W, k) : null, [svd, k]);
  const imgW = narrow ? Math.floor((Math.min(width, 420) - 12) / 2) : 132;
  const imgH = Math.round(H * imgW / W);
  const plotW = narrow ? Math.min(width, 420) : Math.max(220, width - 2 * imgW - 32);
  React.useEffect(() => {
    paint(inRef.current, img, imgW, imgH);
    if (answered) paint(outRef.current, approx, imgW, imgH);
  });
  const total = svd ? svd.sigma.reduce((t, s) => t + s * s, 0) : 1;
  const kept = svd ? svd.sigma.slice(0, k).reduce((t, s) => t + s * s, 0) : 0;
  const store = svdStorage(H, W, k);
  const caption = t => /*#__PURE__*/React.createElement("div", {
    style: {
      ...labelStyle(C),
      textAlign: "center",
      marginTop: "4px"
    }
  }, t);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "A grey picture of the Eiffel Tower rebuilt from its top k singular values, with the singular values on a log scale and the numbers the compressed picture needs."), /*#__PURE__*/React.createElement(Predict, {
    stem: "The slider starts at $k = 1$, the picture rebuilt from its largest singular value alone, $\\sigma_1 u_1 v_1^T$. What does it look like?",
    choices: [{
      text: "A soft, blurred copy of the whole tower"
    }, {
      text: "A plaid of horizontal and vertical bands",
      correct: true
    }, {
      text: "A flat grey at the picture's mean brightness"
    }],
    why: "A plaid. Pixel $(r, c)$ of $\\sigma_1 u_1 v_1^T$ is $\\sigma_1$ times entry $r$ of $u_1$ times entry $c$ of $v_1$, so every row is a scaled copy of the same row and every column a scaled copy of the same column. Bright rows and bright columns multiply into bands, and the outline of the tower needs more terms.",
    onReveal: () => {
      setAnswered(true);
      setK(1);
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "8px",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "7em"
    }
  }, "components k"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: 1,
    max: W,
    step: 1,
    value: k,
    disabled: !answered,
    onChange: ev => setK(+ev.target.value),
    "aria-label": "Number of singular values kept",
    style: {
      flex: "1 1 140px",
      minWidth: "90px",
      accentColor: C.acc
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "2.5em",
      textAlign: "right"
    }
  }, k)), /*#__PURE__*/React.createElement("div", {
    ref: wrap,
    style: {
      width: "100%",
      maxWidth: WMAX,
      alignSelf: "center",
      display: "flex",
      flexDirection: narrow ? "column" : "row",
      gap: "16px",
      alignItems: "center",
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "12px"
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("canvas", {
    ref: inRef,
    "aria-label": "The original 102 by 48 grey picture",
    style: {
      display: "block"
    }
  }), caption("original")), /*#__PURE__*/React.createElement("div", null, answered ? /*#__PURE__*/React.createElement("canvas", {
    ref: outRef,
    "aria-label": `The picture rebuilt from its top ${k} singular values`,
    style: {
      display: "block"
    }
  }) : /*#__PURE__*/React.createElement("div", {
    style: {
      width: `${imgW}px`,
      height: `${imgH}px`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      textAlign: "center",
      ...labelStyle(C)
    }
  }, "appears once you answer above"), caption(`rank ${k}`))), /*#__PURE__*/React.createElement(SigmaPanel, {
    C: C,
    width: plotW,
    height: narrow ? 200 : imgH,
    sigma: svd ? svd.sigma : null,
    k: answered ? k : 0
  })), answered && /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement(Seg, null, "stores k(102 + 48 + 1) = ", store.toLocaleString("en-US"), " numbers,"), " ", /*#__PURE__*/React.createElement(Seg, null, (100 * store / (W * H)).toFixed(0), "% of 4,896"), /*#__PURE__*/React.createElement("br", null), /*#__PURE__*/React.createElement(Seg, null, "keeps ", (100 * kept / total).toFixed(2), "% of the sum"), " ", /*#__PURE__*/React.createElement(Seg, null, "of squared pixel values")));
}