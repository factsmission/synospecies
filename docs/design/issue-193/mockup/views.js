import { header, legend, node } from "./mock.js";

const A = "Animalia/";
const sp = (e, syn) => ({
  name: `Tyrannosaurus ${e}`,
  rank: "species",
  uri: `${A}Tyrannosaurus_${e}`,
  syn,
});
const g = (name, n, withSyn, syn, extra = {}) => ({
  name,
  rank: "genus",
  uri: A + name,
  n,
  withSyn,
  syn,
  ...extra,
});

const tyrannosaurus = g("Tyrannosaurus", 10, 7, true, {
  open: true,
  current: true,
  children: [
    sp("amplus", true),
    sp("bataar", true),
    sp("imperator", false),
    sp("luanchuanensis", true),
    sp("regina", false),
    sp("rex", true),
    sp("sp", false),
    sp("torosus", true),
    sp("turpanensis", true),
  ],
});

const tyrannosauridae = {
  name: "Tyrannosauridae",
  rank: "family",
  uri: A + "Tyrannosauridae",
  n: 86,
  withSyn: 70,
  open: true,
  children: [
    g("Albertosaurus", 11, 11, true),
    g("Alectrosaurus", 2, 2, true),
    g("Alioramus", 1, 0, false),
    g("Aublysodon", 11, 10, true),
    g("Bagaraatan", 1, 0, false),
    g("Daspletosaurus", 4, 1, true),
    g("Deinodon", 8, 8, true),
    g("Gorgosaurus", 6, 6, true),
    g("Tarbosaurus", 3, 3, true),
    tyrannosaurus,
  ],
  after:
    `<div class="tree-row-tools">Showing 10 of 25 genera <button>Show all</button></div>` +
    node({ name: "No genus given", bucket: true, n: 4, withSyn: 0 }),
};

const dinosauria = {
  name: "Dinosauria",
  rank: "order",
  uri: A + "Dinosauria",
  syn: true,
  n: 273,
  withSyn: 112,
  open: true,
  children: [
    { name: "Allosauridae", rank: "family", uri: A + "Allosauridae", n: 5, withSyn: 1 },
    { name: "Ceratopsidae", rank: "family", uri: A + "Ceratopsidae", n: 22, withSyn: 4 },
    { name: "Dromaeosauridae", rank: "family", uri: A + "Dromaeosauridae", n: 20, withSyn: 13 },
    { name: "Hadrosauridae", rank: "family", uri: A + "Hadrosauridae", n: 10, withSyn: 0 },
    { name: "Ornithomimidae", rank: "family", uri: A + "Ornithomimidae", n: 15, withSyn: 10 },
    { name: "Troodontidae", rank: "family", uri: A + "Troodontidae", n: 13, withSyn: 0 },
    tyrannosauridae,
    { name: "No family given", bucket: true, n: 29, withSyn: 3 },
  ],
};

const kingdoms = (animaliaChildren) => [
  {
    name: "Animalia",
    rank: "kingdom",
    uri: "Animalia",
    n: 817546,
    withSyn: 344226,
    open: true,
    children: animaliaChildren,
  },
  { name: "Plantae", rank: "kingdom", uri: "Plantae", n: 110704, withSyn: 59825 },
  { name: "Fungi", rank: "kingdom", uri: "Fungi", n: 17602, withSyn: 3297 },
  { name: "Chromista", rank: "kingdom", uri: "Chromista", n: 8362, pendingCounts: true },
  { name: "Bacteria", rank: "kingdom", uri: "Bacteria", pendingCounts: true },
  { name: "Protozoa", rank: "kingdom", uri: "Protozoa", pendingCounts: true },
];

const intro = (find = true) =>
  `<div class="tree-intro"><div><h2>Browse taxa</h2>
  <p>The classification given by the treatments in <code class="uri">cached.lindas.admin.ch/query</code>.
  Subtaxa are loaded when a taxon is opened.</p></div>
  ${
    find
      ? `<div class="tree-find"><input type="text" placeholder="Find a taxon in the tree, e.g. Tyrannosaurus"><button>Find</button></div>`
      : ""
  }</div>`;

