import { html, LitElement, nothing, type TemplateResult } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";

import "./Icons.ts";
import {
  countRank,
  countRanks,
  isColTaxon,
  isItalicRank,
  partitionChildren,
  type Taxon,
  Taxonomy,
  viewerUrl,
} from "../taxonomy.ts";

/** Long lists are rendered in steps of this many subtaxa. */
const STEP = 200;

/** Lists longer than this can be filtered. */
const FILTER_FROM = 50;

/** A row of the tree: a taxon, or a group of taxa below a taxon. */
type TreeNode = {
  id: number;
  parent?: TreeNode;
  /** absent for a group */
  taxon?: Taxon;
  /** the text of a group */
  label?: string;
  state: "closed" | "loading" | "open" | "error";
  /** whether `children` have been fetched */
  loaded: boolean;
  error?: string;
  children: TreeNode[];
  /** how many of the subtaxa are rendered */
  shown: number;
  filter: string;
};

/**
 * The taxa tree: the classification of the Catalogue of Life, loaded level by
 * level from the SPARQL endpoint, with markers for the taxa treatments give
 * names and synonyms for. Every taxon links to the synonym viewer.
 *
 * Renders into the light DOM, so the page's stylesheet applies.
 */
@customElement("syno-tree")
export class SynoTree extends LitElement {
  /** The SPARQL endpoint to query. */
  @property()
  accessor endpoint = "";

  /** The `server` parameter of the page, passed on in links. */
  @property()
  accessor server: string | null = null;

  /** A CoL taxon to open the tree at. */
  @property()
  accessor taxon: string | null = null;

  @state()
  private accessor roots: TreeNode[] = [];
  @state()
  private accessor rootState: "loading" | "loaded" | "error" = "loading";
  @state()
  private accessor rootError = "";
  /** A problem with the taxon the tree was to open at. */
  @state()
  private accessor notice = "";
  @state()
  private accessor onlyData = false;
  /** The row that takes the keyboard focus. */
  @state()
  private accessor focusId = -1;
  /** The row of the taxon the tree was opened at. */
  @state()
  private accessor currentId = -1;

  private taxonomy!: Taxonomy;
  private abort = new AbortController();
  private nextId = 0;
  private nodes = new Map<number, TreeNode>();

  protected override createRenderRoot() {
    return this;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.abort = new AbortController();
    this.taxonomy = new Taxonomy(this.endpoint);
    this.loadRoots();
  }

  override disconnectedCallback() {
    this.abort.abort();
    super.disconnectedCallback();
  }

  private makeNode(parent: TreeNode | undefined, taxon?: Taxon): TreeNode {
    const node: TreeNode = {
      id: this.nextId++,
      parent,
      // the markers are set on the node's own copy
      taxon: taxon && { ...taxon },
      state: "closed",
      loaded: false,
      children: [],
      shown: STEP,
      filter: "",
    };
    this.nodes.set(node.id, node);
    return node;
  }

  private makeGroup(parent: TreeNode, label: string, taxa: Taxon[]): TreeNode {
    const group = this.makeNode(parent);
    group.label = label;
    group.loaded = true;
    group.children = taxa.map((taxon) => this.makeNode(group, taxon));
    return group;
  }

  private async loadRoots() {
    this.rootState = "loading";
    try {
      const taxa = await this.taxonomy.roots(this.abort.signal);
      this.roots = taxa.map((taxon) => this.makeNode(undefined, taxon));
      this.focusId = this.roots[0]?.id ?? -1;
      this.rootState = "loaded";
    } catch (error) {
      if (this.abort.signal.aborted) return;
      this.rootError = error instanceof Error ? error.message : String(error);
      this.rootState = "error";
      return;
    }
    if (this.taxon && this.roots.length > 0) this.reveal(this.taxon);
  }

  private canExpand(node: TreeNode): boolean {
    if (!node.taxon) return true;
    if (node.taxon.source !== "col") return false;
    // a genus may hold names from treatments also where CoL has no species
    return node.taxon.hasChildren !== false || node.taxon.rank === "genus";
  }

