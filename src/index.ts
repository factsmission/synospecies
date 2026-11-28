import { SparqlEndpoint, SynonymGroup } from "@plazi/synolib";

import { getEndpoint, isTrustedEndpoint } from "./endpoints.ts";
import {
  confirmEndpoint,
  useStoredEndpoint,
} from "./components/EndpointNotice.ts";
import "./components/SettingsMenu.ts";
import "./components/SynoForm.ts";
import { SynoMain } from "./components/SynoMain.ts";

const params = new URLSearchParams(document.location.search);
const HIDE_COL_ONLY_SYNONYMS = !params.has("show_col");
const START_WITH_SUBTAXA = params.has("subtaxa");
const ENDPOINT_URL = getEndpoint();
const NAME = params.get("q");
const NOSYNONYMS = params.has("nosynonyms");

const sparqlEndpoint = new SparqlEndpoint(ENDPOINT_URL);

document.addEventListener("DOMContentLoaded", () => {
  if (!NAME) return;
  if (isTrustedEndpoint(ENDPOINT_URL)) main(NAME);
  else {
    confirmEndpoint(
      document.getElementById("root") as HTMLDivElement,
      ENDPOINT_URL,
      "searches",
      "Search",
      () => main(NAME),
    );
  }
});

// an endpoint chosen in the settings menu applies right away
document.addEventListener("endpoint-change", () => useStoredEndpoint(!!NAME));

function main(name: string) {
  const root = document.getElementById("root") as HTMLDivElement;

  const synoGroup = new SynonymGroup(
    sparqlEndpoint,
    name,
    HIDE_COL_ONLY_SYNONYMS,
    START_WITH_SUBTAXA,
    NOSYNONYMS,
  );

  const synoMain = new SynoMain();
  synoMain.endpoint = ENDPOINT_URL;
  synoMain.synoGroup = synoGroup;
  root.append(synoMain);
}
