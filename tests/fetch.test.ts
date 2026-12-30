import { describe, expect, it } from "vitest";
import { dedupeAndFilter, normalizeUrl, parseItemDate } from "../src/fetch.js";
import { article, NOW } from "./helpers/articles.js";

describe("normalizeUrl", () => {
    it("strips tracking params and the fragment, keeps real params", () => {
        expect(normalizeUrl("https://Example.com/post?utm_source=x&id=7#frag")).toBe(
            "https://example.com/post?id=7",
        );
    });

    it("drops a trailing slash", () => {
        expect(normalizeUrl("https://example.com/post/")).toBe("https://example.com/post");
    });

    it("maps URLs that differ only in tracking params to the same form", () => {
        const fromNewsletter = normalizeUrl("https://example.com/x?utm_source=newsletter");
        const fromFacebook = normalizeUrl("https://example.com/x?fbclid=abc");

        expect(fromNewsletter).toBe("https://example.com/x");
        expect(fromFacebook).toBe(fromNewsletter);
    });

    it("returns null for an unparseable URL", () => {
        expect(normalizeUrl("not a url")).toBeNull();
    });
});

describe("parseItemDate", () => {
    it("prefers isoDate when both fields are present", () => {
        const result = parseItemDate({
            isoDate: "2026-07-09T08:00:00Z",
            pubDate: "Wed, 08 Jul 2026 08:00:00 GMT",
        });
        expect(result?.toISOString()).toBe("2026-07-09T08:00:00.000Z");
    });

    it("uses pubDate when isoDate is absent", () => {
        const result = parseItemDate({ pubDate: "Wed, 08 Jul 2026 08:00:00 GMT" });
        expect(result?.toISOString()).toBe("2026-07-08T08:00:00.000Z");
    });

    it("returns null when both fields are garbage", () => {
        expect(parseItemDate({ isoDate: "not a date", pubDate: "nor this" })).toBeNull();
    });

    it("returns null when both fields are absent", () => {
        expect(parseItemDate({})).toBeNull();
    });
});

describe("dedupeAndFilter", () => {
    it("removes duplicate URLs, keeping the first one seen", () => {
        const first = article({ source: "Feed1" });
        const second = article({ source: "Feed2" });

        expect(dedupeAndFilter([first, second], 24, NOW)).toEqual([first]);
    });

    it("drops articles older than the lookback window", () => {
        const stale = article({
            url: "https://example.com/old",
            publishedAt: new Date("2026-07-08T11:59:59Z"),
        });
        const fresh = article({ url: "https://example.com/new" });

        expect(dedupeAndFilter([stale, fresh], 24, NOW)).toEqual([fresh]);
    });

    it("tolerates an hour of clock skew but drops anything further ahead", () => {
        const skewed = article({
            url: "https://example.com/skewed",
            publishedAt: new Date("2026-07-09T12:30:00Z"),
        });
        const scheduled = article({
            url: "https://example.com/scheduled",
            publishedAt: new Date("2026-07-09T14:00:00Z"),
        });

        expect(dedupeAndFilter([skewed, scheduled], 24, NOW)).toEqual([skewed]);
    });
});
