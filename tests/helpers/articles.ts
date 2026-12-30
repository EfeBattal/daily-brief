import type { Article, RankedArticle } from "../../src/types.js";

/** The moment every time-dependent test runs at. Default articles are two hours older. */
export const NOW = new Date("2026-07-09T12:00:00Z");

/** A valid, unremarkable article. Override only what the test is about. */
export function article(overrides: Partial<Article> = {}): Article {
    return {
        source: "Test Feed",
        title: "Title",
        url: "https://example.com/a",
        publishedAt: new Date("2026-07-09T10:00:00Z"),
        ...overrides,
    };
}

export function rankedArticle(overrides: Partial<RankedArticle> = {}): RankedArticle {
    return { ...article(), score: 5, ...overrides };
}
