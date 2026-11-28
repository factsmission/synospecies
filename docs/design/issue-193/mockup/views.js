import { header, legend, node } from "./mock.js";

// Data: Catalogue of Life tree and treatment names from the Qlever endpoint,
// 2026-11-27. t(...) is a CoL taxon; data = a treatment name matches it.
const t = (rank, name, col, withT, n, extra = {}) => ({
  rank,
  name,
  col,
  withT,
  n,
  data: true,
  ...extra,
});
const sp = (name, auth, col, data, syn) => ({
  rank: "species",
  name,
  auth,
  col,
  data,
  syn,
});
const group = (name, n, extra = {}) => ({ name, group: true, n, ...extra });
const note = (text, indent = true) =>
  `<div class="note"${indent ? "" : ' style="margin-left:0"'}>${text}</div>`;

const tyrannosaurus = t("genus", "Tyrannosaurus", "TPJ6N", 6, 7, {
  auth: "Osborn, 1905",
  syn: true,
  open: true,
  current: true,
  children: [
    sp("Manospondylus gigas", "Cope, 1892", "QM5N9", true, true),
    sp("Stygivenator amplus", "(Marsh, 1892)", "VNF7K", true, true),
    sp("Stygivenator cristatus", "(Marsh, 1892)", "VNF7L", true, true),
    sp("Tyrannosaurus imperator", "Paul, Persons & Van Raalte, 2022", "TPJ73", true, false),
    sp("Tyrannosaurus mcraeensis", "Dalman et al., 2024", "TPJ7G", false, false),
    sp("Tyrannosaurus regina", "Paul, Persons & Van Raalte, 2022", "TPJ7J", true, false),
    sp("Tyrannosaurus rex", "Osborn, 1905", "TPJ7K", true, true),
    group("Names from treatments that are not in the Catalogue of Life", 3, {
      open: true,
      children: [
        { rank: "species", name: "Tyrannosaurus amplus", tn: "Animalia/Tyrannosaurus_amplus", data: true, syn: true },
        { rank: "species", name: "Tyrannosaurus sp", tn: "Animalia/Tyrannosaurus_sp", data: true },
        { rank: "species", name: "Tyrannosaurus turpanensis", tn: "Animalia/Tyrannosaurus_turpanensis", data: true, syn: true },
      ],
    }),
  ],
});

const g = (name, col, withT, n, syn) =>
  t("genus", name, col, withT, n, { syn, data: withT > 0 });

const tyrannosauridae = t("family", "Tyrannosauridae", "TPJ65", 22, 28, {
  auth: "Osborn, 1906",
  open: true,
  children: [
    g("Albertosaurus", "L7L2K", 2, 2, true),
    g("Alectrosaurus", "L8WF2", 1, 1, true),
    g("Alioramus", "LB53X", 1, 1, false),
    g("Daspletosaurus", "NNDZK", 3, 3, true),
    g("Deinodon", "N3WKM", 2, 2, true),
    g("Dynamoterror", "NTLPT", 0, 1, false),
    g("Gorgosaurus", "PDGDQ", 2, 2, true),
    g("Lythronax", "Q3B3H", 0, 1, false),
    g("Nanuqsaurus", "QN7RY", 0, 1, false),
    g("Tarbosaurus", "TC4DJ", 2, 2, true),
    tyrannosaurus,
  ],
  after:
    `<div class="tree-row-tools">Showing 11 of 29 genera <button>Show all</button></div>`,
});

const saurischia = t("order", "Saurischia", "CW2V8", 155, 322, {
  open: true,
  children: [
    t("suborder", "Theropoda", "TFQ8Q", 9, 17),
    t("family", "Allosauridae", "LFV6D", 8, 11),
    t("family", "Dromaeosauridae", "NLKCD", 11, 20),
    t("family", "Plateosauridae", "S2H7R", 7, 10),
    t("family", "Troodontidae", "TSN68", 5, 13),
    tyrannosauridae,
  ],
  after:
    `<div class="tree-row-tools">Showing 6 of 84 families and suborders <button>Show all</button></div>` +
    node(group("259 genera placed directly in Saurischia")),
});

const tetrapoda = t("megaclass", "Tetrapoda", "9CK8W", 20163, 46548, {
  open: true,
  data: false,
  children: [
    t("class", "Amphibia", "PH", 3333, 9394),
    t("class", "Aves", "V2", 3676, 12228),
    t("class", "Mammalia", "6224G", 7356, 9570),
    t("class", "Reptilia", "RP", 5643, 15034),
    t("superorder", "Dinosauria", "NFR9H", 155, 322, {
      syn: true,
      open: true,
      children: [saurischia],
    }),
  ],
});

