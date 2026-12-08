/**
 * True when `url` points at the given ImageKit file, or at something derived
 * from it (a thumbnail, a transformed rendition). The signer uses this, so a
 * viewer allowed one lesson can never get a signature for another file.
 */
export function isFileUrl(url: string, urlEndpoint: string, filePath: string): boolean {
  let target: URL;
  let endpoint: URL;
  try {
    target = new URL(url);
    endpoint = new URL(urlEndpoint);
  } catch {
    return false;
  }
  if (target.origin !== endpoint.origin) return false;
  // Reject path tricks outright rather than trusting normalisation.
  if (/\/\.\.?(\/|$)/.test(url.split("?")[0])) return false;

  const base = endpoint.pathname.replace(/\/+$/, "");
  if (!target.pathname.startsWith(`${base}/`)) return false;
  // ImageKit allows transformations as a leading path segment: /tr:w-640/...
  const rest = target.pathname.slice(base.length).replace(/^\/tr:[^/]+/, "");
  return rest === filePath || rest.startsWith(`${filePath}/`);
}

/**
 * Removes ImageKit signature parameters. The player derives the poster and
 * thumbnail URLs from the already-signed video URL, then asks to sign them
 * again; a URL carrying two signatures is rejected. Other parameters keep
 * their exact text and order, because ImageKit signs the URL byte for byte.
 */
export function stripSignature(url: string): string {
  const mark = url.indexOf("?");
  if (mark === -1) return url;
  const base = url.slice(0, mark);
  const query = url.slice(mark + 1);
  const kept = query.split("&").filter((pair) => !/^ik-[ts]=/.test(pair));
  return kept.length ? `${base}?${kept.join("&")}` : base;
}
