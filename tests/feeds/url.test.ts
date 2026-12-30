import { describe, expect, it } from "vitest";
import { normalizeUrl } from "../../src/feeds/url.js";

describe("normalizeUrl", () => {
    it("strips tracking params and the fragment, keeps real params", () => {
        expect(normalizeUrl("https://Example.com/post?utm_source=x&id=7#frag")).toBe(
            "https://example.com/post?id=7",
        );
    });

    it("maps URLs that differ only in tracking params to the same form", () => {
        const fromNewsletter = normalizeUrl("https://example.com/x?utm_source=newsletter");
        const fromFacebook = normalizeUrl("https://example.com/x?fbclid=abc");

        expect(fromNewsletter).toBe("https://example.com/x");
        expect(fromFacebook).toBe(fromNewsletter);
    });

    it.each([
        ["https://example.com/post/", "https://example.com/post"],
        ["https://example.com/", "https://example.com"],
        ["https://example.com/post/?", "https://example.com/post"],
    ])("drops the trailing slash from %s", (raw, expected) => {
        expect(normalizeUrl(raw)).toBe(expected);
    });

    it("keeps a slash that belongs to a query value", () => {
        expect(normalizeUrl("https://example.com/go?to=/a/")).toBe("https://example.com/go?to=/a/");
    });

    it.each(["not a url", "", "/relative/path", "javascript:alert(1)", "file:///etc/passwd"])(
        "returns null for %j, which is not a web address",
        (raw) => {
            expect(normalizeUrl(raw)).toBeNull();
        },
    );
});
