/**
 * The classification shown in the taxa tree: the Catalogue of Life (CoL) tree
 * held in the SPARQL endpoint, with the names and synonyms from the Plazi
 * treatments attached to it by name.
 */

/** A node of the tree: a CoL taxon, or a name only treatments give. */
export type Taxon = {
  /** CoL taxon IRI, or the taxon-name IRI for a name that is not in CoL */
  uri: string;
  source: "col" | "treatment";
  /** as given by CoL, e.g. "family", "subspecies", "unranked" */
  rank: string;
  /** without the authorship */
  name: string;
  authority?: string;
  kingdom?: string;
  /** whether the taxon has subtaxa; undefined if not known */
  hasChildren?: boolean;
  /** whether treatments give a name for this taxon; undefined while unknown */
  hasData?: boolean;
  /** whether CoL or treatments give synonyms; undefined while unknown */
  hasSynonyms?: boolean;
};

/** What the marker queries find out about a taxon. */
export type Marker = { hasData: boolean; hasSynonyms: boolean };

const COL_TAXON = "https://www.catalogueoflife.org/data/taxon/";

/** Viruses have no rank in CoL, so they are not found as a domain. */
const UNRANKED_ROOTS = [COL_TAXON + "L2TCC"];

const PREFIXES = `PREFIX dwc: <http://rs.tdwg.org/dwc/terms/>
PREFIX dwcFP: <http://filteredpush.org/ontologies/oa/dwcFP#>
PREFIX trt: <http://plazi.org/vocab/treatment#>
`;

/** Binds ?t to treatments giving synonymy for the taxon name ?tn. */
const SYNONYMY = `OPTIONAL {
    ?tc trt:hasTaxonName ?tn .
    { ?t trt:deprecates ?tc }
    UNION
    { ?t trt:definesTaxonConcept|trt:augmentsTaxonConcept ?tc ; trt:deprecates ?other }
  }`;

/**
 * Kingdoms named alike by CoL and the treatments. For the others (prokaryotes
 * and viruses) names are matched without regard to the kingdom.
 */
const SHARED_KINGDOMS = new Set([
  "Animalia",
  "Plantae",
  "Fungi",
  "Chromista",
  "Protozoa",
]);

/** Names in one VALUES block; keeps the GET request URLs short. */
const VALUES_BATCH = 100;

// RANKS

/**
 * Ranks from high to low, in tiers. A subtaxon more than one tier below its
 * parent (a genus directly in an order) counts as "placed directly".
 */
const TIERS: string[][] = [
  ["domain", "realm", "superkingdom"],
  ["kingdom", "subkingdom", "infrakingdom"],
  [
    "superphylum",
    "phylum",
    "subphylum",
    "infraphylum",
    "parvphylum",
    "microphylum",
    "nanophylum",
  ],
  [
    "gigaclass",
    "megaclass",
    "superclass",
    "class",
    "subclass",
    "infraclass",
    "subterclass",
    "parvclass",
  ],
  [
    "superdivision",
    "division",
    "subdivision",
    "infradivision",
    "superlegion",
    "legion",
    "sublegion",
    "infralegion",
    "supercohort",
    "cohort",
    "subcohort",
    "infracohort",
    "gigaorder",
    "magnorder",
    "grandorder",
    "mirorder",
    "superorder",
    "order",
    "nanorder",
    "hypoorder",
    "minorder",
    "suborder",
    "infraorder",
    "parvorder",
  ],
  [
    "megafamily",
    "grandfamily",
    "superfamily",
    "epifamily",
    "family",
    "subfamily",
    "infrafamily",
    "supertribe",
    "tribe",
    "subtribe",
    "infratribe",
  ],
  [
    "supergenus",
    "genus",
    "subgenus",
    "infragenus",
    "supersection",
    "section",
    "subsection",
    "superseries",
    "series",
    "subseries",
  ],
  [
    "species aggregate",
    "species",
    "infraspecific name",
    "grex",
    "klepton",
    "subspecies",
    "cultivar group",
    "convariety",
    "infrasubspecific name",
    "proles",
    "natio",
    "aberration",
    "morph",
    "supervariety",
    "variety",
    "subvariety",
    "superform",
    "form",
    "subform",
    "pathovar",
    "biovar",
    "chemovar",
    "morphovar",
    "phagovar",
    "serovar",
    "chemoform",
    "forma specialis",
    "lusus",
    "cultivar",
    "mutatio",
    "strain",
  ],
];

