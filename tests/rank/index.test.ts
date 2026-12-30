import { describe, expect, it, vi } from "vitest";
import { rankArticles } from "../../src/rank/index.js";
import type { Article } from "../../src/types.js";
import { article, NOW } from "../helpers/articles.js";

const older = article({ title: "Older", publishedAt: new Date("2026-07-09T08:00:00Z") });
const newer = article({ title: "Newer", publishedAt: new Date("2026-07-09T11:00:00Z") });

const titles = (articles: Article[]) => articles.map((a) => a.title);

describe("rankArticles", () => {
    it("orders by relevance when scoring succeeds", async () => {
        const ranking = await rankArticles([older, newer], 10, async (candidates) =>
            candidates.map((a, index) => ({ id: index + 1, score: a.title === "Older" ? 9 : 1 })),
        );

        expect(ranking.order).toBe("relevance");
        expect(titles(ranking.articles)).toEqual(["Older", "Newer"]);
    });

    it.each([
        ["scoring fails", () => Promise.reject(new Error("API is down"))],
        ["no usable score comes back", () => Promise.resolve([])],
    ])("falls back to newest first when %s", async (_case, scoreArticles) => {
        const log = vi.spyOn(console, "error").mockImplementation(() => {});
        const ranking = await rankArticles([older, newer], 10, scoreArticles);

        expect(ranking.order).toBe("recency");
        expect(titles(ranking.articles)).toEqual(["Newer", "Older"]);
        expect(log).toHaveBeenCalledOnce();
    });

    it("sends at most 100 candidates, keeping the newest", async () => {
        const articles = Array.from({ length: 101 }, (_, minutesAgo) =>
            article({
                title: `${minutesAgo}`,
                publishedAt: new Date(NOW.getTime() - minutesAgo * 60_000),
            }),
        );
        const scoreArticles = vi.fn(async () => [{ id: 1, score: 5 }]);
        await rankArticles(articles.toReversed(), 10, scoreArticles);

        expect(scoreArticles).toHaveBeenCalledWith(articles.slice(0, 100));
    });
});
