import type { Article, RankedArticle } from "./types.js";

/** Newest first. The order used whenever a relevance ranking is not available. */
export function rankByRecency(articles: Article[], maxStories: number): RankedArticle[] {
    return articles
        .toSorted((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())
        .slice(0, maxStories)
        .map((article) => ({ ...article, score: 0 }));
}