const RANK_POSITION = new Map<string, { tier: number; order: number }>();
TIERS.forEach((ranks, tier) =>
  ranks.forEach((rank, i) =>
    RANK_POSITION.set(rank, { tier, order: tier * 100 + i })
  )
);

const GENUS_TIER = 6;
const SPECIES_TIER = 7;

/** CoL qualifies some ranks by code, e.g. "series zoology". */
function plainRank(rank: string): string {
  return rank.replace(/ (zoology|botany)$/, "");
}

/** The tier of a rank (0 = domain … 7 = species and below), if known. */
export function rankTier(rank: string): number | undefined {
  return RANK_POSITION.get(plainRank(rank))?.tier;
}

function rankOrder(rank: string): number {
  return RANK_POSITION.get(plainRank(rank))?.order ?? Infinity;
}

/** Whether names of this rank are set in italics. */
export function isItalicRank(rank: string): boolean {
  const tier = rankTier(rank);
  return tier !== undefined && tier >= GENUS_TIER;
}

/** By rank from high to low, then by name. */
export function compareTaxa(a: Taxon, b: Taxon): number {
  return rankOrder(a.rank) - rankOrder(b.rank) ||
    a.name.localeCompare(b.name, "en");
}

/** The ranks treatments use for the names between the main ranks. */
const TREATMENT_RANKS: Record<string, string> = {
  kingdom: "kingdom",
  subkingdom: "subKingdom",
  phylum: "phylum",
  subphylum: "subPhylum",
  superclass: "superClass",
  class: "class",
  subclass: "subClass",
  infraclass: "infraClass",
  superorder: "superOrder",
  order: "order",
  suborder: "subOrder",
  infraorder: "infraOrder",
  parvorder: "parvOrder",
  superfamily: "superFamily",
  family: "family",
  subfamily: "subFamily",
  supertribe: "superTribe",
  tribe: "tribe",
  subtribe: "subTribe",
  subgenus: "subGenus",
  section: "section",
  subsection: "subSection",
  series: "series",
  subseries: "subSeries",
};

/**
 * The rank under which treatments would give a name of this CoL rank: both the
 * value of `dwc:rank` and the local name of the property holding the name
 * (`dwc:subFamily "Steninae"`). Undefined for ranks treatments do not use.
 */
export function treatmentRank(rank: string): string | undefined {
  return TREATMENT_RANKS[plainRank(rank)];
}

// NAMES

/** CoL gives the authorship as part of the scientific name; removes it. */
export function splitName(scientificName: string, authority?: string): string {
  if (authority && scientificName.endsWith(" " + authority)) {
    return scientificName.slice(0, -authority.length - 1);
  }
  return scientificName;
}

const PLURALS: Record<string, string> = {
  genus: "genera",
  subgenus: "subgenera",
  phylum: "phyla",
  subphylum: "subphyla",
  infraphylum: "infraphyla",
  species: "species",
  subspecies: "subspecies",
  series: "series",
};

/** "1 family", "259 genera" */
export function countRank(count: number, rank: string): string {
  const number = count.toLocaleString("en-US");
  rank = plainRank(rank);
  if (count === 1) return `${number} ${rank}`;
  const plural = PLURALS[rank] ??
    (/[^aeiou]y$/.test(rank)
      ? rank.slice(0, -1) + "ies"
      : /(s|x)$/.test(rank)
      ? rank + "es"
      : rank + "s");
  return `${number} ${plural}`;
}

/** "103 families and 7,869 genera", ranks from high to low */
export function countRanks(taxa: Taxon[]): string {
  const counts = new Map<string, number>();
  for (const taxon of taxa) {
    counts.set(taxon.rank, (counts.get(taxon.rank) ?? 0) + 1);
  }
  const parts = [...counts]
    .sort(([a], [b]) => rankOrder(a) - rankOrder(b))
    .map(([rank, count]) => countRank(count, rank));
  if (parts.length <= 1) return parts.join("");
  return parts.slice(0, -1).join(", ") + " and " + parts.at(-1);
}

// GROUPING

/**
 * Splits the subtaxa of a taxon into those listed directly and those CoL
 * places more than one tier below the parent, such as the genera directly in
 * an order, which are shown as a group after the others.
 */
