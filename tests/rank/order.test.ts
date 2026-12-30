import { describe, expect, it } from "vitest";
import { highestScoreFirst, newestFirst } from "../../src/rank/order.js";
import type { Article } from "../../src/types.js";
import { article } from "../helpers/articles.js";

const older = article({ title: "Older", publishedAt: new Date("2026-07-09T08:00:00Z") });
const newer = article({ title: "Newer", publishedAt: new Date("2026-07-09T11:00:00Z") });

const titles = (articles: Article[]) => articles.map((a) => a.title);

describe("newestFirst", () => {
    it("puts the newest article first, leaving the input as it was", () => {
        const input = [older, newer];

        expect(titles(newestFirst(input))).toEqual(["Newer", "Older"]);
        expect(titles(input)).toEqual(["Older", "Newer"]);
    });
});

describe("highestScoreFirst", () => {
    const articles = ["A", "B", "C"].map((title) => article({ title }));

    it("orders by score, matching ids that count from 1", () => {
        const scores = [
            { id: 1, score: 2 },
            { id: 2, score: 5 },
            { id: 3, score: 9 },
        ];
        expect(titles(highestScoreFirst(articles, scores))).toEqual(["C", "B", "A"]);
    });

    it("keeps the given order among equal scores", () => {
        const scores = [
            { id: 1, score: 5 },
            { id: 2, score: 5 },
            { id: 3, score: 5 },
        ];
        expect(titles(highestScoreFirst(articles, scores))).toEqual(["A", "B", "C"]);
    });

    it("places articles the model skipped last instead of dropping them", () => {
        expect(titles(highestScoreFirst(articles, [{ id: 3, score: 1 }]))).toEqual(["C", "A", "B"]);
    });

    it("keeps the first score when an id is repeated", () => {
        const scores = [
            { id: 1, score: 1 },
            { id: 2, score: 5 },
            { id: 1, score: 9 },
        ];
        expect(titles(highestScoreFirst(articles, scores))).toEqual(["B", "A", "C"]);
    });

    it.each([
        ["above 10", { id: 2, score: 99 }, { id: 1, score: 10 }],
        ["below 0", { id: 2, score: 0 }, { id: 1, score: -5 }],
    ])("clamps a score %s, so it only ties with the limit", (_case, second, first) => {
        const order = titles(highestScoreFirst(articles, [second, first]));
        expect(order.indexOf("A")).toBeLessThan(order.indexOf("B"));
    });

    it.each([0, 4, -1, 1.5])("ignores id %d, which matches no article", (id) => {
        const scores = [
            { id, score: 10 },
            { id: 2, score: 2 },
        ];
        expect(titles(highestScoreFirst(articles, scores))).toEqual(["B", "A", "C"]);
    });

    it.each([
        ["there are no scores", []],
        ["no id is known", [{ id: 99, score: 10 }]],
    ])("throws when %s, so the caller can fall back", (_case, scores) => {
        expect(() => highestScoreFirst(articles, scores)).toThrow(
            "did not score any known article",
        );
    });
});
