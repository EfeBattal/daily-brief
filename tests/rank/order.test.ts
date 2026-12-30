import { describe, expect, it } from "vitest";
import { rankByRecency, rankByScore } from "../../src/rank/order.js";
import { article } from "../helpers/articles.js";

const older = article({
    url: "https://example.com/older",
    publishedAt: new Date("2026-07-09T08:00:00Z"),
});
const newer = article({
    url: "https://example.com/newer",
    publishedAt: new Date("2026-07-09T11:00:00Z"),
});

const urls = (articles: { url: string }[]) => articles.map((a) => a.url);

describe("rankByRecency", () => {
    it("puts the newest story first", () => {
        expect(urls(rankByRecency([older, newer], 10))).toEqual([newer.url, older.url]);
    });

    it("keeps at most the requested number of stories", () => {
        expect(urls(rankByRecency([older, newer], 1))).toEqual([newer.url]);
    });

    it("leaves the input array in its original order", () => {
        const input = [older, newer];
        rankByRecency(input, 10);
        expect(input).toEqual([older, newer]);
    });
});

describe("rankByScore", () => {
    it("puts the highest score first, matching ids that count from 1", () => {
        const scores = [
            { id: 1, score: 9 },
            { id: 2, score: 3 },
        ];
        expect(rankByScore([older, newer], scores, 10)).toEqual([
            { ...older, score: 9 },
            { ...newer, score: 3 },
        ]);
    });

    it("breaks ties in favour of the newer story", () => {
        const scores = [
            { id: 1, score: 5 },
            { id: 2, score: 5 },
        ];
        expect(urls(rankByScore([older, newer], scores, 10))).toEqual([newer.url, older.url]);
    });

    it("keeps at most the requested number of stories", () => {
        const scores = [{ id: 1, score: 9 }];
        expect(urls(rankByScore([older, newer], scores, 1))).toEqual([older.url]);
    });

    it.each([0, 3, -1, 1.5])("ignores id %d, which matches no article", (id) => {
        const scores = [
            { id, score: 10 },
            { id: 1, score: 2 },
        ];
        expect(rankByScore([older, newer], scores, 10)).toEqual([
            { ...older, score: 2 },
            { ...newer, score: 0 },
        ]);
    });

    it("keeps the first score when an id is repeated", () => {
        const scores = [
            { id: 1, score: 8 },
            { id: 1, score: 1 },
        ];
        expect(rankByScore([older], scores, 10)).toEqual([{ ...older, score: 8 }]);
    });

    it("clamps scores to the range 0 to 10", () => {
        const scores = [
            { id: 1, score: 11 },
            { id: 2, score: -4 },
        ];
        expect(rankByScore([older, newer], scores, 10).map((a) => a.score)).toEqual([10, 0]);
    });

    it("places stories the model skipped last instead of dropping them", () => {
        const scores = [{ id: 1, score: 1 }];
        expect(urls(rankByScore([older, newer], scores, 10))).toEqual([older.url, newer.url]);
    });

    it.each([
        ["there are no scores", []],
        ["no id is known", [{ id: 99, score: 10 }]],
    ])("throws when %s, so the caller can fall back", (_case, scores) => {
        expect(() => rankByScore([older], scores, 10)).toThrow("did not score any known article");
    });
});
