import { describe, expect, it } from "vitest";
import { extractDescription } from "../../src/describe/page.js";

describe("extractDescription", () => {
    it("prefers the Open Graph description", () => {
        const html = `<head>
            <meta name="description" content="For search engines">
            <meta property="og:description" content="For people">
        </head>`;
        expect(extractDescription(html)).toBe("For people");
    });

    it("skips an empty tag and uses the next one", () => {
        const html = `<meta property="og:description" content=" "><meta name="Description" content="Plain">`;
        expect(extractDescription(html)).toBe("Plain");
    });

    it("decodes entities and collapses whitespace", () => {
        const html = `<meta content="Ben &amp; Jerry&#39;s\n   new flavour" name="description">`;
        expect(extractDescription(html)).toBe("Ben & Jerry's new flavour");
    });

    it("reads a page that was cut off part way through", () => {
        const html = `<html><head><meta name="description" content="Early"></head><body><div class="a`;
        expect(extractDescription(html)).toBe("Early");
    });

    it.each(["", "<p>No meta tags here</p>", '<meta charset="utf-8">'])(
        "returns undefined for %j",
        (html) => {
            expect(extractDescription(html)).toBeUndefined();
        },
    );
});
