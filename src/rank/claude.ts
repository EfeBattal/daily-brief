import type Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { Article } from "../types.js";
import type { Score } from "./order.js";
import { buildPrompt, SYSTEM_PROMPT } from "./prompt.js";

/** Scoring short snippets is simple, high-volume work, so the smallest model fits it. */
const MODEL = "claude-haiku-5-5";
const MAX_OUTPUT_TOKENS = 8192;
const TIMEOUT_MS = 60_000;

/**
 * The model returns ids instead of articles, so it cannot alter a headline or invent a
 * link. Scores carry no range here: one stray value would reject the whole response,
 * whereas clamping it later costs nothing.
 */
const ScoresSchema = z.object({
    scores: z.array(z.object({ id: z.number(), score: z.number() })),
});

export type ScoreArticles = (articles: Article[]) => Promise<Score[]>;

export function createClaudeScorer(client: Anthropic, interests: string): ScoreArticles {
    return async (articles) => {
        const response = await client.messages.parse(
            {
                model: MODEL,
                max_tokens: MAX_OUTPUT_TOKENS,
                // On by default, and it would compete with the scores for the same tokens.
                thinking: { type: "disabled" },
                system: SYSTEM_PROMPT,
                messages: [{ role: "user", content: buildPrompt(articles, interests) }],
                output_config: { format: zodOutputFormat(ScoresSchema) },
            },
            { timeout: TIMEOUT_MS },
        );
        const { input_tokens, output_tokens } = response.usage;
        console.log(`[rank] ${MODEL}: ${input_tokens} tokens in, ${output_tokens} out`);

        if (!response.parsed_output) {
            throw new Error(`Claude returned no scores (stop reason: ${response.stop_reason})`);
        }
        return response.parsed_output.scores;
    };
}
