import Anthropic from "@anthropic-ai/sdk";
import { loadConfig } from "./config.js";
import { StdoutDeliverer } from "./deliver/stdout.js";
import { errorMessage } from "./errors.js";
import { fetchAllFeeds } from "./fetch.js";
import { createClaudeScorer } from "./rank/claude.js";
import { rankArticles } from "./rank/index.js";
import { buildDigest } from "./summarize.js";

async function main(): Promise<void> {
    const config = await loadConfig(process.env.CONFIG_PATH ?? "config.yaml");
    const articles = await fetchAllFeeds(config);
    if (articles.length === 0) {
        console.warn("[main] No stories in the lookback window, so nothing was delivered.");
        return;
    }
    const scoreArticles = createClaudeScorer(new Anthropic(), config.profile.interests);
    const ranking = await rankArticles(articles, config.digest.maxStories, scoreArticles);
    await new StdoutDeliverer().deliver(buildDigest(ranking.articles));
}

main().catch((error: unknown) => {
    console.error("[main] Failed:", errorMessage(error));
    process.exitCode = 1;
});
