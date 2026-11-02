/* AUTO-GENERATED from conv-kernels.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, Figure, Predict, btn, readoutStyle, labelStyle, useWidth } from "@course";

/* The lecture's hand-made kernels (note 14) on a photograph of the Eiffel Tower, as in
   class. The lecture's own photo is unattributed, so this is a public-domain one from
   Wikimedia Commons ("Tour Eiffel Wikimedia Commons.jpg", Benh LIEU SONG), cropped to
   the tower and the trees and reduced to a 48 x 102 grey-scale PNG, embedded below. The
   resolution is low on purpose: every pixel and every 3 x 3 window stays visible.

   Every kernel is applied as in the lecture's worked examples (no flip, stride 1, no
   padding), so a 3 x 3 kernel gives a 46 x 100 map and the 5 x 5 blur a 44 x 98 one.
   The blur is shown as its average (sum / 25). The zero-sum kernels are shown as in the
   lecture's pictures: mid-grey for 0, lighter for positive, darker for negative, scaled
   by the 99.5th percentile of |output| so a few extreme pixels do not wash the map out.

   Tapping either image picks a pixel; the middle panel shows the kernel, the window of
   pixel values under it, and the sum grouped by weight. Checked in Python before the
   figure was trusted (same crop, same arithmetic): the horizontal kernel picks out the
   two platforms and the other horizontal girders, the vertical kernel the legs and the
   spire. The Predict asks which, so the horizontal kernel's button waits for the guess. */

const PHOTO = "data:image/png;base64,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";
const W = 48,
  H = 102;

// LOGIC START
const ones5 = Array.from({
  length: 5
}, () => Array(5).fill(1));
const KERNELS = [{
  key: "blur",
  label: "blur",
  k: ones5
}, {
  key: "edge",
  label: "edge",
  k: [[0, 1, 0], [1, -4, 1], [0, 1, 0]]
}, {
  key: "horiz",
  label: "horizontal",
  k: [[-1, -1, -1], [2, 2, 2], [-1, -1, -1]]
}, {
  key: "vert",
  label: "vertical",
  k: [[-1, 2, -1], [-1, 2, -1], [-1, 2, -1]]
}, {
  key: "diag",
  label: "135°",
  k: [[2, -1, -1], [-1, 2, -1], [-1, -1, 2]]
}];
// Valid cross-correlation of a W x H grey image (values 0..1, row-major Float32Array).
// out[r * cols + c] is the window whose top-left corner is pixel (r, c).
function correlate(img, k) {
  const m = k.length,
    rows = H - m + 1,
    cols = W - m + 1,
    out = new Float32Array(rows * cols);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    let s = 0;
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) s += k[i][j] * img[(r + i) * W + c + j];
    out[r * cols + c] = s;
  }
  return {
    out,
    rows,
    cols
  };
}
function percentileAbs(a, q) {
  const v = Array.from(a, Math.abs).sort((x, y) => x - y);
  return v[Math.min(v.length - 1, Math.floor(q * v.length))] || 1;
}
// LOGIC END

