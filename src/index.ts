import Anthropic from "@anthropic-ai/sdk";
import { loadConfig } from "./config.js";
import { StdoutDeliverer } from "./deliver/stdout.js";
import { describeArticles } from "./describe/index.js";
import { errorMessage } from "./errors.js";
import { loadFeeds } from "./feeds/index.js";
import { fetchText } from "./http.js";
import { createClaudeScorer } from "./rank/claude.js";
import { rankArticles } from "./rank/index.js";
import { buildDigest } from "./summarize.js";

async function main(): Promise<void> {
    const config = await loadConfig(process.env.CONFIG_PATH ?? "config.yaml");
    const now = new Date();
    const { maxStories, lookbackHours } = config.digest;
    const { articles } = await loadFeeds(config.feeds, lookbackHours, now, fetchText);
    if (articles.length === 0) {
        console.warn("[main] No stories in the lookback window, so nothing was delivered.");
        return;
    }
    const scoreArticles = createClaudeScorer(new Anthropic(), config.profile.interests);
    const ranking = await rankArticles(articles, maxStories, scoreArticles);
    const stories = await describeArticles(ranking.articles, fetchText);
    await new StdoutDeliverer().deliver(buildDigest(stories, now));
}

main().catch((error: unknown) => {
    console.error("[main] Failed:", errorMessage(error));
    process.exitCode = 1;
});
