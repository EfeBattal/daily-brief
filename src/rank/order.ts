import type { Article } from "../types.js";

/** A verdict on one article, identified by its position in the list, counting from 1. */
export interface Score {
    id: number;
    score: number;
}

export type ScoreArticles = (articles: Article[]) => Promise<Score[]>;

const MIN_SCORE = 0;
const MAX_SCORE = 10;

/** Returns a sorted copy. */
export function newestFirst(articles: Article[]): Article[] {
    return articles.toSorted((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
}

/**
 * Returns a copy with the highest scores first. Articles with equal scores keep their order.
 *
 * Scores are model output, so they are not trusted: unknown and repeated ids are ignored,
 * and scores are clamped to the valid range. An article the model skipped gets the lowest
 * score, which places it last instead of losing it.
 */
export function highestScoreFirst(articles: Article[], scores: Score[]): Article[] {
    const scoreOf = new Map<Article, number>();
    for (const { id, score } of scores) {
        const article = articles[id - 1];
        if (article && !scoreOf.has(article)) scoreOf.set(article, clampScore(score));
    }
    if (scoreOf.size === 0) throw new Error("The ranking did not score any known article");

    const effectiveScore = (article: Article) => scoreOf.get(article) ?? MIN_SCORE;
    return articles.toSorted((a, b) => effectiveScore(b) - effectiveScore(a));
}

function clampScore(score: number): number {
    return Math.min(MAX_SCORE, Math.max(MIN_SCORE, score));
}
