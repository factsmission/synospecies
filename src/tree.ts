import { getEndpoint, isTrustedEndpoint } from "./endpoints.ts";
import {
  confirmEndpoint,
  useStoredEndpoint,
} from "./components/EndpointNotice.ts";
import "./components/SettingsMenu.ts";
import { SynoTree } from "./components/SynoTree.ts";

const params = new URLSearchParams(document.location.search);
const ENDPOINT_URL = getEndpoint();

document.addEventListener("DOMContentLoaded", () => {
  const root = document.getElementById("root") as HTMLDivElement;
  const main = () => {
    const tree = new SynoTree();
    tree.endpoint = ENDPOINT_URL;
    tree.server = params.get("server");
    tree.taxon = params.get("taxon");
    root.append(tree);
  };
  if (isTrustedEndpoint(ENDPOINT_URL)) main();
  else confirmEndpoint(root, ENDPOINT_URL, "browses", "Browse", main);
});

// an endpoint chosen in the settings menu applies right away
document.addEventListener("endpoint-change", () => useStoredEndpoint(true));
