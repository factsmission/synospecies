import { html, LitElement, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";

import {
  isColTaxon,
  isItalicRank,
  type Taxon,
  Taxonomy,
  treeUrl,
} from "../taxonomy.ts";

/**
 * The classification of a Catalogue of Life taxon as a row of links into the
 * taxa tree. Shows nothing until the classification is loaded, and nothing
 * at all if it cannot be.
 *
 * Renders into the light DOM, so the page's stylesheet applies.
 */
@customElement("syno-classification")
export class Classification extends LitElement {
  /** The SPARQL endpoint to query. */
  @property()
  accessor endpoint = "";

  /** The `server` parameter of the page, passed on in links. */
  @property()
  accessor server: string | null = null;

  /** The IRI of the CoL taxon. */
  @property()
  accessor taxon = "";

  @state()
  private accessor path: Taxon[] = [];

  private abort?: AbortController;

  protected override createRenderRoot() {
    return this;
  }

  override disconnectedCallback() {
    this.abort?.abort();
    super.disconnectedCallback();
  }

  protected override willUpdate(changed: Map<string, unknown>) {
    if (changed.has("taxon") || changed.has("endpoint")) this.load();
  }

  private async load() {
    this.abort?.abort();
    this.path = [];
    if (!this.endpoint || !isColTaxon(this.taxon)) return;
    const abort = new AbortController();
    this.abort = abort;
    try {
      const path = await new Taxonomy(this.endpoint).path(
        this.taxon,
        abort.signal,
      );
      if (!abort.signal.aborted) this.path = path;
    } catch (error) {
      // the viewer is complete without the classification
      if (!abort.signal.aborted) console.warn("No classification:", error);
    }
  }

  override render() {
    if (this.path.length === 0) return nothing;
    return html`
      <nav aria-label="Classification">
        ${this.path.map((taxon, i) =>
          html`${
            i > 0
              ? html`<span class="sep" aria-hidden="true">›</span>`
              : nothing
          }<span class="crumb">${
            taxon.rank === "unranked"
              ? nothing
              : html`<span class="rank">${taxon.rank}</span>`
          }<a
              style=${isItalicRank(taxon.rank) ? "font-style: italic" : ""}
              href=${treeUrl(taxon.uri, this.server)}
              title="Show ${taxon.name} in the taxa tree">${taxon.name}</a></span>`
        )}
        <a class="in-tree" href=${treeUrl(this.taxon, this.server)}>Show in
          tree →</a>
      </nav>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "syno-classification": Classification;
  }
}
