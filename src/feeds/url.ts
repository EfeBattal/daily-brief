/** Query params that say where a click came from, never which page to show. */
const TRACKING_PARAMS = new Set(["fbclid", "gclid", "ref"]);
const TRACKING_PREFIX = "utm_";

/**
 * Reduce a URL to one canonical form, so that the same page always compares equal:
 * no fragment, no known tracking params, no trailing slash.
 *
 * Unknown params are kept. Missing a tracking param costs a visible duplicate, but
 * dropping a real one would silently merge two different pages.
 *
 * Returns null for anything that is not a web address.
 */
export function normalizeUrl(raw: string): string | null {
    const url = URL.parse(raw);
    if (!url || !["http:", "https:"].includes(url.protocol)) return null;

    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
        const name = key.toLowerCase();
        if (TRACKING_PARAMS.has(name) || name.startsWith(TRACKING_PREFIX)) {
            url.searchParams.delete(key);
        }
    }
    return url.search ? url.href : url.href.replace(/[/?]+$/, "");
}
