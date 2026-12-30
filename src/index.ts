import { parseArgs } from "node:util";
import Anthropic from "@anthropic-ai/sdk";
import { loadConfig } from "./config.js";
import { runDailyBrief } from "./daily-brief.js";
import { createDeliverer } from "./deliver/index.js";
import { errorMessage } from "./errors.js";
import { fetchText } from "./http.js";
import { createClaudeScorer } from "./rank/claude.js";

async function main(): Promise<void> {
    const { values: flags } = parseArgs({ options: { preview: { type: "boolean" } } });
    const config = await loadConfig(process.env.CONFIG_PATH ?? "config.yaml");
    const delivery = flags.preview ? { channel: "stdout" as const } : config.delivery;

    await runDailyBrief(config, {
        fetchText,
        scoreArticles: createClaudeScorer(new Anthropic(), config.profile.interests),
        deliverer: createDeliverer(delivery, process.env),
        now: new Date(),
    });
}

main().catch((error: unknown) => {
    console.error(`[main] Failed: ${errorMessage(error)}`);
    process.exitCode = 1;
});