const vertebrata = t("subphylum", "Vertebrata", "8V4V3", 35989, 91497, {
  open: true,
  children: [
    t("infraphylum", "Agnatha", "KTXJW", 28, 164),
    t("infraphylum", "Gnathostomata", "8V4V5", 35836, 90631, {
      data: false,
      open: true,
      children: [
        t("parvphylum", "Chondrichthyes", "8X6G5", 913, 1897),
        t("parvphylum", "Osteichthyes", "8VVWB", 34922, 88733, {
          open: true,
          children: [
            t("gigaclass", "Actinopterygii", "8VR36", 14749, 42144),
            t("gigaclass", "Sarcopterygii", "8VSMX", 10, 41),
            tetrapoda,
          ],
        }),
      ],
    }),
    group("476 families and 1,056 genera placed directly in Vertebrata"),
  ],
});

const roots = (animaliaChildren, animaliaAfter = "") => [
  {
    rank: "domain",
    name: "Eukaryota",
    col: "CS5HF",
    open: true,
    children: [
      {
        rank: "kingdom",
        name: "Animalia",
        col: "N",
        data: true,
        open: true,
        children: animaliaChildren,
        after: animaliaAfter,
      },
      { rank: "kingdom", name: "Chromista", col: "C", data: true },
      { rank: "kingdom", name: "Fungi", col: "F", data: true },
      { rank: "kingdom", name: "Plantae", col: "P", data: true },
      { rank: "kingdom", name: "Protozoa", col: "Z", data: true },
    ],
  },
  { rank: "domain", name: "Archaea", col: "CRLT8", data: true },
  { rank: "domain", name: "Bacteria", col: "CRRY6", data: true },
];

const intro = (find = true) =>
  `<div class="tree-intro"><div><h2>Browse taxa</h2>
  <p>The classification of the Catalogue of Life, with the names and synonyms from the treatments in
  <code class="uri">cached.lindas.admin.ch/query</code>. Subtaxa are loaded when a taxon is opened.</p></div>
  ${
    find
      ? `<div class="tree-find"><input type="text" placeholder="Find a taxon in the tree, e.g. Tyrannosaurus"><button>Find</button></div>`
      : ""
  }</div>`;

function view1() {
  const tree = roots(
    [
      { rank: "phylum", name: "Arthropoda", col: "RT", data: true },
      t("phylum", "Chordata", "CH2", undefined, undefined, {
        open: true,
        children: [
          t("subphylum", "Cephalochordata", "7NF2Q", 1, 33, { data: false }),
          t("subphylum", "Tunicata", "7NF2Z", 981, 3200),
          vertebrata,
        ],
        after: note(
          "Counts appear where their query is fast enough; for domains, kingdoms and phyla it takes too long and none are shown.",
        ),
      }),
      { rank: "phylum", name: "Mollusca", col: "M2L", data: true },
    ],
    `<div class="tree-row-tools">Showing 3 of 34 phyla <button>Show all</button></div>` +
      node(group("103 families and 7,869 genera placed directly in Animalia")),
  );
  return header("tree") + `<main class="center">${intro()}${legend}
    <syno-tree><ul role="tree" aria-label="Taxa">${tree.map(node).join("")}</ul></syno-tree></main>`;
}