  /** Opens a row, fetching the subtaxa on the first time. */
  private async open(node: TreeNode) {
    if (node.state === "open" || node.state === "loading") return;
    if (node.loaded) {
      node.state = "open";
      this.requestUpdate();
      return;
    }
    const taxon = node.taxon!;
    node.state = "loading";
    this.requestUpdate();
    try {
      const signal = this.abort.signal;
      const [children, extra] = await Promise.all([
        this.taxonomy.children(taxon.uri, signal),
        // the tree is of use without these, so a failure is not reported
        taxon.rank === "genus"
          ? this.taxonomy.namesNotInCol(taxon, signal).catch(() => [])
          : [],
      ]);
      const { listed, placed } = partitionChildren(taxon.rank, children);
      node.children = listed.map((child) => this.makeNode(node, child));
      if (placed.length > 0) {
        node.children.push(this.makeGroup(
          node,
          `${countRanks(placed)} placed directly in ${taxon.name}`,
          placed,
        ));
      }
      if (extra.length > 0) {
        node.children.push(this.makeGroup(
          node,
          "Names from treatments that are not in the Catalogue of Life",
          extra,
        ));
      }
      node.loaded = true;
      node.state = "open";
      this.requestUpdate();
      this.loadMarkers(node, children);
    } catch (error) {
      if (this.abort.signal.aborted) return;
      node.error = error instanceof Error ? error.message : String(error);
      node.state = "error";
      this.requestUpdate();
    }
  }

  /** Marks the subtaxa treatments give names and synonyms for. */
  private async loadMarkers(node: TreeNode, children: Taxon[]) {
    if (children.length === 0) return;
    try {
      const markers = await this.taxonomy.markers(
        node.taxon!.uri,
        children,
        this.abort.signal,
      );
      const apply = (child: TreeNode) => {
        if (!child.taxon) {
          child.children.forEach(apply);
          return;
        }
        const marker = markers.get(child.taxon.uri);
        if (marker) Object.assign(child.taxon, marker);
      };
      node.children.forEach(apply);
      this.requestUpdate();
    } catch (error) {
      // without markers, the names stay in the neutral colour
      if (!this.abort.signal.aborted) console.warn("No markers:", error);
    }
  }

  private close(node: TreeNode) {
    if (node.state === "loading") return;
    node.state = "closed";
    this.requestUpdate();
  }

  /** Opens or closes a row on behalf of the user. */
  private async toggle(node: TreeNode) {
    if (!this.canExpand(node)) return;
    this.focusId = node.id;
    if (node.state === "open" || node.state === "error") {
      this.close(node);
      this.remember(this.taxonNode(node.parent));
    } else {
      this.remember(this.taxonNode(node));
      await this.open(node);
    }
  }

  /** The row itself, or for (a row in) a group the taxon it belongs to. */
  private taxonNode(node: TreeNode | undefined): TreeNode | undefined {
    while (node && !node.taxon) node = node.parent;
    return node;
  }

  /**
   * Keeps the taxon opened last in the address, so that the tree is found as
   * it was left when coming back from the synonym viewer.
   */
  private remember(node: TreeNode | undefined) {
    const url = new URL(document.location.href);
    if (node?.taxon?.source === "col") {
      url.searchParams.set("taxon", node.taxon.uri);
    } else url.searchParams.delete("taxon");
    history.replaceState(null, "", url);
  }

  /** Opens the tree down to a CoL taxon and scrolls to it. */
  private async reveal(uri: string) {
    if (!isColTaxon(uri)) {
      this.notice = "The link does not name a taxon of the Catalogue of Life.";
      return;
    }
    let path: Taxon[];
    try {
      path = await this.taxonomy.path(uri, this.abort.signal);
    } catch (error) {
      if (this.abort.signal.aborted) return;
      this.notice = `The taxon of the link could not be loaded (${
        error instanceof Error ? error.message : String(error)
      }).`;
      return;
    }
    const find = (level: TreeNode[], uri: string): TreeNode | undefined => {
      for (const node of level) {
        if (node.taxon?.uri === uri) return node;
        const inGroup = node.taxon ? undefined : find(node.children, uri);
        if (inGroup) return inGroup;
      }
    };
    let level = this.roots;
    let found: TreeNode | undefined;
    for (const taxon of path) {
      const node = find(level, taxon.uri);
      if (!node) break;
      found = node;
      this.show(node);
      if (this.canExpand(node)) await this.open(node);
      if (node.state !== "open") break;
      level = node.children;
    }
    if (found?.taxon?.uri !== uri) {
      this.notice = path.length === 0
        ? "The taxon of the link is not in the Catalogue of Life data of this endpoint."
        : "The taxon of the link could not be found in the tree.";
    }
    if (!found) return;
    this.currentId = found.id;
    this.focusId = found.id;
    await this.updateComplete;
    this.querySelector(`[data-id="${found.id}"] > .node`)?.scrollIntoView({
      block: "center",
    });
  }

  /** Makes sure a row is rendered: opens its group and extends the list. */
  private show(node: TreeNode) {
    const parent = node.parent;
    if (!parent) return;
    if (!parent.taxon) {
      parent.state = "open";
      this.show(parent);
    }
    const index = parent.children.filter((n) => n.taxon).indexOf(node);
    parent.shown = Math.max(parent.shown, Math.ceil((index + 1) / STEP) * STEP);
    parent.filter = "";
  }

