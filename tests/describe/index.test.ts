import { describe, expect, it, vi } from "vitest";
import { describeArticles } from "../../src/describe/index.js";
import { article } from "../helpers/articles.js";

const PAGE = '<meta name="description" content="From the page">';

describe("describeArticles", () => {
    it("fills in a missing description from the article's page", async () => {
        const [described] = await describeArticles([article()], async () => PAGE);
        expect(described?.description).toBe("From the page");
    });

    it("keeps a description from the feed without loading the page", async () => {
        const fetchText = vi.fn(async () => PAGE);
        const original = article({ description: "From the feed" });

        expect(await describeArticles([original], fetchText)).toEqual([original]);
        expect(fetchText).not.toHaveBeenCalled();
    });

    it("leaves an article as it was when its page cannot be read, and keeps the order", async () => {
        const broken = article({ url: "https://example.com/broken" });
        const working = article({ url: "https://example.com/working" });
        const result = await describeArticles([broken, working], async (url) => {
            if (url === broken.url) throw new Error("HTTP 403");
            return PAGE;
        });

        expect(result).toEqual([broken, { ...working, description: "From the page" }]);
    });
});
