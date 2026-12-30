import { describe, expect, it } from "vitest";
import { dedupeKey, parseWebUrl } from "../../src/feeds/url.js";

describe("parseWebUrl", () => {
    it("keeps the link as published", () => {
        const url = "https://example.com/post/?utm_source=x&id=7#comments";
        expect(parseWebUrl(url)).toBe(url);
    });

    it.each(["not a url", "", "/relative/path", "javascript:alert(1)", "file:///etc/passwd"])(
        "returns null for %j, which is not a web address",
        (raw) => {
            expect(parseWebUrl(raw)).toBeNull();
        },
    );
});

describe("dedupeKey", () => {
    it.each([
        ["tracking params", "https://example.com/post?utm_source=x&fbclid=y"],
        ["a fragment", "https://example.com/post#comments"],
        ["trailing slashes", "https://example.com/post//"],
        ["a capitalized host", "https://Example.com/post"],
    ])("ignores %s", (_case, url) => {
        expect(dedupeKey(url)).toBe("https://example.com/post");
    });

    it("ignores the order and encoding of params", () => {
        expect(dedupeKey("https://example.com/s?q=a%20b&page=2")).toBe(
            dedupeKey("https://example.com/s?page=2&q=a+b"),
        );
    });

    it.each([
        ["other params", "https://example.com/watch?v=1", "https://example.com/watch?v=2"],
        ["a ref param", "https://example.com/f?ref=v1", "https://example.com/f?ref=v2"],
        [
            "a page in the fragment",
            "https://example.com/#!topic/1",
            "https://example.com/#!topic/2",
        ],
        ["a slash inside a param", "https://example.com/go?to=/a", "https://example.com/go?to=/a/"],
    ])("tells pages apart by %s", (_case, first, second) => {
        expect(dedupeKey(first)).not.toBe(dedupeKey(second));
    });
});
