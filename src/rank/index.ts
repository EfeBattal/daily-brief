import { errorMessage } from "../errors.js";
import type { Article, Ranking } from "../types.js";
import type { ScoreArticles } from "./claude.js";
import { newestFirst, rankByRecency, rankByScore } from "./order.js";

/** Bounds the size, and so the cost, of a single ranking request. */
const MAX_CANDIDATES = 100;

/**
 * Choose the stories for the digest. If scoring fails for any reason the digest still
 * goes out, ordered by recency, and says so.
 */
export async function rankArticles(
    articles: Article[],
    maxStories: number,
    scoreArticles: ScoreArticles,
): Promise<Ranking> {
    const candidates = newestFirst(articles).slice(0, MAX_CANDIDATES);
    try {
        const scores = await scoreArticles(candidates);
        return { order: "relevance", articles: rankByScore(candidates, scores, maxStories) };
    } catch (error) {
        console.error(`[rank] Falling back to newest first: ${errorMessage(error)}`);
        return { order: "recency", articles: rankByRecency(candidates, maxStories) };
    }
}
