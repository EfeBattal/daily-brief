/** Query params that say where a click came from, never which page to show. */
const TRACKING_PARAMS = new Set(["fbclid", "gclid"]);
const TRACKING_PREFIX = "utm_";

/** Some single-page sites keep the page itself in the fragment, as in "#/topic" or "#!topic". */
const ROUTE_FRAGMENT = /^#[!/]/;

/** An absolute http or https address, or null for anything else. */
export function parseWebUrl(raw: string): string | null {
    const url = URL.parse(raw);
    return url && ["http:", "https:"].includes(url.protocol) ? url.href : null;
}

/**
 * Reduce a web address to a form that comes out equal for the usual variations of a link. It
 * is only for comparing. The reader gets the original link, which is the one known to work.
 *
 * Unknown params are kept. Missing a tracking param costs a visible duplicate, but dropping
 * a real one would silently merge two different pages.
 */
export function dedupeKey(webUrl: string): string {
    const url = new URL(webUrl);
    for (const key of [...url.searchParams.keys()]) {
        const name = key.toLowerCase();
        if (TRACKING_PARAMS.has(name) || name.startsWith(TRACKING_PREFIX)) {
            url.searchParams.delete(key);
        }
    }
    // Sorting also rewrites the query, so differences in encoding disappear.
    url.searchParams.sort();
    const fragment = ROUTE_FRAGMENT.test(url.hash) ? url.hash : "";
    return url.origin + dropTrailingSlashes(url.pathname) + url.search + fragment;
}

function dropTrailingSlashes(path: string): string {
    let end = path.length;
    while (path[end - 1] === "/") end--;
    return path.slice(0, end);
}