  // KEYBOARD

  private rows(): HTMLElement[] {
    return [...this.querySelectorAll<HTMLElement>('li[role="treeitem"]')];
  }

  private focusRow(row: HTMLElement | undefined) {
    if (!row) return;
    this.focusId = Number(row.dataset.id);
    row.focus();
  }

  private async focusNode(node: TreeNode | undefined) {
    if (!node) return;
    this.focusId = node.id;
    await this.updateComplete;
    this.querySelector<HTMLElement>(`li[data-id="${node.id}"]`)?.focus();
  }

  private async onKeydown(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const target = e.target as HTMLElement;
    // typing in the filter of a list is not navigation
    if (target.closest("input")) return;
    const row = target.closest<HTMLElement>('li[role="treeitem"]');
    const node = row && this.nodes.get(Number(row.dataset.id));
    if (!row || !node) return;
    const rows = this.rows();
    const index = rows.indexOf(row);
    switch (e.key) {
      case "ArrowDown":
        this.focusRow(rows[index + 1]);
        break;
      case "ArrowUp":
        this.focusRow(rows[index - 1]);
        break;
      case "Home":
        this.focusRow(rows[0]);
        break;
      case "End":
        this.focusRow(rows.at(-1));
        break;
      case "ArrowRight":
        if (node.state === "open") this.focusRow(rows[index + 1]);
        else if (this.canExpand(node)) await this.toggle(node);
        break;
      case "ArrowLeft":
        if (node.state === "open" || node.state === "error") {
          await this.toggle(node);
        } else await this.focusNode(node.parent);
        break;
      case "Enter":
      case " ":
        // links and buttons in the row act on their own
        if (target !== row) return;
        if (e.key === "Enter" && node.taxon) {
          row.querySelector<HTMLAnchorElement>(":scope > .node a.name")
            ?.click();
        } else await this.toggle(node);
        break;
      default:
        return;
    }
    e.preventDefault();
  }

  // RENDERING

  private isHidden(node: TreeNode): boolean {
    if (!this.onlyData) return false;
    if (node.taxon) return node.taxon.hasData === false;
    return node.children.every((child) => this.isHidden(child));
  }

  private renderChildren(node: TreeNode, level: number): TemplateResult {
    const taxa = node.children.filter((child) => child.taxon);
    const groups = node.children.filter((child) =>
      !child.taxon && !this.isHidden(child)
    );
    const filter = node.filter.trim().toLowerCase();
    const matching = taxa.filter((child) =>
      !this.isHidden(child) &&
      (!filter || child.taxon!.name.toLowerCase().includes(filter))
    );
    const shown = matching.slice(0, node.shown);
    const ranks = new Set(taxa.map((child) => child.taxon!.rank));
    const what = (count: number) =>
      ranks.size === 1
        ? countRank(count, [...ranks][0])
        : `${count.toLocaleString("en-US")} subtaxa`;
    const owner = this.taxonNode(node)?.taxon?.name ?? "";

    return html`
      <ul role="group">
        ${taxa.length > FILTER_FROM
          ? html`
            <li role="none" class="tree-row-tools">
              <input type="text" placeholder="Filter ${what(taxa.length)}…"
                aria-label="Filter the subtaxa of ${owner}"
                .value=${node.filter}
                @input=${(e: Event) => {
                  node.filter = (e.target as HTMLInputElement).value;
                  node.shown = STEP;
                  this.requestUpdate();
                }}>
              <span>Showing ${shown.length.toLocaleString("en-US")} of
                ${matching.length.toLocaleString("en-US")}${matching.length <
                    taxa.length
                  ? ` (${taxa.length.toLocaleString("en-US")} in total)`
                  : ""}</span>
            </li>
          `
          : nothing}
        ${repeat(
          shown,
          (child) => child.id,
          (child) => this.renderNode(child, level),
        )}
        ${matching.length > shown.length
          ? html`
            <li role="none" class="tree-row-tools">
              <button type="button" @click=${() => {
                node.shown += STEP;
                this.requestUpdate();
              }}>Show ${Math.min(STEP, matching.length - shown.length)
                .toLocaleString("en-US")} more</button>
              <span>${what(matching.length - shown.length)} more</span>
            </li>
          `
          : nothing}
        ${repeat(
          groups,
          (child) => child.id,
          (child) => this.renderNode(child, level),
        )}
        ${node.children.length === 0
          ? html`<li role="none" class="tree-row-tools">No subtaxa.</li>`
          : matching.length === 0 && groups.length === 0
          ? html`<li role="none" class="tree-row-tools">
            ${
            filter
              ? "No subtaxon matches the filter."
              : "No subtaxa with treatment data."
          }
          </li>`
          : nothing}
      </ul>
    `;
  }

