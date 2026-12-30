import type { Config } from "./config.js";
import { describeArticles } from "./describe/index.js";
import { loadFeeds } from "./feeds/index.js";
import type { FetchText } from "./http.js";
import { rankArticles } from "./rank/index.js";
import type { ScoreArticles } from "./rank/order.js";
import { renderDigest } from "./render/index.js";
import type { Deliverer } from "./types.js";

/** Everything the pipeline needs from the outside world. */
export interface Dependencies {
    fetchText: FetchText;
    scoreArticles: ScoreArticles;
    deliverer: Deliverer;
    now: Date;
}

/** Collect, rank, describe, render and deliver one digest. */
export async function runDailyBrief(
    { feeds, digest }: Config,
    { fetchText, scoreArticles, deliverer, now }: Dependencies,
): Promise<void> {
    const { articles, failedFeeds } = await loadFeeds(feeds, digest.lookbackHours, now, fetchText);
    if (articles.length === 0) {
        // Fails the run, so that a missing digest is always reported and never a mystery.
        const failures =
            failedFeeds.length > 0 ? ` (could not load: ${failedFeeds.join(", ")})` : "";
        throw new Error(`There are no recent stories to send${failures}`);
    }

    const ranking = await rankArticles(articles, digest.maxStories, scoreArticles);
    const described = await describeArticles(ranking.articles, fetchText);
    const content = { ranking: { ...ranking, articles: described }, failedFeeds };
    const rendered = renderDigest({ ...content, now, timezone: digest.timezone });
    const outcome = await deliverer.deliver(rendered);
    console.log(
        outcome === "delivered"
            ? `[main] Delivered ${described.length} stories via ${deliverer.name}`
            : `[main] The digest for ${rendered.date} was already sent, so nothing was sent now`,
    );
}
