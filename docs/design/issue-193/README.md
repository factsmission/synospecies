# Design sketches for the taxa tree (issue 193)

Static mockups of the proposed "Browse" page and of the classification bar in
the synonym viewer. The plan is in the comments of
https://github.com/factsmission/synospecies/issues/193.

The screenshots were rendered from `mockup/` (hand-written HTML using
`dist/index.css` plus the proposed `tree.css`). The tree is the Catalogue of
Life classification with the names from the treatments attached; names and
counts are real data queried from the Qlever endpoint on 2026-11-27. An earlier
version of these sketches, based on the rank literals of the treatment names,
is in the history of this folder. The yellow dashed boxes are
annotations, not part of the design.

To render the mockup, copy `dist/index.css` and `dist/assets` next to
`mockup/index.html`, serve the folder and open `index.html?view=1` (tree),
`?view=2` (large taxa, loading and error states) or `?view=3` (viewer).