  private renderNode(node: TreeNode, level: number): TemplateResult {
    const taxon = node.taxon;
    const expandable = this.canExpand(node);
    const open = node.state === "open";
    const name = taxon?.name ?? node.label ?? "";
    const href = taxon ? viewerUrl(taxon, this.server) : undefined;
    return html`
      <li role="treeitem" data-id=${node.id} aria-level=${level}
        aria-expanded=${expandable ? String(open) : nothing}
        aria-current=${node.id === this.currentId ? "true" : nothing}
        tabindex=${node.id === this.focusId ? 0 : -1}
        @focus=${() => this.focusId = node.id}>
        <div class="node ${taxon ? "" : "group"} ${node.id === this.currentId
          ? "current"
          : ""}">
          ${expandable
            ? html`
              <button class="twisty" type="button" tabindex="-1"
                aria-label="${open ? "Collapse" : "Expand"} ${name}"
                aria-expanded=${String(open)}
                @click=${() => this.toggle(node)}><s-icon
                  icon="chevron"></s-icon></button>
            `
            : html`<span class="leaf-dot" aria-hidden="true">·</span>`}
          <span class="label">
            ${taxon
              ? html`
                <a class="name ${isItalicRank(taxon.rank)
                  ? "italic"
                  : ""} ${taxon.hasData === undefined
                  ? ""
                  : taxon.hasData
                  ? "data"
                  : "nodata"}" tabindex="-1" href=${href!}
                  title="Show ${name} in the synonym viewer">${name}</a>
                ${taxon.authority
                  ? html`<span class="auth">${taxon.authority}</span>`
                  : nothing}
                ${taxon.rank === "unranked"
                  ? nothing
                  : html`<span class="rank">${taxon.rank}</span>`}
                ${taxon.hasSynonyms
                  ? html`
                    <a class="syn" tabindex="-1" href=${href!}
                      title="Synonyms are known for ${name}">synonyms</a>
                  `
                  : nothing}
              `
              : html`
                <span class="name-text"
                  @click=${() => this.toggle(node)}>${name}</span>
              `}
          </span>
        </div>
        ${node.state === "loading"
          ? html`<div class="tree-row-tools"><progress></progress>
            Loading the subtaxa of ${name}…</div>`
          : node.state === "error"
          ? html`<div class="tree-row-tools"><span class="error">The subtaxa
              could not be loaded (${node.error}).</span>
            <button type="button" @click=${() => {
            node.state = "closed";
            this.open(node);
          }}>Try again</button></div>`
          : open
          ? this.renderChildren(node, level + 1)
          : nothing}
      </li>
    `;
  }

  override render() {
    const shortEndpoint = this.endpoint.replace(/^https?:\/\//, "");
    const roots = this.roots.filter((node) => !this.isHidden(node));
    return html`
      <div class="tree-intro">
        <h2>Browse taxa</h2>
        <p>The classification of the
          <a target="_blank" href="https://www.catalogueoflife.org/">Catalogue
            of Life</a>, with the names and synonyms from the treatments in
          <code class="uri">${shortEndpoint}</code>. Subtaxa are loaded when a
          taxon is opened; a click on a name shows it in the synonym viewer.</p>
      </div>
      <div class="tree-legend">
        <span><span class="name data">Name</span> has treatment data</span>
        <span><span class="name nodata">Name</span> in the Catalogue of Life
          only</span>
        <span><span class="syn">synonyms</span> synonyms are known</span>
        <label><input type="checkbox" .checked=${this.onlyData}
            @change=${(e: Event) =>
              this.onlyData = (e.target as HTMLInputElement).checked}>
          Only taxa with treatment data</label>
      </div>
      ${this.notice ? html`<p class="tree-notice">${this.notice}</p>` : nothing}
      ${this.rootState === "loading"
        ? html`<div class="tree-row-tools"><progress></progress> Loading the
          classification…</div>`
        : this.rootState === "error"
        ? html`<div class="tree-row-tools"><span class="error">The
            classification could not be loaded (${this.rootError}).</span>
          <button type="button" @click=${() => this.loadRoots()}>Try
            again</button></div>`
        : this.roots.length === 0
        ? html`<p class="tree-notice">This endpoint has no Catalogue of Life
          data, which the tree is built from. Another endpoint can be chosen in
          the <a href="settings.html">settings</a>.</p>`
        : html`
          <ul role="tree" aria-label="Taxa" @keydown=${this.onKeydown}>
            ${repeat(
              roots,
              (node) => node.id,
              (node) => this.renderNode(node, 1),
            )}
          </ul>
        `}
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "syno-tree": SynoTree;
  }
}
