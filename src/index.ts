import { loadConfig } from "./config.js";
import { StdoutDeliverer } from "./deliver/stdout.js";
import { fetchAllFeeds } from "./fetch.js";
import { rankByRecency } from "./rank.js";
import { buildDigest } from "./summarize.js";

async function main(): Promise<void> {
    const config = await loadConfig(process.env.CONFIG_PATH ?? "config.yaml");
    const articles = await fetchAllFeeds(config);
    if (articles.length === 0) {
        console.warn("[main] No stories in the lookback window, so nothing was delivered.");
        return;
    }
    const ranked = rankByRecency(articles, config.digest.maxStories);
    await new StdoutDeliverer().deliver(buildDigest(ranked));
}

main().catch((error: unknown) => {
    console.error("[main] Failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
});
