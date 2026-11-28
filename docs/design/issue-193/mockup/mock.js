// Renders the static design sketches for issue 193. Data: Qlever, 2026-11-27.
const fmt = (n) => n.toLocaleString("en-US");
const TN = "https://taxon-name.plazi.org/id/";
const chevron =
  '<svg viewBox="0 -960 960 960"><path fill="currentcolor" d="M504-480 320-664l56-56 240 240-240 240-56-56 184-184Z"/></svg>';
const icons = {
  settings:
    '<svg viewBox="0 -960 960 960" style="height:1.5rem"><g fill="currentcolor" transform="scale(40) translate(0 -24)"><path d="M12,8A4,4 0 0,1 16,12A4,4 0 0,1 12,16A4,4 0 0,1 8,12A4,4 0 0,1 12,8M12,10A2,2 0 0,0 10,12A2,2 0 0,0 12,14A2,2 0 0,0 14,12A2,2 0 0,0 12,10M10,22C9.75,22 9.54,21.82 9.5,21.58L9.13,18.93C8.5,18.68 7.96,18.34 7.44,17.94L4.95,18.95C4.73,19.03 4.46,18.95 4.34,18.73L2.34,15.27C2.21,15.05 2.27,14.78 2.46,14.63L4.57,12.97L4.5,12L4.57,11L2.46,9.37C2.27,9.22 2.21,8.95 2.34,8.73L4.34,5.27C4.46,5.05 4.73,4.96 4.95,5.05L7.44,6.05C7.96,5.66 8.5,5.32 9.13,5.07L9.5,2.42C9.54,2.18 9.75,2 10,2H14C14.25,2 14.46,2.18 14.5,2.42L14.87,5.07C15.5,5.32 16.04,5.66 16.56,6.05L19.05,5.05C19.27,4.96 19.54,5.05 19.66,5.27L21.66,8.73C21.79,8.95 21.73,9.22 21.54,9.37L19.43,11L19.5,12L19.43,13L21.54,14.63C21.73,14.78 21.79,15.05 21.66,15.27L19.66,18.73C19.54,18.95 19.27,19.04 19.05,18.95L16.56,17.95C16.04,18.34 15.5,18.68 14.87,18.93L14.5,21.58C14.46,21.82 14.25,22 14,22H10M11.25,4L10.88,6.61C9.68,6.86 8.62,7.5 7.85,8.39L5.44,7.35L4.69,8.65L6.8,10.2C6.4,11.37 6.4,12.64 6.8,13.8L4.68,15.36L5.43,16.66L7.86,15.62C8.63,16.5 9.68,17.14 10.87,17.38L11.24,20H12.76L13.13,17.39C14.32,17.14 15.37,16.5 16.14,15.62L18.57,16.66L19.32,15.36L17.2,13.81C17.6,12.64 17.6,11.37 17.2,10.2L19.31,8.65L18.56,7.35L16.15,8.39C15.38,7.5 14.32,6.86 13.12,6.62L12.75,4H11.25Z"/></g></svg>',
  info:
    '<svg viewBox="0 -960 960 960" style="height:1.5rem"><g fill="currentcolor" transform="scale(40) translate(0 -24)"><path d="M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z"/></g></svg>',
};

export function header(active) {
  const page = (id, label, href) =>
    `<a class="${active === id ? "active" : "inactive"}" href="${href}">${label}</a>`;
  return `<header><nav class="center">
    <h1><a href="/">SynoSpecies</a></h1>
    <div class="pages">${page("search", "Search", "index.html")}${
    page("tree", "Browse", "tree.html")
  }${page("sparql", "SPARQL", "advanced.html")}</div>
    <div class="tools">
      <button class="icon-button" type="button">${icons.settings}</button>
      <a class="icon-button" href="info.html">${icons.info}</a>
    </div>
    <a href="http://plazi.org/"><img src="./assets/logo.png" alt="Plazi" class="logo plazi"></a>
    <a href="https://factsmission.com"><img src="./assets/FactsMissionTEO.png" alt="FactsMission" class="logo fm"></a>
  </nav></header>`;
}

/**
 * node: { name, rank, col?, tn?, auth?, data?, syn?, n?, withT?, open?,
 *         children?, group?, current?, pendingCounts?, tools?, after?, tag? }
 * data: treatments have a name matching this CoL taxon.
 */
const COL = "https://www.catalogueoflife.org/data/taxon/";
export function node(n) {
  const italic = ["genus", "species"].includes(n.rank);
  const expandable = n.rank !== "species";
  const twisty = expandable
    ? `<button class="twisty" aria-expanded="${!!n.open}" aria-label="${
      n.open ? "Collapse" : "Expand"
    } ${n.name}">${chevron}</button>`
    : `<span class="leaf-dot">·</span>`;
  const href = n.col
    ? `index.html?q=${encodeURIComponent(COL + n.col)}`
    : n.tn
    ? `index.html?q=${encodeURIComponent(TN + n.tn)}`
    : "#";
  const name = n.group
    ? `<span class="name-text">${n.name}</span>`
    : `<a class="name${italic ? " italic" : ""}${n.data ? "" : " nodata"}" href="${href}"
         title="Show ${n.name} in the synonym viewer">${n.name}</a>`;
  const auth = n.auth ? `<span class="auth">${n.auth}</span>` : "";
  const rank = n.group ? "" : `<span class="rank">${n.rank}</span>`;
  const tag = n.tag ? `<span class="tag">${n.tag}</span>` : "";
  const syn = n.syn
    ? `<a class="syn" href="${href}" title="Synonyms are known for this taxon">synonyms</a>`
    : "";
  let counts = "";
  if (n.pendingCounts) counts = `<span class="pending"></span>`;
  else if (n.n !== undefined) {
    counts = n.withT === undefined
      ? `${fmt(n.n)}`
      : `<b>${fmt(n.withT)}</b> / ${fmt(n.n)}<span class="long"> species</span>`;
  }
  const kids = n.open
    ? `<ul role="group">${n.tools ?? ""}${(n.children ?? []).map(node).join("")}${
      n.after ?? ""
    }</ul>`
    : "";
  return `<li role="treeitem" aria-expanded="${!!n.open}">
    <div class="node${n.group ? " bucket" : ""}${n.current ? " current" : ""}">${twisty}<span class="label">${name}${auth}${rank}${tag}${syn}</span><span class="counts">${counts}</span></div>
    ${kids}</li>`;
}

export const legend = `<div class="tree-legend">
  <span><b style="color:var(--accent)">Name</b> has treatment data</span>
  <span><span style="color:var(--text-color-muted)">Name</span> in the Catalogue of Life only</span>
  <span><a class="syn">synonyms</a> synonyms are known</span>
  <label class="only"><input type="checkbox"> Only taxa with treatment data</label>
  <span class="cols"><b style="color:var(--accent)">with treatments</b> / species in CoL</span>
</div>`;