export function partitionChildren(
  parentRank: string | undefined,
  children: Taxon[],
): { listed: Taxon[]; placed: Taxon[] } {
  const sorted = children.toSorted(compareTaxa);
  const tiers = children.map((c) => rankTier(c.rank)).filter((t) =>
    t !== undefined
  );
  if (tiers.length === 0) return { listed: sorted, placed: [] };
  const parentTier = parentRank === undefined
    ? undefined
    : rankTier(parentRank);
  // without a known parent rank, the highest tier among the subtaxa counts
  const limit = (parentTier ?? Math.min(...tiers) - 1) + 1;
  const listed: Taxon[] = [];
  const placed: Taxon[] = [];
  for (const child of sorted) {
    const tier = rankTier(child.rank);
    (tier !== undefined && tier > limit ? placed : listed).push(child);
  }
  // a taxon with nothing but directly placed subtaxa lists them as usual
  if (listed.length === 0) return { listed: sorted, placed: [] };
  return { listed, placed };
}

// SPARQL

/** Whether `uri` can be put between angle brackets in a query. */
export function isIri(uri: string): boolean {
  return /^https?:\/\/[^\s<>"{}|\\^`]+$/.test(uri);
}

function iri(uri: string): string {
  if (!isIri(uri)) throw new Error(`Not a valid IRI: ${uri}`);
  return `<${uri}>`;
}

/** A string as SPARQL literal. */
export function literal(value: string): string {
  return '"' +
    value.replace(
      /[\\"\n\r\t]/g,
      (c) =>
        ({ "\\": "\\\\", '"': '\\"', "\n": "\\n", "\r": "\\r", "\t": "\\t" })[
          c
        ]!,
    ) +
    '"';
}

type Row = Record<string, string | undefined>;

/** The link to the synonym viewer for a taxon. */
export function viewerUrl(taxon: Taxon, server?: string | null): string {
  const params = new URLSearchParams({ q: taxon.uri, label: taxon.name });
  // synonyms known only from CoL are part of what the tree marks
  params.append("show_col", "");
  if (server) params.append("server", server);
  return "index.html?" + params.toString().replaceAll("show_col=", "show_col");
}

/** The link to the tree opened at a CoL taxon. */
export function treeUrl(uri: string, server?: string | null): string {
  const params = new URLSearchParams({ taxon: uri });
  if (server) params.append("server", server);
  return "tree.html?" + params;
}

/** Whether the IRI is one of a CoL taxon. */
export function isColTaxon(uri: string): boolean {
  return uri.startsWith(COL_TAXON) && isIri(uri);
}

/**
 * Queries a SPARQL endpoint for the classification. Results are kept for the
 * lifetime of the object; failed queries are not.
 */
export class Taxonomy {
  private cache = new Map<string, Promise<unknown>>();

  constructor(readonly endpoint: string) {}

  private async select(query: string, signal?: AbortSignal): Promise<Row[]> {
    const url = new URL(this.endpoint, document.baseURI);
    url.searchParams.set("query", PREFIXES + query);
    const response = await fetch(url, {
      headers: { accept: "application/sparql-results+json" },
      signal,
    });
    if (!response.ok) {
      throw new Error(
        `${response.status} ${response.statusText}`.trim(),
      );
    }
    const json = await response.json();
    if (!Array.isArray(json?.results?.bindings)) {
      throw new Error("The response is not a SPARQL result");
    }
    return json.results.bindings.map((
      binding: Record<string, { value: string } | undefined>,
    ) =>
      Object.fromEntries(
        Object.entries(binding).map(([key, term]) => [key, term?.value]),
      )
    );
  }

  /** Runs `load` once per key; an aborted or failed load can be repeated. */
  private cached<T>(key: string, load: () => Promise<T>): Promise<T> {
    const known = this.cache.get(key) as Promise<T> | undefined;
    if (known) return known;
    const result = load();
    this.cache.set(key, result);
    result.catch(() => this.cache.delete(key));
    return result;
  }

  private toTaxon(row: Row): Taxon {
    return {
      uri: row.c!,
      source: "col",
      rank: row.rank ?? "unranked",
      name: splitName(row.name ?? row.c!, row.authority),
      authority: row.authority,
      kingdom: row.kingdom,
      hasChildren: row.kids === undefined ? undefined : row.kids === "true",
    };
  }

  /** The top of the CoL tree; empty if the endpoint has no CoL data. */
  roots(signal?: AbortSignal): Promise<Taxon[]> {
    return this.cached("roots", async () => {
      const rows = await this.select(
        `SELECT DISTINCT ?c ?rank ?name ?authority WHERE {
  { ?c dwc:taxonRank "domain" } UNION { VALUES ?c { ${
          UNRANKED_ROOTS.map(iri).join(" ")
        } } }
  ?c dwc:taxonRank ?rank ; dwc:scientificName ?name ; dwc:taxonomicStatus ?status .
  OPTIONAL { ?c dwc:scientificNameAuthorship ?authority }
  FILTER(?status IN ("accepted", "provisionally accepted"))
}`,
        signal,
      );
      const taxa = new Map(rows.map((row) => [row.c!, this.toTaxon(row)]));
      return [...taxa.values()].map((t) => ({ ...t, hasChildren: true }))
        .toSorted(compareTaxa);
    });
  }

  /** The subtaxa of a CoL taxon, without CoL's unranked entries. */
  children(uri: string, signal?: AbortSignal): Promise<Taxon[]> {
    return this.cached("children " + uri, async () => {
      const rows = await this.select(
        `SELECT ?c ?rank ?name ?authority ?kingdom ?kids WHERE {
  ?c dwc:parent ${iri(uri)} ; dwc:taxonRank ?rank ; dwc:scientificName ?name .
  OPTIONAL { ?c dwc:scientificNameAuthorship ?authority }
  OPTIONAL { ?c dwc:kingdom ?kingdom }
  BIND(EXISTS { ?k dwc:parent ?c } AS ?kids)
  FILTER(?rank != "unranked")
}`,
        signal,
      );
      // a taxon with two authorships or kingdoms comes in several rows
      const taxa = new Map(rows.map((row) => [row.c!, this.toTaxon(row)]));
      return [...taxa.values()].toSorted(compareTaxa);
    });
  }

  /**
   * For the subtaxa of a CoL taxon: whether treatments give a name for them,
   * and whether CoL or treatments give synonyms.
   */
  markers(
    uri: string,
    children: Taxon[],
    signal?: AbortSignal,
  ): Promise<Map<string, Marker>> {
    return this.cached("markers " + uri, async () => {
      const parent = iri(uri);
      const tierOf = (t: Taxon) => rankTier(t.rank);
      const queries: Promise<unknown>[] = [];
      const markers = new Map<string, Marker>(
        children.map((c) => [c.uri, { hasData: false, hasSynonyms: false }]),
      );
      const found = (uri: string | undefined, synonyms: boolean) => {
        const marker = uri === undefined ? undefined : markers.get(uri);
        if (!marker) return;
        marker.hasData = true;
        marker.hasSynonyms ||= synonyms;
      };
      const byChild = (where: string) =>
        this.select(
          `SELECT ?c (COUNT(DISTINCT ?t) AS ?syn) WHERE {
  ?c dwc:parent ${parent} ; ${where}
  ${SYNONYMY}
} GROUP BY ?c`,
          signal,
        ).then((rows) =>
          rows.forEach((row) => found(row.c, Number(row.syn) > 0))
        );

      // synonyms according to CoL
      queries.push(
        this.select(
          `SELECT DISTINCT ?c WHERE { ?c dwc:parent ${parent} . ?s dwc:acceptedName ?c }`,
          signal,
        ).then((rows) =>
          rows.forEach((row) => {
            const marker = markers.get(row.c!);
            if (marker) marker.hasSynonyms = true;
          })
        ),
      );

      // species and below, matched by the parts of their name
      if (children.some((c) => c.rank === "species")) {
        queries.push(byChild(
          `dwc:taxonRank "species" ; dwc:genericName ?g ; dwc:specificEpithet ?sp .
  ?tn dwc:genus ?g ; dwc:species ?sp ; dwc:rank "species" ; a dwcFP:TaxonName .`,
        ));
      }
      if (
        children.some((c) => tierOf(c) === SPECIES_TIER && c.rank !== "species")
      ) {
        queries.push(byChild(
          `dwc:genericName ?g ; dwc:specificEpithet ?sp ; dwc:infraspecificEpithet ?infra .
  ?tn dwc:genus ?g ; dwc:species ?sp ; dwc:subSpecies|dwc:variety|dwc:form ?infra ; a dwcFP:TaxonName .`,
        ));
      }
      if (children.some((c) => c.rank === "genus")) {
        queries.push(byChild(
          `dwc:taxonRank "genus" ; dwc:genericName ?g .
  ?tn dwc:genus ?g ; dwc:rank "genus" ; a dwcFP:TaxonName .`,
        ));
      }

      // higher taxa: CoL has their name only together with the authorship, so
      // the names are sent with the query
      const groups = new Map<string, Taxon[]>();
      for (const child of children) {
        const rank = treatmentRank(child.rank);
        if (!rank) continue;
        const kingdom = SHARED_KINGDOMS.has(child.kingdom ?? "")
          ? child.kingdom!
          : "";
        const key = rank + " " + kingdom;
        groups.set(key, [...(groups.get(key) ?? []), child]);
      }
      for (const [key, taxa] of groups) {
        const [rank, kingdom] = key.split(" ");
        const byName = new Map<string, Taxon[]>();
        for (const taxon of taxa) {
          byName.set(taxon.name, [...(byName.get(taxon.name) ?? []), taxon]);
        }
        const names = [...byName.keys()];
        for (let i = 0; i < names.length; i += VALUES_BATCH) {
          const batch = names.slice(i, i + VALUES_BATCH);
          queries.push(
            this.select(
              `SELECT ?name (COUNT(DISTINCT ?t) AS ?syn) WHERE {
  VALUES ?name { ${batch.map(literal).join(" ")} }
  ?tn dwc:${rank} ?name ; dwc:rank ${literal(rank)} ; ${
                kingdom ? `dwc:kingdom ${literal(kingdom)} ; ` : ""
              }a dwcFP:TaxonName .
  ${SYNONYMY}
} GROUP BY ?name`,
              signal,
            ).then((rows) =>
              rows.forEach((row) =>
                byName.get(row.name ?? "")?.forEach((taxon) =>
                  found(taxon.uri, Number(row.syn) > 0)
                )
              )
            ),
          );
        }
      }

      await Promise.all(queries);
      return markers;
    });
  }

  /**
   * The species names treatments give in a genus for which CoL has no name
   * with the same genus and epithet.
   */
  namesNotInCol(genus: Taxon, signal?: AbortSignal): Promise<Taxon[]> {
    return this.cached("names " + genus.uri, async () => {
      const name = literal(genus.name);
      const kingdom = SHARED_KINGDOMS.has(genus.kingdom ?? "")
        ? `dwc:kingdom ${literal(genus.kingdom!)} ; `
        : "";
      const rows = await this.select(
        `SELECT ?tn ?sp (COUNT(DISTINCT ?t) AS ?syn) WHERE {
  ?tn dwc:genus ${name} ; dwc:rank "species" ; ${kingdom}a dwcFP:TaxonName ; dwc:species ?sp .
  FILTER NOT EXISTS { ?col dwc:genericName ${name} ; dwc:specificEpithet ?sp }
  ${SYNONYMY}
} GROUP BY ?tn ?sp`,
        signal,
      );
      return rows.filter((row) => row.tn && isIri(row.tn)).map((
        row,
      ): Taxon => ({
        uri: row.tn!,
        source: "treatment",
        rank: "species",
        name: `${genus.name} ${row.sp}`,
        kingdom: genus.kingdom,
        hasChildren: false,
        hasData: true,
        hasSynonyms: Number(row.syn) > 0,
      })).toSorted(compareTaxa);
    });
  }

  /** A CoL taxon with its ancestors, from the root down to the taxon. */
  path(uri: string, signal?: AbortSignal): Promise<Taxon[]> {
    return this.cached("path " + uri, async () => {
      const rows = await this.select(
        `SELECT ?c ?parent ?rank ?name ?authority ?kingdom WHERE {
  ${iri(uri)} dwc:parent* ?c .
  ?c dwc:taxonRank ?rank ; dwc:scientificName ?name .
  OPTIONAL { ?c dwc:parent ?parent }
  OPTIONAL { ?c dwc:scientificNameAuthorship ?authority }
  OPTIONAL { ?c dwc:kingdom ?kingdom }
}`,
        signal,
      );
      const byUri = new Map(rows.map((row) => [row.c!, row]));
      const path: Taxon[] = [];
      let row = byUri.get(uri);
      while (row && path.length <= rows.length) {
        path.unshift({ ...this.toTaxon(row), hasChildren: true });
        row = row.parent === undefined ? undefined : byUri.get(row.parent);
      }
      return path;
    });
  }
}
