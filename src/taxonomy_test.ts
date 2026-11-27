import { assertEquals } from "@std/assert";

import {
  compareTaxa,
  countRank,
  countRanks,
  isColTaxon,
  isIri,
  isItalicRank,
  literal,
  partitionChildren,
  rankTier,
  splitName,
  type Taxon,
  treatmentRank,
  treeUrl,
  viewerUrl,
} from "./taxonomy.ts";

const taxon = (rank: string, name: string): Taxon => ({
  uri: "https://www.catalogueoflife.org/data/taxon/" + name,
  source: "col",
  rank,
  name,
});

const names = (taxa: Taxon[]) => taxa.map((t) => t.name);

Deno.test("splitName removes the authorship", () => {
  assertEquals(
    splitName("Tyrannosaurus rex Osborn, 1905", "Osborn, 1905"),
    "Tyrannosaurus rex",
  );
  assertEquals(
    splitName(
      "Eukaryota (Chatton, 1925) Whittaker & Margulis, 1978",
      "(Chatton, 1925) Whittaker & Margulis, 1978",
    ),
    "Eukaryota",
  );
  assertEquals(splitName("Chordata", undefined), "Chordata");
  // an authorship that is not at the end of the name is left alone
  assertEquals(splitName("Aus bus", "L."), "Aus bus");
});

Deno.test("ranks are ordered in tiers", () => {
  assertEquals(rankTier("megaclass"), rankTier("class"));
  assertEquals(rankTier("series zoology"), rankTier("genus"));
  assertEquals(rankTier("subspecies"), rankTier("species"));
  assertEquals(rankTier("unranked"), undefined);
  assertEquals(isItalicRank("genus"), true);
  assertEquals(isItalicRank("variety"), true);
  assertEquals(isItalicRank("family"), false);
  assertEquals(isItalicRank("unranked"), false);
});

Deno.test("compareTaxa sorts by rank, then by name", () => {
  const sorted = [
    taxon("genus", "Bus"),
    taxon("family", "Zidae"),
    taxon("unranked", "Aaa"),
    taxon("genus", "Aus"),
    taxon("suborder", "Theropoda"),
  ].toSorted(compareTaxa);
  assertEquals(names(sorted), ["Theropoda", "Zidae", "Aus", "Bus", "Aaa"]);
});

Deno.test("treatmentRank gives the rank as treatments spell it", () => {
  assertEquals(treatmentRank("family"), "family");
  assertEquals(treatmentRank("subfamily"), "subFamily");
  assertEquals(treatmentRank("series zoology"), "series");
  assertEquals(treatmentRank("megaclass"), undefined);
  // genera and species are matched by the parts of their name instead
  assertEquals(treatmentRank("genus"), undefined);
});

Deno.test("countRank and countRanks", () => {
  assertEquals(countRank(1, "genus"), "1 genus");
  assertEquals(countRank(7869, "genus"), "7,869 genera");
  assertEquals(countRank(2, "family"), "2 families");
  assertEquals(countRank(34, "phylum"), "34 phyla");
  assertEquals(countRank(3, "class"), "3 classes");
  assertEquals(countRank(3439, "species"), "3,439 species");
  assertEquals(countRank(2, "suborder"), "2 suborders");
  assertEquals(
    countRanks([
      taxon("genus", "A"),
      taxon("family", "B"),
      taxon("genus", "C"),
      taxon("species", "D"),
    ]),
    "1 family, 2 genera and 1 species",
  );
});

Deno.test("partitionChildren groups taxa placed far below their parent", () => {
  // as in Saurischia: families are listed, genera are placed directly
  const order = partitionChildren("order", [
    taxon("genus", "Aus"),
    taxon("family", "Tyrannosauridae"),
    taxon("suborder", "Theropoda"),
  ]);
  assertEquals(names(order.listed), ["Theropoda", "Tyrannosauridae"]);
  assertEquals(names(order.placed), ["Aus"]);

  // as in Vertebrata: with no classes, families are still placed directly
  const subphylum = partitionChildren("subphylum", [
    taxon("family", "Hybodontidae"),
    taxon("infraphylum", "Gnathostomata"),
  ]);
  assertEquals(names(subphylum.listed), ["Gnathostomata"]);
  assertEquals(names(subphylum.placed), ["Hybodontidae"]);

  // genera in a family and species in a genus are the usual case
  assertEquals(
    partitionChildren("family", [taxon("genus", "Aus")]).placed,
    [],
  );
  assertEquals(
    partitionChildren("genus", [
      taxon("species", "Aus bus"),
      taxon("subspecies", "Aus bus bus"),
    ]).placed,
    [],
  );
});

Deno.test("partitionChildren lists everything if nothing else is there", () => {
  const only = partitionChildren("order", [taxon("genus", "Aus")]);
  assertEquals(names(only.listed), ["Aus"]);
  assertEquals(only.placed, []);
});

Deno.test("partitionChildren copes with unknown ranks", () => {
  // the parent has no rank (Viruses): the highest subtaxa set the level
  const unranked = partitionChildren("unranked", [
    taxon("realm", "Riboviria"),
    taxon("genus", "Aus"),
    taxon("family", "Bidae"),
  ]);
  assertEquals(names(unranked.listed), ["Riboviria"]);
  assertEquals(names(unranked.placed), ["Bidae", "Aus"]);

  // subtaxa without a known rank are listed
  const odd = partitionChildren("family", [
    taxon("clade", "Xa"),
    taxon("genus", "Aus"),
  ]);
  assertEquals(names(odd.listed), ["Aus", "Xa"]);
});

Deno.test("literal escapes what would end the string", () => {
  assertEquals(literal("Aus"), '"Aus"');
  assertEquals(literal('a"b\\c\nd'), '"a\\"b\\\\c\\nd"');
});

Deno.test("isIri rejects what could leave the angle brackets", () => {
  assertEquals(isIri("https://www.catalogueoflife.org/data/taxon/N"), true);
  assertEquals(isIri("http://taxon-name.plazi.org/id/Animalia/Aus_bus"), true);
  assertEquals(isIri("https://example.org/a> ?s ?p ?o . <b"), false);
  assertEquals(isIri("https://example.org/a b"), false);
  assertEquals(isIri("javascript:alert(1)"), false);
  assertEquals(isIri("Tyrannosaurus rex"), false);
  assertEquals(
    isColTaxon("https://www.catalogueoflife.org/data/taxon/N"),
    true,
  );
  assertEquals(isColTaxon("https://example.org/data/taxon/N"), false);
});

Deno.test("links to the viewer and the tree", () => {
  const rex = { ...taxon("species", "TPJ7K"), name: "Tyrannosaurus rex" };
  assertEquals(
    viewerUrl(rex),
    "index.html?q=https%3A%2F%2Fwww.catalogueoflife.org%2Fdata%2Ftaxon%2FTPJ7K&label=Tyrannosaurus+rex&show_col",
  );
  assertEquals(
    viewerUrl(rex, "https://example.org/sparql"),
    "index.html?q=https%3A%2F%2Fwww.catalogueoflife.org%2Fdata%2Ftaxon%2FTPJ7K&label=Tyrannosaurus+rex&show_col&server=https%3A%2F%2Fexample.org%2Fsparql",
  );
  assertEquals(
    treeUrl(rex.uri),
    "tree.html?taxon=https%3A%2F%2Fwww.catalogueoflife.org%2Fdata%2Ftaxon%2FTPJ7K",
  );
});