function view1() {
  const tree = kingdoms([
    { name: "Arthropoda", rank: "phylum", uri: A + "Arthropoda", n: 585013, withSyn: 263309 },
    {
      name: "Chordata",
      rank: "phylum",
      uri: A + "Chordata",
      n: 76067,
      withSyn: 36346,
      open: true,
      children: [
        { name: "Actinopterygii", rank: "class", uri: A + "Actinopterygii", n: 17134, withSyn: 6548 },
        { name: "Amphibia", rank: "class", uri: A + "Amphibia", n: 6054, withSyn: 2520 },
        { name: "Aves", rank: "class", uri: A + "Aves", n: 9449, withSyn: 5321 },
        { name: "Mammalia", rank: "class", uri: A + "Mammalia", n: 20634, withSyn: 10154 },
        {
          name: "Reptilia",
          rank: "class",
          uri: A + "Reptilia",
          n: 9215,
          withSyn: 5035,
          open: true,
          children: [
            { name: "Crocodylia", rank: "order", uri: A + "Crocodylia", n: 180, withSyn: 53 },
            dinosauria,
            { name: "Squamata", rank: "order", uri: A + "Squamata", n: 7238, withSyn: 3961 },
            { name: "Testudines", rank: "order", uri: A + "Testudines", n: 1086, withSyn: 774 },
          ],
        },
      ],
    },
    { name: "Mollusca", rank: "phylum", uri: A + "Mollusca", n: 38337, withSyn: 21155 },
    { name: "No phylum given", bucket: true, n: 70290, withSyn: 953 },
  ]);
  return header("tree") + `<main class="center">${intro()}${legend}
    <syno-tree><ul role="tree" aria-label="Taxa">${tree.map(node).join("")}</ul></syno-tree></main>`;
}

function view2() {
  const staph = {
    name: "Staphylinidae",
    rank: "family",
    uri: A + "Staphylinidae",
    n: 23419,
    withSyn: 9309,
    open: true,
    tools: `<div class="tree-row-tools">
        <input type="text" placeholder="Filter 1,318 genera…" aria-label="Filter the genera of Staphylinidae">
        <label><input type="checkbox" style="width:auto"> only with synonyms</label>
        <span>Showing 1–200 of 1,318</span></div>
        <div class="note">① Shown once a taxon has more than 50 subtaxa; filters the loaded list in the browser.</div>`,
    children: [
      g("Ababactus", 1, 1, true),
      g("Abascantus", 2, 0, false),
      g("Abemus", 1, 0, false),
      g("Ablattaria", 1, 0, false),
      g("Ablepton", 1, 1, true),
      g("Abletobium", 2, 2, true),
      g("Abrophaena", undefined, undefined, false, { pendingCounts: true }),
      g("Abroteles", undefined, undefined, false, { pendingCounts: true }),
    ],
    after: `<div class="tree-row-tools" style="padding-left:0.5rem">⋮</div>
      <div class="tree-row-tools"><button>Show 200 more</button><span>1,118 more genera</span></div>
      <div class="note">② Long lists are rendered in steps of 200; counts appear when their (slower) query returns.</div>` +
      node({ name: "Subfamilies, tribes and other ranks", bucket: true, n: 180 }) +
      node({ name: "No genus given", bucket: true, n: 0 }).replace(
        '<span class="counts">0<span class="long"> names</span></span>',
        '<span class="counts"></span>',
      ).replace("No genus given", "No genus given") +
      `<div class="note">③ Names of ranks outside the seven main ranks stay reachable in a group of their own.</div>`,
  };
  const tree = kingdoms([
    {
      name: "Arthropoda",
      rank: "phylum",
      uri: A + "Arthropoda",
      n: 585013,
      withSyn: 263309,
      open: true,
      children: [
        { name: "Arachnida", rank: "class", uri: A + "Arachnida", n: 68372, withSyn: 28660 },
        {
          name: "Insecta",
          rank: "class",
          uri: A + "Insecta",
          n: 460796,
          withSyn: 207722,
          open: true,
          children: [
            {
              name: "Coleoptera",
              rank: "order",
              uri: A + "Coleoptera",
              n: 145484,
              withSyn: 66385,
              open: true,
              children: [
                { name: "Carabidae", rank: "family", uri: A + "Carabidae", n: 16696, withSyn: 9468 },
                {
                  name: "Scarabaeidae",
                  rank: "family",
                  uri: A + "Scarabaeidae",
                  n: 15574,
                  withSyn: 8274,
                  open: true,
                  tools:
                    `<div class="tree-row-tools"><progress></progress> Loading the genera of Scarabaeidae…</div>`,
                },
                staph,
                {
                  name: "Tenebrionidae",
                  rank: "family",
                  uri: A + "Tenebrionidae",
                  n: 3287,
                  withSyn: 1391,
                  open: true,
                  tools:
                    `<div class="tree-row-tools"><span class="error">The endpoint did not answer (504 Gateway Timeout).</span><button>Try again</button></div>`,
                },
              ],
            },
            { name: "Diptera", rank: "order", uri: A + "Diptera", n: 61866, withSyn: 26915 },
            { name: "Hymenoptera", rank: "order", uri: A + "Hymenoptera", n: 93413, withSyn: 42058 },
          ],
        },
      ],
    },
    { name: "Chordata", rank: "phylum", uri: A + "Chordata", n: 76067, withSyn: 36346 },
  ]).slice(0, 2);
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
    crumb("class", "Reptilia"),
    crumb("order", "Dinosauria"),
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
    <div class="note" style="margin-left:0">New: the classification of the searched name; each rank and “Show in tree” open the Browse page at that taxon.</div>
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
