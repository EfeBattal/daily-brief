import type { Article } from "../types.js";

const HOUR_MS = 60 * 60 * 1000;

/** Publishers' clocks run fast now and then. Anything further ahead is a scheduled post. */
const CLOCK_SKEW_MS = HOUR_MS;

/**
 * Keep articles published within the lookback window, one per URL. The first occurrence
 * wins, so feeds listed earlier in the config take precedence.
 */
export function selectRecent(articles: Article[], lookbackHours: number, now: Date): Article[] {
    const oldest = now.getTime() - lookbackHours * HOUR_MS;
    const newest = now.getTime() + CLOCK_SKEW_MS;
    const seen = new Set<string>();

    return articles.filter(({ url, publishedAt }) => {
        const time = publishedAt.getTime();
        if (time < oldest || time > newest || seen.has(url)) return false;
        seen.add(url);
        return true;
    });
}