const CAPTIONS = {
  blur: "Each output is the sum of the 25 pixels around it, shown here divided by 25 so it stays in the image's brightness range. Detail disappears: platforms and legs soften into a grey silhouette, the trees into a smear. Without the division, as in the lecture's all-ones kernel, the brightness would be multiplied by 25.",
  edge: "Its entries add to zero, so the even sky and the smooth lawn come out mid-grey, which means 0. Every change of brightness, in any direction, shows up as a light and a dark band: around the tower's outline, along its platforms, at the edges of the trees.",
  horiz: "Both platforms, the top of the arch and the edge of the tree line stay, where brightness changes from one row to the next. Legs and spire fade: a vertical bar crosses each row of the kernel once, so its −1, 2, −1 cancel.",
  vert: "Turn the kernel a quarter turn and the result turns with it: legs and spire stand out, and the platforms fade.",
  diag: "This kernel is built for thin lines at 45°, running from top left to bottom right. Few lines on the tower run that way: its legs are steeper than 45°, and its lattice is braced with both diagonals, so the output is a fainter mix of edges in every direction rather than one clean family of lines. A kernel can only find a pattern the image contains."
};
const f2 = v => (v < 0 ? "−" : "") + Math.abs(v).toFixed(2);
const sgn = v => (v < 0 ? "−" : "") + Math.abs(v);
export default function ConvKernels() {
  const C = useClassColors();
  const wrap = React.useRef(null);
  const width = useWidth(wrap);
  const narrow = width < 560;
  const [img, setImg] = React.useState(null);
  const [kk, setKk] = React.useState("blur");
  const [answered, setAnswered] = React.useState(false);
  const [sel, setSel] = React.useState(null); // centre pixel [row, col]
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
        g = new Float32Array(W * H);
      for (let p = 0; p < W * H; p++) g[p] = d[4 * p] / 255;
      setImg(g);
    };
    im.src = PHOTO;
  }, []);
  const maps = React.useMemo(() => {
    if (!img) return null;
    const res = {};
    for (const K of KERNELS) {
      const r = correlate(img, K.k);
      r.scale = K.key === "blur" ? 25 : percentileAbs(r.out, 0.995);
      res[K.key] = r;
    }
    return res;
  }, [img]);

  // Default point: the strongest horizontal response on the upper platform.
  React.useEffect(() => {
    if (!maps || sel) return;
    const h = maps.horiz;
    let best = [0, 0],
      v = -1;
    for (let r = Math.floor(0.5 * H); r < Math.floor(0.62 * H); r++) for (let c = Math.floor(0.37 * W); c < Math.floor(0.63 * W); c++) {
      const x = Math.abs(h.out[r * h.cols + c]);
      if (x > v) {
        v = x;
        best = [r + 1, c + 1];
      }
    }
    setSel(best);
  }, [maps, sel]);
  const K = KERNELS.find(x => x.key === kk);
  const m = K.k.length,
    off = (m - 1) / 2;

  // Display size: two images side by side on a phone, three panels in a row on wide cards.
  const imgW = narrow ? Math.floor((Math.min(width, 520) - 14) / 2) : Math.min(210, Math.floor((width - 220) / 2));
  const scale = imgW / W,
    imgH = Math.round(H * scale);

  // Clamp a centre so its window fits inside the image.
  const clampSel = ([r, c]) => [Math.max(off, Math.min(H - 1 - off, r)), Math.max(off, Math.min(W - 1 - off, c))];
  const cur = sel ? clampSel(sel) : null;
  const draw = () => {
    if (!img || !maps || !cur) return;
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    const paint = (cv, fill) => {
      if (!cv) return;
      cv.width = Math.round(imgW * dpr);
      cv.height = Math.round(imgH * dpr);
      const ctx = cv.getContext("2d");
      const buf = document.createElement("canvas");
      buf.width = W;
      buf.height = H;
      const octx = buf.getContext("2d"),
        id = octx.createImageData(W, H);
      for (let p = 0; p < W * H; p++) {
        const g = fill(p),
          q = 4 * p;
        id.data[q] = id.data[q + 1] = id.data[q + 2] = g < 0 ? 0 : g > 255 ? 255 : g;
        id.data[q + 3] = 255;
      }
      octx.putImageData(id, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(buf, 0, 0, cv.width, cv.height);
      // the window (input) or the output pixel, outlined in the accent colour, with a ring
      // around it so a two-pixel box stays findable at this scale
      const s = scale * dpr;
      const [r, c] = cur;
      const x0 = (c - off) * s,
        y0 = (r - off) * s,
        side = m * s;
      ctx.strokeStyle = C.acc;
      ctx.lineWidth = 2 * dpr;
      ctx.strokeRect(x0, y0, side, side);
      ctx.beginPath();
      ctx.arc((c + 0.5) * s, (r + 0.5) * s, side * 0.75 + 7 * dpr, 0, 2 * Math.PI);
      ctx.lineWidth = 1.5 * dpr;
      ctx.setLineDash([4 * dpr, 3 * dpr]);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    paint(inRef.current, p => img[p] * 255);
    const M = maps[kk];
    paint(outRef.current, p => {
      const r = Math.floor(p / W) - off,
        c = p % W - off;
      if (r < 0 || c < 0 || r >= M.rows || c >= M.cols) return 128;
      const v = M.out[r * M.cols + c];
      return kk === "blur" ? v / 25 * 255 : 127.5 + 127.5 * Math.max(-1, Math.min(1, v / M.scale));
    });
  };
  React.useEffect(draw);
  const pickAt = e => {
    const rect = e.currentTarget.getBoundingClientRect();
    const c = Math.floor((e.clientX - rect.left) / rect.width * W);
    const r = Math.floor((e.clientY - rect.top) / rect.height * H);
    setSel([r, c]);
  };
  const hover = e => {
    if (e.pointerType === "mouse" && e.buttons === 0) pickAt(e);
  };

  // The window under the kernel and the sum, grouped by weight.
  let win = null,
    value = 0,
    groups = [];
  if (img && cur) {
    const [r, c] = cur;
    win = K.k.map((row, i) => row.map((_, j) => img[(r - off + i) * W + c - off + j]));
    const vals = [...new Set(K.k.flat())].filter(v => v !== 0).sort((a, b) => b - a);
    groups = vals.map(v => ({
      v,
      s: K.k.reduce((t, row, i) => t + row.reduce((u, w, j) => u + (w === v ? win[i][j] : 0), 0), 0)
    }));
    value = groups.reduce((t, g) => t + g.v * g.s, 0);
  }
  const cell = narrow ? m === 5 ? 26 : 34 : m === 5 ? 34 : 44;
  const gridStyle = {
    display: "grid",
    gridTemplateColumns: `repeat(${m}, ${cell}px)`,
    gap: "2px"
  };
  const kcell = v => ({
    width: cell,
    height: cell,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: m === 5 ? "11px" : "13px",
    fontVariantNumeric: "tabular-nums",
    borderRadius: "3px",
    color: C.fg,
    border: `1px solid ${C.border}`,
    backgroundClip: "padding-box"
  });
  const panelLabel = {
    ...labelStyle(C),
    margin: "0 0 4px"
  };
  const imgPanel = (cref, label, aria) => /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: panelLabel
  }, label), /*#__PURE__*/React.createElement("canvas", {
    ref: cref,
    onClick: pickAt,
    onPointerMove: hover,
    "aria-label": aria,
    style: {
      width: imgW,
      height: imgH,
      display: "block",
      cursor: "crosshair",
      borderRadius: "4px",
      border: `1px solid ${C.border}`,
      touchAction: "manipulation"
    }
  }));
  const middle = /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: narrow ? "row" : "column",
      gap: narrow ? "18px" : "14px",
      alignItems: "center",
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    style: panelLabel
  }, "kernel ", m, " \xD7 ", m), /*#__PURE__*/React.createElement("div", {
    style: gridStyle
  }, K.k.flat().map((v, q) => /*#__PURE__*/React.createElement("div", {
    key: q,
    style: {
      ...kcell(v),
      background: v ? (v > 0 ? C.pos : C.neg) + "33" : "transparent"
    }
  }, sgn(v))))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    style: panelLabel
  }, "pixels under it"), /*#__PURE__*/React.createElement("div", {
    style: gridStyle
  }, (win ? win.flat() : Array(m * m).fill(0)).map((g, q) => /*#__PURE__*/React.createElement("div", {
    key: q,
    style: {
      ...kcell(0),
      background: `rgb(${Math.round(g * 255)},${Math.round(g * 255)},${Math.round(g * 255)})`,
      color: g > 0.55 ? "#111" : "#f5f5f5",
      fontSize: m === 5 ? "9.5px" : "12px"
    }
  }, g.toFixed(2))))));
  const ready = !!(img && maps && cur);
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Five hand-made convolution kernels applied to a photograph of the Eiffel Tower, as in the lecture: blur, edge, horizontal line, vertical line and 135-degree line detectors. Tapping a pixel shows the kernel, the window of pixel values under it and their weighted sum.",
    caption: (kk === "horiz" && !answered ? "" : CAPTIONS[kk]) + " Photo: Benh LIEU SONG, public domain, via Wikimedia Commons."
  }, /*#__PURE__*/React.createElement(Predict, {
    stem: "Run the horizontal-line kernel, 2s along its middle row and \u22121s above and below, over the photo. Which parts of the tower will stand out?",
    choices: [{
      text: "Its four legs and the spire, the tower's long lines"
    }, {
      text: "Both platforms and the other horizontal girders",
      correct: true
    }, {
      text: "Every edge of the lattice, about equally strongly"
    }, {
      text: "Sloping outer edges of the legs, left and right"
    }],
    why: "A horizontal bar fills the kernel's middle row of 2s and misses the \u22121s, so it gives a large response; a vertical or steep bar crosses each row once, where \u22121 + 2 \u2212 1 = 0. Platforms and girders survive, while legs and spire fade. Now showing the horizontal kernel.",
    onReveal: () => {
      setAnswered(true);
      setKk("horiz");
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "8px",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "kernel"), KERNELS.map(x => /*#__PURE__*/React.createElement("button", _extends({
    key: x.key,
    type: "button"
  }, btn(kk === x.key, x.key === "horiz" && !answered), {
    onClick: () => setKk(x.key)
  }), x.label))), /*#__PURE__*/React.createElement("div", {
    ref: wrap,
    style: {
      width: "100%"
    }
  }, !ready ? /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      textAlign: "center"
    }
  }, "Loading the photo\u2026") : narrow ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "12px",
      alignItems: "center"
    }
  }, middle, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "14px",
      justifyContent: "center"
    }
  }, imgPanel(inRef, "input (tap a pixel)", "The grey-scale photo of the Eiffel Tower"), imgPanel(outRef, `output, ${K.label}`, `The ${K.label} kernel's output map`))) : /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "20px",
      justifyContent: "center",
      alignItems: "center"
    }
  }, imgPanel(inRef, "input (tap a pixel)", "The grey-scale photo of the Eiffel Tower"), middle, imgPanel(outRef, `output, ${K.label}`, `The ${K.label} kernel's output map`))), ready ? /*#__PURE__*/React.createElement("p", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      display: "flex",
      flexWrap: "wrap",
      justifyContent: "center",
      columnGap: "14px",
      rowGap: "2px",
      whiteSpace: "nowrap"
    }
  }, /*#__PURE__*/React.createElement("span", null, "pixel row ", cur[0] + 1, ", column ", cur[1] + 1), kk === "blur" ? /*#__PURE__*/React.createElement("span", null, "sum of the 25 pixels ", value.toFixed(2), ", average ", (value / 25).toFixed(2)) : /*#__PURE__*/React.createElement("span", null, "weighted sum ", groups.map(g => `${g.v < 0 ? `(${sgn(g.v)})` : g.v} × ${g.s.toFixed(2)}`).join(" + "), " = ", f2(value))) : null, /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, kk === "blur" ? "Each weight multiplies the sum of the pixels under it." : "Each weight multiplies the sum of the pixels under it. In the output, mid-grey is 0, lighter is positive, darker is negative."));
}