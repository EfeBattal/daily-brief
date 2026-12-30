import { describe, expect, it } from "vitest";
import { rankByRecency } from "../src/rank.js";
import { article } from "./helpers/articles.js";

const older = article({
    url: "https://example.com/older",
    publishedAt: new Date("2026-07-09T08:00:00Z"),
});
const newer = article({
    url: "https://example.com/newer",
    publishedAt: new Date("2026-07-09T11:00:00Z"),
});

describe("rankByRecency", () => {
    it("puts the newest story first", () => {
        expect(rankByRecency([older, newer], 10).map((a) => a.url)).toEqual([newer.url, older.url]);
    });

    it("keeps at most the requested number of stories", () => {
        expect(rankByRecency([older, newer], 1).map((a) => a.url)).toEqual([newer.url]);
    });

    it("leaves the input array in its original order", () => {
        const input = [older, newer];
        rankByRecency(input, 10);
        expect(input).toEqual([older, newer]);
    });
});
