import { html, render } from "lit";

import { getStoredEndpoint, isValidEndpoint } from "../endpoints.ts";

/**
 * Drops the `server` parameter from the address, so that the stored endpoint
 * is used. The page is loaded again if `reload` is set; otherwise only the
 * address changes.
 */
export function useStoredEndpoint(reload: boolean) {
  const target = new URL(document.location.href);
  target.searchParams.delete("server");
  if (!reload) {
    history.replaceState(null, "", target);
    return;
  }
  target.hash = "";
  const current = new URL(document.location.href);
  current.hash = "";
  if (target.href === current.href) document.location.reload();
  else document.location.href = target.href;
}

/**
 * A link may name any endpoint in its `server` parameter. Before showing
 * results from an endpoint that is neither a known one nor the one chosen in
 * the settings, the user is asked to confirm it.
 *
 * @param root the notice is appended to this element
 * @param action what the link does with the endpoint, e.g. "searches"
 * @param button the label of the button to go on, e.g. "Search"
 * @param proceed called once the user chose to use the endpoint
 */
export function confirmEndpoint(
  root: HTMLElement,
  endpoint: string,
  action: string,
  button: string,
  proceed: () => void,
) {
  const notice = document.createElement("div");
  notice.className = "endpoint-notice";
  root.append(notice);

  const useAnyway = () => {
    notice.remove();
    proceed();
  };

  render(
    html`
      ${isValidEndpoint(endpoint)
        ? html`
          <p>
            This link ${action} the SPARQL endpoint
            <code class="uri">${endpoint}</code>, which is not one of the known
            endpoints nor the one chosen in the
            <a href="settings.html">settings</a>. The results would come from
            that server.
          </p>
          <button @click=${useAnyway}>${button} with this endpoint</button>
        `
        : html`<p>
          This link names <code class="uri">${endpoint}</code> as SPARQL
          endpoint, which is not a valid endpoint URL.
        </p>`}
      <button @click=${() => useStoredEndpoint(true)}>Use <code
          class="uri">${getStoredEndpoint().replace("https://", "")}</code>
        instead</button>
    `,
    notice,
  );
}
