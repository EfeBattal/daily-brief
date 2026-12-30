import { describe, expect, it } from "vitest";
import { selectRecent } from "../../src/feeds/select.js";
import { article, NOW } from "../helpers/articles.js";

const published = (iso: string) =>
    article({ url: `https://example.com/${iso}`, publishedAt: new Date(iso) });

describe("selectRecent", () => {
    it("keeps the first of several links to the same page, exactly as published", () => {
        const first = article({ source: "Feed1", url: "https://example.com/a/?utm_source=rss" });
        const second = article({ source: "Feed2", url: "https://example.com/a" });

        expect(selectRecent([first, second], 24, NOW)).toEqual([first]);
    });

    it("keeps an article exactly as old as the window, drops anything older", () => {
        const onTheEdge = published("2026-07-08T12:00:00Z");
        const tooOld = published("2026-07-08T11:59:59Z");

        expect(selectRecent([onTheEdge, tooOld], 24, NOW)).toEqual([onTheEdge]);
    });

    it("tolerates an hour of clock skew, drops anything further ahead", () => {
        const skewed = published("2026-07-09T13:00:00Z");
        const scheduled = published("2026-07-09T13:00:01Z");

        expect(selectRecent([skewed, scheduled], 24, NOW)).toEqual([skewed]);
    });
});
