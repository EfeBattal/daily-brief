import type { Article, RankedArticle } from "../types.js";

/** A model's verdict on one article, identified by its number in the prompt. */
export interface Score {
    id: number;
    score: number;
}

const MIN_SCORE = 0;
const MAX_SCORE = 10;

/** Newest first. The order used whenever a relevance ranking is not available. */
export function rankByRecency(articles: Article[], maxStories: number): RankedArticle[] {
    return newestFirst(articles)
        .slice(0, maxStories)
        .map((article) => ({ ...article, score: MIN_SCORE }));
}

/**
 * Order articles by score, newest first among equals. Ids count from 1.
 *
 * Scores are model output, so they are not trusted: unknown and repeated ids are
 * ignored, and scores are clamped to the valid range. An article the model skipped
 * scores zero, which places it last instead of losing it.
 */
export function rankByScore(
    articles: Article[],
    scores: Score[],
    maxStories: number,
): RankedArticle[] {
    const scoreById = new Map<number, number>();
    for (const { id, score } of scores) {
        const isKnown = articles[id - 1] !== undefined;
        if (isKnown && !scoreById.has(id)) scoreById.set(id, clampScore(score));
    }
    if (scoreById.size === 0) throw new Error("The ranking did not score any known article");

    const scored = articles.map((article, index) => ({
        ...article,
        score: scoreById.get(index + 1) ?? MIN_SCORE,
    }));
    return newestFirst(scored)
        .sort((a, b) => b.score - a.score)
        .slice(0, maxStories);
}

/** Returns a sorted copy. */
export function newestFirst<T extends Article>(articles: T[]): T[] {
    return articles.toSorted((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
}

function clampScore(score: number): number {
    return Math.min(MAX_SCORE, Math.max(MIN_SCORE, score));
}
