import Parser from "rss-parser";
import type { Config } from "./config.js";
import type { Article } from "./types.js";

const parser = new Parser({
    timeout: 15_000,
    headers: {
        "User-Agent": "daily-brief/0.1 (+https://github.com/EfeBattal/daily-brief)",
    },
});

/** Query params that make otherwise-identical URLs look different. */
const TRACKING_PARAMS = new Set([
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "fbclid",
    "gclid",
    "ref",
]);

/**
 * Normalize a URL for deduplication: lowercase host, drop the fragment,
 * strip tracking params, drop a trailing slash.
 * Returns null if the URL is unparseable.
 */
export function normalizeUrl(raw: string): string | null {
    let u: URL;
    try {
        u = new URL(raw);
    } catch {
        return null;
    }
    u.hash = "";
    u.hostname = u.hostname.toLowerCase();
    for (const key of [...u.searchParams.keys()]) {
        if (TRACKING_PARAMS.has(key.toLowerCase())) u.searchParams.delete(key);
    }
    let s = u.toString();
    if (s.endsWith("/")) s = s.slice(0, -1);
    return s;
}

/** Parse a feed item's publication date. Prefers isoDate, falls back to pubDate. */
export function parseItemDate(item: { isoDate?: string; pubDate?: string }): Date | null {
    for (const candidate of [item.isoDate, item.pubDate]) {
        if (!candidate) continue;
        const d = new Date(candidate);
        if (!Number.isNaN(d.getTime())) return d;
    }
    return null;
}

/**
 * Remove duplicate articles by URL (first occurrence wins) and keep only
 * those published within the lookback window.
 */
export function dedupeAndFilter(
    articles: Article[],
    lookbackHours: number,
    now: Date = new Date(),
): Article[] {
    const cutoff = now.getTime() - lookbackHours * 60 * 60 * 1000;
    const maxFuture = now.getTime() + 60 * 60 * 1000;
    const seen = new Set<string>();
    const out: Article[] = [];

    for (const a of articles) {
        const t = a.publishedAt.getTime();
        if (t < cutoff) continue;
        if (t > maxFuture) continue;
        if (seen.has(a.url)) continue;
        seen.add(a.url);
        out.push(a);
    }
    return out;
}

/**
 * Fetch every configured feed concurrently. A failing feed is logged and
 * skipped — one dead feed must never kill the morning run.
 */
export async function fetchAllFeeds(config: Config): Promise<Article[]> {
    const results = await Promise.allSettled(
        config.feeds.map(async (feed) => {
            const parsed = await parser.parseURL(feed.url);
            const articles: Article[] = [];
            for (const item of parsed.items ?? []) {
                const url = item.link ? normalizeUrl(item.link) : null;
                const date = parseItemDate(item);
                const title = item.title?.trim();
                if (!url || !title || !date) continue;
                articles.push({
                    source: feed.name,
                    title,
                    url,
                    publishedAt: date,
                    snippet: item.contentSnippet?.trim().slice(0, 500) || undefined,
                });
            }
            return articles;
        }),
    );

    const all: Article[] = [];
    results.forEach((r, i) => {
        const feedName = config.feeds[i]?.name ?? `feed #${i}`;
        if (r.status === "fulfilled") {
            console.log(`[fetch] ${feedName}: ${r.value.length} items`);
            all.push(...r.value);
        } else {
            console.error(`[fetch] ${feedName} failed: ${String(r.reason)}`);
        }
    });

    const filtered = dedupeAndFilter(all, config.digest.lookbackHours);
    console.log(
        `[fetch] ${all.length} items → ${filtered.length} after dedupe + ${config.digest.lookbackHours}h filter`,
    );
    return filtered;
}