function view2() {
  const s = (e, auth, data, syn) => sp(`Stenus ${e}`, auth, "", data, syn);
  const stenus = t("genus", "Stenus", "8VS48", 1353, 3439, {
    auth: "Latreille, 1797",
    open: true,
    tools: `<div class="tree-row-tools">
        <input type="text" placeholder="Filter 3,439 species…" aria-label="Filter the species of Stenus">
        <span>Showing 1–200 of 3,439</span></div>
        ${note("① Shown once a taxon has more than 50 subtaxa; filters the loaded list in the browser.")}`,
    children: [
      sp("Dianous coerulescens", "(Gyllenhal, 1810)", "359X3", true, true),
      s("abactor", "Puthz, 2019", true, false),
      s("abarcens", "Puthz, 2019", true, false),
      s("abbreviatipennis", "Benick, L., 1938", false, true),
      s("abbreviator", "Puthz, 2019", true, false),
      s("abditivus", "Puthz, 2019", true, false),
      s("abditus", "Puthz, 2019", true, false),
      s("abdominalis", "Fauvel, 1895", true, true),
      s("abductus", "Puthz, 2019", true, false),
      s("aberrans", "Benick, L., 1951", false, true),
    ],
    after: `<div class="tree-row-tools" style="padding-left:0.5rem">⋮</div>
      <div class="tree-row-tools"><button>Show 200 more</button><span>3,239 more species</span></div>
      ${note("② Long lists are rendered in steps of 200. Unranked entries of the Catalogue of Life (35 barcode clusters here) are left out.")}` +
      node(group("Names from treatments that are not in the Catalogue of Life", 6)) +
      note("③ Treatment names without a counterpart in the Catalogue of Life are attached to their genus."),
  });
  const chain = (rank, name, col, child, extra = {}) =>
    t(rank, name, col, undefined, undefined, { open: true, children: child, ...extra });
  const tree = roots([
    chain("phylum", "Arthropoda", "RT", [
      chain("subphylum", "Hexapoda", "L2655", [
        chain("class", "Insecta", "H6", [
          chain("order", "Coleoptera", "C2L", [
            chain("suborder", "Polyphaga", "DDHNW", [
              chain("series", "Staphyliniformia", "L2PGK", [
                chain("superfamily", "Staphylinoidea", "B6LT7", [
                  chain("family", "Staphylinidae", "8VR4S", [
                    chain("subfamily", "Steninae", "8VR6F", [
                      g("Afristenus", "", 0, 1, false),
                      g("Eocenostenus", "", 0, 2, false),
                      g("Festenus", "", 0, 4, false),
                      stenus,
                    ]),
                  ], {
                    after: `<div class="tree-row-tools">Showing 1 of 35 subfamilies <button>Show all</button></div>` +
                      node(group("72 genera placed directly in Staphylinidae")),
                  }),
                ], { data: false }),
              ], { data: false }),
            ]),
          ]),
          t("order", "Diptera", "", undefined, undefined, {
            open: true,
            tools: `<div class="tree-row-tools"><progress></progress> Loading the subtaxa of Diptera…</div>`,
          }),
          t("order", "Hymenoptera", "", undefined, undefined, {
            open: true,
            tools: `<div class="tree-row-tools"><span class="error">The endpoint did not answer (504 Gateway Timeout).</span><button>Try again</button></div>`,
          }),
        ]),
      ]),
    ]),
  ]).slice(0, 1);
  tree[0].children = tree[0].children.slice(0, 1);
  return header("tree") + `<main class="center">${intro(false)}${legend}
    <syno-tree><ul role="tree" aria-label="Taxa">${tree.map(node).join("")}</ul></syno-tree></main>`;
}

function view3() {
  const crumb = (rank, name, italic) =>
    `<span class="crumb"><span class="rank">${rank}</span><a href="tree.html" ${
      italic ? 'style="font-style:italic"' : ""
    }>${name}</a></span>`;
  const path = [
    crumb("kingdom", "Animalia"),
    crumb("phylum", "Chordata"),
    crumb("subphylum", "Vertebrata"),
    `<span class="crumb" title="Gnathostomata › Osteichthyes › Tetrapoda"><a href="#">…</a></span>`,
    crumb("superorder", "Dinosauria"),
    crumb("order", "Saurischia"),
    crumb("family", "Tyrannosauridae"),
    crumb("genus", "Tyrannosaurus", true),
  ].join('<span class="sep">›</span>');
  return header("search") + `<main class="center">
    <syno-form>
      <div class="search"><div class="awesomplete"><input type="text" value="Tyrannosaurus rex"></div><button>Go</button></div>
      <div class="options">Options:
        <label><input type="checkbox">Show CoL-synonyms.</label>
        <label><input type="checkbox">Include subtaxa of search term.</label>
        <label><input type="checkbox">Do not search for Synonyms</label>
        <span>(Options applied on next search)</span></div>
    </syno-form>
    <nav class="classification" aria-label="Classification">
      ${path}
      <a class="in-tree" href="tree.html?taxon=…">Show in tree →</a>
    </nav>
    ${note("New: the Catalogue of Life classification of the searched name; each rank and “Show in tree” open the Browse page at that taxon. Ranks between the main ones are folded into “…”.", false)}
    <div class="result-header">
      <div class="status">Found 14 names with 31 treatments. This took 6.2 seconds.</div>
      <div class="sort"><label>Sort <select><option>Newest Treatment</option></select></label></div>
    </div>
    <div style="border:1px solid var(--nav-background);border-radius:0.8rem;color:var(--text-color-muted);padding:2.2rem 1rem;text-align:center">
      Timeline and names as today (unchanged)</div>
    <div style="height:1.5rem"></div>
  </main>`;
}

const view = new URLSearchParams(location.search).get("view") ?? "1";
document.body.innerHTML = { 1: view1, 2: view2, 3: view3 }[view]();
