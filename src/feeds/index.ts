import type { Config } from "../config.js";
import { errorMessage } from "../errors.js";
import type { FetchText } from "../http.js";
import { withRetry } from "../retry.js";
import type { Article } from "../types.js";
import { parseFeed } from "./parse.js";
import { selectRecent } from "./select.js";

const REQUEST = { timeoutMs: 15_000, maxBytes: 10_000_000 };
const RETRY = { attempts: 2, delayMs: 2_000 };

export interface FeedResult {
    articles: Article[];
    /** Names of the feeds that could not be loaded. */
    failedFeeds: string[];
}

/**
 * Load every feed at once and keep the recent articles. A failing feed is reported and
 * skipped, but if all of them fail there is nothing to deliver and this throws.
 */
export async function loadFeeds(
    feeds: Config["feeds"],
    lookbackHours: number,
    now: Date,
    fetchText: FetchText,
): Promise<FeedResult> {
    const results = await Promise.all(
        feeds.map(async ({ name, url }) => {
            try {
                const load = async () => parseFeed(await fetchText(url, REQUEST), name);
                const articles = await withRetry(load, RETRY);
                console.log(`[feeds] ${name}: ${articles.length} articles`);
                return { name, articles };
            } catch (error) {
                console.error(`[feeds] ${name} failed: ${errorMessage(error)}`);
                return { name, articles: null };
            }
        }),
    );

    const failedFeeds = results.filter((r) => r.articles === null).map((r) => r.name);
    if (failedFeeds.length === feeds.length) throw new Error("None of the feeds could be loaded");

    const all = results.flatMap((r) => r.articles ?? []);
    const articles = selectRecent(all, lookbackHours, now);
    console.log(
        `[feeds] ${articles.length} of ${all.length} are new in the last ${lookbackHours}h`,
    );
    return { articles, failedFeeds };
}
