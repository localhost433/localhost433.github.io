import React from "react";
import { useColors, Figure, SumTree, btn, labelStyle, useTypeset, useWidth, FS } from "@course";
import { treeSum } from "@course/logic";

/* Adding the local arrays (note 04): eight threads
   merge their loc_bin_cts arrays in a binary tree. The usual drawing of that tree,
   with the rounds labelled, plus one toggle: run note 01's global-sum numbers
   through the same tree, so the partial sums show that each round really halves
   the number of values still being combined. It is labelled as the scalar example:
   the histogram adds whole arrays, element by element, in the same pattern. */

const L1_VALUES = [8, 19, 7, 15, 7, 13, 12, 14];

export default function LocalArrayTree() {
  const C = useColors();
  const box = React.useRef(null);
  const bw = useWidth(box);
  const narrow = bw < 480;
  const [numbers, setNumbers] = React.useState(false);
  const { rounds } = React.useMemo(() => treeSum(L1_VALUES), []);
  useTypeset([numbers]);
  return (
    <Figure
      captionKey={numbers ? "numbers" : "arrays"}
      title="Adding the local arrays of eight threads in a binary tree: three rounds of pairwise additions, ending at thread 0."
      caption={numbers
        ? "Lecture 1's global sum through the same tree: 8, 19, 7, 15, 7, 13, 12, 14 become 27, 22, 20, 26, then 49, 46, then 95. In the histogram each circle holds a whole local array, and a send adds two arrays element by element; the sends are the same."
        : "An arrow is a send, a dashed line a thread keeping its running sum. Each round halves the threads still holding a partial result, so the total reaches thread 0 in 3 rounds instead of 7 sequential additions: $\\lceil \\log_2 p \\rceil$ rounds for $p$ threads."}
    >
      <span data-artifact-title hidden>Adding the local arrays in a tree</span>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span style={labelStyle(C)}>show</span>
        <button type="button" {...btn(!numbers)} onClick={() => setNumbers(false)}>thread numbers</button>
        <button type="button" {...btn(numbers)} onClick={() => setNumbers(true)}>global-sum values</button>
      </div>
      <div ref={box}>
        <SumTree C={C} mode="tree" rounds={rounds} values={numbers ? L1_VALUES : null} narrow={narrow} />
      </div>
    </Figure>
  );
}
